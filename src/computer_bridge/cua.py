"""Device-local binding to an explicitly registered external Cua Driver."""

from __future__ import annotations

import asyncio
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path
from typing import Any

import httpx2

from .common import Error, Json, save

HOST = Path(__file__).with_name("native") / "cua-runtime.mjs"
REPOSITORY = "https://github.com/trycua/cua"
_LIMIT = 8 * 1024 * 1024


def _paths() -> list[Path]:
    home = Path.home()
    name = "cua-driver.exe" if os.name == "nt" else "cua-driver"
    choices = [shutil.which(name), home / ".local/bin" / name]
    if os.name == "nt":
        choices.append(
            Path(os.environ.get("LOCALAPPDATA", home / "AppData/Local"))
            / "Programs/Cua/cua-driver/bin"
            / name
        )
    elif sys.platform == "darwin":
        for root in (Path("/Applications"), home / "Applications"):
            choices += [
                root / "CuaDriver.app/Contents/MacOS/cua-driver",
                root / "Cua Spaces.app/Contents/Resources/bin/cua-driver",
            ]
    paths = []
    seen = set()
    for value in choices:
        if value and Path(value).is_file() and Path(value).resolve() not in seen:
            paths.append(Path(value).absolute())
            seen.add(Path(value).resolve())
    return paths


async def _version(path: Path) -> str:
    if not path.is_absolute() or not path.is_file() or not os.access(path, os.X_OK):
        raise Error("cua_path", "请选择目标电脑上可执行的 Cua Driver 绝对路径")
    process = await asyncio.create_subprocess_exec(
        str(path),
        "--version",
        stdin=asyncio.subprocess.DEVNULL,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
    )
    try:
        data, _ = await asyncio.wait_for(process.communicate(), 8)
    finally:
        if process.returncode is None:
            process.kill()
            await process.wait()
    matched = re.search(
        r"(?im)^cua-driver(?:-rs)?\s+v?([0-9][\w.+-]*)", data.decode(errors="replace")
    )
    if process.returncode or not matched:
        raise Error("cua_path", "所选程序未返回 Cua Driver 版本")
    return matched[1]


