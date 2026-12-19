"""DSH Computer Use connections, scoped to the authenticated caller and workspace."""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import shutil
import sys
from collections.abc import Callable
from pathlib import Path

from .access import cleanup_sandbox, command_argv, reclaim_grants
from .common import Error, Json, save, uid
from .cua_components import PLATFORMS, VERSION, host_platform, valid_component

HOST = Path(__file__).with_name("native") / "cua-runtime.mjs"
ACTIONS = {"cua_get_api_reference", "cua_run_code", "cua_reset"}
IDLE_SECONDS = 30 * 60


def digest(value: object) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


class Connection:
    """One isolated program environment, multiplexed so reset can interrupt a running call."""

    def __init__(self, manager: Cua, key: str, scope: Json, cwd: Path, roots: list[Path], profile: Path):
        self.manager, self.key, self.scope = manager, key, scope
        self.cwd, self.roots, self.profile = cwd, roots, profile
        self.directory = manager.base / "sessions" / uid("program")
        self.process: asyncio.subprocess.Process | None = None
        self.reader: asyncio.Task[None] | None = None
        self.pending: dict[str, asyncio.Future[Json]] = {}
        self.tools: list[Json] = []
        self.timer: asyncio.TimerHandle | None = None
        self.closed = False
        # Only one program may run at a time. API reads and reset bypass this queue.
        self.program = asyncio.Lock()

    async def start(self) -> None:
        self.directory.mkdir(parents=True, mode=0o700)
        self.profile.mkdir(parents=True, exist_ok=True, mode=0o700)
        if os.name == "nt" and self.scope:
            # The default Windows session opens the user profile, which contains
            # TEMP. DSH cannot grant that tree without exposing other sessions'
            # private temp files. Give just this desktop program a private cwd.
            temp = Path(os.environ.get("TEMP") or os.environ.get("TMP") or Path(os.environ["SystemRoot"]) / "Temp")
            if any(temp.resolve().is_relative_to(root.resolve()) for root in self.roots):
                self.cwd = self.directory / "work"
                self.cwd.mkdir()
                self.roots = [self.cwd]
        policy = command_argv([], self.roots, self.directory, self.manager.node, self.manager.grants)
        path = self.directory / "profile.json"
        save(path, {"helper": str(self.manager.helper), "cwd": str(self.cwd), "roots": list(map(str, self.roots)),
                    "sandbox_prefix": policy, "storage": str(self.directory), "profile": str(self.profile)})
        self.process = await asyncio.create_subprocess_exec(
            self.manager.node, str(HOST), str(path), cwd=self.cwd,
            env={**os.environ, "PATH": str(Path(self.manager.node).parent) + os.pathsep + os.environ.get("PATH", "")},
            stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
            limit=32 * 1024 * 1024,
        )
        assert self.process.stdout
        line = await asyncio.wait_for(self.process.stdout.readline(), 18)
        ready = json.loads(line) if line else {}
        if ready.get("event") != "ready":
            raise Error("cua_unavailable", ready.get("error", {}).get("message", "无法启动 DSH CUA 运行组件"))
        self.tools = ready["tools"]
        self.reader = asyncio.create_task(self._read())
        self.touch()

    def touch(self) -> None:
        if self.timer:
            self.timer.cancel()
        if not self.closed and not self.pending:
            self.timer = asyncio.get_running_loop().call_later(IDLE_SECONDS, self.manager.expire, self)

    async def _read(self) -> None:
        assert self.process and self.process.stdout
        try:
            async for line in self.process.stdout:
                value = json.loads(line)
                identity = value.get("id", "")
                future = self.pending.get(identity)
                if future is None or future.done():
                    continue
                if "error" in value:
                    future.set_exception(Error(value["error"]["code"], value["error"]["message"]))
                else:
                    future.set_result(value["result"])
        finally:
            for future in self.pending.values():
                if not future.done():
                    future.set_exception(Error("cua_ended", "桌面会话已结束，未重做操作"))

    async def send(self, message: Json) -> None:
        self.manager.require_enabled()
        if self.closed or not self.process or not self.process.stdin or self.process.returncode is not None:
            raise Error("cua_ended", "桌面会话已结束")
        self.process.stdin.write((json.dumps(message) + "\n").encode())
        await self.process.stdin.drain()

    async def rpc(self, action: str, payload: Json, request: str | None = None) -> Json:
        identity = request or uid("cua")
        future: asyncio.Future[Json] = asyncio.get_running_loop().create_future()
        self.pending[identity] = future
        self.touch()
        try:
            await self.send({"id": identity, "method": action, "args": payload})
            return await future
        finally:
            self.pending.pop(identity, None)
            self.touch()

    async def close(self) -> None:
        if self.closed:
            return
        self.closed = True
        if self.timer:
            self.timer.cancel()
        p = self.process
        if p:
            if p.stdin:
                p.stdin.close()
            try:
                await asyncio.wait_for(p.wait(), 8)
            except TimeoutError:
                p.kill()
                await p.wait()
        if self.reader:
            await asyncio.gather(self.reader, return_exceptions=True)
        await cleanup_sandbox(self.directory, self.manager.node)
        await asyncio.to_thread(shutil.rmtree, self.directory, True)


