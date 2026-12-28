import {assertStagedKeyset} from './staged-keyset';
import {pageModule,anonymousNotice,socketModule,publicProgress,publicRouteIdentity,routePath,progressPath,waitingResponse,StagedStreams,syncNotice,type RouteIdentity} from '../src/staged-availability';
import {isWorkbenchNavigation} from '../src/workbench_reconnect';
import {cowReplicaSnapshot} from './cow-replica-snapshot';
import {reconcileRegistrations} from './legacy-registrations';
import {JOURNAL_HEAD,JOURNAL_ROOT} from './bridge-atomic-journal';
/** Managed Cloudflare Hub. The ordinary single-server Worker keeps its own entrypoint. */
import {DurableObject} from 'cloudflare:workers';
import {serveApplication} from '../src/application';
import {ComputerHubCore} from '../src/hub';
import {cloudflareWebhookFetch} from '../src/webhook';
import {json,type Env} from '../src/types';
import type {DeviceSocket,KeyStore,ListOptions,Store} from '../src/runtime';
import {generationKV,writeMigrationKV} from './worker-pilot-kv';
import {SOURCE_WRITER_FENCE_KEY} from '../src/source-writer-fence';
import {MIGRATION_MODULES,type MigrationModule} from '../src/migration-admission';
import {bridgeRecordOwner,clusterSessionSignerRecord} from './bridge-snapshot-partition.mjs';
import {clusterSessionSigner} from './cluster-session-signer';
import {checkModuleSlice,type ModuleProof} from './stream-readiness';
import {verifyStagedModule} from './staged-readiness';
import {stagedState,stagedStatus,stagedModule,stagedBegin,residentMatches,stagedResident,stagedPage,stagedVerify,stagedOpen,type StagedAdmission,type StagedManifest} from './staged-admission';
import {consistentOAuthKV,isOAuthStorageKey,oauthStorageKey,stageOAuthRecord,type LegacyOAuthRead,type OAuthRecord,oauthStoragePrefix} from './bridge-oauth-store';
import {withAtomicBridgeJournal} from './bridge-atomic-journal';
import {generationStore,hasPagedReplica,isPagedReplicaControlKey} from './paged-replica-snapshot';
import {businessReplica} from './bridge-business-replica';

export interface PilotEnv extends Env {BRIDGE_NODE_ID?:string;PILOT_CONTROL_TOKEN:string;PILOT_ORIGIN_TOKEN:string;PILOT_OAUTH_STORE?:string;PILOT_PAGED_SNAPSHOTS?:string;PILOT_BUSINESS_REPLICATION?:string;BRIDGE_REQUIRE_CLUSTER_SIGNER?:string;BRIDGE_CLUSTER_WRAP_KEY?:string}
type Phase='standby'|'loading'|'sealed'|'active'|'frozen'|'staging';
type Gate={proofs?:Partial<Record<MigrationModule,ModuleProof>>;phase:Phase; epoch:number; alarm:number|null; next:number; plan:string[]; route?:RouteIdentity; sync?:{batchId:string,alarm:number|null,drained:boolean}; lastSync?:string; staged?:StagedAdmission; baseline?:number; permanent?:boolean; freezeRequested?:string};
type Row={type:'hub';key:string;value:unknown}|{type:'oauth';key:string;value:string;expires:number|null;metadata:unknown};
const gateKey='__bridge_failover_gate_v1';
const controlPath='/__bridge_failover/';
const INTERNAL='x-bridge-pilot-control';
const EPOCH='x-bridge-pilot-epoch';
const WORKER_ORIGIN='x-bridge-pilot-origin';
const encoder=new TextEncoder();
const signingProofDomain=encoder.encode('\0computer-bridge:cluster:signing-key-proof:v1\0');
const same=(a:string,b:string)=>{const x=encoder.encode(a),y=encoder.encode(b);return y.length>0&&x.length===y.length&&crypto.subtle.timingSafeEqual(x,y);};
const blocked=()=>json({error:'migration_not_active'},503);
const checksum=async(b:Uint8Array)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
const epochOf=(v:string|null)=>v&&/^(0|[1-9]\d{0,13})$/.test(v)?Number(v):null;
const validOAuthRow=(row:Extract<Row,{type:'oauth'}>,strong:boolean)=>typeof row.value==='string'&&
  (row.expires===null||Number.isSafeInteger(row.expires)&&row.expires>0||strong&&row.expires===0&&row.value==='');

