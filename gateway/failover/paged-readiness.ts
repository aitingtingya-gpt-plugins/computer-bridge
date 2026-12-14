import {_SHA256} from '@noble/hashes/sha2.js';
import {Buffer} from 'node:buffer';
import type {ComputerHubCore} from '../src/hub';
import type {MigrationModule} from '../src/migration-admission';
import type {KeyStore} from '../src/runtime';

type Words=[number,number,number,number,number,number,number,number];
type Account={id:string;username:string;epoch:number;enabled:boolean;role:string};
type Attachment={id:string;size:number;offset:number;chunks:number;state:string;expires_at?:number;sha256?:string;protocol?:string};
export type ReadinessCursor={phase:'accounts'|'devices'|'references'|'attachments'|'chunks';after?:string;checked:number;
  file?:{key:string;index:number;chain?:Words}};
type Result={done:boolean;checked:number;cursor?:ReadinessCursor};
const chunkSize=262144,metaKey=/^chat-attachment:(t[1-9]\d*):(a[1-9]\d*)$/,chunkKey=/^chat-chunk:(t[1-9]\d*):(a[1-9]\d*):(\d{10})(?::hash)?$/;
const validSHA=(s:unknown)=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const hex=(v:Uint8Array)=>Buffer.from(v).toString('hex');
// Every non-final file chunk ends at a SHA-256 block boundary, so the eight
// chaining words and byte offset suffice. No attachment bytes enter the cursor.
class FileHash extends _SHA256{
  constructor(previous:Words|undefined,bytes:number){super();if(previous){this.set(...previous);this.length=bytes;}}
  checkpoint():Words{if(this.pos!==0)throw Error('attachment checkpoint is not block aligned');return this.get();}
}
function checkMeta(key:string,m:Attachment){
  const parts=metaKey.exec(key);
  if(!parts||!m||m.id!==parts[2]||!Number.isSafeInteger(m.size)||m.size<0||
    !Number.isSafeInteger(m.offset)||m.offset<0||m.offset>m.size||m.chunks!==Math.ceil(m.offset/chunkSize)||
    !(m.state==='ready'?m.size===m.offset&&validSHA(m.sha256):
      m.state==='uploading'&&Number.isSafeInteger(m.expires_at)&&m.expires_at!>0))
    throw Error('invalid attachment metadata');
  return parts;
}
/** Private cursor is owned by the addressed target and bound to its sealed
 * module. Each call verifies a few metadata rows or one actual attachment chunk. */
export async function checkReadinessPage(core:ComputerHubCore,store:KeyStore,module:MigrationModule,cursor?:ReadinessCursor):Promise<Result>{
  let c:ReadinessCursor=cursor??{phase:module==='chat'?'attachments':module==='devices'?'devices':'accounts',checked:0};
  const more=(next:ReadinessCursor):Result=>({done:false,checked:next.checked,cursor:next});
  const done=(checked:number):Result=>({done:true,checked});
  if(module==='accounts'){
    if(!cursor){const admin=await store.get<Account>('account:u1');
      if(!admin?.enabled||admin.role!=='admin')throw Error('persisted administrator required for readiness');}
    const rows=await store.list<Account>({prefix:'account:',startAfter:c.after,limit:4});
    for(const [k,a] of rows){
      if(k!=='account:'+a.id||typeof a.username!=='string'||await store.get('account-name:'+a.username.toLowerCase())!==a.id)
        throw Error('account index does not match copied record');
      const auth=await core.accounts.authenticate({id:a.id,epoch:a.epoch});
      if((a.enabled?(auth?.id!==a.id||auth.epoch!==a.epoch):auth!==null)||await core.accounts.authenticate({id:a.id,epoch:a.epoch+1})!==null)
        throw Error('account epoch does not reauthenticate correctly');
      c={...c,after:k,checked:c.checked+1};
    }return rows.size===4?more(c):done(c.checked);
  }
  if(module==='devices'){
    if(!cursor&&await core.accounts.authorizedDeviceScopes(await core.accounts.require('u1'))!==null)throw Error('administrator device authorization disagrees');
    const refs=c.phase==='references';
    const rows=await store.list<{id:string;key_hash:string;index:string}>({prefix:refs?'reference:c':'device:',startAfter:c.after,limit:8});
    for(const [k,v] of rows){
      if(refs){if(typeof v.index!=='string'||await store.get(v.index)!==v.id)throw Error('device reference index does not round-trip');}
      else if(k!=='device:'+v.id||!v.key_hash)throw Error('device key metadata missing');
      c={...c,after:k,checked:c.checked+(refs?0:1)};
    }return rows.size===8?more(c):refs?done(c.checked):more({checked:c.checked,phase:'references'});
  }
  if(module==='remote'){
    const modules=await core.modules.list(),times=await store.get<Record<string,number>>('runtime:deadlines');
    if(!Array.isArray(modules)||times&&Object.values(times).some(v=>!Number.isFinite(v)||v<0))throw Error('remote registry or deadline corrupt');
    return done(modules.length);
  }
  if(c.phase==='chunks'){
    // In addition to reading each declared chunk by number, scan the actual
    // index so an undeclared chunk or a hash with no parent cannot be hidden.
    const rows=await store.list({prefix:'chat-chunk:',startAfter:c.after,limit:1});
    if(!rows.size)return done(c.checked);
    const k=rows.keys().next().value!,p=chunkKey.exec(k);if(!p)throw Error('malformed attachment chunk key');
    const meta=await store.get<Attachment>('chat-attachment:'+p[1]+':'+p[2]);
    if(!meta||Number(p[3])>=meta.chunks)throw Error('orphan attachment chunk');
    return more({...c,after:k});
  }
  let file=c.file,meta:Attachment;
  if(file){const value=await store.get<Attachment>(file.key);if(!value)throw Error('attachment metadata disappeared');meta=value;}
  else {
    const rows=await store.list<Attachment>({prefix:'chat-attachment:',startAfter:c.after,limit:1}),first=rows.entries().next();
    if(first.done)return more({phase:'chunks',checked:c.checked});
    file={key:first.value[0],index:0};meta=first.value[1];
  }
  const [,chat,attachment]=checkMeta(file.key,meta);
  if(!file.index&&!await store.get('chat:'+chat))throw Error('attachment has no installed conversation');
  const digest=meta.state==='ready'?new FileHash(file.chain,file.index*chunkSize):null;
  if(file.index<meta.chunks){
    const key='chat-chunk:'+chat+':'+attachment+':'+String(file.index).padStart(10,'0');
    const [value,expected]=await Promise.all([store.get<string>(key),store.get<string>(key+':hash')]);
    const size=Math.min(chunkSize,meta.offset-file.index*chunkSize);
    if(typeof value!=='string'||value.length!==Math.ceil(size/3)*4)throw Error('missing or truncated attachment chunk');
    const bytes=Buffer.from(value,'base64');
    if(bytes.byteLength!==size||bytes.toString('base64')!==value)throw Error('invalid attachment chunk encoding');
    if(expected===undefined?meta.protocol!=='tus':hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))!==expected)throw Error('attachment chunk digest mismatch');
    digest?.update(bytes);
    if(file.index+1<meta.chunks)return more({...c,file:{key:file.key,index:file.index+1,chain:digest?.checkpoint()}});
  }
  if(digest&&hex(digest.digest())!==meta.sha256)throw Error('attachment digest mismatch');
  return more({phase:'attachments',after:file.key,checked:c.checked+1});
}
