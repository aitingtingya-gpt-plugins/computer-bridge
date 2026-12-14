import {createHash} from 'node:crypto';
import {oauthStorageKey} from './bridge-oauth-store.ts';
const hash=v=>createHash('sha256').update(v).digest('hex'),zero='0'.repeat(64),maxBytes=4*1024*1024;
// The coordinator has already fenced the source and validated the archive
// against the migration watermark. Rebuild only the closed standby namespace.
function* pages(buckets){
 const rows=Object.values(buckets).flat().map(row=>{
   if(row.kind==='hub'&&row.type==='hub')return {key:row.key,value:row.value};
   if(row.kind==='oauth'&&row.type==='oauth')return {key:oauthStorageKey(row.key),value:{value:row.value,expires:row.expires,metadata:row.metadata??null}};
   throw Error('unsupported sealed record');
 });
 rows.sort((a,b)=>Buffer.compare(Buffer.from(a.key),Buffer.from(b.key)));
 let data=[],size=2,last=null;
 for(const row of rows){
   if(!row.key||row.key===last||row.value===undefined)throw Error('invalid sealed key set');
   const entry=JSON.stringify(row),bytes=Buffer.byteLength(entry);if(bytes+2>maxBytes)throw Error('sealed record exceeds replica page limit');
   if(data.length&&(data.length===32||size+1+bytes>maxBytes)){yield {body:'['+data.join(',')+']',count:data.length,last};data=[];size=2;}
   size+=bytes+(data.length?1:0);data.push(entry);last=row.key;
 }
 if(data.length)yield {body:'['+data.join(',')+']',count:data.length,last};
}
export async function seedFromSeal({seal,target,after,charge}){
 const {head,alarm,digest,migrationId}=seal,id='cut-'+hash(JSON.stringify([migrationId,target.id,digest]));
 const receiver=target.pagedSnapshot;
 const io=async(operation,units,work)=>{await charge(target,operation,units);return work();};
 const role=await io('bounds',1,()=>target.syncStatus());
 if(role.phase!=='standby'||role.migrationId!==migrationId||role.targetId!==target.id||role.generation!==seal.generation||role.syncPaused)throw Error('target is not the closed migration standby');
 const packed=role.packedSnapshotVersion===1,key=packed?'pk1.'+id.slice(4):id;
 const prior=await io('snapshot_status',1,()=>receiver.status());
 if(prior&&prior.id!==key){
   if(prior.after!==after||!Number.isSafeInteger(prior.through)||prior.through>=head||typeof receiver.park!=='function')throw Error('standby upload belongs to another snapshot');
   const parked=await io('abort_snapshot',2,()=>receiver.park(prior));
   if(!parked.parked||parked.id!==prior.id||parked.rows!==prior.rows||parked.digest!==prior.digest)throw Error('prior standby upload was not parked');
 }
 const start=await io('begin_snapshot',2,()=>receiver.begin({id:key,through:head,after,alarm}));
 if(start.id!==key||start.through!==head||start.after!==after||start.alarm!==alarm||!Number.isSafeInteger(start.next)||start.next<0)throw Error('unexpected standby upload');
 let index=0,rows=0,chain=zero,last=null;
 const checkpoint=()=>{if(start.rows!==rows||start.digest!==chain||start.last!==last)throw Error('standby prefix differs from sealed archive');};
 if(start.next===0)checkpoint();
 for(const page of pages(seal.buckets)){
   const sha256=hash(page.body);chain=hash(chain+'\n'+sha256);rows+=page.count;last=page.last;
   if(index>=start.next){
     const ack=await io('write_snapshot_page',packed?3:page.count+2,()=>receiver.append({id:key,index,body:page.body,sha256}));
     if(ack.page!==sha256||ack.next!==index+1||ack.rows!==rows||ack.digest!==chain)throw Error('standby append not confirmed');
   }
   if(++index===start.next)checkpoint();
 }
 if(index<start.next)throw Error('standby prefix exceeds sealed archive');
 const a=await io('publish_snapshot',5,()=>receiver.publish({id:key,pages:index,rows,digest:chain}));
 if(a.committed!==true||a.cursor!==head)throw Error('sealed standby publication unconfirmed');
 return head;
}
