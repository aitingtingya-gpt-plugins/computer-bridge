import type {KeyStore,ListOptions,Store} from '../src/runtime';
import {packedGeneration,packedId} from './packed-generation.ts';

const control='__bridge_snapshot_pages:';
const pointer=control+'current';
const dataRoot=control+'data:';
const descriptorKey=control+'upload';
const forkKey=control+'fork';
const parkedPrefix=control+'parked:';
const idPattern=/^[a-z0-9_-]{1,96}$/i;
const validId=(value:unknown):value is string=>typeof value==='string'&&(idPattern.test(value)||packedId(value));
const hashPattern=/^[a-f0-9]{64}$/;
const maxBytes=4*1024*1024;
const maxRows=32;
const initialDigest='0'.repeat(64);
const encoder=new TextEncoder();
const isCursor=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
export const isPagedReplicaControlKey=(key:string)=>key.startsWith(control);
const physical=(id:string)=>dataRoot+id+':';
const receipt=(id:string,index:number)=>control+'ack:'+id+':'+index;
const used=(id:string)=>control+'used:'+id;
const retired=(id:string|null)=>control+'retired:'+(id===null?'legacy':'gen:'+id);
export const hasPagedReplica=async(tx:Pick<KeyStore,'get'>)=>
  await tx.get<string>(pointer)!==undefined||await tx.get(descriptorKey)!==undefined;
type Retired={cursor:string|null;phase:'data'|'receipts'};
const hash=async(value:Uint8Array)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',value))]
  .map(byte=>byte.toString(16).padStart(2,'0')).join('');
export const pageDigest=(body:string)=>hash(encoder.encode(body));
export const appendSnapshotDigest=(prev:string,page:string)=>pageDigest(prev+'\n'+page);
export const emptySnapshotDigest=initialDigest;
export type SnapshotRow={key:string;value:unknown};
type Descriptor={id:string;after:number|null;through:number;alarm:number|null;base:string|null;next:number;last:string|null;rows:number;digest:string;tracking?:'version-1';ack?:Ack};
type Manifest={tracking?:'version-1';id:string;after:number|null;through:number;alarm:number|null};
type Ack={page:string;next:number;rows:number;digest:string};
type Publish={id:string;pages:number;rows:number;digest:string};

function ordered(a:string,b:string){
  const left=encoder.encode(a),right=encoder.encode(b);
  for(let i=0;i<Math.min(left.length,right.length);i++){
    if(left[i]!==right[i])return left[i]<right[i];
  }
  return left.length<right.length;
}

// Snapshot scans need a hard limit on physical keys, not the application's
// fill-to-logical-limit behavior. Keep this private scan path out of app Store.
const snapshotScans=new WeakMap<KeyStore,<T>(options:ListOptions)=>Promise<Map<string,T>>>();
export function boundedSnapshotList<T>(tx:KeyStore,options:ListOptions){
  const scan=snapshotScans.get(tx);return scan?scan<T>(options):tx.list<T>(options);
}

/** Application and journal see one logical keyspace. A committed pointer moves
 * all reads together; staging rows and acknowledgements are never returned by
 * the generation-zero logical list. Raw control keys (e.g. roles and alarms)
 * stay outside generation selection. */
