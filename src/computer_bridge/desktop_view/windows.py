"""Capture a physical monitor and address Explorer desktops by GUID, in the user's session."""

from __future__ import annotations

import ctypes as c
import time
import winreg
from contextlib import ExitStack, contextmanager
from ctypes import wintypes as w
from uuid import UUID

from ..common import Error, Json

user = c.WinDLL("user32", use_last_error=True)
gdi = c.WinDLL("gdi32", use_last_error=True)
gdip = c.WinDLL("gdiplus")
wts = c.WinDLL("wtsapi32")
ole = c.oledll.ole32
ptr, ref = c.c_void_p, c.byref
user.GetDC.restype = user.OpenInputDesktop.restype = ptr
gdi.CreateCompatibleDC.restype = gdi.CreateCompatibleBitmap.restype = gdi.SelectObject.restype = ptr


def _guid(value):
    return c.create_string_buffer(UUID(value).bytes_le, 16)


def _invoke(obj, index, types, *args):
    address = c.cast(obj, c.POINTER(c.POINTER(ptr))).contents[index]
    fn = c.WINFUNCTYPE(c.c_long, ptr, *types)(address)
    status = fn(obj, *args)
    if status < 0:
        raise OSError(f"Windows HRESULT {status & 0xFFFFFFFF:#x}")


def _release(obj):
    address = c.cast(obj, c.POINTER(c.POINTER(ptr))).contents[2]
    c.WINFUNCTYPE(c.c_ulong, ptr)(address)(obj)


def _object(stack, owner, index, types=(), *args):
    result = ptr()
    _invoke(owner, index, [*types, ptr], *args, ref(result))
    if not result:
        raise OSError("Windows returned no desktop")
    stack.callback(_release, result)
    return result


def _desktop_id(desktop):
    result = c.create_string_buffer(16)
    _invoke(desktop, 4, [ptr], result)
    return str(UUID(bytes_le=result.raw))


class _Spaces:
    # The service is versioned. Only call the vtable matching the accepted IID.
    # Both versions have the same slots through SwitchDesktop.
    interfaces = (
        ("53f5ca0b-158f-4124-900c-057158060b27", "3f07f4be-b107-441a-af0f-39d82529072c"),
        ("f31574d6-b682-4cdc-bd56-1827860abec6", "ff72ffdd-be7e-43fc-9c03-ad81681e88e4"),
    )

    def __init__(self, stack: ExitStack):
        shell = ptr()
        ole.CoCreateInstance(
            _guid("c2f03a33-21f5-47fa-b4bb-156362a2f239"),
            None,
            4,
            _guid("6d5140c1-7436-11ce-8034-00aa006009fa"),
            ref(shell),
        )
        stack.callback(_release, shell)
        service = _guid("c5e0cdca-7b6e-41b2-9fc4-d93975cc467b")
        for manager, desktop in self.interfaces:
            try:
                self.manager = _object(stack, shell, 3, [ptr, ptr], service, _guid(manager))
                self.iid = _guid(desktop)
                break
            except OSError:
                continue
        else:
            raise OSError("Unsupported Explorer interface")

    def current(self):
        with ExitStack() as stack:
            return _desktop_id(_object(stack, self.manager, 6))

    @contextmanager
    def desktops(self):
        with ExitStack() as stack:
            array = _object(stack, self.manager, 7)
            count = w.DWORD()
            _invoke(array, 3, [ptr], ref(count))
            result = {}
            for i in range(count.value):
                obj = _object(stack, array, 4, [w.DWORD, ptr], i, self.iid)
                result[_desktop_id(obj)] = obj
            yield result

    def switch(self, desktop: str):
        with self.desktops() as items:
            if desktop not in items:
                raise Error("desktop_changed", "所选桌面已关闭，请重新选择")
            _invoke(self.manager, 9, [ptr], items[desktop])
        until = time.monotonic() + 4
        while self.current() != desktop:
            if time.monotonic() >= until:
                raise Error("desktop_switch", "Windows 未切换到所选桌面")
            time.sleep(0.05)
        # Explorer changes the current ID before the compositor finishes.
        time.sleep(0.45)
        c.windll.dwmapi.DwmFlush()


