/** Publish version-matched browser assets; the Cloudflare manifest handshake only requests changed files. */
import {unzipSync,strFromU8} from 'fflate';
import type {Data} from './types';
const base64=(bytes:Uint8Array)=>{const chunks=[];for(let i=0;i<bytes.length;i+=16380)chunks.push(String.fromCharCode(...bytes.subarray(i,i+16380)));return btoa(chunks.join(''));};
export async function updateStatic(account:string,artifact:Data,githubHeaders:HeadersInit,
  session:(manifest:Data)=>Promise<Data>){
 const r=await fetch(artifact.url,{headers:githubHeaders});if(!r.ok)throw Error('无法下载工作台静态资源：'+r.status);
 const raw=await r.arrayBuffer();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
 if(sha!==artifact.sha256||raw.byteLength!==artifact.size)throw Error('工作台静态资源校验失败');
 const files=unzipSync(new Uint8Array(raw));const {manifest,headers}=JSON.parse(strFromU8(files['manifest.json'])) as {manifest:Record<string,{hash:string,size:number}>,headers:string};
 const result=await session(manifest),initial=result.jwt,buckets=result.buckets as string[][];
 const tokenPayload=JSON.parse(atob(initial.split('.')[1].replaceAll('-','+').replaceAll('_','/')));
 const single=tokenPayload.wrangler_single_asset_uploads===true;const byHash=new Map(Object.entries(manifest).map(([k,v])=>[v.hash,k.slice(1)]));
 let final=buckets.length?null:initial;
 for(const bucket of buckets){const form=new FormData();
  for(const hash of bucket){const name=byHash.get(hash);if(!name)throw Error('静态资源清单不一致');
   const bytes=files[name] as Uint8Array<ArrayBuffer>,type=name.endsWith('.js')||name.endsWith('.mjs')?'text/javascript':name.endsWith('.wasm')?'application/wasm':name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':name.endsWith('.txt')?'text/plain':'application/octet-stream';
   if(single){const rr=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/assets/upload/'+hash,{method:'POST',headers:{Authorization:'Bearer '+initial,'Content-Type':type},body:bytes});
     const d=await rr.json<Data>();if(!rr.ok||!d.success)throw Error('静态资源上传失败：'+rr.status);if(d.result?.jwt)final=d.result.jwt;}
   else form.append(hash,new File([base64(bytes)],hash,{type}),hash);}
  if(!single){const rr=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/assets/upload?base64=true',{method:'POST',headers:{Authorization:'Bearer '+initial},body:form});
    const d=await rr.json<Data>();if(!rr.ok||!d.success)throw Error('静态资源上传失败：'+rr.status);if(d.result?.jwt)final=d.result.jwt;}
 }if(!final)throw Error('Cloudflare 未确认静态资源上传');return {jwt:final,config:{html_handling:'none',_headers:headers}};
}
