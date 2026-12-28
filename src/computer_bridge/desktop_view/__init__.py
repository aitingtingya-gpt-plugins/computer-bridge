"""One-shot desktop view for a signed-in human. No model tools or durable image receipts."""

from __future__ import annotations

import asyncio
import json
import os
import subprocess
import sys
from collections.abc import Awaitable, Callable

from ..common import Error, Json

Progress = Callable[[str], Awaitable[None]]


async def _native_request(args: Json, progress: Progress) -> Json:
    # Native UI frameworks need a main thread. The child owns the entire
    # switch/capture/restore operation, even if the websocket has gone away.
    proc = await asyncio.create_subprocess_exec(
        sys.executable,
        "-P",
        "-m",
        "computer_bridge.desktop_view",
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
    )
    assert proc.stdin and proc.stdout
    proc.stdin.write(json.dumps(args).encode())
    proc.stdin.close()
    while line := await proc.stdout.readline():
        if line.rstrip() == b"result":
            break
        await progress(line.decode("ascii").strip())
    data = await proc.stdout.read()
    if await proc.wait() or not data:
        raise Error("desktop_unavailable", "无法启动桌面截图组件，请检查电脑端安装")
    reply = json.loads(data)
    if "error" in reply:
        raise Error(reply["error"]["code"], reply["error"]["message"])
    return reply


class DesktopView:
    """Serialize desktop changes per agent. Never queue a stale click."""

    def __init__(self) -> None:
        self.pending: asyncio.Task[Json] | None = None

    @property
    def busy(self) -> bool:
        return self.pending is not None and not self.pending.done()

    def _finish(self, task: asyncio.Task[Json]) -> None:
        if self.pending is task:
            self.pending = None
        if not task.cancelled():
            task.exception()  # Observe errors even when the caller disconnected.

    async def run(self, args: Json, progress: Progress) -> Json:
        if self.busy:
            raise Error("desktop_busy", "电脑正在获取桌面画面，请稍后重试")
        task = asyncio.create_task(_native_request(args, progress))
        self.pending = task
        task.add_done_callback(self._finish)
        return await asyncio.shield(task)

    async def close(self) -> None:
        if self.pending:
            await asyncio.gather(self.pending, return_exceptions=True)
