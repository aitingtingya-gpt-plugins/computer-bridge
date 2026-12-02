"""Cancelable, device-local workbench file jobs; payload bytes never transit the hub."""
from __future__ import annotations

import errno
import fnmatch
import os
import shutil
import stat
import tempfile
import threading
import time
from pathlib import Path
from typing import Any

from .common import Error, Json, uid
from .file_workspace import entry
from .human_file_edits import exclusive_rename

LEASE = 90.0
SEARCH_LIMIT = 500


class Cancelled(Exception):
    pass


class Job:
    def __init__(self, owner: str, action: str):
        self.id = uid("file")
        self.owner, self.action = owner, action
        self.cv = threading.Condition()
        self.cancelled = False
        self.lease = time.monotonic() + LEASE
        self.done_at = 0.0
        self.rows: list[Json] = []
        self.data: Json = {"state": "running", "processed": 0, "bytes": 0, "sequence": 0}

    def check(self) -> None:
        if self.cancelled or time.monotonic() > self.lease:
            raise Cancelled

    def change(self, **changes: Any) -> None:
        with self.cv:
            self.data.update(changes)
            self.data["sequence"] += 1
            self.cv.notify_all()

    def append(self, row: Json) -> None:
        with self.cv:
            self.rows.append(row)
            self.change(processed=len(self.rows))

    def status(self, seen: int, offset: int, wait: bool = True) -> Json:
        with self.cv:
            self.lease = time.monotonic() + LEASE
            if wait and self.data["sequence"] == seen and not self.done_at:
                self.cv.wait(8)
            page = self.rows[offset:offset + 64]
            return {**self.data, "job_id": self.id, "rows": page, "offset": offset + len(page),
                    "more": offset + len(page) < len(self.rows)}

    def stop(self) -> None:
        with self.cv:
            self.cancelled = True
            self.cv.notify_all()


def _absolute(value: str) -> Path:
    if not isinstance(value, str) or not Path(value).is_absolute():
        raise Error("invalid_path", "请输入目标电脑上的绝对目录")
    return Path(value).resolve(strict=True)


def _search(job: Job, args: Json) -> None:
    root, query = _absolute(args["path"]), str(args.get("query", "")).casefold().strip()
    if not query or not root.is_dir():
        raise Error("invalid_query", "请选择目录并输入文件名")
    pattern = any(c in query for c in "*?[")
    pending = [root]
    skipped = 0
    while pending:
        job.check()
        directory = pending.pop()
        try:
            with os.scandir(directory) as entries:
                for e in entries:
                    job.check()
                    try:
                        folder = e.is_dir(follow_symlinks=False)
                        if folder and not (os.name == "nt" and os.path.isjunction(e.path)):
                            pending.append(Path(e.path))
                        name = e.name.casefold()
                        if fnmatch.fnmatchcase(name, query) if pattern else query in name:
                            job.append({"path": e.path, "parent": str(directory), "name": e.name,
                                        "kind": "dir" if folder else "file"})
                            if len(job.rows) >= SEARCH_LIMIT:
                                job.change(limited=True, inaccessible=skipped)
                                return
                    except OSError:
                        skipped += 1
        except OSError:
            if directory == root:
                raise
            skipped += 1
    job.change(inaccessible=skipped)


def _delete(p: Path) -> None:
    if p.is_symlink() or not p.is_dir():
        p.unlink()
    else:
        shutil.rmtree(p)


def _ident(p: Path) -> tuple[int, int, int, int, int]:
    s = p.lstat()
    return s.st_dev, s.st_ino, s.st_mode, s.st_size, s.st_mtime_ns


def _copy(src: Path, dest: Path, job: Job, facts: dict[Path, tuple[int, ...]]) -> None:
    job.check()
    sig = facts[src] = _ident(src)
    mode = sig[2]
    if stat.S_ISLNK(mode):
        dest.symlink_to(os.readlink(src), target_is_directory=src.is_dir())
    elif os.name == "nt" and os.path.isjunction(src):
        raise Error("unsupported_file", "此操作不跟随 Windows 目录联接")
    elif stat.S_ISDIR(mode):
        dest.mkdir()
        for child in src.iterdir():
            _copy(child, dest / child.name, job, facts)
        shutil.copystat(src, dest, follow_symlinks=False)
    elif stat.S_ISREG(mode):
        with src.open("rb") as inp, dest.open("xb") as out:
            while chunk := inp.read(1024 * 1024):
                job.check()
                out.write(chunk)
                with job.cv:
                    job.data["bytes"] += len(chunk)
        shutil.copystat(src, dest, follow_symlinks=False)
    else:
        raise Error("unsupported_file", "不能复制设备文件或管道")
    if _ident(src) != sig:
        raise Error("file_changed", "复制期间源文件发生变化")


def _name(src: Path, dest: Path, policy: str) -> Path | None:
    target = dest / src.name
    if not os.path.lexists(target):
        return target
    if policy == "skip":
        return None
    if policy == "replace":
        if src == target or target in src.parents:
            raise Error("same_file", "不能替换源项目或包含它的目录")
        return target
    i = 2
    ext = "" if src.is_dir() else src.suffix
    stem = src.name[:-len(ext)] if ext else src.name
    while os.path.lexists(candidate := dest / f"{stem} ({i}){ext}"):
        i += 1
    return candidate


