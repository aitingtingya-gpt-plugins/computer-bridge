// Per-recipient state lives in the dated batch, including the reservation id
// and wake time. A quote is distinct from an atomic debit of BOTH pools.
const backoff=[30000,60000,120000,300000];
export const waiting=t=>['waiting_quota','waiting_source','waiting_retry'].includes(t.status);
export const preparing=j=>j?.kind==='daily'&&j.stage==='preflight'&&!j.paused&&!j.writer;
export const retryDelay=(attempt,minimum=0)=>Math.max(minimum,backoff[Math.min(attempt-1,backoff.length-1)]);
export function deferRecipient(t,now,error,resume='pending'){
  const attempt=(t.interrupted?.attempts??0)+1;
  t.interrupted={attempts:attempt,at:now,operation:resume,cursor:t.cursor,pages:t.pages??0,
    reason:String(error.code??error.message).slice(0,120)};
  t.nextRetryAt=now+retryDelay(attempt,error.retryAfterMs);
  t.status='waiting_retry';
}
export const transferKind=(head,retained,cursor)=>cursor===head?'verify':cursor!==null&&cursor>=retained?'delta':'full';
export const readyForRetry=(t,now)=>waiting(t)&&t.nextRetryAt<=now;
export const served=(j,id)=>id===j.writer?.id||!!j.previousWriters?.some(w=>w.id===id);
export const temporarilyUnavailable=e=>e instanceof TypeError||e.name==='TimeoutError'||e.name==='AbortError'||e.retryable||e.status===408||e.status===429||e.status>=500;

export async function fundTransfer(j,d,t,donor,target,{checkOnly=false,plan,topUp=false}={}){
  const id=j.id+(plan?':g'+j.generation:'')+':transfer:'+donor.id+':'+target.id+(topUp?':sealed':'');
  const request={windowKey:j.windowKey,billingDay:j.billingDay,head:plan?.head??j.head,from:donor.id,to:target.id,
    sourcePool:donor.pool,targetPool:target.pool,cursor:t.cursor,reservationId:id,
    transferKind:plan?.kind,work:plan,paid:topUp?t.grant?.prices:undefined,
    targetReservationId:topUp?undefined:t.budget?.targetReservationId};
  const result=d.reserveTransferResult?await d.reserveTransferResult(request,{checkOnly}):
    {status:await d.reserveTransfer(request)===true?'granted':'insufficient'};
  const at=(d.clock??Date.now)();
  const {status,reason,side,dimension}=result;
  const {prices,...decision}=result;
  const report={at,from:donor.id,to:t.id,...decision,...(plan?{plan}:{})};
  const b=t.budget??={first:report,retries:[],retryCount:0};
  if(b.last?.status==='unknown'){
    b.retries.push({at,from:donor.id,status,reason,side,dimension});
    b.retryCount=b.retries.length;
  }
  b.last=report;
  delete t.nextRetryAt;
  if(status==='window_closed')throw Object.assign(Error('window_closed'),{code:'window_closed'});
  if(status==='unknown'){
    t.nextRetryAt=at+retryDelay(b.retries.length+1,result.retryAfterMs);
    t.status='waiting_quota';
    return false;
  }
  if(status==='insufficient'||status==='error'){
    t.status=status==='insufficient'?'quota':'failed';
    t.error=reason??status;
    return false;
  }
  if(status!=='granted'&&!(checkOnly&&status==='available'))throw Error('invalid transfer budget decision');
  if(b.retries.length)b.recoveredAt??=at;
  t.status='transfer';
  if(status==='granted'){
    t.reserved=true;t.from=donor.id;
    delete t.error;
    if(plan)t.grant={plan,prices};
    if(topUp)b.supplementId=request.reservationId;
    else b.reservationId=request.reservationId;
    // Retain the receiver's original debit even when the donor changes.
    b.targetReservationId??=request.reservationId;
  }
  return status==='granted';
}

// Quota cutover and replication share one controller. Never read from a
// resumed writer, even if a subsequent cutover has already retired it.
export function followWriter(j,active,at){
  if(active.id===j.writer.id&&active.generation===j.writer.generation)return;
  if(active.generation<=j.writer.generation)throw Error('writer generation did not advance');
  (j.previousWriters??=[]).push(j.writer);
  j.writer={id:active.id,generation:active.generation,at,migrationId:active.migrationId};
  delete j.donor;
  delete j.wakeAt;
  j.stage='copy';
  for(const t of j.targets){
    if(t.id===active.id&&t.status!=='verified'){
      // The ordinary migration proved its own newer seal, not this batch's
      // exact image. Do not advertise the writer as a verified relay.
      t.promotion={at,generation:active.generation,previousStatus:t.status};
      t.status='promoted';delete t.nextRetryAt;delete t.reserved;
    }
    if(t.status==='transfer'&&t.reserved&&served(j,t.from))delete t.reserved;
    if(t.status==='waiting_source')t.nextRetryAt=at;
  }
}

// Only take a donor whose published image is still the fixed head. Bounds
// decide whether to read the retained journal or the published snapshot.
export async function selectDonor(j,candidates,peerOf){
  for(const id of candidates){
    if(served(j,id))continue;
    const peer=peerOf(id);
    try{
      const bounds=await peer.getBounds();
      if(bounds.head!==j.head)continue;
      const version=await peer.getVersion();
      if(version.cursor!==j.head||version.alarm!==j.manifest.alarm)continue;
      j.donor={id,retainedAfter:bounds.retainedAfter};
      return peer;
    }catch(error){if(!temporarilyUnavailable(error))throw error;}
  }
}

export function waitForSource(j,t,now){
  delete j.donor;
  t.status='waiting_source';t.nextRetryAt=now+60000;
}

export function waitForBudget(j,d,targets){
  const now=(d.clock??Date.now)();
  const cutoff=d.calendar.windowEnd?.(now)??Infinity;
  j.stage=targets.some(t=>t.status==='waiting_quota')?'waiting_quota':'waiting_source';
  j.wakeAt=Math.min(cutoff,...targets.map(t=>t.nextRetryAt));
}
