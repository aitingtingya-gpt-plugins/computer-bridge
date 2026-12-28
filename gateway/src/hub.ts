import {controlMigrationModule,migrationRequirements,type MigrationModule} from './migration-admission';
import {createSourceWriterFence} from './source-writer-fence';
import {HumanTerminals} from './human_terminals';
import {humanFileAction} from './human_files';
import {humanDesktop} from './human_desktop';
import {desktopAccess,desktopHelp,managementRequest,requireDesktopEnabled} from './cua';
import {CommandApprovals,type ApprovalOrigin} from './approvals';
import {ServerModules} from "./modules";
import {Updates} from "./updates";
import {VERSION} from './releases';
import {handler} from "./mcp";
import {json, opaque, hash, type Data} from "./types";
import {References, relativeFiles} from "./references";
import {Accounts, type Actor} from "./accounts";
import {Guidance} from './guidance';
import {definitionList} from './definitions';
import {DeviceTransport,MAX_DEVICE_WIRE_BYTES} from './transport';
import {ConnectionLatency} from './latency';
import {RequestRecords,canonical} from './requests';
import type {DeviceSocket, HubContext, KeyStore, ServiceEnv} from "./runtime";
import {ChatService} from './chat';
import {authorizeIdentity,principalScope,type ChatIdentity} from './chat_identity';
import {HubScheduler} from './scheduler';
import {hasToolPermission,permissionTools,toolPermission,toolPermissions,toolSummary} from './tool_permissions';
import {FileTransferHttp,type FileTransferGrant} from './file_transfer_http';
import {transferModeKey,type AutoToolGrant} from './chat_module/interaction/state';
import type {ObservedToolTicket} from './chat_module/tool_observation';

export class ComputerHubCore {
  draining=false;
  private sourceFence?:ReturnType<typeof createSourceWriterFence>;
  private migrationClosing=false;
  private activeBusiness=0;
  private activeFileOutputs=0;

  /** Called only by the trusted migration adapter, never by a public request. */
  async fenceMigrationSource(migrationId:string) {
    if(!this.sourceFence)throw Error('migration source fence is not configured');
    const previous=await this.sourceFence.state();
    if(previous)return this.sourceFence.seal(migrationId);
    if(!this.migrationClosing){
      this.migrationClosing=true;
      const notice=JSON.stringify({type:'bridge.failover.progress',progress:{stage:'fencing'}});
      for(const socket of this.ctx.getWebSockets('chat-list-live')){
        const state=socket.deserializeAttachment() as {workbench?:boolean}|null;
        if(state?.workbench)try{socket.send(notice);}catch{}
      }
    }
    // Leave admission closed while previously admitted work finishes. The
    // migration adapter retries this same operation; it cannot infer readiness.
    if(this.activeBusiness || this.activeFileOutputs || this.transport.active || this.fileTransfers.activeCount)return null;
    const sealed=await this.sourceFence.seal(migrationId);
    if(sealed){
      for(const tag of ['chat-live','bridge-device-live','human-terminals'])
        for(const socket of this.ctx.getWebSockets(tag))try{socket.close(1012,'Bridge switching');}catch{}
    }
    return sealed;
  }

  async migrationSourceUnavailable(){
    return this.migrationClosing || !!await this.sourceFence?.state();
  }

  private migrationBackgroundStarted=false;
  quiescent(){return !this.activeBusiness&&!this.activeFileOutputs&&!this.transport.active&&!this.fileTransfers.activeCount;}
  broadcastAvailability(message:string){
    const notice=JSON.stringify({type:'bridge.failover.progress',progress:{stage:'sync',message}});
    for(const tag of ['chat-live','bridge-device-live','human-terminals'])
      for(const socket of this.ctx.getWebSockets(tag))socket.send(notice);
  }
  async start(){
    if(await this.migrationSourceUnavailable()||!await this.migrationAllowed('chat'))return;
    if(!await this.migrationAllowed('remote'))return this.trackMigrationBusiness(this.chats.stagedAlarm());
    if(this.migrationBackgroundStarted)return;
    this.migrationBackgroundStarted=true;
    try{
      for(const socket of this.ctx.getWebSockets('bridge-device-live')){
        const state=socket.deserializeAttachment() as Data;
        if(!state.deferredHello||!state.ready)continue;
        const device=await this.ctx.storage.get<Data>('device:'+state.device_id);
        if(device)await this.finishDeviceHello(socket,device,device.lock_mode_status,device);
      }
      await this.trackMigrationBusiness(this.chats.start());
    }
    catch(error){this.migrationBackgroundStarted=false;throw error;}
  }
  private trackMigrationBusiness<T>(work:Promise<T>):Promise<T>{
    if(!this.sourceFence)return work;
    this.activeBusiness++;
    return work.finally(()=>{this.activeBusiness--;});
  }
  async migrationAllowed(module:MigrationModule){
    if(!this.ctx.migrationAdmission)return true;
    const status=await this.ctx.migrationAdmission.read();
    return migrationRequirements(module).every(name=>status.open.includes(name));
  }
  async requireMigrationModule(module:MigrationModule){
    if(!this.ctx.migrationAdmission)return;
    const status=await this.ctx.migrationAdmission.read();
    if(!migrationRequirements(module).every(name=>status.open.includes(name))){
      throw Object.assign(new Error('服务器切换中；请求未执行'),
        {code:'migration_pending',data:{executed:false,migration:status.progress}});
    }
  }
  readonly approvals:CommandApprovals;
  readonly modules:ServerModules;
  readonly updates:Updates;
  private requests:RequestRecords;
  private transport:DeviceTransport;
  private refs: References;
  readonly accounts: Accounts;
  private mcp: ReturnType<typeof handler>;
  private guidance:Guidance;
  private accessUpdates=new Map<string,Promise<void>>();
  private latency:ConnectionLatency;
  readonly chats:ChatService;
  private scheduler:HubScheduler;
  readonly fileTransfers:FileTransferHttp;
  readonly terminals:HumanTerminals;
  recheckTerminals(account?:string,device?:string){return this.terminals.recheck(account,device);}


  constructor(private ctx: HubContext, private env: ServiceEnv) {
    if(ctx.migrationSourceStore){
      this.sourceFence=createSourceWriterFence(ctx.migrationSourceStore,ctx.storage);
      ctx={...ctx,storage:this.sourceFence.store};
    }
    this.scheduler=new HubScheduler(ctx.storage);
    this.ctx=ctx={...ctx,storage:this.scheduler.store()};
    this.approvals=new CommandApprovals(ctx.storage,(device,method,args,beforeSend)=>
      this.rpc(device,method,args,false,AbortSignal.timeout(30_000),undefined,undefined,beforeSend),work=>{const tracked=this.trackMigrationBusiness(work);if(ctx.waitUntil)ctx.waitUntil(tracked);else void tracked;},
      (device,records,availabilityChanged)=>this.notifyApprovals(device,records,availabilityChanged),(tx,record,details)=>this.chats.approvalCard(tx,record,details),
      record=>this.finishToolApproval(record),
      (tx,record)=>this.chats.assertAutoToolGrant(record.projection.auto_tool_grant,record.device,tx));
    this.transport=new DeviceTransport(ctx,id=>this.requests.received(id));
    this.modules = new ServerModules(ctx.storage);
    this.updates = new Updates(ctx.storage,env,
      (device,method,args)=>this.rpc(device,method,args,false,AbortSignal.timeout(30_000)),
      device=>!!this.transport.socket(device));
    this.refs = new References(ctx.storage);
    this.requests=new RequestRecords(ctx.storage,this.refs);
    this.guidance = new Guidance(ctx.storage);
    this.accounts = new Accounts(ctx.storage, env.BRIDGE_SECRET, ctx.equal);
    this.terminals=new HumanTerminals(ctx,async(account,epoch,device,file)=>{
      const actor=await this.identity(account,epoch);
      await this.accounts.assertTerminalAccess(actor,device);
      if(file)await this.accounts.assertAccess(actor,device,'filesystem');
      if(!await ctx.storage.get('device:'+device))throw Error('设备不存在');
    },id=>this.refs.raw(id),id=>this.transport.socket(id),t=>this.scheduler.schedule('human-terminal',t),()=>this.draining);
    this.fileTransfers=new FileTransferHttp(ctx.storage,env.BRIDGE_SECRET,env.PUBLIC_URL,
      grant=>this.authorizeFileTransfer(grant),
      (grant,action,args,signal)=>this.rpc(grant.device,grant.human?'bridge.human_files':'computer.transfer',{
        ...args,session:grant.session,transfer_id:grant.transfer_id,action,_tool_revision:grant.revision,
        ...(grant.auto_tool_grant?{_auto_tool_grant:transferModeKey(grant.auto_tool_grant)}:{}),
      },false,signal,undefined,undefined,grant.auto_tool_grant?()=>this.authorizeFileTransfer(grant):undefined));
    this.chats=new ChatService(ctx.storage,this.accounts,{publicUrl:env.PUBLIC_URL,
      deliveryScope:async()=>this.migrationClosing||!await this.migrationAllowed('chat')?'paused':
        await this.migrationAllowed('remote')?'all':'chat',
      device:(id,identity)=>this.chatDevice(identity,id),webhookFetch:env.webhookFetch!,blobs:env.chatBlobs,transactionalBlobWrites:env.transactionalChatBlobWrites,
      equal:ctx.equal,schedule:time=>this.scheduler.schedule('chat',time),
      changed:id=>this.notifyChat(id),
      desktopEnded:(device,chat,writer)=>this.closeDesktop({chat,...(writer?{writer}:{})},device),
      unreadChanged:(id,device,reader)=>this.notifyUnread(id,device,reader),
      claimAvailability:(tx,device,id,actor)=>this.approvals.availability(tx,device,id,actor.kind==='account'?actor.actor.id:undefined),
      background:work=>{
        const observed=this.trackMigrationBusiness(work).catch(error=>console.error('chat delivery',(error as Error).name));
        if(ctx.waitUntil)ctx.waitUntil(observed);else void observed;
      }});
    this.mcp = handler(this);
    this.latency=new ConnectionLatency(device=>this.transport.socket(device),
      (device,signal)=>this.rpc(device,'bridge.ping',{},false,signal));
  }

  async authorizeDevice(id: string, key: string): Promise<boolean> {
    const device = await this.ctx.storage.get<Data>("device:" + id);
    return !!device && device.key_hash === await hash(key);
  }

  private async nativeChatIdentity(id:string,key:string):Promise<ChatIdentity> {
    if(!await this.authorizeDevice(id,key))throw Object.assign(new Error('本机注册凭据已失效，请重新注册电脑'),{code:'device_unauthorized'});
    return {kind:'device',device:id,key_hash:await hash(key)};
  }

  private async currentChatIdentity(identity:ChatIdentity|Actor):Promise<ChatIdentity> {
    if(!('kind' in identity))return {kind:'account',actor:await this.identity(identity.id,identity.epoch)};
    if(identity.kind==='account')return {kind:'account',actor:await this.identity(identity.actor.id,identity.actor.epoch)};
    const device=await this.ctx.storage.get<Data>('device:'+identity.device);
    if(!device || device.key_hash!==identity.key_hash)throw Object.assign(new Error('本机注册凭据已失效，请重新注册电脑'),{code:'device_unauthorized'});
    return identity;
  }

  private async chatDevice(identity:ChatIdentity|Actor,id:string) {
    const principal=await this.currentChatIdentity(identity),raw=await this.refs.raw(id);
    if(principal.kind==='account')await this.accounts.assertAccess(principal.actor,raw);
    else if(principal.device!==raw)throw Object.assign(new Error('本机身份只能访问当前电脑'),{code:'device_forbidden'});
    const device=await this.ctx.storage.get<Data>('device:'+raw);
    if(!device)throw Object.assign(new Error('电脑不存在'),{code:'device_missing'});
    return {id:await this.refs.assign('c',raw),raw,name:device.display_name ?? device.name,system:device.system};
  }

  async acceptDevice(socket: DeviceSocket, id: string): Promise<void> {
    for (const old of this.ctx.getWebSockets(id)) {
      this.latency.clear(old);
      this.transport.close(old,'connection_replaced');
      old.close(1000, "Connection replaced by the same registered device");
    }
    socket.serializeAttachment({device_id: id,connection_id:opaque(),ready:false});
    this.ctx.acceptWebSocket(socket, [id,'bridge-device-live']);
  }

  async acceptChat(socket:DeviceSocket,identity:Data):Promise<void> {
    const principal=await this.currentChatIdentity(identity.principal ?? {kind:'account',actor:{id:identity.account,epoch:identity.epoch}});
    if(identity.expires_at!==null && identity.expires_at<=Date.now())throw new Error('Chat login expired');
    if(identity.scope==='list'){
      const device=principal.kind==='device'?principal.device:identity.device_scope;
      const workbench=identity.workbench===true&&principal.kind==='account'&&!device;
      if(device)await authorizeIdentity(this.accounts,this.ctx.storage,principal,device);
      else if(principal.kind==='account'&&!workbench)await this.accounts.assertChatEntry(principal.actor);
      socket.serializeAttachment({kind:'chat',scope:'list',principal,...(principal.kind==='account'?{account:principal.actor.id}:{}),
        device_id:device,expires_at:identity.expires_at,workbench});
      this.ctx.acceptWebSocket(socket,['chat-live','chat-list-live']);
      if(identity.expires_at!==null)await this.scheduler.schedule('chat-live',identity.expires_at);
      const chats=workbench?await this.chats.workbenchUnread(principal):undefined;
      socket.send(JSON.stringify({type:'chat.list.ready',chats}));return;
    }
    const {chat}=await this.chats.action('get',{chat_id:identity.chat_id},principal);
    socket.serializeAttachment({kind:'chat',principal,...(principal.kind==='account'?{account:principal.actor.id}:{}),chat_id:chat.id,
      device_id:await this.refs.raw(chat.device_id),expires_at:identity.expires_at});
    this.ctx.acceptWebSocket(socket,['chat-live','chat-live:'+chat.id]);
    if(identity.expires_at!==null)await this.scheduler.schedule('chat-live',identity.expires_at);
    socket.send(JSON.stringify({type:'chat.ready',chat_id:chat.id}));
  }

