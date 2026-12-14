/** Opt-in bridge for the legacy shared Durable Object.
 * Never deploy as the destination. Does not enter or exit maintenance mode. */
import app,{Maintenance} from '../src/index';
import {ComputerHub as ExistingHub} from '../src/cloudflare';
import {DurableObject} from 'cloudflare:workers';
import type {DeviceSocket} from '../src/runtime';
import {json,type Env} from '../src/types';

export {Maintenance};
interface ExportEnv extends Env {BRIDGE_LEGACY_EXPORT_TOKEN?:string}
const endpoint='/__bridge_legacy_export';
const encoder=new TextEncoder();
const denied=()=>json({error:'export_unauthorized'},401);
const response=(x:unknown)=>Response.json(x,{headers:{'Cache-Control':'no-store'}});
function allowed(request:Request,env:ExportEnv){
  const key=env.BRIDGE_LEGACY_EXPORT_TOKEN;
  if(!key||key.length<32||key===env.BRIDGE_SECRET)return false;
  const a=encoder.encode(request.headers.get('authorization')??''),b=encoder.encode('Bearer '+key);
  return a.length===b.length&&crypto.subtle.timingSafeEqual(a,b);
}
export class ComputerHub extends DurableObject<ExportEnv> {
  private delegate?:ExistingHub;
  private live(){
    // The regular constructor starts chat producers. An export may be the
    // first request after hibernation and must not start them.
    return this.delegate??=new ExistingHub(this.ctx,this.env);
  }
  override async fetch(request:Request):Promise<Response>{
    const url=new URL(request.url);
    if(url.pathname!==endpoint)return this.live().fetch(request);
    if(!allowed(request,this.env))return denied();
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
    const cursor=url.searchParams.get('cursor');
    if(cursor!==null&&(!cursor.length||encoder.encode(cursor).length>2048))return json({error:'invalid_cursor'},400);
    // A page is coherent for readback. Different pages are NOT a consistent
    // handoff until the source has separately stopped accepting writes.
    const page=await this.ctx.storage.transaction(async tx=>{
      const records=await tx.list({limit:20,...(cursor?{startAfter:cursor}:{})});
      const items=[...records].map(([key,value])=>({type:'hub',key,value}));
      return {alarm:cursor===null?await tx.getAlarm():null,items,
        cursor:records.size===20?items.at(-1)!.key:null};
    });
    return response(page);
  }
  webSocketMessage(socket:DeviceSocket,message:string|ArrayBuffer){return this.live().webSocketMessage(socket,message);}
  webSocketClose(socket:DeviceSocket,code:number,reason:string){return this.live().webSocketClose(socket,code,reason);}
  webSocketError(socket:DeviceSocket){return this.live().webSocketError(socket);}
  alarm(){return this.live().alarm();}
}
export default {
  fetch(request:Request,env:ExportEnv,ctx:ExecutionContext){
    const url=new URL(request.url);
    if(url.pathname!==endpoint)return app.fetch(request,env,ctx);
    if(!allowed(request,env))return denied();
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
    return env.HUB.get(env.HUB.idFromName('shared')).fetch(request);
  },
};