async def _official(action: str) -> None:
    """Run the upstream standalone driver installer; never configure other agents."""
    windows = os.name == "nt"
    suffix = ".ps1" if windows else ".sh"
    url = f"https://cua.ai/driver/{action}{suffix}"
    async with httpx2.AsyncClient(follow_redirects=True, timeout=60) as client:
        result = await client.get(url)
        result.raise_for_status()
        source = result.content
    with tempfile.TemporaryDirectory(prefix="bridge-cua-") as folder:
        script = Path(folder) / (action + suffix)
        script.write_bytes(source)
        if windows:
            args = [
                "powershell.exe",
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-File",
                str(script),
            ]
            if action == "install":
                args.extend(["-NoConnect", "-NoTest", "-NoPathUpdate"])
        else:
            args = ["/bin/bash", str(script)]
            if action == "install":
                args.extend(["--no-connect", "--no-test", "--no-modify-path"])
        env = {
            key: value
            for key, value in os.environ.items()
            if not key.startswith("CUA_DRIVER_")
        }
        if windows and action == "uninstall":
            env["CUA_DRIVER_RS_UNINSTALL_FORCE"] = "1"
        process = await asyncio.create_subprocess_exec(
            *args,
            env=env,
            stdin=asyncio.subprocess.DEVNULL,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        data, _ = await process.communicate()
        if process.returncode:
            raise Error(
                "cua_install",
                "官方驱动操作失败：" + data.decode(errors="replace")[-1200:],
            )


class Cua:
    def __init__(self, directory: Path, node: str | None):
        self.file = directory / "cua-driver.json"
        self.data: Json = (
            json.loads(self.file.read_text("utf-8")) if self.file.exists() else {}
        )
        self.node = node or shutil.which("node")
        self.process: asyncio.subprocess.Process | None = None
        self.lock = asyncio.Lock()
        self.number = 0

    def status(self) -> Json:
        path = self.data.get("path", "")
        return {
            "registered": bool(path),
            "path": path or self.data.get("owned", ""),
            "version": self.data.get("version", ""),
            "managed": bool(self.data.get("owned")),
            "state": ("registered" if Path(path).is_file() else "missing")
            if path
            else "unregistered",
            "repository": REPOSITORY,
            "candidates": [],
        }

    async def _start(self) -> None:
        path = self.data.get("path")
        if not path or not Path(path).is_file():
            raise Error("cua_unavailable", "此设备未注册可用的 Cua Driver")
        if self.process and self.process.returncode is None:
            return
        self.process = await asyncio.create_subprocess_exec(
            self.node or "node",
            str(HOST),
            path,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
            limit=_LIMIT,
        )
        assert self.process.stdout
        try:
            line = await asyncio.wait_for(self.process.stdout.readline(), 15)
            if not line or not json.loads(line).get("ready"):
                raise ValueError("no ready signal")
        except asyncio.CancelledError:
            await self._close()
            raise
        except (OSError, ValueError, TimeoutError):
            await self._close()
            raise Error(
                "cua_unavailable", "无法连接已注册的 Cua Driver；请在设备上检查驱动状态"
            )

    async def _close(self) -> None:
        p, self.process = self.process, None
        if p:
            if p.stdin:
                p.stdin.close()
            try:
                await asyncio.wait_for(p.wait(), 5)
            except TimeoutError:
                p.kill()
                await p.wait()

    async def close(self) -> None:
        async with self.lock:
            await self._close()

    async def _rpc(self, op: str, **fields: Any) -> Json:
        await self._start()
        p = self.process
        assert p and p.stdin and p.stdout
        self.number += 1
        try:
            p.stdin.write(
                (
                    json.dumps(
                        {"id": self.number, "op": op, **fields}, ensure_ascii=True
                    )
                    + "\n"
                ).encode()
            )
            await p.stdin.drain()
            line = await asyncio.wait_for(p.stdout.readline(), 40)
            if not line:
                raise EOFError()
            result = json.loads(line)
            if result.get("id") != self.number:
                raise ValueError("Unexpected response")
        except BaseException:
            await self._close()
            raise
        if "error" in result:
            raise Error("cua_driver", str(result["error"]))
        return dict(result["result"])

    @staticmethod
    def _missing(access: Json | None) -> list[str]:
        return [
            label
            for key, label in (
                ("accessibility", "辅助功能"),
                ("screen_recording", "屏幕录制"),
            )
            if (access or {}).get(key) is False
        ]

    async def invoke(self, action: str | None, payload: Json) -> Json:
        async with self.lock:
            response = await self._rpc("check" if action else "list")
            missing = self._missing(response.get("permissions"))
            if missing:
                raise Error(
                    "cua_permission",
                    "请在目标电脑为 Cua Driver 开启：" + "、".join(missing),
                )
            if action is None:
                return {"tools": response["tools"]}
            return {
                "_cua_result": await self._rpc("call", action=action, payload=payload)
            }

    async def manage(self, args: Json) -> Json:
        async with self.lock:
            action = args.get("action", "status")
            if action not in {
                "status",
                "detect",
                "install",
                "register",
                "unregister",
                "uninstall",
            }:
                raise Error("cua_action", "未知 CUA 管理操作")
            if action == "install":
                if _paths() or self.data.get("path"):
                    raise Error(
                        "cua_installed", "已找到 Cua Driver，请选择已有安装并注册"
                    )
                await _official("install")
                paths = _paths()
                if not paths:
                    raise Error("cua_path", "官方安装已结束；请检测或选择驱动路径")
                self.data["owned"] = str(paths[0])
                self.data["version"] = await _version(paths[0])
                save(self.file, self.data)
            if action == "uninstall":
                if not self.data.get("owned"):
                    raise Error(
                        "cua_external",
                        "这份驱动不由 Bridge 安装。可解除注册，或由原安装方式卸载",
                    )
                await self._close()
                await _official("uninstall")
                self.data = {}
                save(self.file, self.data)
            if action == "unregister":
                await self._close()
                self.data.pop("path", None)
                save(self.file, self.data)
            if action == "register":
                path = Path(str(args.get("path", ""))).expanduser()
                version = await _version(path)
                old = self.data.copy()
                await self._close()
                self.data.update(path=str(path), version=version)
                try:
                    await self._rpc("check")
                    save(self.file, self.data)
                except BaseException:
                    await self._close()
                    self.data = old
                    raise
            view = self.status()
            if action == "detect":
                candidates = []
                for item in _paths():
                    try:
                        version = await _version(item)
                    except (Error, OSError, TimeoutError):
                        continue
                    candidates.append({"path": str(item), "version": version})
                view["candidates"] = candidates
            if view["registered"]:
                try:
                    response = await self._rpc("check")
                    missing = self._missing(response.get("permissions"))
                    view.update(
                        state="permission_required" if missing else "available",
                        missing_permissions=missing,
                    )
                except (Error, OSError, TimeoutError, EOFError, ValueError) as exc:
                    view.update(state="unavailable", error=str(exc))
            return view
