import {applyVersionSlice,stageVersionSlice} from './version-delta.mjs';
import {fundSealed,initializeBatch,preflight} from './daily-preflight.mjs';
import {deferRecipient,preparing,retryDelay,fundTransfer,followWriter,readyForRetry,selectDonor,served,temporarilyUnavailable,waitForBudget,waitForSource,waiting} from './daily-transfer.mjs';
import {createHash} from 'node:crypto';
import {transferPagedSnapshot,pinnedSnapshotReadUnits} from './transfer-paged-snapshot.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const byVersion=j=>j.copyProtocol==='version-1';
const validCursor=x=>Number.isSafeInteger(x)&&x>=0;
const terminal=t=>['not_selected','verified','quota','failed','needs_supplement','promoted'].includes(t.status);
const initial=()=>({after:null,digest:'0'.repeat(64),rows:0,modules:{}});
const candidateOffer=(j,t)=>({batchId:j.id,migrationId:'batch-'+hash(JSON.stringify([j.id,j.generation,t.id])).slice(0,32),sourceId:j.source,
  expectedGeneration:j.generation,targetId:t.id,generation:j.generation+1,through:j.head,
  ...(byVersion(j)?{protocol:'version-1'}:{rows:j.manifest.rows,digest:j.manifest.digest}),alarm:j.manifest.alarm});
// The caller owns the writer lease and has established that there is no
// recorded cutover. Only eligibility expires, never the sealed copy or its head.
export function declineDailyOffer(job,offer,at){
  if(job?.id!==offer.batchId||job.writer||job.offer?.migrationId!==offer.migrationId||
     job.source!==offer.sourceId||job.generation!==offer.expectedGeneration||job.head!==offer.through)
    throw Error('daily offer changed before withdrawal');
  job.lastDeclinedOffer={...job.offer,at,reason:'capacity_lost_before_intent'};
  delete job.offer;
  delete job.candidates;
  delete job.capacityAt;
}
const fault=(code)=>Object.assign(Error(code),{code});
const rejectQuota=()=>{throw fault('quota');};
const checkPaused=(ack,id,paused)=>{
  if(ack?.paused!==paused||ack.batchId!==id||ack.drained!==true)throw Error('source pause receipt differs');
};
function budgetedReadWrite(j,d,windowKey,billingDay,open,purpose){
  const clock=d.clock??Date.now;
  return async(p,operation,units,fn)=>{
    if(!open())throw fault('window_closed');
    if(served(j,p.id))throw Error('serving node cannot transfer');
    if(byVersion(j))return fn();
    const at=clock(), receipt={id:crypto.randomUUID(),batchId:j.id,pool:p.pool,nodeId:p.id,operation,units,
      billingDay,...(purpose?{purpose}:{}),at,state:'outcome_unknown'};
    const granted=await d.quota.reserve({windowKey,nodeId:p.id,pool:p.pool,operation,units,reservationId:receipt.id});
    if(!granted){await d.recordIo({...receipt,state:'quota_denied'});rejectQuota();}
    await d.recordIo(receipt);
    if(!open()){await d.recordIo({...receipt,state:'reserved_not_sent'});throw fault('window_closed');}
    try{
      const value=await fn();
      await d.recordIo({...receipt,state:'acknowledged',finishedAt:clock()});return value;
    }catch(e){
      // An HTTP rejection is a completed, billed attempt, not a successful apply.
      if(Number.isInteger(e.status))await d.recordIo({...receipt,state:'rejected',httpStatus:e.status,finishedAt:clock()});
      throw e;
    }
  };
}

