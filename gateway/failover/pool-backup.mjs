// One independent published recovery point per cluster. Only the holder of
// the same lease/CAS as writer publication can replace it. Cleanup is durable
// work, never part of an application's or a replica's commit path.
export const backupKey='replication:pool-backup';
const pruneUnits=id=>id?.startsWith('pk1.')?8:32;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const same=(a,b)=>!!a&&!!b&&a.node===b.node&&a.epoch===b.epoch;
const live=(ref,writer)=>ref.node===writer.id&&ref.epoch===writer.generation;
const matches=(ref,x)=>ref.cursor===x.cursor&&ref.image===x.image&&ref.role===x.role;

export async function verifiedReference(peer,epoch,head,role='standby',alarm){
  const v=await peer.inventory();
  if(!valid(head)||v.role!==role||v.cursor!==head||alarm!==undefined&&v.alarm!==alarm||
     v.fork||v.upload||v.pinned)throw Error('backup publication not confirmed');
  return {node:peer.id,epoch,cursor:v.cursor,image:v.image,alarm:v.alarm,role};
}

function enqueue(queue,x){
  if(!queue.some(y=>same(y,x)&&x.kind===y.kind&&x.image===y.image&&x.cursor===y.cursor))queue.push(x);
}
export function publishBackup(state,{writer,ref,batchId,expectedRevision,now,obsolete=[],attempts=[]}){
  const current=state?.current;
  if(!valid(writer?.generation)||!writer.id||!valid(ref?.epoch)||!valid(ref?.cursor)||!ref.node||ref.node===writer.id||
     (ref.role==='standby'?ref.epoch!==writer.generation+1:ref.role!=='frozen'||ref.epoch!==writer.generation-1))
    throw Error('invalid independent backup');
  if(current?.batchId===batchId&&same(current,ref)&&matches(current,ref)&&
     current.writerGeneration===writer.generation)return state;
  if((state?.revision??0)!==expectedRevision||current&&(writer.generation<current.writerGeneration||ref.cursor<current.cursor))
    throw Error('stale backup publication');
  const retiring=[current,...obsolete].filter(old=>old&&!same(old,ref)&&!live(old,writer));
  // Full retirement supersedes an unfinished page sweep at this address.
  // Only the retirement path can close an abandoned staging descriptor.
  const queue=(state?.queue??[]).filter(x=>!same(x,ref)&&!live(x,writer)&&
    !(x.kind==='prune'&&retiring.some(old=>same(old,x))));
  for(const old of retiring){
    if(old.cursor>ref.cursor)throw Error('obsolete image is newer than the backup');
    enqueue(queue,{kind:'release',node:old.node,epoch:old.epoch,cursor:old.cursor,role:old.role,image:old.image});
  }
  // Publish abandoned transfer ids together with the replacement. Even a
  // formerly empty recipient can have committed private pages after a timeout.
  for(const attempt of attempts){
    if(same(attempt,ref)||live(attempt,writer))continue;
    const release=queue.find(x=>x.kind==='release'&&same(x,attempt));
    if(release)Object.assign(release,{copyKey:attempt.copyKey,through:attempt.through});
    else if(!queue.some(x=>x.kind==='discard'&&x.copyKey===attempt.copyKey))
      queue.push({kind:'discard',...attempt});
  }
  enqueue(queue,{kind:'prune',...ref});
  if(ref.role==='frozen')enqueue(queue,{kind:'prune',node:writer.id,epoch:writer.generation});
  return {...state,degraded:undefined,revision:expectedRevision+1,queue,current:{...ref,writer:writer.id,writerGeneration:writer.generation,batchId,at:now}};
}

export function orderCopies(replicas,current,epoch){
  // Preserve configured order for ties. Prefer an existing *addressable*
  // standby, never write into an earlier sealed epoch of the same machine.
  const index=replicas.findIndex(p=>current?.node===p.id&&current.epoch===epoch&&current.role==='standby');
  return index<=0?[...replicas]:[replicas[index],...replicas.slice(0,index),...replicas.slice(index+1)];
}

