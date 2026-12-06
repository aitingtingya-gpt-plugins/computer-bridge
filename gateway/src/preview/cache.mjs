// IndexedDB stores bounded, versioned private blobs; the caller supplies the current authenticated session namespace.
const MAX=96*1024*1024, TTL=8*3600000, ram=new Map(),pending=new Map(),epochs=new Map();
let database,ramBytes=0,writes=Promise.resolve();
const id=(s,k,v,p='all')=>JSON.stringify([s,k,String(v??''),p]);
function db(){if(!database)database=new Promise(resolve=>{
  if(!globalThis.indexedDB){resolve(null);return;}
  const q=indexedDB.open('bridge-private-preview-v1',1);q.onupgradeneeded=()=>{const t=q.result.createObjectStore('items',{keyPath:'id'});t.createIndex('access','access');t.createIndex('scope','scope');};
  q.onsuccess=()=>resolve(q.result);q.onerror=()=>resolve(null);
});return database;}
const jobs=new Set();
function inRam(r){const old=ram.get(r.id);if(old){ramBytes-=old.blob.size;ram.delete(r.id);}ram.set(r.id,r);ramBytes+=r.blob.size;
  while(ramBytes>48*1024*1024||ram.size>512){const v=ram.values().next().value;ram.delete(v.id);ramBytes-=v.blob.size;}}
async function getRow(key){
  let row=ram.get(key);
  if(!row){const d=await db();if(d)row=await new Promise(resolve=>{const q=d.transaction('items').objectStore('items').get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>resolve(null);});}
  if(!row||row.access+TTL<Date.now())return null;
  row.access=Date.now();inRam(row);return row.blob;
}
function store(row){
  if(row.blob.size>MAX)return Promise.resolve();
  inRam(row);
  writes=writes.catch(()=>{}).then(async()=>{const d=await db();if(!d||row.generation!==epoch(row.scope))return;
    await new Promise(resolve=>{const tx=d.transaction('items','readwrite'),t=tx.objectStore('items');t.put(row);
      // A cursor visits sizes/metadata only for pruning; never loads blob bytes into JS.
      let bytes=0,count=0;const q=t.index('access').openCursor(null,'prev');q.onsuccess=()=>{const cursor=q.result;if(!cursor)return;
        const r=cursor.value;bytes+=r.blob.size;if(++count>512||bytes>MAX||r.access+TTL<Date.now())cursor.delete();cursor.continue();};
      tx.oncomplete=tx.onabort=tx.onerror=resolve;});});
  return writes;
}
function epoch(scope){return (epochs.get('*')||0)+':'+(epochs.get(scope)||0);}
export async function cachedBlob(scope,key,version){return getRow(id(scope,key,version));}
export async function rememberBlob(scope,key,blob,version){if(!scope||!(blob instanceof Blob)||await cachedBlob(scope,key,version))return;return store({id:id(scope,key,version),scope,access:Date.now(),blob,generation:epoch(scope)});}
export async function clearPreviewCache(scope){
  epochs.set(scope||'*',(epochs.get(scope||'*')||0)+1);
  for(const job of jobs)if(!scope||job.scope===scope)job.abort();
  for(const [k,r] of ram)if(!scope||r.scope===scope){ram.delete(k);ramBytes-=r.blob.size;}
  await writes.catch(()=>{});const d=await db();if(!d)return;
  await new Promise(resolve=>{const tx=d.transaction('items','readwrite'),t=tx.objectStore('items');if(!scope)t.clear();else {const q=t.index('scope').openKeyCursor(IDBKeyRange.only(scope));q.onsuccess=()=>{const c=q.result;if(c){t.delete(c.primaryKey);c.continue();}};}tx.oncomplete=tx.onabort=tx.onerror=resolve;});
}
export function forbidden(scope){window.dispatchEvent(new CustomEvent('bridge:preview-forbidden',{detail:{scope}}));void clearPreviewCache(scope);}
export const STEP=1024*1024;
export function byteSource(o,signal){
  const scope=o.scope,key=o.key,v=o.version,total=o.size,stem=id(scope,key,v);
  let local=o.blob||null;const valid=epoch(scope);const fs=o.filesystem;
  const u=fs?new URL('/manage/files/preview-data',location.href):o.url?new URL(o.url,location.href):null;
  if(u&&u.origin!==location.origin)throw Error('预览仅支持当前工作台的附件');
  if(fs){u.searchParams.set('device',fs.device);u.searchParams.set('path',fs.path);u.searchParams.set('version',v??'');}
  async function request(a,b,part){
    signal.throwIfAborted();const k=id(scope,key,v,part);
    let blob=await getRow(k);if(blob)return blob;
    const active=pending.get(k);
    if(active&&!active.signal.aborted){try{return await active.promise;}catch(e){if(!active.signal.aborted)throw e;}}
    signal.throwIfAborted();if(epoch(scope)!==valid)throw new DOMException('会话已变化','AbortError');
    const controller=new AbortController(), abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});
    const job={scope,abort};jobs.add(job);
    const promise=(async()=>{const whole=a===0&&b===total;
      const r=await fetch(u,{signal:controller.signal,credentials:'same-origin',cache:'no-store',headers:whole?{}:{Range:`bytes=${a}-${b-1}`}});
      if([401,403].includes(r.status))forbidden(scope);
      if(!r.ok){
        if(r.status===409||fs&&r.status===400&&(await r.json().catch(()=>null))?.code==='file_changed')
          throw Object.assign(Error('文件已更新，请刷新后查看'),{code:'file_changed'});
        throw Error(r.status===403?'文件访问权限已变化':'读取失败（'+r.status+'）');
      }
      if(!whole&&r.status!==206)throw Error('服务器没有返回请求的文件范围');
      const bytes=await r.blob();if(bytes.size!==b-a)throw Object.assign(Error('文件长度已变化，请刷新后查看'),{code:'file_changed'});
      if(epoch(scope)===valid&&!controller.signal.aborted)await store({id:k,scope,access:Date.now(),blob:bytes,generation:valid});return bytes;})();
    const record={signal:controller.signal,promise};pending.set(k,record);
    try{return await promise;}finally{jobs.delete(job);signal.removeEventListener('abort',abort);if(pending.get(k)===record)pending.delete(k);}
  }
  async function full(){signal.throwIfAborted();local??=await cachedBlob(scope,key,v);if(local)return local;
    if(total>4*STEP){const parts=[];for(let n=0;n<total;n+=STEP)parts.push(await request(n,Math.min(total,n+STEP),n));
      local=new Blob(parts,{type:o.mime||parts[0]?.type||''});await rememberBlob(scope,key,local,v);return local;}
    return local=await request(0,total,'all');}
  async function read(a,b){
    signal.throwIfAborted();a=Math.max(0,a);b=Math.min(total,b);if(b<=a)return new Uint8Array();
    local??=await cachedBlob(scope,key,v);if(local||total<=4*STEP){return new Uint8Array(await (local||await full()).slice(a,b).arrayBuffer());}
    const out=new Uint8Array(b-a);
    for(let n=Math.floor(a/STEP)*STEP;n<b;n+=STEP){const end=Math.min(total,n+STEP),p=await request(n,end,n),lo=Math.max(n,a),hi=Math.min(end,b);
      out.set(new Uint8Array(await p.slice(lo-n,hi-n).arrayBuffer()),lo-a);}
    return out;
  }
  return {read,full,url:u?.href,size:total,stem};
}
