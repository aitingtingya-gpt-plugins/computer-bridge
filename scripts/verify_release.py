"""Verify the exact public release assets before publication."""
from pathlib import Path
import argparse,hashlib,io,json,re,zipfile,os,runpy,stat
from packaging.version import Version
VERSION=runpy.run_path(str(Path(__file__).resolve().parents[1]/'src/computer_bridge/__init__.py'))['__version__']
EXPECTED={
 f'computer-bridge-{VERSION}-install.zip',
 f'computer-bridge-client-{VERSION}.zip',
 f'computer-bridge-server-node-{VERSION}.zip',
 f'computer-bridge-updater-{VERSION}.zip',
 f'computer-bridge-web-static-{VERSION}.zip',
 f'computer-bridge-cloudflare-base-{VERSION}.mjs',
 f'computer-bridge-cloudflare-work-tree-{VERSION}.mjs',
 f'computer-bridge-work-tree-server-{VERSION}.mjs',
 f'computer_bridge_work_tree-{Version(VERSION)}-py3-none-any.whl',
 'release-manifest.json','SHA256SUMS'}
FORBIDDEN_PARTS={'.git','.venv','node_modules','__pycache__','.wrangler','.pytest_cache','validation','tests','__tests__','__MACOSX'}
FORBIDDEN_NAMES={'AGENTS.md','.env','.dev.vars','.DS_Store','.npmrc','.netrc','.git-credentials'}
SECRET=re.compile(rb'(?:ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)')
def check(name,data):
 parts=Path(name).parts
 if any(p in FORBIDDEN_PARTS for p in parts) or Path(name).name in FORBIDDEN_NAMES:raise ValueError('Forbidden release path: '+name)
 if '..' in parts or name.startswith(('/',chr(92))):raise ValueError('Unsafe archive path: '+name)
 if name.endswith(('.pyc','.log','.map','.pem','.key','.sqlite','.sqlite3')):raise ValueError('Development output: '+name)
 if SECRET.search(data):raise ValueError('Possible credential in '+name)
 if re.search(r'\.(?:test|spec)\.',parts[-1]):raise ValueError('Development tests in '+name)
 if parts[-1].startswith(('.env.','.dev.vars.')) and parts[-1]!='.env.example':raise ValueError('Local environment in '+name)

def check_entries(archive):
    names = set()
    for item in archive.infolist():
        name = item.filename
        path = name.removesuffix('/')
        if (not path or chr(92) in name or re.match(r'^[A-Za-z]:', path)
                or any(part in ('', '.', '..') for part in path.split('/'))
                or stat.S_ISLNK(item.external_attr >> 16)):
            raise ValueError('Unsafe archive entry: ' + name)
        if path in names:
            raise ValueError('Duplicate archive entry: ' + name)
        names.add(path)


def verify_helpers(archive,asset):
 if asset not in (f'computer-bridge-client-{VERSION}.zip',f'computer-bridge-{VERSION}-install.zip'):
  return 0
 native=Path(__file__).resolve().parents[1]/'src/computer_bridge/native'
 package_list=(native/'DSH_CUA_PLATFORMS.json').read_bytes()
 platforms={key:spec for p in json.loads(package_list) for key,spec in p['platforms'].items()}
 expected={}
 for key,spec in platforms.items():
  system='windows' if key.startswith('win-') else 'macos'
  prefix=f'computer-bridge-{VERSION}/{system}/' if asset.endswith('-install.zip') else ''
  base=prefix+'src/computer_bridge/native/'
  if archive.read(base+'DSH_CUA_PLATFORMS.json')!=package_list:raise ValueError('Unexpected native CUA inventory')
  for name in ('runner.mjs','files-runtime.mjs','command-runtime.mjs','subprocess-runner.mjs','media-runtime.mjs',
               'cua-runtime.mjs','cua-bridge.mjs','cua-process.mjs','terminal-runtime.mjs'):
   if archive.read(base+name)!=(native/name).read_bytes():raise ValueError('Incorrect runtime: '+name)
  expected[base+'cua-resources/'+key+'.zip']=spec['files']
 actual=[name for name in archive.namelist() if name.endswith('.zip')]
 if sorted(actual)!=sorted(expected):raise ValueError('Incorrect platform resources in '+asset)
 count=0
 for name,files in expected.items():
  with zipfile.ZipFile(io.BytesIO(archive.read(name))) as nested:
   check_entries(nested)
   if sorted(nested.namelist())!=sorted(files):raise ValueError('Incorrect native files: '+name)
   for path,digest in files.items():
    data=nested.read(path)
    check(path,data)
    if hashlib.sha256(data).hexdigest()!=digest:raise ValueError('Native payload checksum mismatch: '+path)
    count+=1
 return count

ROOT = Path(__file__).resolve().parents[1]