export async function admitStorage(source,target,{available,sourceInfo,targetInfo,kind}={}){
  const [a,b]=await Promise.all([sourceInfo??source.inventory(),targetInfo??target.inventory()]);
  const evidence={sourceBytes:a.bytes,targetBytes:b.bytes};
  if(b.role!=='standby'||b.pinned)return {...evidence,eligible:false,reason:'target_busy'};
  if(!valid(a.bytes)||!valid(b.bytes))return {...evidence,eligible:false,reason:'storage_unknown'};
  if(a.instance&&a.instance===b.instance)return {...evidence,eligible:false,reason:'shared_replica_store'};
  if(kind==='verify'&&!b.upload&&!b.fork)return {...evidence,eligible:true,required:0,reason:'existing_copy'};
  const retired=b.retiredImages?.filter(id=>id!==null&&id!==b.image)??[];
  const cleanup=()=>({...evidence,eligible:false,reason:'cleanup_required',cleanupUnits:pruneUnits(retired[0])});
  if(retired.length>=2)return cleanup();
  // Forking a delta first duplicates the local physical generation.
  const need=Math.max(a.bytes,b.cursor===null?0:b.bytes);
  const space=available?await available(target.id):{};
  if(space?.reason)return {...evidence,eligible:false,...space};
  // The previous image and the controller reserve are NOT free space.
  const limits=[b.free,b.limit===undefined?undefined:b.limit-b.bytes,space?.free].filter(Number.isFinite);
  const free=limits.length?Math.max(0,Math.min(...limits)):null;
  if(free!==null&&free<need&&retired.length)return {...cleanup(),required:need,free};
  const eligible=free===null||free>=need;
  if(space?.used!==undefined)Object.assign(evidence,{accountUsed:space.used,accountReserve:space.reserve,accountLimit:space.limit});
  return {...evidence,required:need,free,eligible,reason:eligible?'available':'insufficient_storage'};
}

