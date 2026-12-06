import {fileCommandMenu} from "./file_context_menu.mjs";
// Device-local file operations for the authenticated human file manager.
export function mountFileActions({root,api,current,selection,selectContext,navigate,locate,refresh,show,button,glyph,el}){
 const get=id=>root.querySelector('#'+id),marks=el('div'),title=el('h2','收藏'),place=get('shortcuts'),bookmarks=new Map(),jobs=new Set();
 place.after(title,marks);const panel=el('dialog');panel.className='remote-actions-dialog';root.append(panel);
 const commands=fileCommandMenu({root,el,button,current,selectContext,show}),action=commands.add,dismiss=commands.dismiss;
 let clip=null,era=0,activeFind=null,panelDevice='',visibleFind=false;
 function pick(mode,rows=selection()){const {device:id,dir}=current();if(!rows.length||!dir)return;clip={id,dir,mode,paths:rows.map(e=>e.path)};show((mode==='copy_items'?'已复制 ':'已剪切 ')+rows.length+' 项；在目标目录粘贴。');update()}
 const copy=action('复制所选项目',()=>pick('copy_items')),cut=action('剪切所选项目',()=>pick('move_items')),paste=action('粘贴到此目录',()=>choosePaste());
 const toggleBookmark=async()=>{const {device:id,dir}=current(),has=bookmarks.get(id)?.includes(dir);if(!dir)return;const r=await api(has?'bookmark_remove':'bookmark_add',{path:dir},undefined,id);bookmarks.set(id,r.paths);if(id===current().device)paintMarks(id)};
 const favorite=action('收藏此目录',toggleBookmark),star=button(null,()=>toggleBookmark().catch(e=>show(e.message)));star.type='button';star.id='remote-bookmark';star.className='fm-tool';star.innerHTML='<svg class="fm-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1.1 6.2-5.5-2.9-5.5 2.9 1.1-6.2-4.5-4.4 6.2-.9Z"/></svg>';get('editpath').before(star);
 const find=action('在此目录中查找…',openSearch);
 commands.proxy('copy');commands.proxy('rename',{keys:'F2'});commands.proxy('remove',{keys:'Delete'});commands.proxy('mkdir',{keys:'Control+Shift+N Meta+Shift+N'});commands.proxy('download');commands.proxy('upload');commands.proxy('view',{context:false,overflowOnly:true});commands.proxy('multi',{context:false,overflowOnly:true});commands.proxy('reload',{keys:'F5',overflowOnly:true});
 commands.keys({'mod+c':copy,'mod+x':cut,'mod+v':paste,'mod+f':find,'f2':get('rename'),'delete':get('remove'),'mod+shift+n':get('mkdir'),'mod+shift+c':get('copy'),'f5':get('reload')});

 function paintMarks(id){marks.replaceChildren();const paths=bookmarks.get(id)||[];title.hidden=marks.hidden=!paths.length;for(const p of paths){const b=button(null,()=>navigate(p));b.className='place-btn';b.title=p;b.append(glyph('folder'),el('span',p.split(/[\\/]/).filter(Boolean).at(-1)||p));marks.append(b)}update()}
 function update(){const {device:id,dir}=current();const n=selection().length;copy.disabled=cut.disabled=!n;paste.disabled=!dir||!clip||clip.id!==id;favorite.disabled=star.disabled=find.disabled=!dir;const marked=bookmarks.get(id)?.includes(dir)===true;favorite.textContent=star.title=marked?'取消收藏此目录':'收藏此目录';star.setAttribute('aria-label',star.title);star.setAttribute('aria-pressed',String(marked));star.querySelector('svg').style.fill=marked?'currentColor':'none'}
 async function device(id){const epoch=era;dismiss();if(panel.open&&panelDevice!==id)panel.close();paintMarks(id);if(!id||bookmarks.has(id))return;try{const r=await api('bookmarks',{},undefined,id);if(epoch!==era)return;bookmarks.set(id,r.paths);if(current().device===id)paintMarks(id)}catch(e){if(id===current().device)show(e.message)}}
 function open(title,description){if(panel.open)panel.close();panelDevice=current().device;const top=el('header'),close=button('关闭',()=>panel.close());close.className='remote-quiet';top.append(el('h2',title),close);panel.replaceChildren(top,el('p',description));panel.showModal()}
 panel.addEventListener('close',()=>{if(visibleFind){visibleFind=false;activeFind?.stop();activeFind=null}});
 function choosePaste(){if(!clip)return;const {device:id,dir}=current(),src=clip;if(id!==src.id||!dir)return;
  open(src.mode==='copy_items'?'复制到此目录':'移动到此目录',src.paths.length+' 项 → '+dir);const label=el('label','遇到同名项目：'),policy=el('select');for(const [v,n] of [['skip','跳过'],['keep','保留两份'],['replace','替换']])policy.append(new Option(n,v));label.append(policy);panel.append(label,button('开始',()=>{const p=policy.value;panel.close();if(id!==current().device)return;transfer(src,dir,p).catch(e=>show(e.message))}))
 }
 async function monitor(id,name,args,receive){let job,stopping=false,sent=false,alive=true;const control={stop(){stopping=true;if(job&&alive&&!sent){sent=true;api('job_cancel',{job_id:job},undefined,id).catch(()=>{})}}};jobs.add(control);const promise=(async()=>{
  let r=await api(name,args,undefined,id),offset=0;job=r.job_id;if(stopping)control.stop();
  for(;;){receive(r);offset=r.offset;if(!r.more&&r.state!=='running')return r;
    r=await api('job_status',{job_id:job,seen:r.more?-1:r.sequence,offset},undefined,id)}
 })().finally(()=>{alive=false;jobs.delete(control)});return {promise,stop:control.stop}
 }
 async function transfer(src,dir,policy){const epoch=era,box=el('div'),caption=el('span'),summary=el('span'),cancel=button('取消',()=>handle?.stop());let handle,done=0,skipped=0,failed=0;const errors=[];box.className='file-job';caption.textContent=src.mode==='copy_items'?'复制文件':'移动文件';box.append(caption,summary,cancel);get('transfers').prepend(box);
  try{handle=await monitor(src.id,src.mode,{paths:src.paths,destination:dir,policy},r=>{for(const v of r.rows){if(v.status==='done')done++;else if(v.status==='skipped')skipped++;else{failed++;errors.push(v.path+'：'+v.error)}}summary.textContent=done+' 完成 · '+skipped+' 跳过 · '+failed+' 失败'+(r.state==='cancelled'?' · 已取消':r.error?' · '+r.error:'')});await handle.promise;
   if(src.mode==='move_items'&&clip===src&&failed===0&&done===src.paths.length){clip=null;update()}
   if(epoch===era&&done)await refresh(src.id,[src.dir,dir]);
  }catch(e){summary.textContent=e.message}finally{if(errors.length){const more=el('details'),header=el('summary','错误详情');more.append(header,el('pre',errors.join('\n')));box.append(more)}cancel.textContent='关闭';cancel.onclick=()=>box.remove()}
 }
 function openSearch(){const {device:id,dir}=current();open('查找文件与目录',dir);visibleFind=true;activeFind?.stop();activeFind=null;
  const form=el('form'),input=el('input'),start=el('button','查找'),stop=button('停止',()=>activeFind?.stop()),note=el('small'),results=el('div');input.type='search';input.required=true;input.placeholder='按名称查找，支持 * 和 ?';input.setAttribute('aria-label','文件或目录名');start.type='submit';stop.disabled=true;form.append(input,start,stop);results.className='remote-find-results';panel.append(form,note,results);input.focus();
  form.onsubmit=async ev=>{ev.preventDefault();if(start.disabled)return;start.disabled=true;stop.disabled=false;results.replaceChildren();const word=input.value.trim();if(!word){start.disabled=false;stop.disabled=true;return}let count=0;try{
   const h=activeFind=await monitor(id,'find',{path:dir,query:word},r=>{if(!panel.open||id!==current().device||!results.isConnected)return;for(const row of r.rows){count++;const b=button(null,()=>{panel.close();locate(row,id).catch(e=>show(e.message))});b.className='remote-found-file';b.append(glyph(row.kind==='dir'?'folder':'file'),el('span',row.name),el('small',row.parent));results.append(b)}note.textContent=r.error||((r.state==='running'?'正在查找':r.state==='cancelled'?'已停止':'查找结束')+' · '+count+' 项'+(r.limited?'（已达上限，可缩小范围）':'')+(r.inaccessible?' · '+r.inaccessible+' 处无权访问':''))});await h.promise
  }catch(e){note.textContent=e.message}finally{stop.disabled=true;start.disabled=false}}
 }
 function clear(){++era;for(const j of jobs)j.stop();clip=null;bookmarks.clear();marks.replaceChildren();title.hidden=true;dismiss();if(panel.open)panel.close()}
 return {device,update,clear,find:openSearch,copyItems:rows=>pick('copy_items',rows),cutItems:rows=>pick('move_items',rows),
  paste:()=>paste.click(),canPaste:()=>!paste.disabled,bookmarks:()=>bookmarks.get(current().device)||[]}
}