def verify_source_layout(archive, asset):
    """Require the same deployable server sources and search clients as the checkout."""
    install = asset == f'computer-bridge-{VERSION}-install.zip'
    client = asset == f'computer-bridge-client-{VERSION}.zip'
    if not (install or client):
        return
    prefix = f'computer-bridge-{VERSION}/' if install else ''
    names = archive.namelist()
    if len(names) != len(set(names)):
        raise ValueError(f'Duplicate file in {asset}')

    def identical(target, source):
        if archive.read(prefix + target) != (ROOT / source).read_bytes():
            raise ValueError(f'Incorrect source: {target}')

    for platform in (('windows/', 'macos/') if install else ('',)):
        for filename in ('chat.py', 'chat_search.py', 'chat_commands.py', 'chat_transcript.py', 'cua_components.py',
                         'desktop_view/__init__.py', 'desktop_view/__main__.py',
                         'desktop_view/macos.py', 'desktop_view/windows.py'):
            path = 'src/computer_bridge/' + filename
            identical(platform + path, path)
    if not install:
        return
    for path in (
        'build.mjs', 'build-cf-assets.mjs', 'build-chat.mjs', 'build-transfer-client.mjs',
        'cluster.example.json', 'adapters/node/provider.mjs', 'adapters/cloudflare/provider.mjs',
        'adapters/cloudflare/credentials.mjs', 'failover/daily-transfer.mjs', 'failover/quota-gap.mjs',
        'failover/transfer-budget.mjs', 'src/chat_ui.ts', 'src/chat_search_ui.ts',
        'src/chat_module/service.ts', 'src/human_desktop.ts', 'src/desktop_view.mjs',
        'src/desktop_css.ts', 'adapters/cloudflare/backup-store.mjs',
        'failover/daily-preflight.mjs', 'failover/pool-backup.mjs',
    ):
        identical('server/' + path, 'gateway/' + path)
    for source in (ROOT / 'gateway/adapters').rglob('*'):
        if source.is_file() and source.suffix in {'.mjs', '.ts'}:
            relative = source.relative_to(ROOT / 'gateway').as_posix()
            identical('server/' + relative, 'gateway/' + relative)
    identical('安装说明.md', '源码安装说明.md')
    if json.loads(archive.read(prefix + 'server/package.json'))['version'] != VERSION:
        raise ValueError('Unexpected server package version')
    for name in ('源码安装说明.md', '简易安装说明.md', 'docs/更新与模块协议.md'):
        if (ROOT / name).read_text(encoding='utf-8').splitlines()[0].split()[:4] != ['#','Computer','Bridge',VERSION]:
            raise ValueError(f'Outdated installation or upgrade guide: {name}')
    entries = ('gateway/src/chat_ui.ts', 'src/computer_bridge/chat_commands.py')
    if any('/search' not in (ROOT / path).read_text(encoding='utf-8') for path in entries):
        raise ValueError('Missing search command')
    if '搜索聊天记录' not in archive.read(prefix + 'docs/chat-modes.md').decode('utf-8'):
        raise ValueError('Missing search instructions')

def verify(folder):
 actual={p.name for p in folder.iterdir() if p.is_file()}
 if actual!=EXPECTED:raise ValueError('Unexpected release assets: '+str(sorted(actual^EXPECTED)))
 sums={}
 for line in (folder/'SHA256SUMS').read_text().splitlines():
  digest,name=line.split('  ',1)
  if name in sums:raise ValueError('Duplicate checksum: '+name)
  sums[name]=digest
 if set(sums)!=EXPECTED-{'SHA256SUMS'}:raise ValueError('Incomplete SHA256SUMS')
 for name,digest in sums.items():
  if hashlib.sha256((folder/name).read_bytes()).hexdigest()!=digest:raise ValueError('Checksum mismatch: '+name)
 entries=0
 helpers=0
 for name in sorted(EXPECTED):
  p=folder/name;data=p.read_bytes();check(name,data)
  if name.endswith(('.zip','.whl')):
   with zipfile.ZipFile(p) as z:
    check_entries(z)
    verify_source_layout(z, name)
    helpers+=verify_helpers(z,name)
    if z.testzip() is not None:raise ValueError('Archive CRC mismatch: '+name)
    for info in z.infolist():
     if info.is_dir():continue
     check(info.filename,z.read(info));entries+=1
 manifest=json.loads((folder/'release-manifest.json').read_text())
 if manifest['version']!=VERSION or not re.fullmatch('[a-f0-9]{40}',manifest.get('source_commit','')):raise ValueError('Invalid source identity')
 expected_commit=os.environ.get('GITHUB_SHA') or os.environ.get('COMPUTER_BRIDGE_SOURCE_REVISION')
 if expected_commit and manifest['source_commit']!=expected_commit:raise ValueError('Source commit does not match expected build revision')
 if len(manifest['artifacts'])!=len(EXPECTED)-3:raise ValueError('Incorrect manifest length')
 for item in manifest['artifacts']:
  if item['file'] not in EXPECTED:raise ValueError('Unexpected artifact')
  p=folder/item['file']
  if item['version']!=VERSION or item['size']!=p.stat().st_size or item['sha256']!=hashlib.sha256(p.read_bytes()).hexdigest():raise ValueError('Manifest mismatch: '+item['file'])
 if {i['file'] for i in manifest['artifacts']}!=EXPECTED-{'SHA256SUMS','release-manifest.json',f'computer-bridge-{VERSION}-install.zip'}:raise ValueError('Incomplete component manifest')
 print(json.dumps({'version':VERSION,'assets':len(EXPECTED),'archive_files_checked':entries,'native_files_checked':helpers,'source_commit':manifest['source_commit'],'sha256_verified':True}))
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('folder',type=Path);verify(parser.parse_args().folder)