  private async notifyUnread(id:string,device:string,reader?:string):Promise<void>{
    if(!await this.migrationAllowed('chat'))return;
    const workbenchCounts=new Map<string,Promise<Data>>();
    await Promise.all(this.ctx.getWebSockets('chat-list-live').map(async socket=>{
      const state=socket.deserializeAttachment() as Data;
      if((state.device_id&&state.device_id!==device)||(reader&&reader!==principalScope(state.principal)))return;
      try{
        if(state.expires_at!==null&&state.expires_at<=Date.now())throw new Error('Login expired');
        let change:Data={chat_id:id};
        if(state.workbench){
          const key=state.account+':'+state.principal.actor.epoch;
          if(!workbenchCounts.has(key))workbenchCounts.set(key,this.chats.workbenchUnreadChange(id,device,state.principal));
          change=await workbenchCounts.get(key)!;
        }else await authorizeIdentity(this.accounts,this.ctx.storage,state.principal,device);
        socket.send(JSON.stringify({type:'chat.list.changed',...change}));
      }catch(e){if(!['device_forbidden','device_missing'].includes((e as Data).code))socket.close(1008,'Chat access expired');}
    }));
  }

  private async notifyChat(id:string):Promise<void> {
    if(!await this.migrationAllowed('chat'))return;
    await Promise.all(this.ctx.getWebSockets('chat-live:'+id).map(async socket=>{
      const state=socket.deserializeAttachment() as Data;
      try {
        if(state.expires_at!==null && state.expires_at<=Date.now())throw new Error('Chat login expired');
        const principal=await this.currentChatIdentity(state.principal ?? {kind:'account',actor:{id:state.account,epoch:state.epoch}});
        await this.chats.action('get',{chat_id:id},principal);
        socket.send(JSON.stringify({type:'chat.changed',chat_id:id}));
      } catch {socket.close(1008,'Chat access expired');}
    }));
  }

  private async notifyClaimAvailability(device:string):Promise<void> {
    const id=await this.refs.assign('c',device);
    await Promise.all(this.ctx.getWebSockets('chat-live').map(async socket=>{
      const state=socket.deserializeAttachment() as Data;
      if(state.scope==='list'||state.device_id!==device)return;
      try {
        if(state.expires_at!==null && state.expires_at<=Date.now())throw new Error('Chat login expired');
        await this.chatDevice(state.principal ?? {kind:'account',actor:{id:state.account,epoch:state.epoch}},device);
        socket.send(JSON.stringify({type:'approvals.changed',device_id:id}));
      }catch{socket.close(1008,'Chat access expired');}
    }));
  }

  private async notifyApprovals(device:string,records:Data[],availabilityChanged:boolean):Promise<void> {
    const chats=[...new Set(records.map(record=>record.chat_id).filter(Boolean))];
    await Promise.all([...chats.map(id=>this.notifyChat(id)),...(availabilityChanged?[this.notifyClaimAvailability(device)]:[])]);
    for(const record of records)if(record.notification && !record.notification.delivered_at) {
      try {await this.deliverApprovalNotice(record.id);}catch { /* Durable target is retried by the next query or decision. */ }
    }
  }

  private async deliverApprovalNotice(id:string):Promise<void> {
    const notice=await this.approvals.notification(id);
    if(!notice || notice.delivered_at)return;
    const record=await this.approvals.record(id);
    await this.chats.approvalNotice(notice.principal,notice.chat_id,id,notice.decision,record.tool,notice.origin);
    await this.approvals.markNotification(id,notice.chat_id);
  }

  private closeChatSockets(account?:string,device?:string):void {
    for(const socket of this.ctx.getWebSockets('chat-live')) {
      const state=socket.deserializeAttachment() as Data;
      if(device&&state.workbench)continue;
      if((!account||state.account===account)&&(!device||state.device_id===device||(state.scope==='list'&&!state.device_id)))socket.close(1008,'Chat access expired');
    }
  }
  private refreshWorkbenchUnread(account?:string):void {
    for(const socket of this.ctx.getWebSockets('chat-list-live')){
      const state=socket.deserializeAttachment() as Data;
      if(state.workbench&&(!account||state.account===account)){
        // Close handshakes can be delayed. Notify the active view immediately.
        try{socket.send(JSON.stringify({type:'workbench.access.changed'}));}catch{/* already disconnected */}
        socket.close(4001,'Chat device access changed');
      }
    }
  }

  private async expireChatSockets():Promise<void> {
    let next=Infinity;
    for(const socket of this.ctx.getWebSockets('chat-live')) {
      const {expires_at}=socket.deserializeAttachment() as Data;
      if(expires_at===null)continue;
      if(expires_at<=Date.now())socket.close(1008,'Chat login expired');
      else next=Math.min(next,expires_at);
    }
    if(next<Infinity)await this.scheduler.schedule('chat-live',next);
  }

  private async trackFileResponse(work:()=>Promise<Response>):Promise<Response>{
    if(this.draining)return json({error:'服务正在切换，请稍后继续传输'},503);
    this.activeFileOutputs++;
    let active=true;
    const finish=()=>{if(active){active=false;this.activeFileOutputs--;}};
    try{
      const response=await work();
      if(!response.ok||!response.body){finish();return response;}
      const reader=response.body.getReader();
      const body=new ReadableStream<Uint8Array>({
        async pull(controller){
          try{
            const part=await reader.read();
            if(part.done){finish();controller.close();}
            else controller.enqueue(part.value);
          }catch(error){finish();controller.error(error);}
        },
        async cancel(reason){
          try{await reader.cancel(reason);}finally{finish();}
        }
      },{highWaterMark:0});
      return new Response(body,response);
    }catch(error){finish();throw error;}
  }

  async fetch(request: Request): Promise<Response> {
    const url=new URL(request.url);
    // Only finite file responses hold the source; MCP SSE and live sockets reconnect.
    const fileOutput=url.pathname.startsWith('/download/')||url.pathname==='/internal/human-desktop'||
      /^\/internal\/chat-(?:native-|credential-)?download$/.test(url.pathname)||
      /^\/device\/(?:update|bootstrap)-asset\//.test(url.pathname);
    const serve=()=>fileOutput?this.trackFileResponse(()=>this.fetchBusiness(request,url)):this.fetchBusiness(request,url);
    if(!this.sourceFence)return serve();
    if(await this.migrationSourceUnavailable() || this.migrationClosing)
      return json({error:'migration_source_fenced',executed:false,message:'服务器切换中；请求未执行'},503);
    this.activeBusiness++;
    try{return await serve();}
    finally{this.activeBusiness--;}
  }

  private async fetchBusiness(request: Request,url:URL): Promise<Response> {
    if(this.draining && (url.pathname.startsWith('/manage/files/data/')||url.pathname.startsWith('/transfers/')))return json({error:'服务正在切换，请稍后继续传输'},503);
    if(this.ctx.migrationAdmission){
      const module=url.pathname.startsWith('/chat/uploads/')?'chat':
        ['/manage/files/data/','/transfers/','/download/','/device/update-asset/','/device/bootstrap']
          .some(prefix=>url.pathname.startsWith(prefix))?'remote':null;
      if(module)try{await this.requireMigrationModule(module);}
      catch(error){
        const e=error as Data;
        if(e.code!=='migration_pending')throw error;
        return json({error:e.code,message:e.message,...e.data},503);
      }
    }
    if(url.pathname.startsWith('/manage/files/data/')){
      const id=request.headers.get('x-computer-bridge-account'),epoch=request.headers.get('x-computer-bridge-epoch');
      if(!id||!epoch)return json({error:'login_required'},401);
      return this.fileTransfers.fetch(request,{id,epoch:Number(epoch)});
    }
    if(url.pathname.startsWith('/transfers/'))return this.fileTransfers.fetch(request);
    if(url.pathname.startsWith('/chat/uploads/'))return this.chatUpload(request);
    if (url.pathname.startsWith("/internal/")) {
      try {return await this.control(url.pathname.slice(10), request.method === "POST" ? await request.json<Data>() : {});}
      catch(error) {
        const e=error as Data;
        if(e.code==='migration_pending')return json({error:e.code,message:e.message,...e.data},503);
        return json({error:(error as Error).message,code:e.code || 'computer_error'},
        url.pathname.startsWith('/internal/chat-')&&['account_unavailable','chat_credential_invalid','device_unauthorized'].includes((error as Data).code)?401:
        ['account_unavailable','device_forbidden','admin_required','handle_forbidden'].includes((error as Data).code)?403:400);}
    }
    if(url.pathname.startsWith('/device/update-asset/') || url.pathname.startsWith('/device/bootstrap')) {
      const key=request.headers.get('authorization')?.replace(/^Bearer /,'') || '';
      for(const [_,device] of await this.ctx.storage.list<Data>({prefix:'device:'})) {
        if(device.key_hash===await hash(key)) {
          if(url.pathname==='/device/bootstrap')return json(await this.updates.bootstrap(device.id));
          if(url.pathname.startsWith('/device/bootstrap-asset/'))return this.updates.bootstrapAsset(device.id,url.pathname.slice('/device/bootstrap-asset/'.length));
          return this.updates.asset(device.id,url.pathname.slice('/device/update-asset/'.length));
        }
      }
      return json({error:'device_unauthorized'},401);
    }
    if (url.pathname.startsWith('/download/')) return this.download(url.pathname.slice(10),request.signal,await this.identity(request.headers.get('x-computer-bridge-account') || '',Number(request.headers.get('x-computer-bridge-epoch'))));
    if(this.draining) return json({error:'服务正在切换，请继续使用原请求号恢复'},503);
    return this.mcp.fetch(request);
  }

  private async chatUpload(request:Request):Promise<Response>{
    const match=/^\/chat\/uploads\/(t[1-9][0-9]*)(?:\/(a[1-9][0-9]*))?$/.exec(new URL(request.url).pathname);
    if(!match)return json({error:'invalid_upload'},404);
    try{
      const device=request.headers.get('x-computer-bridge-device'),authorization=request.headers.get('authorization');
      let principal:any;
      if(device)principal=await this.nativeChatIdentity(device,authorization?.replace(/^Bearer /,'')||'');
      else if(authorization?.startsWith('Bearer ')){
        const bound=await this.chats.authenticateCredential(authorization.slice(7));
        const chat=await this.chats.authorize(bound.actor,match[1]);
        if(bound.scope!=='account'&&chat.device!==bound.raw_device)return json({error:'device_forbidden'},403);
        principal=bound.actor;
      }else principal=await this.identity(request.headers.get('x-computer-bridge-account')||'',Number(request.headers.get('x-computer-bridge-epoch')));
      return await this.chats.tus(request,match[1],match[2],principal);
    }catch(error){
      const code=(error as Data).code||'upload_unavailable';
      // Terminal authorization resolves the chat before the tus handler can return 404.
      if(code==='chat_not_found')return json({error:code},404);
      return json({error:code},['account_unavailable','chat_credential_invalid','device_unauthorized'].includes(code)?401:
        ['device_forbidden','handle_forbidden','chat_forbidden'].includes(code)?403:503);
    }
  }
  private chatDownloadRequest(value:Data):Request{
    const options=value.download_request??{},headers=new Headers();
    if(options.range)headers.set('range',options.range);if(options.if_range)headers.set('if-range',options.if_range);
    return new Request(this.env.PUBLIC_URL,{method:options.method==='HEAD'?'HEAD':'GET',headers});
  }

  private adminOnly(actor:Actor):void {
    if(actor.role!=='admin') throw Object.assign(new Error('需要管理员权限'),{code:'admin_required'});
  }

  async identity(id:string,epoch:number):Promise<Actor> {return this.accounts.require(id,epoch);}

  private async chatInvoke(action:string,args:Data,signal:AbortSignal,caller:string,actor:Actor):Promise<Data>{
    if(action==='timer'&&!caller)throw new Error('模型身份不可用');
    if(action!=='attachment')return this.chats.action(action,args,actor,caller);
    if(args.operation==='info')return this.chats.action('attachment',args,actor,caller);
    if(args.operation==='read')return this.chats.action('read-attachment',args,actor,caller);
    if(args.operation==='image'){
      const {attachment}=await this.chats.action('attachment',args,actor,caller);
      if(!['image/png','image/jpeg','image/webp','image/gif'].includes(attachment.mime_type))throw new Error('附件不是支持的图片格式');
      const parts:Buffer[]=[];let offset=0;
      do{
        signal.throwIfAborted();
        const chunk=await this.chats.action('read-attachment',{...args,offset,length:1048576,encoding:'base64'},actor,caller);
        parts.push(Buffer.from(chunk.data,'base64'));offset=chunk.next_offset;
      }while(offset<attachment.size);
      return {type:'image',mimeType:attachment.mime_type,data:Buffer.concat(parts).toString('base64')};
    }
    if(args.operation!=='from_file')throw new Error('未知附件操作');
    if(!args.request_key)throw new Error('from_file 需要 request_key');
    if(!args.session || (!args.path&&!args.file_ref))throw new Error('from_file 需要 session 和 path 或 file_ref');
    const selected=await this.chats.action('get',{chat_id:args.chat_id},actor,caller);
    const session=await this.refs.raw(args.session),workspace=await this.ctx.storage.get<Data>('workspace:'+session);
    if(!workspace || (workspace.account || 'u1')!==actor.id || workspace.device_id!==await this.refs.raw(selected.chat.device_id))
      throw new Error('文件会话必须属于当前账号和对话绑定的电脑');
    if(await this.checkToolPermission('computer.files',{session:args.session},actor)==='ask')
      throw Object.assign(new Error('此电脑读取文件需要确认；请先使用 computer.files，或从聊天界面上传文件'),{code:'tool_approval_required'});
    const identity='chat-import:'+args.chat_id+':'+await hash(actor.id+'|'+args.request_key);
    const fingerprint=await hash(JSON.stringify([args.session,args.path,args.file_ref,args.name]));
    let record=await this.ctx.storage.get<Data>(identity);
    if(record&&record.fingerprint!==fingerprint)throw new Error('同一 request_key 的文件参数不一致');
    const read=async(offset:number,length:number,version?:string)=>this.invoke('computer.files',{
      session:args.session,operation:'read',payload:{...(args.file_ref?{file_ref:args.file_ref}:{path:args.path}),offset,length,binary:true,...(version?{version}:{})}},false,signal,caller,actor);
    if(!record){
      const first=await read(0,1);
      record=await this.ctx.storage.transaction(async tx=>{
        const old=await tx.get<Data>(identity);if(old){if(old.fingerprint!==fingerprint)throw new Error('同一 request_key 的文件参数不一致');return old;}
        const value={fingerprint,version:first.version,size:first.size,mime_type:first.media_type};await tx.put(identity,value);return value;
      });
    }
    const started=await this.chats.action('upload-start',{chat_id:args.chat_id,
      name:args.name || args.path?.replaceAll('\\','/').split('/').at(-1) || args.file_ref,
      size:record.size,mime_type:record.mime_type,request_key:'file:'+args.request_key},actor,caller);
    const attachment_id=started.attachment.id;let offset=started.attachment.offset;
    while(offset<record.size){
      signal.throwIfAborted();
      const chunk=await read(offset,started.chunk_size,record.version);
      const uploaded=await this.chats.action('upload-chunk',{chat_id:args.chat_id,attachment_id,offset,data:chunk.base64},actor,caller);
      offset=uploaded.next_offset;
    }
    return this.chats.action('upload-complete',{chat_id:args.chat_id,attachment_id},actor,caller);
  }

