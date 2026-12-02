// Compile byte-for-byte upstream DSH TypeScript. No Cua executable or native backend is bundled.
import {build} from 'esbuild';
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises';
import {resolve,relative,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const here=dirname(fileURLToPath(import.meta.url)), dest=join(here,'third_party/dsh-cua');
const source=resolve(process.env.BRIDGE_CUA_DSH_SOURCE || dest);
const commit='b830ec950faba0a46dda564be3e2d854afed94f1', repo='https://github.com/deepseek-ai/deepseek-harness';
const entries={
 'computer-use':'computer-use/computer-use/src/index',
 'computer-use/brand':'computer-use/computer-use/src/brand',
 'experimental-computer-use-cua-driver-mcp':'experimental/computer-use-cua-driver-mcp/src/index',
 'mcp-client':'mcp/mcp-client/src/index','attachment':'attachment/attachment/src/error',
 'llm':'llm/llm/src/error','util-values':'util/values/src/index','tools':'core/tools/src/json-schema',
 'scope':'core/scope/src/index','timeout':'util/timeout/src/index',
 'subprocess':'subprocess/subprocess/src/index','http-proxy':'util/http-proxy/src/install'
};
const result=await build({absWorkingDir:here,entryPoints:['cua-host.ts'],outfile:'cua-runtime.mjs',platform:'node',
 tsconfigRaw:{compilerOptions:{}},packages:'external',format:'esm',target:'node24',bundle:true,metafile:true,plugins:[{name:'unchanged-dsh-cua',setup(b){
 b.onResolve({filter:/^@deepseek-ai\/dsh-/},({path})=>{const e=entries[path.replace('@deepseek-ai/dsh-','')];
 if(!e)throw new Error('Unmapped DSH import: '+path);return {path:join(source,'packages',e+'.ts')};});}}]});
const manifest=join(here,'DSH_CUA.json');
if(source!==dest){
 const files={}; for(const input of [...Object.keys(result.metafile.inputs),'LICENSE'].sort()){
 const p=input==='LICENSE'?'LICENSE':relative(source,resolve(here,input)).replaceAll('\\','/');
 if(p.startsWith('../'))continue;
 const data=await readFile(join(source,p));
 if(!data.equals(execFileSync('git',['-C',source,'show',commit+':'+p])))throw new Error('Unexpected upstream change: '+p);
 const to=join(dest,p);await mkdir(dirname(to),{recursive:true});await copyFile(join(source,p),to);files[p]=createHash('sha256').update(data).digest('hex');
 }await writeFile(manifest,JSON.stringify({repository:repo,commit,release:'dsh-v0.2.1-rc.5',license:'MIT',files},null,2)+'\n');
}
