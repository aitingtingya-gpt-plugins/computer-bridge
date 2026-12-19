import {applyVersionSlice} from './version-delta.mjs';
import {fundTransfer,followWriter,readyForRetry,selectDonor,served,temporarilyUnavailable,waitForBudget,waitForSource,waiting} from './daily-transfer.mjs';
import {createHash} from 'node:crypto';
import {transferPagedSnapshot,pinnedSnapshotReadUnits} from './transfer-paged-snapshot.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const byVersion=j=>j.copyProtocol==='version-1';
const validCursor=x=>Number.isSafeInteger(x)&&x>=0;
const terminal=t=>['verified','quota','failed','needs_supplement','promoted'].includes(t.status);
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
  if(j.wakeAt!==undefined){delete j.wakeAt;j.stage='copy';}
  if(!j.source){
    check();
    const active=await d.authority.read();
    if(!active?.id||active.migrating)throw Error('writer is switching');
    const peers=await d.peers(active);
    j.source=active.id;j.generation=active.generation;
    j.targets=peers.replicas.map(({id})=>({id,status:'pending'}));j.stage='pause';return;
  }
  const {source,replicas}=await d.peers({id:j.source,generation:j.generation});
  const peerOf=id=>id===source.id?source:replicas.find(p=>p.id===id);
  const io=budgetedReadWrite(j,d,j.windowKey,j.billingDay,open);
  if(j.stage==='pause'){
    check();checkPaused(await source.syncPause(j.id),j.id,true);
    j.paused=true;j.stage='lock';return;
  }
  if(j.stage==='lock'){
    const b=await io(source,'bounds',1,()=>source.getBounds());
    if(!validCursor(b.head)||!validCursor(b.retainedAfter)||b.retainedAfter>b.head)throw Error('invalid sealed bounds');
    j.head=b.head;j.retainedAfter=b.retainedAfter;j.stage='manifest';return;
  }
  const page=async(p,after,rowLimit)=>io(p,'read_snapshot_page',pinnedSnapshotReadUnits,()=>p.readSnapshotPage({through:j.head,after,bounded:true,rowLimit}));
  if(j.stage==='manifest'){
    if(byVersion(j)){await fixedVersion(j,source,clock());j.stage='copy';return;}
    j.manifest??=initial();
    if(await verifySlice(io,source,j,j.manifest)){j.manifest.verifiedAt=clock();j.stage='copy';}return;
  }
  // Never run more copy operations while the sole controller may be activating
  // this offer. Reconcile the same offer on a lost activation response.
  if(j.offer&&!j.writer){
    const active=await d.authority.read();
    if(active.id===j.offer.targetId&&!active.migrating&&active.generation===j.offer.generation&&active.migrationId===j.offer.migrationId){
      j.writer={id:active.id,generation:active.generation,migrationId:active.migrationId,at:clock()};delete j.offer;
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
    // The verified standby can relay the sealed version after service resumes.
    const deferred=remaining.every(t=>waiting(t)||t.status==='transfer'&&!t.reserved&&t.budget?.recoveredAt);
    const order=d.nodes?.map(n=>n.id)??[j.source,...j.targets.map(t=>t.id)];
    for(const id of order){
      if(id===j.source){
        if(completeManifest(j)&&(deferred||j.donor)&&await usable(id)){
          await resumeSource(j,d,source);return;
        }
      }else{
        const t=options.find(t=>t.id===id);
        if(t&&(j.donor?.id!==id||!remaining.length)&&await usable(id)){
          j.offer=candidateOffer(j,t);return;
        }
      }
    }
    if(options.length&&remaining.length&&await usable(j.source)){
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
  // Inspect all recipient cursors before starting a bulk copy: an already
  // current idle node can return to service while the two lagging peers copy.
  const pending=j.targets.filter(x=>!terminal(x));
  const retry=pending.find(x=>readyForRetry(x,clock()));
  const running=pending.find(x=>x.status==='transfer'&&x.reserved);
  const t=pending.find(x=>x.status==='pending')??pending.find(x=>x.status==='verifying')??
    (retry?.status==='waiting_quota'&&running&&d.reserveTransferResult?retry:running)??
    pending.find(x=>x.status==='transfer')??retry;
  if(!t){
    if(pending.length){waitForBudget(j,d,pending);return;}
    if(!j.writer){
      if(!await d.serviceCapacity(j.source)){j.stage='awaiting_service_capacity';return;}
      await resumeSource(j,d,source);if(!j.writer)return;
    }
    j.status=j.targets.every(t=>t.status==='verified')?'complete':'partial';j.stage='finished';return;
  }
  const p=peerOf(t.id);
  if(served(j,t.id))throw Error('serving node cannot receive a daily copy');
  // Losing a target's budget/retained range is terminal for that recipient in
  // this batch, while its peers keep their original head and receipts.
  try{
    if(t.status==='pending'){
      if(d.ensureReplicaGeneration)await d.ensureReplicaGeneration(t.id,j.generation+1);
      t.cursor=await io(p,'cursor',1,()=>p.getCursor());
      if(t.cursor!==null&&(!validCursor(t.cursor)||t.cursor>j.head))throw Error('target cursor outside batch');
      t.status=t.cursor===j.head?'verifying':'transfer';return;
    }
    if(t.status==='verifying'){
      if(byVersion(j)){await publishedVersion(j,t,p,clock());return;}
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
      t.cursor=await applyVersionSlice(journal,p,t.cursor,j.head,check);
      delete t.interrupted;
      if(t.cursor===j.head)t.status='verifying';
      return;
    }
    if(t.reseed||t.cursor===null||t.cursor<(j.donor?.retainedAfter??j.retainedAfter)){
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
        id:(t.packed?'pk1.':'d-')+hash(JSON.stringify([j.id,j.generation,j.head,t.id])),through:j.head,after:t.cursor,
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
    if(byVersion(j)&&t.status==='transfer'&&t.reserved&&
       temporarilyUnavailable(e)&&
       (t.interrupted?.attempts??0)<2){
      t.interrupted={attempts:(t.interrupted?.attempts??0)+1,at:clock(),through:j.head,cursor:t.cursor,pages:t.pages??0};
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
  for(const t of j.targets??[])if(waiting(t)){
    t.error=t.status==='waiting_quota'?'quota_unknown_at_cutoff':'no_source_at_cutoff';
    t.status='needs_supplement';delete t.nextRetryAt;
  }
  if(j.offer&&!j.writer){
    const a=await d.authority.read();
    if(a.id!==j.offer.targetId||a.migrationId!==j.offer.migrationId||a.generation!==j.offer.generation||a.migrating)return;
    j.writer={id:a.id,generation:a.generation,migrationId:a.migrationId,at:clock()};delete j.offer;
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
      const waiting=j.targets.filter(t=>!['verified','failed','needs_supplement'].includes(t.status));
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
          if(byVersion(j)){await publishedVersion(j,t,peer,clock());return;}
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
  j.status=j.head==null?'outside_window':j.targets.every(t=>t.status==='verified')?'complete':'partial';
  j.stage='window_closed';
}
