import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {configNodes,quotaStatus} from './rotation.mjs';
import {dailyWindow} from './scheduled-window.mjs';
import {createBridgeStagedAdapter,catchUpSealedReplica} from './bridge-staged-adapter.mjs';
import {budgetedPagedSnapshot,pinnedSnapshotReadUnits} from './transfer-paged-snapshot.mjs';
import {transferBudget} from './transfer-budget.mjs';

// Modules referenced by the operator's manifest are trusted local deployment scripts.
// The coordinator never derives module names, control addresses or credentials from a request.
export async function loadProviderManifest(filename){
  const directory=dirname(resolve(filename));
  const spec=JSON.parse(await readFile(filename,'utf8'));
  const load=file=>import(pathToFileURL(resolve(directory,file)).href);
  const context={directory,publicOrigin:spec.publicOrigin,sourceId:spec.sourceId};
  const nodes=await Promise.all(spec.nodes.map(async config=>{
    const {openNode}=await load(config.adapter);
    const node=await openNode(config,context);
    for(const name of ['peer','deploy','availability','measure','verdict','quote','billingWindow'])
      if(typeof node[name]!=='function')throw Error('node '+config.id+' lacks '+name);
    return {...node,id:config.id};
  }));
  configNodes(nodes);
  const control=spec.controlAdapter?await (await load(spec.controlAdapter)).openControl(spec,context):{};
  const calendar={...dailyWindow(spec.window),billingWindow:at=>JSON.stringify(nodes.map(n=>[n.id,n.billingWindow(at)]))};
  const scheduled=now=>{
    if(!calendar.windowKey(now))return null;
    const offset=spec.window.offsetMinutes*60000,day=86400000;
    let start=Math.floor((now+offset)/day)*day-offset+spec.window.startMinute*60000;
    if(start>now)start-=day;
    return {kind:'daily',scheduledAt:start};
  };
  const tls=spec.tls?Object.fromEntries(await Promise.all(Object.entries(spec.tls).map(async ([k,v])=>[k,await readFile(resolve(directory,v))]))):undefined;
  return {statePath:resolve(directory,spec.statePath),openStore:control.openStore,nodes,
    compose(store){
      const byId=new Map(nodes.map(n=>[n.id,n]));
      const peer=(id,generation)=>byId.get(id).peer(generation);
      const replica=(id,generation)=>peer(id,generation).businessReplica(id,byId.get(id).pool);
      const owner=(id,pool)=>{
        const n=byId.get(id);
        if(!n||n.pool!==pool)throw Error('reservation node and quota pool differ');
        return n;
      };
      const quota={reserve:async request=>{
        const n=owner(request.nodeId,request.pool),cycle=n.billingWindow(Date.now());
        const entry=await n.quote(request);
        return !!entry&&cycle===n.billingWindow(Date.now())&&store.reserveBatch([entry]);
      }};
      const reserveTransferResult=(r,{checkOnly}={})=>{
        // Two node adapters can price the same account differently.
        const source=owner(r.from,r.sourcePool),target=owner(r.to,r.targetPool);
        const at=Date.now(),a=source.billingWindow(at),b=target.billingWindow(at);
        return transferBudget(r,{checkOnly,quote:request=>{
          const n=request.transferSide==='source'?source:target;
          return n.quoteResult?n.quoteResult(request):n.quote(request);
        },open:()=>{
          const now=Date.now();
          return a===source.billingWindow(now)&&b===target.billingWindow(now)&&
            (r.billingDay===undefined||calendar.billingWindow(now)===r.billingDay&&calendar.windowKey(now)===r.windowKey);
        },preview:store.reserve?.preview,
        commit:entries=>store.reserveBatchResult?store.reserveBatchResult(entries):store.reserveBatch(entries)});
      };
      const capacityEvidence=async id=>{
        const n=byId.get(id);let sample;
        try{sample=await n.measure();}catch{return {id,at:Date.now(),eligible:false,reason:'usage_unavailable'};}
        const at=Date.now(),status=quotaStatus(n.dimensions,sample,at,{maxAgeMs:60000,reserveWindowMs:300000});
        const reason=n.dimensions.length&&sample?.pool!==n.pool?'wrong_pool':!status.known?'unconfirmed_measurement':
          n.verdict(sample,status)?.accepts===true?'eligible':'below_service_reserve';
        return {id,at,measuredAt:sample?.at??null,pool:n.pool,eligible:reason==='eligible',reason};
      };
      return {...control,sourceId:spec.sourceId,publicOrigin:spec.publicOrigin,calendar,
        dailyOwner:'node',dailyEvent:scheduled,ensureReplicaGeneration:(id,g)=>byId.get(id).deploy(g),
        listen:spec.listen,tls,intervalMs:spec.intervalMs,statePath:resolve(directory,spec.statePath),
        pinLimits:{...spec.snapshot,lineage:spec.publicOrigin},
        storageCapacity:async id=>byId.get(id).storage?.()??{},
        nodes:nodes.map(n=>({...n,businessReplica:g=>replica(n.id,g)})),capacityEvidence,serviceCapacity:async id=>(await capacityEvidence(id)).eligible,
        authorize:({url})=>/^\/(?:internal(?:[/-]|$)|__bridge_)/.test(url.pathname)?null:{scope:'migration'},
        route:({provider,generation})=>peer(provider,generation).route,
        quotaVerdict:(node,s,status)=>byId.get(node.id).verdict(s,status),quota,
        reserveTransferResult,reserveTransfer:async r=>(await reserveTransferResult(r)).status==='granted',
        canPrepare:async(n,g)=>{await byId.get(n.id).deploy(g);return (await peer(n.id,g).status()).phase==='standby';},
        pagedSnapshot:budgetedPagedSnapshot({lineage:spec.publicOrigin,pinLimits:({now})=>({
          maxRows:spec.snapshot.maxRows,maxBytes:spec.snapshot.maxBytes,readUnits:spec.snapshot.readUnits??pinnedSnapshotReadUnits,
          expiresAt:now+spec.snapshot.ttlMs})}),
        adapterFor:({sourceId,targetId,generation,...options})=>createBridgeStagedAdapter({versionOnly:true,...options,
          source:peer(sourceId,generation-1),target:peer(targetId,generation),
          catchUp:catchUpSealedReplica({source:replica(sourceId,generation-1),target:replica(targetId,generation),quota}),
          readiness:async({target,module,plan,total,keysetDigest})=>(await target.staged('verify',{plan,total,keysetDigest},{module})).ready===true})
      };
    }};
}
