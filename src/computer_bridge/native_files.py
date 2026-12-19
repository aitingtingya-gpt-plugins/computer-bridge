"""JSON transport to the vendored DSH file services; never retries a lost mutation."""

from __future__ import annotations

import atexit
import asyncio
import contextlib
from concurrent.futures import Future
import json
import os
import shutil
import subprocess
import threading
from pathlib import Path

from .common import Error, Json


def _runtime_options() -> dict:
    """Hide the transport window while preserving the console inherited by DSH."""
    if os.name != "nt":
        return {}
    startup = subprocess.STARTUPINFO()
    startup.dwFlags |= subprocess.STARTF_USESHOWWINDOW
    startup.wShowWindow = subprocess.SW_HIDE
    return {"startupinfo": startup}


class FileRuntime:
    """One stream writer, independent waiters, and one reader for each Node process."""

    def __init__(self, node: str):
        self.node = node
        self.writer = threading.Lock()
        self.state = threading.Lock()
        self.process: subprocess.Popen[str] | None = None
        self.pending: dict[int, Future[Json]] = {}
        self.number = 0

    def _read(self, process: subprocess.Popen[str]) -> None:
        assert process.stdout
        detail = "文件组件已退出"
        try:
            for line in process.stdout:
                response = json.loads(line)
                with self.state:
                    pending = self.pending.pop(response["id"])
                pending.set_result(response)
        except (KeyError, ValueError, OSError) as exc:
            detail = str(exc)
        finally:
            if process.poll() is None:
                process.terminate()
            with self.state:
                if self.process is process:
                    self.process = None
                    for request in self.pending.values():
                        request.set_exception(Error("file_runtime_lost", f"{detail}；未自动重复执行本次操作"))
                    self.pending.clear()
            process.wait()
            process.stdout.close()
            if process.stdin:
                process.stdin.close()

    def call(self, request: Json) -> Json:
        with self.writer:
            with self.state:
                if self.process is None:
                    entry = Path(__file__).parent / "native/files-runtime.mjs"
                    if not entry.is_file():
                        raise Error("runtime_missing", "请安装包含 DSH 文件运行组件的新版安装包")
                    self.process = subprocess.Popen(
                        [self.node, str(entry)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                        text=True, encoding="utf-8", bufsize=1, **_runtime_options(),
                    )
                    threading.Thread(target=self._read, args=(self.process,), daemon=True).start()
                process = self.process
                self.number += 1
                identity = self.number
                future: Future[Json] = Future()
                self.pending[identity] = future
            assert process.stdin
            try:
                process.stdin.write(json.dumps({**request, "id": identity}, ensure_ascii=False) + "\n")
                process.stdin.flush()
            except (ValueError, OSError):
                # The stream reader settles all affected calls with one terminal error.
                process.terminate()
        result = future.result()
        if "error" in result:
            raise Error(result["error"]["code"], result["error"]["message"])
        return result["result"]

    def close(self) -> None:
        with self.writer:
            process = self.process
            if process:
                if process.stdin:
                    process.stdin.close()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


_runtimes: dict[str, FileRuntime] = {}
_runtime_lock = threading.Lock()


def file_call(operation: str, path: Path, args: Json | None = None, node: str | None = None) -> Json:
    executable = node or os.environ.get("COMPUTER_BRIDGE_NODE") or shutil.which("node")
    if not executable:
        raise Error("runtime_missing", "找不到 Node.js 文件运行组件")
    with _runtime_lock:
        runtime = _runtimes.setdefault(executable, FileRuntime(executable))
    return runtime.call({"operation": operation, "path": str(path), "args": args or {}})


def media_call(request: Json, node: str | None = None) -> Json:
    executable = node or os.environ.get("COMPUTER_BRIDGE_NODE") or shutil.which("node")
    entry = Path(__file__).parent / "native/media-runtime.mjs"
    if not executable or not entry.is_file():
        raise Error("runtime_missing", "请安装包含 DSH 媒体运行组件的新版安装包")
    response = subprocess.run(
        [executable, str(entry)], input=json.dumps(request, ensure_ascii=False),
        capture_output=True, text=True, encoding="utf-8", check=False, **_runtime_options(),
    )
    return _media_response(response.stdout, response.stderr, response.returncode)


async def media_call_async(request: Json, node: str | None = None) -> Json:
    executable = node or os.environ.get("COMPUTER_BRIDGE_NODE") or shutil.which("node")
    entry = Path(__file__).parent / "native/media-runtime.mjs"
    if not executable or not entry.is_file():
        raise Error("runtime_missing", "请安装包含 DSH 媒体运行组件的新版安装包")
    process = await asyncio.create_subprocess_exec(
        executable, str(entry), stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE, **_runtime_options(),
    )
    try:
        output, error = await process.communicate(json.dumps(request, ensure_ascii=False).encode("utf-8"))
    finally:
        if process.returncode is None:
            process.terminate()
            await process.wait()
    return _media_response(output.decode("utf-8"), error.decode("utf-8", errors="replace"), process.returncode)


def _media_response(output: str, error: str, returncode: int) -> Json:
    if returncode:
        raise Error("media_runtime_failed", error.strip())
    try:
        result = json.loads(output)
    except ValueError as exc:
        raise Error("media_runtime_failed", "媒体运行组件返回了无效响应") from exc
    if "error" in result:
        raise Error(result["error"]["code"], result["error"]["message"])
    return result["result"]


@atexit.register
def close_file_runtimes() -> None:
    for runtime in _runtimes.values():
        runtime.close()
