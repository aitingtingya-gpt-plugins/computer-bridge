import {manifestSlice} from './business-manifest';
import type {cowReplicaSnapshot} from './cow-replica-snapshot';
/** Resumable journal transport between Bridge stores. */
import {boundedSnapshotList,pageDigest,pagedSnapshotReceiver,snapshotPageLimits,isPagedReplicaControlKey,generationStore} from './paged-replica-snapshot';
import type {KeyStore,Store} from '../src/runtime';
import {JOURNAL_HEAD,JOURNAL_FLOOR,JOURNAL_ROOT,journalCommitKey,retainedCommits, type JournalCommit,type JournalMutation} from './bridge-atomic-journal';

type SnapshotRow={key:string;value:unknown};
type Snapshot={cursor:number;rows:SnapshotRow[];alarm:number|null;sha256:string};
type Bounds={head:number;retainedAfter:number};
type Batch={through:number;changes:JournalCommit[]};
type ReplicaRole='active'|'standby'|'frozen'|'blocked';
type Options={
  role:(tx:KeyStore)=>ReplicaRole|Promise<ReplicaRole>;
  readNativeAlarm?:(tx:KeyStore)=>number|null|Promise<number|null>;
  isControlKey?:(key:string)=>boolean;
  space?:()=>{bytes:number;free?:number;limit?:number;instance?:string};
  release?:(tx:KeyStore,expected:{role:string;epoch:number;image:string|null;cursor:number;node:string})=>Promise<boolean>;
  afterRelease?:()=>Promise<void>;
  paged?:{raw:Store;generation:ReturnType<typeof generationStore>};
  cow?:ReturnType<typeof cowReplicaSnapshot>;
};
const replicaAlarm=JOURNAL_ROOT+'replica-alarm';
const maxPage=64,maxRequestBytes=32*1024*1024;
const isCursor=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const bodyLength=(s:string)=>new TextEncoder().encode(s).byteLength;
const sha256=async(input:string)=>Array.from(
  new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))),x=>x.toString(16).padStart(2,'0')
).join('');
const respond=(x:unknown,status=200)=>Response.json(x,{status});

