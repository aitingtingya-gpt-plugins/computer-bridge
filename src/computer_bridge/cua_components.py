"""Install one pinned native DSH Computer Use build per OS user.

Only the helper and its runtime files are distributed. No DSH installation,
npm plugin registration, global configuration or background service is needed.
"""

from __future__ import annotations

import base64
import hashlib
import io
import json
import os
import platform
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from pathlib import Path
from typing import Iterator

from .common import Error, Json

NATIVE = Path(__file__).with_name("native")
RESOURCES = NATIVE / "cua-resources"
PACKAGES = json.loads((NATIVE / "DSH_CUA_PLATFORMS.json").read_text(encoding="utf-8"))
PLATFORMS = {key: spec for package in PACKAGES for key, spec in package["platforms"].items()}
VERSION = PACKAGES[0]["version"]


def host_platform() -> str:
    arch = platform.machine().lower()
    if arch in {"x86_64", "amd64"}:
        arch = "x64"
    return f"{'win' if os.name == 'nt' else sys.platform}-{arch}"


def _download(package: Json) -> bytes:
    cache = os.environ.get("BRIDGE_CUA_ARCHIVES")
    if cache:
        data = (Path(cache) / (package["package"].rsplit("-", 1)[1] + ".tgz")).read_bytes()
    else:
        with urllib.request.urlopen(package["url"], timeout=120) as response:
            data = response.read()
    if "sha512-" + base64.b64encode(hashlib.sha512(data).digest()).decode() != package["integrity"]:
        raise Error("cua_checksum", f'{package["package"]} 发行包校验失败')
    return data


def _resource(tgz: bytes, key: str) -> bytes:
    spec = PLATFORMS[key]
    prefix = f'package/native/bin/{key}/' + spec.get("prefix", "")
    output = io.BytesIO()
    with tarfile.open(fileobj=io.BytesIO(tgz), mode="r:gz") as raw, zipfile.ZipFile(output, "w") as archive:
        for name, expected in spec["files"].items():
            member = raw.getmember(prefix + name)
            data = raw.extractfile(member).read()
            if not member.isfile() or hashlib.sha256(data).hexdigest() != expected:
                raise Error("cua_checksum", f"DSH CUA 组件校验失败 {name}")
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = (0o100000 | member.mode & 0o755) << 16
            archive.writestr(info, data, zipfile.ZIP_DEFLATED)
    return output.getvalue()


def prepare_resources() -> None:
    """Release build step. Only native runtime files in the pinned manifest enter the archives."""
    RESOURCES.mkdir(exist_ok=True)
    for package in PACKAGES:
        tgz = _download(package)
        for key in package["platforms"]:
            (RESOURCES / (key + ".zip")).write_bytes(_resource(tgz, key))


def _support() -> Path:
    if os.name == "nt":
        return Path(os.environ["LOCALAPPDATA"])
    return Path.home() / "Library/Application Support"


def _candidates(key: str) -> Iterator[Path]:
    spec = PLATFORMS[key]
    package = next(p["package"] for p in PACKAGES if key in p["platforms"])
    relative = Path(package) / "native/bin" / key / spec.get("prefix", "")
    if sys.platform == "darwin":
        yield _support() / "DeepSeek Harness/Computer Use" / spec["sha256"]
        resources = [root / "DeepSeek Harness.app/Contents/Resources" for root in (Path("/Applications"), Path.home() / "Applications")]
    else:
        resources = [root / "DeepSeek Harness/resources" for root in (_support() / "Programs", Path(os.environ["ProgramFiles"]))]
    for root in resources:
        yield root / "app.asar.unpacked/dsh/node_modules" / relative
        yield root / "app.asar.unpacked/node_modules" / relative
    cli = shutil.which("dsh")
    if cli:
        executable = Path(cli).resolve()
        # Both npm-hoisted and package-local installs.
        for root in (executable.parent / "node_modules", executable.parent.parent / "node_modules", *[p for p in executable.parents if p.name == "node_modules"]):
            yield root / relative
            yield root / "@deepseek-ai/dsh/node_modules" / relative


def valid_component(folder: Path, key: str) -> bool:
    spec = PLATFORMS[key]
    try:
        if not (folder / spec["entry"]).is_file():
            return False
        for name, expected in spec["files"].items():
            path = folder / name
            if path.is_symlink() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                return False
        if sys.platform == "darwin":
            app = folder / "DSH Computer Use.app"
            return (os.access(folder / spec["entry"], os.X_OK)
                    and os.access(app / "Contents/Helpers/dsh-app-cast-helper", os.X_OK)
                    and subprocess.run(["/usr/bin/codesign", "--verify", "--strict", "--deep", str(app)],
                                       capture_output=True).returncode == 0)
        return True
    except OSError:
        return False


def install_component() -> Path | None:
    key = host_platform()
    spec = PLATFORMS.get(key)
    if not spec:
        return None
    destination = _support() / "DSH CUA" / key / spec["sha256"]
    for candidate in (*_candidates(key), destination):
        if valid_component(candidate, key):
            return (candidate / spec["entry"]).resolve()
    resource = RESOURCES / (key + ".zip")
    if resource.is_file():
        data = resource.read_bytes()
    else:
        # Direct source installs have no release assets. Fetch only the pinned host package.
        package = next(p for p in PACKAGES if key in p["platforms"])
        data = _resource(_download(package), key)
    destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        stage = Path(tmp) / "build"
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            for name in spec["files"]:
                path = stage / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(archive.read(name))
                if os.name != "nt":
                    path.chmod(0o755 if "/MacOS/" in name or "/Helpers/" in name else 0o644)
        if not valid_component(stage, key):
            raise Error("cua_checksum", "DSH CUA 原生组件校验失败")
        try:
            stage.rename(destination)
        except OSError:
            # A concurrent install may have published the same immutable build.
            if not valid_component(destination, key):
                raise
    return (destination / spec["entry"]).resolve()


if __name__ == "__main__":
    prepare_resources()
