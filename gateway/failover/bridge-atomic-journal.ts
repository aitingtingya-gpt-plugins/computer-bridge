/**
 * Provider-neutral journal for the Bridge KeyStore contract. A successful
 * business mutation and its replication commit are written in the same
 * transaction. Does not claim to cover a separate OAuth KV or file backend.
 */
import type {KeyStore,ListOptions,Store} from '../src/runtime';
export type JournalMutation=
  {op:'put';key:string;value:unknown}|{op:'delete';key:string}|{op:'wake';at:number};
export interface JournalCommit {cursor:number;mutations:JournalMutation[]}
export const JOURNAL_ROOT='__bridge_replication:';
export const JOURNAL_HEAD=JOURNAL_ROOT+'head';
export const JOURNAL_FLOOR=JOURNAL_ROOT+'floor';
// The receiver advances the same sliding window when applying a delta.
export const retainedCommits=4096;
const commitKey=(cursor:number)=>JOURNAL_ROOT+'commit:'+String(cursor).padStart(16,'0');
export {commitKey as journalCommitKey};
const meta=JOURNAL_HEAD, internalRoot=JOURNAL_ROOT;
const allowed=(key:string)=>{
  if(typeof key!=='string'||key.startsWith(internalRoot))throw Error('reserved bridge replication key');
  return key;
};
function capture(value:unknown){
  const encoded=JSON.stringify(value);
  if(encoded===undefined)throw Error('journal requires portable JSON records');
  return JSON.parse(encoded);
}

export function withAtomicBridgeJournal(storage:Store):{store:Store;bounds:()=>Promise<{head:number}>;
  delta:(after:number,through:number,limit:number)=>Promise<{through:number;changes:JournalCommit[]}>}{
  function scoped(tx:KeyStore,mutations:JournalMutation[]):KeyStore{
    return {
      get:<T>(key:string)=>tx.get<T>(allowed(key)),
      list:<T>(options:ListOptions)=>{
        if(!options.prefix)throw Error('explicit prefix required on journaled store');
        allowed(options.prefix);return tx.list<T>(options);
      },
      put:(async (key:string|Record<string,unknown>,value?:unknown)=>{
        const values=typeof key==='string'?[[key,value] as const]:Object.entries(key);
        const records=values.map(([id,val])=>({op:'put' as const,key:allowed(id),value:capture(val)}));
        if(records.length===0)return;
        if(typeof key==='string')await tx.put(records[0].key,records[0].value);
        else await tx.put(Object.fromEntries(records.map(x=>[x.key,x.value])));
        mutations.push(...records);
      }) as KeyStore['put'],
      delete:async key=>{
        const keys=(typeof key==='string'?[key]:key).map(allowed);
        if(!keys.length)return 0;
        const result=await tx.delete(typeof key==='string'?keys[0]:keys);
        mutations.push(...keys.map(k=>({op:'delete' as const,key:k})));
        return result;
      },
      ...(tx.requestAlarm?{requestAlarm:async (at:number)=>{
        if(!Number.isSafeInteger(at)||at<0)throw Error('invalid alarm timestamp');
        // Only the underlying store knows whether an identical alarm was already consumed.
        const changed=await tx.requestAlarm!(at);
        if(changed!==false)mutations.push({op:'wake',at});
        return changed;
      }}:{})
    };
  }

  const transaction=<T>(body:(tx:KeyStore)=>Promise<T>):Promise<T>=>storage.transaction(async original=>{
    const mutations:JournalMutation[]=[];
    const result=await body(scoped(original,mutations));
    if(!mutations.length)return result;
    const previous=await original.get<number>(meta)??0;
    const cursor=previous+1;
    if(!Number.isSafeInteger(cursor)||cursor<1)throw Error('journal cursor unavailable');
    await original.put({[meta]:cursor,[commitKey(cursor)]:{cursor,mutations}});
    const previousFloor=await original.get<number>(JOURNAL_FLOOR)??0;
    const floor=Math.max(previousFloor,cursor-retainedCommits);
    if(floor>previousFloor){
      await original.delete(commitKey(floor));
      await original.put(JOURNAL_FLOOR,floor);
    }
    return result;
  });
  return {
    store:{
      get:key=>storage.get(allowed(key)),
      list:options=>scoped(storage,[]).list(options),
      put:((key:string|Record<string,unknown>,value?:unknown)=>
        transaction(tx=>typeof key==='string'?tx.put(key,value):tx.put(key))) as Store['put'],
      delete:key=>transaction(tx=>tx.delete(key)),
      setAlarm:at=>transaction(async tx=>{
        if(!tx.requestAlarm)throw Error('journaled alarm requires atomic storage support');
        await tx.requestAlarm(at);
      }),
      ...(storage.requestAlarm?{requestAlarm:(at:number)=>transaction(tx=>tx.requestAlarm!(at))}:{}),
      transaction,
    },
    bounds:async()=>({head:await storage.get<number>(meta)??0}),
    delta:(after,through,limit)=>storage.transaction(async tx=>{
      const head=await tx.get<number>(meta)??0;
      if(!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(through)||through>head||through<=after||
        !Number.isSafeInteger(limit)||limit<1||limit>1000)throw Error('invalid replication delta range');
      const end=Math.min(through,after+limit);
      const changes:JournalCommit[]=[];
      for(let cursor=after+1;cursor<=end;cursor++){
        const item=await tx.get<JournalCommit>(commitKey(cursor));
        if(item?.cursor!==cursor)throw Error('journal gap; snapshot required');
        changes.push(item);
      }
      return {through:end,changes};
    }),
  };
}
