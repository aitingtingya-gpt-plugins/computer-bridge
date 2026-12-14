// Reconcile only the variable part of acknowledged, single-block SQLite KV
// appends. The configured per-request allowance, other dimensions, unknown
// outcomes, failed attempts and other accounts are never refunded.
const day=at=>new Date(at).toISOString().slice(0,10);
const active=j=>j&&['syncing','queued','retrying'].includes(j.status);
const fail=reason=>{throw Error(reason);};
export async function settlePackedPrefix(s,d,{batchId,apply=false},now=Date.now){
  if(!/^prewarm:[A-Za-z0-9_-]{1,96}$/.test(batchId)||typeof apply!=='boolean')fail('invalid_settlement');
  const date=day(now()),key='packed-settlement:'+batchId,prefix='io:'+batchId+':';
  const old=await s.get(key);if(old?.state==='settled')return old;
  const job=await s.get('history:'+batchId);
  if(job?.id!==batchId||job.kind!=='prewarm'||job.status!=='partial'||job.billingDay!==date||active(await s.get('job')))fail('inactive_same_day_partial_required');
  const peers=await d.peers({id:job.source,generation:job.generation});
  async function evidence(){
    const proof={};
    for(const p of peers.replicas){
      const t=job.targets.find(t=>t.id===p.id),r=job.result?.targets?.find(t=>t.id===p.id);
      if(!t?.packed||t.status!=='quota'||r?.retainedUpload?.id!==t.image||r.retainedUpload.through!==job.head||!/^pk1\.[a-f0-9]{64}$/.test(t.image))continue;
      const observed=job.result.preflight?.roles?.find(x=>x.id===p.id);
      if(!observed?.packed||observed.grouped||observed.role!=='standby'||observed.addressEpoch!==job.generation+1)fail('single_block_receiver_not_confirmed');
      const role=await p.syncStatus(),desc=await p.pagedSnapshot.status(),cursor=await p.getCursor();
      if(role.phase!=='standby'||role.freezeRequested||role.syncPaused||role.migrationId||role.targetId||![-1,job.generation+1].includes(role.epoch)||desc?.id!==t.image||
        desc.through!==job.head||desc.after!==cursor||r.cursor!==cursor||!Number.isSafeInteger(desc.next)||desc.next<1||
        !Number.isSafeInteger(desc.rows)||desc.rows<desc.next||desc.rows>32*desc.next||!/^[a-f0-9]{64}$/.test(desc.digest))fail('standby_prefix_changed');
      proof[p.id]={id:t.image,pages:desc.next,rows:desc.rows,digest:desc.digest,pool:p.pool};
    }
    if(!Object.keys(proof).length)fail('no_single_block_receivers');
    if(new Set(Object.values(proof).map(t=>t.pool)).size!==Object.keys(proof).length)fail('shared_account_requires_pooled_settlement');
    return proof;
  }
  const initial=old??{state:'scanning',batchId,date,through:job.head,proof:await evidence(),after:null,counts:{},credit:{}};
  if(initial.date!==date||initial.through!==job.head)fail('settlement_window_changed');
  if(initial.state==='ready'){
    if(!apply)return initial;
    if(JSON.stringify(await evidence())!==JSON.stringify(initial.proof))fail('descriptor_changed');
    const ceilings={};
    for(const [node,p] of Object.entries(initial.proof)){
      const quote=await d.policy.quote({pool:p.pool,nodeId:node,operation:'write_snapshot_page',units:3});
      if(!quote||quote.scope!==JSON.stringify(['cloudflare:'+date,p.pool]))fail('provider_quota_unavailable');
      ceilings[node]=quote.budget.do_writes;
    }
    return s.transaction(async tx=>{
      const snap=await tx.get(key);if(snap?.state==='settled')return snap;
      if(snap?.state!=='ready'||day(now())!==date||active(await tx.get('job')))fail('settlement_state_changed');
      const balances={};
      for(const [node,p] of Object.entries(snap.proof)){
        const account='quota:'+JSON.stringify(['cloudflare:'+date,p.pool]),balance=await tx.get(account);
        if(!Number.isSafeInteger(balance?.do_writes)||!Number.isSafeInteger(ceilings[node]))fail('missing_account_balance');
        const before=balance.do_writes,refunded=Math.max(0,Math.min(snap.credit[node],ceilings[node]-before));
        await tx.put(account,{...balance,do_writes:before+refunded});balances[node]={before,refunded,after:before+refunded,providerCeiling:ceilings[node]};
      }
      const out={...snap,state:'settled',at:now(),balances};await tx.put(key,out);return out;
    });
  }
  return s.transaction(async tx=>{
    const v=await tx.get(key)??initial;if(v.state!=='scanning')return v;
    if(day(now())!==date||active(await tx.get('job')))fail('settlement_state_changed');
    const entries=await tx.list({prefix,...(v.after?{startAfter:v.after}:{}),limit:96});
    const eligible=[];
    for(const [row,r] of entries){
      const p=v.proof[r.nodeId];
      if(!p||r.operation!=='write_snapshot_page'||r.units!==3||r.state!=='acknowledged')continue;
      if(r.pool!==p.pool||r.batchId!==batchId||r.billingDay!==date||day(r.at)!==date||row!==prefix+r.at+':'+r.id)fail('unmatched_io_receipt');
      eligible.push([r,'quota:'+JSON.stringify(['cloudflare:'+date,p.pool])+':'+r.id]);
    }
    const booked=eligible.length?await tx.get(eligible.map(([,k])=>k)):new Map();
    for(const [r,k] of eligible){
      const sig=JSON.parse(booked.get(k)??'null'),n=d.nodes.find(n=>n.id===r.nodeId);
      const model=n.quota?.operationCosts?.write_snapshot_page,base=model?.base?.do_writes??0,rate=model?.perUnit?.do_writes;
      if(!sig||sig[1]!==r.operation||sig[2]!==3||sig[3]!==r.nodeId||sig[4]!==null||
        !Number.isSafeInteger(rate)||rate<1||sig[0]?.do_writes!==base+3*rate)fail('booked_cost_differs');
      v.counts[r.nodeId]=(v.counts[r.nodeId]??0)+1;
      // A single confirmed pk1 page writes one data block, one descriptor and one ack.
      v.credit[r.nodeId]=(v.credit[r.nodeId]??0)+3*(rate-1);
    }
    v.after=[...entries.keys()].at(-1)??v.after;
    if(entries.size<96){
      if(Object.entries(v.proof).some(([id,p])=>v.counts[id]!==p.pages))fail('acknowledgements_do_not_cover_retained_pages');
      v.state='ready';
    }
    await tx.put(key,v);return v;
  });
}