def _item(job: Job, src: Path, dest: Path, policy: str, move: bool) -> Json:
    job.check()
    if not os.path.lexists(src):
        raise Error("source_missing", "源项目已不存在")
    if (src == dest or src in dest.parents) and not src.is_symlink():
        raise Error("invalid_destination", "不能放入项目自身或其子目录")
    target = _name(src, dest, policy)
    if target is None:
        return {"path": str(src), "status": "skipped"}
    # Nobody sees a partly filled destination. On a different volume the source
    # is only removed once the complete destination has been published.
    with tempfile.TemporaryDirectory(prefix=".bridge-job-", dir=dest) as td:
        stage, backup = Path(td) / "new", Path(td) / "old"
        direct = move and src.lstat().st_dev == dest.stat().st_dev
        facts: dict[Path, tuple[int, ...]] = {}
        if not direct:
            _copy(src, stage, job, facts)
        job.check()
        if policy == "replace" and os.path.lexists(target):
            exclusive_rename(target, backup)
        try:
            source = src if direct else stage
            while True:
                try:
                    exclusive_rename(source, target)
                    break
                except OSError as exc:
                    if direct and exc.errno == errno.EXDEV:
                        direct = False
                        _copy(src, stage, job, facts)
                        job.check()
                        source = stage
                        continue
                    if exc.errno == errno.EEXIST and policy in ("skip", "keep"):
                        candidate = _name(src, dest, policy)
                        if candidate is None:
                            return {"path": str(src), "status": "skipped"}
                        target = candidate
                        continue
                    raise
        except BaseException:
            if os.path.lexists(backup):
                # Restore the old entry; keep it beside the target if another
                # writer created that name in the meantime.
                if os.path.lexists(target):
                    exclusive_rename(backup, dest / (".bridge-recovered-" + uid("file")))
                else:
                    exclusive_rename(backup, target)
            raise
        if move and not direct:
            if any(_ident(p) != sig for p, sig in facts.items()):
                raise Error("file_changed", "目标已复制，源在复制期间发生变化，已保留源")
            _delete(src)
    return {"path": str(src), "destination": str(target), "status": "done"}


class FileJobs:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.jobs: dict[str, Job] = {}
        self.threads: set[threading.Thread] = set()

    def call(self, args: Json) -> Json:
        action, owner = args["action"], args["session"] + "|" + str(args.get("grant", ""))
        with self.lock:
            if action == "revoke_jobs":
                for j in self.jobs.values():
                    if j.owner.partition("|")[0] == args["session"]:
                        j.stop()
                return {"ok": True}
            now = time.monotonic()
            self.jobs = {k: j for k, j in self.jobs.items() if not j.done_at or now - j.done_at < 300}
            if action in ("job_status", "job_cancel"):
                job = self.jobs.get(args.get("job_id", ""))
                if not job or job.owner != owner:
                    raise Error("job_missing", "找不到此文件操作")
            else:
                if sum(not j.done_at and j.owner == owner for j in self.jobs.values()) >= 4:
                    raise Error("busy", "已有四个文件操作，请等待或取消")
                job = Job(owner, action)
                self.jobs[job.id] = job
                thread = threading.Thread(target=self._run, args=(job, args), daemon=True)
                self.threads.add(thread)
                thread.start()
                return job.status(-1, 0, False)
        if action == "job_cancel":
            job.stop()
        offset = args.get("offset", 0)
        if type(offset) is not int or offset < 0:
            raise Error("invalid_range", "无效的任务结果位置")
        return job.status(args.get("seen", -1), offset, action == "job_status")

    def _run(self, job: Job, args: Json) -> None:
        final: Json = {"state": "done"}
        try:
            if job.action == "find":
                _search(job, args)
            else:
                dest, paths, policy = _absolute(args["destination"]), args.get("paths"), args.get("policy", "skip")
                if not dest.is_dir() or not isinstance(paths, list) or not 1 <= len(paths) <= 256 or policy not in ("skip", "keep", "replace"):
                    raise Error("invalid_request", "请选择 1 至 256 个项目、目标目录及重名处理方式")
                for path in dict.fromkeys(paths):
                    job.check()
                    try:
                        row = _item(job, entry(path), dest, policy, job.action == "move_items")
                    except (OSError, Error) as err:
                        row = {"path": path, "status": "failed", "error": str(err)}
                    job.append(row)
        except Cancelled:
            final = {"state": "cancelled"}
        except (OSError, Error, ValueError, TypeError, KeyError, RecursionError) as err:
            final = {"state": "failed", "error": str(err)}
        finally:
            with job.cv:
                job.done_at = time.monotonic()
                job.change(**final)
            with self.lock:
                self.threads.discard(threading.current_thread())

    def busy(self) -> int:
        with self.lock:
            return sum(not j.done_at for j in self.jobs.values())

    def close(self) -> None:
        with self.lock:
            for j in self.jobs.values():
                j.stop()
            threads = list(self.threads)
        for thread in threads:
            thread.join()
