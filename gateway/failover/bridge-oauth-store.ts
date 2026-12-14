import type {KeyStore,Store} from '../src/runtime';

const root='__bridge_oauth:';
export const oauthStoragePrefix=root;
export function oauthStorageKey(key:string){
  if(!key)throw Error('invalid OAuth storage key');
  return root+key;
}
export const isOAuthStorageKey=(key:string)=>key.startsWith(root);
export type OAuthRecord={value:string;expires:number|null;metadata:unknown};
type ListOptions={prefix?:string;cursor?:string;limit?:number};
export type LegacyOAuthRead={
  get(key:string):Promise<string|null>;
  list(options:ListOptions):Promise<{keys:{name:string;expiration?:number;metadata?:unknown}[];list_complete:boolean;cursor:string}>;
};

/** OAuth provider's text/JSON KV subset backed by the same durable Store and
 * atomic journal as account state. An absent read is never cached locally or
 * at a provider edge. Supplying raw staging storage avoids recording imports
 * as new source writes. */
export function consistentOAuthKV(storage:KeyStore, now:()=>number=Date.now, legacy?:LegacyOAuthRead){
  const active=(record:OAuthRecord)=>record.expires===null||record.expires>now()/1000;
  const local=(key:string)=>storage.get<OAuthRecord>(oauthStorageKey(key));
  const parentRevoked=async (key:string)=>{
    const parts=key.split(':');
    if(parts.length!==4||parts[0]!=='token')return false;
    const grant=await local(`grant:${parts[1]}:${parts[2]}`);
    return grant!==undefined&&!active(grant);
  };
  const read=async (key:string)=>{
    const record=await local(key);
    const value=record?(active(record)?record.value:null):await legacy?.get(key)??null;
    // A copied bearer still has the same parents after the fallback is removed.
    if(value===null||!/^token:[^:]+:[^:]+:[^:]+$/.test(key))return value;
    if(await parentRevoked(key))return null;
    const clientId=JSON.parse(value).grant?.clientId;
    const client=typeof clientId==='string'&&clientId?await local(`client:${clientId}`):undefined;
    return client&&!active(client)?null:value;
  };
  return {
    async get(key:string,type?:string|{type?:string}){
      const value=await read(key);
      if(value===null)return null;
      return (typeof type==='string'?type:type?.type)==='json'?JSON.parse(value):value;
    },
    async put(key:string,value:string,opts:{expiration?:number;expirationTtl?:number;metadata?:unknown}={}){
      const at=Math.floor(now()/1000);
      const expires=opts.expiration??(opts.expirationTtl===undefined?null:at+opts.expirationTtl);
      if(expires!==null&&!Number.isSafeInteger(expires))throw Error('invalid OAuth expiration');
      const record:OAuthRecord={value,expires,metadata:opts.metadata??null};
      await storage.put(oauthStorageKey(key),record);
    },
    async delete(key:string){
      if(legacy||key.startsWith('grant:')||key.startsWith('client:'))
        await storage.put(oauthStorageKey(key),{value:'',expires:0,metadata:null});
      else await storage.delete(oauthStorageKey(key));
    },
    async list(opts:ListOptions={}){
      const prefix=root+(opts.prefix??''),limit=opts.limit??1000;
      const cursor=opts.cursor??'';
      if(!Number.isInteger(limit)||limit<1||limit>1000)throw Error('invalid OAuth listing page');
      // Separate local and inherited walks. Provider list consumers use opaque
      // cursors and expect at most `limit` results, including across deletes.
      if(cursor.startsWith('legacy:')){
        // A cursor issued after the complete local walk has no remaining keys
        // on a migrated, self-contained node.
        if(!legacy)return {keys:[],list_complete:true,cursor:''};
        const page=await legacy.list({prefix:opts.prefix,limit,cursor:cursor.slice(7)||undefined});
        const overlays=await Promise.all(page.keys.map(key=>local(key.name)));
        return {...page,keys:page.keys.filter((key,index)=>!overlays[index]&&
          (key.expiration===undefined||key.expiration>now()/1000)),
          cursor:page.list_complete?'':`legacy:${page.cursor}`};
      }
      const after=cursor.startsWith('local:')?cursor.slice(6):cursor;
      const startAfter=after?oauthStorageKey(after):undefined;
      if(startAfter&&!startAfter.startsWith(prefix))
        throw Error('invalid OAuth listing page');
      const rows=await storage.list<OAuthRecord>({prefix,...(startAfter?{startAfter}:{}),limit});
      const last=[...rows.keys()].at(-1);
      const keys=[...rows].flatMap(([key,record])=>!active(record)?[]:[{
        name:key.slice(root.length),expiration:record.expires??undefined,metadata:record.metadata,
      }]);
      // An entire physical page may be logically expired. Advance the cursor
      // over that page while reporting no records, rather than dropping its tail.
      if(rows.size===limit&&last)return {keys,list_complete:false,cursor:(legacy?'local:':'')+last.slice(root.length)};
      return {keys,list_complete:!legacy,cursor:legacy?'legacy:':''};
    },
  };
}

/** Write and compare the exact staged record in the caller's transaction.
 * Use raw reads so that past expiry cannot be mistaken for a partial copy. */
export async function stageOAuthRecord(tx:KeyStore,key:string,record:OAuthRecord){
  const storageKey=oauthStorageKey(key);
  await tx.put(storageKey,record);
  if(JSON.stringify(await tx.get(storageKey))!==JSON.stringify(record))
    throw Error('OAuth target readback differs');
}

export type OAuthBaseline={
  namespace:string;
  watermark:string;
  rows:number;
  digest:string;
};
/** A trusted authority must attest the exact legacy namespace, frozen history
 * and exact post-revocation image. A KV list or matching repeats are not such
 * evidence. Verify the imported DO image before using it for authorization. */
export async function verifyOAuthBaseline(storage:Store,expected:OAuthBaseline,
  attest:(baseline:Readonly<OAuthBaseline>)=>Promise<boolean>){
  const proof=Object.freeze({...expected});
  if(!proof.namespace||!proof.watermark||!Number.isSafeInteger(proof.rows)||proof.rows<0||
    !/^[a-f0-9]{64}$/.test(proof.digest)||await attest(proof)!==true)return false;
  return storage.transaction(async tx=>{
    let rows=0,digest='0'.repeat(64),startAfter:string|undefined;
    for(;;){
      const page=await tx.list<OAuthRecord>({prefix:root,startAfter,limit:64});
      for(const [key,record] of page){
        if(!key.startsWith(root)||startAfter===key||++rows>proof.rows)return false;
        startAfter=key;
        const bytes=new TextEncoder().encode(JSON.stringify([digest,key.slice(root.length),
          record.value,record.expires,record.metadata]));
        digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
          b=>b.toString(16).padStart(2,'0')).join('');
      }
      if(page.size<64)return rows===proof.rows&&digest===proof.digest;
    }
  });
}
