// Human workbench transfers: use the same executor receipts, offsets and digest as the CLI.
import {sha256} from '@noble/hashes/sha2.js';
const MiB=1024*1024, BLOCK=8*MiB, encoder=new TextEncoder();
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
const textSize=n=>n<1024?n+' B':n<MiB?(n/1024).toFixed(1)+' KB':(n/MiB).toFixed(1)+' MB';
const abort=()=>new DOMException('已暂停','AbortError');
const create=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const dbVersion=1;
function records(scope){
 let opening;
 const db=()=>opening??=new Promise((ok,no)=>{const r=indexedDB.open('bridge-fs-transfer-queue',dbVersion);
  r.onupgradeneeded=()=>r.result.createObjectStore('jobs',{keyPath:'key'}).createIndex('scope','scope');
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 async function tx(mode,op){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('jobs',mode),r=op(t.objectStore('jobs'));t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>no(t.error||r.error)})}
 return {list:()=>tx('readonly',s=>s.index('scope').getAll(scope)),put:j=>tx('readwrite',s=>s.put({...j,scope,key:[scope,j.id]})),del:id=>tx('readwrite',s=>s.delete([scope,id]))};
}
async function hashBlob(blob,signal,hash=sha256.create(),progress){for(let p=0;p<blob.size;p+=MiB){
 signal?.throwIfAborted();hash.update(new Uint8Array(await blob.slice(p,p+MiB).arrayBuffer()));progress?.(Math.min(p+MiB,blob.size))}return hash}
async function request(url,options={}){const r=await fetch(url,{...options,cache:'no-store'});if(!r.ok){
 const body=await r.json().catch(()=>({}));throw Object.assign(new Error(body.error||('传输请求失败 '+r.status)),{status:r.status,code:body.error})}return r}
function numberHeader(r,k){const v=r.headers.get(k);if(v===null||!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('无效的传输偏移');return Number(v)}
async function stageRoot(scope){const root=await navigator.storage.getDirectory();const folder=await root.getDirectoryHandle('computer-bridge-transfers',{create:true});
 return folder.getDirectoryHandle(hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(scope)))),{create:true})}
