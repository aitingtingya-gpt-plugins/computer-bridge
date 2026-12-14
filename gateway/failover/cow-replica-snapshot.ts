import type {KeyStore,Store} from '../src/runtime';
import {boundedSnapshotList,pageDigest,snapshotPageLimits,type SnapshotRow} from './paged-replica-snapshot';

// Shares the already reserved journal metadata namespace but never enters
// business mutation records or a published snapshot.
const root='__bridge_replication:cow:';
const pinKey=root+'pin';
const shadow=(id:string)=>root+'shadow:'+id+':';
const used=(id:string)=>root+'used:'+id;
const retired=(id:string)=>root+'retired:'+id;
const encoder=new TextEncoder();
type PinPlan={id:string;through?:number;maxRows:number;maxBytes:number;expiresAt:number};
type Pin=PinPlan&{through:number;alarm:number|null;rows:number;bytes:number;invalid:boolean};
type Before={exists:false}|{exists:true;value:unknown};
const nonnegative=(value:number)=>Number.isSafeInteger(value)&&value>=0;
const validId=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(value);
const bytes=(value:string)=>encoder.encode(value).byteLength;

function compare(left:string,right:string) {
  const a=encoder.encode(left),b=encoder.encode(right);
  for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]!-b[i]!;
  return a.length-b.length;
}

/**
 * Pin one committed image. The scope doing app writes must use the exposed
 * captureStore and the same underlying database transactions as read/pin.
 * The first post-pin mutation stores the key's value (or absence) before it
 * changes. Neither slow copying nor a configured cap closes the app writer.
 */
