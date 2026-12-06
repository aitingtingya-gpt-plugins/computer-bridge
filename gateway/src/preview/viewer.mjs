import {byteSource,forbidden,cachedBlob,rememberBlob,clearPreviewCache as clearBytes,STEP} from './cache.mjs';
import {documentPreview,decode,textPreview} from './documents.mjs';
import {pdfPreview} from './pdf.mjs';
export {cachedBlob,rememberBlob};
const active=new WeakMap(), states=new Map(),live=new Set();
export function clearPreviewCache(scope){for(const item of live)if(!scope||scope===item.scope)item.close();for(const [key,v] of states)if(!scope||v.scope===scope)states.delete(key);return clearBytes(scope);}
const plain=/^(txt|log|md|markdown|mdown|rst|tex|bib|c|cc|cpp|h|hpp|m|mm|py|rb|pl|php|go|rs|swift|kt|kts|java|cs|js|jsx|ts|tsx|vue|svelte|css|scss|less|html?|xhtml|xml|jsonl?|ndjson|yaml|yml|toml|ini|conf|cfg|sh|bat|cmd|ps1|zsh|sql|csv|tsv|tab|srt|vtt|ass|diff|patch|r|lua|dockerfile|makefile|env)$/;
const pic=/^(png|jpe?g|jfif|gif|webp|avif|svg|bmp|ico|apng)$/;
const sysPic=/^(heif|heic|tiff?|dng|raw|nef|cr2|psd|jp2|pages|key|numbers|rtf|doc|ppt|xls)$/;
const zipped=/^(doc[xm]|dotx|xls[xm]|xltx|ppt[xm]|ppsx|od[tpsg]|epub|zip|jar|war|apk|cbz|kmz|xpi)$/;
const media=/^(mp[34]|m4[av]|webm|ogg|ogv|oga|ogx|opus|wav|aac|flac|mov|mkv|mpe?g|mpg|avi|wma|3gp)$/;
const elt=(s,v)=>Object.assign(document.createElement(s),{textContent:v||''});
function css(){if(!document.querySelector('link[data-bridge-preview]')){const link=document.createElement('link');link.rel='stylesheet';link.href='/preview/v1/viewer.css';link.dataset.bridgePreview='';document.head.append(link);}}
function sniff(bytes){const b=bytes,head=String.fromCharCode(...b.subarray(0,12));
 if(head.startsWith('%PDF-'))return 'pdf';if(head.startsWith('PK\x03\x04')||head.startsWith('PK\x05\x06'))return 'zip';if(head.startsWith('\x89PNG'))return 'png';if(head.startsWith('GIF8'))return 'gif';if(b[0]===255&&b[1]===216)return 'jpg';if(head.startsWith('RIFF')&&head.endsWith('WEBP'))return 'webp';
 if(head.startsWith('ID3'))return 'mp3';if(head.startsWith('fLaC'))return 'flac';if(head.startsWith('OggS'))return 'ogg';
 if(head.slice(4,8)==='ftyp')return /avif|avis/.test(head)?'avif':/hei[cf]|mif1/.test(head)?'heic':'mp4';
 if(b[0]===255&&b[1]===254||b[0]===254&&b[1]===255)return 'txt';return '';}