  /** Human chat routes return approval decisions, never another model's operation handles or output. */
  private async humanChat(action:string,args:Data,identity:ChatIdentity|Actor):Promise<Data> {
    const principal=await this.currentChatIdentity(identity);
    if(action==='cua'){
      if(principal.kind==='account')this.adminOnly(principal.actor);
      const device=await this.chatDevice(principal,args.device_id);
      const manage=()=>this.manageDesktop(device.raw,args);
      if(['enable','disable','register','unregister'].includes(args.cua_action))
        return this.changeDevice(device.raw,manage);
      await this.accessUpdates.get(device.raw);
      return manage();
    }
    if(action==='unread')return this.chats.unread(args,principal);
    if(action==='read')return this.chats.markRead(args,principal);
    if(action==='device-access' || action==='device-access-save'){
      const device=await this.chatDevice(principal,args.device_id);
      let result:Data={};
      if(action==='device-access-save'){
        if(!['access','workspace_save','workspace_remove'].includes(args.action))throw new Error('未知的电脑设置操作');
        result=await this.updateAccess({...args,id:device.id},principal);
      }
      const current=(await this.ctx.storage.get<Data>('device:'+device.raw))!;
      return {...result,device_id:device.id,device_name:device.name,
        access:current.access??{full_access:true,workspaces:[],revision:0},applied_revision:current.access_applied??0,
        access_error:current.access_error || '',tools:permissionTools,
        tool_permissions_supported:current.capabilities?.includes('tool_permissions_v1')===true};
    }
    if(action==='devices') {
      if(args.device_id!==undefined) {
        const {raw,...device}=await this.chatDevice(principal,args.device_id);
        return {computers:[{...device,...await this.connectionStatus(raw)}]};
      }
      const records=await this.ctx.storage.list<Data>({prefix:'device:'});
      const allowed=principal.kind==='account'?await this.accounts.devices(principal.actor):new Set([principal.device]);
      const computers=await Promise.all([...records.values()].filter(d=>!allowed||allowed.has(d.id))
        .sort((a,b)=>a.registered_at-b.registered_at||a.id.localeCompare(b.id))
        .map(async d=>({id:await this.refs.assign('c',d.id),name:d.display_name??d.name,system:d.system})));
      return {computers};
    }
    if(action==='approvals') {
      const device=await this.chatDevice(principal,args.device_id);
      const records=await this.approvals.list(device.raw);
      return {approvals:records.map(record=>({id:record.id,state:record.state,decision:record.decision,
        expires_at:record.expires_at,device_id:device.id}))};
    }
    if(action==='approval-claim') {
      const chat=await this.chats.authorize(principal,args.chat_id);
      const guard=(tx:KeyStore)=>this.guardChatApproval(tx,principal,chat.id,chat.device);
      const account=principal.kind==='account'?principal.actor.id:undefined;
      if(args.id===undefined)return {approvals:await this.approvals.available(chat.device,chat.id,account,guard)};
      if(typeof args.id!=='string')throw new Error('无效审批编号');
      return this.approvals.claim(args.id,chat.device,chat.id,account,guard);
    }
    if(action==='approval-details'||action==='approval-decide') {
      const record=await this.approvals.record(args.id);
      const device=await this.chatDevice(principal,record.device);
      if(action==='approval-details') {
        if(record.channel!=='chat' || !record.chat_id || args.chat_id!==record.chat_id)
          throw Object.assign(new Error('请在审批指定的对话查看详情'),{code:'approval_chat_mismatch'});
        if(record.chat_id)await this.chats.authorize(principal,record.chat_id);
        const details=await this.approvals.details(args.id);
        return {id:record.id,state:details.state,decision:details.decision,command:details.summary??details.command,
          cwd:details.cwd,justification:details.justification,expires_at:record.expires_at,device_id:device.id};
      }
      if(args.chat_id) {
        const selected=await this.chats.authorize(principal,args.chat_id);
        if(selected.device!==record.device)throw Object.assign(new Error('审批与当前对话不属于同一台电脑'),{code:'device_forbidden'});
      }
      if(record.channel!=='chat' || !record.chat_id || args.chat_id!==record.chat_id)
        throw Object.assign(new Error('请在审批指定的对话中提交决定'),{code:'approval_chat_mismatch'});
      let delivery_pending=false;
      try {
        await this.approvals.decide(args.id,args.decision,undefined,
          args.chat_id?{chat_id:args.chat_id,principal}:undefined,async(tx,current)=>{
            if(current.channel!=='chat' || !current.chat_id || args.chat_id!==current.chat_id)
              throw Object.assign(new Error('请在审批指定的入口处理'),{code:'approval_chat_mismatch'});
            await this.guardChatApproval(tx,principal,args.chat_id,current.device);
          });
      }catch(error) {
        // A recorded decision survives a disconnected computer; report it without promising execution.
        if(!['request_pending','connection_interrupted','computer_offline'].includes((error as Data).code) && (error as Error).name!=='TimeoutError')throw error;
        const current=await this.approvals.record(args.id);
        if(!current.decision || !current.delivery_pending)throw error;
        await this.chatDevice(principal,current.device);
        delivery_pending=true;
      }
      let notification_pending=false;
      try {await this.deliverApprovalNotice(args.id);}catch {notification_pending=true;}
      const current=await this.approvals.record(args.id);
      return {id:current.id,state:current.state,decision:current.decision,delivery_pending:delivery_pending||!!current.delivery_pending,
        ...(notification_pending?{notification_pending:true}:{})};
    }
    if(action==='connect'||action==='disconnect')return this.chats.channelControl(action,args,principal);
    return this.chats.action(action,args,principal);
  }

  private async guardChatApproval(tx:KeyStore,principal:ChatIdentity,chatId:string,device:string):Promise<void>{
    await authorizeIdentity(this.accounts,this.ctx.storage,principal,device,tx);
    const chat=await tx.get<Data>('chat:'+chatId);
    if(!chat || chat.device!==device)throw Object.assign(new Error('对话不存在或不属于这台电脑'),{code:'chat_not_found'});
  }

  private async control(action:string,value:Data):Promise<Response> {
    const nested=action==='chat-native-action'||action==='chat-credential-action'?value.action:
      action.startsWith('chat-')?action.slice(5):undefined;
    await this.requireMigrationModule(controlMigrationModule(action,nested));
    if(action==='pair') return json(await this.pair(value));
    if(action==='poll') return json(await this.poll(value.id));
    if(action==='accounts-login') return json({actor:await this.accounts.login(value.username || 'admin',value.password || '')});
    if(action==='accounts-auth') return json({actor:await this.accounts.authenticate(value)});
    if(action==='chat-link-start'){
      if(!await this.authorizeDevice(value.device_id,value.device_key))return json({error:'device_unauthorized'},401);
      return json(await this.chats.startLink(value));
    }
    if(action==='chat-link-poll')return json(await this.chats.pollLink(value));
    if(action.startsWith('chat-native-')) {
      const principal=await this.nativeChatIdentity(value.device_id,value.device_key);
      if(action==='chat-native-auth')return json({principal});
      if(action==='chat-native-session') {
        const {raw:_,...device}=await this.chatDevice(principal,value.device_id);
        return json({mode:'device',device});
      }
      if(action==='chat-native-download')return this.chats.download(value.chat_id,value.attachment_id,principal,this.chatDownloadRequest(value));
      return json(await this.humanChat(value.action,{...value.parameters,source:'tui'},principal));
    }
    if(action.startsWith('chat-credential-')){
      const bound=await this.chats.authenticateCredential(value.credential);
      if(action==='chat-credential-auth')return json(bound);
      const args=action==='chat-credential-download'?{chat_id:value.chat_id,attachment_id:value.attachment_id}:{...value.parameters,source:'tui'};
      if(bound.scope!=='account' && args.device_id && await this.refs.raw(args.device_id)!==bound.raw_device)
        return json({error:'聊天凭据属于另一台电脑',code:'device_forbidden'},403);
      if(bound.scope!=='account' && args.chat_id){
        const result=await this.chats.action('get',{chat_id:args.chat_id},bound.actor);
        if(result.chat.device_id!==bound.device_id)return json({error:'对话属于另一台电脑',code:'device_forbidden'},403);
      }
      if(action==='chat-credential-download')return this.chats.download(args.chat_id,args.attachment_id,bound.actor,this.chatDownloadRequest(value));
      if(value.action==='unread'&&bound.scope!=='account')return json(await this.chats.unread(args,bound.actor,bound.raw_device));
      if(bound.scope!=='account' && (value.action==='list'||value.action==='create'||value.action==='search'))args.device_id=bound.device_id;
      if(bound.scope!=='account' && value.action==='cua')throw Object.assign(new Error('请使用账号身份或本机身份管理 CUA'),{code:'device_forbidden'});
      if(bound.scope!=='account' && ['device-access','device-access-save'].includes(value.action)){
        args.device_id=bound.device_id;
      }
      if(bound.scope!=='account' && ['approvals','approval-details','approval-decide','devices'].includes(value.action)) {
        // Older terminal credentials remain scoped to their original device.
        if(value.action==='devices'){
          const {raw,...device}=await this.chatDevice(bound.actor,bound.raw_device!);
          return json({computers:[{...device,...(args.device_id!==undefined?await this.connectionStatus(raw):{})}]});
        }
        const device=value.action==='approvals'?await this.refs.raw(args.device_id):(await this.approvals.record(args.id)).device;
        if(device!==bound.raw_device)throw Object.assign(new Error('聊天凭据属于另一台电脑'),{code:'device_forbidden'});
      }
      return json(await this.humanChat(value.action,args,bound.actor));
    }
    // These routes are invoked only by the private deployment binding / local updater.
    if(action==='busy'||action==='drain') return json(await this.maintenanceStatus(action==='drain'));
    if(action==='resume') {this.draining=false;return json({ready:true});}
    const actor=await this.accounts.authenticate(value.actor || {});
    if(!actor) throw Object.assign(new Error('请重新登录'),{code:'account_unavailable'});
    if(action==='human-terminal-logout'){await this.terminals.recheck(actor.id,undefined,value.login);return json({closed:true});}
    if(action==='chat-list-access'){await this.accounts.assertChatEntry(actor);return json({allowed:true});}
    if(action==='human-file-devices'){
      const allowed=await this.accounts.authorizedDeviceScopes(actor);
      const records=await this.ctx.storage.list<Data>({prefix:'device:'});
      const computers=await Promise.all([...records.values()].filter(d=>!allowed||allowed.get(d.id)?.filesystem||allowed.get(d.id)?.terminal)
        .sort((a,b)=>a.registered_at-b.registered_at||a.id.localeCompare(b.id))
        .map(async d=>({id:await this.refs.assign('c',d.id),name:d.display_name??d.name,system:d.system,online:!!this.transport.socket(d.id),
          filesystem:!allowed||allowed.get(d.id)?.filesystem===true,terminal:!allowed||allowed.get(d.id)?.terminal===true,
          revision:await this.ctx.storage.get<number>('fs-epoch:'+actor.id+':'+d.id)??0})));
      return json({computers});
    }
    if(action==='human-desktop'){
      const device=await this.refs.raw(value.device);
      const authorize=async()=>{
        if(this.draining||this.migrationClosing||await this.migrationSourceUnavailable())
          throw Object.assign(new Error('服务器正在切换，请稍后重新查看'),{code:'migration_pending'});
        await this.requireMigrationModule('remote');
        if(!(value.session_expires>Date.now()))
          throw Object.assign(new Error('登录已过期，请重新登录'),{code:'account_unavailable'});
        await this.accounts.assertAccess(actor,device,'remote');
      };
      await authorize();
      const info=await this.ctx.storage.get<Data>('device:'+device);
      return humanDesktop(this.transport,device,info,value,authorize);
    }
    if(action==='human-files'){
      if(this.draining)return json({error:'服务正在切换，请稍后继续操作'},503);
      const device=await this.refs.raw(value.device);
      const authorize=()=>this.accounts.assertAccess(actor,device,'filesystem');
      await authorize();
      const revision=await this.ctx.storage.get<number>('fs-epoch:'+actor.id+':'+device)??0;
      if(['bookmarks','bookmark_add','bookmark_remove'].includes(value.action)){
        const paths=await this.ctx.storage.transaction(async tx=>{
          await this.accounts.assertAccessIn(tx,actor,device,'filesystem');
          const key='file-bookmarks:'+actor.id+':'+device,items=await tx.get<string[]>(key)??[];
          if(value.action==='bookmarks')return items;
          if(typeof value.path!=='string'||!value.path||value.path.length>4096)throw Object.assign(new Error('目录无效'),{code:'invalid_path'});
          const next=items.filter(path=>path!==value.path);
          if(value.action==='bookmark_add'){if(next.length>=200)throw Object.assign(new Error('收藏夹最多保存 200 个目录'),{code:'bookmark_limit'});next.push(value.path);}
          await tx.put(key,next);return next;
        });
        return json({paths});
      }
      if(value.action!=='open'&&!this.transport.socket(device))throw Object.assign(new Error('这台电脑已离线'),{code:'device_offline'});
      if(['find','copy_items','move_items'].includes(value.action))await this.ctx.storage.put('human-file-worker:'+actor.id+':'+device,true);
      return humanFileAction(device,value,actor,revision,this.fileTransfers,(id,method,args,signal)=>
        this.rpc(id,method,args,false,signal,undefined,Date.now()+120_000,authorize),authorize);
    }
    if(action==='chat-link-details')return json(await this.chats.linkDetails(value.code,actor));
    if(action==='chat-link-approve')return json(await this.chats.approveLink(value.code,actor));
    if(action==='chat-link-deny')return json(await this.chats.denyLink(value.code,actor));
    if(action==='chat-download')return this.chats.download(value.chat_id,value.attachment_id,actor,this.chatDownloadRequest(value));
    if(action.startsWith('chat-'))return json(await this.humanChat(action.slice(5),value,actor));
    if(action==='accounts-profile') {
      const updated=await this.accounts.update(actor.id,{username:value.username,password:value.password});
      if(updated.epoch!==actor.epoch) {await this.stopHumanFileJobs(actor.id);await this.recheckTerminals(actor.id);this.closeChatSockets(actor.id);await this.approvals.revoke(actor.id);await this.revokeSessions(actor.id);}
      return json({actor:updated});
    }
    if(['accounts-list','accounts-create','accounts-update','accounts-delete','accounts-grant','accounts-revoke'].includes(action)) {
      this.adminOnly(actor);
      if(action==='accounts-list') return json({users:await this.accounts.list()});
      if(action==='accounts-create') return json(await this.accounts.create(value.username,value.password));
      if(action==='accounts-update') {
        const previous=(await this.accounts.list()).find(u=>u.id===value.id);
        const updated=await this.accounts.update(value.id,{username:value.username,enabled:value.enabled,password:value.password});
        if(updated.epoch!==previous?.epoch) {await this.stopHumanFileJobs(value.id);await this.recheckTerminals(value.id);this.closeChatSockets(value.id);await this.approvals.revoke(value.id);await this.revokeSessions(value.id);}
        return json({user:updated});
      }
      if(action==='accounts-delete') {
        await this.accounts.delete(value.id);await this.stopHumanFileJobs(value.id);await this.recheckTerminals(value.id);this.closeChatSockets(value.id);await this.approvals.revoke(value.id);await this.revokeSessions(value.id);return json({deleted:true});
      }
      const device=await this.refs.raw(value.id);
      if(action==='accounts-grant'&&value.scopes===undefined)await this.accounts.grant(value.user_id,device);
      else {
        const wanted=action==='accounts-revoke'?{chat:false,filesystem:false,terminal:false}:value.scopes;
        if(typeof wanted?.chat!=='boolean'||typeof wanted.filesystem!=='boolean'||(wanted.terminal!==undefined&&typeof wanted.terminal!=='boolean'))
          throw Object.assign(new Error('请选择有效的设备授权'),{code:'invalid_device_scopes'});
        const {previous,scopes}=await this.accounts.setScopes(value.user_id,device,{chat:wanted.chat,filesystem:wanted.filesystem,terminal:wanted.terminal===true});
        if(previous.filesystem&&!scopes.filesystem)await this.stopHumanFileJobs(value.user_id,device);
        if(previous.chat&&!scopes.chat){
          this.closeChatSockets(value.user_id,device);
          await this.approvals.revoke(value.user_id,device);await this.revokeSessions(value.user_id,device);
        }else if(!scopes.chat&&(scopes.filesystem||scopes.terminal)&&!previous.filesystem&&!previous.terminal){
          const user=await this.accounts.require(value.user_id).catch(error=>{if((error as Data).code!=='account_unavailable')throw error;});
          if(user)try{await this.accounts.assertChatEntry(user);}
          catch(error){
            if((error as Data).code!=='device_forbidden')throw error;
            this.closeChatSockets(user.id);await this.revokeSessions(user.id,device);
          }
        }
      }
      await this.recheckTerminals(value.user_id,device);
      this.refreshWorkbenchUnread(value.user_id);
      return json({saved:true});
    }
    if(action==='list') return json(await this.list(actor,true));
    if(action==='connections') return json(await this.connections(actor,value.device_id,value.force===true));
    if(action==='approve') return json(await this.approve(value.code,actor));
    if(action==='command-approval') {
      await this.checkApproval(value.id,actor);
      this.requireHostApproval(await this.approvals.record(value.id));
      if(value.decision) {
        const outcome=await this.approvals.decide(value.id,value.decision,undefined,undefined,
          async(tx,record)=>{await this.accounts.assertAccessIn(tx,actor,record.device);this.requireHostApproval(record);});
        return json(await this.project(outcome.result,outcome.record.projection,actor));
      }
      return json(await this.approvals.details(value.id));
    }
    if(['remove','rename','lock-mode','access'].includes(action)) {
      const device=await this.refs.raw(value.id);await this.accounts.assertAccess(actor,device,action==='remove'?'any':'chat');
      if(action==='remove') {
        if(actor.role==='admin') return json(await this.remove(value.id));
        await this.accounts.revoke(actor.id,device);await this.stopHumanFileJobs(actor.id,device);await this.recheckTerminals(actor.id,device);this.closeChatSockets(actor.id,device);this.refreshWorkbenchUnread(actor.id);await this.approvals.revoke(actor.id,device);await this.revokeSessions(actor.id,device);return json({removed:true});
      }
      if(action==='rename') return json(await this.rename(value.id,value.name));
      if(action==='lock-mode') return json(await this.lockMode(value.id,value.enabled));
      return json(await this.updateAccess(value,actor));
    }
    if(action==='update-view') {
      if(actor.role==='admin') await this.updates.refreshServer();
      const view=await this.updates.view(value.force===true);
      const allowed=await this.accounts.devices(actor);
      view.devices=view.devices.filter((d:Data)=>!allowed || allowed.has(d.id));
      view.jobs=view.jobs.filter((j:Data)=>!allowed || allowed.has(j.target));
      if(allowed) {delete view.server;delete view.source;}
      for(const device of view.devices) device.id=await this.refs.assign('c',device.id);
      for(const job of view.jobs) if(job.target!=='server') job.target=await this.refs.assign('c',job.target);
      return json(view);
    }
    if(action==='update-source') {
      this.adminOnly(actor);await this.updates.releases.configure(value.repository,value.channel);return json({saved:true});
    }
    if(action==='update-start') {
      const outcomes=await Promise.all((value.targets as string[]).map(async target=>{
        try {
          const raw=target==='server'?target:await this.refs.raw(target);
          if(raw==='server') this.adminOnly(actor);else await this.accounts.assertAccess(actor,raw);
          return {target,job:await this.updates.enqueue(raw,value.kind,value.module,value.version)};
        } catch(error) {return {target,error:(error as Error).message};}
      }));return json({outcomes});
    }
    if(action==='update-cancel') {
      const job=await this.ctx.storage.get<Data>('update-job:'+value.id);
      if(!job) throw new Error('更新任务不存在');
      if(job.target==='server') this.adminOnly(actor);else await this.accounts.assertAccess(actor,job.target);
      return json(await this.updates.cancel(value.id));
    }
    return json({error:'unknown_action'},404);
  }

