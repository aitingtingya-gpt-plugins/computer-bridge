"""Use Windows' recycle-only file operation (Windows 8+)."""
from __future__ import annotations

import ctypes as c
from pathlib import Path
from uuid import UUID

from .common import Error


def recycle(path: Path) -> None:
    ole, shell = c.oledll.ole32, c.oledll.shell32
    # A thread that is already in an apartment still supports IFileOperation.
    init = c.windll.ole32.CoInitializeEx(None, 2)
    op, item = c.c_void_p(), c.c_void_p()

    def guid(value: str):
        return c.create_string_buffer(UUID(value).bytes_le, 16)

    def method(obj, index, *types):
        address = c.cast(obj, c.POINTER(c.POINTER(c.c_void_p))).contents[index]
        return c.WINFUNCTYPE(c.c_long, c.c_void_p, *types)(address)

    def check(code):
        if code < 0:
            raise OSError(f"HRESULT {code & 0xffffffff:#x}")

    try:
        ole.CoCreateInstance(guid("3ad05575-8857-4850-9277-11b85bdb8e09"), None, 1,
                             guid("947aab5f-0a5c-4c13-b4d6-4bf7836fc9f8"), c.byref(op))
        shell.SHCreateItemFromParsingName(c.c_wchar_p(str(path)), None, guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), c.byref(item))
        # IFileOperation: SetOperationFlags, DeleteItem, PerformOperations, GetAnyOperationsAborted.
        # FOFX_RECYCLEONDELETE, FOFX_EARLYFAILURE, FOF_NO_UI.
        check(method(op, 5, c.c_uint32)(op, 0x00080000 | 0x00100000 | 0x0614))
        check(method(op, 18, c.c_void_p, c.c_void_p)(op, item, None))
        check(method(op, 21)(op))
        aborted = c.c_int()
        check(method(op, 22, c.POINTER(c.c_int))(op, c.byref(aborted)))
        if aborted.value:
            raise OSError("Windows 已取消回收操作")
    except OSError as exc:
        raise Error("trash_unavailable", "Windows 未能将项目移入回收站") from exc
    finally:
        if item:
            method(item, 2)(item)
        if op:
            method(op, 2)(op)
        if init in (0, 1):
            ole.CoUninitialize()