async function verifySlice(io,p,j,state){
  const next=await io(p,'read_snapshot_page',pinnedSnapshotReadUnits,()=>p.readManifestSlice({through:j.head,state}));
  if(next.through!==j.head||!validCursor(next.rows)||next.rows<state.rows||
    !/^[a-f0-9]{64}$/.test(next.digest)||!next.modules||
    next.after!==null&&(typeof next.after!=='string'||!next.after||next.after===state.after)||
    Object.hasOwn(state,'alarm')&&state.alarm!==next.alarm)throw Error('sealed manifest receipt differs');
  Object.assign(state,next);return next.after===null;
}
const completeManifest=j=>validCursor(j.head)&&j.manifest?.through===j.head&&j.manifest.after===null&&validCursor(j.manifest.verifiedAt);
const checkedTarget=(j,t)=>t.status==='verified'&&t.cursor===j.head&&(byVersion(j)?t.version?.cursor===j.head&&t.version.alarm===j.manifest.alarm:t.manifest?.through===j.head&&t.manifest.after===null&&
  t.manifest.rows===j.manifest.rows&&t.manifest.digest===j.manifest.digest&&t.manifest.alarm===j.manifest.alarm);
async function fixedVersion(j,source,at){
  const v=await source.getVersion();
  if(!validCursor(j.head)||v.cursor!==j.head||v.alarm!==null&&!validCursor(v.alarm))throw Error('source version changed');
  j.manifest={through:j.head,after:null,alarm:v.alarm,verifiedAt:at};
}
async function publishedVersion(j,t,p,at){
  const v=await p.sealAlarm({through:j.head,alarm:j.manifest.alarm});
  if(v.cursor!==j.head||v.alarm!==j.manifest.alarm)throw Error('standby version changed');
  t.version=v;t.cursor=v.cursor;t.status='verified';t.verifiedAt=at;
}
async function confirmCopy(j,d,t,peer){
  if(!d.backups||j.backupRevision===undefined)return;
  await d.backups.publish(j,peer);
  for(const other of j.targets)if(other!==t&&!terminal(other)){
    if(other.nextRetryAt)other.deferredUntil=other.nextRetryAt;
    delete other.nextRetryAt;
    other.status='not_selected';
  }
}
async function completed(j,d){
  if(j.backupUnavailable||!j.writer)return false;
  if(d.backups&&j.backupRevision!==undefined){
    if(!j.backup||j.backup.batchId!==j.id||j.backup.cursor!==j.head||j.backup.alarm!==j.manifest.alarm)return false;
    const a=await d.authority.read();
    if(a.id!==j.writer.id||a.generation!==j.writer.generation||a.migrating)return false;
    await d.backups.confirm(j.backup,a);
    if(d.publicIdentity){
      const r=await d.publicIdentity();
      if(r.targetId!==a.id||r.generation!==a.generation||r.phase!=='active'||r.batchId||
         (a.migrationId??null)!==(r.migrationId??null))throw Object.assign(Error('service route not confirmed'),{retryable:true});
    }
    j.confirmedAt=(d.clock??Date.now)();
  }
  return completeBatch(j);
}
const completeBatch=j=>j.backup?j.backup.cursor===j.head&&j.targets.some(t=>t.status==='verified'&&
    (t.id===j.backup.node||j.backup.role==='frozen'&&t.id===j.writer?.id)&&t.cursor===j.head)
    :j.targets.every(t=>t.status==='verified');