  private accountScope(actor:Actor,device:string,path:string):string {
    return device+'|'+path+(actor.id==='u1'?'':'|account:'+actor.id);
  }

  private async checkApproval(id:string,actor:Actor):Promise<void> {
    const record=await this.approvals.record(id);
    await this.accounts.assertAccess(actor,record.device);
    if(actor.role!=='admin' && (record.projection.account || 'u1')!==actor.id)
      throw Object.assign(new Error('审批不属于当前账号'),{code:'handle_forbidden'});
  }

  private requireHostApproval(record:Data):void {
    if(record.channel!=='host')throw Object.assign(new Error('此审批须在聊天中处理'),{code:'approval_channel'});
  }

  async maintenanceStatus(drain:boolean,allowDrain=true,activeRequests=0){
    const result=drain?{ready:allowDrain&&this.drain()}:
      {busy:activeRequests+this.transport.active+this.fileTransfers.activeCount+this.activeFileOutputs};
    return {...result,version:VERSION,modules:await this.modules.list()};
  }

  drain():boolean {
    if(this.transport.active||this.fileTransfers.activeCount||this.activeFileOutputs) return false;
    this.draining=true;return true;
  }

  async pair(value: Data): Promise<Data> {
    const id = opaque();
    const code = opaque().slice(0, 8).toUpperCase();
    const record = {id, code, device_id: value.device_id, name: value.name, system: value.system,
      status: "pending", expires_at: Math.floor(Date.now() / 1000) + 600};
    await this.ctx.storage.put("pair:" + id, record);
    await this.ctx.storage.put("code:" + code, id);
    await this.ctx.storage.setAlarm(Date.now() + 600_000);
    return {...record, verification_url: this.env.PUBLIC_URL + "/manage?code=" + code};
  }

  async poll(id: string): Promise<Data> {
    const record = await this.ctx.storage.get<Data>("pair:" + id);
    if (!record || record.expires_at < Date.now() / 1000) return {status: "denied"};
    if (record.status === "approved") {
      await this.ctx.storage.delete(["pair:" + id, "code:" + record.code]);
      const device=await this.ctx.storage.get<Data>("device:"+record.device_id);
      return {status: "approved", device_key: record.device_key,access:device?.access};
    }
    return {status: record.status};
  }

  async approve(code: string, actor:Actor): Promise<Data> {
    const result = await this.accounts.approvePair(code, actor);
    for(const socket of this.ctx.getWebSockets('chat-live')) {
      const state=socket.deserializeAttachment() as Data;
      if(state.principal?.kind==='device' && state.device_id===result.device_id)socket.close(1008,'Device registration changed');
    }
    if(actor.role==='user')this.refreshWorkbenchUnread(actor.id);
    return {registered: true, device_id: await this.refs.assign("c", result.device_id), name: result.name};
  }

  async list(actor:Actor,human=false): Promise<Data> {
    const records = await this.ctx.storage.list<Data>({prefix: "device:"});
    const allowed=await this.accounts.authorizedDeviceScopes(actor);
    const ordered=[...records.values()].filter(d=>!allowed || allowed.get(d.id)?.chat || human&&(allowed.get(d.id)?.filesystem||allowed.get(d.id)?.terminal))
      .sort((a,b)=>a.registered_at-b.registered_at || a.id.localeCompare(b.id));
    const computers=await Promise.all(ordered.map(async d=>{
      const scopes=allowed?.get(d.id)??{chat:true,filesystem:true,terminal:true};
      const common={...await this.connectionStatus(d.id),name:d.display_name??d.name,system:d.system,...(human?{scopes}:{})};
      if(!scopes.chat)return common;
      const grant_scopes=actor.role==='admin'?await this.accounts.deviceGrants(d.id):undefined;
      return {...common,...(grant_scopes?{grants:grant_scopes.map(grant=>grant.user),...(human?{grant_scopes}:{})}:{}),
        version:d.version, modules: d.modules || [],
        protocol:d.protocol || {min:1,max:1},capabilities:d.capabilities || [],module_versions:d.module_versions || [],
        access:d.access || {full_access:true,workspaces:[],revision:0},
        ...(Object.values(d.access?.tool_permissions??{}).includes('deny')
          ?{available_tools:permissionTools.filter(tool=>toolPermission(d.access,tool)!=='deny')}:{}),
        access_applied:d.access_applied ?? 0,access_error:d.access_error || '',lock_mode:this.powerView(d)};
    }));
    return {computers};
  }

  private async connectionStatus(device:string,force=false):Promise<Data> {
    const id=await this.refs.assign('c',device);
    const reading=await this.latency.read(device,force);
    const online=!!this.transport.socket(device);
    const recovering=this.transport.recovering(device);
    return {id,online,connection_state:online?(reading.latency_state==='ok'?'healthy':'degraded'):(recovering?'recovering':'offline'),
      ...(online?reading:{latency_ms:null,latency_state:'offline',latency_checked_at:new Date().toISOString()})};
  }

  async connections(actor:Actor,id?:string,force=false):Promise<Data> {
    if(id) {const device=await this.refs.raw(id);await this.accounts.assertAccess(actor,device,'any');return {computers:[await this.connectionStatus(device,force)]};}
    const records=await this.ctx.storage.list<Data>({prefix:'device:'});
    const allowed=await this.accounts.authorizedDeviceScopes(actor);
    return {computers:await Promise.all([...records.keys()].map(key=>key.slice(7)).filter(id=>!allowed || allowed.has(id)).map(id=>this.connectionStatus(id)))};
  }

  // Freshness belongs to the live connection. Persist only meaningful state transitions.
  private powerChecks=new Map<string,string>();
  private powerView(record:Data):Data {
    const setting=record.lock_mode || {enabled:true,revision:0};
    const status=record.lock_mode_status;
    const online=this.ctx.getWebSockets(record.id).length>0;
    const matches=status?.revision===setting.revision && status?.enabled===setting.enabled;
    const state=!online?'pending':!status?'update_required':!matches?'pending':status.applied?'applied':'failed';
    return {enabled:setting.enabled,state,applied:state==='applied',
      request_state:status?.request_state || 'unknown',interrupted:status?.interrupted || false,
      last_sleep_at:status?.last_sleep_at || null,last_resume_at:status?.last_resume_at || null,
      checked_at:(online&&this.powerChecks.get(record.id))||status?.checked_at||null,
      ...(matches && status.error?{error:status.error}:{}),
      ...(status?.limitation?{limitation:status.limitation}:{})};
  }

  async lockMode(id:string,enabled?:boolean,accessRevision?:number,autoGrant?:AutoToolGrant):Promise<Data> {
    const raw=await this.refs.raw(id);
    const record=await this.ctx.storage.transaction(async tx=>{
      const current=await tx.get<Data>('device:'+raw);
      if(!current) throw new Error('电脑不存在');
      if(accessRevision!==undefined && (current.access?.revision??0)!==accessRevision)
        throw Object.assign(new Error('电脑权限已更新，请重新调用'),{code:'access_changed'});
      if(autoGrant)await this.chats.assertAutoToolGrant(autoGrant,raw,tx);
      const previous=current.lock_mode || {enabled:true,revision:0};
      if(enabled!==undefined && enabled!==previous.enabled) {
        current.lock_mode={enabled,revision:previous.revision+1};
        await tx.put('device:'+raw,current);
      }
      return current;
    });
    if(record.lock_mode_status && this.ctx.getWebSockets(raw).length) {
      await this.syncPower(raw,new AbortController().signal);
    }
    const latest=await this.ctx.storage.get<Data>('device:'+raw);
    return {device_id:id,...this.powerView(latest!)};
  }

