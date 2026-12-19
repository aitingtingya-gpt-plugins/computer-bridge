import {quoteFailure} from './transfer-budget.mjs';
import {recordQuotaGap} from './quota-gap.mjs';

/** A missing or stale required metric is not spare capacity. All quantities use
 * the same unit as their configured limit, and are scoped to one quota pool. */
export function quotaStatus(dimensions, measurement, now, {maxAgeMs, reserveWindowMs}) {
  if (!dimensions.length) return {known:true, accepts:true, due:false};
  const {at, used} = measurement ?? {};
  if (!Number.isFinite(at) || at > now || now-at > maxAgeMs || !used || Object.keys(measurement.missing??{}).length)
    return {known:false, accepts:false, due:false};
  let due = false, accepts = true;
  for (const {key, limit, threshold = 1, migrateIn, burnPerMs} of dimensions) {
    const value = used[key];
    if (!Number.isFinite(value) || value < 0) return {known:false, accepts:false, due:false};
    const forecast = value + burnPerMs * (now-at+reserveWindowMs);
    // Only observed use can trigger a move. Forecasts still protect the receiver.
    due ||= value >= threshold * limit;
    accepts &&= value < threshold * limit && forecast+migrateIn < limit;
  }
  return {known:true, accepts, due, pool:measurement.pool};
}
// A round shares normal samples per pool. Only a threshold hit on the active
// node requests a second, independent measurement. Never cache that request.
export function createQuotaReader({measure,now,quotaVerdict,quotaWindow,maxAgeMs=60000,reserveWindowMs=300000},measurements){
  const cache=new Map();
  const failed=error=>error?.partialMeasurement??{failure:quoteFailure(error).reason};
  function assess(node,result){
    const at=now(),window=node.billingWindow?.(at)??null;
    if(!node.dimensions.length)return {at,window,known:true,due:false,accepts:true,reason:'unmetered'};
    const sample=result?.pool===node.pool?result:null;
    const invalid=!result?'measurement_unavailable':result.failure??(!sample?'wrong_pool':
      !Number.isFinite(sample.at)||sample.at>at||at-sample.at>maxAgeMs?'stale_usage':
      node.billingWindow&&node.billingWindow(sample.at)!==window?'window_closed':null);
    const missing={};
    for(const {key} of node.dimensions){
      const value=sample?.used?.[key];
      if(invalid||sample?.missing?.[key]||!Number.isFinite(value)||value<0)
        missing[key]=invalid??sample?.missing?.[key]??'invalid_usage';
    }
    const s=quotaStatus(node.dimensions,sample,at,{maxAgeMs,reserveWindowMs});
    const sameWindow=s.known&&(!node.billingWindow||node.billingWindow(sample.at)===window);
    const verdict=sameWindow&&(quotaVerdict?quotaVerdict(node,sample,s):s);
    const known=!!verdict&&verdict.known!==false;
    const due=known&&s.due&&verdict.due===true;
    const accepts=known&&verdict.accepts===true;
    const lines=Object.fromEntries(node.dimensions.map(({key,limit,threshold=1})=>[key,limit*threshold]));
    const reached=known?Object.keys(lines).filter(k=>sample.used[k]>=lines[k]):[];
    const reason=!result||result.failure?'measurement_unavailable':!sample?'wrong_pool':!s.known?'stale_or_incomplete':
      !sameWindow?'billing_window_changed':!known?'unconfirmed':due?'threshold_reached':
      s.due?'adapter_declined':'below_threshold';
    return {pool:node.pool,at:sample?.at??null,used:sample?.used?{...sample.used}:null,
      window,lines,reached,known,due,accepts,reason,
      ...(Object.keys(missing).length?{missing}:{}),
      ...(!invalid&&missing[sample.probeOnEmpty]==='empty_usage'?{probeOnEmpty:sample.probeOnEmpty}:{})};
  }
  function valid(node){
    const m=measurements[node.id],at=now();
    if(!m.known||!node.dimensions.length)return m.known;
    if(at-m.at>maxAgeMs||(m.confirmation?.known&&at-m.confirmation.at>maxAgeMs))m.reason='stale_or_incomplete';
    else if(node.billingWindow&&node.billingWindow(at)!==m.window)m.reason='billing_window_changed';
    else return true;
    m.known=m.due=m.accepts=false;
    return false;
  }
  async function read(node){
    if(node.dimensions.length&&!cache.has(node.pool)){
      cache.set(node.pool,Promise.resolve().then(()=>measure(node)).catch(failed));
    }
    const result=await cache.get(node.pool);
    const m=assess(node,result);
    measurements[node.id]=m;
    return m;
  }
  async function confirm(node){
    const m=await read(node);
    if(!m.due)return m;
    const first=await cache.get(node.pool);
    const remaining=maxAgeMs-(now()-m.at);
    let timer,result,timedOut=false;
    try{
      result=await Promise.race([
        measure(node,{confirmAt:m.at}),
        new Promise(resolve=>{timer=setTimeout(()=>{timedOut=true;resolve(null);},Math.max(0,remaining));})
      ]);
    }catch(error){timedOut=error?.name==='TimeoutError';result=failed(error);}
    finally{clearTimeout(timer);}
    if(timedOut)result={failure:'timeout'};
    const confirmation=assess(node,result);
    m.confirmation=confirmation;
    if(timedOut)confirmation.reason='timeout';
    if(result===first){
      confirmation.known=confirmation.due=confirmation.accepts=false;
      confirmation.reason='reused_sample';
    }
    if(!confirmation.known){
      m.reason='confirmation_'+confirmation.reason;
      m.known=m.due=false;
    }else if(confirmation.window!==m.window){
      m.reason='billing_window_changed';
      m.known=m.due=false;
    }else if(valid(node)){
      m.confirmed=confirmation.due?m.reached.filter(key=>confirmation.reached.includes(key)):[];
      m.due=m.confirmed.length>0;
      if(!m.due)m.reason='confirmation_mismatch';
    }
    return m;
  }
  async function source(node,active){
    const m=await confirm(node);
    if(quotaWindow&&m.window!=null)
      await recordQuotaGap({measurement:m,active,node,now,quotaWindow});
    return m;
  }
  return {source,read,valid};
}