function acceptHandoff(j,active,at){
  // The original epoch stays frozen as the independent backup. The public
  // service pause, however, ends when this offer's writer is confirmed.
  j.writer={id:active.id,generation:active.generation,migrationId:active.migrationId,at};
  j.paused=false;
  delete j.offer;
}
async function resumeSource(j,d,source){
  if(!completeManifest(j))throw Error('original source manifest is incomplete');
  const a=await d.authority.read();
  if(a.id!==j.source||a.generation!==j.generation||a.migrating)throw Error('original authority changed before resume');
  const state=await source.syncStatus();
  if(state.syncPaused){
    if(state.batchId!==j.id)throw Error('source paused for a different batch');
    if(!await d.serviceCapacity(j.source)){delete j.resumeIntent;j.handoffSource=false;return;}
  }else if(!j.resumeIntent)throw Error('source pause not confirmed before resume');
  if(!j.resumeIntent){j.resumeIntent=true;return;} // persist before opening admission
  checkPaused(await source.syncResume(j.id),j.id,false); // exact batch replay on lost reply
  j.paused=false;j.writer={id:j.source,generation:j.generation,at:(d.clock??Date.now)()};delete j.resumeIntent;
}
// Durable slices. The source and recipients are bound to the original epoch even
// after cutover. The selected writer is excluded from all later replica I/O.
export async function advanceDaily(j,d){
  const now=d.clock??Date.now;
  try{
    await advance(j,d);
    if(!j.wakeAt)delete j.retry;
  }catch(e){
    if(!byVersion(j)||!d.backups||!temporarilyUnavailable(e))throw e;
    const attempt=(j.retry?.attempt??0)+1;
    const at=now();
    j.retry={attempt,at,stage:j.stage,reason:String(e.code??e.message).slice(0,140)};
    j.wakeAt=Math.min(d.calendar.windowEnd?.(at)??Infinity,at+retryDelay(attempt,e.retryAfterMs));
    j.status='retrying';
  }
}
async function advance(j,d){
  const clock=d.clock??Date.now;
  const open=()=>d.calendar.windowKey(clock())===j.windowKey&&(d.calendar.billingWindow?.(clock())??d.calendar.windowKey(clock()))===j.billingDay;
  const check=()=>{if(!open())throw fault('window_closed');};
  if(j.writer&&d.currentWriter){
    const active=await d.currentWriter();
    if(!active?.id||active.migrating)return;
    followWriter(j,active,clock());
  }
  check();
  if(j.wakeAt>clock())return;
  if(j.wakeAt!==undefined){
    delete j.wakeAt;
    if(['waiting_source','waiting_quota','waiting_retry'].includes(j.stage))j.stage='copy';
  }
  if(!j.source)return initializeBatch(j,d,await d.authority.read());
  if(preparing(j)){
    const a=await (d.currentWriter??d.authority.read)();
    if(a?.id!==j.source||a?.generation!==j.generation||a.migrating)return initializeBatch(j,d,a);
  }
  const {source,replicas}=await d.peers({id:j.source,generation:j.generation});
  const peerOf=id=>id===source.id?source:replicas.find(p=>p.id===id);
  const io=budgetedReadWrite(j,d,j.windowKey,j.billingDay,open);
  if(preparing(j))return preflight(j,d,source,replicas,check);
  if(j.stage==='pause'){
    if(j.preflight){
      const a=await d.authority.read();
      if(a.id!==j.source||a.generation!==j.generation||a.migrating)return initializeBatch(j,d,a);
    }
    check();
    try{checkPaused(await source.syncPause(j.id),j.id,true);}
    catch(e){
      // A restored controller may lack the prior receipt. A durable fence
      // on the source still forbids re-opening a batch it already released.
      if(e.status!==409||e.code!=='sync_already_resumed')throw e;
      j.paused=false;j.status='superseded';j.reason=e.code;j.stage='already_resumed';
      for(const t of j.targets)if(!terminal(t))t.status='not_selected';
      return;
    }
    j.paused=true;j.pausedAt=clock();j.stage='lock';return;
  }
  if(j.stage==='lock'){
    const b=await io(source,'bounds',1,()=>source.getBounds());
    if(!validCursor(b.head)||!validCursor(b.retainedAfter)||b.retainedAfter>b.head)throw Error('invalid sealed bounds');
    j.head=b.head;j.retainedAfter=b.retainedAfter;j.stage='manifest';return;
  }
  const page=async(p,after,rowLimit)=>io(p,'read_snapshot_page',pinnedSnapshotReadUnits,()=>p.readSnapshotPage({through:j.head,after,bounded:true,rowLimit}));
  if(j.stage==='manifest'){
    if(byVersion(j)){
      await fixedVersion(j,source,clock());
      for(const t of j.targets)if(t.status==='cleanup')t.status='pending';
      j.stage='copy';return;
    }
    j.manifest??=initial();
    if(await verifySlice(io,source,j,j.manifest)){j.manifest.verifiedAt=clock();j.stage='copy';}return;
  }
  if(d.backups&&j.backupRevision!==undefined&&!j.backup&&!j.writer&&!j.offer){
    const verified=j.targets.find(t=>checkedTarget(j,t));
    if(verified){
      try{await confirmCopy(j,d,verified,peerOf(verified.id));}
      catch(e){
        if(temporarilyUnavailable(e))throw e;
        verified.status='failed';verified.error=String(e.message).slice(0,140);
      }
      return;
    }
  }
  // Never run more copy operations while the sole controller may be activating
  // this offer. Reconcile the same offer on a lost activation response.
  if(j.offer&&!j.writer){
    const active=await d.authority.read();
    if(active.id===j.offer.targetId&&!active.migrating&&active.generation===j.offer.generation&&active.migrationId===j.offer.migrationId){
      if(d.backups&&j.backup){
        const replacement=await d.backups.handoff(j,active,source);
        if(replacement)j.backup=replacement;
        else{delete j.backup;j.backupUnavailable=true;}
      }
      acceptHandoff(j,active,clock());
    }else return;
  }
  if((j.handoffSource||j.resumeIntent)&&!j.writer){
    await resumeSource(j,d,source);return;
  }
  // Use configured order among verified idle nodes, including the original
  // writer once it has no outstanding donor work.
  if(!j.writer&&!j.offer){
    if(d.capacityEvidence&&(!byVersion(j)||!j.candidates||clock()-(j.capacityAt??0)>=60000||j.targets.some(t=>t.status==='verified'&&!j.candidates[t.id]?.verified)||!j.targets.some(t=>!terminal(t)))){
      j.capacityAt=clock();const evaluate=await Promise.all([j.source,...j.targets.map(t=>t.id)].map(id=>{
        const t=j.targets.find(x=>x.id===id);
        return t&&waiting(t)?{id,eligible:false,reason:t.status}:d.capacityEvidence(id);
      }));
      j.candidates=Object.fromEntries(evaluate.map(x=>[x.id,{...x,verified:x.id===j.source?!!j.manifest?.verifiedAt:
        j.targets.some(t=>t.id===x.id&&t.status==='verified')}]));
    }
    const usable=id=>j.candidates?j.candidates[id].eligible:d.serviceCapacity(id);
    const options=j.targets.filter(t=>checkedTarget(j,t));
    const remaining=j.targets.filter(t=>!terminal(t));
    // The original source becomes idle when only deferred recipients remain.
    // A single-copy batch has no relay phase.
    const deferred=remaining.every(t=>waiting(t)||t.status==='transfer'&&!t.reserved&&t.budget?.recoveredAt);
    const order=d.nodes?.map(n=>n.id)??[j.source,...j.targets.map(t=>t.id)];
    for(const id of order){
      if(id===j.source){
        if(completeManifest(j)&&(d.backups?remaining.length===0:deferred||j.donor)&&await usable(id)){
          await resumeSource(j,d,source);return;
        }
      }else{
        const t=options.find(t=>t.id===id);
        if(t&&(j.donor?.id!==id||!remaining.length)&&await usable(id)){
          j.offer=candidateOffer(j,t);return;
        }
      }
    }
    if(!d.backups&&options.length&&remaining.length&&await usable(j.source)){
      // If the verified copy can fund the remaining transfers, hand it the
      // donor role before reopening the original writer. No live-head reads.
      for(const candidate of options){
        const donor=peerOf(candidate.id);
        const b=await io(donor,'bounds',1,()=>donor.getBounds()).catch(e=>{if(e.code==='quota')return null;throw e;});
        if(!b||b.head!==j.head)continue;
        const next=remaining.find(t=>t.status==='transfer'&&!t.reserved);
        if(!next)continue;
        const recipient=peerOf(next.id);
        check();if(!await fundTransfer(j,d,next,donor,recipient))return;
        j.donor={id:donor.id,retainedAfter:b.retainedAfter};j.handoffSource=true;return;
      }
    }
  }
  // Once a single-copy transfer has started, finish it before admitting any other target.
  const pending=j.targets.filter(x=>!terminal(x));
  const retry=pending.find(x=>readyForRetry(x,clock()));
  const running=pending.find(x=>x.status==='transfer'&&x.reserved);
  const single=d.backups&&j.backupRevision!==undefined;
  const t=single?(pending.find(x=>x.status==='verifying')??running??pending.find(x=>x.status==='transfer')??
    pending.find(x=>x.status==='pending')??retry):pending.find(x=>x.status==='pending')??pending.find(x=>x.status==='verifying')??
    (retry?.status==='waiting_quota'&&running&&d.reserveTransferResult?retry:running)??
    pending.find(x=>x.status==='transfer')??retry;
  if(!t){
    if(pending.length){waitForBudget(j,d,pending);return;}
    if(!j.writer){
      if(!await d.serviceCapacity(j.source)){j.stage='awaiting_service_capacity';return;}
      await resumeSource(j,d,source);if(!j.writer)return;
    }
    j.status=await completed(j,d)?'complete':'partial';j.stage='finished';return;
  }
  const p=peerOf(t.id);
  if(served(j,t.id))throw Error('serving node cannot receive a daily copy');
  // Losing a target's budget/retained range is terminal for that recipient in
  // this batch, while its peers keep their original head and receipts.
  try{
    if(t.status==='waiting_retry'){
      t.status=t.interrupted.operation;delete t.nextRetryAt;
      if(t.reserved&&await p.getCursor()===j.head){t.status='verifying';t.cursor=j.head;}
    }
    if(single&&j.preflight&&!t.sealedPlan&&t.status!=='verifying'){
      await fundSealed(j,d,t,source,p,check);
      if(t.sealedPlan&&t.status==='transfer')t.copyKey=hash(JSON.stringify([j.id,j.generation,j.head,t.id]));
      return;
    }
    if(t.status==='pending'){
      if(single&&p.pool===source.pool){t.status='failed';t.error='shared_source_pool';return;}
      if(d.ensureReplicaGeneration)await d.ensureReplicaGeneration(t.id,j.generation+1);
      t.cursor=await io(p,'cursor',1,()=>p.getCursor());
      if(t.cursor!==null&&(!validCursor(t.cursor)||t.cursor>j.head))throw Error('target cursor outside batch');
      t.status=t.cursor===j.head?'verifying':'transfer';return;
    }
    if(t.status==='verifying'){
      if(byVersion(j)){await publishedVersion(j,t,p,clock());delete t.interrupted;return;}
      t.manifest??=initial();
      if(await verifySlice(io,p,j,t.manifest)){
        if(t.manifest.rows===j.manifest.rows&&t.manifest.digest===j.manifest.digest&&t.manifest.alarm!==j.manifest.alarm&&!t.reseed){
          // A fired native alarm can move without a user journal mutation. Rebuild
          // the standby from the already sealed head, including its exact alarm.
          t.reseed=true;t.status='transfer';delete t.manifest;delete t.checkpoint;return;
        }
        if(t.manifest.rows!==j.manifest.rows||t.manifest.alarm!==j.manifest.alarm||t.manifest.digest!==j.manifest.digest)
          throw Error('target content differs at fixed watermark');
        t.status='verified';t.verifiedAt=clock();
      }return;
    }
    let donor=j.donor?peerOf(j.donor.id):source;
    if(j.writer&&!j.donor){
      const candidates=[j.source,...j.targets.filter(x=>checkedTarget(j,x)).map(x=>x.id)];
      donor=await selectDonor(j,candidates,peerOf);
      if(!donor)return waitForSource(j,t,clock());
    }
    if(served(j,donor.id))throw Error('serving node cannot send a daily copy');
    if(t.status==='waiting_source'){t.status='transfer';delete t.nextRetryAt;}
    if(t.reserved&&t.from&&t.from!==donor.id)delete t.reserved;
    if(!t.reserved){
      if(single){
        t.space=await d.backups.admit(donor,p);
        if(!t.space.eligible){
          if(t.space.reason==='storage_unknown'){
            t.storageRetries=(t.storageRetries??0)+1;
            t.nextRetryAt=clock()+Math.max([30000,60000,120000,300000][Math.min(3,t.storageRetries-1)],t.space.retryAfterMs??0);
            t.status='waiting_quota';return;
          }
          t.error=t.space.reason;t.status='failed';return;
        }
      }
      check();await fundTransfer(j,d,t,donor,p,{checkOnly:!!running});return;
    }
    const readDonor=async read=>{
      try{return await read();}
      catch(e){
        if(j.writer&&temporarilyUnavailable(e))throw fault('source_unavailable');
        throw e;
      }
    };
    if(byVersion(j)&&!t.reseed&&t.cursor!==null&&t.cursor>=(j.donor?.retainedAfter??j.retainedAfter)){
      const journal={readDelta:range=>readDonor(()=>donor.readDelta(range))};
      if(single){
        const progress=await stageVersionSlice(journal,p,{key:t.copyKey??hash(JSON.stringify([j.id,j.generation,j.head,t.id])),
          after:t.cursor,through:j.head,alarm:j.manifest.alarm},check);
        t.stagedCursor=progress.cursor;
        delete t.interrupted;
        if(!progress.published)return;
        t.cursor=progress.cursor;
      }else t.cursor=await applyVersionSlice(journal,p,t.cursor,j.head,check);
      delete t.interrupted;
      if(t.cursor===j.head)t.status='verifying';
      return;
    }
    if(t.reseed||t.cursor===null||t.cursor<(j.donor?.retainedAfter??j.retainedAfter)){
      if(single&&t.packed===undefined){
        const {fork}=await p.inventory();
        if(fork&&fork.through<=j.head)await p.cancelFork(fork.id);
      }
      if(t.packed===undefined){
        const caps=p.syncStatus?await io(p,'bounds',1,()=>p.syncStatus()):{};
        t.packed=caps.packedSnapshotVersion===1;
        if(byVersion(j)&&t.packed&&caps.packedAppendRows===128)t.pageRows=128;
      }
      const target={};
      for(const [key,op,units] of [['status','snapshot_status',1],['begin','begin_snapshot',2],['append','write_snapshot_page',null],['publish','publish_snapshot',5],['abort','abort_snapshot',2]]){
        target[key]=v=>io(p,op,units??(t.packed?3:JSON.parse(v.body).length+2),()=>p.pagedSnapshot[key](v));
      }
      let ack;try{ack=await transferPagedSnapshot({source:{readSnapshotPage:({after})=>readDonor(()=>page(donor,after,t.pageRows??32))},target,
        id:(t.packed?'pk1.':'d-')+(t.copyKey??hash(JSON.stringify([j.id,j.generation,j.head,t.id]))),through:j.head,after:t.cursor,
        restartStale:true,pageLimit:byVersion(j)?6:1,versionOnly:byVersion(j),checkpoint:t.checkpoint,pinAlarm:j.manifest.alarm});
      }catch(e){
        if(e.code==='window_closed'||e.code==='source_unavailable'||!byVersion(j)||await p.getCursor()!==j.head)throw e;
        t.cursor=j.head;t.status='verifying';delete t.interrupted;return;
      }
      delete t.interrupted;
      t.pages=ack.pages;t.rows=ack.rows;t.checkpoint=ack.checkpoint;
      if(!ack.pending){t.cursor=ack.cursor;t.status='verifying';}return;
    }
    const current=await io(p,'cursor',1,()=>p.getCursor());
    if(current!==t.cursor){
      if(t.intent?.after===t.cursor&&current===t.intent.through){
        t.cursor=current;delete t.intent;delete t.applyUnconfirmed;if(current===j.head)t.status='verifying';return;
      }
      throw Error('target cursor diverged');
    }
    if(t.applyUnconfirmed>=3)throw Error('replica cursor did not advance after three apply attempts');
    const end=t.intent?.through??Math.min(j.head,t.cursor+8);
    const delta=await io(donor,'read_delta',end-t.cursor,()=>donor.readDelta({after:t.cursor,through:end,limit:8}));
    if(!validCursor(delta.through)||delta.through<=t.cursor||delta.through>end||!Array.isArray(delta.changes)||
      delta.changes.length!==delta.through-t.cursor||delta.changes.some((c,i)=>c.cursor!==t.cursor+i+1||!Array.isArray(c.mutations)))
      throw Error('source range unavailable');
    const digest=hash(JSON.stringify(delta));
    if(!t.intent?.digest){
      // A byte-bounded response may contain fewer than eight commits. Persist
      // its actual range and content before the first write, not the request limit.
      t.intent={after:t.cursor,through:delta.through,digest};return;
    }
    if(t.intent.through!==delta.through||t.intent.digest!==digest)throw Error('source range changed after reservation');
    try{
      if(!await io(p,'apply_delta',Math.max(1,delta.changes.reduce((n,x)=>n+x.mutations.length,0)),
        ()=>p.applyDelta({after:t.cursor,batch:delta})))throw Error('replica write not confirmed');
    }catch(e){
      if(e.code==='window_closed'||e.code==='quota')throw e;
      // Query the durable receiver on the next slice, including after the last
      // permitted attempt. A timeout alone never proves the write was rejected.
      t.applyUnconfirmed=(t.applyUnconfirmed??0)+1;
      return;
    }
    t.cursor=delta.through;delete t.intent;delete t.applyUnconfirmed;if(t.cursor===j.head)t.status='verifying';
  }catch(e){
    if(e.code==='window_closed')throw e;
    if(e.code==='source_unavailable')return waitForSource(j,t,clock());
    // The peer's committed version or page index survives a lost reply. The
    // next slice reads it before sending another page, even after a restart.
    if(byVersion(j)&&temporarilyUnavailable(e)){
      deferRecipient(t,clock(),e,t.status);
      t.interrupted.through=j.head;
      return;
    }
    t.status=e.code==='quota'?'quota':'failed';t.error=String(e.message).slice(0,140);
  }
}

