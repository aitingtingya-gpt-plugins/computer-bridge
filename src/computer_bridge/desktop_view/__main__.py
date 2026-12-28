"""Capture a selected monitor on the selected desktop in the interactive OS session."""

from __future__ import annotations

import base64
import json
import sys
import time
from collections.abc import Callable

from ..common import Error, Json


def handle(native, request: Json, report: Callable[[str], None]) -> Json:
    targets = native.targets()
    if not targets:
        raise Error("desktop_unavailable", "没有可查看的屏幕，请检查电脑上的图形会话")
    if request.get("action") == "list":
        return {"targets": targets, "notice": native.notice}
    if request.get("action") != "capture":
        raise Error("desktop_action", "未知桌面操作")
    screen, space = request.get("screen"), request.get("desktop")
    target = next((t for t in targets if t["screen"] == screen and t["desktop"] == space), None)
    if not target:
        raise Error("desktop_changed", "屏幕或桌面已变化，请重新选择")
    before = native.current(screen)
    switched = before != space
    native.check_capture()
    restore_error = False
    try:
        if switched:
            report("switch")
            native.activate(screen, space)
        if native.current(screen) != space:
            raise Error("desktop_changed", "未能确认所选桌面，请重新选择")
        report("capture")
        data, width, height = native.capture(screen)
        captured = time.time_ns() // 1_000_000
        if native.current(screen) != space:
            raise Error("desktop_changed", "截图时桌面已变化，请重新选择")
    finally:
        if switched:
            try:
                active = native.current(screen)
                if active == space:
                    report("restore")
                    native.activate(screen, before)
                # A local user may have switched to a third desktop.
                restore_error = native.current(screen) != before
            except (Error, OSError, RuntimeError, ValueError, LookupError):
                restore_error = True
            if restore_error and sys.exc_info()[0] is not None:
                raise Error("desktop_restore_failed", "截图失败，未能确认已返回原桌面，请检查电脑当前桌面")
    if not data or len(data) > 8 * 1024 * 1024:
        raise Error("desktop_size", "画面无法编码或图片过大，请降低分辨率后重试")
    report("transfer")
    return {
        "screen": screen,
        "desktop": space,
        "captured_at": captured,
        "width": width,
        "height": height,
        "restore": "failed" if restore_error else "restored" if switched else "unchanged",
        "jpeg": base64.b64encode(data).decode("ascii"),
    }


def run(request: Json, report: Callable[[str], None]) -> Json:
    if sys.platform == "win32":
        from .windows import WindowsDesktop as Backend
    elif sys.platform == "darwin":
        from .macos import MacDesktop as Backend
    else:
        raise Error("desktop_unsupported", "当前支持 macOS 和 Windows 电脑")
    with Backend() as native:
        return handle(native, request, report)


def report_stage(stage: str) -> None:
    try:
        sys.stdout.buffer.write(stage.encode("ascii") + b"\n")
        sys.stdout.buffer.flush()
    except BrokenPipeError:
        pass  # Never leave a switched desktop just because the parent exited.


if __name__ == "__main__":
    try:
        answer = run(json.load(sys.stdin.buffer), report_stage)
    except Error as exc:
        answer = {"error": exc.as_dict()}
    except ImportError:
        answer = {"error": {"code": "desktop_install", "message": "电脑端缺少截图组件，请更新电脑端"}}
    except (OSError, RuntimeError, ValueError, LookupError):
        answer = {"error": {"code": "desktop_unavailable", "message": "无法获取画面，请检查电脑登录状态和系统权限"}}
    sys.stdout.buffer.write(b"result\n" + json.dumps(answer, separators=(",", ":")).encode())