export class FailoverPilotHub extends DurableObject<PilotEnv>{
  private signedCore?:ComputerHubCore;
  private signer:string|null=null;
  private readonly signerRequired:boolean;
  private readonly signerBox:ReturnType<typeof clusterSessionSigner>;
  private readonly createCore:(secret:string)=>ComputerHubCore;
  private get core(){
    if(!this.signedCore)throw Error('effective cluster signing key unavailable');
    return this.signedCore;
  }
  private oauthStorage:Store;
  private logicalControl:Store;
  private controlKeys:(s:DurableObjectStorage|DurableObjectTransaction)=>KeyStore;
  private journal?:ReturnType<typeof withAtomicBridgeJournal>;
  private business?:ReturnType<typeof businessReplica>;
  private gate:Gate={phase:'standby',epoch:-1,alarm:null,next:0,plan:[]};
  private streams=new StagedStreams();
  private busy=0;
  private serial=Promise.resolve();
  private paused=false;
  constructor(ctx:DurableObjectState,env:PilotEnv,private readonly legacyOAuth?:LegacyOAuthRead,private readonly adoptExisting=false){
    super(ctx,env);
    this.signerRequired=env.BRIDGE_REQUIRE_CLUSTER_SIGNER==='1'||env.BRIDGE_CLUSTER_WRAP_KEY!==undefined;
    this.signerBox=clusterSessionSigner(env.BRIDGE_CLUSTER_WRAP_KEY,env.PUBLIC_URL);
    const native=new WeakMap<KeyStore,DurableObjectStorage|DurableObjectTransaction>();
    const store=(s:DurableObjectStorage|DurableObjectTransaction,control=false):KeyStore=>{
      const mutable=<T>(fn:()=>Promise<T>,keys:readonly [string,unknown][]=[])=>{
        if(!control)this.writable(keys);
        return this.observe(fn());
      };
      const result:KeyStore={
        get:s.get.bind(s),
        put:((key:string|Record<string,unknown>,value?:unknown)=>mutable(
          ()=>typeof key==='string'?s.put(key,value):s.put(key),typeof key==='string'?[[key,value]]:Object.entries(key)
        )) as KeyStore['put'],
        delete:async key=>{
          const keys=typeof key==='string'?[key]:key;
          const existing=this.gate.phase==='staging'&&!control?await s.get<unknown>(keys):null;
          return mutable<boolean|number>(async()=>typeof key==='string'?await s.delete(key):await s.delete(key),
            keys.map(k=>[k,existing?.get(k)]));
        },
        requestAlarm:time=>mutable(async()=>{const t=await s.getAlarm();if(t!==null&&t<=time)return false;await s.setAlarm(time);return true;}),
        list:<T>(options:ListOptions)=>{
          const {endBefore,...rest}=options;
          return s.list<T>({...rest,...(endBefore?{end:endBefore}:{})});
        }
      };
      native.set(result,s);return result;
    };
    const makeStore=(control=false):Store=>({...store(ctx.storage,control),
      transaction:async<T>(body:(tx:KeyStore)=>Promise<T>)=>this.observe(ctx.storage.transaction(tx=>body(store(tx,control)))),
      setAlarm:(time:number)=>ctx.storage.transaction(async tx=>{await store(tx,control).requestAlarm!(time);})
    });
    this.controlKeys=scope=>store(scope,true);
    const physicalControl=makeStore(true);
    const business=env.PILOT_BUSINESS_REPLICATION==='1';
    const paged=env.PILOT_PAGED_SNAPSHOTS==='1';
    if(paged&&!business)throw Error('paged snapshots require business replication');
    const rootKey=(key:string)=>key===gateKey||key===SOURCE_WRITER_FENCE_KEY||key.startsWith('__bridge_stage:');
    const generation=paged?generationStore(physicalControl,{rootKey}):null;
    this.logicalControl=generation?.store??physicalControl;
    const application=makeStore();
    const appGeneration=paged?generationStore(physicalControl,{rootKey,beforeWrite:keys=>this.writable(keys),
      inspectDeletes:()=>this.gate.phase==='staging'}):null;
    const appStorage=appGeneration?.store??application;
    const businessKey=(key:string)=>!rootKey(key)&&!isPagedReplicaControlKey(key)&&!key.startsWith(JOURNAL_ROOT);
    const sourceAlarm=async(tx:KeyStore)=>{
      const role=await tx.get<Gate>(gateKey);
      if(role?.sync)return role.sync.alarm;
      if(!role||role.phase==='standby')return await tx.get<number>(JOURNAL_ROOT+'replica-alarm')??null;
      return role.phase==='frozen'?role.alarm:await native.get(generation?.unwrap(tx)??tx)!.getAlarm();
    };
    const cow=generation?cowReplicaSnapshot(this.logicalControl,{
      business:businessKey,watermark:async tx=>await tx.get<number>(JOURNAL_HEAD)??0,alarm:sourceAlarm,
    }):null;
    const applicationCow=appGeneration?cowReplicaSnapshot(appStorage,{
      business:businessKey,watermark:async tx=>await tx.get<number>(JOURNAL_HEAD)??0,alarm:async()=>null,
    }):null;
    const storage=applicationCow?.captureStore??appStorage;
    if(business&&env.PILOT_OAUTH_STORE!=='1')throw Error('business replication needs strongly stored OAuth');
    if(business)this.journal=withAtomicBridgeJournal(storage);
    if(business)this.business=businessReplica(cow?.captureStore??this.logicalControl,{
      ...(generation?{paged:{raw:physicalControl,generation},cow:cow!}:{}),
      space:()=>({bytes:ctx.storage.sql.databaseSize,limit:1_000_000_000,instance:ctx.id.toString(),
        sharedInstance:env.HUB.idFromName('shared').toString()}),
      // Control calls for this Durable Object share the same serialized lane.
      // The original shared object must retain its source fence even between
      // requests: a missing gate there means first installation.
      release:async(tx,e)=>{
        const gate=await tx.get<Gate>(gateKey);
        if(!env.BRIDGE_NODE_ID||e.node!==env.BRIDGE_NODE_ID||gate?.sync||
          (e.role==='frozen'?(!gate?.permanent||gate.epoch!==e.epoch):gate?.route!==undefined))
          throw Error('unconfirmed epoch retirement');
        if(adoptExisting&&(e.epoch!==0||e.image!==null||e.role!=='frozen'||!await tx.get(SOURCE_WRITER_FENCE_KEY)))
          throw Error('legacy epoch lacks permanent fence');
        return true;
      },
      afterRelease:async()=>{
        if(this.gate.phase!=='frozen')return ctx.storage.deleteAll();
        const fence=await ctx.storage.get(SOURCE_WRITER_FENCE_KEY);
        const gate:Gate={phase:'frozen',epoch:this.gate.epoch,permanent:true,alarm:null,next:0,plan:[]};
        // SQLite-backed objects batch consecutive writes without an intervening
        // await. Keep both permanent fences in the same write as retirement.
        // The old OAuth KV reader lives in its own namespace.
        const keep:Record<string,unknown>={[gateKey]:gate};
        if(fence)keep[SOURCE_WRITER_FENCE_KEY]=fence;
        await Promise.all([ctx.storage.deleteAll(),ctx.storage.put(keep)]);
        this.gate=gate;
      },
      role:async tx=>{
        const persisted=await tx.get<Gate>(gateKey);
        if(!persisted||persisted.phase==='standby')return 'standby';
        if(persisted.phase==='frozen')return 'frozen';
        if(persisted.phase==='active')return this.paused||persisted.freezeRequested?'blocked':'active';
        return 'blocked';
      },
      readNativeAlarm:tx=>sourceAlarm(cow?.unwrap(tx)??tx),
      isControlKey:rootKey,
    });
    this.oauthStorage=this.journal?.store??storage;
    this.createCore=secret=>new ComputerHubCore({storage:this.oauthStorage,
      migrationSourceStore:this.logicalControl,migrationAdmission:{read:async()=>this.admission()},
      waitUntil:work=>ctx.waitUntil(this.observe(work)),
      acceptWebSocket:(ws,tags)=>ctx.acceptWebSocket(ws as WebSocket,tags),
      getWebSockets:tag=>ctx.getWebSockets(tag).filter(ws=>ws.readyState===WebSocket.OPEN),
      equal:(a,b)=>crypto.subtle.timingSafeEqual(a,b)
    },{...env,BRIDGE_SECRET:secret,RUNTIME:'cloudflare',webhookFetch:cloudflareWebhookFetch});
    const ready=ctx.blockConcurrencyWhile(async()=>{
      const saved=await ctx.storage.get<Gate>(gateKey);
      if(saved)this.gate=saved;
      else if(adoptExisting){
        if(!legacyOAuth||await ctx.storage.get(SOURCE_WRITER_FENCE_KEY))throw Error('existing Hub cannot be adopted');
        await this.save({...this.gate,phase:'active',epoch:0});
      }
      if(!paged&&await hasPagedReplica({get:ctx.storage.get.bind(ctx.storage)}))
        throw Error('paged snapshot data requires its enabled storage adapter');
      if(!this.signerRequired||adoptExisting)this.installSigner(env.BRIDGE_SECRET);
      if(this.signerRequired&&adoptExisting&&this.signerBox&&this.journal&&this.gate.phase==='active'&&!this.gate.freezeRequested&&
          !await this.logicalControl.get(clusterSessionSignerRecord)){
        const sealed=await this.signerBox.seal(env.BRIDGE_SECRET);
        await this.oauthStorage.transaction(async tx=>{
          if(!await tx.get(clusterSessionSignerRecord))await tx.put(clusterSessionSignerRecord,sealed);
        });
      }
      if(this.signerRequired&&!adoptExisting&&(this.gate.phase==='active'||
          this.gate.phase==='staging'&&this.admission().open.includes('accounts'))){
        const signer=await this.replicatedSigner();
        if(signer)this.installSigner(signer);
      }
    });
    ctx.waitUntil(ready.then(()=>{
      if(this.signedCore&&this.serving()&&this.admission().open.includes('chat')&&!this.gate.freezeRequested)return this.observe(this.signedCore.start());
    }).catch(()=>{}));
  }
  private installSigner(secret:string){
    if(!secret)throw Error('effective cluster signing key unavailable');
    if(this.signer&&this.signer!==secret)throw Error('effective cluster signing key changed');
    if(!this.signedCore)this.signedCore=this.createCore(secret);
    this.signer=secret;
  }
  private async replicatedSigner(){
    return this.signerBox?.open(await this.logicalControl.get(clusterSessionSignerRecord))??null;
  }
  private async effectiveSigner(){
    if(!this.signerRequired||this.adoptExisting)return this.signer;
    const replica=await this.replicatedSigner();
    return this.signer&&this.signer!==replica?null:replica;
  }
  private async admitEffectiveSigner(){
    const secret=await this.effectiveSigner();
    if(!secret)return false;
    this.installSigner(secret);
    return true;
  }
  private async hasContinuousSigner(){
    return !this.signerRequired||!!this.signer&&await this.replicatedSigner()===this.signer;
  }
  private observe<T>(work:Promise<T>):Promise<T>{
    this.busy++;
    return work.finally(()=>{this.busy--;});
  }
  private admission(){
    if(this.gate.sync||this.gate.route?.batchId&&(this.gate.phase==='standby'||this.gate.phase==='staging'))return {open:[] as MigrationModule[],progress:null,sync:true};
    if(this.gate.phase==='standby'&&this.gate.route?.migrationId)return stagedStatus(stagedState(this.gate.route.migrationId));
    if(this.gate.phase==='active')return {open:MIGRATION_MODULES,progress:null};
    const staged=this.gate.staged;
    return staged?stagedStatus(staged):{open:[] as MigrationModule[],progress:null};
  }
  private serving(){return !this.paused&&(this.gate.phase==='active'||this.gate.phase==='staging');}
  private waiting(){return json({error:'migration_pending',executed:false,
    message:'服务器切换中；请求未执行',migration:this.admission().progress},503);}
  private writable(keys:readonly [string,unknown][]){
    if(!this.serving()||this.gate.sync?.drained)throw Error('writer is fenced');
    if(this.gate.phase==='staging'){
      const {open}=this.admission();
      for(const [key,value] of keys){
        const owner=isOAuthStorageKey(key)?'accounts':bridgeRecordOwner({kind:'hub',key,value});
        if(owner==='shared-runtime'||key.startsWith('__bridge_replication:'))continue;
        if(!owner||!open.includes(owner as MigrationModule))throw Error('module writer is fenced');
      }
    }
  }
  private kv(stagingOrFrozen=false){
    if(this.env.PILOT_OAUTH_STORE!=='1')return generationKV(this.env.OAUTH_KV,this.gate.epoch);
    return consistentOAuthKV(stagingOrFrozen?this.logicalControl:this.oauthStorage,Date.now,
      stagingOrFrozen?undefined:this.legacyOAuth);
  }
  private notifyWaiting(){
    const view=this.admission();
    for(const socket of this.ctx.getWebSockets('staged-wait')){
      if(socket.readyState!==WebSocket.OPEN)continue;
      const tag=socket.deserializeAttachment() as {module:MigrationModule};
      if(view.open.includes(tag.module))socket.close(1012,'Reconnect to authenticate');
      else socket.send(anonymousNotice(view));
    }
  }
  private async save(gate:Gate){await this.ctx.storage.put(gateKey,gate);this.gate=gate;this.notifyWaiting();}
  private serialized<T>(work:()=>Promise<T>):Promise<T>{
    const result=this.serial.then(work);
    this.serial=result.then(()=>{},()=>{});
    return result;
  }
  /** Private Durable Object RPC for the named maintenance service binding. */
  maintenance(action:'status'|'drain'|'resume'){
    return this.serialized(async()=>{
      const writable=this.gate.phase==='active'&&!this.paused&&!this.gate.freezeRequested&&!this.gate.sync&&
        !await this.core.migrationSourceUnavailable();
      if(action==='resume'){
        if(writable)this.core.draining=false;
        return;
      }
      return this.core.maintenanceStatus(action==='drain',writable&&this.busy===0,this.busy);
    });
  }
  private async wake(gate:Gate){
    if(!await this.admitEffectiveSigner())throw Error('effective cluster signing key unavailable');
    // Store the active bit and the preserved native alarm in one transaction.
    const deadlines=await this.logicalControl.get<Record<string,number>>('runtime:deadlines');
    await this.ctx.storage.transaction(async tx=>{
      await tx.put(gateKey,gate);
      const times=[gate.alarm,await tx.getAlarm(),...Object.values(deadlines??{})].filter(
        (time):time is number=>typeof time==='number'&&Number.isFinite(time)&&time>=0);
      if(times.length)await tx.setAlarm(Math.max(Math.min(...times),Date.now()));
    });
    this.gate=gate;this.notifyWaiting();
    this.paused=false;
    this.core.draining=false;
    this.ctx.waitUntil(this.observe(this.core.start()).catch(()=>{}));
  }
  async fetch(request:Request):Promise<Response>{
    const u=new URL(request.url);
    if(u.pathname.startsWith(controlPath)&&request.headers.get(INTERNAL)==='1'){
      const epoch=epochOf(u.searchParams.get('epoch'));
      if(epoch===null)return json({error:'invalid_epoch'},400);
      return this.serialized(()=>this.control(request,u,epoch)).catch(()=>json({error:'migration_operation_failed'},500));
    }
    const g=this.gate,view=this.admission();
    if(u.pathname===routePath&&request.method==='GET'){
      const route=g.route??(g.phase==='active'&&this.env.BRIDGE_NODE_ID?{targetId:this.env.BRIDGE_NODE_ID,generation:g.epoch,migrationId:g.staged?.migrationId??null}:null);
      return route?json(publicRouteIdentity(route,g)):blocked();
    }
    if(u.pathname===progressPath&&request.method==='GET')return publicProgress(view);
    const module=socketModule(u.pathname);
    if(module&&request.headers.get('Upgrade')?.toLowerCase()==='websocket'&&(g.sync||g.route||g.phase==='staging')&&
      !g.freezeRequested&&!view.open.includes(module)){
      const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1],['staged-wait']);
      pair[1].serializeAttachment({kind:'staged-wait',module});
      pair[1].send(anonymousNotice(view));
      return new Response(null,{status:101,headers:{'X-Bridge-Anonymous-Wait':'1'},webSocket:pair[0]});
    }
    const page=pageModule(u.pathname);
    if(page&&!view.open.includes(page)||g.sync||g.phase==='standby'&&g.route||g.phase==='staging'&&!view.open.includes('accounts'))return waitingResponse(request,view);
    if(!this.serving())return blocked();
    if(!this.signer)return this.waiting();
    if(this.gate.freezeRequested||await this.core.migrationSourceUnavailable()||this.gate.freezeRequested||!this.serving())return this.waiting();
    if(this.core.draining&&u.pathname!=='/health')return this.waiting();
    if(this.gate.phase==='staging'){
      if(u.pathname==='/health')return json({status:'switching',migration:this.admission().progress});
      if(!this.admission().open.includes('accounts'))return this.waiting();
    }
    const appContext={waitUntil:(work:Promise<unknown>)=>this.ctx.waitUntil(this.observe(work)),passThroughOnException:()=>{}};
    const revision=this.streams.revision;
    const response=await this.observe(serveApplication(request,{migrationOpen:view.open,PUBLIC_URL:this.env.PUBLIC_URL,BRIDGE_SECRET:this.signer,
      RUNTIME:'cloudflare',OAUTH_KV:this.kv() as unknown as KVNamespace,service:req=>this.service(req)},appContext as ExecutionContext));
    if(response.status===503&&isWorkbenchNavigation(request))return waitingResponse(request,this.admission());
    return this.streams.response(revision,response,'服务器状态已改变');
  }
  private async service(request:Request){
    if(!this.serving())return blocked();
    const u=new URL(request.url);
    if(u.pathname==='/manage/terminal/live'||u.pathname==='/chat/live'||u.pathname==='/device/connect'){
      const needed=u.pathname==='/chat/live'?'chat':u.pathname==='/device/connect'?'devices':'remote';
      if(!await this.core.migrationAllowed(needed))return this.waiting();
      const pair=new WebSocketPair();
      if(u.pathname==='/manage/terminal/live'){
        const identity=JSON.parse(decodeURIComponent(request.headers.get('x-computer-bridge-terminal')!));
        try{await this.core.terminals.accept(pair[1],identity);}catch{return json({error:'terminal_denied'},403);}
      }else if(u.pathname==='/chat/live'){
        await this.core.acceptChat(pair[1],JSON.parse(request.headers.get('x-computer-bridge-chat')!));
      }else{
        const id=u.searchParams.get('id')??'',key=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
        if(!await this.core.authorizeDevice(id,key))return json({error:'device_unauthorized'},401);
        await this.core.acceptDevice(pair[1],id);
      }
      return new Response(null,{status:101,webSocket:pair[0]});
    }
    return this.core.fetch(request);
  }
  webSocketMessage(socket:DeviceSocket,message:string|ArrayBuffer){
    if((socket.deserializeAttachment() as {kind?:string})?.kind==='staged-wait'||!this.signedCore)return;
    if(this.gate.phase==='active'&&(this.gate.freezeRequested||this.gate.sync))
      return this.observe(this.core.drainMigrationSocket(socket,message));
    if(this.serving())return this.observe(this.core.webSocketMessage(socket,message));
  }
  webSocketClose(socket:DeviceSocket,code:number,reason:string){
    if((socket.deserializeAttachment() as {kind?:string})?.kind==='staged-wait')return;
    if(this.signedCore&&this.serving())return this.observe(this.signedCore.webSocketClose(socket,code,reason,!this.gate.freezeRequested));
  }
  webSocketError(socket:DeviceSocket){
    if((socket.deserializeAttachment() as {kind?:string})?.kind==='staged-wait')return;
    if(this.signedCore&&this.serving())return this.observe(this.signedCore.webSocketError(socket,!this.gate.freezeRequested));
  }
  alarm(){
    if(this.signedCore&&this.serving()&&this.admission().open.includes('chat')&&!this.gate.freezeRequested)return this.observe(this.signedCore.alarm());
  }
  private async control(request:Request,u:URL,epoch:number):Promise<Response>{
    const action=u.pathname.slice(controlPath.length);
    const s=this.ctx.storage,g=this.gate;
    if(action==='signing-proof'&&request.method==='POST'){
      const input=await request.json<{nonce?:unknown}>().catch(()=>null);
      const nonce=input?.nonce;
      // Canonical unpadded base64url of exactly 32 bytes. The binary domain
      // separator makes this proof unusable as a browser or tool signature.
      if(typeof nonce!=='string'||!/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(nonce))
        return json({error:'invalid_signing_nonce'},400);
      const secret=await this.effectiveSigner();
      if(!secret)return json({error:'signing_key_unavailable'},503);
      const challenge=new Uint8Array(signingProofDomain.length+32);
      challenge.set(signingProofDomain);
      challenge.set(Uint8Array.from(atob(nonce.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0)),signingProofDomain.length);
      const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
      const proof=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,challenge)),b=>b.toString(16).padStart(2,'0')).join('');
      return json({proof});
    }
    if(action==='legacy-registrations'&&request.method==='POST'){
      if(!this.adoptExisting||!this.legacyOAuth||!this.journal||this.env.PILOT_OAUTH_STORE!=='1'||
        epoch!==g.epoch||g.phase!=='active'||this.paused||g.sync||g.freezeRequested||await this.core.migrationSourceUnavailable())
        return json({error:'original_writer_required'},409);
      try{return json(await reconcileRegistrations(this.oauthStorage,this.legacyOAuth,await request.json()));}
      catch{return json({error:'registrations_not_reconciled'},409);}
    }
    if(action==='business-storage-release'){
      const body=await request.clone().json<{expected?:{epoch:number}}>().catch(()=>null);
      if(body?.expected?.epoch!==epoch)return json({error:'wrong_epoch'},409);
    }
    if(action.startsWith('business-')){
      if(!this.business)return json({error:'business_replication_disabled'},404);
      return this.business.control(request,action.slice('business-'.length));
    }
    if(action==='status'&&request.method==='GET'){
      return json({phase:g.phase,epoch:g.epoch,next:g.next,syncPaused:!!g.sync,freezeRequested:!!g.freezeRequested,...(g.staged?{attachment:{migrationId:g.staged.migrationId,baseline:g.baseline??null,alarm:g.alarm}}:{}),...(this.env.PILOT_PAGED_SNAPSHOTS==='1'?{pinnedPageReadLimit:68,packedSnapshotVersion:1,packedAppendRows:128}:{}),...g.route,...(g.sync?{batchId:g.sync.batchId}:{}),migration:this.admission().progress});
    }
    if(action==='stage-standby'&&request.method==='POST'){
      const {migrationId,targetId,generation,batchId}=await request.json<RouteIdentity>();
      if(batchId!==undefined&&(typeof batchId!=='string'||!batchId)||typeof migrationId!=='string'||!migrationId||typeof targetId!=='string'||!targetId||generation!==epoch||
        this.env.BRIDGE_NODE_ID&&targetId!==this.env.BRIDGE_NODE_ID)return json({error:'invalid_standby_identity'},400);
      if(g.route&&(g.route.batchId!==batchId||g.route.migrationId!==migrationId||g.route.generation!==epoch||g.route.targetId!==targetId)||
        !g.route&&g.phase!=='standby')return json({error:'staged_migration_conflict'},409);
      if(!g.route)await this.save({...g,epoch,route:{targetId,generation,migrationId,...(batchId?{batchId}:{})}});
      return json({waiting:true,...this.gate.route,epoch,phase:this.gate.phase==='standby'?'waiting':this.gate.phase});
    }
    if((action==='sync-pause'||action==='sync-resume')&&g.epoch===epoch&&request.method==='POST'){
      const {batchId}=await request.json<{batchId:string}>();
      if(typeof batchId!=='string'||!batchId||g.phase!=='active'||g.freezeRequested||g.sync&&g.sync.batchId!==batchId)return json({error:'sync_conflict'},409);
      if(action==='sync-resume'){
        if(!g.sync)return g.lastSync===batchId?json({batchId,paused:false,drained:true}):json({error:'sync_conflict'},409);
        const next={...g,lastSync:batchId,sync:undefined};
        await s.put('__bridge_stage:sync-ended:'+batchId,true);
        await this.wake({...next,alarm:g.sync.alarm});
        return json({batchId,paused:false,drained:true});
      }
      if(!g.sync){
        if(g.lastSync===batchId||await s.get('__bridge_stage:sync-ended:'+batchId))return json({error:'sync_already_resumed'},409);
        const next=await s.transaction(async tx=>{const next={...g,sync:{batchId,alarm:await tx.getAlarm(),drained:false}};
          await tx.put(gateKey,next);await tx.deleteAlarm();return next;});
        this.gate=next;this.streams.changed(syncNotice);this.signedCore?.broadcastAvailability(syncNotice);
      }
      if(!this.gate.sync!.drained){
        if(this.busy||!this.core.quiescent())return json({error:'draining_busy'},409);
        this.gate=await s.transaction(async tx=>{
          const alarm=Math.min(this.gate.sync!.alarm??Infinity,(await tx.getAlarm())??Infinity);
          const next={...this.gate,sync:{batchId,alarm:Number.isFinite(alarm)?alarm:null,drained:true}};
          await tx.put(gateKey,next);await tx.deleteAlarm();return next;});

      }
      return json({batchId,paused:true,drained:true});
    }
    if(action==='stage-freeze'&&g.epoch===epoch&&request.method==='POST'){
      const {migrationId,batchId}=await request.json<{migrationId:string;batchId?:string}>();
      if(g.phase==='frozen'&&g.permanent){
        const saved=await s.get<{migrationId:string}>(SOURCE_WRITER_FENCE_KEY);
        return saved?.migrationId===migrationId?json({fenced:true,epoch,versionedIdentity:this.env.PILOT_OAUTH_STORE==='1'&&!this.legacyOAuth,alarm:g.alarm}):
          json({error:'different_source_migration'},409);
      }
      if(g.sync?.batchId!==batchId)return json({error:'sync_conflict'},409);
      if(g.phase!=='active')return json({error:'invalid_migration_phase'},409);
      if(!await this.hasContinuousSigner())return json({error:'signing_key_unavailable'},409);
      if(g.freezeRequested!==undefined&&g.freezeRequested!==migrationId)
        return json({error:'different_source_migration'},409);
      if(!g.freezeRequested){
        stagedState(migrationId);
        await this.save({...g,freezeRequested:migrationId});this.streams.changed('正在切换服务器');
      }
      if(this.busy)return json({error:'draining_busy'},409);
      const fence=await this.core.fenceMigrationSource(migrationId);
      if(!fence||this.busy)return json({error:'draining_busy'},409);
      this.paused=true;
      const state=await s.transaction(async tx=>{
        const frozen:Gate={...this.gate,phase:'frozen',permanent:true,alarm:this.gate.sync?this.gate.sync.alarm:await tx.getAlarm(),sync:undefined};
        await tx.put(gateKey,frozen);await tx.deleteAlarm();return frozen;
      });
      this.gate=state;
      return json({fenced:true,epoch,versionedIdentity:this.env.PILOT_OAUTH_STORE==='1'&&!this.legacyOAuth,alarm:state.alarm});
    }
    if(action==='stage-start'&&request.method==='POST'&&(g.phase==='standby'||g.phase==='staging'||g.phase==='active'&&g.staged)){
      const body=await request.json<{migrationId:string;alarm:number|null;baseline?:number;batchId?:string}>();
      if(g.route?.batchId!==body.batchId||g.route&&(g.route.migrationId!==body.migrationId||g.route.generation!==epoch))return json({error:'staged_migration_conflict'},409);
      if(!(body.alarm===null||Number.isSafeInteger(body.alarm)&&body.alarm!>0))
        return json({error:'invalid_alarm'},400);
      if(g.phase!=='standby')return g.epoch===epoch&&g.staged?.migrationId===body.migrationId&&g.alarm===body.alarm&&g.baseline===body.baseline?
        json({attached:true,epoch}):json({error:'staged_migration_conflict'},409);
      const next:Gate={...g,epoch,phase:'staging',staged:stagedState(body.migrationId),alarm:body.alarm,baseline:body.baseline};
      if(body.baseline!==undefined){
        if(!this.business||!Number.isSafeInteger(body.baseline)||body.baseline<0)return json({error:'invalid_baseline'},400);
        const sealed=await this.logicalControl.transaction(async tx=>{
          if(await tx.get(JOURNAL_HEAD)!==body.baseline)return false;
          await tx.put(gateKey,next);return true;
        });
        if(!sealed)return json({error:'replica_cursor_not_sealed'},409);
        this.gate=next;
      }else{
        if(await hasPagedReplica(this.controlKeys(s)))return json({error:'staged_cutover_requires_new_epoch'},409);
        await this.save(next);
      }
      return json({attached:true,epoch});
    }
    if(action.startsWith('stage-')&&g.epoch===epoch&&g.staged&&
       (g.phase==='staging'||g.phase==='active')&&request.method==='POST'){
      const name=stagedModule(u.searchParams.get('module'));
      if(!name)return json({error:'invalid_staged_module'},400);
      if(action==='stage-begin'){
        const manifest=await request.json<StagedManifest>(),resident=manifest.stream?.resident;
        if(manifest.version!==undefined&&(!g.route||g.baseline!==manifest.version))return json({error:'version_conflict'},409);
        if(resident&&!residentMatches(resident,g.route,g.baseline))return json({error:'resident_batch_conflict'},409);
        const stage=stagedBegin(g.staged,name,manifest);
        if(stage!==g.staged)await this.save({...g,staged:stage});
        return json({accepted:true});
      }
      if(action==='stage-batch'){
        const index=epochOf(u.searchParams.get('index'));
        if(index===null)return json({error:'invalid_batch_index'},400);
        const data=new Uint8Array(await request.arrayBuffer());
        if(data.byteLength>8*1024*1024)return json({error:'invalid_batch_size'},400);
        const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(data)) as Row[];
        if(!Array.isArray(rows)||rows.some(row=>!row||typeof row.key!=='string'||!row.key||
          (row.type==='hub'?(row.value===undefined||!([name,...(name==='remote'?['shared-runtime']:[])].includes(bridgeRecordOwner({kind:'hub',key:row.key,value:row.value})??''))):
            row.type!=='oauth'||name!=='accounts'||!validOAuthRow(row,this.env.PILOT_OAUTH_STORE==='1'))))
          return json({error:'invalid_staged_rows'},400);
        const ids=new Set(rows.map(row=>row.type+':'+row.key));
        if(ids.size!==rows.length)return json({error:'duplicate_staged_rows'},400);
        const stage=stagedPage(g.staged,name,index,await checksum(data),rows.length);
        if(stage!==g.staged){
          // External KV writes complete first. A lost acknowledgement leaves
          // the same exact page retryable while Accounts is still closed.
          const strong=this.env.PILOT_OAUTH_STORE==='1';
          const options=(row:Extract<Row,{type:'oauth'}>)=>({expiration:row.expires??undefined,metadata:row.metadata});
          if(!strong)for(const row of rows)if(row.type==='oauth')
            await writeMigrationKV(()=>this.kv(true).put(row.key,row.value,options(row)));
          const next:Gate={...g,staged:stage};
          if(g.baseline!==undefined)await this.logicalControl.transaction(async tx=>{
            for(const row of rows){
              const key=row.type==='oauth'?oauthStorageKey(row.key):row.key;
              const value=row.type==='oauth'?{value:row.value,expires:row.expires,metadata:row.metadata??null}:row.value;
              if(JSON.stringify(await tx.get(key))!==JSON.stringify(value))throw Error('sealed replica differs from source');
            }
            await tx.put(gateKey,next);
          });
          else await s.transaction(async tx=>{
            for(const row of rows){
              if(row.type==='hub'){
                if(row.key==='runtime:deadlines'){
                  const incoming=row.value as Record<string,number>;
                  if(!incoming||typeof incoming!=='object'||Array.isArray(incoming)||
                    Object.values(incoming).some(v=>!Number.isFinite(v)||v<0))throw Error('invalid runtime deadlines');
                  const deadlines=await tx.get<Record<string,number>>(row.key)??{};
                  for(const [key,time] of Object.entries(incoming))
                    deadlines[key]=Math.min(deadlines[key]??Infinity,time);
                  await tx.put(row.key,deadlines);
                }else{
                  await tx.put(row.key,row.value);
                  if(JSON.stringify(await tx.get(row.key))!==JSON.stringify(row.value))throw Error('target readback differs');
                }
              }else if(strong)await stageOAuthRecord(this.controlKeys(tx),row.key,{value:row.value,expires:row.expires,metadata:row.metadata??null});
            }
            await tx.put(gateKey,next);
          });
          this.gate=next;
        }
        return json({durable:true,verified:stage.modules[name]!.verified});
      }
      if(action==='stage-prove-resident'){
        const m=await request.json<StagedManifest>(),stage=stagedResident(g.staged,name,m,g.route,g.baseline);
        const proof=await checkModuleSlice({inventoryOnly:true},this.logicalControl,name,m,g.proofs?.[name]);
        if(!proof.done){await this.save({...g,proofs:{...g.proofs,[name]:proof.next}});return json({pending:true});}
        if(stage!==g.staged)await this.save({...g,staged:stage});
        return json({durable:true,verified:proof.checked});
      }
      if(action==='stage-verify'){
        const proof=await request.json<StagedManifest & {keysetDigest?:string}>();
        const stage=stagedVerify(g.staged,name,proof);
        if(name==='accounts'&&!await this.admitEffectiveSigner())return json({error:'signing_key_unavailable'},409);
        if(stage!==g.staged){
          if(proof.version!==undefined){await this.save({...g,staged:stage});return json({ready:true});}
          if(proof.stream){
            const evidence=await checkModuleSlice({core:this.core},this.logicalControl,name,proof,g.proofs?.[name]);
            if(!evidence.done){await this.save({...g,proofs:{...g.proofs,[name]:evidence.next}});return json({ready:false,pending:true});}
            const proofs={...g.proofs};delete proofs[name];
            await this.save({...g,proofs,staged:stage});return json({ready:true,checked:evidence.checked});
          }
          if(g.route||proof.keysetDigest)await assertStagedKeyset(this.logicalControl,name,proof.keysetDigest!);
          const evidence=await verifyStagedModule(this.core,this.logicalControl,name);
          await this.save({...g,staged:stage});
          return json({ready:true,checked:evidence.checked});
        }
        return json({ready:true});
      }
      if(action==='stage-open'){
        const proof=await request.json<StagedManifest & Partial<RouteIdentity>>();
        if(g.route&&(g.route.migrationId!==proof.migrationId||g.route.generation!==proof.generation))return json({error:'staged_migration_conflict'},409);
        const stage=stagedOpen(g.staged,name,proof);
        if(name==='accounts'&&!await this.admitEffectiveSigner())return json({error:'signing_key_unavailable'},409);
        if(g.phase!=='active'){
          if(name==='remote')await this.wake({...g,phase:'active',staged:stage});
          else if(stage!==g.staged){
            await this.save({...g,staged:stage});
            if(name==='chat'&&this.admission().open.includes('chat'))this.ctx.waitUntil(this.observe(this.core.start()));
          }
        }
        return json({opened:true,epoch,migration:stagedStatus(stage).progress});
      }
    }
    if(action==='bootstrap'&&epoch===0&&g.phase==='standby'&&request.method==='POST'){
      if(this.signerRequired)return json({error:'staged_accounts_required'},409);
      await this.wake({...g,phase:'active',epoch});
      return json({active:true,epoch});
    }
    if(action==='freeze'&&g.epoch===epoch&&request.method==='POST'){
      if(g.phase==='frozen')return json({frozen:true,epoch,alarm:g.alarm});
      if(!await this.hasContinuousSigner())return json({error:'signing_key_unavailable'},409);
      if(g.phase!=='active'||this.busy||!this.core.drain())return json({error:'draining_busy'},409);
      this.paused=true;
      try{
        const updated=await s.transaction(async tx=>{
          const persisted=await tx.get<Gate>(gateKey);
          if(persisted?.phase==='frozen'&&persisted.epoch===epoch)return persisted;
          const state:Gate={...g,phase:'frozen',alarm:await tx.getAlarm()};
          await tx.put(gateKey,state);await tx.deleteAlarm();return state;
        });
        this.gate=updated;
        for(const ws of this.ctx.getWebSockets())try{ws.close(1012,'Gateway switching');}catch{}
        return json({frozen:true,epoch,alarm:updated.alarm});
      }catch{
        // The persistence outcome may be uncertain: do not reopen traffic.
        return json({error:'freeze_unconfirmed'},503);
      }
    }
    if(action==='resume'&&g.epoch===epoch&&g.phase==='frozen'&&!g.permanent&&request.method==='POST'){
      await this.wake({...g,phase:'active'});
      return json({active:true,epoch});
    }
    if(g.phase==='frozen'&&g.epoch===epoch&&request.method==='GET'){
      if(action==='hub'){
        const cursor=u.searchParams.get('cursor')??'';
        const page=await this.logicalControl.list({prefix:'',...(cursor?{startAfter:cursor}:{}),limit:20});
        const items=[...page].filter(([key])=>key!==gateKey&&key!==SOURCE_WRITER_FENCE_KEY&&!key.startsWith('__bridge_stage:')&&!isPagedReplicaControlKey(key)&&!key.startsWith('__bridge_replication:')&&!isOAuthStorageKey(key)).map(([key,value])=>({type:'hub',key,value}));
        return json({items,cursor:page.size===20?[...page.keys()].at(-1):null});
      }
      if(action==='oauth'){
        if(this.env.PILOT_OAUTH_STORE==='1'){
          const cursor=u.searchParams.get('cursor');
          const rows=await this.logicalControl.list<OAuthRecord>({prefix:oauthStoragePrefix,limit:20,
            ...(cursor?{startAfter:oauthStorageKey(cursor)}:{})});
          const keys=[...rows.keys()];
          return json({items:[...rows].map(([key,record])=>({type:'oauth',key:key.slice(oauthStoragePrefix.length),...record})),
            cursor:keys.length===20?keys.at(-1)!.slice(oauthStoragePrefix.length):null});
        }
        const kv=this.kv(true),page=await kv.list({cursor:u.searchParams.get('cursor')??undefined,limit:20});
        const items=await Promise.all(page.keys.map(async key=>{
          const value=await kv.get(key.name);
          if(value===null){
            if(key.expiration&&key.expiration<=Date.now()/1000)return null;
            throw Error('inconsistent source KV listing');
          }
          return {type:'oauth',key:key.name,value,expires:key.expiration??null,metadata:key.metadata??null};
        }));
        return json({items:items.filter(Boolean),cursor:page.list_complete?null:page.cursor});
      }
    }
    if(action==='begin'&&['standby','loading','sealed'].includes(g.phase)&&request.method==='POST'){
      if(this.signerRequired)return json({error:'staged_accounts_required'},409);
      if(g.phase==='standby'&&this.business&&await this.business.getCursor()!==null)
        return json({error:'legacy_import_requires_empty_epoch'},409);
      const p=await request.json<{plan:string[];alarm:number|null}>();
      if(!Array.isArray(p.plan)||p.plan.length>1000||!p.plan.every(x=>/^[0-9a-f]{64}$/.test(x))||
         !(p.alarm===null||Number.isSafeInteger(p.alarm)&&p.alarm!>0))return json({error:'invalid_manifest'},400);
      if(g.phase!=='standby'){
        // A lost begin or batch acknowledgement is retried against the
        // exact manifest. A changed source snapshot needs a fresh epoch.
        if(g.epoch!==epoch||g.alarm!==p.alarm||JSON.stringify(g.plan)!==JSON.stringify(p.plan))
          return json({error:'manifest_conflict'},409);
        return json({next:g.next});
      }
      await this.save({phase:'loading',epoch,plan:p.plan,next:0,alarm:p.alarm});
      return json({next:0});
    }
    if(action==='batch'&&g.phase==='loading'&&epoch===g.epoch&&request.method==='POST'){
      const index=epochOf(u.searchParams.get('index'));
      if(index===null||index>g.next||index>=g.plan.length)return json({error:'unexpected_page'},409);
      const data=new Uint8Array(await request.arrayBuffer());
      if(data.byteLength>8*1024*1024||await checksum(data)!==g.plan[index])return json({error:'invalid_checksum'},400);
      if(index<g.next)return json({next:g.next});
      const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(data)) as Row[];
      if(!Array.isArray(rows)||rows.length>20||rows.some(row=>!row||typeof row.key!=='string'||!row.key.length||row.key===gateKey||
        row.type==='hub'&&(row.value===undefined||isOAuthStorageKey(row.key)||row.key.startsWith('__bridge_replication:'))||row.type==='oauth'&&!validOAuthRow(row,this.env.PILOT_OAUTH_STORE==='1')||
        row.type!=='hub'&&row.type!=='oauth'))return json({error:'invalid_rows'},400);
      for(const row of rows){
        if(row.type==='hub')await s.put(row.key,row.value);
        else{
          const write=()=>this.kv(true).put(row.key,row.value,{expiration:row.expires??undefined,metadata:row.metadata});
          if(this.env.PILOT_OAUTH_STORE==='1')await write();
          else await writeMigrationKV(write);
        }
      }
      await this.save({...g,next:index+1});
      return json({next:index+1});
    }
    if(action==='seal'&&(g.phase==='loading'||g.phase==='sealed')&&epoch===g.epoch&&request.method==='POST'&&g.next===g.plan.length){
      if(g.phase==='loading')await this.save({...g,phase:'sealed'});
      return json({sealed:true,epoch,plan:g.plan});
    }
    if(action==='activate'&&epoch===g.epoch&&(g.phase==='sealed'||g.phase==='active')&&request.method==='POST'){
      if(this.signerRequired&&g.phase==='sealed')return json({error:'staged_accounts_required'},409);
      if(g.phase==='sealed')await this.wake({...g,phase:'active',next:0,plan:[]});
      return json({active:true,epoch});
    }
    return json({error:'invalid_migration_phase'},409);
  }
}