// A committed file per extent avoids copying an ever-growing file on every checkpoint.
// Each record is named by its real byte offset; an interrupted open extent is empty.
async function segments(dir){
 const files=[];for await(const [k,h] of dir.entries())if(/^\d+$/.test(k)&&h.kind==='file'){const file=await h.getFile();if(file.size)files.push({at:Number(k),file})}
 files.sort((a,b)=>a.at-b.at);let end=0;for(const f of files){if(f.at!==end)throw Error('本地暂存不连续，请取消后重试');end+=f.file.size}return {files,end};
}
async function staging(dir,signal,progress){
 const previous=await segments(dir);let at=previous.end,written=0,w=null,hash=sha256.create();
 for(const f of previous.files)await hashBlob(f.file,signal,hash);
 async function checkpoint(){if(!w)return;await w.close();w=null;at+=written;written=0}
 return {offset:at,hash,async write(chunk){while(chunk.length){
  if(!w)w=await (await dir.getFileHandle(String(at),{create:true})).createWritable();const n=Math.min(BLOCK-written,chunk.length);
  await w.write(chunk.subarray(0,n));hash.update(chunk.subarray(0,n));written+=n;progress(at+written);
  if(written===BLOCK)await checkpoint();chunk=chunk.subarray(n)}},close:checkpoint,abort:async()=>{await w?.abort().catch(()=>{});w=null}};
}
// The native picker is the only authority to write the selected destination. Until
// close(), changes are transactional; a failed checksum cannot replace its contents.
async function direct(j,signal,progress,checkpoint){
 const local=await j.handle.getFile(),hash=sha256.create(),offset=j.saved||0;
 if(offset){if(local.size!==offset)throw Error('本地续传文件已改变');await hashBlob(local,signal,hash);if(hex(hash.clone().digest())!==j.prefix)throw Error('本地续传文件已改变')}
 let w=await j.handle.createWritable({keepExistingData:!!offset}),position=offset;
 if(offset)await w.seek(offset);
 return {offset,hash,async write(chunk){await w.write(chunk);hash.update(chunk);position+=chunk.length;progress(position)},
  async close(){if(!w)return;await w.close();w=null;await checkpoint(position,hex(hash.clone().digest()))},async abort(){if(w)await w.abort().catch(()=>{});w=null}};
}
const names={queued:'等待中',checking:'正在校验',running:'传输中',paused:'已暂停',offline:'连接中断',failed:'失败',ready:'可保存',done:'已完成',external:'已交给浏览器',cancelled:'已取消',cancelling:'正在取消'};
const finished=new Set(['done','external','cancelled']);
function mountPortraitTray(root,jobs){
 const workspace=root.closest('#files'),entries=[...workspace.querySelectorAll('#fm-phone-transfers,#fm-preview-transfers')];
 const dialog=create('dialog'),heading=create('header'),title=create('h2','文件传输'),empty=create('p','没有文件传输'),close=create('button','完成');
 dialog.id='fm-transfer-dialog';title.id='fm-transfer-title';dialog.setAttribute('aria-labelledby',title.id);
 close.type='button';close.onclick=()=>dialog.close();heading.append(title,close);dialog.append(heading,empty);root.after(dialog);
 let opener;
 function paint(){const portrait=workspace.dataset.portrait==='true';let saving=0,pending=0;
  for(const j of jobs.values())if(j.state==='ready')saving++;else if(!finished.has(j.state))pending++;
  const hasEntries=!!root.childNodes.length;root.hidden=!hasEntries;empty.hidden=hasEntries;
  const count=saving||pending,label=['文件传输',saving&&`${saving} 个待保存`,pending&&`${pending} 个未结束`].filter(Boolean).join('，');
  for(const entry of entries){entry.hidden=!portrait||!hasEntries;if(entry.getAttribute('aria-label')!==label){entry.title=label;entry.setAttribute('aria-label',label);
   entry.dataset.count=count>99?'99+':count?String(count):'';entry.dataset.ready=String(!!saving)}}
  if(!portrait&&dialog.open)dialog.close();
 }
 for(const entry of entries){entry.setAttribute('aria-expanded','false');entry.onclick=()=>{
  opener=entry;entry.setAttribute('aria-expanded','true');dialog.append(root);dialog.showModal();close.focus({preventScroll:true});
 }}
 dialog.onclick=e=>{if(e.target===dialog){const box=dialog.getBoundingClientRect();if(e.clientX<box.left||e.clientX>=box.right||e.clientY<box.top||e.clientY>=box.bottom)dialog.close()}};
 dialog.onclose=()=>{dialog.before(root);opener.setAttribute('aria-expanded','false');if(workspace.dataset.portrait==='true'&&window.bridgeWorkbenchActive!==false){
  const target=opener.hidden?workspace.querySelector(workspace.classList.contains('view-preview')?'#preview-download':'#fm-phone-path'):opener;target?.focus({preventScroll:true})}opener=null};
 const changes=new MutationObserver(paint);changes.observe(workspace,{attributes:true,attributeFilter:['data-portrait']});changes.observe(root,{childList:true});
 window.addEventListener('workbench:deactivate',()=>{if(dialog.open)dialog.close()});
 root.setAttribute('aria-label','文件传输');paint();return paint;
}
export function mountTransferQueue({root,api,csrf,scope,onUploaded,cachedFile}){
 const db=records(scope),jobs=new Map(),runtime=new Map();const active=new Set();let disabled=false,loaded=false,stage;
 const paintTray=mountPortraitTray(root,jobs);
 const base=()=>stage??=stageRoot(scope);
 function context(id){if(!runtime.has(id))runtime.set(id,{});return runtime.get(id)}
 async function persist(j){if(!jobs.has(j.id))return;j.updated=Date.now();await db.put({...j})}
 function render(){
  for(const j of jobs.values()){const r=context(j.id);if(!r.row){r.row=create('div');r.row.className='file-job';r.name=create('strong');r.state=create('span');r.prog=create('progress');r.speed=create('small');r.actions=create('span');r.actions.className='file-job-actions';r.row.append(r.name,r.state,r.prog,r.speed,r.actions);root.append(r.row)}
   r.name.textContent=(j.direction==='upload'?'↑ ':'↓ ')+j.name;r.name.title=j.path;r.prog.max=Math.max(1,j.size||1);r.prog.value=j.state==='done'||j.state==='ready'?r.prog.max:j.offset||0;
   r.state.textContent=names[j.state]+(j.error?' · '+j.error:'');r.speed.textContent=textSize(j.offset||0)+' / '+textSize(j.size||0)+(j.state==='running'&&r.speedValue?' · '+textSize(r.speedValue)+'/s':'');
   const signature=j.state+':'+(j.waitFile?'file':'');if(signature===r.controls)continue;r.controls=signature;r.actions.replaceChildren();
   const btn=(title,fn,className='')=>{const b=create('button',title);b.type='button';b.className=className;b.onclick=()=>Promise.resolve(fn()).catch(e=>{if(e.name!=='AbortError'){j.error=e.message;render()}});r.actions.append(b)};
   if(['running','checking','queued'].includes(j.state))btn('暂停',()=>pause(j));
   if(['paused','offline','failed'].includes(j.state))btn(j.waitFile?'选择原文件':'继续',()=>resume(j));
   if(j.state==='ready')btn('保存文件',()=>exportJob(j),'file-job-save');
   if(!['cancelled','done','external','cancelling'].includes(j.state))btn('取消',()=>cancel(j));else if(j.state!=='cancelling')btn('移除',()=>remove(j));
  }paintTray()}
 async function status(j,state,error=''){if(!jobs.has(j.id))return;j.state=state;j.error=error;render();await persist(j)}
 function progress(j,n){const r=context(j.id),now=performance.now();j.offset=n;if(!r.sample||n<r.sample.n)r.sample={n,t:now};if(now-r.sample.t>500){r.speedValue=Math.round((n-r.sample.n)*1000/(now-r.sample.t));r.sample={n,t:now}}
  if(!r.frame||now-r.frame>160){r.frame=now;render()}}
 async function removeStage(j){if(!navigator.storage?.getDirectory||j.direction!=='download'||j.handle&&!j.staged)return;try{await (await base()).removeEntry(j.id,{recursive:true})}catch(e){if(e.name!=='NotFoundError')throw e}}
 async function remove(j){jobs.delete(j.id);context(j.id).row?.remove();runtime.delete(j.id);render();await Promise.all([db.del(j.id),removeStage(j)])}
 function pause(j){const r=context(j.id);if(r.ctrl){r.ctrl.abort(abort());return}return status(j,'paused')}
 async function ticket(j,signal){const extra=j.direction==='upload'?{size:j.size,sha256:j.digest,overwrite:!!j.overwrite}:{};
  const t=await api(j.direction+'_begin',{path:j.path,request_key:j.id,...extra},signal,j.device);
  if(j.digest&&j.digest!==t.sha256||j.size!=null&&j.size!==t.size)throw Error('远端文件已经改变，请重新选择');
  j.ticket=t.url;j.digest=t.sha256;j.size=t.size;await persist(j);return t}
 const headers={'x-csrf-token':csrf};
 async function uploadJob(j,signal){const rt=context(j.id);
  if(!j.digest){if(!rt.file){j.waitFile=true;return status(j,'paused','请选择原文件')}await status(j,'checking');
   const h=await hashBlob(rt.file,signal);j.digest=hex(h.digest());await persist(j)}
  let t;try{t=await ticket(j,signal)}catch(e){if(e.code!=='file_exists'||j.overwrite||!confirm('覆盖「'+j.name+'」？'))throw e;j.overwrite=true;t=await ticket(j,signal)}
  const head=await request(t.url,{method:'HEAD',signal});let p=numberHeader(head,'Upload-Offset');
  if(p>j.size||numberHeader(head,'Upload-Length')!==j.size||head.headers.get('X-Content-SHA256')!==j.digest)throw Error('远端续传信息不一致');
  const phase=head.headers.get('X-Transfer-State');if(phase!=='completed'){
   if(!rt.file&&p<j.size){j.waitFile=true;j.offset=p;return status(j,'paused','请选择原文件')}
   await status(j,'running');progress(j,p);while(p<j.size){signal.throwIfAborted();const end=Math.min(j.size,p+Math.min(t.max_patch_size||MiB,BLOCK));const ack=await request(t.url,{method:'PATCH',headers:{...headers,'content-type':'application/octet-stream','upload-offset':String(p)},body:rt.file.slice(p,end),signal});
    if(numberHeader(ack,'Upload-Offset')!==end)throw Error('电脑确认的偏移不匹配');p=end;progress(j,p);await persist(j)}
   await request(t.url+'/commit',{method:'POST',headers,signal})}
  j.offset=j.size;await status(j,'done');const file=rt.file;rt.file=null;await Promise.resolve(onUploaded?.({device:j.device,path:j.path,dir:j.dir,file})).catch(e=>{j.error='已保存；目录刷新失败：'+e.message;render()});
 }
 async function acknowledgeDownload(j,signal,renew){const t=renew?await ticket(j,signal):{url:j.ticket};
  await request(t.url+'/commit',{method:'POST',headers,signal});await status(j,j.verified,j.exportNote||'')}
 async function verifiedDownload(j,signal,state,note=''){j.verified=state;j.exportNote=note;await persist(j);return acknowledgeDownload(j,signal,false)}
 async function downloadJob(j,signal){if(j.verified)return acknowledgeDownload(j,signal,true);
  await status(j,'checking');const t=await ticket(j,signal);
  if(!j.handle&&!navigator.storage?.getDirectory){const a=create('a');a.href=t.url;a.download=j.name;a.click();return status(j,'external')}
  // A paused download may publish a partial prefix only into a newly chosen empty
  // file. Stage replacements separately so cancelling never truncates existing work.
  if(j.handle&&!j.staged&&!j.saved){const old=await j.handle.getFile();if(old.size){j.staged=true;j.original={size:old.size,modified:old.lastModified};await persist(j)}}
  const dir=j.handle&&!j.staged?null:await (await base()).getDirectoryHandle(j.id,{create:true});
  const sink=!dir?await direct(j,signal,n=>progress(j,n),async(n,prefix)=>{j.saved=n;j.prefix=prefix;await persist(j)}):await staging(dir,signal,n=>progress(j,n));
  let off=sink.offset,integrity=false;try{
   if(off>j.size)throw Error('本地进度超过远端文件大小');j.offset=off;await status(j,'running');signal.throwIfAborted();
   if(off<j.size){let blob;if(!off&&cachedFile){try{blob=await cachedFile({path:j.path,name:j.name,size:j.size,version:j.version},j.device)}catch{}}
    let body;if(blob&&blob.size===j.size)body=blob.stream();else{
     const etag='"'+j.digest+'"';const res=await request(t.url,{headers:{Range:'bytes='+off+'-','If-Range':etag},signal});
     if(res.status!==206||res.headers.get('ETag')!==etag||res.headers.get('Content-Range')!=='bytes '+off+'-'+(j.size-1)+'/'+j.size){await res.body?.cancel();throw Error('下载文件或续传位置已经改变')}body=res.body}
    const reader=body.getReader();try{for(;;){signal.throwIfAborted();const {value,done}=await reader.read();if(done)break;
     if(off+value.length>j.size)throw Error('远端文件超出声明长度');await sink.write(value);off+=value.length}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
   }
   if(off!==j.size)throw Error('下载中断，尚未收到全部字节');if(hex(sink.hash.clone().digest())!==j.digest){integrity=true;throw Error('SHA256 校验失败，未保存')}
   await sink.close();j.offset=j.size;
   if(j.staged){const local=await j.handle.getFile();
    if(local.size!==j.original.size||local.lastModified!==j.original.modified){await verifiedDownload(j,signal,'ready','本地目标已变化，请另选位置');return}
    const {files}=await segments(dir);await writeSelected(j.handle,files,signal);await removeStage(j)}
   await verifiedDownload(j,signal,j.handle?'done':'ready');
  }catch(e){if(integrity){await sink.abort();await removeStage(j);j.offset=j.saved||0}else{await sink.close()}throw e}finally{sink.hash.destroy()}
 }
 async function writeSelected(handle,files,signal){const w=await handle.createWritable();try{for(const {file} of files){signal?.throwIfAborted();await w.write(file)}await w.close()}catch(e){await w.abort().catch(()=>{});throw e}}
 async function exportJob(j){let selected;const picker=window.showSaveFilePicker;
  if(picker){try{selected=await picker.call(window,{suggestedName:j.name})}catch(e){if(e.name==='AbortError')return;throw e}}
  await api('open',{},undefined,j.device);const {files,end}=await segments(await (await base()).getDirectoryHandle(j.id));if(end!==j.size)throw Error('暂存文件不完整');
  if(selected){await writeSelected(selected,files);await removeStage(j);await status(j,'done')
  }else{const blob=new Blob(files.map(f=>f.file));const url=URL.createObjectURL(blob);const a=create('a');a.href=url;a.download=j.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000);
   await status(j,'external')}
 }
 async function cancel(j){const rt=context(j.id);rt.cancel=true;rt.ctrl?.abort(abort());await status(j,'cancelling');try{await rt.active?.catch(()=>{});
   if(j.ticket&&!j.verified){let res=await fetch(j.ticket,{method:'DELETE',headers});if(res.status===410){await ticket(j);res=await fetch(j.ticket,{method:'DELETE',headers})}if(!res.ok&&res.status!==410)throw Error('电脑尚未确认取消（'+res.status+'）')}
   await removeStage(j);await status(j,'cancelled');rt.file=null
  }catch(e){await status(j,'failed',e.message)}finally{rt.cancel=false}}
 async function resume(j){const r=context(j.id);
  if(j.waitFile){const input=create('input');input.type='file';input.onchange=async()=>{try{const f=input.files[0];if(!f)return;if(f.size!==j.size||j.digest&&hex((await hashBlob(f)).digest())!==j.digest)throw Error('所选文件与原文件不一致');r.file=f;j.waitFile=false;await status(j,'queued');pump()}catch(e){await status(j,'paused',e.message)}};input.click();return}
  if(j.handle?.requestPermission&&await j.handle.requestPermission({mode:'readwrite'})!=='granted')return;
  await status(j,'queued');pump()}
 async function run(j){const r=context(j.id),ctrl=r.ctrl=new AbortController();r.sample=null;r.speedValue=0;
  try{if(j.direction==='upload')await uploadJob(j,ctrl.signal);else await downloadJob(j,ctrl.signal)}
  catch(e){if(!disabled&&!r.cancel)await status(j,ctrl.signal.aborted?'paused':!navigator.onLine||e instanceof TypeError?'offline':'failed',ctrl.signal.aborted?'':(j.verified?'文件已校验，电脑确认待重试：':'')+e.message)}
  finally{r.ctrl=null}}
 function pump(){if(!loaded||disabled)return;
  for(const j of jobs.values()){if(active.size>=2)break;if(j.state!=='queued'||active.has(j.id))continue;
   active.add(j.id);const rt=context(j.id);const start=()=>!disabled&&j.state==='queued'&&!rt.cancel?run(j):undefined;const execute=async()=>{const locks=navigator.locks;if(!locks)return start();
    return locks.request('bridge-transfer-'+j.id,{ifAvailable:true},async lock=>{if(!lock)return status(j,'paused','正在另一个标签页传输');return start()})};
   rt.active=execute().catch(e=>{j.state='failed';j.error=e.message;render()}).finally(()=>{active.delete(j.id);rt.active=null;pump()})
  }}
 async function add(j,file){await ready;if(disabled)return;jobs.set(j.id,j);context(j.id).file=file;await status(j,'queued');pump()}
 const fresh=(direction,name,path,device,size)=>({id:crypto.randomUUID(),direction,name,path,device,size,offset:0,state:'queued',created:Date.now()});
 const ready=(async()=>{try{for(const j of await db.list()){if(disabled)return;if(['queued','checking','running','cancelling'].includes(j.state))j.state='paused';jobs.set(j.id,j)}
   loaded=true;render();pump()}catch(e){root.hidden=false;root.textContent='无法打开传输队列：'+e.message;throw e}})();
 const download=(f,d,handle)=>add({...fresh('download',f.name,f.path,d,f.size),version:f.version,handle});
 async function clear(){disabled=true;await ready.catch(()=>{});for(const j of jobs.values())context(j.id).ctrl?.abort(abort());await Promise.all([...jobs.values()].map(async j=>{await context(j.id).active?.catch(()=>{});await remove(j)}));}
 window.addEventListener('workbench:clear',()=>{clear().catch(()=>{})});window.addEventListener('pagehide',()=>{for(const id of active)context(id).ctrl?.abort(abort())});
 return {upload:(file,dir,device)=>{const sep=dir.startsWith('/')?'/':'\\';return add({...fresh('upload',file.name,dir.endsWith(sep)?dir+file.name:dir+sep+file.name,device,file.size),dir},file)},
  download,async downloadTo(f,d){if(!window.showSaveFilePicker)return download(f,d);let handle;try{handle=await window.showSaveFilePicker({suggestedName:f.name})}catch(e){if(e.name==='AbortError')return;throw e}return download(f,d,handle)},clear};
}
