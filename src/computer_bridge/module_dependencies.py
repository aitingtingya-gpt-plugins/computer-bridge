"""Pin an explicitly supplied module dependency as a local installation artifact."""

from __future__ import annotations

import asyncio
import hashlib
import os
import shutil
import tempfile
from collections.abc import Awaitable, Callable
from pathlib import Path

from .common import Error, Json


def persist_wheel(root: Path, source: Path) -> Path:
    """Keep the pip-compatible filename, independently of any installed core version."""
    with source.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
        target = root / digest / source.name
        if target.is_file():
            return target
        target.parent.mkdir(parents=True, exist_ok=True)
        stream.seek(0)
        stage = None
        try:
            with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as out:
                stage = Path(out.name)
                shutil.copyfileobj(stream, out)
            os.replace(stage, target)
        finally:
            if stage is not None:
                stage.unlink(missing_ok=True)
        return target


def persist_module_wheels(directory: Path, modules: Json) -> Json:
    """Rebase old modules mappings without changing the caller's rollback record."""
    return {
        name: {**value, "wheel": str(persist_wheel(directory / "module-wheels", Path(value["wheel"])))}
        for name, value in modules.items()
    }


async def download_module_wheel(
    directory: Path, artifact: Json, fetch: Callable[[Json, Path], Awaitable[None]],
) -> Path:
    with tempfile.TemporaryDirectory(prefix="bridge-module-wheel-") as tmp:
        wheel = Path(tmp) / Path(artifact["file"]).name
        await fetch(artifact, wheel)
        return persist_wheel(directory / "module-wheels", wheel)


async def pin(python: Path, directory: Path, name: str, source: str) -> str:
    from packaging.utils import canonicalize_name, parse_wheel_filename

    root = directory / "module-dependencies"
    path = Path(source).expanduser()
    if path.is_file() and path.resolve().is_relative_to(root.resolve()):
        return str(path)
    root.mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix="prepare-", dir=root))
    try:
        options: Json = {"creationflags": 0x08000000} if os.name == "nt" else {}
        process = await asyncio.create_subprocess_exec(
            str(python), "-m", "pip", "wheel", "--no-deps", "--wheel-dir", str(stage), source, **options
        )
        if await process.wait():
            raise Error("module_dependency", "无法准备指定的模块依赖：" + name)
        wheel = next(
            p for p in stage.glob("*.whl") if parse_wheel_filename(p.name)[0] == canonicalize_name(name)
        )
        return str(persist_wheel(root / canonicalize_name(name), wheel))
    finally:
        shutil.rmtree(stage)
