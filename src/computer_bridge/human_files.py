"""Filesystem actions for a signed-in human. Never registered as model tools."""
from __future__ import annotations

import os
import stat
from pathlib import Path

from .common import Error, Json
from .file_preview import read_preview, version
from .file_workspace import locations, mutate
from .human_file_edits import save_text
from .human_file_jobs import FileJobs
from .transfers import Transfers

PAGE = 128
TEXT_BYTES = 64 * 1024


def absolute(value: str) -> Path:
    if not isinstance(value, str) or not Path(value).is_absolute():
        raise Error("invalid_path", "请输入这台电脑上的绝对路径")
    return Path(value).resolve()


def file_type(p: Path) -> str:
    return {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif",
            ".webp": "image/webp", ".pdf": "application/pdf"}.get(p.suffix.lower(), "")


class HumanFiles:
    def __init__(self, home: Path):
        self.transfers = Transfers(home / "user-file-transfers", lambda _s, p, _w: absolute(p))
        self.transfers.reap()
        self.jobs = FileJobs()

    def close(self) -> None:
        self.jobs.close()

    def call(self, args: Json) -> Json:
        action = args["action"]
        if action == "text_save":
            return save_text(args)
        if action in {"find", "copy_items", "move_items", "job_status", "job_cancel", "revoke_jobs"}:
            return self.jobs.call(args)
        if action in {"preview_stat", "preview_read", "preview_thumbnail"}:
            return read_preview(absolute(args["path"]), args)
        if action == "roots":
            return locations()
        if action in {"mkdir", "rename", "trash", "delete"}:
            return mutate(args)
        if action == "list":
            p = absolute(args["path"])
            offset = args.get("offset", 0)
            if type(offset) is not int or offset < 0:
                raise Error("invalid_range", "无效的目录位置")
            def order(entry: os.DirEntry[str]) -> tuple[bool, str, str]:
                try:
                    folder = entry.is_dir()
                except OSError:
                    folder = False
                return (not folder, entry.name.casefold(), entry.name)
            with os.scandir(p) as scan:
                query = str(args.get("filter", "")).casefold()
                entries = [e for e in scan if not query or query in e.name.casefold()]
            sort = args.get("sort", "name")
            reverse = bool(args.get("descending"))
            if sort in {"size", "modified", "type"}:
                def field(e):
                    try:
                        value = e.stat().st_size if sort == "size" else e.stat().st_mtime_ns if sort == "modified" else Path(e.name).suffix.casefold()
                    except OSError:
                        value = "" if sort == "type" else -1
                    return value, e.name.casefold(), e.name
                entries.sort(key=field, reverse=reverse)
            else:
                entries.sort(key=lambda e: (e.name.casefold(), e.name), reverse=reverse)
            entries.sort(key=lambda e: order(e)[0])
            rows: list[Json] = []
            for item in entries[offset:offset + PAGE]:
                try:
                    # Windows DirEntry.stat() does not provide the file identity used by previews.
                    info = os.stat(item.path) if os.name == "nt" else item.stat()
                except OSError:
                    rows.append({"name": item.name, "path": item.path, "kind": "unavailable"})
                    continue
                kind = "dir" if stat.S_ISDIR(info.st_mode) else "file" if stat.S_ISREG(info.st_mode) else "unavailable"
                rows.append({"name": item.name, "path": item.path, "kind": kind, "size": info.st_size,
                               "modified": int(info.st_mtime * 1000), "version": version(info)})
            return {"path": str(p), "parent": str(p.parent), "entries": rows,
                    "total": len(entries), "next": offset + PAGE if offset + PAGE < len(entries) else None}
        if action == "preview":
            p = absolute(args["path"])
            info = p.stat()
            if not stat.S_ISREG(info.st_mode):
                raise Error("unsupported_file", "仅支持预览普通文件")
            offset = args.get("offset", 0)
            if type(offset) is not int or not 0 <= offset <= info.st_size:
                raise Error("invalid_range", "无效的文件位置")
            base = {"name": p.name, "size": info.st_size, "modified": int(info.st_mtime * 1000)}
            mime = file_type(p)
            if mime:
                return {**base, "type": mime}
            with p.open("rb") as stream:
                stream.seek(offset)
                raw = stream.read(TEXT_BYTES + 4)
            text = raw[:TEXT_BYTES]
            # Leave an incomplete UTF-8 code point for the next page.
            if len(raw) > TEXT_BYTES:
                while len(text) >= TEXT_BYTES - 3 and raw[len(text)] & 0xc0 == 0x80:
                    text = text[:-1]
            try:
                decoded = text.decode("utf-8")
            except UnicodeDecodeError:
                return {**base, "type": "binary"}
            if "\x00" in decoded:
                return {**base, "type": "binary"}
            return {**base, "type": "markdown" if p.suffix.lower() in {".md", ".markdown"} else "text",
                    "text": decoded, "next": offset + len(text) if offset + len(text) < info.st_size else None}
        session = args["session"]
        allowed = {"upload_begin": ("path","size","sha256","overwrite","request_key"), "download_begin": ("path","request_key"),
                   "upload_status": ("transfer_id",), "upload_write": ("transfer_id","offset","data_base64"),
                   "upload_commit": ("transfer_id",), "upload_cancel": ("transfer_id",),
                   "download_status": ("transfer_id",), "download_read": ("transfer_id","offset","length","etag"),
                   "download_cancel": ("transfer_id",), "download_commit": ("transfer_id",)}
        if action not in allowed:
            raise Error("unknown_action", "未知文件操作")
        result = getattr(self.transfers, action)(session, **{k: args[k] for k in allowed[action] if k in args})
        if action in {"upload_begin", "download_begin"}:
            p = absolute(args["path"])
            return {**result, "name": p.name, "mime": file_type(p)}
        return result
