import {URL} from 'node:url';
import {readFile} from 'node:fs/promises';
const resources=new URL('./public/preview/v1/',import.meta.url);
export async function staticPreview(request:Request):Promise<Response|null>{
 const match=/^\/preview\/v1\/([\w.-]+(?:\/[\w.-]+)?)$/.exec(new URL(request.url).pathname);if(!match)return null;
 if(!['HEAD','GET'].includes(request.method)||match[1].split('/').some(s=>s.startsWith('.')))return new Response(null,{status:404});
 let bytes;try{bytes=await readFile(new URL(match[1],resources));}catch{return new Response(null,{status:404});}
 const h=new Headers({'Content-Type':(match[1].endsWith('.mjs')||match[1].endsWith('.js'))?'text/javascript; charset=utf-8':match[1].endsWith('.wasm')?'application/wasm':match[1].endsWith('.css')?'text/css':match[1].endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream','X-Content-Type-Options':'nosniff',
  'Cache-Control':/^(terminal-6[.]0[.]0\/|pdf-|archive-|viewer-[0-9a-f]{16}\.js)/.test(match[1])?'public,max-age=31536000,immutable':'public,max-age=0,must-revalidate'});
 const etag='"'+bytes.length+'-'+(await import('node:crypto')).createHash('sha256').update(bytes).digest('hex').slice(0,16)+'"';h.set('ETag',etag);
 if(request.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers:h});
 return new Response(request.method==='GET'?new Uint8Array(bytes):null,{headers:h});
}
