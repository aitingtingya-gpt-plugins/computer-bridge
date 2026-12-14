import {createHash} from 'node:crypto';
const initial='0'.repeat(64);
// COW page: at most 32 base keys + 32 preimages, pin and empty-range probes.
export const pinnedSnapshotReadUnits=68;
const keyOrder=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b));
const hash=body=>createHash('sha256').update(body).digest('hex');

/** Source at the requested watermark may be active or a clean standby relay.
 * The caller accounts for I/O before invoking each method. This routine never
 * picks a writer or publishes before seeing the source's final page. */
export async function transferPagedSnapshot({source,target,id,through,after,restartStale=false,pageLimit=Infinity,checkpoint,pinAlarm,versionOnly=false}){
  if(typeof id!=='string'||!id||!Number.isSafeInteger(through)||through<0)
    throw new TypeError('invalid paged snapshot transfer');
  const first=pinAlarm===undefined?await source.readSnapshotPage({through,after:null}):undefined;
  const alarm=first?first.alarm:pinAlarm;
  const valid=page=>page?.through===through&&page.alarm===alarm&&typeof page.body==='string'&&
    hash(page.body)===page.sha256&&(page.next===null||typeof page.next==='string'&&page.next.length>0);
  if(first&&!valid(first))throw Error('invalid source snapshot first page');
  if(restartStale&&(!versionOnly||!checkpoint)){
    const old=await target.status();
    if(old&&old.id!==id){
      if(old.through>=through)throw Error('refusing to replace a same-or-newer pending snapshot');
      await target.abort(old.id);
    }
  }
  const resume=await target.begin({id,through,after,alarm,...(versionOnly?{tracking:'version-1'}:{})});
  let index=resume.next,rows=resume.rows,digest=resume.digest,cursor=resume.last;
  if(!Number.isSafeInteger(index)||index<0||!Number.isSafeInteger(rows)||rows<0||!/^[a-f0-9]{64}$/.test(digest)||
     (index===0?(rows!==0||cursor!==null||digest!==initial):(!rows||typeof cursor!=='string'||!cursor)))
    throw Error('invalid target snapshot checkpoint');
  // A bounded cloud alarm may stop after scanning a page with no rows.
  // Use its scan cursor only if the receiver confirms the same committed prefix.
  if(checkpoint?.index===index&&checkpoint.digest===digest)cursor=checkpoint.scanAfter;
  let page=index===0&&cursor===null&&first?first:await source.readSnapshotPage({through,after:cursor}),count=0;
  for(;;){
    if(!valid(page))throw Error('source snapshot changed during transfer');
    const batch=JSON.parse(page.body);
    if(!Array.isArray(batch)||page.next!==null&&
       (cursor!==null&&keyOrder(page.next,cursor)<=0||
        batch.length&&keyOrder(page.next,batch.at(-1)?.key)<0))
      throw Error('source snapshot page did not advance');
    if(batch.length){
      const ack=await target.append({id,index,body:page.body,sha256:page.sha256});
      const nextDigest=hash(digest+'\n'+page.sha256);
      if(ack?.page!==page.sha256||ack.next!==index+1||ack.rows!==rows+batch.length||ack.digest!==nextDigest)
        throw Error('target snapshot acknowledgement differs');
      index++;rows+=batch.length;digest=nextDigest;resume.last=batch.at(-1).key;
    }
    if(page.next===null)break;
    cursor=page.next;
    if(++count>=pageLimit)return {pending:true,pages:index,rows,digest,checkpoint:{index,digest,scanAfter:cursor,...(versionOnly?{rows,last:resume.last}:{})}};
    page=await source.readSnapshotPage({through,after:cursor});
  }
  const published=await target.publish({id,pages:index,rows,digest});
  if(published?.committed!==true||published.cursor!==through)throw Error('snapshot publication not confirmed');
  return {cursor:through,pages:index,rows,digest};
}

class PagedTransferStopped extends Error {
  constructor(status){super(status);this.status=status;}
}
const requireUnits=(reserve,side)=>async(operation,units,work)=>{
  if(!await reserve(operation,units))throw new PagedTransferStopped(side==='source'?'source_quota':'quota');
  try{return await work();}
  catch{throw new PagedTransferStopped(side==='source'?'source_failed':'replica_failed');}
};

/**
 * Portable per-page scheduler hook. The adapter must price the named
 * operations conservatively (page scan units and COW headroom independently
 * of ordinary app writes). The reusable source pin is closed/pruned separately
 * once all recipients have consumed that window's image.
 */
