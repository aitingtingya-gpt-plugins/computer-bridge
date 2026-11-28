"""Unread counts for human terminal views. Only observed message watermarks are acknowledged."""
from __future__ import annotations

import asyncio
import contextlib
import json
from collections.abc import Callable, Iterable

import httpx2
from websockets.exceptions import WebSocketException

from .chat_client import ChatClient
from .common import Error, Json


class ChatUnread:
    def __init__(self, client: ChatClient, invalidate: Callable[[], None]) -> None:
        self.client, self.invalidate = client, invalidate
        self.states: dict[str, tuple[int, int]] = {}
        self.ids: set[str] = set()
        self.dirty: set[str] = set()
        self.wake = asyncio.Event()
        self.listener: asyncio.Task[None] | None = None
        self.closing: set[asyncio.Task[None]] = set()
        self.writer: asyncio.Task[None] | None = None
        self.pending: dict[str, int] = {}

    def merge(self, row: Json) -> bool:
        if "ai_seq" not in row or "read_ai_seq" not in row:
            return False
        cid = str(row.get("chat_id") or row["id"])
        total, read = self.states.get(cid, (0, 0))
        state = max(total, int(row["ai_seq"])), max(read, int(row["read_ai_seq"]))
        self.states[cid] = state
        return state != (total, read)

    def title(self, cid: str, title: str) -> str:
        total, read = self.states.get(cid, (0, 0))
        return f"〔{total-read} 条未读〕{title}" if total > read else title

    def watch(self, rows: Iterable[Json]) -> None:
        """A single auth-scoped listener covers all loaded pages, only while a list is visible."""
        ids: set[str] = set()
        for row in rows:
            if "ai_seq" in row:
                self.merge(row)
                ids.add(str(row["id"]))
        added = ids - self.ids
        self.ids = ids
        self.dirty.intersection_update(ids)
        if not ids:
            if self.listener:
                task = self.listener
                self.closing.add(task)
                task.add_done_callback(self.closing.discard)
                task.cancel()
                self.listener = None
        else:
            self.dirty.update(added)
            if added:
                self.wake.set()
            if not self.listener or self.listener.done():
                self.listener = asyncio.create_task(self._listen())

    async def _listen(self) -> None:
        identity = self.client.identity
        delay = 1
        while self.ids and self.client.identity == identity and self.client.authenticated:
            try:
                async with self.client.live(None) as socket:
                    async def receive() -> None:
                        async for raw in socket:
                            event = json.loads(raw)
                            if event.get("type") == "chat.list.ready":
                                self.dirty.update(self.ids)
                            elif event.get("type") == "chat.list.changed" and event.get("chat_id") in self.ids:
                                self.dirty.add(event["chat_id"])
                            else:
                                continue
                            self.wake.set()

                    async def update() -> None:
                        while True:
                            await self.wake.wait()
                            await asyncio.sleep(.05)
                            self.wake.clear()
                            ids = sorted(self.dirty & self.ids)
                            self.dirty.clear()
                            changed = False
                            for i in range(0, len(ids), 100):
                                batch = ids[i:i+100]
                                page = await self.client.action("unread", chat_ids=batch)
                                if identity != self.client.identity:
                                    return
                                for row in page["chats"]:
                                    if row["chat_id"] in self.ids:
                                        changed |= self.merge(row)
                                for cid in set(batch) - {row["chat_id"] for row in page["chats"]}:
                                    changed |= self.states.pop(cid, None) is not None
                            if changed:
                                self.invalidate()

                    tasks = [asyncio.create_task(receive()), asyncio.create_task(update())]
                    try:
                        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
                        for task in done:
                            task.result()
                    finally:
                        for task in tasks:
                            task.cancel()
                        await asyncio.gather(*tasks, return_exceptions=True)
            except (Error, WebSocketException, httpx2.HTTPError, OSError):
                pass
            await asyncio.sleep(delay)
            delay = min(15, delay * 2)

    def seen(self, cid: str, through: int) -> None:
        if through <= max(self.states.get(cid, (0, 0))[1], self.pending.get(cid, 0)):
            return
        self.pending[cid] = through
        if not self.writer or self.writer.done():
            self.writer = asyncio.create_task(self._acknowledge())

    async def _acknowledge(self) -> None:
        identity = self.client.identity
        delay = 1
        while self.pending and self.client.identity == identity and self.client.authenticated:
            cid = next(iter(self.pending))
            through = self.pending[cid]
            try:
                state = await self.client.action("read", chat_id=cid, through_ai_seq=through)
            except Error:
                self.pending.pop(cid, None)
                continue
            except (httpx2.HTTPError, OSError):
                await asyncio.sleep(delay)
                delay = min(15, delay * 2)
                continue
            if identity != self.client.identity:
                return
            if self.merge(state):
                self.invalidate()
            if self.pending.get(cid) == through:
                self.pending.pop(cid)
            delay = 1

    async def close(self) -> None:
        for task in (self.listener, self.writer, *self.closing):
            if task:
                task.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await task
        self.listener = self.writer = None
        self.ids.clear()
        self.dirty.clear()
        self.states.clear()
        self.pending.clear()
        self.wake.clear()
