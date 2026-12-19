// Only the active writer passes through this observer. The adapter chooses
// the billing window and which empty metric a real ingress read can populate.
// update() serializes a single record per billing window. Never issue HTTP in
// the transaction: an interrupted attempt consumes the slot across restarts.
export async function recordQuotaGap({measurement:m,active,node,now,quotaWindow}){
  const sample=m.confirmation&&!m.confirmation.known?m.confirmation:m;
  const at=now(),window=m.window;
  if(node.billingWindow(at)!==window)return;
  const missing=sample.missing;
  const key='quota-window:'+window;
  const {gap,claimed}=await quotaWindow.update(key,previous=>{
    const prior=previous??{};
    const same=prior.gap?.node===active.id&&prior.gap.generation===active.generation;
    const open=same&&!prior.gap.recoveredAt?prior.gap:null;
    if(!missing){
      if(!m.known||!open)return {};
      const gap={...open,recoveredAt:at,durationMs:at-open.startedAt};
      return {gap,save:{...prior,gap}};
    }
    let gap=open??{node:active.id,generation:active.generation,startedAt:at,firstMissing:missing};
    const claimed=!!sample.probeOnEmpty&&!prior.probed&&sample.window===window;
    if(claimed)gap={...gap,probe:{at,dimension:sample.probeOnEmpty,status:'reserved'}};
    return {gap,claimed,...(!open||claimed?{save:{gap,probed:claimed||!!prior.probed}}:{})};
  });
  if(!gap)return;
  if(!claimed){
    m.gap={...gap,durationMs:at-gap.startedAt};
    return;
  }
  let status;
  try{
    const route=await quotaWindow.publicIdentity();
    status=route.targetId===active.id&&route.generation===active.generation&&route.phase==='active'&&
      !route.batchId&&(active.migrationId===undefined||route.migrationId===active.migrationId)
      ?'verified':'identity_mismatch';
  }catch(error){
    status=error?.name==='TimeoutError'?'timeout':'request_failed';
  }
  const probe={...gap.probe,status,finishedAt:now()};
  await quotaWindow.update(key,prior=>prior?.gap?.probe?.at===at
    ?{save:{...prior,gap:{...prior.gap,probe}}}:{});
  m.gap={...gap,probe,durationMs:probe.finishedAt-gap.startedAt};
}