export function serveFailoverWorker(request:Request,env:PilotEnv,existingShared=false){
    const url=new URL(request.url),hdr=new Headers(request.headers);
    // The two principals are distinct. The public Worker cannot be opened
    // directly, and the data plane cannot issue any migration commands.
    hdr.delete(INTERNAL);
    if(!env.PILOT_CONTROL_TOKEN||!env.PILOT_ORIGIN_TOKEN||env.PILOT_CONTROL_TOKEN===env.PILOT_ORIGIN_TOKEN)return json({error:'pilot_disabled'},503);
    const control=url.pathname.startsWith(controlPath);
    const canonical=new URL(env.PUBLIC_URL);
    if(existingShared&&control&&url.origin===canonical.origin)return json({error:'not_found'},404);
    const publicShared=existingShared&&!control&&url.origin===canonical.origin;
    if(control?!same(hdr.get('authorization')??'','Bearer '+env.PILOT_CONTROL_TOKEN)
      :!publicShared&&!same(hdr.get(WORKER_ORIGIN)??'',env.PILOT_ORIGIN_TOKEN))return json({error:'unauthorized'},401);
    const epoch=publicShared?0:epochOf(control?url.searchParams.get('epoch'):hdr.get(EPOCH));
    if(epoch===null)return json({error:'invalid_epoch'},400);
    for(const name of [WORKER_ORIGIN,EPOCH,'x-computer-bridge-chat','x-computer-bridge-terminal'])hdr.delete(name);
    if(control){hdr.set(INTERNAL,'1');hdr.delete('authorization');}
    const hub=env.HUB.get(env.HUB.idFromName(existingShared&&epoch===0?'shared':'epoch-'+epoch));
    if(control)return hub.fetch(new Request(request,{headers:hdr}));
    // Transport targets the Worker hostname; OAuth and browser routes must
    // see only the configured public origin, never a request-derived host.
    canonical.pathname=url.pathname;canonical.search=url.search;
    return hub.fetch(new Request(canonical,new Request(request,{headers:hdr})));
}

export default {fetch:(request:Request,env:PilotEnv)=>serveFailoverWorker(request,env)};