export function createBackupPool({read,change,peer,space,fundCleanup,clock=Date.now}){
  const snapshot=async()=>await read()??{revision:0,queue:[]};
  // A user-requested diagnostic. A normal check must not wake idle peers.
  async function describe(writer){
    const s=await snapshot(),r=s.current;
    const view={...s,pending:s.queue?.length??0,lag:null};
    if(!r||r.node===writer?.id)return {...view,health:'no_verified_backup'};
    if(!writer?.id||writer.migrating)return {...view,health:'transition'};
    try{
      const [source,copy,capacity]=await Promise.all([
        Promise.resolve(peer(writer.id,writer.generation)).then(p=>p.inventory()),
        Promise.resolve(peer(r.node,r.epoch)).then(p=>p.inventory()),space?.(r.node)]);
      const verified=matches(r,copy)&&r.alarm===copy.alarm;
      const lag=verified&&valid(source.cursor)&&source.cursor>=r.cursor?source.cursor-r.cursor:null;
      return {...view,health:!verified?'unconfirmed':lag===null?'transition':lag?'behind':'current',
        lag,writerCursor:source.cursor,storage:{bytes:copy.bytes,limit:copy.limit,free:copy.free,
          retired:copy.retiredImages.length,moreRetired:copy.moreRetired,capacity}};
    }catch{return {...view,health:'unavailable'};}
  }
  async function start(job,replicas){
    const {current,revision}=await snapshot();
    job.backupRevision=revision;
    return orderCopies(replicas,current,job.generation+1);
  }
  async function publish(job,target){
    const writer={id:job.source,generation:job.generation};
    const ref=await verifiedReference(target,job.generation+1,job.head,'standby',job.manifest?job.manifest.alarm:job.pin?.alarm);
    // A lost transaction receipt may follow a successful CAS. Read the
    // portfolio before considering any other target or issuing another CAS.
    const attempts=(job.targets??[]).filter(t=>t.id!==target.id&&t.copyKey).map(t=>({
      node:t.id,epoch:job.generation+1,copyKey:t.copyKey,through:job.head}));
    let saved;
    try{
      saved=await change(writer,s=>publishBackup(s,{ref,batchId:job.id,writer,attempts,now:clock(),expectedRevision:job.backupRevision}));
    }catch(error){
      saved=await snapshot();
      const r=saved.current;
      if(!same(r,ref)||r.batchId!==job.id||!matches(r,ref)||r.alarm!==ref.alarm)throw error;
    }
    job.backup=await confirm(saved.current,writer);
  }
  async function confirm(ref,writer){
    const {current}=await snapshot();
    if(!same(current,ref)||!matches(current,ref)||current.batchId!==ref.batchId||
       current.alarm!==ref.alarm||ref.node===writer.id||current.writer!==writer.id||
       current.writerGeneration!==writer.generation)throw Error('published backup record differs');
    const physical=await verifiedReference(await peer(ref.node,ref.epoch),ref.epoch,ref.cursor,ref.role,ref.alarm);
    if(!matches(current,physical))throw Error('published backup image differs');
    return current;
  }
  // Online space recovery is limited to retired physical images at the
  // candidate address. Never abort a live upload or free a published base.
  async function reclaim(writer,target){
    const {current,revision}=await snapshot();
    const info=await target.inventory();
    if(info.role!=='standby'||info.pinned||info.fork||info.upload||target.id===writer.id)
      return {reason:'target_busy'};
    const id=info.retiredImages.find(x=>x!==null&&x!==info.image);
    if(!id)return {done:true};
    if(current?.node===target.id&&current.epoch===writer.generation+1&&
       (!matches(current,info)||current.image===id))return {reason:'publication_pending'};
    if(current)await confirm(current,writer);
    if(fundCleanup&&!await fundCleanup(target,pruneUnits(id)))return {reason:'cleanup_budget_unavailable'};
    if((await snapshot()).revision!==revision)throw Error('backup changed during reclamation');
    const result=await target.pruneRetired({image:info.image,id});
    return {id,done:result.done,reclaimed:result.deleted};
  }
  async function handoff(job,writer,previous){
    const state=await snapshot();
    if(state.current?.writerGeneration===writer.generation&&state.current.writer===writer.id)return state.current;
    if(job.backupRevision===undefined||state.current?.node!==writer.id||
       state.current.epoch!==writer.generation||state.current.batchId!==job.id)return null;
    const ref=await verifiedReference(previous,job.generation,job.head,'frozen',job.manifest.alarm);
    const published=await change(writer,s=>publishBackup(s,{writer,ref,batchId:job.id,expectedRevision:state.revision,now:clock()}));
    return published.current;
  }
  async function maintain(writer){
    const state=await snapshot(), ref=state.current, item=state.queue?.[0];
    if(!item||!ref||ref.writer!==writer.id||ref.writerGeneration!==writer.generation)return false;
    let done=false,reclaimed=0;
    const target=await peer(item.node,item.epoch);
    const info=await target.inventory();
    if(info.pinned)return false;
    // Only sweep a currently confirmed generation. A replacement whose
    // publication reply is still outstanding keeps its predecessor intact.
    if(same(ref,item)&&!matches(ref,info))throw Error('backup publication is still pending');
    const approve=async units=>{
      if(fundCleanup&&!await fundCleanup(target,units))throw Error('cleanup budget unavailable');
    };
    const owns=id=>!!item.copyKey&&['d-','pk1.','delta-'].some(prefix=>id===prefix+item.copyKey);
    const copied=owns(info.image)&&info.role==='standby'&&info.cursor===item.through&&info.cursor<=ref.cursor;
    if(info.upload||info.fork){
      const staging=info.upload??info.fork;
      const allowed=item.kind==='release'?matches(item,info):
        item.kind==='discard'&&info.role==='standby'&&owns(staging.id)&&staging.through===item.through;
      if(!allowed||live(item,writer)||same(item,ref)||!valid(staging.through)||staging.through>ref.cursor)return false;
      await verifiedReference(await peer(ref.node,ref.epoch),ref.epoch,ref.cursor,ref.role,ref.alarm);
      await approve(2);
      if(info.upload)await target.pagedSnapshot.abort(staging.id);
      else await target.cancelFork(staging.id);
      return {pending:true,done:false,reclaimed:0};
    }
    if(item.kind==='discard'&&!copied){
      const id=info.retiredImages.find(owns);
      if(live(item,writer)||same(item,ref)||info.role!=='standby'||item.through>ref.cursor)return false;
      if(!id)done=true;
      else{
        await verifiedReference(await peer(ref.node,ref.epoch),ref.epoch,ref.cursor,ref.role,ref.alarm);
        await approve(pruneUnits(id));
        const result=await target.pruneRetired({image:info.image,id});
        done=result.done;reclaimed=result.deleted;
      }
    }else if(info.parkedImage){
      if(info.parkedImage.through>ref.cursor)return false;
      await verifiedReference(await peer(ref.node,ref.epoch),ref.epoch,ref.cursor,ref.role,ref.alarm);
      await approve(2);
      const ack=await target.retireParked({...info.parkedImage,image:info.image,confirmed:ref.cursor});
      if(!ack.retired)throw Error('parked prefix not retired');
      return {pending:true,done:false,reclaimed:0};
    }else if(item.kind==='release'||copied){
      const expected=copied?{...item,role:info.role,cursor:info.cursor,image:info.image}:item;
      if(live(item,writer)||same(item,ref)||ref.cursor<expected.cursor)throw Error('cleanup still referenced');
      // Confirm the retained copy before destroying any other address.
      const backup=await peer(ref.node,ref.epoch);
      await verifiedReference(backup,ref.epoch,ref.cursor,ref.role,ref.alarm);
      await approve(64);
      const r=await target.releaseReplica({writer,backup:ref,expected});
      done=r.released===true;
    }else{
      if(!info.retiredImages.length)done=true;
      else{
        await approve(pruneUnits(info.retiredImages[0]));
        const result=await target.pruneRetired({image:info.image,id:info.retiredImages[0]});
        reclaimed=result.deleted;
        done=result.done&&info.retiredImages.length===1&&!info.moreRetired;
      }
    }
    // Repeating the last slice after a lost acknowledgement is safe. Do not
    // reinsert work if a newer publication already replaced this queue.
    if(done)await change(writer,s=>s?.revision===state.revision&&same(s.queue[0],item)&&
      s.queue[0].kind===item.kind?{...s,queue:s.queue.slice(1),lastCleanup:{at:clock(),node:item.node,epoch:item.epoch,kind:item.kind}}:s);
    return {pending:!done||state.queue.length>1,done,reclaimed};
  }
  // Manual snapshots and initial installation use the same portfolio as the
  // dated clock. A quote is only a preview, never a debit on the sender.
  async function choose(job,source,replicas,preview){
    const ordered=await start(job,replicas);
    const t=clock(), skipped=[];
    job.selection??={};
    for(const candidate of ordered){
      const prev=job.selection[candidate.id];
      if(prev?.next>t){skipped.push(prev.next);continue;}
      if(candidate.pool===source.pool)continue;
      let status,reason,retryAfterMs;
      try{
        const targetInfo=await candidate.inventory();
        const spaceResult=await admitStorage(source,candidate,{targetInfo,available:space});
        job.selection[candidate.id]={at:t,space:spaceResult};
        if(!spaceResult.eligible){
          reason=spaceResult.reason;retryAfterMs=spaceResult.retryAfterMs;
          status=reason==='storage_unknown'?'unknown':['credentials','configuration'].includes(reason)?'error':'insufficient';
        }else if(preview){
          const result=await preview({from:source.id,to:candidate.id,sourcePool:source.pool,targetPool:candidate.pool,
            windowKey:job.windowKey,cursor:targetInfo.cursor,head:job.head??(await source.getBounds()).head},{checkOnly:true});
          ({status,reason,retryAfterMs}=result);
        }else status='available';
      }catch(e){
        status=e.status===401||e.status===403?'error':'unknown';reason=e.code??'storage_unknown';
      }
      const receipt=job.selection[candidate.id]??={at:t};
      Object.assign(receipt,{status,reason});
      if(status==='available'){
        delete job.wakeAt;return candidate;
      }
      if(status==='unknown'){
        const attempt=receipt.attempt=(prev?.attempt??0)+1;
        receipt.next=t+Math.max([30000,60000,120000,300000][Math.min(attempt-1,3)],retryAfterMs??0);
        skipped.push(receipt.next);
      }
    }
    if(skipped.length){job.wakeAt=Math.min(...skipped);return null;}
    delete job.wakeAt;job.status='partial';job.error='no_eligible_backup';return null;
  }
  return {snapshot,describe,start,choose,publish,handoff,confirm,reclaim,maintain,space,admit:(a,b,info)=>admitStorage(a,b,{available:space,...info})};
}
