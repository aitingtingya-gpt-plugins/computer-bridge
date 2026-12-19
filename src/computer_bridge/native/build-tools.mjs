import {build} from 'esbuild';
import {readFile,writeFile,mkdir,readdir,copyFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,dirname,relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const here=dirname(fileURLToPath(import.meta.url));
const cua = process.argv.includes('--cua');
const destination=join(here,'third_party',cua?'dsh-cua':'dsh-tools');
const shared=join(here,'third_party/dsh-tools');
const source=resolve(process.env.COMPUTER_BRIDGE_DSH_SOURCE || destination);
const manifestPath=join(here,cua?'DSH_CUA.json':'DSH_TOOLS.json');
const pinned = JSON.parse(await readFile(join(here,'UPSTREAM.json'),'utf8'));
if (source!==destination) {
  const {execFileSync}=await import('node:child_process');
  if(execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pinned.commit)
    throw new Error('Wrong DSH checkout');
}
let modules={};
async function scan(dir) {
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const path=join(dir,entry.name);
    if(entry.isDirectory()) await scan(path);
    else if(entry.name==='package.json') {
      const value=JSON.parse(await readFile(path,'utf8'));
      if(value.name?.startsWith('@deepseek-ai/dsh-')) modules[value.name]=relative(source,dirname(path)).replaceAll('\\','/');
    }
  }
}
if(source===destination) modules=JSON.parse(await readFile(manifestPath,'utf8')).modules;
else await scan(join(source,'packages'));
const overrides={
  '@deepseek-ai/dsh-llm':'packages/llm/llm/src/error.ts',
  '@deepseek-ai/dsh-agent':'packages/core/agent/src/dispatch.ts',
  '@deepseek-ai/dsh-cua-mcp':'packages/computer-use/cua-mcp/src/server.ts',
};
const used=new Set();
const sharedFiles = new Set(cua ? Object.keys(JSON.parse(await readFile(join(here,'DSH_TOOLS.json'),'utf8')).files) : []);
const upstream=rel=>join(source===destination && sharedFiles.has(rel)?shared:source,rel);
let commandBuild=false;
const plugin={name:'pinned-dsh-source',setup(b) {
  // tsc inlines Cordis's const enum. Bundle its original source export for esbuild.
  b.onResolve({filter:/^@deepseek-ai\/cordis$/},args=>!commandBuild || args.namespace==='bridge-cordis'
    ? {path:args.path,external:true} : {path:'cordis',namespace:'bridge-cordis'});
  b.onLoad({filter:/.*/,namespace:'bridge-cordis'},()=>({contents:
    `export * from '@deepseek-ai/cordis'; export {FiberState} from ${JSON.stringify(join(here,'node_modules/@deepseek-ai/cordis/src/fiber.ts'))};`,
    loader:'ts',resolveDir:here}));
  b.onResolve({filter:/^\.\/third_party\/dsh-tools\//},args=>({path:join(source,args.path.slice('./third_party/dsh-tools/'.length))}));
  if (cua) {
    // Resolve modules shared with file/command tools to one physical copy, even on relative imports.
    if (source===destination) b.onResolve({filter:/^\.{1,2}\//},args=>{
      const base=[shared,destination].find(dir=>args.importer.startsWith(dir));
      if(base)return {path:upstream(relative(base,resolve(args.resolveDir,args.path)).replaceAll('\\','/'))};
    });
    b.onResolve({filter:/^@deepseek-ai\/dsh-llm$/},()=>({path:'messages',namespace:'bridge-llm'}));
    b.onLoad({filter:/.*/,namespace:'bridge-llm'},()=>({contents:['content','message','error'].map(module=>
      'export * from '+JSON.stringify(upstream('packages/llm/llm/src/'+module+'.ts'))+';').join('\n'),loader:'ts',resolveDir:here}));
    b.onLoad({filter:/(tool-registration|server|launch)\.ts$/},async args=>{
      const path=args.path.replaceAll('\\','/');
      let text=await readFile(path,'utf8');
      if(path.endsWith('/computer-use/cua-mcp/src/server.ts'))text=text.replace("createRequire(import.meta.url)('../package.json')",JSON.stringify({version:pinned.release.replace('dsh-v','')}));
      else if(path.endsWith('/computer-use/cua/src/tool-registration.ts'))text=text.replace('`./bridge${extname(new URL(import.meta.url).pathname)}`',"'./cua-bridge.mjs'");
      else if(path.endsWith('/ptc-runtime/ptc-runtime-node/src/launch.ts'))text=text.replace("'./process.js'", "'./cua-process.mjs'");
      else return;
      return {contents:text,loader:'ts'};
    });
  }
  b.onResolve({filter:/^@deepseek-ai\/dsh-/},args=>{
    const terminalInputs={'@deepseek-ai/dsh-util-values':'util/values/src/index.ts','@deepseek-ai/dsh-deque':'util/deque/src/index.ts','@deepseek-ai/dsh-typert-protocol':'typert/protocol/src/remote-error.ts'};
    if(args.path in terminalInputs && args.importer.replaceAll('\\','/').includes('third_party/dsh-terminal/'))return {path:join(here,'third_party/dsh-terminal/packages',terminalInputs[args.path])};
    const parts=args.path.split('/');const name=parts.slice(0,2).join('/');const sub=parts.slice(2).join('/');
    if(name==='@deepseek-ai/dsh-llm' && args.importer.endsWith('batch.ts'))return {path:join(source,'packages/llm/llm/src/message.ts')};
    if(!sub&&overrides[name])return {path:upstream(overrides[name])};
    const dir=modules[name];if(!dir)throw new Error('Unvendored DSH source dependency: '+args.path);
    const leaf=sub==='runner'?'bin':sub||'index';
    return {path:upstream([dir,'src',leaf.endsWith('.ts')?leaf:leaf+'.ts'].join('/'))};
  });
  b.onLoad({filter:/runner-launch\.ts$/},async args=>{
    const text=await readFile(args.path,'utf8');
    const before="import.meta.resolve('@deepseek-ai/dsh-subprocess-local/runner')";
    if(!text.includes(before))throw new Error('Upstream runner entry changed; review packaging mapping');
    return {contents:text.replace(before,"new URL('./subprocess-runner.mjs', import.meta.url).href"),loader:'ts'};
  });
}};
const entries=cua?{
  'cua-runtime.mjs':join(here,'cua-host.ts'),
  'cua-bridge.mjs':join(source,'packages/computer-use/cua/src/bridge.ts'),
  'cua-process.mjs':join(source,'packages/ptc-runtime/ptc-runtime-node/src/process-entry.ts'),
}:{
  'terminal-runtime.mjs':join(here,'terminal-runtime.ts'),
  'command-runtime.mjs':join(here,'command-runtime.ts'),
  'files-runtime.mjs':join(here,'files-runtime.ts'),
  'media-runtime.mjs':join(here,'media-runtime.ts'),
  'subprocess-runner.mjs':join(source,'packages/subprocess/subprocess-local/src/bin.ts'),
};
for(const [out,entry] of Object.entries(entries)) {
  if(!existsSync(entry)) {throw new Error('Missing runtime entry '+entry);}
  commandBuild=out!=='terminal-runtime.mjs';
  const result=await build({entryPoints:[entry],outfile:join(here,out),bundle:true,platform:'node',format:'esm',target:'node24',
    packages:'external',plugins:[plugin],metafile:true,
    banner:{js:'import {createRequire as bridgeCreateRequire} from "node:module"; const require=bridgeCreateRequire(import.meta.url);'}});
  for(const input of Object.keys(result.metafile.inputs)) {
    const path=resolve(input);const rel=relative(source,path).replaceAll('\\','/');
    if(!rel.startsWith('../')&&!rel.startsWith('..\\')&&!rel.includes(':'))used.add(rel);
  }
}
if(source!==destination) {
  const files={};
  const previous=JSON.parse(await readFile(manifestPath,'utf8'));
  const {rm}=await import('node:fs/promises');
  for(const rel of Object.keys(previous.files)) if(!used.has(rel)||sharedFiles.has(rel)) await rm(join(destination,rel),{force:true});
  for(const rel of [...used].sort()) {
    if (sharedFiles.has(rel)) continue;
    const input=join(source,rel);const output=join(destination,rel);await mkdir(dirname(output),{recursive:true});await copyFile(input,output);
    files[rel]=createHash('sha256').update(await readFile(input)).digest('hex');
  }
  await copyFile(join(source,'LICENSE'),join(destination,'LICENSE'));
  const selected=Object.fromEntries(Object.entries(modules).sort().filter(([,dir])=>[...used].some(p=>p.startsWith(dir+'/'))));
  await writeFile(manifestPath,JSON.stringify({repository:'https://github.com/deepseek-ai/deepseek-harness',commit:pinned.commit,release:pinned.release,license:'MIT',modules:selected,files,build_adaptations:cua?[
    'Resolve common inputs through DSH_TOOLS.json. Include only message, error, attachment and event leaves needed by the standalone CUA host.',
    'Map original helper, worker and MCP package version references to the bundled artifacts.'
  ]:previous.build_adaptations},null,2)+'\n');
}
