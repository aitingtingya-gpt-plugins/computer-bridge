// The detailed API is used by dated replication only. A legacy quote still
// means {scope, budget, cost, request}; null means no reliable measurement.
// A balance is a remaining allowance, not a second usage counter. Its lower
// bound already reflects reservations covered by subsequent measurements.
// Persist a ceiling alongside it so a policy upgrade preserves the debit.
export function remainingBudget({budget,request},previous,basis){
  const policy=request?.quotaBasis;
  return Object.fromEntries(Object.entries(budget).filter(([,n])=>Number.isFinite(n)&&n>=0).map(([key,room])=>{
    if(previous?.[key]===undefined)return [key,room];
    const next=policy?.ceiling[key],old=basis?.[key]??policy?.legacy[key];
    const shift=Number.isFinite(next)&&Number.isFinite(old)?Math.floor(next)-Math.floor(old):0;
    return [key,Math.max(0,Math.min(room,previous[key]+shift))];
  }));
}

export function deniedBudget(request,dimension,available,required){
  return {status:'insufficient',reason:'balance',side:request.transferSide,dimension,available,required,shortfall:required-available};
}

export function quoteFailure(error){
  const status=error?.status;
  const reason=error?.quotaReason??(status===401||status===403?'credentials':
    error?.name==='TimeoutError'?'timeout':'measurement_unavailable');
  const retry=error?.retryAfterMs;
  return {status:['configuration','credentials'].includes(reason)?'error':
    reason==='window_closed'?'window_closed':'unknown',reason,
    ...(error?.dimension?{dimension:error.dimension}:{}),
    ...(Number.isFinite(retry)&&retry>0?{retryAfterMs:retry}:{})};
}

// Quotes never debit the ledger. An idle target can be rechecked while
// another transfer owns the donor. Its real reservation always requotes.
export async function transferBudget(request,{quote,commit,preview,open,checkOnly=false}){
  const sides=['source','target'];
  const quotes=await Promise.all(sides.map(async side=>{
    const id=side==='target'&&request.targetReservationId||request.reservationId;
    const ask={...request,pool:request[side+'Pool'],operation:'transfer',transferSide:side,
      reservationId:id&&id+':'+side};
    try{
      const q=await quote(ask);
      if(!q)return quoteFailure();
      let result=q.status?q:{status:'quoted',entry:q};
      if(result.status!=='quoted')return result;
      if(checkOnly&&side==='target'&&request.work?.cleanupUnits){
        // A sweep runs online before the transfer grant. Its next transaction
        // must fit in addition to the entire transfer, in the same pool.
        const extra=await quote({pool:ask.pool,nodeId:request.to,operation:'write_snapshot_page',
          purpose:'reclaim_replica',units:request.work.cleanupUnits,windowKey:'reclamation'});
        if(!extra)return quoteFailure();
        if(extra.status&&extra.status!=='quoted')return extra;
        const page=extra.entry??extra,entry=result.entry;
        if(entry.scope!==page.scope)return {status:'window_closed',reason:'window_closed'};
        const cost={...entry.cost},budget={...entry.budget};
        for(const [k,v] of Object.entries(page.cost)){
          cost[k]=(cost[k]??0)+v;
          budget[k]=Math.min(budget[k],page.budget[k]);
        }
        result={...result,entry:{...entry,cost,budget},details:{...result.details,cleanup:page.cost}};
      }
      const {budget,cost}=result.entry;
      for(const [dimension,value] of Object.entries(cost)){
        if(!Number.isFinite(value)||value<0)return {status:'error',reason:'configuration',dimension};
        if(!Number.isFinite(budget[dimension])||budget[dimension]<0)
          return {status:'unknown',reason:'invalid_usage',dimension};
      }
      // Only a sealed plan may top up a reservation. The previous prices
      // are from this batch's durable grant against the same billing scopes.
      const paid=request.paid?.[side];
      if(paid){
        if(paid.scope!==result.entry.scope)return {status:'window_closed',reason:'window_closed'};
        const extra=Object.fromEntries(Object.entries(cost).map(([k,v])=>[k,Math.max(0,v-(paid.cost[k]??0))]));
        return {...result,entry:{...result.entry,cost:extra},details:{...result.details,total:cost,alreadyReserved:paid.cost}};
      }
      return result;
    }catch(error){return quoteFailure(error);}
  }));
  const evidence={};
  for(const [i,result] of quotes.entries()){
    const {entry,details,status,reason,dimension}=result;
    evidence[sides[i]]={status,reason,dimension,...details,
      ...(entry?{available:entry.budget,required:entry.cost}:{})};
  }
  if(!open()||quotes.some(q=>q.status==='window_closed'))
    return {status:'window_closed',reason:'window_closed',evidence};
  for(const status of ['error','insufficient','unknown']){
    const i=quotes.findIndex(q=>q.status===status);
    if(i<0)continue;
    const {reason,dimension}=quotes[i];
    const retryAfterMs=Math.max(...quotes.map(q=>q.retryAfterMs??0));
    return {status,reason,dimension,side:sides[i],evidence,...(retryAfterMs?{retryAfterMs}:{})};
  }
  const entries=quotes.map(q=>q.entry);
  const prices=Object.fromEntries(sides.map((side,i)=>{
    const entry=entries[i],prior=request.paid?.[side]?.cost??{};
    const cost={...prior};
    for(const [k,v] of Object.entries(entry.cost))cost[k]=(cost[k]??0)+v;
    return [side,{scope:entry.scope,cost}];
  }));
  if(checkOnly){
    if(preview)return {...await preview(entries),evidence};
    // Older ledgers don't expose read-only quotes. Check both prices
    // together, including when both sides draw from the same pool.
    const totals=new Map();
    for(const {scope,budget,cost,request:ask} of entries){
      const left=totals.get(scope)??{};
      for(const [key,v] of Object.entries(cost)){
        left[key]=Math.min(left[key]??Infinity,budget[key]);
        if(left[key]<v)return {...deniedBudget(ask,key,left[key],v),evidence};
        left[key]-=v;
      }
      totals.set(scope,left);
    }
    return {status:'available',evidence};
  }
  const result=await commit(entries);
  if(typeof result==='boolean')return {status:result?'granted':'insufficient',evidence,...(result?{prices}:{})};
  return {...result,evidence,...(result.status==='granted'?{prices}:{})};
}
