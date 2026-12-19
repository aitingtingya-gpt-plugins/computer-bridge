#!/usr/bin/env node
import {readFile, open, rename} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readCloudflareToken} from './credentials.mjs';
import {createBridgeStagedAdapter, catchUpSealedReplica} from '../../failover/bridge-staged-adapter.mjs';
import {pagesControlPeer} from './control-peer.mjs';
import {createPagesRouteDriver, scopedCloudflareRequest} from './route-driver.mjs';
import {createInitialWorkerRoute} from './initialize-worker-route.mjs';
import {deployPagesNode} from './deploy.mjs';
import {createCloudflareQuotaPolicy} from './quota-policy.mjs';

export function fileReceiptStore(path) {
  return {
    async load() {try {return JSON.parse(await readFile(path, 'utf8'));} catch (e) {if (e.code === 'ENOENT') return null; throw e;}},
    async save(value) {
      const pending = path + '.pending', file = await open(pending, 'w', 0o600);
      try {await file.writeFile(JSON.stringify(value, null, 2) + '\n'); await file.sync();} finally {await file.close();}
      await rename(pending, path);
      const parent = await open(dirname(path), 'r'); try {await parent.sync();} finally {await parent.close();}
    },
  };
}

/** Complete provider composition. Policy supplies real quota/calendar evidence;
 * this adapter supplies Cloudflare routes, deploy-before-fence, receipt lookup
 * and all Worker migration/business peers without a workers.dev dependency. */
export function createPagesClusterConfiguration(settings, {policy, dnsToken, pagesTokenFor, controlTokenFor,
  originTokenFor, fetcher = fetch, deploy = deployPagesNode, readManifest = path => readFile(path, 'utf8').then(JSON.parse)}) {
  for (const key of ['calendar', 'dailyEvent', 'reserveTransfer', 'quotaVerdict', 'measure', 'dimensions'])
    if (policy?.[key] === undefined) throw Error('Cloudflare cluster policy is missing ' + key);
  if (!policy.quota && !policy.budget) throw Error('Cloudflare cluster requires real transfer quota policy');
  const nodeMap = new Map(settings.nodes.map(n => [n.id, n]));
  const deploymentFor = async (node, generation) => {
    const manifest = await readManifest(node.receiptPath);
    if (manifest.nodeId !== node.id || manifest.accountId !== node.accountId || manifest.projectName !== node.projectName)
      throw Error('node deployment receipt identity differs');
    return manifest.deployments[generation]?.deploymentId;
  };
  const accountAPI = new Map(settings.nodes.map(n => [n.id, scopedCloudflareRequest({token: pagesTokenFor(n.id),
    prefix: `/accounts/${n.accountId}/pages/projects/${n.projectName}`, fetcher})]));
  const routeDriver = createPagesRouteDriver({publicOrigin: settings.publicOrigin, zoneId: settings.zoneId,
    recordId: settings.recordId, nodes: settings.nodes, deploymentFor, probe: fetcher,
    dnsRequest: scopedCloudflareRequest({token: dnsToken, prefix: `/zones/${settings.zoneId}`, fetcher}),
    pagesRequest: (n, path, init) => accountAPI.get(n.id)(path, init)});
  const peers = new Map();
  const peer = (id, generation) => {
    const key = id + ':' + generation;
    if (!peers.has(key)) {
      const n = nodeMap.get(id);
      if (!n) throw Error('unknown Cloudflare cluster node');
      peers.set(key, pagesControlPeer({projectName: n.projectName, controlOrigin: n.origin,
        publicOrigin: settings.publicOrigin, epoch: generation, token: controlTokenFor(id),
        originToken: originTokenFor(id), fetcher}));
    }
    return peers.get(key);
  };
  const replica = (id, generation) => peer(id, generation).businessReplica(id, nodeMap.get(id).accountId);
  const pendingDeployments = new Map();
  const ensureDeployment = (n, generation) => {
    const key = n.id + ':' + generation;
    if (!pendingDeployments.has(key)) pendingDeployments.set(key, (async () => {
      let pinned;
      try {pinned = await deploymentFor(n, generation);} catch (e) {if (e.code !== 'ENOENT') throw e;}
      if (pinned) {
        const current = await accountAPI.get(n.id)(`/accounts/${n.accountId}/pages/projects/${n.projectName}`, {method: 'GET'});
        if (current.canonical_deployment?.id !== pinned) throw Error('prepared generation is no longer the production Pages deployment');
        return;
      }
      await deploy({...n, nodeId: n.id, publicOrigin: settings.publicOrigin, generation, branch: n.branch ?? 'main',
        hubName: `epoch-${generation}`, initialShared: false, tokenEnv: 'BRIDGE_SELECTED_PAGES_TOKEN'},
      {receiptPath: n.receiptPath, credentials: {...process.env, BRIDGE_SELECTED_PAGES_TOKEN: pagesTokenFor(n.id)}});
    })().finally(() => pendingDeployments.delete(key)));
    return pendingDeployments.get(key);
  };
  return {
    ...policy, publicOrigin: settings.publicOrigin, sourceId: settings.sourceId, statePath: settings.statePath,
    intervalMs: settings.intervalMs ?? 30000, routeDriver,
    nodes: settings.nodes.map(n => ({id: n.id, pool: n.accountId,
      dimensions: policy.dimensions(n), measure: (_node, options) => policy.measure(n, options), billingWindow:policy.calendar.billingWindow,
      businessReplica: generation => replica(n.id, generation)})),
    canPrepare: async (n, generation) => {
      const status = await peer(n.id, generation).status();
      if (status.phase !== 'standby') return false;
      await ensureDeployment(nodeMap.get(n.id), generation);
      return true;
    },
    adapterFor({sourceId, targetId, generation, quota}) {
      return createBridgeStagedAdapter({versionOnly:true,source: peer(sourceId, generation - 1), target: peer(targetId, generation),
        catchUp: catchUpSealedReplica({source: replica(sourceId, generation - 1), target: replica(targetId, generation), quota}),
        readiness: async ({target, module, plan, total, keysetDigest}) => (await target.staged('verify', {plan, total, keysetDigest}, {module})).ready === true});
    },
  };
}

