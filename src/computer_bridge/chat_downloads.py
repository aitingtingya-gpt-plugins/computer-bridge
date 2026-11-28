"""Local save destinations for chat attachments and conversation archives."""

from __future__ import annotations

import ctypes
import os
import re
import subprocess
import sys
from pathlib import Path
from uuid import UUID

from .common import Error


def _windows_downloads() -> Path:
    folder_id = ctypes.create_string_buffer(UUID("374de290-123f-4565-9164-39c4925e467b").bytes_le, 16)
    folder = ctypes.c_void_p()
    lookup = ctypes.windll.shell32.SHGetKnownFolderPath  # type: ignore[attr-defined]
    lookup.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p)]
    lookup.restype = ctypes.c_long
    free = ctypes.windll.ole32.CoTaskMemFree  # type: ignore[attr-defined]
    free.argtypes, free.restype = [ctypes.c_void_p], None
    try:
        hr = lookup(folder_id, 0, None, ctypes.byref(folder))
        if hr != 0 or not folder.value:
            raise OSError(f"SHGetKnownFolderPath: 0x{hr & 0xffffffff:08x}")
        return Path(ctypes.wstring_at(folder.value))
    finally:
        free(folder)


def _xdg_downloads() -> Path:
    home = Path.home()
    config = Path(os.environ.get("XDG_CONFIG_HOME") or home / ".config") / "user-dirs.dirs"
    try:
        lines = config.read_text(encoding="utf-8").splitlines()
    except FileNotFoundError:
        return home / "Downloads"
    for line in lines:
        if not re.match(r"^\s*XDG_DOWNLOAD_DIR\s*=", line):
            continue
        match = re.fullmatch(r'\s*XDG_DOWNLOAD_DIR\s*=\s*"((?:\\.|[^"\\])*)"\s*(?:#.*)?', line)
        if not match:
            raise ValueError("XDG_DOWNLOAD_DIR 格式不正确")
        value = match[1]
        if value == "$HOME" or value.startswith("$HOME/"):
            value = str(home) + value[len("$HOME"):]
        path = Path(re.sub(r'\\(["\\$\x60])', r'\1', value))
        if not path.is_absolute() or path == home:
            raise ValueError("XDG_DOWNLOAD_DIR 未指定独立的下载目录")
        return path
    return home / "Downloads"


def system_downloads() -> Path:
    try:
        if sys.platform == "win32":
            path = _windows_downloads()
        elif sys.platform == "darwin":
            path = Path(subprocess.check_output([
                "/usr/bin/osascript", "-e", "POSIX path of (path to downloads folder from user domain without folder creation)",
            ], text=True, encoding="utf-8", stderr=subprocess.PIPE).rstrip("\n"))
        else:
            path = _xdg_downloads()
        if not path.is_absolute() or not path.is_dir():
            raise OSError(f"目录不存在：{path}")
        return path
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        raise Error("download_directory", f"无法使用系统下载目录：{exc}。可指定 1 或其他保存路径。") from exc


def save_destination(filename: str, location: str | Path | None = None) -> Path:
    if location is None or location in ("", "0"):
        return system_downloads() / filename
    if location == "1":
        return Path.cwd() / filename
    value = str(location)
    if len(value) >= 2 and value[0] in {"'", '"'} and value[-1] == value[0]:
        value = value[1:-1]
    path = Path(value).expanduser()
    if path.is_dir():
        path = path / filename
    elif not value or value.endswith(tuple(sep for sep in (os.sep, os.altsep) if sep)):
        raise Error("download_directory", f"保存目录不存在：{value}")
    if not path.parent.is_dir():
        raise Error("download_directory", f"保存目录不存在：{path.parent}")
    return path.parent.resolve() / path.name


def publish_download(staged: Path, destination: Path) -> None:
    """Publish verified bytes without replacing another concurrently finished download."""
    try:
        if os.name == "nt":
            os.rename(staged, destination)  # Windows fails if destination exists.
        else:
            os.link(staged, destination)
    except FileExistsError:
        raise Error("file_exists", "目标文件已存在，请指定新文件名：" + str(destination)) from None
