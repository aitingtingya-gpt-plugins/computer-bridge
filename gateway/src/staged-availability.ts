import type {MigrationModule} from './migration-admission';
import {isWorkbenchNavigation} from './workbench_reconnect';

export const routePath='/.well-known/computer-bridge-route';
export const progressPath='/.well-known/computer-bridge-progress';
export const syncNotice='正在进行服务器数据自动同步';
export interface StagedView {open:readonly MigrationModule[];progress:unknown;sync?:boolean}
export interface RouteIdentity {batchId?:string;targetId:string;generation:number;migrationId:string|null}

// The saved route identifies the handoff even after activation. Only expose a
// batch while the writer is paused or the recipient is still taking over.
export function publicRouteIdentity(route:RouteIdentity,gate:{phase:string;sync?:{batchId:string}}){
  const {targetId,generation,migrationId}=route;
  const pending=gate.phase==='standby'||gate.phase==='staging';
  const batchId=gate.sync?.batchId??(pending?route.batchId:undefined);
  return {targetId,generation,migrationId,phase:gate.phase==='standby'?'waiting':gate.phase,
    ...(batchId?{batchId}:{})};
}

// These sockets have no user/device identity and never join business socket groups.
// Once the required module opens the client must reconnect and present credentials.
export function socketModule(path:string):MigrationModule|undefined{
  return path==='/device/connect'?'devices':path==='/chat/live'?'chat':path==='/manage/terminal/live'?'remote':undefined;
}
export function pageModule(path:string):MigrationModule|undefined{
  if(path==='/chat'||path==='/chat/connect')return 'chat';
  if(path==='/manage/files'||path.startsWith('/manage/files/')||path==='/manage/updates'||path==='/manage/command-approval')return 'remote';
  return undefined;
}
export function anonymousNotice(view:StagedView){
  return JSON.stringify({type:'bridge.failover.progress',progress:{stage:view.sync?'sync':'waiting',
    message:view.sync?syncNotice:'正在切换服务器',open:view.open,modules:(view.progress as {modules?:unknown}|null)?.modules}});
}
export function waitingResponse(request:Request,view:StagedView):Response {
  const headers={'Cache-Control':'no-store','Retry-After':'2'};
  const message=view.sync?syncNotice:'正在切换服务器';
  if(!isWorkbenchNavigation(request))return Response.json({error:view.sync?'sync_pending':'migration_pending',
    executed:false,message:view.sync?message:'服务器切换中；请求未执行',migration:view.progress},{status:503,headers});
  // Retrying the original GET revalidates the browser cookie only once its module is open.
  const content='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Computer Bridge</title><main role="status"><h1>'+message+'</h1><p id="progress"></p><a id="settings" href="/manage/settings" hidden>进入设置</a></main><script>const label={accounts:"设置",devices:"设备",chat:"聊天",remote:"远控"};async function poll(){try{const r=await fetch("'+progressPath+'",{cache:"no-store"}),v=await r.json();document.querySelector("h1").textContent=v.message;document.querySelector("#progress").textContent=(v.migration?.modules||[]).map(m=>label[m.name]+" "+(m.percent===null?"等待":Math.floor(m.percent)+"%")).join(" · ");document.getElementById("settings").hidden=!v.open?.includes("accounts");if(!v.sync&&v.open?.includes("accounts")){const next=await fetch(location.href,{headers:{Accept:"text/html"},cache:"no-store"});if(next.ok||!next.headers.has("X-Bridge-Workbench-Reconnect"))location.reload();}}catch{}setTimeout(poll,2000)}poll();</script></html>';
  return new Response(content,{status:503,headers:{...headers,'Content-Type':'text/html; charset=utf-8','X-Bridge-Workbench-Reconnect':'1'}});
}
export function publicProgress(view:StagedView){
  return Response.json({message:view.sync?syncNotice:view.open.includes('remote')?'服务已就绪':'正在切换服务器',
    sync:!!view.sync,open:view.open,migration:view.progress},{headers:{'Cache-Control':'no-store'}});
}

// Event streams outlive their HTTP handlers. Retire the old subscriptions at the gate
// transition, including a stream returned by a request admitted in an earlier revision.
export class StagedStreams{
  revision=0;
  private streams=new Set<(message:string)=>void>();
  changed(message:string){this.revision++;for(const close of this.streams)close(message);}
  response(revision:number,response:Response,message:string){
    if(revision!==this.revision){void response.body?.cancel().catch(()=>{});return Response.json({error:'availability_changed',message},
      {status:503,headers:{'Cache-Control':'no-store'}});}
    if(!response.body||!response.headers.get('content-type')?.startsWith('text/event-stream'))return response;
    const reader=response.body.getReader(),listeners=this.streams;
    let stop:(message:string)=>void,closed=false;
    const body=new ReadableStream<Uint8Array>({
      start(controller){stop=message=>{if(closed)return;closed=true;listeners.delete(stop);
        controller.enqueue(new TextEncoder().encode(': '+message+'\n\n'));controller.close();void reader.cancel().catch(()=>{});};listeners.add(stop);},
      async pull(controller){try{const part=await reader.read();if(closed)return;
        if(part.done){closed=true;listeners.delete(stop);controller.close();}else controller.enqueue(part.value);}
        catch(error){if(!closed){closed=true;listeners.delete(stop);controller.error(error);}}},
      cancel(reason){closed=true;listeners.delete(stop);return reader.cancel(reason);},
    });
    return new Response(body,{status:response.status,headers:response.headers});
  }
}