  private async powerStatus(raw:string,status:Data):Promise<void> {
    const accepted=await this.ctx.storage.transaction(async tx=>{
      const current=await tx.get<Data>('device:'+raw);
      const previous=current?.lock_mode_status;
      if(!current||!Number.isSafeInteger(status.revision)||status.revision<(previous?.revision??-1))return false;
      const keys=new Set([...Object.keys(previous??{}),...Object.keys(status)]);
      keys.delete('checked_at');
      if(!previous||[...keys].some(k=>previous[k]!==status[k]))
        await tx.put('device:'+raw,{...current,lock_mode_status:status});
      return true;
    });
    if(accepted){
      if(status.checked_at)this.powerChecks.set(raw,status.checked_at);
      else this.powerChecks.delete(raw);
    }
  }

  private async syncPower(raw:string,signal:AbortSignal):Promise<void> {
    const record=await this.ctx.storage.get<Data>('device:'+raw);
    const setting=record?.lock_mode || {enabled:true,revision:0};
    try {
      const status=await this.rpc(raw,'computer.configure_power',{lock_mode:setting},false,signal);
      await this.powerStatus(raw,status);
    } catch(error) {
      await this.powerStatus(raw,{...setting,applied:false,error:(error as Error).message});
    }
  }

  async rename(id: string, name: string): Promise<Data> {
    const raw = await this.refs.raw(id);
    const device = await this.ctx.storage.get<Data>("device:" + raw);
    if (!device) throw new Error("电脑不存在");
    await this.ctx.storage.put("device:" + raw, {...device, display_name: name});
    return {id: await this.refs.assign("c", raw), name};
  }

  async updateAccess(value:Data,principal:ChatIdentity|Actor):Promise<Data> {
    const raw=await this.refs.raw(value.id);
    return this.changeDevice(raw,async()=>{
      await authorizeIdentity(this.accounts,this.ctx.storage,principal,raw);
      return this.applyAccess(value,raw);
    });
  }

  private async changeDevice(raw:string,run:()=>Promise<Data>):Promise<Data>{
    const previous=this.accessUpdates.get(raw) || Promise.resolve();
    let release!:()=>void;
    const pending=new Promise<void>(resolve=>{release=resolve;});
    this.accessUpdates.set(raw,pending);
    await previous;
    try {return await run();}
    finally {release();if(this.accessUpdates.get(raw)===pending)this.accessUpdates.delete(raw);}
  }

  private async manageDesktop(device:string,args:Data):Promise<Data>{
    const settings=await this.ctx.storage.get<Data>('device:'+device);
    if(!this.transport.socket(device))throw new Error('这台电脑当前离线');
    const params=managementRequest(settings,args);
    const native=settings?.capabilities?.includes('cua_dsh_v1');
    const restricted=!desktopAccess(settings);
    // Old clients start their helper even on status. When restricted, never launch it.
    if(restricted && params.action==='status' &&
        (!settings?.capabilities?.includes('cua_access_v1')||settings.access_applied!==settings.access?.revision))
      return native?{backend:'dsh',state:'restricted',enabled:false,running:0,platform:settings?.system,version:''}:
        {state:'restricted',registered:false};
    const timeout=['install','uninstall'].includes(params.action)?600_000:30_000;
    const result=await this.rpc(device,'computer.cua_manage',params,false,AbortSignal.timeout(timeout),undefined,Date.now()+timeout);
    if(['enable','disable','register','unregister','uninstall'].includes(params.action)){
      const enabled=native?(result.preference_enabled??result.enabled):result.registered;
      await this.ctx.storage.transaction(async tx=>{
        const key='device:'+device,current=await tx.get<Data>(key);
        if(current)await tx.put(key,{...current,cua_enabled:enabled===true});
      });
      if(!enabled)await this.approvals.invalidateDesktop(device);
    }
    if(restricted)return {...result,state:'restricted',enabled:false};
    return result;
  }

  private async checkDesktop(device:string,settings:Data|undefined):Promise<void>{
    requireDesktopEnabled(settings);
    const native=settings?.capabilities?.includes('cua_dsh_v1');
    if(!native && !settings?.capabilities?.includes('cua_external_v1'))
      throw Object.assign(new Error('请先更新这台电脑的 Bridge 客户端'),{code:'cua_update_required'});
    // Clients predating the hello flag expose their switch only via their management RPC.
    if(typeof settings?.cua_enabled!=='boolean'){
      const result=await this.manageDesktop(device,{cua_action:'status'});
      if(!(native?result.enabled:result.registered))
        throw Object.assign(new Error('此电脑已关闭桌面操作'),{code:'cua_disabled'});
    }
  }

  private async applyAccess(value:Data,raw:string):Promise<Data> {
    const record=await this.ctx.storage.get<Data>('device:'+raw);
    if (!record) throw new Error('电脑不存在');
    const access=structuredClone(record.access || {full_access:true,workspaces:[],revision:0});
    if(value.expected_revision!==undefined && value.expected_revision!==access.revision)
      throw Object.assign(new Error('电脑设置已更新，请重新打开窗口后再保存'),{code:'access_changed'});
    let sequence=record.workspace_sequence || 0;
    if (value.action==='access') {
      if(typeof value.full_access!=='boolean')throw new Error('请选择完全访问状态');
      access.full_access=value.full_access;
      if(value.tool_permissions!==undefined){
        const policies=toolPermissions(value.tool_permissions);
        if(!record.capabilities?.includes('tool_permissions_v1'))throw new Error('请先更新这台电脑以设置工具权限');
        access.tool_permissions=policies;
      }
    }
    if (value.action==='workspace_save') {
      if (typeof value.name!=='string' || typeof value.path!=='string' || !value.name.trim() || !value.path.trim()) throw new Error('请填写工作区名称和绝对路径');
      if(!Array.isArray(value.additional) || value.additional.some((p:unknown)=>typeof p!=='string'))throw new Error('子工作区必须填写路径');
      if(value.workspace_id && !access.workspaces.some((w:Data)=>w.id===value.workspace_id))throw new Error('工作区不存在，请刷新列表');
      const id=value.workspace_id || 'w'+(++sequence);
      const entry={id,name:value.name.trim(),path:value.path.trim(),additional:value.additional};
      access.workspaces=access.workspaces.filter((w:Data)=>w.id!==id);access.workspaces.push(entry);
    } else if (value.action==='workspace_remove') access.workspaces=access.workspaces.filter((w:Data)=>w.id!==value.workspace_id);
    access.revision++;
    let applied=record.access_applied;
    if (this.ctx.getWebSockets(raw).length) {
      if(value.action==='workspace_save') {
        const inspected=await this.rpc(raw,'computer.inspect_workspaces',{access},false,new AbortController().signal);
        Object.assign(access,inspected.access);
        const edited=access.workspaces[access.workspaces.length-1];
        const missing=[edited.validation.main,...edited.validation.additional]
          .filter((p:Data)=>p.state==='missing' && p.creatable).map((p:Data)=>p.path);
        if(missing.length && !value.create_missing) return {saved:false,confirmation:{missing}};
        if(missing.length) {
          const created=await this.rpc(raw,'computer.create_workspace_directories',
            {access:{...access,workspaces:[edited]}},false,new AbortController().signal);
          access.workspaces[access.workspaces.length-1]=created.access.workspaces[0];
        }
      }
      const reply=await this.rpc(raw,'computer.configure',{access},false,new AbortController().signal);
      Object.assign(access,reply.access);applied=reply.revision;
    } else {
      for(const workspace of access.workspaces) workspace.validation={main:{path:workspace.path,state:'pending'},
        additional:workspace.additional.map((path:string)=>({path,state:'pending'}))};
    }
    const latest=await this.ctx.storage.get<Data>('device:'+raw);
    await this.ctx.storage.put('device:'+raw,{...latest,access,workspace_sequence:sequence,access_applied:applied,access_error:''});
    await this.approvals.invalidateTools(raw,access.revision);
    await this.notifyClaimAvailability(raw);
    return {saved:true,applied:applied===access.revision,offline:!this.ctx.getWebSockets(raw).length};
  }

