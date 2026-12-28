import {bridgeBusinessPeer,peerHttpError} from '../../failover/bridge-business-peer.mjs';
import {quotaStatus} from '../../failover/rotation.mjs';
import {createCloudflareQuotaPolicy} from './quota-policy.mjs';

// Workerd implements Fetch's manual redirect mode. Never forward the
// authenticated Pages or Analytics request across a redirect.
async function edgeFetch(input, init = {}) {
  const response = await fetch(input, {...init, redirect: 'manual'});
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel();
    throw Error('unexpected redirect from cloud synchronization endpoint');
  }
  return response;
}

export function createCloudSyncDependencies(env, ledger) {
  const settings = typeof env.CLUSTER_CONFIG === 'string' ? JSON.parse(env.CLUSTER_CONFIG) : env.CLUSTER_CONFIG;
  const nodes=settings.nodes.map(n=>{
    const model=n.quota??settings.quotaModels[n.quotaIndex];
    return {...n,quota:{...model,dimensions:model.dimensions.map(d=>({...d,...n.lines?.[d.key]}))}};
  });
  const {publicOrigin, quota} = settings;
  const route = new URL('/.well-known/computer-bridge-route', publicOrigin);
  if (route.protocol !== 'https:' || route.origin !== publicOrigin) throw Error('invalid canonical Bridge origin');
  for (const n of nodes) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(n.projectName) ||
        n.origin !== 'https://' + n.projectName + '.pages.dev' || n.origin === publicOrigin)
      throw Error('expected a dedicated Bridge Pages control origin');
  }
  const peer = (n, epoch) => bridgeBusinessPeer({
    origin: n.origin, id: n.id, pool: n.accountId, epoch, token: env['CONTROL_' + n.id],
    fetcher: edgeFetch, deadlineMs: 120000,
  });
  const policy = createCloudflareQuotaPolicy({nodes, quota}, {
    usageTokenFor: id => env['USAGE_' + id], ledger, fetcher: edgeFetch,
  });
  const identify=async(url,headers={})=>{
    const r=await edgeFetch(url,{headers,cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw peerHttpError(r,'Bridge identity unavailable: HTTP '+r.status);
    const v=await r.json();
    if(!nodes.some(n=>n.id===v.targetId)||!Number.isSafeInteger(v.generation)||v.generation<0||
      !['waiting','staging','active','frozen','standby'].includes(v.phase))throw Error('invalid live Hub identity');
    return v;
  };
  const controlPeer=(id,epoch)=>{
    const n=nodes.find(n=>n.id===id);
    if(!n||!Number.isSafeInteger(epoch)||epoch<0)throw Error('invalid control peer');
    return {epoch,id,request:async(action,{method='POST',body,query={}}={})=>{
      if(!/^[a-z][a-z0-9-]*$/.test(action))throw Error('invalid peer action');
      const u=new URL('/__bridge_failover/'+action,n.origin);u.search=new URLSearchParams({...query,epoch:String(epoch)});
      const r=await edgeFetch(u,{method,headers:{Authorization:'Bearer '+env['CONTROL_'+id],'Content-Type':'application/json'},
        signal:AbortSignal.timeout(20000),...(method==='GET'?{}:{body:typeof body==='string'||body instanceof Uint8Array?body:JSON.stringify(body??{})})});
      const reply=await r.json().catch(()=>null);
      if(!r.ok)throw peerHttpError(r,'control peer '+action+' rejected ('+r.status+')',reply?.error);
      return reply;
    }};
  };
  const capacityEvidence=async id=>{
    const node=nodes.find(n=>n.id===id);
    let sample;try{sample=await policy.measure(node);}catch(error){sample=error.partialMeasurement;}
    return capacityReport(id,sample);
  };
  const capacityReport=(id,sample)=>{
    const node=nodes.find(n=>n.id===id),dimensions=policy.dimensions(node);
    const at=Date.now(),reserveMs=quota.reserveWindowMs??300000;
    const status=quotaStatus(dimensions,sample,at,{maxAgeMs:60000,reserveWindowMs:reserveMs});
    const limits=Object.fromEntries(dimensions.map(d=>{
      const serviceThreshold=d.serviceThreshold??d.threshold??.9,threshold=d.threshold??.9,used=sample?.used?.[d.key]??null;
      const forecast=Number.isFinite(used)?used+d.burnPerMs*(at-sample.at+reserveMs):null;
      return [d.key,{limit:d.limit,serviceThreshold,serviceLine:d.limit*serviceThreshold,threshold,cutoverLine:d.limit*threshold,
        used,forecast,migrateIn:d.migrateIn,migrateOut:d.migrateOut}];
    }));
    const verdict=policy.quotaVerdict({dimensions},sample,status),reason=!sample?'usage_unavailable':sample.pool!==node.accountId?'wrong_pool':
      !status.known?'stale_or_incomplete_measurement':verdict.due?'migration_threshold':
      !status.accepts?'missing_inbound_reserve':!verdict.accepts?'below_service_reserve':'eligible';
    return {id,at,measuredAt:sample?.at??null,pool:node.accountId,policyRevision:settings.policyRevision??null,
      eligible:reason==='eligible',reason,limits,...(sample?.missing?{missing:sample.missing}:{})};
  };
  return {
    controller:settings.controller,nodes,policy,controlPeer,
    replica:(id,epoch)=>peer(nodes.find(n=>n.id===id),epoch),
    // Legacy Pages exposes a public label + healthy Hub, not the Hub's role.
    // Only prewarm may use this value, paired with three authenticated role reads.
    prewarmRoute:async()=>{
      const r=await edgeFetch(route,{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(!r.ok)throw Error('prewarm public route unavailable: HTTP '+r.status);
      const {targetId,generation,phase}=await r.json();
      return {targetId,generation,phase:phase??null};
    },
    publicIdentity:()=>identify(route),
    nodeIdentity:(id,generation)=>identify(new URL(route.pathname,nodes.find(n=>n.id===id).origin),{
      'x-bridge-pilot-node':id,'x-bridge-pilot-origin':env['ORIGIN_'+id],'x-bridge-pilot-epoch':String(generation)}),
    authority: {async read() {
      const response = await edgeFetch(route, {cache: 'no-store', signal: AbortSignal.timeout(15000)});
      if (response.status === 503) return {id: null, migrating: true};
      if (!response.ok) throw peerHttpError(response,'Bridge route probe failed: HTTP ' + response.status);
      const {targetId, generation, migrationId, phase} = await response.json();
      if(phase!=='active')return {id:null,generation,migrating:true};
      if (!nodes.some(n => n.id === targetId) || !Number.isSafeInteger(generation) || generation < 0)
        throw Error('unknown Bridge writer or generation');
      return {id: targetId, generation, migrationId, migrating: false};
    }},
    peers: async ({id, generation}) => ({
      source: peer(nodes.find(n => n.id === id), generation),
      replicas: nodes.filter(n => n.id !== id).map(n => peer(n, generation + 1)),
    }),
    capacityEvidence,capacityReport,
    serviceCapacity:async id=>(await capacityEvidence(id)).eligible,
    calendar: policy.calendar, quota: policy.quota, reserveTransfer: policy.reserveTransfer,reserveTransferResult:policy.reserveTransferResult,
    pagedSnapshot: policy.pagedSnapshot, pinLimits: quota.snapshot,
  };
}
