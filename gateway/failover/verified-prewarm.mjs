// A pinned manual baseline is published to one independently verified standby.
// This job never pauses, promotes, or writes to the serving business namespace.
import {createHash} from 'node:crypto';
import {bridgeRecordOwner} from './bridge-snapshot-partition.mjs';
import {isOAuthStorageKey,oauthStoragePrefix} from './bridge-oauth-store.ts';
import {pinnedSnapshotReadUnits} from './transfer-paged-snapshot.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const zero='0'.repeat(64);
const stream=()=>({after:null,last:null,rows:0,bytes:0,digest:zero,pages:0,oauth:{rows:0,digest:zero},modules:{accounts:0,devices:0,chat:0,remote:0,unmapped:0}});
const positive=n=>Number.isSafeInteger(n)&&n>=0;
const fault=code=>Object.assign(Error(code),{code});
function consumeVersion(state,page,head,alarm){
  if(page.through!==head||page.alarm!==alarm)throw fault('source_version_changed');
  const rows=JSON.parse(page.body);
  // Inventory only external identity records during the original transfer. No second scan.
  const oauth={...state.oauth};
  for(const row of rows)if(isOAuthStorageKey(row.key)){
    const v=row.value;oauth.digest=hash(JSON.stringify([oauth.digest,row.key.slice(oauthStoragePrefix.length),v.value,v.expires,v.metadata]));oauth.rows++;
  }
  return {next:{...state,after:page.next,pages:state.pages+1,rows:state.rows+rows.length,oauth},count:rows.length};
}
function consume(state,page,head,alarm){
  if(!page||page.through!==head||page.alarm!==alarm||typeof page.body!=='string'||hash(page.body)!==page.sha256||
    !positive(page.readUnits)||page.readUnits<1||page.readUnits>pinnedSnapshotReadUnits)throw fault('invalid_bounded_image_page');
  const rows=JSON.parse(page.body);
  if(!Array.isArray(rows)||rows.length>32)throw fault('invalid_image_rows');
  const next={...state,after:page.next,pages:state.pages+1,modules:{...state.modules},oauth:{...state.oauth}};
  const less=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))<0;
  for(const row of rows){
    if(typeof row.key!=='string'||!row.key||!Object.hasOwn(row,'value')||next.last!==null&&!less(next.last,row.key))throw fault('nonmonotone_image');
    const owner=isOAuthStorageKey(row.key)?'accounts':bridgeRecordOwner({kind:'hub',key:row.key,value:row.value});
    next.modules[owner==='shared-runtime'?'remote':owner??'unmapped']++;
    if(isOAuthStorageKey(row.key)){
      const v=row.value;next.oauth.digest=hash(JSON.stringify([next.oauth.digest,row.key.slice(oauthStoragePrefix.length),v.value,v.expires,v.metadata]));
      next.oauth.rows++;
    }
    const record=JSON.stringify([row.key,row.value]);next.digest=hash(next.digest+'\n'+record);next.last=row.key;next.rows++;next.bytes+=Buffer.byteLength(record);
  }
  if(page.next!==null&&(typeof page.next!=='string'||!page.next||state.after!==null&&!less(state.after,page.next)||
    next.last!==null&&less(page.next,next.last)))throw fault('nonmonotone_scan');
  return {next,count:rows.length};
}
const imageId=(j,node,which)=>which+'-'+hash(JSON.stringify([j.id,j.source,j.generation,node]));
const verified=(src,dst)=>src.rows===dst.rows&&src.bytes===dst.bytes&&src.digest===dst.digest;
const proof=s=>({rows:s.rows,bytes:s.bytes,digest:s.digest,pages:s.pages,modules:s.modules,alarm:s.alarm,oauth:s.oauth});
export async function advancePrewarm(j,d){
 const version=j.copyProtocol==='version-1';
 const now=d.clock??Date.now;
 const day=()=>new Date(now()).toISOString().slice(0,10);
 const billing=()=>{if(day()!==j.billingDay)throw fault('billing_window_ended');};
 billing();
 const {source,replicas:available}=await d.peers({id:j.expectedSource,generation:j.expectedGeneration});
 let replicas=available;
 if(d.backups){
   if(!j.source){
     const writer=await source.syncStatus();
     if(writer.phase!=='active'||writer.epoch!==j.expectedGeneration||writer.syncPaused||writer.freezeRequested)
       throw fault('peer_role_does_not_match');
     j.generation=j.expectedGeneration;
     const selected=await d.backups.choose(j,source,available.filter(p=>!j.recovery||j.recovery.uploads?.[p.id]),d.reserveTransferResult);
     if(!selected)return;
     replicas=[selected];
   }else replicas=available.filter(p=>j.targets.some(t=>t.id===p.id));
 }
 const peer=id=>replicas.find(x=>x.id===id);
 const io=async(p,op,units,fn)=>{
   billing();if(version)return fn();
   const id=crypto.randomUUID(),at=now();
   const r={id,at,batchId:j.id,nodeId:p.id,pool:p.pool,operation:op,units,billingDay:j.billingDay};
   if(!await d.quota.reserve({windowKey:j.windowKey,nodeId:p.id,pool:p.pool,operation:op,units,reservationId:id})){
     await d.recordIo({...r,state:'quota_denied'});throw fault('quota');
   }
   await d.recordIo({...r,state:'outcome_unknown'});billing();
   try{const v=await fn();await d.recordIo({...r,state:'acknowledged',finishedAt:now()});return v;}
   catch(e){if(Number.isInteger(e.status))await d.recordIo({...r,state:'rejected',httpStatus:e.status,finishedAt:now()});throw e;}
 };
 const authority=async()=>{
   const r=await d.prewarmRoute();
   if(r.targetId!==j.expectedSource||r.generation!==j.expectedGeneration||r.phase!==null&&r.phase!=='active')
     throw fault('writer_does_not_match');
   const roles=[];
   for(const p of [source,...replicas]){
     const v=await io(p,'bounds',1,()=>p.syncStatus()),main=p.id===source.id;
     const epoch=j.expectedGeneration+(main?0:1);
     if(v.phase!==(main?'active':'standby')||v.epoch!==epoch&&(main||v.epoch!==-1)||
        v.syncPaused||v.freezeRequested||!main&&(v.migrationId||v.targetId))throw fault('peer_role_does_not_match');
     roles.push({id:p.id,addressEpoch:epoch,role:v.phase,gateEpoch:v.epoch,packed:v.packedSnapshotVersion===1,grouped:v.packedSnapshotVersion===1&&v.packedAppendRows===128,
       pageReadUnits:v.pinnedPageReadLimit===pinnedSnapshotReadUnits?pinnedSnapshotReadUnits:d.pinLimits.readUnits});
   }
   return {publicRoute:r,roles,at:now()};
 };
 if(!j.source){
   j.preflight=await authority();
   j.source=source.id;j.generation=j.expectedGeneration;j.targets=replicas.map(p=>({id:p.id,status:'inspect'}));
   j.manifest=stream();j.copy={pages:0,rows:0,digest:zero};j.stage='inspect';return;
 }
 const pin=async(p,which,head)=>{
   const id=imageId(j,p.id,which),{maxBytes,maxRows,ttlMs}=d.pinLimits;
   // The per-pin capacity reservation is for the entire pin lifetime, not per renewal.
   // A standby has no concurrent business writer; it still uses the bounded reader.
   const rows=which==='source'?(j.sourceCaptureRows??maxRows):1,bytes=which==='source'?maxBytes:4096;
   billing();
   if(!version&&!await d.quota.reserve({windowKey:j.windowKey,nodeId:p.id,pool:p.pool,operation:'capture_snapshot',units:rows,reservationId:'cow-capture:'+id}))throw fault('quota');
   const lease=await io(p,'pin_snapshot',2,()=>p.snapshotPin.pin({id,...(head===undefined?{}:{through:head}),maxRows:rows,maxBytes:bytes,expiresAt:now()+ttlMs}));
   if(lease.id!==id||!positive(lease.through)||head!==undefined&&head!==lease.through||lease.alarm!==null&&!positive(lease.alarm))throw fault('pin_receipt_differs');
   return {id,head:lease.through,alarm:lease.alarm,expiresAt:lease.expiresAt,maxRows:rows,maxBytes:bytes};
 };
 const read=async(p,lease,cursor)=>{
   if(lease.expiresAt-now()<Math.max(1000,d.pinLimits.ttlMs/3)){
     const v=await io(p,'renew_snapshot',2,()=>p.snapshotPin.pin({id:lease.id,through:lease.head,maxRows:lease.maxRows,maxBytes:lease.maxBytes,expiresAt:now()+d.pinLimits.ttlMs}));
     if(v.id!==lease.id||v.through!==lease.head||v.alarm!==lease.alarm)throw fault('pin_renewal_differs');
     lease.expiresAt=v.expiresAt;
   }
   return io(p,'read_snapshot_page',j.preflight.roles.find(r=>r.id===p.id).pageReadUnits,()=>p.snapshotPin.page({id:lease.id,through:lease.head,after:cursor}));
 };
 const fail=(t,e)=>{t.status=e.code==='quota'||e.status===429?'quota':'failed';t.error=e.code||'peer_operation_unconfirmed';};
 if(j.stage==='inspect'){
   // Read the receiving descriptors before charging for a COW pin or transfer.
   // An unrelated unfinished generation is evidence, not disposable scratch.
   const t=j.targets.find(t=>t.status==='inspect');
   if(!t){
     if(j.targets.some(t=>t.status==='prepare'))j.stage='pin';
     else {j.stage='finished';j.status='partial';j.result={source:j.source,generation:j.generation,pin:null,
       sourceManifest:null,preflight:j.preflight,targets:j.targets.map(t=>({id:t.id,state:t.status,error:t.error,pending:t.pending}))};}
     return;
   }
   const p=peer(t.id);t.packed=j.preflight.roles.some(r=>r.id===p.id&&r.packed===true);
   t.image=t.packed?'pk1.'+hash(JSON.stringify([j.id,j.source,j.generation,p.id])):imageId(j,p.id,'image');
   try{
     const old=await io(p,'snapshot_status',1,()=>p.pagedSnapshot.status());
     const prev=j.recovery?.uploads?.[t.id];
     if(old&&prev&&old.id===prev.id&&old.through===prev.through&&old.rows===prev.rows&&old.next===prev.pages&&old.digest===prev.digest&&
       old.after===prev.after&&await io(p,'cursor',1,()=>p.getCursor())===old.after){
       t.toPark=old; // Keep the old checkpoint until the source has pinned the new image.
     }else if(old&&old.id!==t.image){
       t.pending={through:old.through,rows:old.rows,pages:old.next,digest:old.digest};
       throw fault('unrelated_pending_generation');
     }
     t.status='prepare';
   }catch(e){fail(t,e);}
   return;
 }
 if(j.stage==='pin'){
   // Persist the funded physical limit before booking the stable reservation ID.
   if(!version&&d.sourceCaptureRows&&j.sourceCaptureRows===undefined){
     const rows=await d.sourceCaptureRows(j.source);if(!Number.isSafeInteger(rows)||rows<1||rows>d.pinLimits.maxRows)throw fault('quota');
     j.sourceCaptureRows=rows;return;
   }
   j.pin=await pin(source,'source');j.head=j.pin.head;j.manifest.alarm=j.pin.alarm;j.stage='prepare';return;
 }
 if(j.stage==='prepare'){
   const t=j.targets.find(t=>t.status==='prepare');
   if(!t){j.stage='stream';return;}
   const p=peer(t.id);
   try{
     t.cursor=await io(p,'cursor',1,()=>p.getCursor());
     if(t.cursor!==null&&(!positive(t.cursor)||t.cursor>j.head))throw fault('destination_ahead');
     if(!await d.reserveTransfer({windowKey:j.windowKey,from:source.id,to:p.id,head:j.head,sourcePool:source.pool,targetPool:p.pool,
       cursor:t.cursor,reservationId:'prewarm-transfer:'+t.image}))throw fault('quota');
     if(t.toPark){
       const old=t.toPark,a=await io(p,'abort_snapshot',2,()=>p.pagedSnapshot.park(old));
       if(!a?.parked||a.id!==old.id||a.rows!==old.rows||a.digest!==old.digest)throw fault('parking_not_acknowledged');
       t.parked={id:old.id,through:old.through,rows:old.rows,digest:old.digest};delete t.toPark;return;
     }
     const old=version?null:await io(p,'snapshot_status',1,()=>p.pagedSnapshot.status());
     if(old&&old.id!==t.image)throw fault('unrelated_pending_generation');
     const opened=await io(p,'begin_snapshot',2,()=>p.pagedSnapshot.begin({id:t.image,through:j.head,after:t.cursor,alarm:j.pin.alarm,...(version?{tracking:'version-1'}:{})}));
     if(opened.id!==t.image||opened.through!==j.head||opened.next!==0||opened.rows!==0||opened.digest!==zero)throw fault('unexpected_destination_checkpoint');
     t.status='copying';
   }catch(e){fail(t,e);}
   return;
 }
 if(j.stage==='stream'){
   if(!j.targets.some(t=>t.status==='copying')){j.stage='cleanup';return;}
   const receivers=j.targets.filter(t=>t.status==='copying'),grouped=j.grouped??=receivers.every(t=>t.packed&&j.preflight.roles.find(r=>r.id===t.id)?.grouped);
   let next=j.manifest,count=0,size=2;
   const bodies=[];
   for(let i=0;i<(grouped?4:1);i++){
     const page=await read(source,j.pin,next.after),candidate=(version?consumeVersion:consume)(next,page,j.head,j.pin.alarm);
     const inner=candidate.count?page.body.slice(1,-1):'',bytes=Buffer.byteLength(inner)+(count&&candidate.count?1:0);
     if(i&&size+bytes>4*1024*1024)break; // this page is reread, and priced, from the durable scan position
     next=candidate.next;count+=candidate.count;size+=bytes;
     if(inner)bodies.push(inner);
     if(next.after===null||size>=3*1024*1024)break;
   }
   const body='['+bodies.join(',')+']',pageHash=hash(body);
   if(count){
     const dig=hash(j.copy.digest+'\n'+pageHash),index=j.copy.pages;
     for(const t of j.targets.filter(t=>t.status==='copying')){
       const p=peer(t.id);
       try{
         // Charge for each physical block, one receipt and the descriptor.
         const ack=await io(p,'write_snapshot_page',t.packed?Math.ceil(count/32)+2:count+2,()=>p.pagedSnapshot.append({id:t.image,index,body,sha256:pageHash}));
         if(ack.page!==pageHash||ack.next!==index+1||ack.rows!==next.rows||ack.digest!==dig)throw fault('destination_page_mismatch');
         t.pages=ack.next;t.rows=ack.rows;t.prefixDigest=ack.digest;
       }catch(e){
         // No response may mean the write committed. Replay this same numbered page
         // from the previous controller checkpoint; the receiver returns its last ack.
         if(version&&(!e.status||e.status>=500)&&!e.code&&(t.retries??0)<2){t.retries=(t.retries??0)+1;return;}
         if(version)t.interrupted={through:j.head,scanAfter:j.manifest.after,next:index,rows:j.copy.rows,digest:j.copy.digest};
         fail(t,e);
       }
     }
     for(const t of receivers)delete t.retries;
     j.copy={pages:index+1,rows:next.rows,digest:dig};
   }
   j.manifest=next;
   if(next.after===null){j.manifest.verifiedAt=now();j.stage='publish';
     if(!version&&next.modules.unmapped){for(const t of j.targets.filter(t=>t.status==='copying'))fail(t,fault('unmapped_business_records'));j.stage='cleanup';}}return;
 }
 if(j.stage==='publish'){
   const t=j.targets.find(t=>t.status==='copying');
   if(!t){j.stage=version?'cleanup':'verify';return;}
   const p=peer(t.id);
   try{
     const ack=await io(p,'publish_snapshot',5,()=>p.pagedSnapshot.publish({id:t.image,...j.copy}));
     if(!ack.committed||ack.cursor!==j.head)throw fault('destination_publication_unconfirmed');
     t.published=true;t.cursor=ack.cursor;
     if(version){t.status='published';t.verifiedAt=now();}
     else {t.status='verify-pin';t.manifest=stream();}
   }catch(e){
     // Publication is idempotent on this exact generation and page manifest.
     if((!e.status||e.status>=500)&&!e.code&&(t.publishRetries??0)<2){t.publishRetries=(t.publishRetries??0)+1;return;}
     fail(t,e);
   }return;
 }
 if(j.stage==='verify-authority'){
   j.verificationPreflight=await authority();
   for(const t of j.targets){if(await io(peer(t.id),'cursor',1,()=>peer(t.id).getCursor())!==j.head)throw fault('published_cursor_changed');t.manifest=stream();}
   j.stage='verify';return;
 }
 if(j.stage==='verify'){
   const t=j.targets.find(t=>['verify-pin','reading'].includes(t.status));
   if(!t){j.stage='cleanup';return;}
   const p=peer(t.id);
   try{
     if(t.status==='verify-pin'){
       t.pin=await pin(p,j.verificationRound?'verify-'+j.verificationRound:'verify',j.head);if(t.pin.alarm!==j.pin.alarm)throw fault('destination_alarm_differs');
       t.manifest.alarm=t.pin.alarm;t.status='reading';return;
     }
     const pg=await read(p,t.pin,t.manifest.after),{next}=consume(t.manifest,pg,j.head,j.pin.alarm);
     t.manifest=next;
     if(pg.next===null){
       if(!verified(j.manifest,next))throw fault('destination_content_differs');
       t.status='verified';t.verifiedAt=next.verifiedAt=now();
     }
   }catch(e){fail(t,e);if(e.code==='quota')t.verificationDeniedDay=j.billingDay;}return;
 }
 if(j.stage==='cleanup'){
   for(const t of [{id:source.id,pin:j.pin},...j.targets]){
     if(!t.pin||t.pin.closed)continue;
     const p=t.id===source.id?source:peer(t.id);
     const r=await io(p,'renew_snapshot',2,()=>p.snapshotPin.close(t.pin.id));if(!r.closed)throw fault('pin_close_unconfirmed');
     t.pin.closed=true;return;
   }
   for(const t of [{id:source.id,pin:j.pin},...j.targets]){
     if(!t.pin?.closed||t.pin.pruned)continue;
     const p=t.id===source.id?source:peer(t.id);
     const r=await io(p,'write_snapshot_page',66,()=>p.snapshotPin.prune(t.pin.id));
     t.pin.pruned=r.done===true;return;
   }
   for(const t of j.targets){
     if(!t.image||t.published||t.cleaned)continue;
     // Compact candidates are already isolated from the active pointer. Keep
     // an acknowledged prefix on budget exhaustion or failed classification;
     // it remains an incomplete upload at exactly this head, never a baseline.
     if(t.packed){t.retained=true;t.cleaned=true;return;}
     const p=peer(t.id),old=await io(p,'snapshot_status',1,()=>p.pagedSnapshot.status());
     if(old?.id===t.image)await io(p,'abort_snapshot',2,()=>p.pagedSnapshot.abort(t.image));
     else if(!t.abortStarted){t.cleaned=true;return;}
     t.abortStarted=true;
     const gc=await io(p,'write_snapshot_page',66,()=>p.pagedSnapshot.prune(t.image));
     t.cleaned=gc.done===true;return;
   }
   // A rejected copy has no authority to grant. Recording partial failure must
   // not require another paid probe against the very pool that rejected it.
   if(d.backups&&j.targets.length===1&&j.targets[0].status===(version?'published':'verified')){
     await authority();
     await d.backups.publish(j,peer(j.targets[0].id));
   }
   if(version){
     j.stage='finished';j.status=j.targets.length&&j.targets.every(t=>t.status==='published')?'complete':'partial';
     j.result={protocol:'version-1',source:j.source,generation:j.generation,pin:j.pin.id,through:j.head,alarm:j.pin.alarm,
       copied:{rows:j.manifest.rows,oauth:j.manifest.oauth},targets:j.targets.map(t=>({id:t.id,state:t.status,cursor:t.cursor??null,
         ...(t.retained?{retainedUpload:{id:t.image,through:j.head,pages:t.pages??0,rows:t.rows??0,digest:t.prefixDigest??zero}}:{}),
         ...(t.error?{error:t.error}:{})}))};return;
   }
   j.finalRoles=j.targets.some(t=>t.status==='verified')?await authority():null;
   j.stage='finished';j.status=j.targets.length&&j.targets.every(t=>t.status==='verified')?'complete':'partial';
   j.result={source:j.source,generation:j.generation,pin:j.pin.id,through:j.head,alarm:j.pin.alarm,sourceManifest:proof(j.manifest),preflight:j.preflight,finalRoles:j.finalRoles,
     targets:j.targets.map(t=>({id:t.id,state:t.status,cursor:t.cursor??null,verifiedAt:t.verifiedAt??null,manifest:t.manifest&&proof(t.manifest),
       ...(t.retained?{retainedUpload:{id:t.image,through:j.head,pages:t.pages,rows:t.rows,digest:t.prefixDigest}}:{}),
       ...(t.error?{error:t.error}:{})}))};
 }
}
