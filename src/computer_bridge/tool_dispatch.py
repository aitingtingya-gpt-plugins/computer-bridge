"""Admission of independent MCP calls against the device's current DSH tool definitions."""
from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from .common import Json
from .native_files import file_call


class DeviceDispatch:
    """Use DSH admission across separate requests while keeping configuration changes exclusive."""

    def __init__(self, node: str | None):
        self.node = node
        self.turn = asyncio.Lock()
        self.changed = asyncio.Condition()
        self.running = 0

    def locked(self) -> bool:
        return self.turn.locked() or self.running != 0

    async def __aenter__(self) -> None:
        await self.turn.acquire()
        try:
            async with self.changed:
                await self.changed.wait_for(lambda: not self.running)
        except BaseException:
            self.turn.release()
            raise

    async def __aexit__(self, *_: object) -> None:
        self.turn.release()

    @asynccontextmanager
    async def tool(self, method: str, args: Json, revision: int) -> AsyncIterator[None]:
        # Background commands return a job on submission. Their control channel never
        # queues behind file I/O. A changed policy must drain previously admitted calls.
        if (method not in {"computer.files", "computer.image", "computer.web"}
                or (args.get("_access") or {}).get("revision", revision) > revision):
            async with self:
                yield
            return

        payload = args.get("payload", {}) if method == "computer.files" else args
        descriptor = {
            "operation": args["operation"] if method == "computer.files" else method.split(".")[1],
            "payload": {k: payload[k] for k in ("query", "pattern", "line_limit", "line_offset", "url") if k in payload},
        }
        # The admission turn is FIFO. A queued writer holds its place while reads drain.
        async with self.turn:
            mode = await asyncio.to_thread(file_call, "schedule", Path(payload.get("path") or "."), descriptor, self.node)
            async with self.changed:
                limit = mode["limit"] if mode["kind"] == "parallel" else 1
                await self.changed.wait_for(lambda: self.running < limit)
                self.running += 1
            if mode["kind"] == "exclusive":
                try:
                    yield
                finally:
                    async with self.changed:
                        self.running -= 1
                        self.changed.notify_all()
                return
        try:
            yield
        finally:
            async with self.changed:
                self.running -= 1
                self.changed.notify_all()
