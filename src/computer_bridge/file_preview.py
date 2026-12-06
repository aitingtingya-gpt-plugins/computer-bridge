"""Positional reads for browser previews. These do not create download jobs or hash the file."""
from __future__ import annotations
import base64
import hashlib
import mimetypes
import os
import stat
from pathlib import Path
from .common import Error, Json

SLICE = 512 * 1024

def version(info: os.stat_result) -> str:
    # Windows stat() and fstat() agree on creation time, not always st_ctime_ns.
    identity_time = info.st_birthtime_ns if os.name == "nt" else info.st_ctime_ns
    signature = f"{info.st_dev}:{info.st_ino}:{info.st_size}:{info.st_mtime_ns}:{identity_time}"
    return hashlib.blake2s(signature.encode(), digest_size=16).hexdigest()

def read_preview(path: Path, args: Json) -> Json:
    # Validate the descriptor used for the read, including files replaced between listing and selection.
    if not stat.S_ISREG(path.stat().st_mode):
        raise Error("unsupported_file", "仅支持预览普通文件")
    with path.open("rb") as stream:
        info = os.fstat(stream.fileno())
        tag = version(info)
        if args.get("version") and args["version"] != tag:
            raise Error("file_changed", "文件已经更改，请刷新目录")
        result = {"version": tag, "name": path.name, "size": info.st_size, "modified": info.st_mtime_ns // 1_000_000,
                  "mime": mimetypes.guess_type(path.name)[0] or "application/octet-stream"}
        if args["action"] == "preview_stat":
            return result
        if args["action"] == "preview_thumbnail":
            from .preview_thumbnail import thumbnail
            mime, data = thumbnail(path)
            if version(path.stat()) != tag:
                raise Error("file_changed", "文件已经更改，请刷新目录")
            return {**result, "mime": mime, "data": base64.b64encode(data).decode("ascii")}
        start, length = args.get("offset", 0), args.get("length", SLICE)
        if type(start) is not int or type(length) is not int or not 0 <= start <= info.st_size or not 0 < length <= SLICE:
            raise Error("invalid_range", "预览范围无效")
        stream.seek(start)
        data = stream.read(length)
        if version(os.fstat(stream.fileno())) != tag:
            raise Error("file_changed", "读取期间文件已经更改，请刷新目录")
        return {**result, "offset": start, "data": base64.b64encode(data).decode("ascii")}
