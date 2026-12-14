import {runScheduledReplication} from './scheduled-sync.mjs';

/**
 * Compose the ordinary journal synchronizer with automatic relay selection.
 * All peers must use one durable journal lineage/generation. The coordinator
 * pins the authoritative head once and never routes business traffic.
 *
 * The existing quota planner meters storage/API operations. reserveTransfer
 * additionally reserves node/pool transfer capacity evaluated for this stage's
 * pinned head; an allowance on a different pool cannot bypass destination
 * write limits. Its reservations can be shared/durable in the provider adapter.
 */
export async function runRelayedScheduledReplication({
  calendar, now, source, replicas, quota, reserveTransfer, batchSize=128,snapshotTransfer,
}) {
  const windowKey=await calendar.windowKey(now);
  if(windowKey===null)return {status:'outside_window'};
  if(typeof windowKey!=='string'||!windowKey||typeof reserveTransfer!=='function')
    throw Error('valid scheduled transfer window and transfer quota required');
  const peers=new Map([[source?.id,source]]);
  for(const node of replicas){
    if(!node?.id||peers.has(node.id))throw Error('distinct scheduled relay peers required');
    peers.set(node.id,node);
  }
  for(const [id,node] of peers)if(typeof id!=='string'||!id||typeof node?.pool!=='string'||!node.pool)
    throw Error('scheduled relay requires explicit node and pool identity');
  const states=new Map(replicas.map(node=>[node.id,{id:node.id,cursor:null,status:'pending'}]));
  const result=(status,head=null)=>({status,windowKey,head,replicas:[...states.values()]});
  if(!states.size)return result('complete');
  const reserve=(node,operation,units,details={})=>
    quota.reserve({windowKey,nodeId:node.id,pool:node.pool,operation,units,...details});
  if(await reserve(source,'bounds',1)!==true)return result('source_quota');
  let bounds;
  try{bounds=await source.getBounds({windowKey});}catch{return result('source_failed');}
  if(!Number.isSafeInteger(bounds?.head)||!Number.isSafeInteger(bounds?.retainedAfter)||
    bounds.retainedAfter<0||bounds.head<bounds.retainedAfter)throw Error('invalid authoritative relay watermark');
  let {head}=bounds;
  const confirmed=new Set();
  const attempted=new Map(replicas.map(r=>[r.id,new Set()]));
  for(const node of replicas){
    const s=states.get(node.id);
    try{
      if(await reserve(node,'cursor',1)!==true){s.status='quota';continue;}
      s.cursor=await node.getCursor({windowKey});
      if(s.cursor!==null&&(!Number.isSafeInteger(s.cursor)||s.cursor<0||s.cursor>head))
        throw Error('invalid relay destination cursor');
      if(s.cursor===head){s.status='complete';confirmed.add(node.id);}
    }catch{s.status='replica_failed';s.stage='cursor';}
  }
  if(snapshotTransfer?.prepare&&[...states.values()].some(s=>s.status==='pending'&&(s.cursor===null||s.cursor<bounds.retainedAfter))){
    const pinned=await snapshotTransfer.prepare({source,head,windowKey,now,
      reserveSource:(operation,units,details)=>reserve(source,operation,units,details)});
    if(!Number.isSafeInteger(pinned?.through)||pinned.through<0||[...states.values()].some(s=>s.cursor!==null&&s.cursor>pinned.through))return result(pinned?.status??'source_failed',head);
    head=pinned.through;bounds={...bounds,head};
    // A replica caught up to the earlier bounds may still need the commits
    // that became part of the atomically pinned immutable image.
    for(const state of states.values())if(state.status==='complete'&&state.cursor!==head){
      state.status='pending';confirmed.delete(state.id);
    }
  }
  // Prefer a different pool as first new donor: the active pool's remaining
  // transfer budget cannot fund a relay that is still on that same pool.
  const ordered=[...replicas].sort((a,b)=>
    Number(a.pool===source.pool)-Number(b.pool===source.pool));
  let progress;
  do{
    progress=false;
    for(const target of ordered){
      const s=states.get(target.id);
      if(s.status!=='pending')continue;
      const tried=attempted.get(target.id);
      for(const donorId of [source.id,...confirmed]){
        if(tried.has(donorId)||donorId===target.id)continue;
        tried.add(donorId);
        const donor=peers.get(donorId);
        if(await reserveTransfer({windowKey,head,from:donor.id,to:target.id,
          sourcePool:donor.pool,targetPool:target.pool,cursor:s.cursor})!==true)continue;
        // Source bounds are already charged and pinned for this window.
        // For a relay, read actual donor bounds and independently verify it
        // still presents the pinned commit range before trusting its bytes.
        const from=donor===source?{...source,getBounds:()=>bounds}:{
          ...donor,getBounds:async x=>{
            const current=await donor.getBounds(x);
            if(current?.head!==head)throw Error('relay donor no longer presents pinned head');
            return current;
          }
        };
        const copy=await runScheduledReplication({
          calendar:{windowKey:()=>windowKey},now,source:from,replicas:[{...target,getCursor:()=>s.cursor}],
          quota:{reserve:x=>x.operation==='cursor'||x.operation==='bounds'&&donor===source?true:quota.reserve(x)},
          batchSize,snapshotTransfer,
        });
        const done=copy.replicas[0];
        if(copy.status==='complete'&&done?.cursor===head){
          Object.assign(s,done,{from:donorId});confirmed.add(target.id);progress=true;
          break;
        }
        if(copy.status==='source_quota'||copy.status==='source_failed'||done?.status==='source_quota'){
          // A transport may have delivered some prior batches in this pass.
          // Without a fresh actual cursor, never point another donor at it.
          if(done?.cursor!==s.cursor&&done?.cursor!==null){
            s.cursor=done.cursor;s.status='replica_failed';s.stage='partial_before_source_failure';break;
          }
          continue;
        }
        Object.assign(s,done??{status:copy.status});break;
      }
    }
  }while(progress);
  for(const s of states.values())if(s.status==='pending')s.status='transfer_capacity';
  return result([...states.values()].every(r=>r.status==='complete')?'complete':'partial',head);
}