async function fsAction(o,action,signal){const fs=o.filesystem,r=await fetch('/manage/files/action',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':fs.csrf},body:JSON.stringify({device:fs.device,path:fs.path,version:o.version,action}),signal});
 if([401,403].includes(r.status))forbidden(o.scope);
 if(!r.ok){const j=await r.json().catch(()=>null);if(j?.code==='file_changed')throw Object.assign(Error('文件已更新，请刷新后查看'),{code:j.code});
 throw Error(action==='preview_thumbnail'?'设备没有此格式的系统预览':'无法读取文件资料（'+r.status+'）');}return r.json();}
export async function openPreview(container,opts){
 active.get(container)?.();css();const o={...opts},scope=o.scope||document.documentElement.dataset.previewScope;if(!scope)throw Error('当前登录会话已失效');o.scope=scope;
 const controller=new AbortController(),signal=controller.signal,h=elt('section');h.className='bridge-preview';container.replaceChildren(h);const clean=[];
 let state;const close=()=>{if(signal.aborted)return;if(state)state.scroll=h.scrollTop;controller.abort();for(const f of clean.splice(0))try{f();}catch{}if(active.get(container)===close){active.delete(container);h.remove();}live.delete(handle);opts.signal?.removeEventListener('abort',close);};
 const handle={scope,close};active.set(container,close);live.add(handle);opts.signal?.addEventListener('abort',close,{once:true});if(opts.signal?.aborted){close();return close;}
 function error(e){if(signal.aborted||h.dataset.previewError)return;h.dataset.previewError='true';h.replaceChildren(elt('p','无法预览：'+e.message));o.onError?.(e,h);}
 const ctx={signal,error,onClose:f=>clean.push(f),objectUrl:b=>{const u=URL.createObjectURL(b);clean.push(()=>URL.revokeObjectURL(u));return u;}};
 h.setAttribute('aria-busy','true');h.textContent='正在打开…';
 try{
 if(o.filesystem&&(!o.version||!Number.isSafeInteger(o.size))){Object.assign(o,await fsAction(o,'preview_stat',signal));}
 if(o.blob){o.size=o.blob.size;await rememberBlob(scope,o.key,o.blob,o.version);}
 signal.throwIfAborted();
 const s=byteSource(o,signal),stateKey=s.stem;state=states.get(stateKey)||{scope};states.delete(stateKey);states.set(stateKey,state);if(states.size>256)states.delete(states.keys().next().value);
 const part=await s.read(0,Math.min(o.size,4096));signal.throwIfAborted();
 const ext=o.name?.toLowerCase().split('.').pop()||'',magic=sniff(part),type=magic==='zip'&&zipped.test(ext)?ext:magic||ext;
 h.textContent='';const img=async(blob)=>{const i=elt('img');i.alt=o.name;i.src=ctx.objectUrl(blob);h.replaceChildren(i);await i.decode();signal.throwIfAborted();};
 const thumb=async()=>{if(!o.filesystem)throw Error('附件没有本机系统预览；可下载原文件');let b=await cachedBlob(scope,o.key+'#thumb',o.version);if(!b){const data=await fsAction(o,'preview_thumbnail',signal);b=new Blob([Uint8Array.from(atob(data.data),c=>c.charCodeAt(0))],{type:data.mime});await rememberBlob(scope,o.key+'#thumb',b,o.version);}await img(b);};
 if(type==='pdf'||o.mime==='application/pdf')await pdfPreview(s,h,ctx,state);
 else if(sysPic.test(type)){if(/^(heif|heic|tiff?)$/.test(type)&&o.size<=8*STEP){try{await img(await s.full());}catch{signal.throwIfAborted();await thumb();}}else await thumb();}
 else if(pic.test(type)||o.mime?.startsWith('image/')){if(o.size>32*STEP&&o.filesystem)await thumb();else{const b=await s.full();try{await img(new Blob([b],{type:o.mime?.startsWith('image/')?o.mime:'image/'+(({jpg:'jpeg',svg:'svg+xml'})[type]||type)}));}catch(e){if(signal.aborted||!o.filesystem)throw e;await thumb();}}}
 else if(zipped.test(type))await documentPreview(s,h,type,ctx);
 else if(/^(7z|rar|tar|tgz|gz|bz2|xz|lzma|cpio|cb7|cbr|tbz2|txz)$/.test(type)){
   const load=async()=>{const {Archive}=await import('/preview/v1/archive-2.0.2/libarchive.js');signal.throwIfAborted();const file=new File([await s.full()],o.name);const archive=await Archive.open(file);
   try{const files=await archive.getFilesArray();signal.throwIfAborted();h.replaceChildren(elt('small',files.length+' 个文件'));const t=elt('table');for(const {file,path} of files.slice(0,1000)){const row=elt('tr');row.append(elt('td',(path?path.replace(/\/?$/,'/'):'')+file.name),elt('td',file.size+' B'));t.append(row);}h.append(t);}finally{await archive.close();}};
   if(o.size>32*STEP){h.append(elt('p','此归档需要完整解码，文件较大，可下载原文件查看。'));}
   else if(o.size>4*STEP){const b=elt('button','读取归档目录（'+(o.size/STEP).toFixed(1)+' MiB）');h.append(b);b.onclick=()=>{b.disabled=true;load().catch(e=>{if(!signal.aborted)h.textContent='无法读取目录：'+e.message;});};}else await load();}
 else if(media.test(type)||/^(audio|video)\//.test(o.mime||'')){
   const audio=/^(audio)\//.test(o.mime||'')||/^(mp3|m4a|wav|aac|flac|oga|opus|wma)$/.test(type);
   if(o.size<=16*STEP||o.blob){const n=elt(audio?'audio':'video');n.controls=true;n.preload='metadata';n.src=ctx.objectUrl(await s.full());h.append(n);n.onerror=()=>{if(!signal.aborted)h.append(elt('p','浏览器无法解码此媒体，可下载原文件。'));};clean.push(()=>{state.time=n.currentTime;n.pause();n.removeAttribute('src');n.load();});n.onloadedmetadata=()=>{if(state.time)n.currentTime=state.time;};}
   else{const frame=elt('iframe');frame.title=o.name;frame.src='/preview/v1/media.html';h.append(frame);
    const token=crypto.randomUUID();const fn=async e=>{if(e.source!==frame.contentWindow||e.origin!==location.origin)return;const m=e.data;if(m?.type==='ready')frame.contentWindow.postMessage({type:'source',token,size:s.size,mime:o.mime||({mp3:'audio/mpeg',m4a:'audio/mp4',mov:'video/quicktime'})[type]||(audio?'audio/':'video/')+type,audio,time:state.time||0,url:s.url},location.origin);
     else if(m?.token===token&&m.type==='range'&&e.ports[0]){try{const bytes=await s.read(m.a,m.b);e.ports[0].postMessage({bytes},[bytes.buffer]);}catch{e.ports[0].postMessage({error:true});}}
     else if(m?.token===token&&m.type==='time')state.time=m.time;};window.addEventListener('message',fn);clean.push(()=>window.removeEventListener('message',fn));}}
 else if(plain.test(type)||o.mime?.startsWith('text/')||!part.some(c=>c<9||c>13&&c<32)){
   let pos=Math.min(s.size,256*1024);const paint=async()=>{const bytes=await s.read(0,pos);signal.throwIfAborted();h.replaceChildren();textPreview(h,decode(bytes),type);
   if(pos<s.size){const more=elt('button','继续阅读');more.type='button';more.onclick=()=>{pos=Math.min(s.size,pos+256*1024);paint().catch(e=>{if(!signal.aborted)more.textContent=e.message;});};h.append(more);}};await paint();}
 else{const p=elt('p','此文件没有可用的内容解码器。');h.append(p,elt('small','文件头 · 十六进制'),elt('pre',[...part.slice(0,96)].map(n=>n.toString(16).padStart(2,'0')).join(' ')));}
 if(!signal.aborted&&state.scroll)h.scrollTop=state.scroll;
 }catch(e){error(e);}
 finally{h.setAttribute('aria-busy','false');}return close;
}
export async function getPreviewBlob(o){const scope=o.scope||document.documentElement.dataset.previewScope;if(!scope)throw Error('当前登录会话已失效');if(o.blob){await rememberBlob(scope,o.key,o.blob,o.version);return o.blob;}
 const local=await cachedBlob(scope,o.key,o.version);if(local)return local;return byteSource({...o,scope},o.signal||new AbortController().signal).full();}
