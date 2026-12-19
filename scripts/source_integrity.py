"""Verify immutable upstream inputs and forbid packaged DSH module dependencies."""
from pathlib import Path
import hashlib
import json
import os
import re

ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'src/computer_bridge/native'
pinned = json.loads((NATIVE / 'UPSTREAM.json').read_text())
checkout = Path(os.environ['COMPUTER_BRIDGE_DSH_SOURCE']) if os.getenv('COMPUTER_BRIDGE_DSH_SOURCE') else None
for manifest, folder in [('UPSTREAM.json', 'dsh'), ('DSH_TOOLS.json', 'dsh-tools'), ('DSH_CUA.json', 'dsh-cua'), ('DSH_TERMINAL.json', 'dsh-terminal')]:
    value = json.loads((NATIVE / manifest).read_text(encoding='utf-8'))
    assert (value['commit'], value['release']) == (pinned['commit'], pinned['release']), manifest
    source = NATIVE / 'third_party' / folder
    actual = {p.relative_to(source).as_posix() for p in source.rglob('*') if p.is_file()}
    expected = set(value['files']) | {'LICENSE'}
    assert actual == expected, f'Upstream inventory mismatch in {folder}: {actual ^ expected}'
    if checkout:
        for name in expected:
            assert (source / name).read_bytes() == (checkout / name).read_bytes(), f'Checkout mismatch: {name}'
    for path, digest in value['files'].items():
        data = (NATIVE / 'third_party' / folder / path).read_bytes()
        assert hashlib.sha256(data).hexdigest() == digest, f'Upstream source changed: {path}'
    print(f'{folder}: {len(value["files"])} immutable source files verified')
packages = json.loads((NATIVE / 'DSH_CUA_PLATFORMS.json').read_text())
for package in packages:
    assert package['version'] == pinned['release'].removeprefix('dsh-v')
    for spec in package['platforms'].values():
        assert spec['files'][spec['entry']] == spec['sha256']
lock = json.loads((NATIVE / 'package-lock.json').read_text(encoding='utf-8'))
assert not any('/@deepseek-ai/dsh-' in key for key in lock['packages']), 'DSH npm module detected'
for path in NATIVE.glob('*.mjs'):
    if path.name.startswith('build'): continue
    assert not re.search(r'(?:from\s*|import\s*\()([\"\x27])@deepseek-ai/dsh-', path.read_text(encoding='utf-8')), path
print('No DSH npm runtime dependencies')