def _desktop_name(key, index):
    try:
        with winreg.OpenKey(
            winreg.HKEY_CURRENT_USER,
            "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VirtualDesktops\\Desktops\\{" + key + "}",
        ) as entry:
            name = winreg.QueryValueEx(entry, "Name")[0]
            if isinstance(name, str) and name.strip():
                return name.strip()
    except OSError:
        pass
    return f"桌面 {index}"


class _Monitor(c.Structure):
    _fields_ = [("size", w.DWORD), ("rect", w.RECT), ("work", w.RECT), ("flags", w.DWORD), ("name", w.WCHAR * 32)]


def _monitors():
    monitors = {}

    @c.WINFUNCTYPE(w.BOOL, ptr, ptr, ptr, w.LPARAM)
    def register(handle, dc, rect, arg):
        item = _Monitor()
        item.size = c.sizeof(item)
        if user.GetMonitorInfoW(ptr(handle), ref(item)):
            monitors[f"{item.name}:{handle}"] = item
        return True

    if not user.EnumDisplayMonitors(None, None, register, 0):
        raise Error("desktop_unavailable", "无法列出当前显示器")
    return monitors


class _SessionInfo(c.Structure):
    # WTSINFOEXW, through the first three fields of its 8-byte-aligned level 1 union.
    _fields_ = [
        ("level", w.DWORD),
        ("padding", w.DWORD),
        ("session", w.DWORD),
        ("state", w.DWORD),
        ("flags", w.LONG),
    ]


def _unlocked():
    # The lock screen can overlay Default. Check the session as well as the input desktop.
    info, size = c.POINTER(_SessionInfo)(), w.DWORD()
    if not wts.WTSQuerySessionInformationW(None, -1, 25, ref(info), ref(size)):  # WTSSessionInfoEx
        raise Error("desktop_unavailable", "无法读取 Windows 登录状态，请检查图形会话")
    try:
        if size.value < c.sizeof(_SessionInfo) or info.contents.level != 1:
            raise Error("desktop_unavailable", "无法确认 Windows 登录状态")
        if info.contents.state != 0 or info.contents.flags != 1:  # WTSActive, WTS_SESSIONSTATE_UNLOCK
            raise Error("desktop_locked", "电脑已锁定或会话已断开，请先在电脑上解锁")
    finally:
        wts.WTSFreeMemory(info)
    handle = user.OpenInputDesktop(0, False, 1)
    if handle:
        try:
            name = c.create_unicode_buffer(256)
            needed = w.DWORD()
            if (
                user.GetUserObjectInformationW(ptr(handle), 2, name, c.sizeof(name), ref(needed))
                and name.value.lower() == "default"
            ):
                return
        finally:
            user.CloseDesktop(ptr(handle))
    raise Error("desktop_locked", "电脑已锁定或当前用户不在交互桌面，请先在电脑上解锁")


class _Startup(c.Structure):
    _fields_ = [("version", c.c_uint), ("callback", ptr), ("thread", w.BOOL), ("codecs", w.BOOL)]


def _check(status):
    if status:
        raise Error("desktop_capture", "Windows 无法编码截图")


