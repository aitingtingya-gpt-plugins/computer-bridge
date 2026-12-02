"""Filesystem navigation and explicit human actions, outside the model tool surface."""
from __future__ import annotations

import ctypes
import os
import shutil
import subprocess
import sys
from pathlib import Path
from uuid import UUID

from .common import Error, Json

PLACES = [
    ("desktop", "桌面", "Desktop", "b4bfcc3a-db2c-424c-b029-7fe99a87c641"),
    ("downloads", "下载", "Downloads", "374de290-123f-4565-9164-39c4925e467b"),
    ("documents", "文稿", "Documents", "fdd39ad0-238f-46af-adb4-6c85480369c7"),
    ("pictures", "图片", "Pictures", "33e28130-4e1e-4676-835a-98395c3bc3bb"),
    ("music", "音乐", "Music", "4bd8d571-6d19-48d3-be97-422220080e43"),
    ("videos", "视频", "Movies" if sys.platform == "darwin" else "Videos", "18989b1d-99b5-455b-841c-ab7c74e4ddfc"),
]


def known_folder(guid: str) -> Path | None:
    buf = ctypes.create_string_buffer(UUID(guid).bytes_le, 16)
    ptr = ctypes.c_void_p()
    try:
        if ctypes.windll.shell32.SHGetKnownFolderPath(buf, 0, None, ctypes.byref(ptr)) == 0:
            return Path(ctypes.wstring_at(ptr.value))
        return None
    finally:
        ctypes.windll.ole32.CoTaskMemFree(ptr)


def locations() -> Json:
    home = Path.home()
    places = [{"id": "home", "name": "个人目录", "path": str(home)}]
    for key, name, subdir, guid in PLACES:
        p = known_folder(guid) if os.name == "nt" else home / subdir
        if p and p.is_dir():
            places.append({"id": key, "name": name, "path": str(p)})
    if os.name == "nt":
        mask = ctypes.windll.kernel32.GetLogicalDrives()
        volumes = [chr(65 + i) + ":\\" for i in range(26) if mask & (1 << i)]
    else:
        volumes = ["/"]
        mounts = Path("/Volumes") if sys.platform == "darwin" else Path("/mnt")
        if mounts.is_dir():
            volumes.extend(str(p) for p in sorted(mounts.iterdir()) if p.is_dir() and p.resolve() != Path("/"))
    return {"places": places, "volumes": volumes, "roots": [str(home), *volumes], "home": str(home)}


def entry(value: str) -> Path:
    if not isinstance(value, str) or not Path(value).is_absolute():
        raise Error("invalid_path", "请输入电脑上的绝对路径")
    # Retain the final component: renaming/trashing a symlink concerns the link.
    p = Path(value)
    if not p.name or p.name in (".", ".."):
        raise Error("invalid_path", "不能对磁盘根目录执行此操作")
    return p.parent.resolve() / p.name


def trash(p: Path) -> None:
    if sys.platform == "darwin":
        cmd = ["osascript", "-l", "JavaScript", "-e",
               'ObjC.import("Foundation");function run(a){const e=Ref();'
               'if(!$.NSFileManager.defaultManager.trashItemAtURLResultingItemURLError($.NSURL.fileURLWithPath(a[0]),null,e))'
               '{throw Error(ObjC.unwrap(e[0].localizedDescription))}}', "--", str(p)]
    elif os.name == "nt":
        # Shell namespace recycle verb via IFileOperation, explicitly requiring recycling.
        from .file_workspace_windows import recycle
        recycle(p)
        return
    else:
        cmd = ["gio", "trash", "--", str(p)]
    try:
        result = subprocess.run(cmd, capture_output=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise Error("trash_unavailable", "此位置的系统回收站不可用") from exc
    if result.returncode:
        raise Error("trash_unavailable", "系统未能将项目移入回收站")


def mutate(args: Json) -> Json:
    action = args["action"]
    if action in {"mkdir", "rename"}:
        name = args.get("name")
        if not isinstance(name, str) or not name or name in (".", "..") or Path(name).name != name or "\x00" in name:
            raise Error("invalid_name", "请输入单个有效名称")
        if action == "mkdir":
            target = entry(str(Path(args["path"]) / name))
            target.mkdir()
        else:
            src = entry(args["path"])
            target = src.with_name(name)
            if src == target:
                return {"path": str(src)}
            if os.path.lexists(target):
                raise Error("file_exists", "同名项目已存在")
            src.rename(target)
        return {"path": str(target)}
    paths = args.get("paths")
    if not isinstance(paths, list) or not 1 <= len(paths) <= 256:
        raise Error("invalid_path", "请选择 1 到 256 个项目")
    if action == "delete" and args.get("permanent") is not True:
        raise Error("confirmation_required", "必须明确确认永久删除")
    removed, failed = [], []
    for value in dict.fromkeys(paths):
        p = entry(value)
        try:
            if action == "trash":
                trash(p)
            elif p.is_symlink() or not p.is_dir():
                p.unlink()
            else:
                shutil.rmtree(p)
            removed.append(value)
        except (Error, OSError) as exc:
            failed.append({"path": value, "error": str(exc)})
    return {"removed": removed, "failed": failed}