// No peer-to-peer transfer after cutoff. If the source was paused, finish
// verifying the SAME stationary image locally; only digests leave the node.
// Charge those reads to the current provider cycle, never reopen on the clock.
export async function closeDailyWindow(j,d){
  const clock=d.clock??Date.now;
  delete j.wakeAt;
  if(preparing(j)){
    for(const t of j.targets??[])if(!terminal(t)){
      t.error=t.interrupted?.reason??(t.status==='waiting_quota'?'quota_unknown_at_cutoff':'window_closed');
      t.status='needs_supplement';delete t.nextRetryAt;
    }
    j.paused=false;j.reason=j.retry?.reason??'window_closed';j.status='partial';j.stage='window_closed';return;
  }
  for(const t of j.targets??[])if(waiting(t)&&!t.reserved){
    t.error=t.interrupted?.reason??(t.status==='waiting_quota'?'quota_unknown_at_cutoff':'no_source_at_cutoff');
    t.status='needs_supplement';delete t.nextRetryAt;
  }
  if(j.offer&&!j.writer){
    const a=await d.authority.read();
    if(a.id!==j.offer.targetId||a.migrationId!==j.offer.migrationId||a.generation!==j.offer.generation||a.migrating)return;
    if(d.backups&&j.backup){
      const {source}=await d.peers({id:j.source,generation:j.generation});
      const replacement=await d.backups.handoff(j,a,source);
      if(replacement)j.backup=replacement;
      else{delete j.backup;j.backupUnavailable=true;}
    }
    acceptHandoff(j,a,clock());
  }
  if(!j.writer&&j.source){
    const a=await d.authority.read();
    if(a.id!==j.source||a.generation!==j.generation||a.migrating)return;
    const peers=await d.peers(a),source=peers.source;
    if(j.resumeIntent){await resumeSource(j,d,source);return;}
    const state=await source.syncStatus();
    if(state.syncPaused){
      if(state.batchId!==j.id)throw Error('source paused for a different batch');
      if(!j.paused){checkPaused(await source.syncPause(j.id),j.id,true);j.paused=true;return;}
      const cycle=()=>d.calendar.billingWindow?.(clock())??d.calendar.windowKey(clock());
      const day=cycle();
      const io=budgetedReadWrite(j,d,d.calendar.windowKey(clock()),day,()=>cycle()===day,'sealed_source_verification');
      if(!completeManifest(j)){
        j.stage='verifying_sealed_source';
        if(!validCursor(j.head)){
          const b=await io(source,'bounds',1,()=>source.getBounds());
          if(!validCursor(b.head)||!validCursor(b.retainedAfter)||b.retainedAfter>b.head)throw Error('invalid sealed bounds');
          j.head=b.head;j.retainedAfter=b.retainedAfter;return;
        }
        if(byVersion(j)){await fixedVersion(j,source,clock());return;}
        j.manifest??=initial();
        if(await verifySlice(io,source,j,j.manifest))j.manifest.verifiedAt=clock();
        return;
      }
      if(d.backups&&byVersion(j)&&!j.backup){
        // No new data after cutoff. Resolve a committed final page or a lost
        // publication reply before the original source becomes writable.
        const t=j.targets.find(x=>x.reserved&&!x.closeChecked);
        if(t){
          const p=peers.replicas.find(x=>x.id===t.id);
          try{
            const info=await p.inventory();
            if(info.cursor===j.head&&!info.upload&&!info.fork){
              await publishedVersion(j,t,p,clock());await confirmCopy(j,d,t,p);
              delete t.error;delete t.nextRetryAt;
            }else{
              t.status='needs_supplement';t.error='below_fixed_head_at_cutoff';
              t.pages=info.upload?.pages??t.pages;t.stagedCursor=info.fork?.cursor??t.stagedCursor;
            }
          }catch(e){
            t.status='needs_supplement';t.error=String(e.message).slice(0,140);
          }
          t.closeChecked=clock();return;
        }
      }
      const order=d.nodes?.map(n=>n.id)??[j.source,...j.targets.map(t=>t.id)];
      for(const id of order){
        if(id===j.source){
          if(await d.serviceCapacity(id)){await resumeSource(j,d,source);return;}
        }else{
          const t=j.targets.find(t=>t.id===id);
          if(t&&checkedTarget(j,t)&&await d.serviceCapacity(id)){j.offer=candidateOffer(j,t);return;}
        }
      }
      j.stage='awaiting_service_capacity';
      // A recipient may have reached H just before cutoff without recording
      // its final receipt. Check only its own committed data; never copy here.
      const waiting=j.targets.filter(t=>!terminal(t));
      const start=waiting.findIndex(t=>t.id===j.lastCloseCheck)+1;
      for(let n=0;n<waiting.length;n++){
        const t=waiting[(start+n)%waiting.length];
        if(!await d.serviceCapacity(t.id))continue;
        j.lastCloseCheck=t.id;
        const peer=peers.replicas.find(p=>p.id===t.id);
        const read=budgetedReadWrite(j,d,d.calendar.windowKey(clock()),day,()=>cycle()===day,'sealed_target_verification');
        try{
          if(!t.closeAtHead){
            const cursor=await read(peer,'cursor',1,()=>peer.getCursor());
            if(cursor!==j.head){t.status='needs_supplement';t.error='below_fixed_head_at_cutoff';return;}
            t.closeAtHead=true;t.cursor=cursor;t.status='verifying';
          }
          if(byVersion(j)){await publishedVersion(j,t,peer,clock());await confirmCopy(j,d,t,peer);return;}
          t.manifest??=initial();
          if(await verifySlice(read,peer,j,t.manifest)){
            if(t.manifest.rows!==j.manifest.rows||t.manifest.digest!==j.manifest.digest||t.manifest.alarm!==j.manifest.alarm){
              t.status='failed';t.error='target content differs at fixed watermark';
            }else {t.status='verified';t.verifiedAt=clock();delete t.error;}
          }
        }catch(e){
          if(e.code!=='quota')throw e;
          t.error='verification_budget_denied';
        }
        return;
      }
      return;
    }
    if(j.paused)throw Error('source pause ended without a verified release');
  }
  for(const t of j.targets??[])if(!terminal(t)){
    t.status='needs_supplement';t.error='window_closed';
  }
  if(d.backups&&j.backupRevision!==undefined&&!j.backup&&j.head!=null&&j.writer?.id===j.source){
    const t=j.targets.find(t=>checkedTarget(j,t));
    if(t)await confirmCopy(j,d,t,(await d.peers({id:j.source,generation:j.generation})).replicas.find(p=>p.id===t.id));
  }
  j.status=j.head==null?'outside_window':await completed(j,d)?'complete':'partial';
  j.stage='window_closed';
}