export async function runPagesCluster(settingsPath, command, args = []) {
  const from = dirname(resolve(settingsPath)), settings = JSON.parse(await readFile(settingsPath, 'utf8'));
  for (const n of settings.nodes) n.receiptPath = resolve(from, n.receiptPath);
  settings.statePath = resolve(from, settings.statePath);
  const initialStore = fileReceiptStore(settings.statePath + '.initial-pages-route.json');
  const credential = pin => readCloudflareToken(pin, from);
  if(settings.controller&&['serve','switch','status','sync'].includes(command)){
    if(command==='serve')throw Error('this Cloudflare cluster is already managed by its durable Worker controller');
    const host=settings.nodes.find(n=>n.id===(settings.schedulerNode??settings.controller?.sourceId??settings.sourceId)),name=settings.schedulerName??'computer-bridge-daily-sync';
    if(!host||!/^[a-z0-9-]+$/.test(name))throw Error('invalid cloud controller coordinates');
    const api=scopedCloudflareRequest({token:await credential(host.workerCredential??host.usageCredential),
      prefix:'/accounts/'+host.accountId+'/workers'});
    const {subdomain}=await api('/accounts/'+host.accountId+'/workers/subdomain',{method:'GET'});
    if(!/^[a-z0-9-]+$/.test(subdomain))throw Error('invalid controller account subdomain');
    const url='https://'+name+'.'+subdomain+'.workers.dev'+(command==='status'?'/controller/status':command==='switch'?'/controller/switch':'/sync');
    const response=await fetch(url,{method:command==='status'?'GET':'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+(await readFile(resolve(from,'daily-scheduler.token'),'utf8')).trim(),'Content-Type':'application/json'},
      ...(command==='status'?{}:{body:JSON.stringify(command==='switch'?{targetId:args[0],migrationId:args[1]}:{resumeRequestId:args[0]})})});
    if(!response.ok)throw Error('cloud controller rejected '+command+' (HTTP '+response.status+')');
    return response.json();
  }
  if (command === 'deploy') {
    const n = settings.nodes.find(n => n.id === args[0]), generation = Number(args[1]);
    if (!n || !Number.isSafeInteger(generation) || generation < 0) throw Error('deploy requires node and generation');
    const token = await credential(n.pagesCredential), initial = n.id === settings.sourceId && generation === 0 && settings.originalWorker;
    return deployPagesNode({...n, nodeId: n.id, generation, publicOrigin: settings.publicOrigin,
      branch: n.branch ?? 'main', tokenEnv: 'BRIDGE_SELECTED_PAGES_TOKEN',
      ...(initial ? {hubClass: 'ComputerHub', hubName: 'shared', initialShared: true} : {})},
    {receiptPath: n.receiptPath, credentials: {...process.env, BRIDGE_SELECTED_PAGES_TOKEN: token}});
  }
  const dnsToken = await credential(settings.dnsCredential);
  const pagesTokens = new Map(await Promise.all(settings.nodes.map(async n => [n.id, await credential(n.pagesCredential)])));
  if (command === 'initialize') {
    const n = settings.nodes.find(n => n.id === settings.sourceId), manifest = JSON.parse(await readFile(n.receiptPath, 'utf8'));
    const workerToken = await credential(settings.originalWorker.credential);
    return createInitialWorkerRoute({publicOrigin: settings.publicOrigin, zoneId: settings.zoneId,
      node: {...n, deploymentId: manifest.deployments[0].deploymentId}, originalWorker: settings.originalWorker,
      receiptStore: initialStore,
      dnsRequest: scopedCloudflareRequest({token: dnsToken, prefix: `/zones/${settings.zoneId}`}),
      workerRequest: scopedCloudflareRequest({token: workerToken, prefix: `/accounts/${n.accountId}/workers/domains`}),
      pagesRequest: (_n, p, init) => scopedCloudflareRequest({token: pagesTokens.get(n.id),
        prefix: `/accounts/${n.accountId}/pages/projects/${n.projectName}`})(p, init),
    }).publish();
  }
  if (settings.originalWorker) {
    const receipt = await initialStore.load();
    if (receipt?.phase !== 'complete') throw Error('original Worker route initialization is not complete');
    settings.recordId = receipt.recordId;
  }
  const controls = new Map(await Promise.all(settings.nodes.map(async n => [n.id, await credential(n.controlCredential)])));
  const origins = new Map(await Promise.all(settings.nodes.map(async n => [n.id, await credential(n.originCredential)])));
  const [{openBridgeCluster}, {openNodeCutoverStore}] = await Promise.all([
    import('../../failover/node-cluster.mjs'), import('../../failover/node-cutover-store.mjs')]);
  const store = openNodeCutoverStore(settings.statePath);
  let cluster;
  try {
    let policy;
    if (settings.policyModule) policy = (await import(pathToFileURL(resolve(from, settings.policyModule)).href)).default;
    else {
      const usage = new Map(await Promise.all(settings.nodes.map(async n => [n.id, await credential(n.usageCredential)])));
      policy = createCloudflareQuotaPolicy(settings, {usageTokenFor: id => usage.get(id), ledger: store.reserve});
    }
    const config = createPagesClusterConfiguration(settings, {policy, dnsToken, pagesTokenFor: id => pagesTokens.get(id),
      controlTokenFor: id => controls.get(id), originTokenFor: id => origins.get(id)});
    let dailyOwner=settings.dailyOwner,readDailyOffer,runExternalManual;
    const clockSecret=await readFile(resolve(from,'daily-scheduler.token'),'utf8').then(s=>s.trim(),e=>{
      if(e.code!=='ENOENT')throw e;
    });
    dailyOwner??=clockSecret?'external':'node';
    if(dailyOwner==='external'){
      if(!clockSecret)throw Error('external daily scheduler credential missing');
      const host=settings.nodes.find(n=>n.id===(settings.schedulerNode??settings.controller?.sourceId??settings.sourceId));
      if(!host)throw Error('external daily scheduler node missing');
      const endpoint=async()=>{
        const cf=scopedCloudflareRequest({token:await credential(host.workerCredential??host.usageCredential),
          prefix:'/accounts/'+host.accountId+'/workers'});
        const {subdomain}=await cf('/accounts/'+host.accountId+'/workers/subdomain',{method:'GET'});
        if(!/^[a-z0-9-]+$/.test(subdomain))throw Error('invalid scheduler account subdomain');
        return 'https://'+(settings.schedulerName??'computer-bridge-daily-sync')+'.'+subdomain+'.workers.dev/status';
      };
      let statusUrl;
      runExternalManual=async id=>{
        statusUrl??=await endpoint();
        const r=await fetch(new URL('/sync',statusUrl),{method:'POST',headers:{Authorization:'Bearer '+clockSecret},
          body:JSON.stringify({resumeRequestId:id}),redirect:'error',signal:AbortSignal.timeout(12000)});
        if(!r.ok)throw Error('manual replication was not accepted: '+r.status);
        return r.json();
      };
      readDailyOffer=async()=>{
        statusUrl??=await endpoint();
        const r=await fetch(statusUrl,{headers:{Authorization:'Bearer '+clockSecret},redirect:'error',signal:AbortSignal.timeout(12000)});
        if(!r.ok)throw Error('daily scheduler status unavailable: '+r.status);
        return r.json();
      };
    }
    cluster = await openBridgeCluster({...config, store, dailyOwner,readDailyOffer,runExternalManual,headless: command !== 'serve', report: r => console.log(JSON.stringify(r))});
    if (command === 'serve') {
      for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {await cluster.close(); store.close();});
      return {status: 'running'};
    }
    return command === 'status' ? await cluster.readStatus() : command === 'sync' ? await cluster.sync(args[0]) :
      await cluster.switch({targetId: args[0], migrationId: args[1]});
  } finally {if (command !== 'serve' || !cluster) {await cluster?.close(); store.close();}}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [settings, command = 'status', ...args] = process.argv.slice(2);
  if (!settings || !['deploy', 'initialize', 'serve', 'status', 'sync', 'switch'].includes(command) ||
      (command === 'sync' ? args.length > 1 : args.length !== (['deploy', 'switch'].includes(command) ? 2 : 0)))
    throw Error('Usage: cluster.mjs settings.json deploy NODE GENERATION | initialize | serve | status | sync [REQUEST_ID] | switch NODE MIGRATION_ID');
  runPagesCluster(settings, command, args).then(r => console.log(JSON.stringify(r)), e => {console.error(e.message); process.exitCode = 1;});
}