export function generationStore(raw:Store,{rootKey=()=>false,beforeWrite,inspectDeletes=()=>false}:{
  rootKey?:(key:string)=>boolean;beforeWrite?:(keys:readonly [string,unknown][])=>void;inspectDeletes?:()=>boolean
}={}){
  const original=new WeakMap<KeyStore,KeyStore>();
  const guarded=(logical:KeyStore,tx:KeyStore)=>{
    original.set(logical,tx);
    if(!beforeWrite)return logical;
    const view:KeyStore={...logical,
      put:async<T>(key:string|Record<string,T>,value?:T)=>{
        beforeWrite(typeof key==='string'?[[key,value]]:Object.entries(key));
        if(typeof key==='string')await logical.put(key,value);else await logical.put(key);
      },
      delete:async key=>{
        const names=typeof key==='string'?[key]:key;
        const old=inspectDeletes()?await Promise.all(names.map(k=>logical.get(k))):[];
        beforeWrite(names.map((k,i)=>[k,old[i]]));return logical.delete(key);
      },
      ...(logical.requestAlarm?{requestAlarm:async(at:number)=>{beforeWrite([]);return logical.requestAlarm!(at);}}:{}),
    };
    original.set(view,tx);snapshotScans.set(view,<T>(opts:ListOptions)=>boundedSnapshotList<T>(logical,opts));
    return view;
  };
  const wrap=(tx:KeyStore,id:string|null):KeyStore=>{
    const prefix=id===null?'':physical(id);
    const keyOf=(key:string)=>{
      if(isPagedReplicaControlKey(key))throw Error('private paged snapshot key');
      return rootKey(key)?key:prefix+key;
    };
    if(packedId(id)){
      const pages=packedGeneration(tx,prefix);
      const space=(key:string)=>{keyOf(key);return rootKey(key)?tx:pages;};
      const logical:KeyStore={
        get:<T>(key:string)=>space(key).get<T>(key),
        put:async<T>(k:string|Record<string,T>,v?:T)=>{
          if(typeof k==='string')return space(k).put(k,v);
          for(const [key,value] of Object.entries(k))await space(key).put(key,value);
        },
        delete:async keys=>{
          if(typeof keys==='string')return space(keys).delete(keys);
          let n=0;for(const key of keys)n+=Number(await space(key).delete(key));return n;
        },
        list:<T>(opts:ListOptions)=>space(opts.prefix).list<T>(opts),
        ...(tx.requestAlarm?{requestAlarm:tx.requestAlarm.bind(tx)}:{}),
      };
      snapshotScans.set(logical,pages.list);return guarded(logical,tx);
    }
    const logical:KeyStore={
      get:<T>(key:string)=>tx.get<T>(keyOf(key)),
      put:<T>(key:string|Record<string,T>,value?:T)=>typeof key==='string'?
        tx.put(keyOf(key),value):tx.put(Object.fromEntries(Object.entries(key).map(([k,v])=>[keyOf(k),v]))),
      delete:key=>tx.delete(typeof key==='string'?keyOf(key):key.map(keyOf)),
      list:async<T>(options:ListOptions)=>{
        if(isPagedReplicaControlKey(options.prefix))throw Error('private paged snapshot prefix');
        const {prefix:logical,startAfter,endBefore,limit,reverse}=options;
        if(logical&&rootKey(logical))return tx.list<T>(options);
        if(prefix){
          const rows=await tx.list<T>({prefix:prefix+logical,
            ...(startAfter!==undefined?{startAfter:prefix+startAfter}:{}),
            ...(endBefore!==undefined?{endBefore:prefix+endBefore}:{}),limit,reverse});
          return new Map([...rows].map(([key,value])=>[key.slice(prefix.length),value]));
        }
        // Generation zero coexists with shadows. A filtered key must not make
        // an explicit limit look like EOF to the business pager.
        const rows=new Map<string,T>();
        let lower=startAfter,upper=endBefore;
        do{
          const page=await tx.list<T>({prefix:logical,startAfter:lower,endBefore:upper,limit:64,reverse});
          for(const [key,value] of page){
            if(!isPagedReplicaControlKey(key)){
              rows.set(key,value);
              if(limit!==undefined&&rows.size>=limit)return rows;
            }
          }
          if(page.size<64)break;
          const tail=[...page.keys()].at(-1)!;
          if(reverse)upper=tail;else lower=tail;
        }while(true);
        return rows;
      },
      ...(tx.requestAlarm?{requestAlarm:tx.requestAlarm.bind(tx)}:{}),
    };
    snapshotScans.set(logical,async<T>(options:ListOptions)=>{
      const rows=await tx.list<T>({...options,prefix:prefix+options.prefix,
        ...(options.startAfter!==undefined?{startAfter:prefix+options.startAfter}:{}),
        ...(options.endBefore!==undefined?{endBefore:prefix+options.endBefore}:{})});
      return prefix?new Map([...rows].map(([key,value])=>[key.slice(prefix.length),value])):rows;
    });
    return guarded(logical,tx);
  };
  const read=(tx:KeyStore)=>tx.get<string>(pointer).then(id=>id??null);
  const transaction=<T>(body:(tx:KeyStore)=>Promise<T>)=>raw.transaction(async tx=>body(wrap(tx,await read(tx))));
  return {
    read,
    unwrap:(tx:KeyStore)=>original.get(tx)??tx,
    at:wrap,
    store:{
      transaction,
      get:<T>(key:string)=>transaction(tx=>tx.get<T>(key)),
      list:<T>(options:ListOptions)=>transaction(tx=>tx.list<T>(options)),
      put:<T>(key:string|Record<string,T>,value?:T)=>transaction(tx=>typeof key==='string'?tx.put(key,value):tx.put(key)),
      delete:key=>transaction(tx=>tx.delete(key)),
      setAlarm:raw.setAlarm.bind(raw),
    } satisfies Store,
  };
}

