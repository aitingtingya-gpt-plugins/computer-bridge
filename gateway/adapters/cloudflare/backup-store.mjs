import {backupKey,createBackupPool,publishBackup,verifiedReference} from '../../failover/pool-backup.mjs';

export function cloudBackupStore(storage,d){
  const pool=createBackupPool({
    read:()=>storage.get(backupKey),peer:d.replica,space:d.policy.storage,
    fundCleanup:(target,units)=>d.quota.reserve({nodeId:target.id,pool:target.pool,
      operation:'reclaim_replica',units,windowKey:'reclamation'}),
    change:(writer,update)=>storage.transaction(async tx=>{
      const route=await tx.get('controller:route');
      if(await tx.get('controller:intent')||route&&(route.phase!=='active'||route.targetId!==writer.id||route.generation!==writer.generation))
        throw Error('backup writer changed');
      const before=await tx.get(backupKey),after=update(before);
      if(before!==after)await tx.put(backupKey,after);
      return after;
    })
  });
  // Upgrade only: adopt a specific completed batch, never a posted head or
  // a list of node contents supplied by an operator. Re-read all recipients.
  async function adopt(id){
    if(!/^daily:\d{4}-\d{2}-\d{2}$/.test(id??''))throw Error('daily receipt required');
    const job=await storage.get('history:'+id),a=await d.authority.read();
    if(job?.id!==id||job.status!=='complete'||a.migrating||a.id!==job.source||
       a.generation!==job.generation||!job.writer||job.writer.id!==a.id)
      throw Error('historical source differs');
    const {source,replicas}=await d.peers(a);
    const current=await source.inventory();
    if(current.role!=='active'||!Number.isSafeInteger(current.cursor)||current.cursor<job.head)throw Error('writer behind');
    const verified=[];
    for(const peer of replicas){
      const t=job.targets.find(v=>v.id===peer.id);
      if(t?.status!=='verified'||t.cursor!==job.head||peer.pool===source.pool)continue;
      const actual=await peer.inventory();
      if(actual.cursor!==job.head||actual.alarm!==job.manifest.alarm||actual.role!=='standby'||
          actual.pinned||actual.upload||actual.fork)continue;
      verified.push(await verifiedReference(peer,a.generation+1,job.head,'standby',job.manifest.alarm));
    }
    if(!verified.length)throw Error('no intact independent copy');
    return storage.transaction(async tx=>{
      const pointer=await tx.get('controller:route'),prior=await tx.get(backupKey),running=await tx.get('job');
      if(prior?.current?.batchId===id)return prior;
      if(prior?.current||pointer?.phase!=='active'||pointer.targetId!==a.id||pointer.generation!==a.generation||
         await tx.get('controller:intent')||['syncing','queued','retrying'].includes(running?.status))
        throw Error('backup or cluster has changed');
      const next=publishBackup(prior,{writer:a,ref:verified[0],batchId:id,now:Date.now(),
        expectedRevision:0,obsolete:verified.slice(1)});
      await tx.put(backupKey,next);
      await tx.setAlarm(Date.now()+1000);
      return next;
    });
  }
  return {...pool,adopt};
}

// Roll the minute stream in small batches. A legacy detail may never have
// been counted in a summary; 'from' separates it from newly recorded checks.
function summarize(day,row){
  day.count++;day.first=Math.min(day.first??row.startedAt,row.startedAt);
  day.last=Math.max(day.last??0,row.finishedAt??row.startedAt);
  day.results[row.status]=(day.results[row.status]??0)+1;
  if((row.status!=='unchanged'||row.candidates?.length)&&(!day.lastException||day.lastException.startedAt<row.startedAt))
    day.lastException=row;
}
export async function recordInspection(storage,row){
  await storage.transaction(async tx=>{
    const days=new Map();
    async function day(at){
      const date=new Date(at).toISOString().slice(0,10),key='controller:day:'+date;
      if(!days.has(key))days.set(key,await tx.get(key)??{date,count:0,results:{}});
      return days.get(key);
    }
    const current=await day(row.startedAt);
    current.from??=row.startedAt;
    summarize(current,row);
    const prefix='controller:check:';
    const old=await tx.list({prefix,end:prefix+(row.startedAt-86400000),limit:24});
    for(const prior of old.values()){
      const summary=await day(prior.startedAt);
      if(!summary.from||prior.startedAt<summary.from)summarize(summary,prior);
    }
    for(const [k,v] of days)await tx.put(k,v);
    for(const rec of [...old.values(),row]){
      if(rec.decision||rec.candidates?.length||rec.status==='failed'||rec.measurements?.[rec.source]?.confirmation)
        await tx.put('controller:decision:'+rec.startedAt,rec);
    }
    if(old.size)await tx.delete([...old.keys()]);
    await tx.put(prefix+row.startedAt,row);
  });
}
