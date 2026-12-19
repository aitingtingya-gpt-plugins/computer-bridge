"""The terminal's device settings use the same human API as the web chat."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from pathlib import PurePosixPath, PureWindowsPath
from typing import Any

import httpx2
from prompt_toolkit.key_binding import KeyBindings
from prompt_toolkit.layout import HSplit
from prompt_toolkit.widgets import Button, Dialog, Label, TextArea

from .chat_client import ChatClient
from .chat_dialogs import ChatDialogs, bind_keys, form_navigation
from .common import Error, Json

MODES = {"allow": "直接允许", "ask": "使用前确认", "deny": "禁止调用"}


def access_status(view: Json) -> str:
    if view.get("access_error"):
        return "配置已保存 · " + str(view["access_error"])
    return "配置已应用" if view["applied_revision"] == view["access"]["revision"] else "已保存 · 等待电脑应用"


class DeviceSettings:
    def __init__(self, client: ChatClient, dialogs: ChatDialogs,
                 choose: Callable[..., Awaitable[str | None]], status: Callable[[str], None]):
        self.client, self.dialogs, self.choose, self.status = client, dialogs, choose, status

    async def view(self, device: str) -> Json:
        return await self.client.action("device-access", device_id=device)

    async def save(self, view: Json, action: str, **values: Any) -> Json:
        return await self.client.action("device-access-save", device_id=view["device_id"],
            expected_revision=view["access"]["revision"], action=action, **values)

    async def native_cua(self, device: str, request: Callable[..., Awaitable[Json]], state: Json) -> None:
        title = "桌面操作 · DSH CUA · " + device
        while True:
            info = [{"available": "已开启", "disabled": "已关闭", "restricted": "开启桌面操作需要完全访问权限", "missing": "请重新安装电脑端运行组件",
                     "unsupported": "当前系统暂不支持"}.get(state["state"], state["state"]),
                    state["version"], state["platform"], f'{state["running"]} 个运行中的会话']
            choices = [("status", "刷新状态", "")]
            if state["state"] != "restricted" and state["installed"]:
                choices.append(("disable", "关闭桌面操作", "结束桌面会话") if state["enabled"]
                               else ("enable", "开启桌面操作", ""))
            if state["state"] == "available":
                choices.append(("applications", "已拒绝的应用", "管理原有拒绝记录"))
                permissions = state.get("permissions", {})
                if permissions.get("platform") == "darwin":
                    for key, label in (("accessibility", "辅助功能"), ("screenRecording", "屏幕录制")):
                        info.append(label + ("已授权" if permissions[key] else "未授权"))
                        if not permissions[key]:
                            choices.append((key, "申请" + label, "在目标电脑上授权"))
                    choices.append(("reveal", "在 Finder 中显示", "手动拖入系统权限列表"))
                if permissions.get("platform") == "windows":
                    info.append("可截图" if permissions.get("captureAvailable") else "无法截图")
                    if permissions.get("sessionLocked"):
                        info.append("桌面已锁定")
            action = await self.choose(title, choices + [("close", "返回", "")], description=" · ".join(info))
            if action in (None, "close"):
                return
            if action == "applications":
                apps = [app for app in (await request(action))["applications"] if not app["allowed"]]
                if not apps:
                    await self.dialogs.message(title, "没有已拒绝的应用。")
                else:
                    chosen = await self.choose("已拒绝的应用", [
                        (str(i), app["name"], "解除拒绝")
                        for i, app in enumerate(apps)])
                    if chosen is not None:
                        app = apps[int(chosen)]
                        await request("retry_approval",
                                      application=app["id"], profile=app["profile"])
            elif action in {"accessibility", "screenRecording"}:
                await request("request_permission", permission=action)
            else:
                await request(action)
            state = await request("status")

    async def cua(self, device: str) -> None:
        async def request(action: str, **params: str) -> Json:
            return await self.client.action("cua", device_id=device, cua_action=action, **params)

        title = "CUA 驱动 · " + device
        state = await request("status")
        if state.get("backend") == "dsh":
            await self.native_cua(device, request, state)
            return
        while True:
            if state.get("state") == "restricted":
                await self.dialogs.message(title, "开启桌面操作需要完全访问权限")
                return
            path = str(state.get("path") or "")
            registered, managed = state.get("registered"), state.get("managed")
            registered_status = {
                "available": "已注册 · 可用", "permission_required": "已注册 · 缺少系统权限",
                "unavailable": "已注册 · 驱动不可用", "missing": "已注册 · 找不到驱动",
            }.get(state.get("state", ""), "已注册" if registered else "已安装 · 待注册" if managed else "未注册")
            if missing := state.get("missing_permissions"):
                registered_status += " · 请开启：" + "、".join(missing)
            description = "\n".join(p for p in (registered_status, state.get("version", ""), path, state.get("error")) if p)
            choices = [("detect", "查找驱动", "从目标电脑列出可用路径"),
                       ("register", "注册驱动", "输入目标电脑上的绝对路径")]
            if not (registered or managed):
                choices.append(("install", "安装驱动", "安装 Bridge 支持的发行版"))
            if registered:
                choices.append(("unregister", "取消注册", "保留原程序"))
            if managed:
                choices.append(("uninstall", "卸载驱动", "仅卸载 Bridge 安装的驱动"))
            choices.extend([("status", "刷新状态", ""), ("close", "关闭", "")])
            action = await self.choose(title, choices, description=description)
            if action in (None, "close"):
                return
            try:
                if action == "detect":
                    state = await request("detect")
                    candidates = state.get("candidates", [])
                    if not candidates:
                        await self.dialogs.message(title, "没有在目标电脑找到可注册的驱动。")
                        continue
                    selected = await self.choose("选择要注册的驱动", [
                        (str(i), candidate["path"], candidate.get("version", ""))
                        for i, candidate in enumerate(candidates)])
                    if selected is None:
                        continue
                    state = await request("register", path=candidates[int(selected)]["path"])
                elif action == "register":
                    value = await self.dialogs.path("目标电脑上的驱动绝对路径", path)
                    if value is None:
                        continue
                    value = value.strip()
                    if not (PurePosixPath(value).is_absolute() or PureWindowsPath(value).is_absolute()):
                        await self.dialogs.message(title, "请输入目标电脑上的驱动绝对路径。")
                        continue
                    state = await request("register", path=value)
                else:
                    if action in {"install", "uninstall", "unregister"}:
                        label, detail = {
                            "install": ("安装驱动", "下载并安装 Bridge 支持的驱动。"),
                            "uninstall": ("卸载驱动", "移除由 Bridge 安装的驱动。"),
                            "unregister": ("取消注册", "保留原程序，只移除注册配置。"),
                        }[action]
                        if await self.choose(label, [("cancel", "取消", ""), ("confirm", label, detail)]) != "confirm":
                            continue
                        self.status("正在" + label + "…")
                    state = await request(action)
                if action == "install" and not state.get("registered"):
                    self.status("驱动已安装，请注册后使用")
                elif action != "status":
                    self.status({"detect": "驱动已注册", "register": "驱动已注册", "install": "驱动已安装",
                                 "uninstall": "驱动已卸载", "unregister": "已取消注册"}[action])
            except (Error, OSError, httpx2.HTTPError) as error:
                await self.dialogs.message(title, str(error))

    async def permissions(self, device: str) -> None:
        view = await self.view(device)
        access = view["access"]
        full = access["full_access"]
        rules = dict(access.get("tool_permissions", {}))
        supported = view["tool_permissions_supported"]
        title = "权限 · " + view["device_name"] + " · " + device
        selected: str | None = "full"
        while True:
            choices = [("full", "完全访问：" + ("开启" if full else "关闭"), ""),
                       ("save", "保存权限", ""), ("cancel", "取消", "")]
            if supported:
                choices += [(tool, tool + " · " + MODES[rules.get(tool, "allow")], "") for tool in view["tools"]]
            selected = await self.choose(title, choices, selected_id=selected, description=access_status(view)
                + ("\n完全访问和工具权限分别生效。" if supported else "\n请更新目标电脑以设置工具权限。"))
            if selected in (None, "cancel"):
                return
            if selected == "save":
                result = await self.save(view, "access", full_access=full,
                    **({"tool_permissions": rules} if supported else {}))
                self.status(access_status(result))
                return
            if selected == "full":
                mode = await self.choose("完全访问", [("on", "开启", ""), ("off", "关闭", "")],
                    selected_id="on" if full else "off")
                if mode is not None:
                    full = mode == "on"
            else:
                mode = await self.choose(selected, [(key, label, "") for key, label in MODES.items()],
                    selected_id=rules.get(selected, "allow"))
                if mode is not None:
                    rules[selected] = mode

    async def workspace_fields(self, workspace: Json) -> Json | None:
        result: asyncio.Future[Json | None] = asyncio.get_running_loop().create_future()
        name = TextArea(text=workspace.get("name", ""), multiline=False)
        path = TextArea(text=workspace.get("path", ""), multiline=False)
        additional = TextArea(text="\n".join(workspace.get("additional", [])), height=4, scrollbar=True)
        def finish(value: Json | None) -> None:
            if not result.done():
                result.set_result(value)
        keys = KeyBindings()
        keys.add("escape", eager=True)(lambda event: finish(None))
        multiline = KeyBindings()
        multiline.add("enter")(lambda event: additional.buffer.insert_text("\n"))
        for field in (name, path, additional):
            bind_keys(field.control, keys)
            if field is additional:
                bind_keys(field.control, multiline)
        save = Button("保存", handler=lambda: finish({"workspace_id":workspace.get("id", ""),
            "name":name.text.strip(), "path":path.text.strip(),
            "additional":[line.strip() for line in additional.text.splitlines() if line.strip()]}))
        cancel = Button("取消", handler=lambda: finish(None))
        for button in (save, cancel):
            bind_keys(button.control, keys)
        form_navigation([name, path, additional], [save, cancel], advance=True)
        dialog = Dialog(title="编辑工作区", body=HSplit([
            Label("名称"), name, Label("主工作区绝对路径"), path,
            Label("外部子工作区（每行一个路径）"), additional,
            Label("↑↓ 切字段；多行框内移动，首末显示行切出 · Tab/Shift+Tab 切换\n"
                  "←→ 编辑文字 / 切换按钮 · Enter 下一项 / 多行换行 / 按钮执行 · Esc 取消"),
        ]), buttons=[save, cancel], width=96)
        return await self.dialogs.present(dialog, name, result)

    async def workspaces(self, device: str) -> None:
        view = await self.view(device)
        title = "工作区 · " + view["device_name"] + " · " + device
        while True:
            workspaces = {workspace["id"]:workspace for workspace in view["access"]["workspaces"]}
            choice = await self.choose(title, [("add", "添加工作区", ""), *[
                (key, key+" · "+workspace["name"], workspace["path"]) for key,workspace in workspaces.items()
            ], ("close", "关闭", "")], description=access_status(view))
            if choice in (None, "close"):
                return
            workspace = workspaces.get(choice, {})
            if workspace:
                paths = [workspace.get("validation", {}).get("main", {}),
                         *workspace.get("validation", {}).get("additional", [])]
                description = "\n".join(str(item.get("path", ""))+" · "+
                    (item.get("error") or {"valid":"有效","pending":"待核验"}.get(item.get("state"),"未核验"))
                    for item in paths if item)
                action = await self.choose(workspace["name"]+" · "+choice, [
                    ("edit", "编辑名称和路径", ""), ("remove", "移除工作区", "保留本机目录"),
                    ("back", "返回", ""),
                ], description=description)
                if action == "remove":
                    confirmed = await self.choose("移除「"+workspace["name"]+"」", [
                        ("cancel", "取消", ""), ("remove", "移除配置", "保留本机目录"),
                    ])
                    if confirmed == "remove":
                        view = await self.save(view, "workspace_remove", workspace_id=choice)
                        self.status(access_status(view))
                    continue
                if action != "edit":
                    continue
            values = await self.workspace_fields(workspace)
            if values is None:
                continue
            saved = await self.save(view, "workspace_save", **values)
            if saved.get("confirmation"):
                confirmed = await self.choose("创建缺失目录", [("cancel", "取消", ""), ("create", "创建并保存", "")],
                    description="\n".join(saved["confirmation"]["missing"]))
                if confirmed != "create":
                    continue
                saved = await self.save(view, "workspace_save", **values, create_missing=True)
            view = saved
            self.status(access_status(view))
