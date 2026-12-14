/** A missing or stale required metric is not spare capacity. All quantities use
 * the same unit as their configured limit, and are scoped to one quota pool. */
export function quotaStatus(dimensions, measurement, now, {maxAgeMs, reserveWindowMs}) {
  if (!dimensions.length) return {known:true, accepts:true, due:false};
  const {at, used} = measurement ?? {};
  if (!Number.isFinite(at) || at > now || now-at > maxAgeMs || !used) return {known:false, accepts:false, due:false};
  let due = false, accepts = true;
  for (const {key, limit, threshold = 1, migrateOut, migrateIn, burnPerMs} of dimensions) {
    const value = used[key];
    if (!Number.isFinite(value) || value < 0) return {known:false, accepts:false, due:false};
    const forecast = value + burnPerMs * (now-at+reserveWindowMs);
    due ||= value >= threshold * limit || forecast+migrateOut >= limit;
    accepts &&= value < threshold * limit && forecast+migrateIn < limit;
  }
  return {known:true, accepts, due, pool:measurement.pool};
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
    const cache=new Map();
    const read=async n=>{
      if(!n.dimensions.length)return quotaStatus([],undefined,a.now(),this.options);
      if(!cache.has(n.pool))cache.set(n.pool,Promise.resolve().then(()=>a.measure(n)).catch(()=>undefined));
      const m=await cache.get(n.pool);
      return quotaStatus(n.dimensions,m?.pool===n.pool?m:undefined,a.now(),this.options);
    };
    const current=await read(source);
    if(!current.known)return {status:'quota_unknown',node:source.id};
    if(!current.due)return {status:'unchanged',node:source.id};
    let target;
    const start=this.nodes.indexOf(source);
    for(let step=1;step<this.nodes.length;step++){
      const n=this.nodes[(start+step)%this.nodes.length];
      if(source.pool && n.pool===source.pool)continue;
      if(!(await read(n)).accepts)continue;
      if(a.canPrepare && !await Promise.resolve().then(()=>a.canPrepare(n)).catch(()=>false))continue;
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
