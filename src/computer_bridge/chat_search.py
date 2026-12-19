"""Keyboard-driven transcript search shared by Chat and Super Agent."""
from __future__ import annotations

import asyncio
import contextlib
import re

import httpx2
from prompt_toolkit.key_binding import KeyBindings
from prompt_toolkit.key_binding.key_processor import KeyPressEvent
from prompt_toolkit.layout import HSplit, Window
from prompt_toolkit.layout.controls import UIContent, UIControl
from prompt_toolkit.layout.dimension import Dimension
from prompt_toolkit.widgets import Dialog, Label, TextArea

from .chat_cells import display_width, graphemes
from .chat_client import ChatClient
from .chat_dialogs import ChatDialogs, bind_keys
from .chat_transcript import beijing_message_time
from .common import Error, Json


def _line(value: str) -> str:
    return re.sub(r"[\x00-\x1f\x7f-\x9f]+", " ", value)


def _clip(text: str, width: int) -> str:
    if width <= 0:
        return ""
    if display_width(text) <= width:
        return text
    for index, _, size in graphemes(text):
        width -= size
        if width < 1:
            return text[:index] + "…"
    return text


class SearchResults(UIControl):
    """Draw only visible pairs of rows, including for very common keywords."""

    def __init__(self) -> None:
        self.items: list[Json] = []
        self.selected = self.top = 0
        self.page = 1

    def move(self, delta: int) -> None:
        self.selected = max(0, min(len(self.items) - 1, self.selected + delta))

    def create_content(self, width: int, height: int) -> UIContent:
        self.page = max(1, height // 2)
        self.top = min(self.selected, max(self.top, self.selected - self.page + 1))
        self.top = min(self.top, max(0, len(self.items) - self.page))

        def row(line: int) -> list[tuple[str, str]]:
            index = self.top + line // 2
            item = self.items[index]
            active = index == self.selected
            style = "class:chat-choice.selected" if active else "class:chat-choice"
            room = max(1, width - 3)
            if not line % 2:
                author = "用户" if item["role"] == "user" else "智能体"
                stamp = beijing_message_time(item["created_at"])
                title = f'{item["chat_id"]} · {_line(item["title"])}'
                meta = f'  {author} · {item["id"]} · {stamp}'
                title = _clip(title, max(room // 2, room - display_width(meta)))
                return [(style, ("› " if active else "  ") + title),
                        (style + " class:chat-choice.time", _clip(meta, room - display_width(title)))]
            match = _line(item["match"])
            prefix = _line(item["prefix"])
            label = "附件 · " if item["attachment"] else ""
            suffix = _line(item["suffix"])
            remaining = room - display_width(label)
            if display_width(prefix + match + suffix) > remaining:
                budget = min(remaining // 3, remaining - display_width(match))
                size = display_width(prefix)
                if size > budget:
                    for index, cluster, cells in graphemes(prefix):
                        size -= cells
                        if size < budget or size == 0:
                            prefix = "…" + prefix[index + len(cluster):] if budget > 0 else ""
                            break
            first = label + prefix
            match = _clip(match, room - display_width(first))
            tail = _clip(suffix, room - display_width(first + match))
            return [(style, "  " + first), (style + " class:search.match", match), (style, tail)]

        count = min(self.page, len(self.items) - self.top)
        return UIContent(get_line=row, line_count=2 * count, show_cursor=False)


async def search_dialog(dialogs: ChatDialogs, client: ChatClient, device: str, chat_id: str, argument: str) -> Json | None:
    flag = re.match(r"^--(chat|device)(?:\s+|$)", argument)
    if flag and flag[1] == "chat" and not chat_id:
        raise Error("chat_required", "请先打开要搜索的会话")
    local = bool(chat_id) and not (flag and flag[1] == "device")
    query = argument[flag.end():] if flag else argument
    decision: asyncio.Future[Json | None] = asyncio.get_running_loop().create_future()
    field = TextArea(text=query, prompt="关键词  ", multiline=False)
    field.buffer.cursor_position = len(query)
    results = SearchResults()
    keys = KeyBindings()
    status = "输入消息正文或附件名，按 Enter 搜索"
    task: asyncio.Task[None] | None = None

    def tabs() -> list[tuple[str, str]]:
        options = [(True, "本会话 " + chat_id), (False, "本设备 " + device)]
        return [("class:button.focused" if selected == local else "class:hint", (" › " if selected == local else "   ") + text + "  ")
                for selected, text in options if chat_id or not selected]

    async def scan(args: Json) -> None:
        nonlocal status
        scanned = 0
        cursor = None
        try:
            while True:
                page = await client.action("search", **args, cursor=cursor)
                if task is not asyncio.current_task():
                    return
                results.items.extend(page["results"])
                scanned += page["scanned"]
                cursor = page["next_cursor"]
                status = f"正在搜索… 已查 {scanned} 条"
                if not cursor:
                    status = f"共 {len(results.items)} 条匹配消息" if results.items else "没有匹配的消息"
                    return
                dialogs.application.invalidate()
        except (Error, OSError, httpx2.HTTPError) as exc:
            status = "搜索中断 · " + str(exc)
        finally:
            dialogs.application.invalidate()

    def reset(*_: object) -> None:
        nonlocal status, task
        if task:
            task.cancel()
            task = None
        results.items.clear()
        results.selected = results.top = 0
        status = "输入消息正文或附件名，按 Enter 搜索"

    def start() -> None:
        nonlocal status, task
        reset()
        if field.text.strip():
            args: Json = {"query": field.text.strip(), "device_id": device, "scope": "chat" if local else "device"}
            if local:
                args["chat_id"] = chat_id
            status = "正在搜索…"
            task = asyncio.create_task(scan(args))

    @keys.add("tab", eager=True)
    @keys.add("s-tab", eager=True)
    def switch(event: KeyPressEvent) -> None:
        nonlocal local
        if chat_id:
            local = not local
            start()

    @keys.add("up", eager=True)
    @keys.add("down", eager=True)
    @keys.add("pageup", eager=True)
    @keys.add("pagedown", eager=True)
    def move(event: KeyPressEvent) -> None:
        key = event.key_sequence[-1].key
        results.move({"up": -1, "down": 1, "pageup": -results.page, "pagedown": results.page}[key])

    @keys.add("enter", eager=True)
    def select(event: KeyPressEvent) -> None:
        if results.items:
            if not decision.done():
                decision.set_result(results.items[results.selected])
        elif not task or task.done():
            start()

    @keys.add("escape", eager=True)
    def cancel(event: KeyPressEvent) -> None:
        if not decision.done():
            decision.set_result(None)

    field.buffer.on_text_changed += reset
    bind_keys(field.control, keys)
    scope_hint = "Tab 切换范围 · " if chat_id else ""
    hint = scope_hint + "↑↓ 选择 · PgUp/PgDn 翻页 · Enter 搜索/定位 · Esc 关闭"

    def counter() -> str:
        return status + (f"   {results.selected + 1}/{len(results.items)}" if results.items else "")

    body = HSplit([Label(tabs), field, Label(counter, style="class:status"),
                   Window(results, height=Dimension(min=2, preferred=14, max=22), wrap_lines=False),
                   Label(hint, style="class:hint")])
    start()
    try:
        return await dialogs.present(Dialog(title="搜索聊天记录", body=body, width=96), field, decision)
    finally:
        if task:
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
