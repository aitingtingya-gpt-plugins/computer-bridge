"""A device owns its native PTYs across outbound WebSocket connections."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import shutil
from collections.abc import Awaitable, Callable
from pathlib import Path

from websockets.exceptions import WebSocketException

from .common import Json

log = logging.getLogger(__name__)


class HumanTerminals:
    def __init__(self, node: str | None):
        self.node = node
        self.process: asyncio.subprocess.Process | None = None
        self.reader: asyncio.Task | None = None
        self.send: Callable[[Json], Awaitable[None]] | None = None
        self.active: dict[str, str] = {}
        self.processes: set[str] = set()

    def busy(self) -> int:
        return len(self.processes)

    async def _read(self, process: asyncio.subprocess.Process) -> None:
        assert process.stdout
        try:
            while line := await process.stdout.readline():
                event = json.loads(line)
                if event.get("type") == "terminal_lifecycle":
                    if event.get("active"):
                        self.processes.add(event["id"])
                    else:
                        self.processes.discard(event["id"])
                    continue
                if self.send:
                    try:
                        await self.send(event)
                    except (WebSocketException, OSError, TimeoutError):
                        log.debug("Terminal attachment disconnected; its next attachment receives a fresh screen")
        finally:
            await process.wait()
            if self.process is process:
                self.process = None
                self.processes.clear()
                if self.send:
                    for sid, channel in list(self.active.items()):
                        try:
                            await self.send({"type": "terminal_event", "id": sid, "channel": channel,
                                             "frame": {"type": "error", "message": "设备终端进程已退出"}})
                        except (WebSocketException, OSError, TimeoutError):
                            break
                self.active.clear()

    async def command(self, value: Json) -> None:
        creating = value["action"] == "open" and not value.get("resume")
        if creating:
            self.processes.add(value["id"])
        try:
            await self._command(value)
        except BaseException:
            if creating:
                self.processes.discard(value["id"])
            raise

    async def _command(self, value: Json) -> None:
        if self.process is None:
            if value["action"] != "open":
                return
            node = self.node or os.environ.get("COMPUTER_BRIDGE_NODE") or shutil.which("node")
            if not node:
                raise RuntimeError("终端运行组件未安装")
            self.process = await asyncio.create_subprocess_exec(
                node, str(Path(__file__).parent / "native/terminal-runtime.mjs"),
                stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, limit=8*1024*1024,
                creationflags=0x08000000 if os.name == "nt" else 0,
            )
            self.reader = asyncio.create_task(self._read(self.process))
        if value["action"] == "open":
            self.active[value["id"]] = value["channel"]
        elif value["action"] == "kill" or (
            value["action"] == "detach" and self.active.get(value["id"]) == value.get("channel")
        ):
            self.active.pop(value["id"], None)
        assert self.process.stdin
        self.process.stdin.write((json.dumps(value, ensure_ascii=False) + "\n").encode())
        await self.process.stdin.drain()

    async def detached(self) -> None:
        self.send = None
        self.active.clear()
        if self.process:
            try:
                await self.command({"action": "disconnect"})
            except (BrokenPipeError, ConnectionError):
                pass

    async def close(self) -> None:
        if self.process and self.process.stdin:
            self.process.stdin.close()
        if self.reader:
            await self.reader
