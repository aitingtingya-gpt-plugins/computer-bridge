"""Read macOS displays with AppKit and capture a single frame with ScreenCaptureKit."""

from __future__ import annotations

import ctypes
import subprocess
import threading
import time
from contextlib import AbstractContextManager

import AppKit
import ApplicationServices as AX
import Foundation
import objc
import Quartz

from ..common import Error, Json


def _wait_for(fn, seconds=3.0):
    until = time.monotonic() + seconds
    while time.monotonic() < until:
        result = fn()
        if result:
            return result
        time.sleep(0.045)
    return None


def _attribute(element, key):
    code, value = AX.AXUIElementCopyAttributeValue(element, key, None)
    return value if not code else None


def _children(element):
    return _attribute(element, "AXChildren") or []


def _child(element, identifier, display=None):
    for child in _children(element):
        if _attribute(child, "AXIdentifier") == identifier and (
            display is None or _attribute(child, "AXDisplayID") == display
        ):
            return child
    return None


def _toggle_mission_control():
    subprocess.run(
        ["/usr/bin/open", "-a", "/System/Applications/Mission Control.app"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=4,
    )


def _capture_result(submit):
    done = threading.Event()
    results = []

    def callback(value, error):
        results.append((value, error))
        done.set()

    submit(callback)
    if not done.wait(10):
        raise Error("desktop_timeout", "等待 macOS 截图超时，请重试")
    value, error = results[0]
    if error or not value:
        raise Error("desktop_capture", "macOS 无法截取所选屏幕，请检查屏幕录制权限")
    return value


class MacDesktop(AbstractContextManager):
    notice = ""

    def __init__(self):
        self.displays = {}
        self.spaces = None
        try:
            sky = ctypes.CDLL("/System/Library/PrivateFrameworks/SkyLight.framework/SkyLight")
            self.connection = sky.CGSMainConnectionID()
            copy = sky.SLSCopyManagedDisplaySpaces
            copy.argtypes, copy.restype = [ctypes.c_uint32], ctypes.c_void_p
            self.spaces = copy
        except (OSError, AttributeError):
            pass

    def __exit__(self, *args):
        pass

    def _group(self, screen):
        if self.spaces:
            ref = self.spaces(self.connection)
            if ref:
                items = objc.objc_object(c_void_p=ref)
                try:
                    for group in items:
                        if group["Display Identifier"] in ("Main", screen):
                            return group
                finally:
                    Quartz.CFRelease(items)
        return None

    def _check_session(self):
        session = Quartz.CGSessionCopyCurrentDictionary()
        if (
            not session
            or session.get("CGSSessionScreenIsLocked")
            or not session.get("kCGSSessionOnConsoleKey", True)
        ):
            raise Error("desktop_locked", "电脑已锁定或当前用户未在前台，请先在电脑上解锁")

    def targets(self) -> list[Json]:
        self._check_session()
        result = []
        for index, display in enumerate(AppKit.NSScreen.screens(), 1):
            number = int(display.deviceDescription()["NSScreenNumber"])
            if Quartz.CGDisplayIsInMirrorSet(number) and Quartz.CGDisplayMirrorsDisplay(number):
                continue
            key = str(display._UUIDString()) if hasattr(display, "_UUIDString") else str(number)
            self.displays[key] = number
            title = str(display.localizedName()) if hasattr(display, "localizedName") else "屏幕"
            size = display.frame().size
            scale = display.backingScaleFactor()
            base = {
                "screen": key,
                "screen_name": f"{index} · {title}",
                "width": round(size.width * scale),
                "height": round(size.height * scale),
                "primary": number == Quartz.CGMainDisplayID(),
            }
            group = self._group(key)
            if not group:
                self.notice = "系统未提供虚拟桌面列表，只能查看当前显示的画面。"
                result.append(dict(base, desktop="visible", desktop_name="当前桌面", current=True))
                continue
            visible = group["Current Space"]["ManagedSpaceID"]
            counters = {"桌面": 0, "全屏空间": 0}
            for space in group["Spaces"]:
                kind = "桌面" if space["type"] == 0 else "全屏空间"
                counters[kind] += 1
                space_id = space["ManagedSpaceID"]
                result.append(
                    dict(
                        base,
                        desktop=str(space_id),
                        desktop_name=f"{kind} {counters[kind]}",
                        current=space_id == visible,
                    )
                )
        return result

    def current(self, screen: str) -> str:
        if not Quartz.CGDisplayIsActive(self.displays[screen]):
            raise Error("desktop_changed", "显示器已断开，请重新选择")
        group = self._group(screen)
        return str(group["Current Space"]["ManagedSpaceID"]) if group else "visible"

    def activate(self, screen: str, desktop: str) -> None:
        self._check_session()
        if not AX.AXIsProcessTrusted():
            raise Error("desktop_accessibility", "切换虚拟桌面需要在 Mac 系统设置中授予电脑端辅助功能权限")
        apps = AppKit.NSRunningApplication.runningApplicationsWithBundleIdentifier_("com.apple.dock")
        if not apps:
            raise Error("desktop_switch", "找不到 macOS 的调度中心")
        dock = AX.AXUIElementCreateApplication(apps[0].processIdentifier())
        AX.AXUIElementSetMessagingTimeout(dock, 1.0)
        display = self.displays[screen]

        def overview():
            return _child(dock, "mc")

        def buttons():
            mc = overview()
            group = _child(mc, "mc.display", display) if mc else None
            strip = _child(group, "mc.spaces") if group else None
            listing = _child(strip, "mc.spaces.list") if strip else None
            return _children(listing) if listing else None

        if overview():
            raise Error("desktop_busy", "电脑正在使用调度中心，请稍后重试")
        pressed = False
        _toggle_mission_control()
        try:
            if not _wait_for(buttons):
                raise Error("desktop_switch", "调度中心未显示此屏幕的桌面列表")
            time.sleep(0.32)
            # Mission Control sorts spaces dynamically. Resolve the ID again
            # immediately before pressing, never rely on the browser's index.
            group = self._group(screen)
            ids = [str(s["ManagedSpaceID"]) for s in group["Spaces"]] if group else []
            items = buttons()
            if desktop not in ids or not items or len(items) != len(ids):
                raise Error("desktop_changed", "桌面列表已变化，请重新选择")
            if AX.AXUIElementPerformAction(items[ids.index(desktop)], "AXPress"):
                raise Error("desktop_switch", "macOS 未能切换到所选桌面")
            pressed = True
            if not _wait_for(lambda: self.current(screen) == desktop and not overview(), 4):
                raise Error("desktop_switch", "未能确认 macOS 桌面切换结果")
            # AXPress completes before the WindowServer slide / focus changes.
            stable = time.monotonic() + 0.72
            while time.monotonic() < stable:
                if self.current(screen) != desktop:
                    raise Error("desktop_changed", "切换期间电脑桌面已变化，请重新选择")
                time.sleep(0.06)
        finally:
            if not pressed and overview():
                _toggle_mission_control()

    def check_capture(self) -> None:
        # Check before Mission Control opens, while the local user can see a permission prompt.
        if not Quartz.CGPreflightScreenCaptureAccess() and not Quartz.CGRequestScreenCaptureAccess():
            raise Error("desktop_recording", "请在 Mac 的「隐私与安全性 → 屏幕与系统音频录制」中允许电脑端录制屏幕")

    def capture(self, screen: str) -> tuple[bytes, int, int]:
        self._check_session()
        number = self.displays[screen]
        if Foundation.NSProcessInfo.processInfo().isOperatingSystemAtLeastVersion_((14, 0, 0)):
            import ScreenCaptureKit as SC

            inventory = _capture_result(
                lambda cb: (
                    SC.SCShareableContent.getShareableContentExcludingDesktopWindows_onScreenWindowsOnly_completionHandler_(
                        False, True, cb
                    )
                )
            )
            display = next((d for d in inventory.displays() if d.displayID() == number), None)
            if not display:
                raise Error("desktop_changed", "显示器已断开，请重新选择")
            source = SC.SCContentFilter.alloc().initWithDisplay_excludingWindows_(display, [])
            opts = SC.SCStreamConfiguration.alloc().init()
            opts.setColorSpaceName_(Quartz.kCGColorSpaceSRGB)
            opts.setWidth_(round(source.contentRect().size.width * source.pointPixelScale()))
            opts.setHeight_(round(source.contentRect().size.height * source.pointPixelScale()))
            opts.setShowsCursor_(True)
            image = _capture_result(
                lambda cb: SC.SCScreenshotManager.captureImageWithFilter_configuration_completionHandler_(
                    source, opts, cb
                )
            )
        else:
            image = Quartz.CGDisplayCreateImage(number)
        if not image:
            raise Error("desktop_capture", "macOS 没有返回屏幕画面")
        self._check_session()
        width, height = Quartz.CGImageGetWidth(image), Quartz.CGImageGetHeight(image)
        for quality in (0.90, 0.70, 0.48):
            data = Foundation.NSMutableData.data()
            output = Quartz.CGImageDestinationCreateWithData(data, "public.jpeg", 1, None)
            Quartz.CGImageDestinationAddImage(
                output, image, {Quartz.kCGImageDestinationLossyCompressionQuality: quality}
            )
            if not Quartz.CGImageDestinationFinalize(output):
                raise Error("desktop_capture", "macOS 无法编码截图")
            if len(data) <= 8 * 1024 * 1024:
                break
        return bytes(data), width, height
