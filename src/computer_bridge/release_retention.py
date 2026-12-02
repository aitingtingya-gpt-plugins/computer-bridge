"""Collect superseded client environments only. Installation and rollback share a lock."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import shutil
import subprocess
import sys
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import unquote

log = logging.getLogger(__name__)
finished = {"completed", "failed", "cancelled", "rolled_back"}


class MaintenanceBusy(RuntimeError):
    pass


@contextmanager
def maintenance_lock(base: Path):
    base.mkdir(parents=True, exist_ok=True)
    with (base / "release-maintenance.lock").open("a+b") as stream:
        if os.name == "nt":
            import msvcrt
            if not stream.seek(0, 2):
                stream.write(b"0")
                stream.flush()
            stream.seek(0)
            try:
                msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
            except OSError as exc:
                raise MaintenanceBusy("另一个安装或清理正在运行") from exc
        else:
            import fcntl
            try:
                fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError as exc:
                raise MaintenanceBusy("另一个安装或清理正在运行") from exc
        yield


def _managed(path: Path) -> bool:
    if path.is_symlink() or path.is_junction() or not path.is_dir() or path.is_mount():
        return False
    return bool(re.fullmatch(r"(?:bootstrap|update)-[0-9a-f]{12}|u[1-9][0-9]*", path.name)) or (
        (path / "source/src/computer_bridge/__init__.py").is_file() and (path / "env/pyvenv.cfg").is_file())


def _process_paths() -> str:
    # Legacy launchers do not take pins. macOS may rewrite the venv interpreter
    # in argv, but its extension libraries, cwd and open files remain visible.
    if os.name == "nt":
        from .legacy_windows import process_snapshot
        return "\n".join(str(row.get(k) or "") for row in process_snapshot().values()
                         for k in ("executable", "command"))
    argv = subprocess.check_output(["ps", "-axww", "-o", "command="], timeout=20)
    if sys.platform == "darwin":
        argv += subprocess.check_output(["/usr/sbin/lsof", "-nP", "-w", "-u", str(os.getuid()), "-Fn"], timeout=30)
    return os.fsdecode(argv)


def _refs(value):
    if isinstance(value, dict):
        for item in value.values():
            yield from _refs(item)
    elif isinstance(value, list):
        for item in value:
            yield from _refs(item)
    elif isinstance(value, str):
        yield unquote(value)


def _norm(value):
    return os.path.normcase(value).replace("\\", "/")


def _load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def _pin_ids(base):
    ids = set()
    for pin in (base / "release-pins").glob("*.*"):
        try:
            pid = int(pin.name.partition(".")[0])
            if os.name == "nt":
                from .update_control import helper_running
                live = helper_running(pid)
            else:
                try:
                    os.kill(pid, 0)
                    live = True
                except ProcessLookupError:
                    live = False
            if live:
                ids.add(pin.read_text(encoding="utf-8"))
            else:
                pin.unlink(missing_ok=True)
        except FileNotFoundError:
            continue
    return ids


def collect_releases(base: Path, *, failed_candidate: Path | None = None) -> dict:
    """Call under maintenance_lock, after success or rollback; never stop a reader."""
    base = base.resolve()
    root = base / "releases"
    marker = base / "release-cleanup.pending"
    result = {"removed": [], "deferred": []}
    if root.is_symlink() or root.is_junction():
        return result
    entries = [p for p in root.iterdir() if _managed(p)] if root.is_dir() else []
    if not entries:
        marker.unlink(missing_ok=True)
        return result
    active_path = base / "active.json"
    if active_path.exists():
        active = _load(active_path)
        active_id = active["id"]
    else:
        if not failed_candidate:
            return result
        entries = [path for path in entries if path == failed_candidate.parent.resolve() / failed_candidate.name]
        active = {}
        active_id = None
    candidates = [p for p in entries if p.name != active_id]
    if not candidates:
        marker.unlink(missing_ok=True)
        return result
    # Leave a retry request before any OS enumeration or removal can fail.
    marker.touch()
    # Legacy module installs stored their wheels inside another release. Rebase
    # those wheel files under the maintenance lock before removing their source.
    modules = active.get("modules", {})
    if failed_candidate is None and any(
        (wheel := Path(item["wheel"])).is_relative_to(root) and not wheel.is_relative_to(root / active_id)
        for item in modules.values()
    ):
        from .common import save
        from .module_dependencies import persist_module_wheels
        active["modules"] = persist_module_wheels(base, modules)
        save(active_path, active)
    pins = _pin_ids(base)
    config = _load(base / "device.json") if (base / "device.json").is_file() else {}
    refs = [active, config]
    workspaces = base / "workspaces.json"
    if workspaces.exists():
        refs.append(_load(workspaces))
    refs.extend(str(p.resolve()) for p in (base / "bin").glob("*") if p.is_symlink())
    launcher_python = base / "launcher-python.txt"
    if launcher_python.exists():
        refs.append(launcher_python.read_text(encoding="utf-8").strip())
    for jobfile in (base / "updates/jobs").glob("*.json"):
        job = _load(jobfile)
        if job["state"] not in finished:
            pins.add(job["id"])
            pins.add((job.get("previous") or {}).get("id"))
            refs.append(job)
    # Preserve active legacy module/dependency references before deleting any tree.
    text = _norm("\n".join(_refs(refs)) + "\n" + _process_paths() + "\n" + sys.prefix)
    for path in candidates:
        prefix = _norm(str(path))
        if path.name in pins or re.search(re.escape(prefix) + r'''(?:/|\s|["']|$)''', text):
            result["deferred"].append(path.name)
            continue
        try:
            shutil.rmtree(path)
        except OSError as exc:
            log.info("release cleanup deferred %s: %s", path.name, exc)
            result["deferred"].append(path.name)
        else:
            result["removed"].append(path.name)
    if not result["deferred"]:
        marker.unlink(missing_ok=True)
    return result


def cleanup_after_install(base: Path, *, failed_candidate: Path | None = None):
    """Best effort: cleanup errors must never turn a healthy update into a rollback."""
    try:
        return collect_releases(base, failed_candidate=failed_candidate)
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as exc:
        log.warning("release cleanup deferred: %s", exc)
        return None


def locked_cleanup(base):
    try:
        with maintenance_lock(base):
            return cleanup_after_install(base)
    except MaintenanceBusy:
        return None


async def retry_deferred(base):
    # First run also handles a crashed installer that never scheduled cleanup.
    await asyncio.to_thread(locked_cleanup, base)
    while True:
        await asyncio.sleep(30)
        if (base / "release-cleanup.pending").exists():
            await asyncio.to_thread(locked_cleanup, base)
