import {unzipSync} from 'fflate';
import {STEP} from './cache.mjs';
const base='/preview/v1/pdf-6.5.438/';
let fonts;
class Resources{async fetch({kind,filename}){const set=await(fonts??=fetch(base+'resources.bin').then(r=>{if(!r.ok)throw Error('PDF 字体资源不可用');return r.arrayBuffer();}).then(b=>unzipSync(new Uint8Array(b))).catch(e=>{fonts=null;throw e;}));
const file=set[({cMapUrl:'cmaps',standardFontDataUrl:'standard_fonts',wasmUrl:'wasm'})[kind]+'/'+filename];
if(!file)throw Error('缺少 PDF 字体或解码器：'+filename);return file.slice();}}
export async function pdfPreview(src,host,ctx,state){
 const pdf=await import('/preview/v1/pdf-6.5.438/pdf.min.mjs');ctx.signal.throwIfAborted();
 pdf.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
 const head=await src.read(0,Math.min(src.size,STEP)),fail=e=>{if(!ctx.signal.aborted){host.textContent=e.message;void task.destroy();}};
 let range;if(head.length<src.size){range=new pdf.PDFDataRangeTransport(src.size,head);range.requestDataRange=(a,b)=>{src.read(a,b).then(bytes=>{if(!ctx.signal.aborted)range.onDataRange(a,bytes);}).catch(fail);};}
 const task=pdf.getDocument({...(range?{range,rangeChunkSize:STEP}:{data:head}),disableStream:true,disableAutoFetch:true,enableXfa:false,isEvalSupported:false,
  disableWorkerRendering:true,useWorkerFetch:false,BinaryDataFactory:Resources,cMapUrl:base,cMapPacked:true,standardFontDataUrl:base,wasmUrl:base,iccUrl:base});
 ctx.onClose(()=>{void task.destroy();});const doc=await task.promise;ctx.signal.throwIfAborted();
 const bar=document.createElement('div');bar.className='pv-pager';const prev=document.createElement('button'),next=document.createElement('button'),counter=document.createElement('span');
 prev.type=next.type='button';prev.textContent='‹';next.textContent='›';prev.ariaLabel='上一页';next.ariaLabel='下一页';bar.append(prev,counter,next);
 const canvas=document.createElement('canvas');host.replaceChildren(bar,canvas);let active,seq=0;
 async function draw(n){const own=++seq;active?.cancel();state.page=n;prev.disabled=n<=1;next.disabled=n>=doc.numPages;counter.textContent=n+' / '+doc.numPages;
 const page=await doc.getPage(n);if(own!==seq||ctx.signal.aborted)return;const natural=page.getViewport({scale:1}),w=Math.min(1750,Math.max(250,Math.floor(host.clientWidth||580))*Math.min(devicePixelRatio||1,2));
 const scale=Math.min(w/natural.width,2400/natural.height),viewport=page.getViewport({scale});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);canvas.setAttribute('aria-label','PDF 第 '+n+' 页');
 active=page.render({canvas,canvasContext:canvas.getContext('2d'),viewport});try{await active.promise;}catch(e){if(e.name!=='RenderingCancelledException')throw e;}}
 prev.onclick=()=>draw(state.page-1).catch(fail);next.onclick=()=>draw(state.page+1).catch(fail);await draw(Math.max(1,Math.min(doc.numPages,state.page||1)));
}
