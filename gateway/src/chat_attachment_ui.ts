// Chat attachments are immutable. Their id is scoped to a conversation and the shared viewer scopes all bytes to the authenticated login.
const icon=(p:string)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
export const attachmentDialog='<dialog id="chat-file-dialog" aria-labelledby="chat-file-title"><header><div><strong id="chat-file-title"></strong><small id="chat-file-size"></small></div><a id="chat-file-save" download aria-label="下载原文件" title="下载原文件">'+icon('<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>')+'</a><button id="chat-file-close" type="button" aria-label="关闭预览" title="关闭预览">'+icon('<path d="m6 6 12 12M18 6 6 18"/>')+'</button></header><div id="chat-file-surface"></div></dialog>';
export const attachmentStyles=`
#chat-file-dialog{padding:0;border:0;border-radius:16px;width:min(1000px,94vw);max-width:100vw;height:min(84dvh,900px);max-height:100dvh;background:#fff;color:var(--ink);box-shadow:0 12px 70px #101a3330}
#chat-file-dialog[open]{display:flex;flex-direction:column}#chat-file-dialog::backdrop{background:#131b2b77}
#chat-file-dialog header{flex:none;display:flex;align-items:center;gap:4px;padding:6px 10px 6px 16px;border-bottom:1px solid var(--line)}#chat-file-dialog header div{min-width:0;flex:1}#chat-file-title{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#chat-file-size{color:var(--muted)}
#chat-file-dialog header a,#chat-file-dialog header button{display:grid;place-items:center;min-height:44px;width:44px;padding:0;flex:none;border:0;background:none;color:inherit;border-radius:10px;cursor:pointer}#chat-file-dialog header :is(a,button):hover{background:#eff3f5}#chat-file-dialog svg{width:20px;height:20px}#chat-file-surface{min-height:0;flex:1;overflow:auto}
.chat-message-files button.chat-file{font:inherit;max-width:100%;text-align:start;cursor:zoom-in;color:var(--ink);background:transparent;padding:5px 0;border:0}.chat-message-files .chat-file:hover span{text-decoration:underline}.chat-file-preview img:not([src]){visibility:hidden}
@media(max-width:600px){#chat-file-dialog{width:100%;height:100dvh;border-radius:0}#chat-file-dialog header{padding-top:max(6px,env(safe-area-inset-top))}}
`;
export const attachmentScript=String.raw`
  const fileDialog=$('chat-file-dialog'),fileSurface=$('chat-file-surface'),fileSave=$('chat-file-save');
  const sessionScope=()=>document.documentElement.dataset.previewScope;
  let previewModule,previewRun,saveUrl='',fileFocus;
  const loadViewer=()=>previewModule??=(import('/preview/v1/viewer.js').catch(e=>{previewModule=null;throw e;}));
  const pickedFiles=new Map(),thumbInfo=new WeakMap(),visibleThumbs=new Map();let pickedBytes=0,attachmentEpoch=0;
  function describeFile(id,f){return {scope:sessionScope(),key:id+':'+f.id,name:f.name,size:f.size,mime:f.mime_type||'',url:'/chat/files/'+encodeURIComponent(id)+'/'+encodeURIComponent(f.id)};}
  async function keepUpload(id,f,blob){
    const d=describeFile(id,f);if(!d.scope)return;
    // Preserve the original File as soon as its immutable server id exists. Sending (and its WebSocket echo) follows this step.
    if(pickedFiles.has(d.key))pickedBytes-=pickedFiles.get(d.key).size;
    pickedFiles.delete(d.key);pickedFiles.set(d.key,blob);pickedBytes+=blob.size;
    while(pickedFiles.size>1&&(pickedFiles.size>128||pickedBytes>96*1024*1024)){const k=pickedFiles.keys().next().value;pickedBytes-=pickedFiles.get(k).size;pickedFiles.delete(k);}
    const epoch=attachmentEpoch;
    try{const v=await loadViewer();if(epoch===attachmentEpoch)await v.rememberBlob(d.scope,d.key,blob);}catch{/* An unavailable preview resource cannot block sending. The original File stays in this tab. */}
  }
  function dropThumb(image){
    const state=visibleThumbs.get(image);if(!state)return;
    visibleThumbs.delete(image);state.run.abort();image.removeAttribute('src');if(state.url)URL.revokeObjectURL(state.url);
  }
  async function paintThumb(image){
    const d=thumbInfo.get(image);if(!d||!image.isConnected||paneHidden()||d.scope!==sessionScope()||visibleThumbs.has(image))return;
    const state={run:new AbortController(),url:null};visibleThumbs.set(image,state);
    try{const v=await loadViewer();const b=pickedFiles.get(d.key)||await v.getPreviewBlob({...d,signal:state.run.signal});if(state.run.signal.aborted||!image.isConnected)return;
      const url=URL.createObjectURL(b);state.url=url;image.src=url;
    }catch(e){if(!state.run.signal.aborted){image.hidden=true;image.closest('button').title='打开附件预览';}}
  }
  const fileObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)void paintThumb(e.target);else dropThumb(e.target);}},{root:messages}):null;
  function closeFile(){previewRun?.abort();previewRun=null;fileSurface.replaceChildren();if(saveUrl)URL.revokeObjectURL(saveUrl);saveUrl='';if(fileDialog.open)fileDialog.close();}
  fileDialog.addEventListener('close',()=>{if(!fileDialog.open){closeFile();if(fileFocus?.isConnected&&!paneHidden())fileFocus.focus({preventScroll:true});fileFocus=null;}});
  fileDialog.addEventListener('click',e=>{if(e.target===fileDialog){const r=fileDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeFile();}});
  $('chat-file-close').onclick=closeFile;
  async function viewAttachment(d,button){
    closeFile();fileFocus=button;const run=previewRun=new AbortController();const epoch=attachmentEpoch;
    $('chat-file-title').textContent=d.name;$('chat-file-size').textContent=bytes(d.size);fileSave.href=d.url;fileSave.download=d.name;fileSurface.textContent='正在打开…';fileDialog.showModal();
    try{const v=await loadViewer();if(run.signal.aborted||epoch!==attachmentEpoch)return;
      const b=pickedFiles.get(d.key)||await v.cachedBlob(d.scope,d.key);
      if(run.signal.aborted||epoch!==attachmentEpoch)return;
      if(b){saveUrl=URL.createObjectURL(b);fileSave.href=saveUrl;}
      await v.openPreview(fileSurface,{...d,blob:b||undefined,signal:run.signal});
      if(!b&&!run.signal.aborted){const cached=await v.cachedBlob(d.scope,d.key);if(cached&&!run.signal.aborted){saveUrl=URL.createObjectURL(cached);fileSave.href=saveUrl;}}
    }catch(e){if(!run.signal.aborted)fileSurface.textContent='无法打开附件：'+e.message;}
  }
  const messageFileKeys=new WeakMap(),draftThumbs=new Map();
  function imageFile(mime,name){return /^image\/(png|jpeg|gif|webp|avif|apng|bmp|svg\+xml|x-icon)$/i.test(mime||'')||/\.(png|jpe?g|gif|webp|avif|apng|bmp|svg|ico)$/i.test(name||'');}
  function addDraftThumb(parent,key,file,used){
    if(!file||!(/^image\//i.test(file.type||'')||imageFile(file.type,file.name)))return;
    used.add(key);
    if(!draftThumbs.has(key))draftThumbs.set(key,URL.createObjectURL(file));
    const img=document.createElement('img');img.className='chat-draft-thumb';img.alt='';img.decoding='async';
    img.onerror=()=>{img.hidden=true;};img.src=draftThumbs.get(key);parent.append(img);
  }
  function releaseDraftThumbs(used=new Set()){
    for(const [key,url] of draftThumbs)if(!used.has(key)){URL.revokeObjectURL(url);draftThumbs.delete(key);}
  }
  function renderMessageFiles(node,files,id){
    const key=JSON.stringify(files.map(f=>[f.id,f.name,f.size,f.mime_type]));
    if(messageFileKeys.get(node)===key)return false;
    messageFileKeys.set(node,key);
    const old=node.querySelector('.chat-message-files');
    if(old){for(const image of old.querySelectorAll('img')){fileObserver?.unobserve(image);dropThumb(image);}old.remove();}
    if(!files.length)return !!old;
    const box=document.createElement('div');box.className='chat-message-files';
    for(const f of files){const d=describeFile(id,f),b=document.createElement('button');b.type='button';b.className='chat-file';b.setAttribute('aria-label','预览 '+f.name);b.onclick=()=>void viewAttachment(d,b);
      // A large remote image requires an explicit open. Local images have no transfer cost.
      if(imageFile(d.mime,d.name)&&(pickedFiles.has(d.key)||d.size<=4*1024*1024)){
        const img=document.createElement('img');img.alt='';img.decoding='async';b.classList.add('chat-file-preview');b.append(img);thumbInfo.set(img,d);fileObserver?.observe(img);
      }
      const label=document.createElement('span');label.textContent=f.name+' · '+bytes(f.size);b.append(label);box.append(b);
    }node.append(box);return true;
  }
  function releaseChatFiles(){closeFile();fileObserver?.disconnect();for(const image of visibleThumbs.keys())dropThumb(image);}
  function wakeThumbs(){if(!paneHidden())for(const image of messages.querySelectorAll('.chat-file-preview img:not([src])')){fileObserver?.unobserve(image);fileObserver?.observe(image);}}
  window.addEventListener('workbench:activate',wakeThumbs);document.addEventListener('visibilitychange',wakeThumbs);
  window.addEventListener('workbench:clear',()=>{attachmentEpoch++;releaseDraftThumbs();pickedFiles.clear();pickedBytes=0;releaseChatFiles();if(previewModule)void previewModule.then(v=>v.clearPreviewCache(sessionScope())).catch(()=>{});});
`;
