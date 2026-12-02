"""Save the complete text explicitly edited by a workbench user."""
from __future__ import annotations

import base64
import binascii
import codecs
import os
import stat
import tempfile
from pathlib import Path

from .common import Error, Json
from .file_preview import version
from .file_workspace import entry

TEXT_LIMIT = 1024 * 1024


def exclusive_rename(source: Path, target: Path) -> None:
    """Publish a completed file or directory without replacing another writer's entry."""
    import ctypes
    import sys

    if os.name == "nt":
        source.rename(target)
        return
    libc = ctypes.CDLL(None, use_errno=True)
    if sys.platform == "darwin":
        result = libc.renamex_np(os.fsencode(source), os.fsencode(target), 4)  # RENAME_EXCL
    else:
        result = libc.renameat2(-100, os.fsencode(source), -100, os.fsencode(target), 1)  # RENAME_NOREPLACE
    if result:
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code), str(target))


def save_text(args: Json) -> Json:
    selected = entry(args["path"])
    source = selected.resolve()
    alternative = args.get("destination")
    target = entry(alternative) if alternative else source
    same = target == source
    try:
        info = source.stat()
    except FileNotFoundError:
        info = None
    if same and info is None:
        raise Error("file_changed", "原文件已不存在；请另存草稿")
    if same and info and not stat.S_ISREG(info.st_mode):
        raise Error("unsupported_file", "只可编辑普通文本文件")
    encoded = args.get("content_b64")
    if not isinstance(encoded, str) or len(encoded) > 4 * ((TEXT_LIMIT + 2) // 3):
        raise Error("text_limit", "仅支持编辑 1 MiB 以内的完整文件")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise Error("invalid_text", "无效的文本内容") from exc
    if len(raw) > TEXT_LIMIT:
        raise Error("text_limit", "保存的文件超过 1 MiB")
    codec = "utf-16" if raw.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)) else "utf-8-sig"
    try:
        text = raw.decode(codec)
    except UnicodeError as exc:
        raise Error("invalid_text", "仅支持 UTF-8 或带 BOM 的 UTF-16 文本") from exc
    if any(ord(c) < 32 and c not in "\r\n\t\f" for c in text):
        raise Error("invalid_text", "二进制内容不可在文本编辑器保存")
    if same and info and version(info) != args.get("version"):
        raise Error("file_changed", "文件已被修改；请重新载入或另存草稿")
    fd, temp = tempfile.mkstemp(dir=target.parent, prefix=".bridge-edit-")
    staged = Path(temp)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        if info and stat.S_ISREG(info.st_mode):
            os.chmod(staged, info.st_mode & 0o777)
        if same:
            try:
                current = version(selected.stat())
            except FileNotFoundError:
                current = None
            if selected.resolve() != source or current != args.get("version"):
                raise Error("file_changed", "文件已被修改；请重新载入或另存草稿")
            os.replace(staged, target)
        else:
            try:
                exclusive_rename(staged, target)
            except FileExistsError as exc:
                raise Error("file_exists", "另存位置已存在，请选其它文件名") from exc
    finally:
        staged.unlink(missing_ok=True)
    final = target.stat()
    return {"path": str(target), "name": target.name, "size": final.st_size, "modified": final.st_mtime_ns // 1_000_000,
            "version": version(final), "kind": "file"}
