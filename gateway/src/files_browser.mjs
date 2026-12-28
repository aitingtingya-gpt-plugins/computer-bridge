import {mountFileActions} from './file_actions.mjs';
import {mountEditor} from './file_editor.mjs';
import {mountTransferQueue} from './file_queue.mjs';
import {mountTerminals} from './remote_terminals.mjs';
import {styleFileActions} from './file_actions_style.mjs';
import {icon} from './file_icons';
import {mountFileLayout} from './file_panes.mjs';
import {mountPortrait} from './file_portrait.mjs';
import {mountDesktopView} from './desktop_view.mjs';
const $=id=>document.getElementById(id),files=$('files'),csrf=files.dataset.nonce;
const loginScope=document.documentElement.dataset.previewScope||csrf;
const revisions=new Map([...$('file-device').options].map(o=>[o.value,Number(o.dataset.revision)||0]));
const option=id=>Array.from($('file-device').options).find(o=>o.value===id);
const hasFiles=id=>option(id)?.dataset.files==='true',hasTerminal=id=>option(id)?.dataset.terminal==='true';
let remoteActions,editor,terminals,transfers,portrait,desktop;
const scopeFor=id=>loginScope+':filesystem:'+id+':'+(revisions.get(id)||0);
let cacheEra=0,grantJob,verified=0;
const el=(tag,text)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;return x};
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const glyph=k=>{const t=el('template');t.innerHTML=icon(k);return t.content.firstChild};
const show=text=>{if($('status'))$('status').textContent=text};
const size=n=>n==null?'':n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(1)+' GB';
const fail=e=>{if(e.name!=='AbortError')show(e.message)};
const layout=mountFileLayout(files),mobile=layout.compact;
const viewerPath='/preview/v1/viewer.js';
const viewerModule=()=>import(viewerPath);
const kind=f=>{if(f.kind==='dir')return 'folder';const ext=f.name.toLowerCase().split('.').pop();for(const [name,set] of Object.entries({
 pictures:'png jpg jpeg webp gif avif heic heif tiff tif bmp svg ico jxl raw dng',videos:'mp4 webm mkv avi m4v mov mpeg mkv',music:'mp3 ogg m4a flac aac wav opus',pdf:'pdf',slides:'ppt pptx odp keynote key',sheets:'xlsx xls ods csv tsv numbers',documents:'docx doc odt rtf txt md markdown epub tex pages',archive:'zip jar gz tgz bz2 xz tar rar 7z',code:'js ts jsx tsx html css mjs json py java rb c cpp h rs go yaml yml toml sh xml sql ini ipynb swift kt'}))if(set.split(' ').includes(ext))return name;return 'file'};
async function checked(r){if(!r.ok){const j=await r.json().catch(()=>({}));if([401,403].includes(r.status))forgetFiles();throw Object.assign(Error(j.error||('请求失败 '+r.status)),{code:j.code,status:r.status})}return r}
async function api(action,params={},signal,target=device){return (await checked(await fetch('/manage/files/action',{method:'POST',headers:{'content-type':'application/json','x-csrf-token':csrf},body:JSON.stringify({device:target,action,...params}),signal}))).json()}
let device=files.dataset.device,listing,seq=0,viewer,selected=new Set(),anchor='',multi=false,grid=false,sort='name',query='',timer,viewTicket=0,placesTask=0;
let viewed;
const states=new Map(),pages=new Map(),pending=new Map(),aliases=new Map(),places=new Map(),thumbs=new Map(),dirUI=new Map(),pageRevision=new Map();
const state=()=>{if(!states.has(device))states.set(device,{history:[],index:-1});return states.get(device)};
const key=(...v)=>JSON.stringify(v);
const cachePut=(map,k,value,max)=>{map.delete(k);map.set(k,value);while(map.size>max)map.delete(map.keys().next().value)};
function forgetFiles(){desktop?.close();transfers?.clear();editor?.clear();remoteActions?.clear();portrait?.close();++cacheEra;verified=0;for(const id of revisions.keys()){const old=scopeFor(id);viewerModule().then(v=>v.clearPreviewCache(old)).catch(()=>{})}pages.clear();aliases.clear();places.clear();dirUI.clear();thumbs.clear();pending.clear();states.clear();++seq;++placesTask;
 if($('rows')){$('rows').replaceChildren();$('roots').replaceChildren();$('shortcuts').replaceChildren();listing=null;selected.clear();closeView();controls();show('请刷新工作台，重新确认文件访问权限。')}}
