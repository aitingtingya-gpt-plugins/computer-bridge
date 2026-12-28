import type {KeyStore, Store} from './runtime';

/** Node-local metadata. Never import/export or journal this key as business data. */
export const SOURCE_WRITER_FENCE_KEY = 'runtime:source-writer-fence';
type Fence = {migrationId:string; fencedAt:number};
export class SourceWriterFenced extends Error {
  readonly code='migration_source_fenced';
  constructor(){super('服务器切换中；请求未执行');}
}

/**
 * Business writes and the final source fence serialize in the same store.
 * Raw store access is reserved for the authenticated migration control plane.
 * Read-only snapshots must use the final fence rather than the process drain flag.
 */
export function createSourceWriterFence(raw:Store,business:Store=raw){
  const state=()=>raw.get<Fence>(SOURCE_WRITER_FENCE_KEY);
  const assertOpen=async(tx:KeyStore)=>{
    if(await tx.get<Fence>(SOURCE_WRITER_FENCE_KEY))throw new SourceWriterFenced();
  };
  const checkKey=(key:string)=>{
    if(key===SOURCE_WRITER_FENCE_KEY)throw Error('source fence is private control metadata');
  };
  const wrap=(tx:KeyStore):KeyStore=>({
    get:tx.get.bind(tx),list:tx.list.bind(tx),
    put:async<T>(key:string|Record<string,T>,value?:T)=>{
      await assertOpen(tx);
      if(typeof key==='string'){checkKey(key);return tx.put(key,value);}
      Object.keys(key).forEach(checkKey);
      return tx.put(key);
    },
    delete:async key=>{
      await assertOpen(tx);
      (typeof key==='string'?[key]:key).forEach(checkKey);
      return tx.delete(key);
    },
    ...(tx.requestAlarm?{requestAlarm:async(time:number)=>{
      await assertOpen(tx);
      return tx.requestAlarm!(time);
    }}:{}),
  });
  const store:Store={
    ...wrap(business),
    // Never let a direct put/delete race between checking the fence and writing.
    put:<T>(key:string|Record<string,T>,value?:T)=>business.transaction(tx=>
      typeof key==='string'?wrap(tx).put(key,value):wrap(tx).put(key)),
    delete:key=>business.transaction(tx=>wrap(tx).delete(key)),
    transaction:body=>business.transaction(tx=>body(wrap(tx))),
    async setAlarm(time){
      await business.transaction(async tx=>{
        await assertOpen(tx);
        if(!tx.requestAlarm)throw Error('source fence requires transactional alarms');
        await tx.requestAlarm(time);
      });
    },
  };
  return {
    state,store,
    async seal(migrationId:string):Promise<Fence>{
      if(typeof migrationId!=='string'||!migrationId.trim())throw Error('migration identifier required');
      return raw.transaction(async tx=>{
        const existing=await tx.get<Fence>(SOURCE_WRITER_FENCE_KEY);
        if(existing){
          if(existing.migrationId!==migrationId)throw Error('source already fenced by another migration');
          return existing;
        }
        const fence={migrationId,fencedAt:Date.now()};
        await tx.put(SOURCE_WRITER_FENCE_KEY,fence);
        return fence;
      });
    },
  };
}
