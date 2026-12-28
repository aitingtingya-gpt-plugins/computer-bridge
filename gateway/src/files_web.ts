import {previewData} from './preview_http';
import type {ApplicationEnv} from './runtime';
import {json,type Data} from './types';
import {fileWorkspace} from './file_workspace_ui';
import {accountNavigation} from './accounts_ui';
import {filesBrowserPath,filesBrowserSource} from './files_asset';

export async function filesPage(request:Request,env:ApplicationEnv,actor:Data|null,
  control:(env:ApplicationEnv,action:string,body:Data,actor:Data)=>Promise<Response>,
  page:(title:string,body:string,headers?:HeadersInit,pageClass?:string)=>Response):Promise<Response>{
  const url=new URL(request.url),path=url.pathname;
  if(path===filesBrowserPath&&request.method==='GET')return new Response(filesBrowserSource,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}});
  if(!actor)return json({error:'请先登录工作台'},401);
  if(!['GET','HEAD'].includes(request.method)&&(request.headers.get('x-csrf-token')!==actor.nonce||
    (request.headers.has('origin')&&request.headers.get('origin')!==new URL(env.PUBLIC_URL).origin)))return json({error:'invalid_form'},403);
  if(path==='/manage/files/preview-data'&&['HEAD','GET'].includes(request.method))return previewData(request,env,actor,control);
  if(/^\/manage\/files\/data\/[0-9a-f]{64}(?:\/commit)?$/.test(path)){
    const headers=new Headers(request.headers);
    headers.set('x-computer-bridge-account',actor.id);headers.set('x-computer-bridge-epoch',String(actor.epoch));
    headers.delete('cookie');headers.delete('authorization');
    return env.service(new Request(request,{headers}));
  }
  if(path==='/manage/files/desktop'&&request.method==='POST'){
    const v=await request.json<Data>();
    if(typeof v?.device!=='string'||!v.device||!['list','capture'].includes(v.action)||
      v.action==='capture'&&![v.screen,v.desktop].every(s=>typeof s==='string'&&s.length>0&&s.length<=256))
      return json({error:'请选择有效的电脑和桌面'},400);
    return control(env,'human-desktop',{device:v.device,action:v.action,session_expires:actor.expires_at,
      ...(v.action==='capture'?{screen:v.screen,desktop:v.desktop}:{})},actor);
  }
  if(path==='/manage/files/action'&&request.method==='POST'){
    const v=await request.json<Data>();
    return control(env,'human-files',{device:v.device,action:v.action,path:v.path,offset:v.offset,version:v.version,length:v.length,
      name:v.name,paths:v.paths,destination:v.destination,content_b64:v.content_b64,policy:v.policy,job_id:v.job_id,request_key:v.request_key,query:v.query,seen:v.seen,permanent:v.permanent===true,sort:v.sort,descending:v.descending===true,filter:v.filter,
      size:v.size,sha256:v.sha256,overwrite:v.overwrite===true,preview:v.preview===true,session_expires:actor.expires_at},actor);
  }
  if(path!=='/manage/files'||request.method!=='GET')return json({error:'not_found'},404);
  const response=await control(env,'human-file-devices',{},actor);
  if(!response.ok)return response;
  const {computers}=await response.json<{computers:Data[]}>();
  const requested=url.searchParams.get('device')||'';
  if(requested&&!computers.some(d=>d.id===requested))return json({error:'没有此设备的远控权限'},403);
  const current=requested||(computers.find(d=>d.online)||computers[0])?.id||'';
  return page('远控',accountNavigation(actor)+fileWorkspace(computers,current,actor.nonce)+
    `<script type="module" src="${filesBrowserPath}"></script>`,undefined,'management-page files-page');
}