export function businessReplica(storage:Store, options:Options){
  const business=(key:unknown):key is string=>typeof key==='string'&&Boolean(key)&&
    !key.startsWith(JOURNAL_ROOT)&&!isPagedReplicaControlKey(key)&&key!=='runtime:alarm'&&!options.isControlKey?.(key);
  const read=async(tx:KeyStore)=>{
    const role=await options.role(tx);
    const cursor=await tx.get<number>(JOURNAL_HEAD)??null;
    if(role==='blocked')throw Error('business replication is blocked');
    return {role,cursor:role==='active'||role==='frozen'?(cursor??0):cursor};
  };
  const bounds=async(tx:KeyStore):Promise<Bounds>=>{
    const {cursor}=await read(tx);
    if(cursor===null)throw Error('unseeded replica cannot serve as source');
    return {head:cursor,retainedAfter:await tx.get<number>(JOURNAL_FLOOR)??0};
  };
  async function* keys(tx:KeyStore){
    let startAfter:string|undefined;
    for(;;){
      const part=await tx.list({prefix:'',startAfter,limit:maxPage});
      for(const item of part)yield item;
      if(part.size<maxPage)return;
      const next=Array.from(part.keys()).at(-1);
      if(!next||next===startAfter)throw Error('business snapshot pagination stalled');
      startAfter=next;
    }
  }
  const version=()=>storage.transaction(async tx=>{
    const {role,cursor}=await read(tx);
    return {cursor,alarm:role==='standby'?await tx.get<number>(replicaAlarm)??null:await options.readNativeAlarm?.(tx)??null};
  });
  const sealAlarm=({through,alarm}:{through:number;alarm:number|null})=>storage.transaction(async tx=>{
    const current=await read(tx);
    if(!isCursor(through)||current.role!=='standby'||current.cursor!==through||alarm!==null&&!isCursor(alarm))
      throw Error('standby version differs');
    if((await tx.get<number>(replicaAlarm)??null)!==alarm){
      if(alarm===null)await tx.delete(replicaAlarm);else await tx.put(replicaAlarm,alarm);
    }
    return {cursor:through,alarm};
  });
  const snapshotShape=(s:Omit<Snapshot,'sha256'>)=>JSON.stringify([s.cursor,s.alarm,s.rows]);
  const cursor=()=>storage.transaction(async tx=>(await read(tx)).cursor);
  const snapshot=async(through:number):Promise<Snapshot>=>{
    const value=await storage.transaction(async tx=>{
      const {role,cursor}=await read(tx);
      if(cursor===null||through!==cursor)throw Error('snapshot watermark moved');
      const alarm=role==='standby'?await tx.get<number>(replicaAlarm)??null:
        await options.readNativeAlarm?.(tx)??null;
      const rows:SnapshotRow[]=[];
      let bytes=0;
      for await(const [key,value] of keys(tx))if(business(key)){
        bytes+=bodyLength(JSON.stringify({key,value}));
        if(bytes>maxRequestBytes-maxPage*100)throw Error('snapshot exceeds in-band transport ceiling');
        rows.push({key,value});
      }
      return {cursor,rows,alarm};
    });
    return {...value,sha256:await sha256(snapshotShape(value))};
  };
  const readSnapshotPage=({through,after,bounded,rowLimit}:{through:number;after?:string|null;bounded?:boolean;rowLimit?:number})=>
    storage.transaction(async tx=>{
      const {role,cursor}=await read(tx);
      if(!isCursor(through)||cursor!==through||after!==undefined&&after!==null&&typeof after!=='string')
        throw Error('paged snapshot watermark moved or page cursor is invalid');
      const alarm=role==='standby'?await tx.get<number>(replicaAlarm)??null:
        await options.readNativeAlarm?.(tx)??null;
      const rows:SnapshotRow[]=[];
      let bytes=2,startAfter=after??undefined;
      if(bounded){
        // A long prefix of journal or retired shadow keys must yield a cursor
        // even if it contains no business rows. Never fill the page by scanning
        // an unbounded number of physical rows in a single DO call.
        const physical=options.cow?.unwrap(tx)??tx;
        // A packed receiver can commit four blocks per request. Bound the
        // in-memory scan to one block, including for attachment-heavy ranges.
        const blocks=rowLimit===snapshotPageLimits.rows*4?4:1;
        const limit=blocks===4||rowLimit===snapshotPageLimits.rows?snapshotPageLimits.rows:8;
        let next:string|null=null;
        scan:for(let block=0;block<blocks;block++){
          const part=await boundedSnapshotList(physical,{prefix:'',startAfter,limit});
          for(const [key,value] of part){
            if(business(key)){
              const size=bodyLength(JSON.stringify({key,value}))+(rows.length?1:0);
              if(size+2>snapshotPageLimits.bytes)throw Error('single snapshot row exceeds page ceiling');
              if(rows.length&&bytes+size>512*1024)break scan;
              rows.push({key,value});bytes+=size;
            }
            next=key;
          }
          if(part.size<limit){next=null;break;}
          startAfter=next!;
          if(bytes>=512*1024)break;
        }
        const body=JSON.stringify(rows);return {through,alarm,body,sha256:await pageDigest(body),next};
      }
      for(;;){
        const rowsPage=await tx.list({prefix:'',startAfter,limit:snapshotPageLimits.rows});
        for(const [key,value] of rowsPage){
          if(!business(key))continue;
          const size=bodyLength(JSON.stringify({key,value}))+(rows.length?1:0);
          if(rows.length===snapshotPageLimits.rows||bytes+size>snapshotPageLimits.bytes){
            if(!rows.length)throw Error('single snapshot row exceeds page ceiling');
            const body=JSON.stringify(rows);
            return {through,alarm,body,sha256:await pageDigest(body),next:rows.at(-1)!.key};
          }
          rows.push({key,value});bytes+=size;
        }
        if(rowsPage.size<snapshotPageLimits.rows){
          const body=JSON.stringify(rows);
          return {through,alarm,body,sha256:await pageDigest(body),next:null};
        }
        const tail=[...rowsPage.keys()].at(-1)!;
        if(tail===startAfter)throw Error('paged snapshot cursor stalled');
        startAfter=tail;
      }
    });
  const receiver=options.paged?pagedSnapshotReceiver(options.paged.raw,options.paged.generation,{
    standby:async tx=>await options.role(tx)==='standby'&&
      !(await options.cow?.active(options.paged!.generation.at(tx,await options.paged!.generation.read(tx)))),
    canSweep:async tx=>{
      if(await options.role(tx)==='blocked')return false;
      return !await options.cow?.active(options.paged!.generation.at(tx,await options.paged!.generation.read(tx)));
    },
    cursor:async tx=>await tx.get<number>(JOURNAL_HEAD)??null,
    allowKey:business,purgeLegacyKey:key=>key.startsWith(JOURNAL_ROOT)||business(key),
    seed:async(tx,through,alarm)=>{
      if(alarm!==null)await tx.put(replicaAlarm,alarm);
      await tx.put({[JOURNAL_HEAD]:through,[JOURNAL_FLOOR]:through});
    },
  }):undefined;
  const delta=({after,through,limit}:{after:number;through:number;limit:number}):Promise<Batch>=>storage.transaction(async tx=>{
    const {head,retainedAfter}=await bounds(tx);
    if(!isCursor(after)||after<retainedAfter||!isCursor(through)||through<=after||through>head||
      !isCursor(limit)||limit<1||limit>1000)throw Error('invalid retained journal range');
    const changes:JournalCommit[]=[];
    let bytes=0;
    for(let n=after+1;n<=Math.min(after+limit,through);n++){
      const item=await tx.get<JournalCommit>(journalCommitKey(n));
      if(item?.cursor!==n)throw Error('journal gap');
      const size=bodyLength(JSON.stringify(item));
      if(bytes+size>maxRequestBytes-maxPage*100){
        if(!changes.length)throw Error('one commit exceeds in-band transport ceiling');
        break;
      }
      changes.push(item);bytes+=size;
    }
    return {through:changes.at(-1)!.cursor,changes};
  });
  const trim=async(tx:KeyStore,head:number)=>{
    const before=await tx.get<number>(JOURNAL_FLOOR)??0;
    const floor=Math.max(before,head-retainedCommits);
    for(let n=before+1;n<=floor;n++)await tx.delete(journalCommitKey(n));
    if(floor>before)await tx.put(JOURNAL_FLOOR,floor);
  };
  const validate=(m:JournalMutation)=>{
    if(!m||typeof m!=='object')throw Error('invalid journal mutation');
    if(m.op==='wake'){if(!isCursor(m.at))throw Error('invalid journal alarm');return;}
    if(!business(m.key)||m.op==='put'&&m.value===undefined||!(m.op==='put'||m.op==='delete'))
      throw Error('invalid business record mutation');
  };
  const applyBatch=async(tx:KeyStore,after:number,batch:Batch)=>{
    if(!isCursor(batch?.through)||batch.through<=after||!Array.isArray(batch.changes)||
      batch.changes.length!==batch.through-after||batch.changes.length>1000)
      throw Error('invalid batch sequence');
    let expected=after;
    for(const item of batch.changes){
      if(item?.cursor!==++expected||!Array.isArray(item.mutations)||!item.mutations.length)throw Error('invalid commit');
      for(const mutate of item.mutations){
        validate(mutate);
        if(mutate.op==='put')await tx.put(mutate.key,mutate.value);
        else if(mutate.op==='delete')await tx.delete(mutate.key);
        else await tx.put(replicaAlarm,Math.min(await tx.get<number>(replicaAlarm)??Infinity,mutate.at));
      }
      await tx.put(journalCommitKey(item.cursor),item);
    }
    await trim(tx,batch.through);await tx.put(JOURNAL_HEAD,batch.through);
  };
  const applyDelta=({after,batch}:{after:number;batch:Batch})=>storage.transaction(async tx=>{
    const current=await read(tx);
    if(current.role!=='standby'||current.cursor===null||after!==current.cursor)return false;
    await applyBatch(tx,after,batch);return true;
  });
  const inventory=async(tx:KeyStore)=>{
    const images=await receiver!.inventory(tx);
    const current=options.paged!.generation.at(tx,images.image);
    const role=await options.role(current);
    const cursor=await current.get<number>(JOURNAL_HEAD)??null;
    const pinned=await options.cow?.active(current)??false;
    const alarm=role==='standby'?await current.get<number>(replicaAlarm)??null:
      await options.readNativeAlarm?.(current)??null;
    return {role,cursor,alarm,pinned,...images,...options.space?.()};
  };
  async function release(x:any){
    if(!receiver||!options.paged||!options.release)throw Error('release unsupported');
    // Compare against the exact *physical* image as well as its watermark.
    // A late cleanup from a previous batch cannot consume a replacement.
    const {expected:e,writer:w,backup:b}=x;
    if(!e||!w||!b||!isCursor(e.epoch)||!isCursor(e.cursor)||!isCursor(b.cursor)||!isCursor(b.epoch)||
       !isCursor(w.generation)||!e.node||!b.node||!w.id||w.id===b.node||b.cursor<e.cursor||
       e.node===w.id&&e.epoch===w.generation||e.node===b.node&&e.epoch===b.epoch||
       e.epoch>w.generation+1||e.role==='frozen'&&e.epoch>=w.generation)throw Error('invalid retirement evidence');
    const cleared=await options.paged.raw.transaction(async tx=>{
      const live=await inventory(tx);
      if(live.role!=='standby'&&live.role!=='frozen'||live.upload||live.fork||live.pinned||live.parked)
        throw Error('replica still referenced');
      if(live.cursor===null&&live.image===null)return false;
      if(live.role!==e.role||live.cursor!==e.cursor||live.image!==e.image)throw Error('retired version differs');
      return options.release!(tx,e);
    });
    if(cleared)await options.afterRelease?.();
    return {released:true,cleared};
  }
  const forkDelta=async(x:any)=>receiver!.fork(x.plan,x.delta,async(tx,after,batch:Batch)=>{
    await applyBatch(tx,after,batch);
    if(batch.through===x.plan.through){
      if(x.plan.alarm===null)await tx.delete(replicaAlarm);else await tx.put(replicaAlarm,x.plan.alarm);
    }
  });
  const replaceSnapshot=async({after,snapshot:value}:{after:number|null;snapshot:Snapshot})=>{
    if(!isCursor(value?.cursor)||!(value.alarm===null||isCursor(value.alarm))||!Array.isArray(value.rows))
      throw Error('invalid snapshot');
    const names=new Set<string>();
    for(const row of value.rows){
      if(!business(row?.key)||row.value===undefined||names.has(row.key))throw Error('invalid snapshot row');
      names.add(row.key);
    }
    if(await sha256(snapshotShape(value))!==value.sha256)throw Error('invalid snapshot checksum');
    return storage.transaction(async tx=>{
      const current=await read(tx);
      if(current.role!=='standby'||current.cursor!==after||after!==null&&value.cursor<after||await options.cow?.active(tx))return false;
      let old:string[]=[];
      for await(const [key] of keys(tx)){
        if(!key.startsWith(JOURNAL_ROOT)&&!business(key))continue;
        old.push(key);
        if(old.length===maxPage){await tx.delete(old);old=[];}
      }
      if(old.length)await tx.delete(old);
      for(const {key,value:record} of value.rows)await tx.put(key,record);
      if(value.alarm!==null)await tx.put(replicaAlarm,value.alarm);
      await tx.put({[JOURNAL_HEAD]:value.cursor,[JOURNAL_FLOOR]:value.cursor});
      return true;
    });
  };
  return {
    getVersion:version,sealAlarm,getBounds:()=>storage.transaction(bounds),getCursor:cursor,readSnapshot:({through}:{through:number})=>snapshot(through),
    readDelta:delta,applyDelta,replaceSnapshot,readSnapshotPage,pagedSnapshot:receiver,
    readReplicaAlarm:()=>storage.get<number>(replicaAlarm),
    async control(request:Request,action:string):Promise<Response>{
      if(request.method!=='POST')return respond({error:'replica_post_required'},405);
      try{
        const raw=await request.text();
        if(bodyLength(raw)>maxRequestBytes)return respond({error:'replica_request_too_large'},413);
        const x=JSON.parse(raw);
        switch(action){
          case 'storage-inventory':if(receiver)return respond(await options.paged!.raw.transaction(inventory));break;
          case 'storage-prune':if(receiver&&Object.hasOwn(x,'image'))return respond(await receiver.prune(x.id,{image:x.image}));break;
          case 'storage-release':return respond(await release(x));
          case 'retire-parked':if(receiver)return respond(await receiver.retireParked(x));break;
          case 'fork':if(receiver)return respond(await forkDelta(x));break;
          case 'fork-cancel':if(receiver)return respond(await receiver.cancelFork(x.id));break;
          case 'version':return respond(await version());
          case 'seal-alarm':return respond(await sealAlarm(x));
          case 'bounds':return respond(await storage.transaction(bounds));
          case 'cursor':return respond({cursor:await cursor()});
          case 'delta':return respond(await delta(x));
          case 'snapshot':return respond(await snapshot(x.through));
          case 'snapshot-pin':return options.cow?respond(await options.cow.pin(x)):respond({error:'snapshot_pin_disabled'},404);
          case 'snapshot-pinned-page':return options.cow?respond(await options.cow.page(x)):respond({error:'snapshot_pin_disabled'},404);
          case 'snapshot-unpin':return options.cow?respond(await options.cow.close(x.id)):respond({error:'snapshot_pin_disabled'},404);
          case 'snapshot-cow-prune':return options.cow?respond(await options.cow.prune(x.id)):respond({error:'snapshot_pin_disabled'},404);
          case 'manifest-slice':return respond(await manifestSlice(x,readSnapshotPage));
          case 'snapshot-page':return respond(await readSnapshotPage(x));
          case 'snapshot-begin':return receiver?respond(await receiver.begin(x)):respond({error:'paged_snapshot_disabled'},404);
          case 'snapshot-append':return receiver?respond(await receiver.append(x)):respond({error:'paged_snapshot_disabled'},404);
          case 'snapshot-publish':return receiver?respond(await receiver.publish(x)):respond({error:'paged_snapshot_disabled'},404);
          case 'snapshot-abort':return receiver?respond(await receiver.abort(x.id)):respond({error:'paged_snapshot_disabled'},404);
          case 'snapshot-park':return receiver?respond(await receiver.park(x)):respond({error:'paged_snapshot_disabled'},404);
          case 'snapshot-status':return receiver?respond(await receiver.status()):respond({error:'paged_snapshot_disabled'},404);
          case 'snapshot-prune':return receiver?respond(await receiver.prune(x.id)):respond({error:'paged_snapshot_disabled'},404);
          case 'apply':return respond({committed:await applyDelta(x)});
          case 'replace':return respond({committed:await replaceSnapshot(x)});
          default:return respond({error:'unknown_business_replica_action'},404);
        }
        return respond({error:'paged_snapshot_disabled'},404);
      }catch{return respond({error:'business_replication_rejected'},409);}
    },
  };
}