function invalidate(id,path){path=aliases.get(key(id,path))||path;const k=key(id,path);pageRevision.set(k,(pageRevision.get(k)||0)+1);for(const [k,v] of pages)if(v.device===id&&v.path===path)pages.delete(k)}
async function readDir(id,path,offset=0,order='name',filter=''){
 path=aliases.get(key(id,path))||path;const era=cacheEra,rev=pageRevision.get(key(id,path))||0,k=key(id,path,rev,offset,order,filter),saved=pages.get(k);
 if(saved&&Date.now()-saved.when<60000){cachePut(pages,k,saved,160);return saved.value}
 if(pending.has(k))return pending.get(k);
 const task=api('list',{path,offset,sort:order.replace(/^-/,'')||'name',descending:order.startsWith('-'),filter},undefined,id).then(value=>{
  if(era===cacheEra&&(pageRevision.get(key(id,path))||0)===rev){if(path!==value.path)cachePut(aliases,key(id,path),value.path,160);cachePut(pages,key(id,value.path,rev,offset,order,filter),{device:id,path:value.path,when:Date.now(),value},160)}
  return value
 }).finally(()=>pending.delete(k));pending.set(k,task);return task
}
function saveUI(){if(listing)cachePut(dirUI,key(device,listing.path),{scroll:$('listing').scrollTop,selected:[...selected],anchor,entries:listing.entries.length,sort,query},120)}
function empty(detail,title,sub,type){const box=el('div');box.className='fm-empty';box.append(glyph(type),el('h2',title),el('p',sub));detail.replaceChildren(box)}
function closeView(){
 ++viewTicket;viewer?.abort();viewer=viewed=null;files.classList.remove('view-preview');layout.preview(false);
 const detail=$('detail'),title=$('file-pane-name');
 if(title){title.textContent='文件内容';title.removeAttribute('title')}
 if(detail){detail.classList.remove('remote-writing');empty(detail,'选择文件','在这里查看或修改文件内容','panel')}
 portrait?.update();
}
function active(){return listing?.entries.filter(e=>selected.has(e.path))||[]}
function controls(){remoteActions?.update();const f=active(),n=f.length;
 files.dataset.selected=String(n>0);$('file-preview').disabled=n!==1||f[0].kind!=='file';$('file-selection-more').disabled=!n;
 $('copy').disabled=!n;$('rename').disabled=n!==1;$('remove').disabled=!n;$('download').disabled=!n||f.some(x=>x.kind!=='file');$('up').disabled=!listing||listing.parent===listing.path;
 $('previous').disabled=state().index<=0;$('next').disabled=state().index>=state().history.length-1;
 for(const key of ['upload','mkdir','multi','view','reload','fm-overflow','editpath','file-filter','sort']){const b=$(key);if(b)b.disabled=!hasFiles(device)}
 $('multi').setAttribute('aria-pressed',String(multi));$('count').textContent=n?'已选 '+n+' 项':(listing?.total??listing?.entries.length??0)+' 项';portrait?.update()
}
const rendered=new Map();
function paintSelection(){for(const [p,b] of rendered){const on=selected.has(p);b.setAttribute('aria-pressed',String(on));const tick=b.querySelector('.tick');if(tick)tick.replaceChildren(...(on?[glyph('check')]:[]))}controls()}
async function paintThumb(e,id){if(!grid||kind(e)!=='pictures'||id!==device)return;const k=key(id,e.path,e.version),b=rendered.get(e.path);if(!b)return;
 let small=thumbs.get(k);if(!small){const {cachedBlob}=await viewerModule();const blob=await cachedBlob(scopeFor(id),id+':'+e.path,e.version);if(!blob)return;
 try{const bmp=await createImageBitmap(blob,{resizeWidth:80,resizeHeight:80,resizeQuality:'medium'}),canvas=el('canvas');canvas.width=canvas.height=80;canvas.getContext('2d').drawImage(bmp,0,0);bmp.close();small=canvas.toDataURL('image/webp',0.75);cachePut(thumbs,k,small,200)}catch{return}}
 if(rendered.get(e.path)!==b||id!==device||!grid)return;const existing=b.querySelector(':scope > .fm-icon');if(existing){const img=el('img');img.alt='';img.src=small;existing.replaceWith(img)}
}
function draw(){const holder=$('rows');holder.classList.toggle('grid',grid);holder.replaceChildren();rendered.clear();
 for(const e of listing.entries){const b=btn(null,event=>pick(e,event));b.className='file-row';b.title=e.name;b.dataset.path=e.path;b.dataset.type=kind(e);b.disabled=e.kind==='unavailable';
  if(multi){const t=el('span');t.className='tick';b.append(t)}
  const name=el('span',e.name);name.className='fname';b.append(glyph(kind(e)),name,el('small',e.kind==='dir'?'':size(e.size)));
  b.ondblclick=()=>{if(e.kind==='dir'&&!multi)navigate(e.path)};
  b.onkeydown=ev=>{if(e.kind==='dir'&&ev.key==='Enter'&&!multi){ev.preventDefault();navigate(e.path)}};
  rendered.set(e.path,b);holder.append(b);if(grid&&kind(e)==='pictures')paintThumb(e,device).catch(fail)
 }if(!listing.entries.length)empty(holder,query?'没有匹配的文件':'空文件夹',query?'更换关键词，或清除筛选。':'将文件拖到这里，或点击上传。',query?'search':'folder');
 $('more').hidden=listing.next==null;paintSelection()
}
async function verify(id,force=false){
 if(!force&&id===device&&Date.now()-verified<15000)return true;
 if(grantJob?.id===id)return grantJob.task;
 const job={id};job.task=api('open',{},undefined,id).then(result=>{
   if(id!==device)return false;
   if(result.revision!==(revisions.get(id)||0)){forgetFiles();revisions.set(id,result.revision);connect(id);return false}
   verified=Date.now();return true
 }).finally(()=>{if(grantJob===job)grantJob=null});grantJob=job;return job.task
}
function contentOptions(id,e,signal){return {scope:scopeFor(id),key:id+':'+e.path,name:e.name,size:e.size,version:e.version,filesystem:{device:id,path:e.path,csrf},signal}}
function downloadViewed(v){
 const entry=v.stale?{path:v.entry.path,name:v.entry.name}:v.entry;
 return transfers.downloadTo(entry,v.device).catch(fail)
}
function previewFailed(err,v,host){
 if(v!==viewed||err.name==='AbortError')return;
 v.stale||=err.code==='file_changed';v.failed=true;
 const controls=el('div');controls.className='fm-preview-recovery';
 const retry=btn('刷新并重试',async()=>{
  retry.disabled=true;try{
   const meta=await api('preview_stat',{path:v.entry.path},viewer.signal,v.device);
   if(v!==viewed)return;
   const e={...v.entry,...meta};saved(v.device,e,listing.path,false);await openFile(e,true)
  }catch(e){if(v===viewed){host.querySelector('p').textContent='无法预览：'+e.message;retry.disabled=false}}
 });
 controls.append(retry,btn('下载原文件',()=>downloadViewed(v)));host.append(controls)
}
async function openFile(e,force=false){
 if(!force&&viewed?.device===device&&viewed.entry.path===e.path&&!viewed.failed)return;
 viewer?.abort();const c=viewer=new AbortController(),order=++viewTicket,id=device,dir=listing.path;
 const v=viewed={device:id,entry:e};files.classList.add('view-preview');layout.preview(true);layout.closePlaces();portrait?.update();
 const d=$('detail'),title=$('file-pane-name');title.textContent=e.name;title.title=e.name;
 d.classList.remove('remote-writing');const loading=el('p','正在读取…');loading.setAttribute('role','status');d.replaceChildren(loading);
 try{
  if(!await verify(id)||order!==viewTicket)return;
  const content=await editor.open({id,dir,entry:e,parent:d,signal:c.signal});
  if(c.signal.aborted)return;
  if(!content.shown){
   const body=el('div');d.replaceChildren(el('small',[size(e.size),new Date(e.modified).toLocaleString(),content.note].filter(Boolean).join(' · ')),body);
   const {openPreview}=await viewerModule();if(c.signal.aborted)return;
   await openPreview(body,{...contentOptions(id,e,c.signal),blob:content.blob,onError:(err,host)=>previewFailed(err,v,host)});
  }
  if(grid&&order===viewTicket)await paintThumb(e,id)
 }catch(err){if(!c.signal.aborted){loading.textContent='无法预览：'+err.message;d.replaceChildren(loading);previewFailed(err,v,d)}}
}
function pick(e,ev){if(multi||ev.ctrlKey||ev.metaKey||ev.shiftKey){if(ev.shiftKey&&anchor){const paths=listing.entries.map(x=>x.path),i=paths.indexOf(anchor),j=paths.indexOf(e.path);if(i>=0&&j>=0)for(const p of paths.slice(Math.min(i,j),Math.max(i,j)+1))selected.add(p)}else{if(selected.has(e.path))selected.delete(e.path);else selected.add(e.path);anchor=e.path}
 closeView();paintSelection();return}
 if(viewed&&viewed.entry.path!==e.path)closeView();
 selected=new Set([e.path]);anchor=e.path;paintSelection();if(e.kind==='dir'&&mobile())navigate(e.path)
}
function breadcrumbs(path){const box=$('crumbs');box.replaceChildren();const win=!path.startsWith('/'),sep=win?'\\':'/',root=win?(path.match(/^\\\\[^\\]+\\[^\\]+\\?/)?.[0]||path.slice(0,3)):'/',rest=path.slice(root.length).split(sep).filter(Boolean);const select=el('select');select.setAttribute('aria-label','上级路径');select.append(new Option('…',''));select.hidden=true;select.onchange=()=>{if(select.value)navigate(select.value);select.value=''};box.append(select);let here=root;const crumb=(nm,p)=>{const b=btn(nm,()=>navigate(p));b.title=p;b.className='crumb';select.append(new Option(nm,p));box.append(b)};crumb(root,root);for(const seg of rest){here+=(here.endsWith(sep)?'':sep)+seg;box.append(glyph('forward'));crumb(seg,here)}fitCrumbs()}
function fitCrumbs(){const box=$('crumbs');if(!box||box.hidden||!box.clientWidth)return;
 const crumbs=[...box.children],select=crumbs.shift();if(!select)return;
 select.hidden=true;for(const n of crumbs)n.removeAttribute('hidden');
 const natural=n=>n.classList.contains('crumb')?n.scrollWidth+14:n.getBoundingClientRect().width;
 let room=box.clientWidth,total=crumbs.reduce((sum,n)=>sum+natural(n)+1,0),i=0;
 if(total>room&&crumbs.length>1){select.hidden=false;room-=37;while(i<crumbs.length-1&&total>room){for(let n=0;n<2;n++){const part=crumbs[i++];total-=natural(part)+1;part.setAttribute('hidden','')}}}
}
function editPath(on){$('crumbs').hidden=on;$('path').hidden=!on;if(on){$('path').focus();$('path').select()}else fitCrumbs()}
async function navigate(path,{history=true,refresh=false,restore=true,preserveView=false,keepSelection=false}={}){
 if(!path)return;portrait?.close();saveUI();const saved=restore?dirUI.get(key(device,path)):null,id=device,order=++seq;
 const desiredSort=restore&&saved?saved.sort:sort,filter=restore&&saved?saved.query:(history?'':query);
 if(refresh)invalidate(id,path);show('正在读取目录…');
 try{if(!await verify(id)||order!==seq)return;const first=await readDir(id,path,0,desiredSort,filter);if(order!==seq||id!==device)return;
  let result={...first,entries:[...first.entries]};const want=restore&&!refresh?saved?.entries||0:0;
  while(result.next!=null&&result.entries.length<want){const more=await readDir(id,path,result.next,desiredSort,filter);if(order!==seq)return;result.entries.push(...more.entries);result.next=more.next}
  if(history){const s=state();if(s.history[s.index]!==result.path){s.history.splice(s.index+1);s.history.push(result.path);s.index=s.history.length-1}}
  const keepView=preserveView&&viewed?.device===id&&listing?.path===result.path;
  listing=result;sort=desiredSort;query=filter;$('sort').value=sort;$('file-filter').value=query;$('path').value=result.path;editPath(false);breadcrumbs(result.path);
  const ui=keepSelection?dirUI.get(key(device,result.path)):saved,visible=new Set(result.entries.map(e=>e.path));
  selected=new Set((ui?.selected||[]).filter(p=>visible.has(p)));anchor=visible.has(ui?.anchor)?ui.anchor:'';if(!keepView)closeView();draw();
  $('listing').scrollTop=ui?.scroll||0;for(const b of $('shortcuts').children)b.classList.toggle('current',b.title===result.path);layout.closePlaces();show('');
 }catch(e){if(order===seq)fail(e);return false}return true
}
async function advance(step){const s=state(),i=s.index+step;if(!s.history[i])return;const id=device;if(await navigate(s.history[i],{history:false})&&id===device){s.index=i;controls()}}
function treeNode(path,name,id,volume=true){
 const node=el('div'),line=el('div'),children=el('div');line.className='tree-line';children.className='tree-children';children.hidden=true;
 const toggle=btn(null,async()=>{children.hidden=!children.hidden;toggle.setAttribute('aria-expanded',String(!children.hidden));if(!children.hidden)await load(0)});
 toggle.append(glyph('forward'));toggle.className='tree-toggle';toggle.setAttribute('aria-label','展开或折叠 '+name);toggle.setAttribute('aria-expanded','false');
 const dir=btn(null,()=>navigate(path));dir.className='tree-dir';dir.title=path;dir.append(glyph(volume?'disk':'folder'),el('span',name));line.append(toggle,dir);node.append(line,children);
 async function load(offset){try{const p=await readDir(id,path,offset);if(id!==device||!node.isConnected)return;if(!offset)children.replaceChildren();else children.lastElementChild?.remove();for(const f of p.entries)if(f.kind==='dir')children.append(treeNode(f.path,f.name,id,false));if(p.next!=null&&p.entries.at(-1)?.kind==='dir'){const more=btn('更多目录…',()=>load(p.next));children.append(more)}if(!children.childElementCount)children.append(el('small','无子目录'))}catch(e){fail(e)}}return node
}
async function connect(id){desktop?.close();const visit=++placesTask;portrait?.close();saveUI();closeView();++seq;device=id;verified=0;listing=null;selected.clear();rendered.clear();$('rows').replaceChildren();$('shortcuts').replaceChildren();$('roots').replaceChildren();$('crumbs').replaceChildren();$('path').value='';controls();terminals?.switchDevice(id);files.dataset.filesAllowed=String(hasFiles(id));if(!hasFiles(id)){remoteActions?.device('');show('仅终端访问');return}remoteActions?.device(id);const rest=state();sort='name';query='';show('正在打开电脑…');
 try{let p=places.get(id);if(!p){p=await api('roots',{},undefined,id);places.set(id,p)}if(visit!==placesTask)return;
 for(const x of p.places||[{id:'home',name:'个人目录',path:p.home}]){const b=btn(null,()=>navigate(x.path));b.className='place-btn';b.title=x.path;b.append(glyph(x.id),el('span',x.name));$('shortcuts').append(b)}
 $('roots').append(...(p.volumes||p.roots).map(x=>treeNode(x,x,id)));await navigate(rest.history[rest.index]||p.home)
 }catch(e){if(visit===placesTask)fail(e)}
}
async function uploaded({device:id,dir,path,file}){
 invalidate(id,dir);if(device!==id||listing?.path!==dir)return;await navigate(dir,{refresh:true,history:false,preserveView:true});
 const e=listing?.entries.find(e=>e.path===path);if(e&&file?.type.startsWith('image/')&&file.size<=8*1024*1024){
 const v=await viewerModule();await v.rememberBlob(scopeFor(id),id+':'+path,file,e.version);await paintThumb(e,id)}
}
function saved(id,e,dir,as){const sep=e.path.startsWith('/')?'/':'\\',i=e.path.lastIndexOf(sep),parent=i===0?sep:e.path.slice(0,i)+(i===2&&!e.path.startsWith('/')?sep:'');invalidate(id,parent);
 if(viewed?.device===id&&viewed.entry.path===e.path){viewed.entry={...viewed.entry,...e};viewed.stale=false}
 if(id!==device||!listing)return;const old=listing.entries.find(x=>x.path===e.path);if(old)Object.assign(old,e);else if(as&&listing.path===parent){listing.entries.push(e);listing.total++;}else return;draw()
}
async function locate(r,id){if(id!==device||!await navigate(r.parent,{restore:false})||id!==device)return;const current=listing,order=seq;
 while(!current.entries.some(e=>e.path===r.path)&&current.next!=null){const next=await readDir(id,current.path,current.next,sort,query);if(id!==device||seq!==order)return;current.entries.push(...next.entries);current.next=next.next}
 draw();const found=current.entries.find(e=>e.path===r.path);if(!found){show('此项目已不存在');return}selected=new Set([r.path]);anchor=r.path;paintSelection();rendered.get(r.path)?.scrollIntoView({block:'nearest'})
}
function ask(title,desc,{name,ok='确定',danger=false,permanent=false}={}){const dlg=$('file-dialog');dlg.dataset.danger=String(danger);dlg.querySelector('h2').textContent=title;dlg.querySelector('p').textContent=desc;$('dialog-name-label').hidden=name===undefined;$('dialog-name').required=name!==undefined;$('dialog-name').value=name??'';$('permanent').hidden=!permanent;$('permanent').onclick=()=>dlg.close('permanent');$('dialog-ok').textContent=ok;
 return new Promise(resolve=>{dlg.returnValue='cancel';dlg.onclose=()=>resolve({action:dlg.returnValue,name:$('dialog-name').value});dlg.showModal();if(name!==undefined){$('dialog-name').focus();$('dialog-name').select()}else dlg.querySelector('[value=cancel]').focus()})
}
async function mutation(action,args){const id=device,dir=listing.path,result=await api(action,args,undefined,id);invalidate(id,dir);if(id===device&&listing?.path===dir)await navigate(dir,{history:false,refresh:true});return result}
async function makeOrRename(mode,e=active()[0]){const dir=listing?.path,id=device;if(!dir||mode==='rename'&&!e)return;const input=await ask(mode==='mkdir'?'新建文件夹':'重命名',mode==='mkdir'?dir:e.path,{name:mode==='mkdir'?'':e.name});if(input.action!=='ok'||id!==device||listing?.path!==dir)return;await mutation(mode,{path:mode==='mkdir'?dir:e.path,name:input.name})}
async function removeSelected(chosen=active()){const paths=chosen.map(e=>e.path),id=device,dir=listing?.path;if(!paths.length)return;
 const sample=paths.slice(0,3).join('\n')+(paths.length>3?'\n…':''),first=await ask('移入回收站？',sample,{permanent:true,ok:'移入回收站'});
 let action=first.action;if(action==='permanent'){const v=await ask('永久删除 '+paths.length+' 个项目？','删除后无法从回收站恢复。\n'+sample,{danger:true,ok:'永久删除'});action=v.action==='ok'?'delete':'cancel'}else if(action==='ok')action='trash';
 if(action==='cancel'||id!==device||listing?.path!==dir)return;const r=await mutation(action,{paths,permanent:action==='delete'});if(r.failed?.length)show('未处理 '+r.failed.length+' 项：'+r.failed.map(v=>v.path+'（'+v.error+'）').join('；'));else show(action==='trash'?'已移入回收站':'已永久删除')
}
function downloadSelected(){const id=device,chosen=active();if(chosen.length===1)return transfers.downloadTo(chosen[0],id);return Promise.all(chosen.map(e=>transfers.download(e,id)))}
async function copyPaths(entries=active()){try{await navigator.clipboard.writeText(entries.map(e=>e.path).join('\n'));show('已复制路径')}catch(e){fail(e)}}
function enqueue(input){if(!listing||!hasFiles(device))return;for(const f of input)Promise.resolve(transfers.upload(f,listing.path,device)).catch(fail)}
function mount(){
 styleFileActions();
 desktop=mountDesktopView({csrf,device:()=>device,option,el,btn,glyph});
 transfers=mountTransferQueue({root:$('transfers'),api,csrf,scope:loginScope,onUploaded:uploaded,cachedFile:async(e,id)=>(await viewerModule()).cachedBlob(scopeFor(id),id+':'+e.path,e.version)});
 terminals=mountTerminals({root:files,device:()=>device,dir:()=>listing?.path||'',file:()=>viewed?.entry});
 remoteActions=mountFileActions({root:files,api,current:()=>({device,dir:listing?.path}),selection:active,selectContext:path=>{if(path&&selected.has(path))return;selected=new Set(path?[path]:[]);anchor=path||'';closeView();paintSelection()},navigate,locate,show,button:btn,glyph,el,refresh:async(id,dirs)=>{for(const p of new Set(dirs))invalidate(id,p);if(device===id&&dirs.includes(listing?.path))await navigate(listing.path,{history:false,refresh:true})}});
 editor=mountEditor({api,read:async(id,e,signal)=>(await viewerModule()).getPreviewBlob(contentOptions(id,e,signal)),remember:async(id,e,blob)=>(await viewerModule()).rememberBlob(scopeFor(id),id+':'+e.path,blob,e.version),saved,canRun:hasTerminal});
 portrait=mountPortrait({files,el,btn,glyph,navigate,back:()=>advance(-1),forward:()=>advance(1),actions:remoteActions,
  current:()=>({device,listing,viewed,deviceName:option(device)?.textContent,multi,query,sort,selected:active()}),
  filter:(text,order)=>{clearTimeout(timer);query=text;sort=order;return navigate(listing.path,{history:false,restore:false,keepSelection:true})},
  download:downloadViewed,copy:copyPaths,rename:e=>makeOrRename('rename',e).catch(fail),remove:entries=>removeSelected(entries).catch(fail)});
 $('file-device').onchange=e=>{const id=e.target.value;window.bridgeWorkbenchAddress?.('/manage/files?device='+encodeURIComponent(id));connect(id)};
 new ResizeObserver(fitCrumbs).observe($('crumbs'));
 $('editpath').onclick=()=>editPath($('path').hidden);$('path').onkeydown=e=>{if(e.key==='Escape')editPath(false)};
 $('pathform').onsubmit=e=>{e.preventDefault();navigate($('path').value)};$('previous').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);$('up').onclick=()=>navigate(listing.parent);$('reload').onclick=()=>listing?navigate(listing.path,{history:false,refresh:true}):connect(device);
 $('view').onclick=()=>{grid=!grid;const title=grid?'切换到列表视图':'切换到网格视图';$('view').title=title;$('view').setAttribute('aria-label',title);$('view').replaceChildren(glyph(grid?'list':'grid'));if(listing)draw()};
 $('multi').onclick=()=>{multi=!multi;if(!multi&&selected.size>1)selected.clear();if(listing)draw()};
 $('sort').onchange=e=>{sort=e.target.value;if(listing)navigate(listing.path,{history:false,restore:false})};
 $('file-filter').oninput=e=>{clearTimeout(timer);const text=e.target.value,id=device,path=listing?.path;timer=setTimeout(()=>{if(device!==id||listing?.path!==path)return;query=text;if(path)navigate(path,{history:false,restore:false})},200)};
 $('more').onclick=async()=>{if(listing?.next==null)return;const order=seq,current=listing;try{$('more').disabled=true;const next=await readDir(device,current.path,current.next,sort,query);if(order===seq&&listing===current){current.entries.push(...next.entries);current.next=next.next;draw()}}catch(e){fail(e)}finally{$('more').disabled=false}};
 $('file-preview').onclick=()=>{const chosen=active();if(chosen.length===1&&chosen[0].kind==='file')void openFile(chosen[0])};
 $('download').onclick=()=>downloadSelected().catch(fail);$('copy').onclick=()=>copyPaths();
 $('rename').onclick=()=>makeOrRename('rename').catch(fail);$('mkdir').onclick=()=>makeOrRename('mkdir').catch(fail);$('remove').onclick=()=>removeSelected().catch(fail);
 $('back').onclick=()=>{closeView();rendered.get(anchor)?.focus({preventScroll:true})};
 $('upload').onclick=()=>$('pick').click();$('pick').onchange=e=>{enqueue(e.target.files);e.target.value=''};
 for(const t of ['dragenter','dragover'])files.addEventListener(t,e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();files.classList.add('files-drag')}});
 files.ondragleave=e=>{if(!files.contains(e.relatedTarget))files.classList.remove('files-drag')};files.ondrop=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();files.classList.remove('files-drag');enqueue(e.dataTransfer.files)}};
 document.addEventListener('keydown',e=>{if(hasFiles(device)&&e.altKey&&e.key.toLowerCase()==='d'){e.preventDefault();layout.expand();editPath(true)}});
 window.addEventListener('workbench:deactivate',()=>{portrait.close();saveUI();clearTimeout(timer)});
 window.addEventListener('workbench:clear',forgetFiles);
 window.addEventListener('workbench:activate',()=>{if(device&&listing)verify(device,true).catch(fail)});
 window.addEventListener('bridge:preview-forbidden',ev=>{if(ev.detail?.scope===scopeFor(device))forgetFiles()});
 window.addEventListener('workbench:navigate',ev=>{const requested=new URL(ev.detail,location.origin).searchParams.get('device');if(requested&&requested!==device&&Array.from($('file-device').options).some(o=>o.value===requested)){$('file-device').value=requested;connect(requested)}});
 closeView();connect(device)
}
if(device)mount();