export function configNodes(nodes) {
  if (!Array.isArray(nodes) || !nodes.length || new Set(nodes.map(n=>n.id)).size !== nodes.length) throw Error('nodes must be a nonempty ordered list with distinct IDs');
  const pools = new Map();
  for (const n of nodes) {
    if (!/^[a-zA-Z0-9_-]+$/.test(n.id) || !Array.isArray(n.dimensions)) throw Error('invalid node');
    if (n.dimensions.length && !n.pool) throw Error('metered node requires its account quota pool');
    const keys = new Set();
    for (const d of n.dimensions) {
      if (!/^[a-zA-Z0-9_-]+$/.test(d.key) || keys.has(d.key) || ![d.limit,d.migrateOut,d.migrateIn,d.burnPerMs].every(Number.isFinite) ||
          d.limit<=0 || d.migrateOut<0 || d.migrateIn<0 || d.burnPerMs<0 ||
          !(d.threshold===undefined || d.threshold>0 && d.threshold<1)) throw Error('invalid quota dimension');
      keys.add(d.key);
    }
    if(n.pool){
      const plan=JSON.stringify(Object.fromEntries(n.dimensions.map(d=>[d.key,d.limit]).sort(([a],[b])=>a.localeCompare(b))));
      if(pools.has(n.pool)&&pools.get(n.pool)!==plan) throw Error('nodes sharing a quota pool must account for the same limits');
      pools.set(n.pool,plan);
    }
  }
  return nodes;
}

/** writeState is the commit point. prepare verifies a durable snapshot but
 * cannot start traffic or producers. After commit no automatic fall-back to
 * an older copy is permitted, including an ambiguous activation response. */
export class Rotation {
  #work;
  #blocked=false;
  constructor(nodes, state, adapter, options) {
    this.nodes=configNodes(nodes);
    if (!this.nodes.some(n=>n.id===state.id) || !Number.isSafeInteger(state.epoch) || state.epoch<0) throw Error('invalid initial state');
    this.state=state;this.adapter=adapter;this.options=options;this.routable=false;
  }
  tick() {
    return this.#work ??= this.#tick().finally(()=>{this.#work=undefined;});
  }
  async #tick() {
    const a=this.adapter;
    if(this.#blocked)throw Error('activation pointer must be reloaded before serving');
    if(!this.routable){
      await a.activate(this.state);
      this.routable=true;
      return {status:'activated',node:this.state.id};
    }
    const source=this.nodes.find(n=>n.id===this.state.id);
    this.measurements={};
    const quota=createQuotaReader({...this.options,now:()=>a.now(),measure:(node,options)=>a.measure(node,options)},this.measurements);
    const current=await quota.source(source,{id:source.id,generation:this.state.epoch});
    if(!current.known)return {status:'quota_unknown',node:source.id};
    if(!current.due)return {status:'unchanged',node:source.id};
    let target;
    const start=this.nodes.indexOf(source);
    for(let step=1;step<this.nodes.length;step++){
      const n=this.nodes[(start+step)%this.nodes.length];
      if(source.pool && n.pool===source.pool)continue;
      if(!(await quota.read(n)).accepts)continue;
      if(a.canPrepare && !await Promise.resolve().then(()=>a.canPrepare(n)).catch(()=>false))continue;
      if(!quota.valid(source))return {status:'quota_unknown',node:source.id};
      if(!quota.valid(n))continue;
      target=n;break;
    }
    if(!target)return {status:'no_capacity',node:source.id};
    const previous=this.state;
    const epoch=a.reserveEpoch?await a.reserveEpoch(previous):previous.epoch+1;
    if(!Number.isSafeInteger(epoch)||epoch<=previous.epoch)throw Error('epoch exhausted');
    const next={id:target.id,epoch};
    if(a.warm){
      try{await a.warm(previous,next);}catch(e){
        await a.abortPrepare(next);
        return {status:'preparation_failed',node:previous.id,stage:String(e.stage??'warm')};
      }
    }
    if(!quota.valid(source)||!quota.valid(target)){
      if(a.warm)await a.abortPrepare(next);
      return {status:'quota_unknown',node:source.id};
    }
    this.routable=false;
    let prepared;
    try{
      await a.quiesce(previous);
      prepared=await a.prepare(previous,next);
    }catch(e){
      await a.abortPrepare(next);
      await a.activate(previous);
      this.routable=true;
      return {status:'preparation_failed',node:previous.id,stage:String(e.stage??'prepare')};
    }
    // A storage error may mean rename succeeded but fsync failed. Stop
    // serving until the durable pointer is read again on process restart.
    try{await a.writeState(next,prepared);}catch(e){this.#blocked=true;throw e;}
    this.state=next;
    await a.activate(next);
    this.routable=true;
    return {status:'switched',from:source.id,node:target.id,epoch:next.epoch};
  }
}