type ReceiverOptions={
  standby(tx:KeyStore):Promise<boolean>|boolean;
  canSweep?(tx:KeyStore):Promise<boolean>;
  cursor(tx:KeyStore):Promise<number|null>;
  seed(tx:KeyStore,through:number,alarm:number|null):Promise<void>;
  allowKey(key:string):boolean;
  purgeLegacyKey?(key:string):boolean;
};

export function pagedSnapshotReceiver(raw:Store,generation:ReturnType<typeof generationStore>,options:ReceiverOptions){
  async function check(tx:KeyStore,after:number|null,base:string|null){
    if(!await options.standby(tx)||await generation.read(tx)!==base||
       await options.cursor(generation.at(tx,base))!==after)throw Error('snapshot target advanced or is not standby');
  }
  async function begin(plan:Manifest){
    if(!validId(plan?.id)||!isCursor(plan.through)||
       !(plan.after===null||isCursor(plan.after)&&plan.after<=plan.through)||
       !(plan.alarm===null||isCursor(plan.alarm)))throw Error('invalid snapshot plan');
    return raw.transaction(async tx=>{
      const base=await generation.read(tx);
      await check(tx,plan.after,base);
      const current=await tx.get<Descriptor>(descriptorKey);
      if(current?.id===plan.id){
        if(current.after!==plan.after||current.through!==plan.through||current.alarm!==plan.alarm||current.base!==base)
          throw Error('resumed snapshot plan differs');
        return current;
      }
      if(current||await tx.get(forkKey))throw Error('another paged snapshot is pending');
      if(await tx.get(used(plan.id)))throw Error('snapshot generation identifier was already used');
      const pending:Descriptor={...plan,base,next:0,last:null,rows:0,digest:initialDigest};
      await tx.put({[descriptorKey]:pending,[used(plan.id)]:true});
      return pending;
    });
  }
  async function append({id,index,body,sha256}:{id:string;index:number;body:string;sha256:string}){
    if(!validId(id)||!isCursor(index)||typeof body!=='string'||
       encoder.encode(body).byteLength>maxBytes||!hashPattern.test(sha256)||await pageDigest(body)!==sha256)
      throw Error('invalid paged snapshot checksum or size');
    const rows=JSON.parse(body) as SnapshotRow[];
    if(!Array.isArray(rows)||rows.length<1||rows.length>(packedId(id)?4*maxRows:maxRows)||
       rows.some((row,i)=>!row||typeof row.key!=='string'||!row.key||isPagedReplicaControlKey(row.key)||
         !options.allowKey(row.key)||row.value===undefined||i>0&&!ordered(rows[i-1]!.key,row.key)))
      throw Error('invalid or unordered snapshot rows');
    return raw.transaction(async tx=>{
      const pending=await tx.get<Descriptor>(descriptorKey);
      if(!pending||pending.id!==id||index>pending.next)throw Error('no matching paged snapshot');
      await check(tx,pending.after,pending.base);
      if(index<pending.next){
        const ack=pending.tracking==='version-1'?(index===pending.next-1?pending.ack:undefined):await tx.get<Ack>(receipt(id,index));
        if(!ack||ack.page!==sha256)throw Error('snapshot page retry differs');
        return ack;
      }
      if(pending.last!==null&&!ordered(pending.last,rows[0]!.key))throw Error('overlapping snapshot pages');
      if(packedId(id))await packedGeneration(tx,physical(id)).append(rows);
      else {
        const staged=generation.at(tx,id);
        for(const row of rows)await staged.put(row.key,row.value);
      }
      const next={...pending,next:index+1,last:rows.at(-1)!.key,rows:pending.rows+rows.length,
        digest:await appendSnapshotDigest(pending.digest,sha256)};
      const ack={page:sha256,next:next.next,rows:next.rows,digest:next.digest};
      if(pending.tracking==='version-1')await tx.put(descriptorKey,{...next,ack});
      else await tx.put({[descriptorKey]:next,[receipt(id,index)]:ack});
      return ack;
    });
  }
  async function publish(receipt:Publish){
    if(!validId(receipt?.id)||!isCursor(receipt.pages)||!isCursor(receipt.rows)||!hashPattern.test(receipt.digest))
      throw Error('invalid snapshot publication evidence');
    return raw.transaction(async tx=>{
      const pending=await tx.get<Descriptor>(descriptorKey);
      if(!await options.standby(tx))throw Error('snapshot target is not standby');
      if(!pending){
        const proof=await tx.get<Publish&{cursor:number}>(control+'published');
        if(await generation.read(tx)===receipt.id&&proof?.id===receipt.id&&proof.pages===receipt.pages&&
           proof.rows===receipt.rows&&proof.digest===receipt.digest)return {committed:true,cursor:proof.cursor};
        throw Error('snapshot staging not found');
      }
      if(pending.id!==receipt.id||pending.next!==receipt.pages||pending.rows!==receipt.rows||pending.digest!==receipt.digest)
        throw Error('snapshot publication evidence differs');
      await check(tx,pending.after,pending.base);
      const staged=generation.at(tx,pending.id);
      await options.seed(staged,pending.through,pending.alarm);
      await tx.put({[pointer]:pending.id,[control+'published']:{...receipt,cursor:pending.through},
        [retired(pending.base)]:{cursor:null,phase:'data'} satisfies Retired});
      await tx.delete(descriptorKey);
      return {committed:true,cursor:pending.through};
    });
  }
  async function abort(id:string){
    return raw.transaction(async tx=>{
      const pending=await tx.get<Descriptor>(descriptorKey);
      if(!pending||pending.id!==id)throw Error('snapshot staging not found');
      if(!await options.standby(tx)||await generation.read(tx)!==pending.base)
        throw Error('snapshot target is not its old standby generation');
      await tx.put(retired(id),{cursor:null,phase:'data'} satisfies Retired);
      await tx.delete(descriptorKey);
      return {aborted:true};
    });
  }
  async function prune(id:string|null,verified?:{image:string|null}){
    if(id!==null&&!validId(id))throw Error('invalid retired snapshot identifier');
    return raw.transaction(async tx=>{
      const current=await generation.read(tx),pending=await tx.get<Descriptor>(descriptorKey);
      const allowed=verified?verified.image===current&&await options.canSweep?.(tx):await options.standby(tx);
      if(!allowed||id===current||id===pending?.id||id===(await tx.get<{id:string}>(forkKey))?.id||
         (id!==null&&await tx.get(parkedPrefix+id)))
        throw Error('cannot prune a current or staging generation');
      const key=retired(id),state=await tx.get<Retired>(key);
      if(!state)return {done:true,deleted:0};
      const prefix=state.phase==='receipts'?control+'ack:'+id+':':id===null?'':physical(id);
      const limit=packedId(id)?8:32;
      const skipV1=control+'\uffff';
      const legacyLower=id===null&&(state.cursor===null||ordered(state.cursor,control));
      const page=await tx.list({prefix,startAfter:state.cursor??undefined,limit,
        ...(legacyLower?{endBefore:control}:{})});
      const names=[...page.keys()];
      const eligible=state.phase==='receipts'||id!==null?names:names.filter(key=>
        !isPagedReplicaControlKey(key)&&(options.purgeLegacyKey?.(key)??options.allowKey(key)));
      if(eligible.length)await tx.delete(eligible);
      if(names.length===limit){
        await tx.put(key,{...state,cursor:names.at(-1)!} satisfies Retired);
        return {done:false,deleted:eligible.length};
      }
      if(legacyLower){
        await tx.put(key,{...state,cursor:skipV1} satisfies Retired);
        return {done:false,deleted:eligible.length};
      }
      if(state.phase==='data'&&id!==null){
        await tx.put(key,{phase:'receipts',cursor:null} satisfies Retired);
        return {done:false,deleted:eligible.length};
      }
      await tx.delete(key);
      return {done:true,deleted:eligible.length};
    });
  }
  // Keep the preceding unpublished image and every acknowledgement intact.
  // A compare against the whole descriptor prevents parking another transfer
  // or one which has advanced since the operator collected its receipt.
  async function park(expected:Descriptor){
    if(!expected||!validId(expected.id))throw Error('invalid prior upload');
    return raw.transaction(async tx=>{
      const saved=control+'parked:'+expected.id;
      const live=await tx.get<Descriptor>(descriptorKey),old=await tx.get<Descriptor>(saved);
      const same=(d:Descriptor|undefined)=>!!d&&(['id','after','through','alarm','base','next','last','rows','digest'] as const).every(k=>d[k]===expected[k]);
      if(!await options.standby(tx))throw Error('target is not standby');
      if(same(old))return {parked:true,id:expected.id,rows:expected.rows,digest:expected.digest};
      if(!same(live)||old||await generation.read(tx)!==expected.base)throw Error('pending upload changed');
      await tx.put(saved,live);await tx.delete(descriptorKey);
      return {parked:true,id:expected.id,rows:expected.rows,digest:expected.digest};
    });
  }
  // A fork is a private physical generation. Nothing can read it via the
  // public pointer until the whole frozen journal tail has been applied.
  type Fork={id:string;base:string|null;after:number;through:number;alarm:number|null;last?:string;ready:boolean;cursor:number};
  async function fork(plan:Manifest,body?:{after:number;batch:unknown},
      apply?:(tx:KeyStore,after:number,batch:any)=>Promise<void>){
    if(!validId(plan.id)||!isCursor(plan.after)||!isCursor(plan.through)||plan.through<=plan.after||
       !(plan.alarm===null||isCursor(plan.alarm)))throw Error('invalid fork plan');
    return raw.transaction(async tx=>{
      const base=await generation.read(tx);
      if(!await options.standby(tx))throw Error('fork target no longer standby');
      if(base===plan.id&&await options.cursor(generation.at(tx,base))===plan.through)
        return {ready:true,cursor:plan.through,published:true};
      await check(tx,plan.after,base);
      if(await tx.get(descriptorKey))throw Error('upload in progress');
      let f=await tx.get<Fork>(forkKey);
      if(!f){
        if(body||await tx.get(used(plan.id))||packedId(base)!==packedId(plan.id))
          throw Error('fork identity conflict');
        f={id:plan.id,base,after:plan.after!,through:plan.through,alarm:plan.alarm,ready:false,cursor:plan.after!};
        await tx.put(used(f.id),true);
      }
      if(f.id!==plan.id||f.base!==base||f.through!==plan.through||f.after!==plan.after||f.alarm!==plan.alarm)
        throw Error('different fork in progress');
      if(!f.ready){
        // Copy already encoded physical blocks locally. Generation zero also
        // contains control keys, which are excluded even for a legacy seed.
        const prefix=base===null?'':physical(base);
        const limit=packedId(base)?8:32;
        let startAfter=f.last;
        if(!prefix&&(!startAfter||ordered(startAfter,control))){
          const block=await tx.list({prefix,startAfter,limit,endBefore:control});
          for(const [key,value] of block)if(options.purgeLegacyKey?.(key)??options.allowKey(key))
            await tx.put(physical(f.id)+key,value);
          f.last=block.size===limit?[...block.keys()].at(-1):control+'\uffff';
        }else{
          const block=await tx.list({prefix,startAfter,limit});
          for(const [key,value] of block)if(prefix||(options.purgeLegacyKey?.(key)??options.allowKey(key)))
            await tx.put(physical(f.id)+key.slice(prefix.length),value);
          if(block.size===limit)f.last=[...block.keys()].at(-1);else f.ready=true;
        }
        await tx.put(forkKey,f);
      }
      if(body&&apply&&body.after===f.cursor){
        const staged=generation.at(tx,f.id);
        if(!f.ready||await options.cursor(staged)!==f.cursor)throw Error('fork not ready');
        await apply(staged,f.cursor,body.batch);
        const through=await options.cursor(staged);
        if(!isCursor(through)||through>f.through)throw Error('fork crossed fixed head');
        f.cursor=through;
        if(through===f.through){
          await tx.put({[pointer]:f.id,[retired(base)]:{cursor:null,phase:'data'} satisfies Retired});
          await tx.delete([forkKey,control+'published']);
          return {ready:true,cursor:through,published:true};
        }
        await tx.put(forkKey,f);
      }
      return {ready:f.ready,cursor:f.cursor,published:false};
    });
  }
  async function cancelFork(id:string){
    return raw.transaction(async tx=>{
      const f=await tx.get<Fork>(forkKey);
      if(!f)return {aborted:false};
      if(f.id!==id||!await options.standby(tx)||await generation.read(tx)!==f.base)
        throw Error('stale fork cancellation');
      await tx.put(retired(id),{cursor:null,phase:'data'} satisfies Retired);
      await tx.delete(forkKey);
      return {aborted:true};
    });
  }
  // A parked prefix was intentionally retained for resumption. It is retired
  // only after a specific newer recovery point has actually been published.
  async function retireParked(x:{id:string;image:string|null;through:number;confirmed:number}){
    if(!validId(x.id)||!isCursor(x.through)||!isCursor(x.confirmed)||x.confirmed<x.through)
      throw Error('unconfirmed parked image');
    return raw.transaction(async tx=>{
      const key=parkedPrefix+x.id;
      const parked=await tx.get<Descriptor>(key),base=await generation.read(tx);
      if(!parked)return {retired:!!await tx.get(retired(x.id))};
      if(base!==x.image||base===x.id||parked.through!==x.through||parked.id!==x.id||
         !await options.canSweep?.(tx)||await tx.get(descriptorKey)||await tx.get(forkKey))
        throw Error('parked image is still referenced');
      await tx.put(retired(x.id),{cursor:null,phase:'data'} satisfies Retired);
      await tx.delete(key);
      return {retired:true};
    });
  }
  async function inventory(tx:KeyStore){
    const image=await generation.read(tx),pending=await tx.get<Descriptor>(descriptorKey),fork=await tx.get<Fork>(forkKey);
    const prefix=control+'retired:';
    const keys=await tx.list({prefix,limit:32});
    const retiredImages=[...keys.keys()].map(k=>k===retired(null)?null:k.slice((prefix+'gen:').length));
    const parked=(await tx.list<Descriptor>({prefix:parkedPrefix,limit:1})).values().next().value;
    return {image,retiredImages,moreRetired:keys.size===32,
      parked:!!parked,parkedImage:parked?{id:parked.id,through:parked.through}:null,
      upload:pending?{id:pending.id,through:pending.through,pages:pending.next}:null,
      fork:fork?{id:fork.id,through:fork.through,cursor:fork.cursor}:null};
  }
  return {begin,append,publish,abort,prune,park,retireParked,inventory,fork,cancelFork,
    status:()=>raw.get<Descriptor>(descriptorKey).then(value=>value??null)};
}

export const snapshotPageLimits={bytes:maxBytes,rows:maxRows};