class Cua:
    def __init__(self, directory: Path, node: str | None, helper: str | None, full_access: Callable[[], bool]):
        self.node = node or shutil.which("node") or "node"
        self.helper = Path(helper) if helper else None
        self.base = (directory / "cua-dsh").resolve()
        self.grants = self.base / "grants"
        self.file = self.base / "settings.json"
        self.full_access = full_access
        self.instances: dict[str, Connection] = {}
        self.lock = asyncio.Lock()
        data = json.loads(self.file.read_text(encoding="utf-8")) if self.file.exists() else {}
        self.enabled = data.get("enabled", True)
        if "allow_system_input" in data:
            del data["allow_system_input"]
            save(self.file, data)
        self.supported = host_platform() in PLATFORMS

    def require_full_access(self) -> None:
        if not self.full_access():
            raise Error("cua_access", "开启桌面操作需要完全访问权限")

    def require_enabled(self) -> None:
        self.require_full_access()
        if not self.enabled:
            raise Error("cua_disabled", "此电脑已关闭桌面操作")

    def status(self) -> Json:
        available = self.supported and self.helper and self.helper.is_file()
        restricted = not self.full_access()
        return {"backend": "dsh", "version": VERSION, "platform": host_platform(),
                "enabled": self.enabled and not restricted, "preference_enabled": self.enabled,
                "installed": bool(available),
                "state": "restricted" if restricted else "disabled" if not self.enabled else "available" if available else "missing" if self.supported else "unsupported",
                "running": sum(bool(item.scope) for item in self.instances.values())}

    def expire(self, instance: Connection) -> None:
        async def release() -> None:
            async with self.lock:
                if self.instances.get(instance.key) is instance and not instance.pending:
                    await self._release([instance])
        asyncio.create_task(release())

    async def _release(self, items: list[Connection]) -> None:
        for item in items:
            self.instances.pop(item.key, None)
        await asyncio.gather(*(item.close() for item in items))
        if items:
            keep = {frozenset(map(str, item.roots)) for item in self.instances.values()}
            await reclaim_grants(self.grants, keep, set(), self.node)

    async def close(self, match: Json | None = None) -> None:
        async with self.lock:
            selected = [item for item in self.instances.values()
                        if not match or all(item.scope.get(k) == v for k, v in match.items())]
            await self._release(selected)

    async def _connection(self, key: str, scope: Json, cwd: Path, roots: list[Path], profile: Path) -> Connection:
        instance = self.instances.get(key)
        if instance and instance.reader and not instance.reader.done():
            instance.touch()
            return instance
        if instance:
            await self._release([instance])
        spec = PLATFORMS.get(host_platform())
        if not spec or not self.helper:
            raise Error("cua_unavailable", "当前电脑没有支持的 DSH CUA 原生组件")
        base = self.helper.parents[len(Path(spec["entry"]).parts) - 1]
        if self.helper != base / spec["entry"] or not await asyncio.to_thread(valid_component, base, host_platform()):
            raise Error("cua_checksum", "DSH CUA 组件不完整，请重新运行电脑端安装程序")
        instance = Connection(self, key, scope, cwd, roots, profile)
        try:
            await instance.start()
        except BaseException:
            await instance.close()
            raise
        self.instances[key] = instance
        return instance

    async def connect(self, args: Json, cwd: Path, roots: list[Path] | None) -> Connection:
        async with self.lock:
            self.require_enabled()
            scope = args.get("_cua_scope")
            if not scope:
                raise Error("cua_scope", "请升级 Bridge 服务端以绑定桌面会话")
            # Remembered application decisions belong to this account and host.
            profile = self.base / "profiles" / digest([scope["account"], scope["epoch"], scope["caller"]])
            owner = {**scope, "session": args["session"]}
            return await self._connection(digest(owner), owner, cwd, roots or [cwd], profile)

    async def invoke(self, connection: Connection, args: Json, catalogue: bool) -> Json:
        if catalogue:
            return {"tools": connection.tools}
        action = args["action"]
        if action not in ACTIONS:
            raise Error("cua_action", "请使用 computer.module_tools 返回的桌面动作")
        if action == "cua_run_code":
            async with connection.program:
                result = await connection.rpc(action, args["payload"], args["_cua_request"])
        else:
            result = await connection.rpc(action, args.get("payload", {}), args["_cua_request"])
        return {"_cua_result": result}

    async def manage(self, args: Json) -> Json:
        async with self.lock:
            action = args.get("action", "status")
            if action == "enable":
                self.require_full_access()
            elif action not in {"status", "disable"}:
                self.require_enabled()
            if action in {"enable", "disable"}:
                self.enabled = action == "enable"
                save(self.file, {"enabled": self.enabled})
                await self._release(list(self.instances.values()))
            elif action == "reveal" and sys.platform == "darwin" and self.helper:
                process = await asyncio.create_subprocess_exec("/usr/bin/open", "-R", str(self.helper.parents[2]))
                await process.wait()
            elif action not in {"status", "permissions", "request_permission", "open_settings", "applications", "revoke", "retry_approval"}:
                raise Error("cua_manage", "未知的桌面管理操作")
            result = self.status()
            if not result["installed"] or not result["enabled"]:
                return result
            if action in {"status", "permissions", "request_permission", "open_settings"}:
                management = self.base / "management"
                management.mkdir(exist_ok=True, parents=True)
                instance = await self._connection("control", {}, management, [management], management)
                params = {}
                if action in {"request_permission", "open_settings"}:
                    if args.get("permission") not in {"accessibility", "screenRecording"} or sys.platform != "darwin":
                        raise Error("cua_permission", "该系统不支持此权限操作")
                    params = {"permission": args["permission"]}
                permissions = await instance.rpc("permissions" if action == "status" else action, params)
                if action == "open_settings":
                    permissions = await instance.rpc("permissions", {})
                result["permissions"] = {k: v for k, v in permissions.items() if isinstance(v, bool) or k == "platform"}
                if "helper" in permissions:
                    result["helper_pid"] = permissions["helper"].get("pid")
                result["application_name"] = permissions.get("launchApplication", {}).get("name")
            if action in {"applications", "revoke", "retry_approval"}:
                result["applications"] = await self._applications(args)
            return result

    async def _applications(self, args: Json) -> list[Json]:
        applications: list[Json] = []
        for profile in (self.base / "profiles").glob("*"):
            if not profile.is_dir():
                continue
            active = [item for item in self.instances.values() if item.profile == profile]
            control = active[0] if active else await self._connection("profile-" + profile.name, {}, profile, [profile], profile)
            if args.get("profile") == profile.name and args["action"] in {"revoke", "retry_approval"}:
                await control.rpc(args["action"], {"application": args["application"]})
                await self._release(active)
                control = await self._connection("profile-" + profile.name, {}, profile, [profile], profile)
            state = await control.rpc("applications", {})
            for section, allowed in (("allowedApps", True), ("blockedApps", False)):
                applications.extend({"id": app["id"], "name": app["name"], "profile": profile.name,
                                     "allowed": allowed} for app in state[section])
            if not control.scope:
                await self._release([control])
        return applications
