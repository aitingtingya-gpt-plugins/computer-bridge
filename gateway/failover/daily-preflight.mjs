import {deferRecipient,fundTransfer,readyForRetry,temporarilyUnavailable,transferKind,waiting} from './daily-transfer.mjs';

const sameWriter=(j,a)=>a?.id===j.source&&a.generation===j.generation&&!a.migrating;
const clock=d=>(d.clock??Date.now)();
const transient=(code,retryAfterMs)=>Object.assign(Error(code),{code,retryable:true,retryAfterMs});
const fault=(t,e,at)=>{
  if(e.code==='window_closed')throw e;
  if(temporarilyUnavailable(e))deferRecipient(t,at,e);
  else {t.status='failed';t.error=String(e.code??e.message).slice(0,140);}
};

export async function initializeBatch(j,d,active){
  if(!active?.id||active.migrating)throw transient('writer_in_transition');
  const peers=await d.peers(active);
  if(j.source){
    (j.previousSelections??=[]).push({source:j.source,generation:j.generation,
      targets:j.targets,at:clock(d)});
    delete j.selection;delete j.wakeAt;
  }
  j.source=active.id;j.generation=active.generation;
  const candidates=d.backups?await d.backups.start(j,peers.replicas):peers.replicas;
  j.targets=candidates.map(({id})=>({id,status:'pending'}));
  if(d.backups&&j.copyProtocol==='version-1'){
    j.stage='preflight';j.paused=false;
    j.preflight={startedAt:clock(d),generation:j.generation};
  }else j.stage='pause';
}

async function work(j,d,t,donor,p,bounds){
  const [src,dst]=await Promise.all([donor.inventory(),p.inventory()]);
  if(src.role!=='active')throw transient('source_not_active');
  if(dst.cursor!==null&&(!Number.isSafeInteger(dst.cursor)||dst.cursor<0||dst.cursor>bounds.head))
    throw Error('target cursor outside batch');
  t.cursor=dst.cursor;
  const kind=transferKind(bounds.head,bounds.retainedAfter,t.cursor);
  if(kind==='verify'&&(dst.fork||dst.upload))throw transient('target_busy');
  const plan={head:bounds.head,after:t.cursor,kind,sourceBytes:src.bytes,
    baseBytes:kind==='delta'?dst.bytes:0};
  t.space=await d.backups.admit(donor,p,{sourceInfo:src,targetInfo:dst,kind});
  if(!t.space.eligible){
    const {reason,retryAfterMs}=t.space;
    if(['storage_unknown','target_busy'].includes(reason))throw transient(reason,retryAfterMs);
    if(reason==='cleanup_required'&&j.stage==='preflight'){
      if(d.reserveTransferResult){
        plan.cleanupUnits=t.space.cleanupUnits;
        await fundTransfer(j,d,t,donor,p,{checkOnly:true,plan});
        if(t.status!=='transfer')return;
      }
      t.status='cleanup';return;
    }
    throw Error(reason);
  }
  return plan;
}

// One candidate per durable slice. A read-only quote is checkpointed before
// the transaction so an interrupted reservation replays with exactly its
// original plan, even if the live head has advanced in the meantime.
export async function preflight(j,d,source,replicas,check){
  const at=clock(d),active={id:j.source,generation:j.generation};
  const peer=id=>replicas.find(p=>p.id===id);
  const candidate=j.targets.find(t=>t.id===j.selection?.id)??j.targets.find(t=>t.status==='pending')??
    j.targets.find(t=>readyForRetry(t,at));
  if(candidate){
    const t=candidate,p=peer(t.id);
    if(source.pool===p.pool){t.status='failed';t.error='shared_source_pool';return;}
    delete t.nextRetryAt;
    if(!j.selection){
      try{
        if(d.ensureReplicaGeneration)await d.ensureReplicaGeneration(t.id,j.generation+1);
        const bounds=await source.getBounds();
        const plan=await work(j,d,t,source,p,bounds);
        if(!plan)return;
        if(d.reserveTransferResult){
          check();await fundTransfer(j,d,t,source,p,{checkOnly:true,plan});
          if(t.status!=='transfer')return;
        }
        t.status='quoted';j.selection={id:t.id,plan,quotedAt:clock(d)};
      }catch(e){fault(t,e,clock(d));}
      return;
    }
    check();
    if(!t.reserved){
      if(!await fundTransfer(j,d,t,source,p,{plan:j.selection.plan})){delete j.selection;return;}
      j.selection.reservedAt=clock(d);
    }
    const writer=await d.authority.read();
    if(!sameWriter(j,writer))return initializeBatch(j,d,writer);
    check();
    j.preflight.selected=t.id;j.preflight.completedAt=clock(d);j.stage='pause';
    return;
  }
  // Drain obsolete pages only when no other recipient is immediately usable.
  // A failed sweep cannot hide another possible path or the reason for a skip.
  const clean=j.targets.find(t=>t.status==='cleanup');
  if(clean){
    const log=clean.cleanup??={startedAt:at,pages:0,reclaimed:0};
    try{
      check();
      const result=await d.backups.reclaim(active,peer(clean.id));
      if(result.reason)throw transient(result.reason);
      log.pages++;log.reclaimed+=result.reclaimed??0;log.lastAt=clock(d);
      if(result.done)log.completedAt=clock(d);
      // Include the next page in a fresh quote before reclaiming more.
      clean.status='pending';
    }catch(e){fault(clean,e,clock(d));}
    return;
  }
  const pending=j.targets.filter(waiting);
  if(pending.length){
    j.wakeAt=Math.min(d.calendar.windowEnd?.(at)??Infinity,...pending.map(t=>t.nextRetryAt));
    return;
  }
  const insufficient=j.targets.some(t=>t.status==='quota'&&t.budget?.last.side==='source')||
    j.targets.length>0&&j.targets.every(t=>t.status==='quota');
  j.preflight.completedAt=clock(d);j.status=insufficient?'skipped':'partial';
  j.stage=insufficient?'insufficient_quota':'no_eligible_target';
  j.reason=j.stage;
}

// The writer has now drained, so this is the final work estimate. Keep the
// two original grants and charge only additional units for a larger plan.
export async function fundSealed(j,d,t,source,target,check){
  delete t.nextRetryAt;
  if(d.ensureReplicaGeneration&&!t.grant)await d.ensureReplicaGeneration(t.id,j.generation+1);
  const plan=await work(j,d,t,source,target,j);
  if(!plan)return;
  check();
  if(t.grant){
    const old=t.grant.plan;
    if(old.after!==plan.after)throw Error('standby base changed before seal');
    if(d.reserveTransferResult&&(old.head!==plan.head||old.kind!==plan.kind||
       old.sourceBytes!==plan.sourceBytes||old.baseBytes!==plan.baseBytes)){
      if(!await fundTransfer(j,d,t,source,target,{plan,topUp:true}))return;
    }
  }else if(!await fundTransfer(j,d,t,source,target,{plan}))return;
  t.sealedPlan=plan;
  t.status=plan.kind==='verify'?'verifying':'transfer';
}
