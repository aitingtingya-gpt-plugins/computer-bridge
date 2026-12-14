import type {KeyStore,Store} from '../src/runtime';
import {SOURCE_WRITER_FENCE_KEY} from '../src/source-writer-fence';
import {JOURNAL_HEAD,JOURNAL_ROOT,withAtomicBridgeJournal} from './bridge-atomic-journal';
import {businessReplica} from './bridge-business-replica';
import {cowReplicaSnapshot} from './cow-replica-snapshot';
import {isPagedReplicaControlKey} from './paged-replica-snapshot';

export const sharedHubReplicationPrefix='/__bridge_failover/business-';
const safeGet=new Set(['bounds','cursor']);
const sourceOnly=new Set([
  ...safeGet,'delta','snapshot','snapshot-page','manifest-slice','snapshot-pin','snapshot-pinned-page',
  'snapshot-unpin','snapshot-cow-prune',
]);
const encoder=new TextEncoder();
const deny=(error:string,status:number)=>Response.json({error},{status,headers:{'cache-control':'no-store'}});

type Options={
  readNativeAlarm:(tx:KeyStore)=>Promise<number|null>;
  isControlKey?:(key:string)=>boolean;
  now?:()=>number;
};

/** Uses the current named Hub's own storage, not a new generation or actor.
 * Only writes through applicationStore are captured. This does not assert
 * completeness of records, including OAuth, in any separate namespace. */
export function createSharedHubReplication(storage:Store,{readNativeAlarm,isControlKey,now}:Options){
  const privateKey=(key:string)=>key===SOURCE_WRITER_FENCE_KEY||isControlKey?.(key)===true;
  const businessKey=(key:string)=>!privateKey(key)&&key!=='runtime:alarm'&&
    !key.startsWith(JOURNAL_ROOT)&&!isPagedReplicaControlKey(key);
  const cow=cowReplicaSnapshot(storage,{
    business:businessKey,watermark:async tx=>await tx.get<number>(JOURNAL_HEAD)??0,
    alarm:readNativeAlarm,now,
  });
  const journal=withAtomicBridgeJournal(cow.captureStore);
  const source=businessReplica(storage,{
    role:async tx=>await tx.get(SOURCE_WRITER_FENCE_KEY)?'blocked':'active',
    isControlKey:privateKey,readNativeAlarm,cow,
  });
  return {
    applicationStore:journal.store,
    async fetch(request:Request,{token,bridgeSecret}:{token:string|undefined;bridgeSecret:string}):Promise<Response|null>{
      const {pathname}=new URL(request.url);
      if(!pathname.startsWith(sharedHubReplicationPrefix))return null;
      const supplied=encoder.encode(request.headers.get('authorization')??'');
      const expected=encoder.encode('Bearer '+token);
      if(!token||token.length<32||token===bridgeSecret||supplied.length!==expected.length||
        !crypto.subtle.timingSafeEqual(supplied,expected))return deny('replication_unauthorized',401);
      const action=pathname.slice(sharedHubReplicationPrefix.length);
      if(!sourceOnly.has(action))return deny('source_operation_not_found',404);
      if(request.method!=='POST'&&(request.method!=='GET'||!safeGet.has(action)))
        return deny('source_method_not_allowed',405);
      if(await storage.get(SOURCE_WRITER_FENCE_KEY))return deny('source_writer_fenced',409);
      const input=request.method==='GET'?new Request(request.url,{method:'POST',body:'{}'}):request;
      const output=await source.control(input,action);
      const response=new Response(output.body,output);
      response.headers.set('cache-control','no-store');
      return response;
    },
  };
}
