/** Explicit source-only entrypoint. Retain the same named ComputerHub class,
 * "shared" instance, signing secret and OAuth KV binding. Not a destination
 * and not an attestation that historical KV is authoritative. */
import {Maintenance} from '../src/index';
import {serveApplication} from '../src/application';
import {ComputerHub as ExistingHub} from '../src/cloudflare';
import {SOURCE_WRITER_FENCE_KEY} from '../src/source-writer-fence';
import {json,type Env} from '../src/types';
import type {DeviceSocket} from '../src/runtime';
import {isWorkbenchNavigation,workbenchReconnectPage} from '../src/workbench_reconnect';

export {Maintenance};
interface SourceEnv extends Env {BRIDGE_LEGACY_SOURCE_TOKEN?:string}
const controlPrefix='/__bridge_legacy_source/';
const intentKey='runtime:legacy-source-admission';
const encoder=new TextEncoder();
type Intent={migrationId:string;phase:'draining'|'frozen';alarm:number|null;watermark?:string};
type Fence={migrationId:string;fencedAt:number};

const pending=()=>json({error:'migration_source_paused',executed:false,message:'服务器切换中；请求未执行'},503);
const unauthorized=()=>json({error:'migration_control_unauthorized'},401);
function allowed(request:Request,env:SourceEnv){
  const expected=env.BRIDGE_LEGACY_SOURCE_TOKEN;
  if(!expected||expected.length<32||expected===env.BRIDGE_SECRET)return false;
  const a=encoder.encode(request.headers.get('authorization')??''),b=encoder.encode('Bearer '+expected);
  return a.length===b.length&&crypto.subtle.timingSafeEqual(a,b);
}
function alarmMin(a:number|null,b:number|null){
  return a===null?b:b===null?a:Math.min(a,b);
}
function state(intent:Intent|undefined,busy:number){
  return {
    phase:intent?.phase??'open',migrationId:intent?.migrationId??null,watermark:intent?.watermark??null,
    permanent:intent?.phase==='frozen',alarm:intent?.alarm??null,busy,
    oauthAdmissionClosed:!!intent,trackedOAuthDrained:intent?.phase==='frozen',
    oauthFenced:false,oauthAuthoritative:false,releaseReady:false,
    blocker:'historical_legacy_oauth_kv_consistency_unattested',
  };
}

export class ComputerHub extends ExistingHub {
  private intent?:Intent;
  private busy=0;
  private tail:Promise<unknown>=Promise.resolve();
  private readonly sourceEnv:SourceEnv;

  constructor(ctx:DurableObjectState,env:SourceEnv){
    super(ctx,env,{waitUntil:work=>this.keepAlive(work)});
    this.sourceEnv=env;
    const ready=ctx.blockConcurrencyWhile(async()=>{
      this.intent=await ctx.storage.get<Intent>(intentKey);
      const saved=await ctx.storage.get<Fence>(SOURCE_WRITER_FENCE_KEY);
      // If a restart lands between the core fence and the final receipt,
      // stay closed. A retry with the same migration ID completes the receipt.
      if(saved&&!this.intent)this.intent={phase:'draining',migrationId:saved.migrationId,alarm:await ctx.storage.getAlarm()};
      if(saved&&this.intent?.migrationId!==saved.migrationId)throw Error('legacy source fence conflict');
    });
    ctx.waitUntil(ready.then(async()=>{
      if(!this.intent)await this.observe(()=>this.core.start());
    }).catch(error=>console.error('legacy_source_init',(error as Error).name)));
  }

  private async observe<T>(run:()=>T|Promise<T>):Promise<T>{
    this.busy++;
    try{return await run();}finally{this.busy--;}
  }
  private keepAlive(work:Promise<unknown>){
    this.ctx.waitUntil(this.observe(()=>work));
  }
  private oauth(){
    // Preserve the physical legacy KV namespace. Count the actual I/O in
    // addition to the app promise and waitUntil promises. Results are not
    // cached here and an existing admitted request may finish during draining.
    return new Proxy(this.sourceEnv.OAUTH_KV,{
      get:(binding,prop)=>{
        const member=Reflect.get(binding,prop,binding);
        if(typeof member!=='function')return member;
        return (...args:unknown[])=>this.observe(()=>{
          if(this.intent?.phase==='frozen')throw Error('legacy OAuth admission is permanently closed');
          return Reflect.apply(member,binding,args);
        });
      },
    });
  }

  override async fetch(request:Request):Promise<Response>{
    const url=new URL(request.url);
    if(url.pathname.startsWith(controlPrefix)){
      if(!allowed(request,this.sourceEnv))return unauthorized();
      const next=this.tail.then(()=>this.control(request,url));
      this.tail=next.catch(()=>{});
      return next.catch(()=>json({error:'legacy_source_control_failed'},500));
    }
    if(this.intent)return isWorkbenchNavigation(request)?workbenchReconnectPage(true):pending();
    // Existing service-bound Maintenance calls, never a public forwarding URL.
    if(url.origin==='https://internal'&&request.method==='POST'&&
      /^\/internal\/(busy|drain|resume)$/.test(url.pathname))
      return this.observe(()=>super.fetch(request));
    // Include the *outer* HTTP auth, consent, token/revoke and MCP pre-auth
    // handler in the same actor and admission counter as business requests.
    return this.observe(()=>serveApplication(request,{
      PUBLIC_URL:this.sourceEnv.PUBLIC_URL,BRIDGE_SECRET:this.sourceEnv.BRIDGE_SECRET,
      OAUTH_KV:this.oauth(),service:req=>super.fetch(req),
    },{waitUntil:work=>this.keepAlive(work),passThroughOnException:()=>{}} as ExecutionContext));
  }

