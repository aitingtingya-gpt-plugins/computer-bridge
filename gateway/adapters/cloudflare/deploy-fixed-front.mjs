// One-time installation/update of the fixed Pages front. This command does not
// bind a custom domain, rewrite DNS, change the writer or start a replication job.
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {readCloudflareToken} from './credentials.mjs';
import {buildFixedFront} from './build-fixed-front.mjs';
import {fixedFrontConfiguration} from './fixed-front-config.mjs';

const [settings,action,selectedHost]=process.argv.slice(2);
if(!settings||!['prepare','deploy','check'].includes(action))throw Error('Usage: deploy-fixed-front.mjs settings.json prepare|deploy|check [hostId]');
const directory=dirname(resolve(settings)),c=JSON.parse(await readFile(settings,'utf8')),hostId=selectedHost??c.schedulerNode??c.controller?.sourceId??c.sourceId,host=c.nodes.find(n=>n.id===hostId);
const project=c.frontProject,script=c.schedulerName??'computer-bridge-daily-sync';
if(!host||!project||c.nodes.some(n=>n.projectName===project))throw Error('dedicated front Pages project required');
const credential=ref=>readCloudflareToken(ref,directory);
const token=await credential(host.pagesCredential);
const config=fixedFrontConfiguration({projectName:project,accountId:host.accountId,publicOrigin:c.publicOrigin,controllerScript:script,nodes:c.nodes});
const base='https://api.cloudflare.com/client/v4/accounts/'+host.accountId+'/pages/projects';
async function api(path,method='GET',body){
  const r=await fetch(base+path,{method,redirect:'error',signal:AbortSignal.timeout(30000),
    headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:body&&JSON.stringify(body)});
  const d=await r.json();if(!r.ok||!d.success)throw Object.assign(Error('Pages '+r.status+' '+(d.errors??[]).map(e=>e.code)),{status:r.status});
  return d.result;
}
let prior;
try{prior=await api('/'+project);}catch(err){if(action!=='prepare'||err.status!==404)throw err;}
if(!prior&&action==='prepare')prior=await api('','POST',{name:project,production_branch:'main'});
if(prior.name!==project||prior.subdomain!==project+'.pages.dev'||prior.production_branch!=='main')throw Error('unexpected Pages project');
if(action==='prepare'){console.log(JSON.stringify({project,prepared:true}));}
else {
  if(action==='deploy'){
    const temp=await mkdtemp(join(tmpdir(),'bridge-fixed-front-'));
    try{
      const output=join(temp,'dist'),secrets={ROUTE_READ_TOKEN:c.routeReadCredential?await credential(c.routeReadCredential):(await readFile(resolve(directory,'daily-route-read.token'),'utf8')).trim()};
      for(const n of c.nodes)secrets['ORIGIN_'+n.id]=await credential(n.originCredential);
      await buildFixedFront(output);
      // Put encrypted variables on this dedicated production environment before
      // uploading the Pages deployment; Wrangler reads its normal local config.
      const env_vars=Object.fromEntries(Object.entries(secrets).map(([k,value])=>[k,{type:'secret_text',value}]));
      await api('/'+project,'PATCH',{deployment_configs:{production:{env_vars}}});
      await writeFile(join(temp,'wrangler.json'),JSON.stringify(config),{mode:0o600});
      const bin=fileURLToPath(new URL('../../node_modules/wrangler/bin/wrangler.js',import.meta.url));
      execFileSync(process.execPath,[bin,'pages','deploy',output,'--project-name',project,'--branch','main'],{cwd:temp,
        env:{...process.env,CI:'1',WRANGLER_SEND_METRICS:'false',CLOUDFLARE_API_TOKEN:token,CLOUDFLARE_ACCOUNT_ID:host.accountId},
        stdio:'inherit'});
    }finally{await rm(temp,{recursive:true,force:true});}
  }
  const active=(await api('/'+project)).canonical_deployment;
  if(!active?.id)throw Error('no active Pages deployment');
  const release=await api('/'+project+'/deployments/'+active.id);
  if(release.latest_stage?.status!=='success'||release.environment!=='production'||release.services?.BRIDGE_COORDINATOR?.service!==script||
      release.env_vars?.PUBLIC_URL?.value!==c.publicOrigin||
      [ 'ROUTE_READ_TOKEN',...c.nodes.map(n=>'ORIGIN_'+n.id)].some(k=>release.env_vars?.[k]?.type!=='secret_text'))throw Error('front binding readback differs');
  console.log(JSON.stringify({project,deployment:active.id,controller:script}));
}