  async download(token:string, signal:AbortSignal,actor:Actor):Promise<Response> {
    const entry=await this.ctx.storage.get<Data>('download:'+token);
    if (!entry || entry.expires_at<Date.now()) return json({error:'下载链接已过期，请重新交付文件'},404);
    if (!await this.ctx.storage.get('device:'+entry.device)) return json({error:'电脑已移除'},404);
    const issuer=await this.accounts.authenticate({id:entry.account || 'u1',epoch:entry.account_epoch || 0});
    if(!issuer || !await this.accounts.canAccess(issuer,entry.device)) return json({error:'下载授权已失效'},403);
    if(actor.role!=='admin' && actor.id!==issuer.id) return json({error:'下载链接不属于当前账号'},403);
    if(!await this.accounts.canAccess(actor,entry.device)) return json({error:'无权下载这台电脑的文件'},403);
    const beforeSend=entry.auto_tool_grant?()=>this.chats.assertAutoToolGrant(entry.auto_tool_grant,entry.device):undefined;
    try {await beforeSend?.();}catch(error){return json({error:(error as Data).code},403);}
    let offset=0;
    const stopped=new AbortController();
    const transferSignal=AbortSignal.any([signal,stopped.signal]);
    const stream=new ReadableStream<Uint8Array>({pull:async controller=>{
      try {
        await this.accounts.assertAccess(actor,entry.device);
        await this.accounts.assertAccess(issuer,entry.device);
        const chunk=await this.rpc(entry.device,'computer.download',{session:entry.session,path:entry.path,offset},false,transferSignal,undefined,undefined,beforeSend);
        await beforeSend?.();
        if(chunk.end){controller.close();return;}
        const bytes=Uint8Array.from(atob(chunk.data),(c)=>c.charCodeAt(0));offset=chunk.next;controller.enqueue(bytes);
      } catch(error) {controller.error(error);}
    },cancel:()=>stopped.abort()},{highWaterMark:0});
    return new Response(stream,{headers:{'Content-Type':entry.media_type,'Cache-Control':'no-store',
      'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(entry.name)}});
  }

  async remove(id: string): Promise<Data> {
    id = await this.refs.raw(id);
    await this.closeDesktop({},id);
    await this.terminals.removeDevice(id);
    this.closeChatSockets(undefined,id);
    for (const ws of this.ctx.getWebSockets(id)) ws.close(1000, "Device removed by operator");
    for(const user of await this.accounts.grants(id)) await this.accounts.revoke(user,id);
    await this.ctx.storage.delete("device:" + id);
    const workspaces = await this.ctx.storage.list<Data>({prefix: "workspace:"});
    for (const [key, value] of workspaces) if (value.device_id === id) await this.ctx.storage.delete(key);
    for (const ref of (await this.ctx.storage.list<any>({prefix: "reference:"})).values()) {
      if (ref.raw === id || ref.device === id || ref.scope.startsWith(id + "|")) {
        if (ref.kind === "o") await this.refs.release(ref.id);
        else await this.refs.forget(ref.id);
      }
    }
    this.refreshWorkbenchUnread();
    return {removed: true};
  }

  async humanTicket(args: Data, actor:Actor): Promise<string> {
    const ticket = opaque();
    await this.ctx.storage.put("human:" + ticket, {fingerprint: await hash(JSON.stringify(args)), account:actor.id, epoch:actor.epoch, expires_at: Date.now() + 600_000});
    await this.ctx.storage.setAlarm(Date.now() + 600_000);
    return ticket;
  }

  async consumeHumanTicket(ticket: string, args: Data, actor:Actor): Promise<void> {
    const record = await this.ctx.storage.get<Data>("human:" + ticket);
    if (!record || (record.account || 'u1')!==actor.id || (record.epoch || 0)!==actor.epoch || record.expires_at < Date.now() || record.fingerprint !== await hash(JSON.stringify(args))) {
      throw new Error("人类表单不属于这次调用或已过期");
    }
    await this.ctx.storage.delete("human:" + ticket);
  }

  private async contextRaw(id:string,actor:Actor):Promise<string> {
    const ref=await this.refs.get(id);
    if(!ref || ref.kind!=='v' || (ref.account || 'u1')!==actor.id)
      throw Object.assign(new Error('上下文不属于当前账号'),{code:'handle_forbidden'});
    return ref.raw;
  }

  async checkToolPermission(method:string,args:Data,actor:Actor,observation?:ObservedToolTicket):Promise<'allow'|'ask'> {
    if(!hasToolPermission(method))return 'allow';
    let device:string;
    if(['computer.open','computer.workspaces','computer.lock_mode'].includes(method)){
      device=await this.refs.raw(args.device_id);
    }else{
      const session=await this.refs.raw(args.session);
      const workspace=await this.ctx.storage.get<Data>('workspace:'+session);
      if(!workspace)throw new Error('请先通过 computer.open 选择电脑与目录');
      if((workspace.account || 'u1')!==actor.id)throw Object.assign(new Error('会话不属于当前账号'),{code:'handle_forbidden'});
      device=workspace.device_id;
    }
    await this.accessUpdates.get(device);
    await this.accounts.assertAccess(actor,device);
    const settings=await this.ctx.storage.get<Data>('device:'+device);
    if((method==='computer.module_call'||method==='computer.module_tools')&&args.module==='cua')
      await this.checkDesktop(device,settings);
    if(await this.autoOverride(method,settings,observation,actor,device))return 'allow';
    return this.deviceToolPermission(method,settings);
  }

  private async autoOverride(method:string,settings:Data|undefined,observation:ObservedToolTicket|undefined,actor:Actor,device:string):Promise<AutoToolGrant|undefined>{
    if(!hasToolPermission(method)||toolPermission(settings?.access,method)==='allow')return;
    const grant=await this.chats.autoToolGrant(observation,actor,device);
    if(grant&&method==='computer.transfer'&&!settings?.capabilities?.includes('chat_auto_transfer_v1'))
      throw Object.assign(new Error('请先更新电脑端以在自动模式下传输文件'),{code:'transfer_update_required'});
    return grant;
  }

  private deviceToolPermission(method:string,settings:Data|undefined):'allow'|'ask'{
    const mode=toolPermission(settings?.access,method);
    if(mode==='deny')throw Object.assign(new Error('这台电脑禁止调用 '+method),{code:'tool_forbidden'});
    if(mode==='ask' && !settings?.capabilities?.includes('tool_permissions_v1'))
      throw Object.assign(new Error('请先更新目标电脑以使用工具确认'),{code:'tool_permission_update_required'});
    return mode;
  }

  private async authorizeFileTransfer(grant:FileTransferGrant):Promise<void>{
    const actor=await this.identity(grant.account,grant.epoch);
    if(grant.human){
      if(grant.human.session_expires<=Date.now())throw Object.assign(new Error('登录已过期'),{code:'transfer_unauthorized'});
      await this.accounts.assertAccess(actor,grant.device,'filesystem');
      if(grant.revision!==(await this.ctx.storage.get<number>('fs-epoch:'+actor.id+':'+grant.device)??0))
        throw Object.assign(new Error('文件授权已更新'),{code:'approval_invalidated'});
      return;
    }
    await this.accounts.assertAccess(actor,grant.device);
    await this.accessUpdates.get(grant.device);
    const settings=await this.ctx.storage.get<Data>('device:'+grant.device);
    const session=await this.ctx.storage.get<Data>('workspace:'+grant.session);
    if(!session||session.device_id!==grant.device||(session.account||'u1')!==grant.account)
      throw Object.assign(new Error('Transfer session changed'),{code:'handle_forbidden'});
    if((settings?.access?.revision??0)!==grant.revision)
      throw Object.assign(new Error('Transfer permission changed'),{code:'approval_invalidated'});
    if(grant.auto_tool_grant)await this.chats.assertAutoToolGrant(grant.auto_tool_grant,grant.device);
    else this.deviceToolPermission('computer.transfer',settings);
    if(!settings?.capabilities?.includes('resumable_file_transfer_v1'))
      throw Object.assign(new Error('Computer requires transfer support'),{code:'transfer_update_required'});
  }

  private async stageToolApproval(record:Data,args:Data,settings:Data,confirmed:boolean,caller:string,actor:Actor,signal:AbortSignal):Promise<Data>{
    const {device,method,projection}=record,id='approval_'+record.id;
    const previous=await this.ctx.storage.get<Data>('command-approval:'+id);
    if(previous){
      await this.approvals.record(id,caller);
      if(previous.decision)return this.approvalResult(id,undefined,caller,actor);
      if(previous.expires_at<=Date.now() || previous.state!=='pending')return {approved:false,approval_state:'expired',request_id:record.short};
      return this.toolApprovalView(record,previous);
    }
    const revision=settings.access?.revision??0;
    const expires_at=Date.now()/1000+600;
    const device_id=await this.refs.assign('c',device);
    if(method!=='computer.lock_mode'){
      await this.rpc(device,'computer.tool_prepare',{
        request_id:record.id,fingerprint:record.fingerprint,method,params:args,revision,expires_at,confirmed,caller,
      },false,signal);
    }
    const details={id,revision,expires_at,state:'pending',caller,digest:record.fingerprint,
      tool:{method,summary:toolSummary(method,args),device:device_id,request_id:record.short,
        cwd:args.cwd??projection.root??'',justification:args.justification??''}};
    const approval=await this.approvals.register(details,{...projection,request_id:record.id});
    return this.toolApprovalView(record,approval);
  }

  private toolApprovalView(record:Data,approval:Data):Data{
    return {state:'awaiting_approval',request_id:record.short,device_id:approval.tool.device,
      approval:this.approvalView(approval),request_key:record.short,
      recover:{tool:'computer.recover',arguments:{device_id:approval.tool.device,request_id:record.short}}};
  }

  private approvalView(record:Data):Data {
    return {id:record.id,expires_at:record.expires_at,channel:record.channel,
      ...(record.chat_id?{chat_id:record.chat_id}:{}),
      ...(record.channel==='host'?{url:this.env.PUBLIC_URL+'/manage/command-approval?id='+encodeURIComponent(record.id)}:{}),
      ...(record.channel==='unassigned'?{message:'审批尚未指定入口；在同一台电脑的 Bridge 聊天中按 F6，或在网页点「领取审批」'}:{})};
  }

  private async finishToolApproval(record:Data):Promise<Data>{
    const projection=record.projection,request_id=projection.request_id;
    const current=await this.ctx.storage.get<Data>('device:'+record.device);
    const decision=record.delivery_decision||record.decision;
    const invalidated=(current?.access?.revision??0)!==record.revision;
    const expired=record.expires_at<=Date.now();
    const approved=decision==='allowed-once' && !invalidated && !expired;
    const state=invalidated?'invalidated':expired?'expired':decision;
    if(record.tool.cua_choices)return {approved:false,approval_state:'invalidated'};
    const desktop=!!projection.cua||projection.args?.module==='cua';
    if(approved && desktop)await this.checkDesktop(record.device,current);
    if(projection.method==='computer.lock_mode'){
      const committed=await this.ctx.storage.transaction(async tx=>{
        const key='request:'+request_id,request=(await tx.get<Data>(key))!;
        if(request.power_result)return {result:request.power_result,sync:false};
        const device=(await tx.get<Data>('device:'+record.device))!;
        const unchanged=(device.access?.revision??0)===record.revision;
        let result:Data={approved:false,approval_state:unchanged?state:'invalidated'};
        if(approved && unchanged){
          const enabled=projection.power_enabled,previous=device.lock_mode??{enabled:true,revision:0};
          if(enabled!==undefined){
            device.lock_mode={enabled,revision:previous.revision+(enabled!==previous.enabled?1:0)};
            await tx.put('device:'+record.device,device);
          }
          result={device_id:record.tool.device,...this.powerView(device)};
        }
        await tx.put(key,{...request,power_result:result});
        return {result,sync:approved && unchanged && !!device.lock_mode_status};
      });
      if(committed.sync && this.transport.socket(record.device)){
        await this.syncPower(record.device,new AbortController().signal);
        const latest=(await this.ctx.storage.get<Data>('device:'+record.device))!;
        if(latest.lock_mode?.enabled===committed.result.enabled){
          committed.result={device_id:record.tool.device,...this.powerView(latest)};
          await this.ctx.storage.transaction(async tx=>{
            const key='request:'+request_id,request=(await tx.get<Data>(key))!;
            await tx.put(key,{...request,power_result:committed.result});
          });
        }
      }
      await this.requests.complete(request_id,false);
      return committed.result;
    }
    const result=await this.rpc(record.device,'computer.tool_decide',{
      request_id,method:projection.method,fingerprint:record.digest,caller:record.caller,revision:record.revision,
      decision:approved?'allowed-once':'cancelled',state,
    },approved&&!!projection.module_confirmation,AbortSignal.timeout(30_000),undefined,undefined,
    approved&&(desktop||projection.auto_tool_grant)?async()=>{
      if(projection.auto_tool_grant)await this.chats.assertAutoToolGrant(projection.auto_tool_grant,record.device);
      if(desktop)await this.checkDesktopDispatch(record.device);
    }:undefined);
    if(projection.cua && result._cua_pending)return this.desktopProgress({id:request_id,device:record.device,short:record.tool.request_id,projection},result._cua_pending);
    await this.requests.complete(request_id,false);
    return result;
  }

  private async desktopProgress(record:Data,question:Data):Promise<Data>{
    const {short,device}=record;
    if(question.token){
      // An old DSH client still asks for consent. End its pending operation without granting access.
      await this.rpc(device,'computer.cua_answer',{request_id:record.id,token:question.token},false,AbortSignal.timeout(5000));
      throw Object.assign(new Error('请更新电脑端以使用免逐应用确认的桌面操作'),{code:'cua_update_required'});
    }
    const device_id=await this.refs.assign('c',device);
    return {state:'running',device_id,request_id:short,request_key:short,
      recover:{tool:'computer.recover',arguments:{device_id,request_id:short}}};
  }

  private async approvalProjection(args:Data,device:string,observation?:ObservedToolTicket):Promise<Data> {
    const {approval_channel,approval_chat_id}=args;
    if(approval_chat_id!==undefined && approval_channel!=='chat')
      throw Object.assign(new Error('只有聊天审批可以指定目标对话'),{code:'approval_chat_required'});
    const chat=observation?await this.ctx.storage.get<Data>('chat:'+observation.chatId):undefined;
    const origin:ApprovalOrigin|undefined=observation&&chat?.device===device&&chat.writer===observation.writerId?{
      chatId:observation.chatId,writerId:observation.writerId,account:observation.account,epoch:observation.epoch,caller:observation.caller,
    }:undefined;
    return {approval_channel:approval_channel??'unassigned',...(approval_chat_id?{approval_chat_id}:{}),
      ...(origin?{approval_origin:origin}:{})};
  }

  async invoke(method: string, args: Data, confirmed: boolean, signal: AbortSignal, caller: string, actor:Actor,observation?:ObservedToolTicket): Promise<any> {
    if(method.startsWith('chat.'))return this.chatInvoke(method.slice(5),args,signal,caller,actor);
    if (method === "computer.list") return this.list(actor);
    if (method === "computer.recover") return this.recover(args,signal,actor,caller,observation);
    if (method === "computer.lock_mode") {
      const device=await this.refs.raw(args.device_id);
      await this.accessUpdates.get(device);
      await this.accounts.assertAccess(actor,device);
      const settings=(await this.ctx.storage.get<Data>('device:'+device))!;
      const autoGrant=await this.autoOverride(method,settings,observation,actor,device);
      const permission=autoGrant?'allow':this.deviceToolPermission(method,settings);
      const revision=settings.access?.revision??0;
      if(permission==='allow' && !args.request_key)return this.lockMode(args.device_id,args.enabled,revision,autoGrant);
      const projection={method,device,account:actor.id,account_epoch:actor.epoch,
        ...(autoGrant?{auto_tool_grant:autoGrant}:{}),
        power_enabled:args.enabled,...await this.approvalProjection(args,device,observation)};
      const record=await this.requests.begin(device,method,args,projection,async tx=>{
        if(permission==='ask' && args.approval_channel==='chat')
          await this.chats.approvalTarget(tx,actor,args.approval_chat_id,device);
      });
      if(permission==='ask' || (await this.ctx.storage.get<Data>('command-approval:approval_'+record.id))?.tool)
        return this.stageToolApproval(record,args,settings,confirmed,caller,actor,signal);
      if(record.power_result)return record.power_result;
      const grant=this.originalAutoGrant(record,autoGrant);
      const result=await this.lockMode(args.device_id,args.enabled,revision,grant);
      await this.ctx.storage.transaction(async tx=>{
        const key='request:'+record.id,request=(await tx.get<Data>(key))!;
        await tx.put(key,{...request,power_result:result});
      });
      await this.requests.complete(record.id,true);
      return result;
    }
    const module=method==='computer.module_call'||method==='computer.module_tools'?await this.modules.require(args.module):undefined;
    const moduleConfirmation=method==='computer.module_call'&&!confirmed?module?.confirmation(args.action):undefined;
    args = {...args};
    const legacyWorkspace = typeof args.session === "string" && args.session.startsWith("workspace_");
    const selectedFile = method === "computer.files" ? args.payload?.file_ref : undefined;
    let device: string;
    let scope = "";
    let root = "";
    let context=args.context ? await this.contextRaw(args.context,actor) : '';
    if (method === "computer.open" || method === 'computer.workspaces') device = args.device_id = await this.refs.raw(args.device_id);
    else {
      args.session = await this.refs.raw(args.session);
      const workspace = await this.ctx.storage.get<Data>("workspace:" + args.session);
      if (!workspace) throw new Error("请先通过 computer.open 选择电脑与目录");
      if((workspace.account || 'u1')!==actor.id) throw Object.assign(new Error('会话不属于当前账号'),{code:'handle_forbidden'});
      device = workspace.device_id;
      root = workspace.path;
      scope = this.accountScope(actor,device,workspace.path);
      context=workspace.context || context;
      // Translate identity fields only. File text, commands and scientific prose remain original.
      for (const field of ["operation", "research_session"]) {
        if (args[field]) args[field] = await this.refs.raw(args[field], scope);
      }
      if ((method === "computer.module_call" || method === "computer.module_tools") && args.module!=="cua") {
        args.payload = await this.refs.input(args.payload || {}, scope);
      }
      if (method === "computer.files" && args.payload?.file_ref) {
        const {file_ref, ...payload} = args.payload;
        args.payload = {...payload, path: await this.refs.raw(file_ref, scope)};
      }
      if (method === "computer.image" && args.file_ref) {
        args.path = await this.refs.raw(args.file_ref, scope);
        delete args.file_ref;
      }
    }
    await this.accessUpdates.get(device);
    await this.accounts.assertAccess(actor,device);
    const settings=await this.ctx.storage.get<Data>('device:'+device);
    const desktop=module?.id==='cua';
    if(desktop)await this.checkDesktop(device,settings);
    const autoGrant=await this.autoOverride(method,settings,observation,actor,device);
    const permission=autoGrant?'allow':this.deviceToolPermission(method,settings);
    const nativeCua=desktop && settings?.capabilities?.includes('cua_dsh_v1');
    if(nativeCua) {
      const bound=observation?await this.ctx.storage.get<Data>('chat:'+observation.chatId):undefined;
      if(observation && (bound?.device!==device||bound.writer!==observation.writerId))
        throw Object.assign(new Error('桌面操作与绑定对话不匹配'),{code:'cua_scope'});
      args._cua_scope={account:actor.id,epoch:actor.epoch,caller,...(observation?{chat:observation.chatId,writer:observation.writerId}:{})};
    }
    if(method==='computer.files'){
      const payload=args.payload??{};
      const encoded=payload.base64;
      const oversizedBase64=typeof encoded==='string'&&(encoded.length>1398104||Math.floor(encoded.length/4)*3-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0)>1048576);
      if(oversizedBase64||typeof payload.text==='string'&&new TextEncoder().encode(payload.text).length>1048576)
        throw Object.assign(new Error('内容过大，请使用 computer.transfer 和执行器脚本直接传文件'),{code:'file_transfer_required'});
      if(args.operation==='read'&&payload.line_offset===undefined&&payload.line_limit===undefined)
        args.payload={...payload,length:Math.min(payload.length??262144,1048576)};
    }
    if(method==='computer.transfer'&&!settings?.capabilities?.includes('resumable_file_transfer_v1'))
      throw Object.assign(new Error('请先更新电脑端以支持大文件传输'),{code:'transfer_update_required'});
    if(settings?.protocol && (settings.protocol.min>1 || settings.protocol.max<1))
      throw Object.assign(new Error('该电脑的通信协议不兼容，请先更新服务端或电脑端'),{code:'protocol_incompatible'});
    const access=settings?.access || {full_access:true,workspaces:[],revision:0};
    if(settings?.access_applied!==access.revision) args._access=access;
    if(!context) context=await this.ctx.storage.transaction(async tx=>{
      const workspace=args.session ? await tx.get<Data>('workspace:'+args.session) : undefined;
      if(workspace?.context) return workspace.context as string;
      const identity=opaque();
      if(workspace) await tx.put('workspace:'+args.session,{...workspace,context:identity});
      return identity;
    });
    if(method==='computer.exec' && args.sandbox_permissions) {
      if(!access.full_access && !settings?.capabilities?.includes('command_approval_v1'))
        throw Object.assign(new Error('请先升级电脑端以支持命令审批'),{code:'approval_update_required'});
      if(!access.full_access && !caller) throw new Error('缺少已认证的命令调用方');
      args._caller=caller;
    }
    if(method!=='computer.image') args._guidance_stamps=await this.guidance.seen(context,device);
    if((method==='computer.skills' || method==='computer.agents') && args.id) {
      const reference=await this.refs.get(args.id);
      if(!reference || reference.scope!==scope) throw new Error('定义不属于所选电脑和工作目录');
      args._definition={source:reference.source,locator:reference.locator};
    }
    const outside=method==='computer.exec' && args.sandbox_permissions && !access.full_access;
    const requiresToolApproval=!!moduleConfirmation || permission==='ask' && !outside &&
      (method!=='computer.transfer'||['upload_begin','download_begin'].includes(args.action));
    if(moduleConfirmation && !settings?.capabilities?.includes('tool_permissions_v1'))
      throw Object.assign(new Error('请先更新电脑端以支持模块确认'),{code:'tool_permission_update_required'});
    const projection={method,device,scope,root,context,selectedFile,legacyWorkspace,account:actor.id,account_epoch:actor.epoch,
      ...(autoGrant?{auto_tool_grant:autoGrant}:{}),
      ...(method==='computer.transfer'?{transfer_revision:access.revision}:{}),
      ...(moduleConfirmation?{module_confirmation:moduleConfirmation}:{}),
      ...((outside||moduleConfirmation) && permission==='ask'?{permission_confirmation:true}:{}),
      ...(desktop?{cua:{caller,revision:access.revision,chat:observation?.chatId,
        managed:settings?.capabilities?.includes('cua_access_v1')}}:{}),
      ...(method==='computer.exec' || requiresToolApproval?await this.approvalProjection(args,device,observation):{}),args:{
      ...(desktop?{module:'cua'}:{}),
      session:args.session,operation:args.operation,action:args.action,consume:args.consume,
      payload:{operation:args.payload?.operation,consume:args.payload?.consume}}};
    const record=await this.requests.begin(device,method,args,projection,async tx=>{
      const current=await tx.get<Data>('device:'+device);
      if(desktop)requireDesktopEnabled(current);
      if((current?.access?.revision??0)!==access.revision)
        throw Object.assign(new Error('电脑权限已更新，请重新调用'),{code:'access_changed'});
      if((outside || requiresToolApproval) && args.approval_channel==='chat')
        await this.chats.approvalTarget(tx,actor,args.approval_chat_id,device);
    });
    if(nativeCua)args._cua_request=record.id;
    if(method==='computer.transfer'&&['upload_begin','download_begin'].includes(args.action))args={...args,request_key:record.id};
    if(requiresToolApproval || (await this.ctx.storage.get<Data>('command-approval:approval_'+record.id))?.tool)
      return this.stageToolApproval(record,args,settings!,confirmed,caller,actor,signal);
    const grant=this.originalAutoGrant(record,autoGrant);
    const beforeSend=observation&&(grant||observation.roundId||observation.reviewId)
      ?()=>this.chats.assertToolDispatch(observation,device,grant):undefined;
    const transferScope=grant&&method==='computer.transfer'?{_auto_tool_grant:transferModeKey(grant)}:{};
    const info=await this.ctx.storage.get<Data>('device:'+device);
    let completed=false;
    try {
      const result=await this.rpc(device,method,info?.capabilities?.includes('tool_permissions_v1')
        ?{...args,...transferScope,_tool_revision:access.revision}:args,confirmed,signal,info?.request_protocol===1?record:undefined,undefined,beforeSend);
      if(nativeCua && result._cua_pending)return this.desktopProgress(record,result._cua_pending);
      completed=true;
      await this.requests.complete(record.id,false);
      const projected=await this.project(result,{...record.projection,request_id:record.id},actor);
      const socket=this.transport.socket(device);
      if(socket) void this.send(socket,{type:'receipt_ack',request_id:record.id}).catch(()=>{});
      return projected;
    } catch(error) {
      completed ||= (error as Data).receipt_state==='completed';
      if(!completed && (error as Data).device_response && info?.request_protocol===1) {
        // Older clients have no completion envelope. Confirm their durable receipt;
        // an application error and a transport failure are different facts.
        try {
          const receipt=await this.rpc(device,'bridge.recover',{request_id:record.id,seconds:0,...transferScope},false,AbortSignal.timeout(5000),undefined,undefined,beforeSend);
          completed=receipt.state==='completed';
        } catch { /* No durable confirmation: preserve the recoverable pending record. */ }
      }
      if(completed) await this.requests.complete(record.id,false);
      throw Object.assign(error as Error,{request_id:record.short,device_id:await this.refs.assign('c',device),
        ...(completed?{request_state:'completed'}:{}),
        request_key:record.short,
        recover:{tool:'computer.recover',arguments:{device_id:await this.refs.assign('c',device),request_id:record.short}}});
    }
  }

  private originalAutoGrant(record:Data,grant:AutoToolGrant|undefined):AutoToolGrant|undefined{
    const original:AutoToolGrant|undefined=record.projection.auto_tool_grant;
    if((original||grant)&&(!original||!grant||transferModeKey(original)!==transferModeKey(grant)))
      throw Object.assign(new Error('原请求不属于当前自动模式授权'),{code:'request_conflict'});
    return original;
  }

  private async recover(args:Data,signal:AbortSignal,actor:Actor,caller:string,observation?:ObservedToolTicket):Promise<Data> {
    const deadline=Date.now()+((args.seconds || 0)>0?args.seconds*1000:5000);
    const device=await this.refs.raw(args.device_id);
    await this.accounts.assertAccess(actor,device);
    if(!await this.ctx.storage.get('device:'+device)) throw new Error('电脑不存在');
    const visible=(projection:Data)=>!projection.cua || (projection.cua.caller===caller &&
      projection.account_epoch===actor.epoch && (!observation || projection.cua.chat===observation.chatId));
    if(!args.request_id) return {requests:await this.requests.list(device,actor.id,visible)};
    const record=await this.requests.get(args.request_id,device,actor.id);
    if(!visible(record.projection))throw Object.assign(new Error('桌面请求不属于当前调用方'),{code:'cua_scope'});
    const desktop=!!record.projection.cua||record.projection.args?.module==='cua';
    if(desktop){
      await this.accessUpdates.get(device);
      await this.checkDesktop(device,await this.ctx.storage.get<Data>('device:'+device));
    }
    if(record.power_result)return {request_id:record.short,state:'completed',result:record.power_result};
    const approval=await this.ctx.storage.get<Data>('command-approval:approval_'+record.id);
    if(approval?.tool && !approval.decision){
      return approval.expires_at<=Date.now()?{request_id:record.short,state:'expired'}:this.toolApprovalView(record,approval);
    }
    let reply:Data;
    const grant:AutoToolGrant|undefined=record.method==='computer.exec'?undefined:record.projection.auto_tool_grant;
    if(grant)this.originalAutoGrant(record,await this.chats.autoToolGrant(observation,actor,device));
    const beforeSend=desktop||grant?async()=>{
      if(grant)await this.chats.assertAutoToolGrant(grant,device);
      if(desktop)await this.checkDesktopDispatch(device);
    }:undefined;
    const transferScope=grant&&record.method==='computer.transfer'?{_auto_tool_grant:transferModeKey(grant)}:{};
    try {reply=await this.rpc(device,'bridge.recover',{request_id:record.id,seconds:args.seconds || 0,...transferScope},false,signal,undefined,deadline,beforeSend);}
    catch(error) {
      if(['request_unknown','request_expired'].includes((error as Data).code))
        return {request_id:record.short,state:(error as Data).code==='request_unknown'?'unknown':'expired',
          request_key:record.short,message:(error as Error).message};
      if(['request_pending','connection_interrupted','computer_offline'].includes((error as Data).code)) {
        const latest=await this.requests.get(record.short,device,actor.id);
        return {request_id:record.short,state:latest.state==='completed'?'completed_unclaimed':latest.received_at?'received':'delivery_unconfirmed',
          request_key:record.short,recover:{tool:'computer.recover',arguments:{device_id:args.device_id,request_id:record.short}},
          message:'本次等待已结束；未重做原操作，请继续恢复原请求'};
      }
      if((error as Data).code==='request_missing') return {request_id:record.short,state:'not_received',request_key:record.short,
        message:'电脑尚未收到此请求。重试原调用时携带此 request_key，参数保持不变。'};
      throw error;
    }
    if(record.projection.cua && reply._cua_pending)return this.desktopProgress(record,reply._cua_pending);
    if(reply.state!=='completed') return {request_id:record.short,state:reply.state,
      ...(reply.operation?{operation:await this.refs.assign('o',reply.operation,record.projection.scope)}:{})};
    if(reply.response.error) {
      await this.requests.complete(record.id,true);
      const socket=this.transport.socket(device);
      if(socket) void this.send(socket,{type:'receipt_ack',request_id:record.id}).catch(()=>{});
      throw Object.assign(new Error(reply.response.error.message),{code:reply.response.error.code,
        request_id:record.short,request_key:record.short,device_id:args.device_id,request_state:'completed',
        recover:{tool:'computer.recover',arguments:{device_id:args.device_id,request_id:record.short}}});
    }
    await this.requests.complete(record.id,false);
    const result=await this.project(reply.response.result,{...record.projection,request_id:record.id},actor);
    await this.requests.complete(record.id,true);
    const socket=this.transport.socket(device);
    if(socket) void this.send(socket,{type:'receipt_ack',request_id:record.id}).catch(()=>{});
    return {request_id:record.short,state:'completed',result};
  }

  async approvalResult(id:string,decision:string|undefined,caller:string,actor:Actor):Promise<any> {
    await this.checkApproval(id,actor);
    if(decision!==undefined) {
      const outcome=await this.approvals.decide(id,decision,caller,undefined,
        async(tx,record)=>{await this.accounts.assertAccessIn(tx,actor,record.device);this.requireHostApproval(record);});
      return this.project(outcome.result,outcome.record.projection,actor);
    }
    const record=await this.approvals.record(id,caller);
    return this.project(await this.approvals.result(id,caller),record.projection,actor);
  }

  private async project(result:Data,projection:Data,actor:Actor):Promise<any> {
    if(!await this.accounts.canAccess(actor,projection.device)) {
      if(result.state==='awaiting_approval' && result.approval) {
        await this.approvals.register(result.approval,projection);
        await this.approvals.revoke(projection.account || 'u1',projection.device);
      }
      throw Object.assign(new Error('账号或设备授权已失效'),{code:'device_forbidden'});
    }
    if(result._tool_error)throw Object.assign(new Error(result._tool_error.message),{code:result._tool_error.code});
    if(result.approval_state || projection.method==='computer.lock_mode' || projection.cua && result.recover)return result;
    if(result.state==='awaiting_approval' && result.operation) {
      // A durable exec receipt names its original operation; recover its current state.
      result=await this.rpc(projection.device,'computer.wait',
        {session:projection.args.session,operation:result.operation,seconds:0},false,AbortSignal.timeout(5000));
      if(result.state==='awaiting_approval') {
        const approval=await this.approvals.register(result.approval,projection);
        result={...result,approval:this.approvalView(approval)};
      }
    }
    const {method,device,scope,root,context,selectedFile,legacyWorkspace,args}=projection;
    const instructions=await this.guidance.deliver(context,device,result);
    const selection=await this.refs.assign('v',context,'',{account:projection.account || 'u1'});
    const computerId=instructions.length ? await this.refs.assign('c',device) : '';
    const decorate=(value:Data)=>({...value,
      ...(['computer.open','computer.workspaces'].includes(method)?{context:selection}:{}),
      ...(instructions.length?{instructions:instructions.map(d=>({...d,device_id:computerId}))}:{})});
    if(method==='computer.transfer'&&['upload_begin','download_begin'].includes(args.action))
      return decorate({...result,http:await this.fileTransfers.issue(result,projection,actor.epoch)});
    if(method==='computer.workspaces')return decorate({...result,
      ...(Object.values(result.tool_permissions??{}).includes('deny')
        ?{available_tools:permissionTools.filter(tool=>toolPermission(result,tool)!=='deny')}:{}),
    });
    if(args.module==='cua' && (method==='computer.module_tools'||method==='computer.module_call'))
      return projection.cua?.managed?desktopHelp(args.action,result):result;
    if(method==='computer.modules') return decorate({...result,server_modules:await this.modules.list()});
    if(method==='computer.skills' || method==='computer.agents') {
      if(args.operation==='list') return decorate(await definitionList(this.refs,method,result,scope));
      delete result.protocol;
      return decorate(result);
    }
    if(method==='computer.present') {
      if(projection.auto_tool_grant)await this.chats.assertAutoToolGrant(projection.auto_tool_grant,device);
      const files=[];
      for(const file of result.files) {
        const token=opaque();
        await this.ctx.storage.put('download:'+token,{...file,device,session:args.session,account:projection.account || 'u1',account_epoch:actor.epoch,expires_at:Date.now()+3600_000,
          ...(projection.auto_tool_grant?{auto_tool_grant:projection.auto_tool_grant}:{})});
        files.push({name:file.name,size:file.size,media_type:file.media_type,url:this.env.PUBLIC_URL+'/download/'+token});
      }
      await this.ctx.storage.setAlarm(Date.now()+3600_000);
      return decorate({files});
    }
    if (method === "computer.open") {
      await this.ctx.storage.put("workspace:" + result.session, {device_id: device, path: result.path,context,account:projection.account || 'u1'});
      result.session = await this.refs.assign("s", result.session, "", {device, path: result.path});
      const d = await this.ctx.storage.get<Data>("device:" + device);
      result.computer = {id: await this.refs.assign("c", device), name: d?.display_name ?? d?.name,
        system: result.computer.system, version:result.computer.version, user: result.computer.user, shell: result.computer.shell,
        modules: result.computer.modules};
      return decorate(result);
    }
    const rawOperation = method === 'computer.exec' ? result.operation :
      args.operation && ['computer.wait','computer.input','computer.stop','computer.release'].includes(method) ? args.operation :
      method === "computer.module_call" ? args.payload?.operation : undefined;
    const owner = rawOperation ? await this.refs.assign("o", rawOperation, scope) : undefined;
    const visible = method === "computer.files" ? relativeFiles(result, root) : result;
    if (selectedFile) delete visible.path;
    const projected = await this.refs.output(visible, scope, "", owner);
    if (['computer.exec','computer.wait'].includes(method) && projected.result) {
      const session = await this.refs.assign('s',args.session);
      for (const stream of ['stdout','stderr']) {
        const output=projected.result;
        if (output[stream] && output[stream+'_complete'] === false) {
          output[stream+'_read']={tool:'computer.files',arguments:{session,operation:'read',payload:{
            file_ref:output[stream],offset:output[stream+'_next_offset'],length:16384,version:output[stream+'_version'],
            ...(output[stream+'_binary']?{binary:true}:{})}}};
        }
      }
    }
    if (selectedFile) {
      delete projected.path;
      projected.file_ref = selectedFile;
    }
    if (legacyWorkspace && method !== "computer.image") {
      const workspace = await this.ctx.storage.get<Data>("workspace:" + args.session);
      projected.workspace = await this.refs.assign("s", args.session, "", {device, path: workspace!.path});
    }
    if (method === "computer.release" || method === "computer.module_call" && args.action === "release") {
      if (owner) await this.refs.release(owner);
    } else if (method === "computer.module_call" && args.action === "wait" && result.state !== "running" && args.payload.consume !== false ||
               method === "computer.wait" && result.state !== "running" && args.consume === true) {
      if (owner) await this.refs.release(owner);
    }
    return method==='computer.image' ? projected : decorate(projected);
  }

  private async revokeSessions(account:string,device?:string):Promise<void>{
    await this.closeDesktop({account},device);
    await this.chats.revoke(account,device);
  }

  private async closeDesktop(scope:Data,device?:string):Promise<void>{
    const ids=device?[device]:this.ctx.getWebSockets('bridge-device-live').map(socket=>
      (socket.deserializeAttachment() as Data).device_id as string);
    await Promise.all(ids.map(async id=>{
      if(!this.transport.socket(id))return;
      const info=await this.ctx.storage.get<Data>('device:'+id);
      if(!info?.capabilities?.includes('cua_dsh_v1'))return;
      try{await this.rpc(id,'computer.cua_close',{scope},false,AbortSignal.timeout(10_000));}
      catch{ /* On reconnect the device presents its remaining scopes for reconciliation. */ }
    }));
  }

  private async reconcileDesktop(device:string):Promise<void>{
    const {scopes}=await this.rpc(device,'computer.cua_scopes',{},false,AbortSignal.timeout(10_000));
    for(const scope of scopes){
      try{
        const actor=await this.identity(scope.account,scope.epoch);
        await this.accounts.assertAccess(actor,device);
        if(!scope.chat)continue;
        const chat=await this.ctx.storage.get<Data>('chat:'+scope.chat);
        if(chat?.device===device&&chat.writer===scope.writer)continue;
      }catch(error){
        if(!['account_unavailable','device_forbidden'].includes((error as Data).code))throw error;
      }
      await this.closeDesktop(scope,device);
    }
  }

  /** Stop device-local jobs on lost human authorization; idle devices need no broadcast. */
  private async stopHumanFileJobs(account:string,device?:string):Promise<void>{
    const prefix='human-file-worker:'+account+':';
    const keys=device?[prefix+device]:[...(await this.ctx.storage.list({prefix})).keys()];
    await Promise.all(keys.map(async key=>{
      if(device&&!await this.ctx.storage.get(key))return;
      const id=key.slice(prefix.length);
      if(this.transport.socket(id)){
        const signal=AbortSignal.timeout(5_000);
        try{await this.rpc(id,'bridge.human_files',{action:'revoke_jobs',session:'human-files:'+account},false,signal);}
        catch{ /* Disconnected work cannot renew its device-side lease. */ }
      }
      await this.ctx.storage.delete(key);
    }));
  }

  // Called inside the serialized socket writer. Never wait here for changes queued behind this send.
  private async checkDesktopDispatch(device:string):Promise<void>{
    const current=await this.ctx.storage.get<Data>('device:'+device);
    requireDesktopEnabled(current);
    if(this.accessUpdates.has(device))throw Object.assign(new Error('电脑权限正在更新'),{code:'access_changed'});
  }

  async rpc(device:string,method:string,params:Data,confirmed:boolean,signal:AbortSignal,receipt?:Data,
    deadline?:number,beforeSend?:()=>Promise<void>):Promise<any> {
    if((method==='computer.module_tools'||method==='computer.module_call') && params.module==='cua' ||
        method==='computer.tool_prepare' && params.params?.module==='cua'){
      const validate=beforeSend;
      beforeSend=async()=>{
        await validate?.();
        await this.checkDesktopDispatch(device);
      };
    }
    const result=await this.transport.rpc(device,method,params,confirmed,signal,receipt,deadline,beforeSend);
    if(result?._cua_ended){
      await this.approvals.endDesktopQuestions(device,result._cua_ended);
      delete result._cua_ended;
    }
    return result;
  }
  private async send(ws:DeviceSocket,value:Data):Promise<void> {
    this.transport.control(ws,value);
  }

  async webSocketMessage(ws: DeviceSocket, message: string | ArrayBuffer): Promise<void> {
    if(!this.sourceFence)return this.businessSocketMessage(ws,message);
    if(await this.sourceFence.state())return;
    // A draining source must still receive results for earlier RPCs. New
    // device business (hello/updates/terminal input) waits for the target.
    if(this.migrationClosing)return this.drainMigrationSocket(ws,message);
    this.activeBusiness++;
    try{await this.businessSocketMessage(ws,message);}
    finally{this.activeBusiness--;}
  }

  async drainMigrationSocket(ws:DeviceSocket,message:string|ArrayBuffer){
    if(await this.sourceFence?.state())return;
      const attachment=ws.deserializeAttachment() as Data;
      if(!attachment?.device_id||attachment.kind==='terminal'||attachment.kind==='chat')return;
      if(typeof message!=='string'&&message.byteLength>MAX_DEVICE_WIRE_BYTES)return;
      await this.trackMigrationBusiness(this.transport.message(ws,typeof message==='string'?message:new TextDecoder().decode(message)));
      return;
    }

  private async businessSocketMessage(ws: DeviceSocket, message: string | ArrayBuffer): Promise<void> {
    if(!await this.migrationAllowed('devices'))return;
    const remote=await this.migrationAllowed('remote');
    if((ws.deserializeAttachment() as Data)?.kind==='terminal'&&!remote)return;
    if((ws.deserializeAttachment() as Data)?.kind==='terminal')return this.terminals.message(ws,message);
    if(typeof message!=='string'&&message.byteLength>MAX_DEVICE_WIRE_BYTES){this.transport.invalidate(ws,'wire_message_too_large');return;}
    if((ws.deserializeAttachment() as Data)?.kind==='chat') {
      ws.close(1008,'Chat notifications are receive-only');return;
    }
    const value=await this.transport.message(ws,typeof message==='string'?message:new TextDecoder().decode(message));
    if(!value) return;
    if(!remote&&value.type!=='hello')return;
    const device=(ws.deserializeAttachment() as Data).device_id;
    if (value.type === "hello") {
      const {lock_mode:status,...info}=value.info;
      const record=await this.ctx.storage.transaction(async tx=>{
        const current=await tx.get<Data>('device:'+device);
        if(!current)return;
        const next={...current,...info,id:device,key_hash:current.key_hash,cua_enabled:info.cua_enabled??null,
          access:current.access,access_applied:info.access_revision,lock_mode_status:status};
        const comparable=(row:Data)=>JSON.stringify(canonical({...row,last_seen:undefined,
          lock_mode_status:row.lock_mode_status&&{...row.lock_mode_status,checked_at:undefined}}));
        if(comparable(current)!==comparable(next))await tx.put('device:'+device,{...next,last_seen:Date.now()});
        return current;
      });
      if(status?.checked_at)this.powerChecks.set(device,status.checked_at);
      else this.powerChecks.delete(device);
      this.transport.ready(ws,info);
      if(!remote){const state=ws.deserializeAttachment() as Data;ws.serializeAttachment({...state,deferredHello:true});return;}
      await this.finishDeviceHello(ws,info,status,record);
    } else if (value.type==='terminal_event'){
      if(this.transport.socket(device)===ws)this.terminals.event(device,value);
    } else if (value.type === 'update_status') {
      await this.updates.report(device,value.jobs);
    } else if (value.type === "power_status") {
      await this.powerStatus(device,value.status);
    } else if (value.type === "human") {
      // Human approval is obtained by the MCP handler before forwarding this action.
      await this.send(ws, {type: "human_response", id: value.id, accepted: false});
    }
  }

  private async finishDeviceHello(ws:DeviceSocket,info:Data,status:Data|undefined,record:Data|undefined){
    const state=ws.deserializeAttachment() as Data;
    if(this.transport.socket(state.device_id)!==ws)return;
    if(state.deferredHello)ws.serializeAttachment({...state,deferredHello:false});
    const device=state.device_id;
    const power=record?.lock_mode || {enabled:true,revision:0};
      if(status && (!status.applied || status.revision!==power.revision || status.enabled!==power.enabled))
        void this.trackMigrationBusiness(this.syncPower(device,new AbortController().signal));
      if(info.capabilities?.includes('human_terminal_v1'))await this.terminals.reconnect(device);
      if(info.cua_active&&info.capabilities?.includes('cua_dsh_v1')){
        if(!desktopAccess({...record,access_applied:info.access_revision})||info.cua_enabled===false)
          await this.closeDesktop({},device);
        else await this.reconcileDesktop(device);
      }
      void this.trackMigrationBusiness(this.approvals.flush(device));
      if(info.capabilities?.includes('updates_v1')) void this.trackMigrationBusiness(this.updates.connected(device));
      // A matching revision proves local application, not current filesystem validation.
      if(record?.access && (record.access.revision!==info.access_revision ||
        record.access.workspaces?.length || record.access_error)) {
        void this.trackMigrationBusiness(this.rpc(device,'computer.configure',{access:record.access},false,new AbortController().signal)
          .then(reply=>this.ctx.storage.transaction(async tx=>{
            const latest=await tx.get<Data>('device:'+device);
            if(!latest||latest.access.revision!==reply.revision)return;
            const access={...reply.access,...(latest.access.tool_permissions?{tool_permissions:latest.access.tool_permissions}:{})};
            if(latest.access_applied===reply.revision&&!latest.access_error&&
              JSON.stringify(canonical(latest.access))===JSON.stringify(canonical(access)))return;
            await tx.put('device:'+device,{...latest,access,access_applied:reply.revision,access_error:''});
          }))
          .catch(error=>this.ctx.storage.transaction(async tx=>{
            const latest=await tx.get<Data>('device:'+device);
            if(latest?.access?.revision===record.access.revision&&latest?.access_error!==error.message)
              await tx.put('device:'+device,{...latest,access_error:error.message});
          })));
      }
  }

  async webSocketClose(ws: DeviceSocket, code: number, reason: string,allowBusiness=true): Promise<void> {
    const permitBusiness=allowBusiness&&(!this.sourceFence||!await this.migrationSourceUnavailable())&&await this.migrationAllowed('remote');
    const state=ws.deserializeAttachment() as Data;
    if(state?.kind==='terminal'){if(permitBusiness)this.terminals.detached(ws);return;}
    if(state?.kind==='chat')return;
    if(state?.device_id&&!this.transport.socket(state.device_id)){
      this.powerChecks.delete(state.device_id);
      if(permitBusiness)this.terminals.disconnected(state.device_id);
    }
    this.latency.clear(ws);
    this.transport.close(ws);
  }
  async webSocketError(ws: DeviceSocket,allowBusiness=true): Promise<void> {await this.webSocketClose(ws, 1011, "Device transport error",allowBusiness);}

  async alarm(): Promise<void> {
    if(!this.sourceFence)return this.businessAlarm();
    if(await this.migrationSourceUnavailable() || this.migrationClosing)return;
    this.activeBusiness++;
    try{await this.businessAlarm();}
    finally{this.activeBusiness--;}
  }

  private async businessAlarm(): Promise<void> {
    if(!await this.migrationAllowed('chat'))return;
    if(!await this.migrationAllowed('remote'))return this.chats.stagedAlarm();
    const due=await this.scheduler.fired();
    await this.expireChatSockets();
    if(due.has('human-terminal'))await this.terminals.recheck();
    await this.chats.alarm();
    await this.approvals.expire();
    await this.fileTransfers.cleanup();
    let next=Infinity;
    for (const prefix of ["pair:", "human:", "download:"]) {
      for (const [key, value] of await this.ctx.storage.list<Data>({prefix})) {
        const now = prefix === "pair:" ? Date.now() / 1000 : Date.now();
        if (value.expires_at <= now) {
          await this.ctx.storage.delete(key);
          if (value.code) await this.ctx.storage.delete("code:" + value.code);
        }else if(value.expires_at)next=Math.min(next,prefix==='pair:'?value.expires_at*1000:value.expires_at);
      }
    }
    for(const prefix of ['command-approval:','command-form:'])for(const value of (await this.ctx.storage.list<Data>({prefix})).values())
      next=Math.min(next,value.expires_at+86400_000+1,
        prefix==='command-approval:' && value.state==='pending' && value.expires_at>Date.now()?value.expires_at:Infinity);
    if(next<Infinity)await this.scheduler.schedule('maintenance',next);
  }
}