  override async webSocketMessage(socket:DeviceSocket,message:string|ArrayBuffer){
    if(this.intent?.phase==='frozen')return;
    return this.observe(()=>this.intent?this.core.drainMigrationSocket(socket,message):super.webSocketMessage(socket,message));
  }
  override webSocketClose(socket:DeviceSocket,code:number,reason:string){
    if(this.intent)return this.observe(()=>this.core.webSocketClose(socket,code,reason,false));
    return this.observe(()=>super.webSocketClose(socket,code,reason));
  }
  override webSocketError(socket:DeviceSocket){
    if(this.intent)return this.webSocketClose(socket,1011,'Device transport error');
    return this.observe(()=>super.webSocketError(socket));
  }
  override async alarm(){
    if(this.intent)return;
    return this.observe(()=>super.alarm());
  }

  private async control(request:Request,url:URL):Promise<Response>{
    const method=request.method,action=url.pathname.slice(controlPrefix.length);
    const s=this.ctx.storage;
    if(action==='status'&&method==='GET')return json(state(this.intent,this.busy));
    if(action==='freeze'&&method==='POST'){
      const {migrationId}=await request.json<{migrationId?:unknown}>();
      if(typeof migrationId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(migrationId))
        return json({error:'invalid_migration_id'},400);
      if(this.intent&&this.intent.migrationId!==migrationId)
        return json({error:'migration_id_conflict'},409);
      if(this.intent?.phase==='frozen')return json(state(this.intent,this.busy));
      // Close admission before the first await, then durably persist that
      // intent before any drain is reported. Only this control lane can seal.
      const current=this.intent??{migrationId,phase:'draining' as const,alarm:null};
      this.intent=current;
      const admission=await s.transaction(async tx=>{
        const previous=await tx.get<Intent>(intentKey);
        if(previous&&previous.migrationId!==migrationId)throw Error('legacy source intent changed');
        const durable=previous??{...current,alarm:await tx.getAlarm()};
        if(!previous)await tx.put(intentKey,durable);
        return durable;
      });
      this.intent=admission;
      if(this.busy)return json({...state(admission,this.busy),error:'draining_busy'},409);
      const sealed=await this.core.fenceMigrationSource(migrationId);
      if(!sealed||this.busy)return json({...state(admission,this.busy),error:'draining_busy'},409);
      const frozen=await s.transaction(async tx=>{
        const fenced=await tx.get<Fence>(SOURCE_WRITER_FENCE_KEY);
        if(fenced?.migrationId!==migrationId)throw Error('legacy source fence not durable');
        const result:Intent={...admission,phase:'frozen',watermark:crypto.randomUUID(),
          alarm:alarmMin(admission.alarm,await tx.getAlarm())};
        await tx.put(intentKey,result);
        await tx.deleteAlarm();
        return result;
      });
      this.intent=frozen;
      return json(state(frozen,0));
    }
    if(action==='hub'&&method==='GET'){
      const sealed=this.intent;
      if(sealed?.phase!=='frozen'||url.searchParams.get('watermark')!==sealed.watermark)
        return json({error:'exact_source_fence_required'},409);
      const cursor=url.searchParams.get('cursor');
      if(cursor!==null&&(!cursor||encoder.encode(cursor).length>2048))return json({error:'invalid_cursor'},400);
      const records=await s.list({limit:20,...(cursor?{startAfter:cursor}:{})});
      return json({items:[...records].filter(([key])=>key!==intentKey&&key!==SOURCE_WRITER_FENCE_KEY)
        .map(([key,value])=>({type:'hub',key,value})),
        cursor:records.size===20?[...records.keys()].at(-1):null,
        migrationId:sealed.migrationId,watermark:sealed.watermark,alarm:sealed.alarm,
        hubOnly:true,oauthAuthoritative:false,releaseReady:false});
    }
    // In particular, never export a historical OAuth KV listing as a sealed
    // source archive or provide a public resume endpoint.
    return json({error:'unknown_legacy_source_control'},404);
  }
}

export default {
  fetch(request:Request,env:SourceEnv):Promise<Response>{
    const url=new URL(request.url);
    if(url.pathname.startsWith(controlPrefix)){
      if(!allowed(request,env))return Promise.resolve(unauthorized());
    }else{
      // Keep the canonical origin and do not allow a public request to
      // masquerade as a service-bound Maintenance call on https://internal.
      const canonical=new URL(env.PUBLIC_URL);
      if(canonical.protocol!=='https:'||canonical.hostname==='internal')return Promise.resolve(json({error:'invalid_public_origin'},503));
      url.host=canonical.host;url.protocol=canonical.protocol;
      request=new Request(url,request);
    }
    return env.HUB.get(env.HUB.idFromName('shared')).fetch(request);
  },
};
