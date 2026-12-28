// The clock's existing SQLite DO owns both the batch and the only authority that
// may publish a writer. No filesystem, DNS/domain mutation or local daemon.
import {backupKey,publishBackup,verifiedReference} from '../../failover/pool-backup.mjs';
import {recordInspection} from './backup-store.mjs';
import {armKey} from './front-handoff-gate.mjs';
import {openCutoverArchive} from './cutover-archive.mjs';
import {createCutoverCoordinator} from '../../failover/cutover-coordinator.mjs';
import {declineDailyOffer} from '../../failover/fixed-daily-sync.mjs';
import {followWriter,preparing} from '../../failover/daily-transfer.mjs';
import {createLiveQuotaCutover} from '../../failover/quota-cutover.mjs';
import {createPagedCutoverAdapter,isCutoverSlice} from '../../failover/paged-cutover.mjs';
const recordKey='controller:migration', intentKey='controller:intent', routeKey='controller:route', lastKey='controller:last';
const same=(r,id,generation,migrationId)=>r?.targetId===id&&r.generation===generation&&r.migrationId===migrationId;
const busy=j=>j&&['queued','syncing','retrying'].includes(j.status);
const background=j=>busy(j)&&j.kind==='daily'&&(!!j.writer||preparing(j));
export function createCloudCutover({storage:s,deps:d}){
  const cfg=d.controller;
  const ids=new Set(d.nodes.map(n=>n.id));
  const inspectMs=cfg.inspectMs??60000;
  if(!ids.has(cfg.sourceId)||!Number.isSafeInteger(cfg.initialGeneration)||cfg.initialGeneration<0||
      !(cfg.initialMigrationId===null||typeof cfg.initialMigrationId==='string')||
      !Number.isSafeInteger(inspectMs)||inspectMs<1000||inspectMs>3600000)throw Error('invalid cloud controller configuration');
  // The baseline is explicit and mandatory. A freshly created object cannot
  // silently publish an assumed A/0 if the configured Hub is not that writer.
  const route=async()=>{
    const saved=await s.get(routeKey);if(saved)return saved;
    const probe=await d.nodeIdentity(cfg.sourceId,cfg.initialGeneration);
    if(probe.phase!=='active'||!same(probe,cfg.sourceId,cfg.initialGeneration,cfg.initialMigrationId))
      throw Error('initial writer identity did not match');
    return s.transaction(async tx=>{
      const prev=await tx.get(routeKey);if(prev)return prev;
      const initial={targetId:cfg.sourceId,generation:cfg.initialGeneration,migrationId:cfg.initialMigrationId,phase:'active'};
      await tx.put(routeKey,initial);return initial;
    });
  };
  const status=async()=>({backup:await s.get(backupKey)??null,inspectionCompletedAt:await s.get('controller:inspection-completed')??null,
    cleanupError:await s.get('controller:cleanup-error')??null,route:await s.get(routeKey)??null,migration:await s.get(recordKey)??null,
    intent:await s.get(intentKey)??null,last:await s.get(lastKey)??null,lastCompletion:await s.get('controller:last-complete')??null,watchdog:await s.get('controller:last-watchdog')??null,
    heartbeat:await s.get('controller:heartbeat')??null,error:await s.get('controller:last-error')??null});
  const canReceive=async(id,writer)=>{
    const epoch=writer.generation+1;
    if((await d.controlPeer(id,epoch).request('status',{method:'GET'})).phase!=='standby')return false;
    if(!d.backups)return true;
    const origin=d.replica(writer.id,writer.generation),target=d.replica(id,epoch);
    return (await d.backups.admit(origin,target)).eligible;
  };
  const decide=async({id=randomUUID(),to,from,expectedGeneration,batchId,batchHead})=>{
    const pointer=await route();
    if(!ids.has(to)||typeof id!=='string'||!id||id.length>128)throw Error('invalid switch identity');
    const priorIntent=await s.get(intentKey),priorRecord=await s.get(recordKey);
    if(!priorIntent&&priorRecord?.migrationId!==id){
      if(!await d.serviceCapacity(to))throw Object.assign(Error('target service capacity unavailable'),{code:'capacity_lost'});
      if(batchId){
        if((await d.controlPeer(to,pointer.generation+1).request('status',{method:'GET'})).phase!=='standby')throw Error('target is not standby');
      }else if(!await canReceive(to,{id:pointer.targetId,generation:pointer.generation}))throw Error('target storage unavailable');
    }
    return s.transaction(async tx=>{
      if(cfg.requireArm&&((await tx.get(armKey))?.state!=='armed'))throw Error('front handoff is not armed');
      const prior=await tx.get(intentKey),state=await tx.get(recordKey),job=await tx.get('job');
      if(prior){
        if(prior.id!==id||prior.to!==to||prior.batchId!==batchId)throw Error('another switch owns the controller');
        return prior;
      }
      if(state?.migrationId===id){
        if(state.targetId!==to||state.batchId!==batchId)throw Error('recorded switch differs');
        if(state.stage==='complete')return {id,to,complete:true};
      }
      const automatic=background(job)&&!batchId&&(job.writer?.id??job.source)===from&&
        (job.writer?.generation??job.generation)===expectedGeneration;
      if(busy(job)&&!automatic&&(!batchId||job.id!==batchId||job.offer?.migrationId!==id||
        job.offer?.targetId!==to||job.head!==batchHead))throw Error('replication batch owns the controller');
      if(!busy(job)&&batchId)throw Error('batch offer is no longer active');
      if(state?.retiredMigrationIds?.includes(id))throw Error('retired migration');
      if(pointer.phase!=='active'||pointer.targetId===to||from&&pointer.targetId!==from||
         expectedGeneration!==undefined&&pointer.generation!==expectedGeneration)
        throw Error('writer authority differs');
      const intent={id,to,from:pointer.targetId,expectedGeneration:pointer.generation,
        ...(batchId?{batchId,batchHead,...(job.manifest?.modules?{verifiedBatch:{id:batchId,head:batchHead,digest:job.manifest.digest,
          rows:job.manifest.rows,alarm:job.manifest.alarm,modules:job.manifest.modules}}:{})}:{}),createdAt:Date.now()};
      await tx.put(intentKey,intent);await tx.setAlarm(Date.now()+50);return intent;
    });
  };
  function randomUUID(){return crypto.randomUUID();}
  const rawStore={read:()=>s.get(recordKey),write:v=>s.put(recordKey,v),runExclusive:f=>f()};
  const publish=async(ctx,mayPublish)=>{
    const current=await route();
    if(!same(current,ctx.targetId,ctx.generation,ctx.migrationId)){
      if(!mayPublish)throw Error('published pointer differs');
      await s.transaction(async tx=>{
        const prior=await tx.get(routeKey),intent=await tx.get(intentKey);
        if(intent?.id!==ctx.migrationId||prior?.targetId!==ctx.sourceId||prior.generation!==ctx.generation-1)
          throw Error('public pointer compare failed');
        await tx.put(routeKey,{targetId:ctx.targetId,generation:ctx.generation,migrationId:ctx.migrationId,phase:'waiting'});
      });
    }
    // This is the full fixed public Pages path and the destination Hub's actual
    // response. The DO's pointer above is never its own publication receipt.
    const live=await d.publicIdentity();
    if(!same(live,ctx.targetId,ctx.generation,ctx.migrationId)||!['waiting','staging','active'].includes(live.phase))
      throw Error('fixed front did not reach the named target Hub');
    // Only mark the pointer active after the core persisted its complete record.
    return live;
  };
  const advanceIntent=async intent=>{
    // Advance a stable intent at most one bounded archive/copy slice per alarm.
    const machine=await createCutoverCoordinator({sourceId:cfg.sourceId,store:rawStore,initialGeneration:cfg.initialGeneration,
      serviceCapacity:d.serviceCapacity,publishTransport:publish,
      adapterFor:({sourceId,targetId,generation,migrationId})=>createPagedCutoverAdapter({
        source:d.controlPeer(sourceId,generation-1),target:d.controlPeer(targetId,generation),
        archive:openCutoverArchive(s,migrationId),stagedDelta:!!d.backups,verifiedBatch:intent.verifiedBatch,versionOnly:!intent.verifiedBatch,sourceId,targetId,generation})});
    try{
      const result=await machine.switch({targetId:intent.to,migrationId:intent.id,
        batchId:intent.batchId,batchHead:intent.batchHead});
      if(result.stage!=='complete')return {busy:true,delay:Object.values(result.modules??{}).some(m=>m.phase==='failed')?inspectMs:100,status:result.stage};
      const live=await d.publicIdentity();
      if(!same(live,intent.to,intent.expectedGeneration+1,intent.id)||live.phase!=='active')
        throw Error('final active writer acknowledgement missing');
      let backup;
      if(d.backups){
        const sealed=openCutoverArchive(s,intent.id).read();
        if(!sealed?.complete||sealed.generation!==live.generation||sealed.sourceId!==intent.from)
          throw Error('activation lacks sealed source');
        backup=await verifiedReference(d.replica(intent.from,intent.expectedGeneration),intent.expectedGeneration,
          sealed.head,'frozen',sealed.alarm).catch(()=>null);
      }
      await s.transaction(async tx=>{
        const saved=await tx.get(intentKey),record=await tx.get(recordKey);
        if(saved?.id!==intent.id||record?.migrationId!==intent.id||record.stage!=='complete')
          throw Error('completion receipt differs');
        await tx.put(routeKey,{targetId:live.targetId,generation:live.generation,migrationId:live.migrationId,phase:'active'});
        const ack={...intent,acknowledgedAt:Date.now(),generation:live.generation};
        if(d.backups){
          const before=await tx.get(backupKey),writer={id:intent.to,generation:live.generation};
          if(backup)await tx.put(backupKey,publishBackup(before,{writer,ref:backup,
              batchId:intent.batchId??intent.id,expectedRevision:before?.revision??0,now:ack.acknowledgedAt}));
          else{
            const current=before?.current?.node===writer.id?null:before?.current??null;
            await tx.put(backupKey,{...before,revision:(before?.revision??0)+1,current,
              degraded:{reason:'sealed_backup_unconfirmed',migrationId:intent.id,at:ack.acknowledgedAt}});
          }
        }
        const job=await tx.get('job');
        if(background(job)&&!intent.batchId){
          if(preparing(job))delete job.wakeAt; // Re-select at the new generation on the next slice.
          else followWriter(job,{id:intent.to,generation:live.generation,migrationId:intent.id},ack.acknowledgedAt);
          await tx.put('job',job);
        }
        await tx.put('controller:done:'+intent.id,ack);await tx.put('controller:last-complete',ack);
        await tx.put('controller:gc:'+intent.id,{id:intent.id});await tx.delete(intentKey);
      });
      return {busy:false,status:'complete',delay:100};
    }catch(e){if(isCutoverSlice(e))return {busy:true,delay:100,status:'progress'};throw e;}
  };
  async function release(){
    // Enrol old *completed* records as well on upgrade. A partial seal stays
    // available until its own final activation receipt exists.
    const floor=await s.get('controller:gc-enrol');
    if(floor!=='done'){
      const prior=await s.list({prefix:'controller:done:',...(floor?{startAfter:floor}:{}),limit:8});
      await s.transaction(async tx=>{
        for(const [k,r] of prior)if(!r.payloadReleasedAt)await tx.put('controller:gc:'+r.id,{id:r.id});
        await tx.put('controller:gc-enrol',prior.size<8?'done':[...prior.keys()].at(-1));
      });
    }
    const queue=await s.list({prefix:'controller:gc:',limit:1});
    if(!queue.size)return false;
    const [key,{id}]=[...queue.entries()][0],ack=await s.get('controller:done:'+id);
    if(!ack||ack.id!==id||!(ack.acknowledgedAt>0))throw Error('archive release has no final activation receipt');
    if(openCutoverArchive(s,id).releaseSlice()){
      await s.transaction(async tx=>{
        const compact={...ack,payloadReleasedAt:Date.now()};
        await tx.put('controller:done:'+id,compact);
        if((await tx.get('controller:last-complete'))?.id===id)await tx.put('controller:last-complete',compact);
        await tx.delete(key);
      });
    }
    return true;
  }
  const inspect=async job=>{
    if(cfg.requireArm&&(await s.get(armKey))?.state!=='armed')return {busy:false,status:'unarmed'};
    const beat=await s.get('controller:heartbeat');
    if(!beat||Date.now()-beat.at>=inspectMs)await s.put('controller:heartbeat',{at:Date.now(),job:job?.id??null});
    const cleaning=await release();
    let intent=await s.get(intentKey);
    if(intent)return advanceIntent(intent);
    if(busy(job)&&!background(job)){
      if(job.kind==='daily'&&job.offer){
        const o=job.offer;
        if((await s.get('controller:done:'+o.migrationId))?.to===o.targetId)return {busy:false,status:'awaiting_batch_readback'};
        const src=d.controlPeer(o.sourceId,o.expectedGeneration);
        const gate=await src.request('status',{method:'GET'});
        if(!gate.syncPaused||gate.batchId!==o.batchId||(await src.request('business-bounds',{body:{}})).head!==o.through)
          throw Error('daily source pause or locked head differs');
        try{await decide({to:o.targetId,id:o.migrationId,from:o.sourceId,expectedGeneration:o.expectedGeneration,batchId:o.batchId,batchHead:o.through});}
        catch(e){
          if(e.code!=='capacity_lost')throw e;
          // A proposal with no durable switch intent, sealed source or changed
          // route has not crossed the authority boundary. Re-evaluate the other
          // idle verified nodes instead of keeping the entire site paused for it.
          const released=await s.transaction(async tx=>{
            const j=await tx.get('job'),pointer=await tx.get(routeKey),m=await tx.get(recordKey);
            if(j?.offer?.migrationId!==o.migrationId||await tx.get(intentKey)||m?.migrationId===o.migrationId||
              pointer?.targetId!==o.sourceId||pointer.generation!==o.expectedGeneration||pointer.phase!=='active')return false;
            declineDailyOffer(j,o,Date.now());
            await tx.put('job',j);await tx.put('history:'+j.id,j);return true;
          });
          if(!released)throw e;
          return {busy:false,status:'reconsidering_idle_candidates'};
        }
        return {busy:true,delay:50,status:'selected'};
      }
      return {busy:false,status:'syncing'};
    }
    const next=await s.get('controller:next-inspect');
    if(!busy(job)&&d.backups&&(await s.get(backupKey))?.queue?.length){
      const r=await route();
      try{
        const gc=await d.backups.maintain({id:r.targetId,generation:r.generation});
        if(await s.get('controller:cleanup-error'))await s.delete('controller:cleanup-error');
        if(next>Date.now())return {busy:false,status:'reclaiming_replica',delay:gc?.pending?500:Math.max(50,next-Date.now())};
      }catch(error){
        await s.put('controller:cleanup-error',{at:Date.now(),reason:String(error.message).slice(0,125)}).catch(()=>{});
      }
    }
    // Alarm slices can be 100 ms apart. Inspect a live writer once per
    // ordinary inspection interval, independently of pending backfill.
    if(background(job)&&next>Date.now())return {busy:false,status:'backfill',delay:next-Date.now()};
    if(cleaning&&next>Date.now())return {busy:true,delay:200,status:'reclaiming_completed_archive'};
    const p=await route(),nodes=d.nodes.map(n=>({id:n.id,pool:n.accountId,dimensions:d.policy.dimensions(n),
      billingWindow:d.policy.calendar?.billingWindow}));
    const select=async x=>{await decide(x);};
    const audit=async row=>{
      if(row.finishedAt){
        // Auditing must not poll the standbys or fetch a new source reading.
        const capacity=Object.fromEntries(Object.entries(row.measurements).map(([id,m])=>
          [id,d.capacityReport(id,m.at===null?null:m)]));
        row={...row,capacity,
          watchdog:await s.get('controller:last-watchdog')??null};
        // The admission decision must never depend on appending an audit row.
        await s.put('controller:inspection-completed',row.finishedAt).catch(()=>{});
        await recordInspection(s,row).catch(error=>console.warn('inspection_history',error.name));
      }
      await s.put(lastKey,row).catch(error=>console.warn('inspection_status',error.name));
    };
    const quotaWindow={
      publicIdentity:()=>d.publicIdentity(),
      update:(key,change)=>s.transaction(async tx=>{
        const current=await tx.get(routeKey);
        if(!same(current,p.targetId,p.generation,p.migrationId)||current.phase!=='active'||await tx.get(intentKey))return {};
        const result=change(await tx.get(key));
        if(result.save)await tx.put(key,result.save);
        return result;
      }),
    };
    const quota=createLiveQuotaCutover({nodes,enabled:true,quotaWindow,
      readActive:async()=>({id:p.targetId,generation:p.generation,migrationId:p.migrationId}),
      withControlLease:f=>f(),measure:(n,options)=>d.policy.measure(n,options),quotaVerdict:d.policy.quotaVerdict,
      canPrepare:(n,active)=>canReceive(n.id,active),
      perform:select,resume:select,observe:audit});
    await quota.inspect();await s.put('controller:next-inspect',Date.now()+inspectMs);
    intent=await s.get(intentKey);
    const reclaim=!busy(job)&&d.backups&&(await s.get(backupKey))?.queue?.length&&!await s.get('controller:cleanup-error');
    return {busy:!!intent,delay:intent?50:cleaning?200:reclaim?500:inspectMs,status:intent?'selected':'checked'};
  };
  return {route,status,decide,inspect,inspectMs};
}
