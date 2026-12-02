import {json,type Data} from './types';
import type {ApplicationEnv} from './runtime';
const SLICE=512*1024;
type Control=(env:ApplicationEnv,action:string,body:Data,actor:Data)=>Promise<Response>;
/** Every read goes through the live filesystem grant. No transfer rows, read counters or shared download locks. */
export async function previewData(req:Request,env:ApplicationEnv,actor:Data,control:Control):Promise<Response>{
  const u=new URL(req.url), device=u.searchParams.get('device'), path=u.searchParams.get('path'), version=u.searchParams.get('version');
  if(!device||!path)return json({error:'请选择电脑和文件'},400);
  const rpc=(action:string,extra:Data={})=>control(env,'human-files',{device,path,version,action,...extra},actor);
  const meta=await rpc('preview_stat'); if(!meta.ok)return meta;
  const file=await meta.json<Data>(),size=file.size;
  const etag='"'+file.version+'"';
  const h=new Headers({'ETag':etag,'Accept-Ranges':'bytes','Cache-Control':'private, no-store','Content-Security-Policy':"sandbox; default-src 'none'",'X-Content-Type-Options':'nosniff','Content-Type':file.mime,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.name)});
  if(req.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers:h});
  let lo=0, hi=size-1,status=200;
  const range=req.headers.get('Range');
  if(range && (!req.headers.has('If-Range')||req.headers.get('If-Range')===etag)){
    const match=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(!match||(!match[1]&&!match[2])){h.set('Content-Range','bytes */'+size);return new Response(null,{status:416,headers:h});}
    lo=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
    hi=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
    if(lo>hi||!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)){h.set('Content-Range','bytes */'+size);return new Response(null,{status:416,headers:h});}
    // Browsers request bytes=N- when seeking video; send one bounded playable window.
    if(match[1]&&!match[2])hi=Math.min(hi,lo+8*1024*1024-1);
    status=206;h.set('Content-Range',`bytes ${lo}-${hi}/${size}`);
  }
  h.set('Content-Length',String(hi-lo+1));
  if(req.method==='HEAD'||!size)return new Response(null,{status,headers:h});
  let cancelled=false;
  return new Response(new ReadableStream<Uint8Array>({async pull(controller){
    if(cancelled||req.signal.aborted){controller.close();return;}
    const n=Math.min(hi-lo+1,SLICE),r=await rpc('preview_read',{version:file.version,offset:lo,length:n});
    if(!r.ok)throw Error('文件读取中断：'+r.status);
    const data=await r.json<Data>(); if(cancelled||req.signal.aborted)return;
    const bytes=Uint8Array.from(atob(data.data),c=>c.charCodeAt(0));
    if(bytes.length!==n||data.version!==file.version)throw Error('文件已经更改');
    controller.enqueue(bytes);lo+=n;if(lo>hi)controller.close();
  },cancel(){cancelled=true;}}),{status,headers:h});
}
