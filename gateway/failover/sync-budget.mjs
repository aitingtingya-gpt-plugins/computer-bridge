/**
 * Plan delivery of one immutable portable snapshot. This never mutates the
 * input ledgers, performs I/O, or grants authority to serve.
 *
 * Nodes: {id, pool, snapshot, actor}; snapshot is the last durably verified
 * portable snapshot token (not a timestamp or "attempted" marker).
 * Budgets map dimensions to remaining integers, 'unlimited', or 'unknown'.
 * Costs (by target, or a function ({from,to,snapshot}) => cost) are:
 *   {send:{actor:{...},pool:{...}}, receive:{actor:{...},pool:{...}}}.
 * Empty cost buckets deliberately use no dimensions; missing capacity for a
 * positive cost is unknown. Caller estimates provider-specific operations and
 * serializes reservations/execution against its measured quota window.
 */
const own=(obj,key)=>Object.hasOwn(obj,key);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const validId=id=>typeof id==='string'&&id.length>0;
const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const pairs=(value,msg)=>{
  if(!record(value))throw new TypeError(msg);
  return Object.entries(value);
};
const budget=value=>new Map(pairs(value??{},'invalid budget').map(([key,n])=>{
  if(!integer(n)&&n!=='unlimited'&&n!=='unknown')throw new TypeError('invalid capacity');
  return [key,n];
}));

export function planSyncBudget({source,snapshot,nodes,pools,targets,costs}){
  if(!validId(source)||!validId(snapshot)||!Array.isArray(nodes)||!record(pools)||
      !(typeof costs==='function'||record(costs)))throw new TypeError('invalid sync plan');
  const byId=new Map(), actors=new Map(), balances=new Map();
  for(const [id,b] of Object.entries(pools))balances.set(id,budget(b));
  for(const node of nodes){
    if(!record(node)||!validId(node.id)||!validId(node.pool)||byId.has(node.id))
      throw new TypeError('invalid sync node');
    byId.set(node.id,node);
    actors.set(node.id,budget(node.actor));
    if(!balances.has(node.pool))balances.set(node.pool,new Map());
  }
  if(!byId.has(source))throw new TypeError('unknown sync source');
  targets??=[...byId.keys()].filter(id=>id!==source);
  if(!Array.isArray(targets)||new Set(targets).size!==targets.length||
      targets.some(id=>id===source||!byId.has(id)))throw new TypeError('invalid sync targets');
  const relays=[...byId.values()].filter(n=>n.id!==source&&n.snapshot===snapshot).map(n=>n.id);
  const transfers=[], deferred=[];
  function check(from,to){
    const cost=typeof costs==='function'?costs({from,to,snapshot}):own(costs,to)?costs[to]:undefined;
    if(cost==null)return {reason:'unknown_cost',issues:[]};
    const charges=new Map();
    function charge(scope,id,dimensions){
      const ledger=(scope==='actor'?actors:balances).get(id);
      for(const [dimension,required] of pairs(dimensions,'invalid transfer cost')){
        if(!integer(required))throw new TypeError('invalid transfer units');
        if(required===0)continue;
        if(!charges.has(ledger))charges.set(ledger,new Map());
        const rows=charges.get(ledger);
        const total=(rows.get(dimension)?.required??0)+required;
        if(!integer(total))throw new TypeError('transfer units exceed safe integer');
        rows.set(dimension,{scope,id,dimension,required:total});
      }
    }
    charge('actor',from,cost.send?.actor);
    charge('pool',byId.get(from).pool,cost.send?.pool);
    charge('actor',to,cost.receive?.actor);
    charge('pool',byId.get(to).pool,cost.receive?.pool);
    const issues=[];
    for(const [ledger,rows] of charges){
      for(const row of rows.values()){
        const remaining=ledger.get(row.dimension)??'unknown';
        if(remaining==='unknown'||(remaining!=='unlimited'&&remaining<row.required))
          issues.push({...row,remaining});
      }
    }
    if(issues.length)return {reason:'insufficient_budget',issues};
    return {reserve(){
      for(const [ledger,rows] of charges){
        for(const {dimension,required} of rows.values()){
          const remaining=ledger.get(dimension);
          if(remaining!=='unlimited')ledger.set(dimension,remaining-required);
        }
      }
    }};
  }
  for(const target of targets){
    if(byId.get(target).snapshot===snapshot)continue;
    const attempts=[];
    for(const from of [source,...relays]){
      const result=check(from,target);
      if(!result.reserve){
        attempts.push({from,reason:result.reason,issues:result.issues});
        continue;
      }
      result.reserve();
      transfers.push({from,to:target,snapshot});
      break;
    }
    if(attempts.length===relays.length+1)
      deferred.push({target,reason:'no_feasible_transfer',attempts});
  }
  return {transfers,deferred,remaining:{
    actors:Object.fromEntries([...actors].map(([id,b])=>[id,Object.fromEntries(b)])),
    pools:Object.fromEntries([...balances].map(([id,b])=>[id,Object.fromEntries(b)]))
  }};
}
