import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DAILY_SYNC_CRON } from './scheduled-entry.mjs';
import { readCloudflareToken } from './credentials.mjs';

const gateway = fileURLToPath(new URL('../../', import.meta.url));
const [path, action = 'readback', selectedHost, resumeRequestId] = process.argv.slice(2);
if (!path || !['deploy', 'dry-run', 'readback', 'status', 'sync'].includes(action))
  throw Error('Usage: deploy-daily-scheduler.mjs <private-cluster.json> deploy|dry-run|readback|status|sync [hosting-node] [resume-request-id]');
const config = JSON.parse(await readFile(path, 'utf8')), from = dirname(resolve(path));
const hostId = selectedHost ?? config.schedulerNode ?? config.controller?.sourceId ?? config.sourceId;
const host = config.nodes.find(n => n.id === hostId);
if (!host) throw Error('Unknown scheduler hosting node');
const name = config.schedulerName ?? 'computer-bridge-daily-sync', cron = DAILY_SYNC_CRON;
if(!/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(name))throw Error('invalid schedulerName');
const clockTokenPath = join(from, 'daily-scheduler.token'), readPath=join(from,'daily-route-read.token');
const watchCron='*/5 * * * *';
const credential = ref => readCloudflareToken(ref, from);
const token = async () => credential(host.workerCredential ?? host.usageCredential);
async function cf(path) {
  const resp = await fetch('https://api.cloudflare.com/client/v4/accounts/' + host.accountId + '/workers/' + path,
    {headers: {Authorization: 'Bearer ' + await token()}});
  const json = await resp.json();
  if (!resp.ok || !json.success) throw Error('Cloudflare ' + resp.status + ' ' + (json.errors ?? []).map(x=>x.code).join(','));
  return json.result;
}
async function readback() {
  const [schedules, route] = await Promise.all([cf('scripts/' + name + '/schedules'), cf('subdomain')]);
  const list = Array.isArray(schedules) ? schedules : schedules.schedules;
  if (![cron,watchCron].every(expected=>list?.some(s => s.cron === expected))) throw Error('Daily cron missing on Cloudflare');
  const url = 'https://' + name + '.' + route.subdomain + '.workers.dev';
  console.log(JSON.stringify({worker: name, hostingNode: hostId, cron, timeZone: 'UTC', url}));
  return url;
}
if (action === 'readback') await readback();
else if (action === 'status' || action === 'sync') {
  const url = await readback();
  const auth = (await readFile(clockTokenPath, 'utf8')).trim();
  if(action==='status'&&resumeRequestId&&!/^daily:\d{4}-\d\d-\d\d$/.test(resumeRequestId))throw Error('expected a dated daily batch ID');
  const query=action==='status'&&resumeRequestId?'?id='+encodeURIComponent(resumeRequestId):'';
  const resp = await fetch(url + '/' + action + query,{method: action === 'sync' ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + auth, 'Content-Type':'application/json'},
    body: action === 'sync' && resumeRequestId ? JSON.stringify({resumeRequestId}) : undefined, redirect:'error'});
  console.log(await resp.text());
  if (!resp.ok) throw Error('Scheduler ' + action + ' HTTP ' + resp.status);
} else {
  // Quota models may be identical across nodes. Store each distinct model only
  // once to respect the Free plan's Worker variable size limit.
  const models = [], nodeModels = new Map();
  const nodes = config.nodes.map(({id,accountId,origin,projectName,quota}) => {
    // Per-node service and exit lines must not duplicate an otherwise identical
    // operation cost model: the Free plan caps a single text binding at 5 KiB.
    const lines={},dimensions=quota.dimensions.map(({threshold,serviceThreshold,...dimension})=>{
      if(threshold!==undefined||serviceThreshold!==undefined)lines[dimension.key]={threshold,serviceThreshold};
      return dimension;
    });
    const model={...quota,dimensions},serialized=JSON.stringify(model);
    if (!nodeModels.has(serialized)) {nodeModels.set(serialized, models.length); models.push(model);}
    return {id,accountId,origin,projectName,quotaIndex:nodeModels.get(serialized),lines};
  });
  const controller=config.controller&&Object.fromEntries(
    ['sourceId','initialGeneration','initialMigrationId','initialPrewarmId','inspectMs','requireArm','frontProject']
      .filter(k=>Object.hasOwn(config.controller,k)).map(k=>[k,config.controller[k]]));
  if(controller?.requireArm)controller.frontProject=config.frontProject;
  if(!controller||!config.nodes.some(n=>n.id===controller.sourceId)||!Number.isSafeInteger(controller.initialGeneration)||
    controller.initialGeneration<0||!(controller.initialMigrationId===null||typeof controller.initialMigrationId==='string'))
    throw Error('pin controller.sourceId / initialGeneration / initialMigrationId from the active Hub before deployment');
  const main = join(gateway, 'adapters/cloudflare/production-scheduler.mjs');
  const wrangler = {
    name, main, account_id: host.accountId, compatibility_date:'2026-10-28',
    compatibility_flags: ['nodejs_compat','global_fetch_strictly_public'],
    workers_dev: true, preview_urls: false, routes: [],
    triggers:{crons:[cron,watchCron]},
    vars: {CLUSTER_CONFIG:{publicOrigin:config.publicOrigin,policyRevision:Date.now(),nodes,controller, quotaModels:models, quota:config.quota}},
    durable_objects:{bindings:[{name:'SYNC_CLOCK',class_name:'BridgeSyncClock'}]},
    migrations:[{tag:'v1',new_sqlite_classes:['BridgeSyncClock']}]
  };
  const temp = await mkdtemp(join(tmpdir(),'bridge-clock-deploy-'));
  try {
    const cfg = join(temp,'wrangler.json'), secretsFile = join(temp,'secrets.json');
    await writeFile(cfg, JSON.stringify(wrangler),{mode:0o600});
    const env = {...process.env,WRANGLER_SEND_METRICS:'false'};
    const args = [join(gateway,'node_modules/wrangler/bin/wrangler.js'),'deploy','--minify','--config',cfg];
    if (action === 'dry-run') args.push('--dry-run','--outdir',join(temp,'bundle'));
    else {
      try {await writeFile(clockTokenPath,randomBytes(32).toString('hex')+'\n',{mode:0o600,flag:'wx'});}
      catch(error) {if(error.code!=='EEXIST') throw error;}
      if(!config.routeReadCredential){
        try{await writeFile(readPath,randomBytes(32).toString('hex')+'\n',{mode:0o600,flag:'wx'});}
        catch(error){if(error.code!=='EEXIST')throw error;}
      }
      const secrets = {SCHEDULER_TOKEN:(await readFile(clockTokenPath,'utf8')).trim(),
        ROUTE_READ_TOKEN:config.routeReadCredential?await credential(config.routeReadCredential):(await readFile(readPath,'utf8')).trim()};
      for (const n of config.nodes) {
        secrets['ORIGIN_'+n.id]=await credential(n.originCredential);
        secrets['CONTROL_'+n.id] = await credential(n.controlCredential);
        secrets['USAGE_'+n.id] = await credential(n.usageCredential);
      }
      await writeFile(secretsFile,JSON.stringify(secrets),{mode:0o600});
      env.CLOUDFLARE_API_TOKEN = await token();
      args.push('--secrets-file',secretsFile);
    }
    execFileSync(process.execPath,args,{cwd:gateway,env,stdio:'inherit'});
  } finally {await rm(temp,{recursive:true,force:true});}
  if(action==='deploy') await readback();
}
