import {configNodes,quotaStatus} from './rotation.mjs';

/**
 * Explicit opt-in quota policy; not used by scheduled replication. Intended
 * to invoke a durable cutover callback only for a different healthy pool.
 * readActive() is the authority, including the routing/writer generation.
 */
export function createQuotaCutover({nodes,readActive,measure,canPrepare,perform,now=Date.now,
  maxAgeMs=60000,reserveWindowMs=300000,enabled=false,quotaVerdict,withControlLease,resume,observe=()=>{}}){
  const order=configNodes(nodes);
  // Share the lease with replication and writer changes.
  if(withControlLease&&[withControlLease,resume,quotaVerdict].some(fn=>typeof fn!=='function'))
    throw TypeError('missing durable cutover adapters');
  const move=async(decision,act)=>{
    try{await act(decision);}catch{/* The receipt may be lost. */}
    const next=await readActive();
    return {status:!next?.migrating&&next?.id===decision.to&&next.generation===decision.expectedGeneration+1
      ?'switched':'unconfirmed',decision};
  };
  let running,round;
  const invoke=async()=>{
    round={startedAt:now(),candidates:[],measurements:{}};
    await observe({...round,status:'inspecting'});
    if(!enabled)return {status:'disabled'};
    const active=await readActive();
    round.source=active?.id??null;round.generation=active?.generation??null;
    if(withControlLease&&active?.migrating){
      const d=active.migration;
      if(!d?.id||d.from===d.to||![d.from,d.to].every(id=>order.some(n=>n.id===id))||
         !Number.isSafeInteger(d.expectedGeneration)||d.expectedGeneration<0)return {status:'authority_unavailable'};
      return move(d,resume);
    }
    const i=order.findIndex(node=>node.id===active?.id);
    if(i<0||!Number.isSafeInteger(active.generation))throw Error('invalid routing authority');
    const origin=order[i];
    const cache=new Map();
    const state=async node=>{
      if(!node.dimensions.length)return {known:true,accepts:true,due:false};
      if(!cache.has(node.pool))cache.set(node.pool,Promise.resolve().then(()=>measure(node)).catch(()=>null));
      const result=await cache.get(node.pool);
      const sample=result?.pool===node.pool?result:null;
      round.measurements[node.id]=sample?{pool:node.pool,at:sample.at,used:sample.used}:null;
      const status=quotaStatus(node.dimensions,sample,now(),{maxAgeMs,reserveWindowMs});
      if(!quotaVerdict||!status.known)return status;
      const verdict=quotaVerdict(node,sample,status);
      return {known:true,due:verdict?.due===true,accepts:verdict?.accepts===true};
    };
    const [current,available]=await Promise.all([state(origin),Promise.resolve()
      .then(()=>origin.availability?.(active.generation)).catch(()=>null)]);
    round.availability=available===true||available===false?available:null;
    if(available!==false&&!current.known)return {status:'quota_unknown',node:active.id};
    if(available!==false&&!current.due)return {status:'unchanged',node:active.id};
    for(let offset=1;offset<order.length;offset++){
      const target=order[(i+offset)%order.length];
      const record={id:target.id};round.candidates.push(record);
      if(origin.pool&&origin.pool===target.pool){record.reason='shared_quota_pool';continue;}
      const metric=await state(target);
      if(!metric.accepts){record.reason=metric.known?'insufficient_capacity':'quota_unknown';continue;}
      if(!await Promise.resolve().then(()=>canPrepare(target,active)).catch(()=>false)){
        record.reason='target_not_ready';continue;
      }
      record.reason='selected';
      const decision={from:origin.id,to:target.id,expectedGeneration:active.generation};
      // Caller performs its own durable compare against the authority before fencing.
      if(withControlLease)return move(decision,perform);
      const result=await perform(decision);
      return {status:'cutover',decision,result};
    }
    return {status:'no_capacity',node:active.id};
  };
  const sample=async()=>{
    try{
      const result=await invoke();
      await observe({...round,finishedAt:now(),status:result.status,decision:result.decision??null});
      return result;
    }catch(error){await observe({...round,finishedAt:now(),status:'failed',error:error.name});throw error;}
  };
  return {inspect:()=>running??=Promise.resolve().then(()=>enabled&&withControlLease?withControlLease(sample):sample()).finally(()=>{running=undefined;})};
}

export const createLiveQuotaCutover=opts=>createQuotaCutover({...opts,withControlLease:opts.withControlLease||true});