export function cowReplicaSnapshot(storage:Store,{
  business,watermark,alarm,now=Date.now,
}:{
  business(key:string):boolean;
  watermark(tx:KeyStore):Promise<number|null>;
  alarm(tx:KeyStore):Promise<number|null>;
  now?:()=>number;
}){
  function sound(pin:Pin){
    if(pin.invalid||pin.expiresAt<=now())throw Error('snapshot pin no longer available');
    return pin;
  }
  async function capture(tx:KeyStore,keys:readonly string[]){
    const logical=keys.filter(business);
    if(!logical.length)return;
    const pinned=await tx.get<Pin>(pinKey);
    if(!pinned||pinned.invalid||pinned.expiresAt<=now())return;
    let rows=pinned.rows,total=pinned.bytes;
    for(const key of logical){
      const index=shadow(pinned.id)+key;
      if(await tx.get(index)!==undefined)continue;
      const value=await tx.get(key);
      const before:Before=value===undefined?{exists:false}:{exists:true,value};
      const size=bytes(index)+bytes(JSON.stringify(before));
      if(rows+1>pinned.maxRows||total+size>pinned.maxBytes){
        await tx.put(pinKey,{...pinned,rows,bytes:total,invalid:true} satisfies Pin);
        return;
      }
      await tx.put(index,before);rows++;total+=size;
    }
    if(rows!==pinned.rows)await tx.put(pinKey,{...pinned,rows,bytes:total} satisfies Pin);
  }
  const original=new WeakMap<KeyStore,KeyStore>();
  const scope=(tx:KeyStore):KeyStore=>{
    const scoped:KeyStore={
    get:tx.get.bind(tx),list:tx.list.bind(tx),
    put:async<T>(key:string|Record<string,T>,value?:T)=>{
      await capture(tx,typeof key==='string'?[key]:Object.keys(key));
      if(typeof key==='string')await tx.put(key,value);else await tx.put(key);
    },
    delete:async key=>{
      await capture(tx,typeof key==='string'?[key]:key);
      return tx.delete(key);
    },
    ...(tx.requestAlarm?{requestAlarm:tx.requestAlarm.bind(tx)}:{}),
    };
    original.set(scoped,tx);return scoped;
  };
  const transaction=<T>(body:(tx:KeyStore)=>Promise<T>)=>storage.transaction(tx=>body(scope(tx)));
  const captureStore:Store={
    transaction,get:storage.get.bind(storage),list:storage.list.bind(storage),
    put:<T>(key:string|Record<string,T>,value?:T)=>transaction(tx=>typeof key==='string'?tx.put(key,value):tx.put(key)),
    delete:key=>transaction(tx=>tx.delete(key)),setAlarm:storage.setAlarm.bind(storage),
  };
  async function pin(plan:PinPlan){
    if(!validId(plan?.id)||(plan.through!==undefined&&!nonnegative(plan.through))||!nonnegative(plan.maxRows)||!nonnegative(plan.maxBytes)||
       plan.maxRows<1||plan.maxBytes<1||!nonnegative(plan.expiresAt)||plan.expiresAt<=now())
      throw Error('invalid source snapshot pin');
    return storage.transaction(async tx=>{
      const old=await tx.get<Pin>(pinKey);
      if(old?.id===plan.id){
        if(plan.through!==undefined&&old.through!==plan.through)throw Error('snapshot pin watermark differs');
        sound(old);
        if(plan.maxRows!==old.maxRows||plan.maxBytes!==old.maxBytes)throw Error('snapshot pin capacity differs');
        if(plan.expiresAt<=old.expiresAt)return old;
        const renewed={...old,expiresAt:plan.expiresAt};
        await tx.put(pinKey,renewed);
        return renewed;
      }
      if(old&&!old.invalid&&old.expiresAt>now())throw Error('another source snapshot is pinned');
      if(await tx.get(used(plan.id)))throw Error('source snapshot identifier has already been used');
      const through=await watermark(tx);
      if(through===null)throw Error('source has no committed watermark');
      if(plan.through!==undefined&&through!==plan.through)throw Error('cannot pin a different committed watermark');
      const snapshot:Pin={...plan,through,alarm:await alarm(tx),rows:0,bytes:0,invalid:false};
      if(old)await tx.put(retired(old.id),true);
      await tx.put({[pinKey]:snapshot,[used(plan.id)]:true});
      return snapshot;
    });
  }
  function page({id,through,after}:{id:string;through:number;after?:string|null}){
    if(!validId(id)||!nonnegative(through)||after!==null&&after!==undefined&&typeof after!=='string')
      throw Error('invalid pinned snapshot page');
    return storage.transaction(async tx=>{
      const active=await tx.get<Pin>(pinKey);
      if(!active||active.id!==id||active.through!==through)throw Error('source snapshot is not pinned');
      const image=sound(active),limit=snapshotPageLimits.rows;
      // Every fetched key counts, including filtered control keys and absent
      // preimages. Never let a long tombstone run turn one page into a full scan.
      const below='__bridge_replication:',above=below+'\uffff';
      let reads=1;
      const list=async<T>(prefix:string,startAfter:string|undefined,count:number,endBefore?:string)=>{
        const entries=await boundedSnapshotList<T>(tx,{prefix,startAfter,endBefore,limit:count});
        reads+=Math.max(1,entries.size);return [...entries];
      };
      const base:[string,unknown][]=[];
      if(after==null||compare(after,below)<0)base.push(...await list('',after??undefined,limit,below));
      if(base.length<limit){
        const lower=after==null||compare(after,above)<0?above:after;
        base.push(...await list('',lower,limit-base.length));
      }
      const prefix=shadow(id);
      const changed=(await list<Before>(prefix,after==null?undefined:prefix+after,limit))
        .map(([key,value])=>[key.slice(prefix.length),value] as const);
      let ai=0,bi=0,last=after??null,next:string|null=null,scanned=0,size=2;
      const rows:SnapshotRow[]=[];
      while(ai<base.length||bi<changed.length){
        // A full exhausted chunk has an unknown next key. Stop before taking
        // anything from the other stream, then resume both at the same key.
        if(ai===base.length&&base.length===limit||bi===changed.length&&changed.length===limit||scanned===limit){
          next=last;break;
        }
        const a=base[ai],b=changed[bi],order=!a?1:!b?-1:compare(a[0],b[0]);
        const key=order<0?a![0]:b![0];
        const row:SnapshotRow|undefined=order<0?
          (business(key)?{key,value:a![1]}:undefined):
          (b![1].exists?{key,value:b![1].value}:undefined);
        if(row){
          const additional=bytes(JSON.stringify(row))+(rows.length?1:0);
          if(rows.length===limit||size+additional>snapshotPageLimits.bytes){
            if(!rows.length)throw Error('single pinned row exceeds page ceiling');
            next=last;break;
          }
          rows.push(row);size+=additional;
        }
        if(order<=0)ai++;
        if(order>=0)bi++;
        last=key;scanned++;
      }
      // Both full chunks may finish on the same key; an empty final page is
      // preferable to unbudgeted lookahead. Its continuation is still monotone.
      if(next===null&&(base.length===limit||changed.length===limit)&&last!==after)next=last;
      const body=JSON.stringify(rows);
      return {through,alarm:image.alarm,body,sha256:await pageDigest(body),next,readUnits:reads};
    });
  }
  async function close(id:string){
    if(!validId(id))throw Error('invalid source snapshot identifier');
    return storage.transaction(async tx=>{
      const active=await tx.get<Pin>(pinKey);
      if(active?.id!==id){
        if(await tx.get(retired(id)))return {closed:true};
        throw Error('source snapshot not found');
      }
      await tx.put(retired(id),true);await tx.delete(pinKey);
      return {closed:true};
    });
  }
  async function prune(id:string){
    if(!validId(id))throw Error('invalid source snapshot identifier');
    return storage.transaction(async tx=>{
      if(!await tx.get(retired(id)))throw Error('snapshot is not retired');
      const rows=await tx.list({prefix:shadow(id),limit:64});
      if(rows.size)await tx.delete([...rows.keys()]);
      return {done:rows.size<64,deleted:rows.size};
    });
  }
  const active=async(tx:KeyStore)=>{
    const value=await tx.get<Pin>(pinKey);
    return !!value&&!value.invalid&&value.expiresAt>now();
  };
  return {captureStore,pin,page,close,prune,active,unwrap:(tx:KeyStore)=>original.get(tx)??tx};
}