export function budgetedPagedSnapshot({pinLimits,lineage,clock=Date.now}){
  if(typeof lineage!=='string'||!lineage)throw Error('paged snapshot lineage is required');
  const captureReserved=new Set(),prepared=new Map();
  const transfer=async({source,replica,after,head,windowKey,now,reserveSource,reserveTarget})=>{
    const read=requireUnits(reserveSource,'source'),write=requireUnits(reserveTarget,'target');
    const sourcePin=source.snapshotPin,target=replica.pagedSnapshot;
    if(!sourcePin||!target)return {status:'replica_failed'};
    const ready=prepared.get(JSON.stringify([source.id,windowKey]));
    const id=ready?.id??'p-'+hash(JSON.stringify([lineage,source.id,windowKey,head]));
    const targetId='r-'+hash(JSON.stringify([lineage,replica.id,head]));
    try{
      const limits=ready?.limits??pinLimits({source,head,windowKey,now});
      if(!Number.isSafeInteger(limits?.maxRows)||limits.maxRows<1||!Number.isSafeInteger(limits?.maxBytes)||limits.maxBytes<1||
         !Number.isSafeInteger(limits?.expiresAt)||!Number.isSafeInteger(limits?.readUnits)||limits.readUnits<pinnedSnapshotReadUnits)
        return {status:'source_failed'};
      if(!captureReserved.has(id)){
        if(!await reserveSource('capture_snapshot',limits.maxRows,{reservationId:'cow-capture:'+id}))return {status:'source_quota'};
        captureReserved.add(id);
      }
      const leaseMs=ready?.leaseMs??limits.expiresAt-clock();
      const pinned=ready??await read('pin_snapshot',2,()=>sourcePin.pin({id,through:head,
        maxRows:limits.maxRows,maxBytes:limits.maxBytes,expiresAt:limits.expiresAt}));
      if(pinned?.id!==id||pinned.through!==head)return {status:'source_failed'};
      const verified=await transferPagedSnapshot({
        source:{readSnapshotPage:async x=>{
          if(pinned.expiresAt-clock()<=Math.min(60_000,Math.max(1000,leaseMs/3))){
            const renewed=await read('renew_snapshot',2,()=>sourcePin.pin({id,through:head,
              maxRows:limits.maxRows,maxBytes:limits.maxBytes,expiresAt:clock()+leaseMs}));
            if(renewed?.id!==id||renewed.through!==head||renewed.maxRows!==pinned.maxRows||renewed.maxBytes!==pinned.maxBytes)
              throw new PagedTransferStopped('source_failed');
            Object.assign(pinned,renewed);
          }
          return read('read_snapshot_page',pinnedSnapshotReadUnits,async()=>{
          const result=await sourcePin.page({...x,id});
          if(!Number.isSafeInteger(result?.readUnits)||result.readUnits<1||result.readUnits>pinnedSnapshotReadUnits)
            throw Error('source does not confirm bounded snapshot reads');
          return result;
        });}},
        target:{
          status:()=>write('snapshot_status',1,()=>target.status()),
          abort:id=>write('abort_snapshot',2,()=>target.abort(id)),
          begin:x=>write('begin_snapshot',2,()=>target.begin(x)),
          append:x=>write('write_snapshot_page',JSON.parse(x.body).length+2,()=>target.append(x)),
          publish:x=>write('publish_snapshot',5,()=>target.publish(x)),
        },
        id:targetId,after,through:head,restartStale:true,
      });
      return {status:'complete',cursor:verified.cursor};
    }catch(error){return {status:error instanceof PagedTransferStopped?error.status:'replica_failed'};}
  };
  transfer.prepare=async({source,head,windowKey,now,reserveSource})=>{
    const key=JSON.stringify([source.id,windowKey]);
    if(prepared.has(key))return prepared.get(key);
    const limits=pinLimits({source,head,windowKey,now});
    if(!Number.isSafeInteger(limits?.maxRows)||limits.maxRows<1||!Number.isSafeInteger(limits?.maxBytes)||limits.maxBytes<1||
       !Number.isSafeInteger(limits?.expiresAt)||!Number.isSafeInteger(limits?.readUnits)||limits.readUnits<pinnedSnapshotReadUnits)
      return {status:'source_failed'};
    const id='p-'+hash(JSON.stringify([lineage,source.id,windowKey,'current']));
    try{
      if(!captureReserved.has(id)){
        if(!await reserveSource('capture_snapshot',limits.maxRows,{reservationId:'cow-capture:'+id}))return {status:'source_quota'};
        captureReserved.add(id);
      }
      const pinned=await requireUnits(reserveSource,'source')('pin_snapshot',2,()=>source.snapshotPin.pin({id,
        maxRows:limits.maxRows,maxBytes:limits.maxBytes,expiresAt:limits.expiresAt}));
      if(pinned?.id!==id||!Number.isSafeInteger(pinned.through)||pinned.through<0)return {status:'source_failed'};
      const image={...pinned,limits,leaseMs:limits.expiresAt-clock()};prepared.set(key,image);return image;
    }catch(error){return {status:error instanceof PagedTransferStopped?error.status:'source_failed'};}
  };
  return transfer;
}
