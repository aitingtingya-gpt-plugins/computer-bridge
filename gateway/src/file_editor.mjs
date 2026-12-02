// An editable file has exactly one content surface. Never save a rendered excerpt.
const LIMIT=1024*1024;
const readOnlyName=/\.(?:pdf|png|jpe?g|jfif|gif|webp|heic|heif|tiff?|ico|bmp|avif|apng|svg|jxl|dng|raw|nef|cr2|psd|jp2|mp[34]|m4[av]|mpe?g|mpg|mov|avi|mkv|webm|wav|aac|flac|ogg|ogv|oga|ogx|opus|wma|3gp|zip|rar|7z|gz|tgz|bz2|xz|lzma|tar|cpio|cb[rz7]|tbz2|txz|jar|war|apk|kmz|xpi|doc[xm]?|dotx|ppt[xm]?|ppsx|xls[xm]?|xltx|od[tpsg]|rtf|pages|numbers|key|epub|exe|dmg|msi|dll|so|wasm)$/i;
const normalize=s=>s.replace(/\r\n|\r/g,'\n');
export function decodeText(bytes){
 if(bytes.length>LIMIT)throw Error('超过 1 MiB，仅可预览。');
 const le=bytes[0]===255&&bytes[1]===254,be=bytes[0]===254&&bytes[1]===255;
 const bom=le||be?2:bytes[0]===239&&bytes[1]===187&&bytes[2]===191?3:0,encoding=le?'utf-16le':be?'utf-16be':'utf-8';
 let raw;try{raw=new TextDecoder(encoding,{fatal:true,ignoreBOM:true}).decode(bytes.subarray(bom))}catch{throw Error('只可编辑 UTF-8 或带 BOM 的 UTF-16 文本。')}
 if(/[\x00-\x08\x0b\x0e-\x1f]/.test(raw))throw Error('二进制文件仅可预览。');
 return {raw,encoding,bom:bytes.slice(0,bom),text:normalize(raw)}
}
export function encodeText(original,value){
 const lines=original.raw.split(/\r\n|\r|\n/),ends=original.raw.match(/\r\n|\r|\n/g)||[],next=normalize(value).split('\n');
 let head=0,tail=0;while(head<lines.length&&head<next.length&&lines[head]===next[head])head++;
 while(tail<lines.length-head&&tail<next.length-head&&lines[lines.length-1-tail]===next[next.length-1-tail])tail++;
 const fallback=ends[Math.max(0,head-1)]||ends[0]||'\n';
 const raw=next.map((s,i)=>i===next.length-1?s:s+(i>=next.length-tail?ends[lines.length-(next.length-i)]||fallback:i<head||i<lines.length-tail?ends[i]||fallback:fallback)).join('');
 let body;if(original.encoding==='utf-8')body=new TextEncoder().encode(raw);else{
  const little=original.encoding==='utf-16le';body=new Uint8Array(raw.length*2);
  const v=new DataView(body.buffer);for(let i=0;i<raw.length;i++)v.setUint16(i*2,raw.charCodeAt(i),little)
 }if(body.length+original.bom.length>LIMIT)throw Error('保存的文件超过 1 MiB。');
 const out=new Uint8Array(body.length+original.bom.length);out.set(original.bom);out.set(body,original.bom.length);return out
}
function toBase64(b){let out='';for(let i=0;i<b.length;i+=16384)out+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(out)}
const dirty=doc=>doc.value!==doc.original.text;
const el=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
export function mountEditor({api,read,remember,saved,canRun}){
 const documents=new Map();
 async function original(id,entry,signal){
  const blob=await read(id,entry,signal);
  if(blob.size!==entry.size)throw Error('文件长度已变化，请刷新后重试。');
  const bytes=new Uint8Array(await blob.arrayBuffer());signal.throwIfAborted();
  return {blob,bytes};
 }
 async function open({id,dir,entry,parent,signal}){
  const k=JSON.stringify([id,entry.path]),path=entry.path;
  let doc=documents.get(k);
  if(!doc||(!dirty(doc)&&!doc.busy&&doc.entry.version!==entry.version)){
   if(readOnlyName.test(entry.name))return {shown:false};
   if(entry.size>LIMIT)return {shown:false,note:'超过 1 MiB，只读'};
   const {blob,bytes}=await original(id,entry,signal);
   // PDFs and GIFs may have an unknown extension and still decode as text.
   if(/^(?:%PDF-|GIF8|ID3)/.test(String.fromCharCode(...bytes.subarray(0,6))))return {shown:false,blob};
   let source;
   try{source=decodeText(bytes)}catch(err){return {shown:false,blob,note:err.message}}
   doc={entry,original:source,value:source.text,cursor:doc?.cursor,busy:false,conflict:false,note:''};
  }
  doc.conflict||=doc.entry.version!==entry.version;
  documents.delete(k);documents.set(k,doc);
  for(const [key,d] of documents){if(documents.size<=24)break;if(d!==doc&&!d.busy&&!dirty(d))documents.delete(key)}

  const bar=el('div'),tools=el('div'),status=el('small'),editor=el('textarea');
  bar.className='remote-editor-bar';tools.className='remote-edit-actions';status.setAttribute('role','status');
  editor.className='remote-source';editor.spellcheck=false;editor.autocapitalize='off';editor.setAttribute('aria-label',entry.name+' 正文');
  parent.classList.add('remote-writing');parent.replaceChildren(bar,editor);bar.append(tools,status);
  function rememberCursor(){doc.cursor=[editor.selectionStart,editor.selectionEnd,editor.selectionDirection,editor.scrollTop,editor.scrollLeft]}
  function resetValue(){
   editor.value=doc.value;
   if(doc.cursor){
    const [start,end,dir,top,left]=doc.cursor;
    editor.setSelectionRange(start,end,dir);editor.scrollTop=top;editor.scrollLeft=left;
   }else editor.setSelectionRange(0,0);
  }
  function action(label,run){
   const button=el('button',label);button.type='button';button.className='remote-quiet';tools.append(button);
   button.onclick=async()=>{
    if(doc.busy||button.disabled)return;
    doc.busy=true;doc.note='';publish();
    try{await run()}catch(err){if(err.name!=='AbortError')doc.note=err.message}
    finally{doc.busy=false;publish()}
   };
   return button;
  }
  function publish(){doc.update?.()}
  async function reload(){
   if(dirty(doc)&&!confirm('重新载入会放弃此文件的草稿。继续？'))return;
   const before=doc.value,meta=await api('preview_stat',{path},signal,id),updated={...doc.entry,...meta};
   const {bytes}=await original(id,updated,signal);signal.throwIfAborted();
   if(doc.value!==before)throw Error('重新载入期间文件有编辑，草稿已保留。');
   const source=decodeText(bytes);rememberCursor();
   Object.assign(doc,{entry:updated,original:source,value:source.text,conflict:false,note:'已重新载入'});resetValue();
   saved(id,updated,dir,false);
  }
  async function save(as=false){
   if(!as&&!dirty(doc))return;
   let destination;
   if(as){destination=prompt('另存为这台电脑上的绝对路径',path);if(!destination||destination===path)return}
   const snapshot=doc.value,raw=encodeText(doc.original,snapshot);
   let result;
   try{result=await api('text_save',{path,version:doc.entry.version,content_b64:toBase64(raw),destination},undefined,id)}
   catch(err){if(err.code==='file_changed'||err.status===409)doc.conflict=true;throw err}
   if(documents.get(k)!==doc)return;
   const updated={...result,path:as?result.path:path};
   if(as)doc.note='已另存为 '+result.path;
   else {
    Object.assign(doc,{entry:updated,original:decodeText(raw),conflict:false});
    doc.note=dirty(doc)?'已保存上一版，仍有未保存的修改':'已保存';
   }
   saved(id,updated,dir,as);await remember(id,updated,new Blob([raw]));
  }
  const saveButton=action('保存',()=>save());
  const runButton=action('运行',async()=>{
   if(doc.conflict||!canRun(id))return;
   if(dirty(doc))await save();
   if(!signal.aborted&&!dirty(doc)&&!doc.conflict)await window.bridgeRemoteRun({device:id,path,cwd:dir,name:entry.name});
  });
  const reloadButton=action('重新载入',reload),copyButton=action('另存为',()=>save(true));
  function update(){
   const pending=doc.busy,changed=dirty(doc);
   saveButton.disabled=pending||doc.conflict||!changed;
   runButton.hidden=!canRun(id);runButton.disabled=pending||doc.conflict;
   runButton.textContent=changed?'保存并运行':'运行';
   reloadButton.hidden=copyButton.hidden=!doc.conflict;
   reloadButton.disabled=copyButton.disabled=pending;
   status.textContent=doc.note||(doc.conflict?'文件版本已变化，草稿仍保留':changed?'未保存':'');
   tools.setAttribute('aria-busy',String(pending));
  }
  doc.update=update;
  editor.oninput=()=>{doc.value=editor.value;doc.note='';rememberCursor();publish()};
  parent.onkeydown=ev=>{
   if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='s'){ev.preventDefault();saveButton.click()}
  };
  signal.addEventListener('abort',()=>{
   rememberCursor();parent.onkeydown=null;if(doc.update===update)doc.update=null;
  },{once:true});
  resetValue();update();
  return {shown:true};
 }
 return {open,clear(){documents.clear()}};
}