def _jpeg(bitmap):
    # Encode directly to an in-memory IStream. No file or clipboard access.
    token, image = ptr(), ptr()
    with ExitStack() as stack:
        _check(gdip.GdiplusStartup(ref(token), ref(_Startup(1)), None))
        stack.callback(gdip.GdiplusShutdown, token)
        _check(gdip.GdipCreateBitmapFromHBITMAP(bitmap, None, ref(image)))
        stack.callback(gdip.GdipDisposeImage, image)
        stream = ptr()
        ole.CreateStreamOnHGlobal(None, True, ref(stream))
        stack.callback(_release, stream)
        _check(gdip.GdipSaveImageToStream(image, stream, _guid("557cf401-1a04-11d3-9a73-0000f81ef32e"), None))
        size = c.c_ulonglong()
        _invoke(stream, 5, [c.c_longlong, w.DWORD, ptr], 0, 2, ref(size))
        if not 0 < size.value <= 8 * 1024 * 1024:
            raise Error("desktop_size", "截图过大，请降低分辨率后重试")
        _invoke(stream, 5, [c.c_longlong, w.DWORD, ptr], 0, 0, None)
        data, read = c.create_string_buffer(size.value), w.DWORD()
        _invoke(stream, 3, [ptr, w.DWORD, ptr], data, size.value, ref(read))
        if read.value != size.value:
            raise Error("desktop_capture", "Windows 截图读取不完整")
        return data.raw


class WindowsDesktop(ExitStack):
    notice = ""
    check_capture = staticmethod(_unlocked)

    def __enter__(self):
        user.SetProcessDpiAwarenessContext(ptr(-4))
        _unlocked()
        super().__enter__()
        ole.CoInitializeEx(None, 2)
        self.callback(ole.CoUninitialize)
        self.spaces = None
        try:
            self.spaces = _Spaces(self)
        except OSError:
            self.notice = "此版本的 Windows 未提供虚拟桌面列表，只能查看当前显示的画面。"
        return self

    def targets(self) -> list[Json]:
        monitors = _monitors()
        if self.spaces:
            with self.spaces.desktops() as items:
                ids = list(items)
            current = self.spaces.current()
            if current not in ids:
                raise Error("desktop_changed", "桌面列表已变化，请重新获取")
            spaces = [(i, _desktop_name(i, n)) for n, i in enumerate(ids, 1)]
        else:
            current, spaces = "visible", [("visible", "当前桌面")]
        result = []
        for n, (key, monitor) in enumerate(monitors.items(), 1):
            r = monitor.rect
            main = bool(monitor.flags & 1)
            name = f"屏幕 {n}" + (" · 主屏幕" if main else "")
            for space, title in spaces:
                result.append(
                    {
                        "screen": key,
                        "screen_name": name,
                        "desktop": space,
                        "desktop_name": title,
                        "width": r.right - r.left,
                        "height": r.bottom - r.top,
                        "primary": main,
                        "current": space == current,
                    }
                )
        return result

    def current(self, screen: str) -> str:
        return self.spaces.current() if self.spaces else "visible"

    def activate(self, screen: str, desktop: str) -> None:
        _unlocked()
        self.spaces.switch(desktop)

    def capture(self, screen: str) -> tuple[bytes, int, int]:
        _unlocked()
        monitor = _monitors().get(screen)
        if not monitor:
            raise Error("desktop_changed", "屏幕已变化，请重新选择")
        r = monitor.rect
        width, height = r.right - r.left, r.bottom - r.top
        with ExitStack() as stack:
            source = ptr(user.GetDC(None))
            if not source:
                raise Error("desktop_capture", "无法读取 Windows 显示器")
            stack.callback(user.ReleaseDC, None, source)
            target = ptr(gdi.CreateCompatibleDC(source))
            bitmap = ptr(gdi.CreateCompatibleBitmap(source, width, height))
            if target:
                stack.callback(gdi.DeleteDC, target)
            if bitmap:
                stack.callback(gdi.DeleteObject, bitmap)
            if not target or not bitmap:
                raise Error("desktop_capture", "无法分配屏幕位图")
            previous = ptr(gdi.SelectObject(target, bitmap))
            try:
                if not previous or not gdi.BitBlt(target, 0, 0, width, height, source, r.left, r.top, 0x40CC0020):
                    raise Error("desktop_capture", "Windows 未返回所选屏幕的画面")
            finally:
                if previous:
                    gdi.SelectObject(target, previous)
            if screen not in _monitors():
                raise Error("desktop_changed", "显示器已断开，请重新选择")
            _unlocked()
            return _jpeg(bitmap), width, height
