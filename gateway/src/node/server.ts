import {clusterSessionSigner} from '../../failover/cluster-session-signer';
import {clusterSessionSignerRecord} from '../../failover/bridge-snapshot-partition.mjs';
import {staticPreview} from './preview_static';
import {pathToFileURL} from "node:url";
import {installModules,type GatewayModule} from "../modules";
import {VERSION} from '../releases';
import {createServer} from "node:http";
import {mkdirSync,statfsSync} from "node:fs";
import {resolve} from "node:path";
import {timingSafeEqual} from "node:crypto";
import {Readable} from "node:stream";
import {pipeline} from "node:stream/promises";
import {WebSocketServer, WebSocket} from "ws";
import {ComputerHubCore} from "../hub";
import {serveApplication,authorizeChatLive,authorizeTerminalLive} from "../application";
import {Database, SQLiteStore, OAuthKV} from "./storage";
import {chatBlobs} from './chat_blobs';
import {nodeWebhookFetch} from './webhook';
import {MAX_DEVICE_WIRE_BYTES} from '../transport';
import type {ApplicationEnv, DeviceSocket} from "../runtime";
import {withAtomicBridgeJournal} from '../../failover/bridge-atomic-journal';
import {cowReplicaSnapshot} from '../../failover/cow-replica-snapshot';
import {JOURNAL_HEAD,JOURNAL_ROOT} from '../../failover/bridge-atomic-journal';
import {generationStore,hasPagedReplica,isPagedReplicaControlKey} from '../../failover/paged-replica-snapshot';
import {businessReplica} from '../../failover/bridge-business-replica';
import {openNodeStages,isNodeStageKey} from './staged';
import {consistentOAuthKV} from '../../failover/bridge-oauth-store';
import {adoptLegacyStorage,assertStorageMode} from './storage_migration';
import {isWorkbenchNavigation} from '../workbench_reconnect';
import {pageModule,anonymousNotice,socketModule,routePath,progressPath,publicProgress,waitingResponse} from '../staged-availability';

const modulePaths:string[]=JSON.parse(process.env.BRIDGE_MODULE_PATHS || '[]');
const modules:GatewayModule[]=[];
for(const path of modulePaths) modules.push((await import(pathToFileURL(resolve(path)).href)).default);
installModules(modules);

const publicUrl = new URL(process.env.PUBLIC_URL!).origin;
const secret = process.env.BRIDGE_SECRET!;
if (!secret || secret.length < 6) throw new Error("请在 .env 设置至少 6 位的 BRIDGE_SECRET 初始管理员密码。");
const data = resolve(process.env.DATA_DIR || "data");
mkdirSync(data,{recursive:true});
const db = new Database(resolve(data,"bridge.sqlite3"));
const rawStorage = new SQLiteStore(db);
const replicaRole=process.env.BRIDGE_BUSINESS_REPLICA_ROLE;
const replicaToken=process.env.BRIDGE_REPLICA_TOKEN??process.env.BRIDGE_UPDATER_TOKEN;
if(replicaRole!==undefined&&(!['active','standby'].includes(replicaRole)||!replicaToken))
  throw new Error('business replica mode requires explicit role and control credentials');
const stageRole=process.env.BRIDGE_STAGE_ROLE;
const stageToken=process.env.BRIDGE_STAGE_TOKEN;
const stageEpoch=Number(process.env.BRIDGE_STAGE_EPOCH);
if(stageRole!==undefined&&(!['source','replica'].includes(stageRole)||!stageToken||
   !/^(0|[1-9]\d{0,13})$/.test(process.env.BRIDGE_STAGE_EPOCH||'')))
  throw Error('Node staging requires explicit role, epoch and control credentials');
const managedMode=Boolean(replicaRole||stageRole);
assertStorageMode(db,managedMode);
if(managedMode)db.sql.exec('PRAGMA locking_mode=EXCLUSIVE; BEGIN EXCLUSIVE; COMMIT;');
const paged=process.env.BRIDGE_PAGED_SNAPSHOTS==='1';
if(paged&&!replicaRole)throw Error('paged snapshots require business replication');
if(!paged&&await hasPagedReplica(rawStorage))throw Error('paged snapshot data requires its enabled storage adapter');
const generation=paged?generationStore(rawStorage,{rootKey:key=>isNodeStageKey(key)||key==='runtime:alarm'}):null;
const logicalStorage=generation?.store??rawStorage;
const signerBox=clusterSessionSigner(process.env.BRIDGE_CLUSTER_WRAP_KEY,publicUrl);
if((process.env.BRIDGE_REQUIRE_CLUSTER_SIGNER==='1'||process.env.BRIDGE_CLUSTER_WRAP_KEY)&&!signerBox)
  throw Error('invalid cluster signer wrap key');
const verifySigner=async()=>{
  const record=await logicalStorage.get(clusterSessionSignerRecord);
  if((record||signerBox)&&(!signerBox||await signerBox.open(record)!==secret))throw Error('cluster session signer does not match');
};
const nodeStage=stageRole?await openNodeStages(logicalStorage,stageRole as 'source'|'replica',stageEpoch,verifySigner):undefined;
const cow=generation?cowReplicaSnapshot(logicalStorage,{
  business:key=>!isNodeStageKey(key)&&key!=='runtime:alarm'&&!isPagedReplicaControlKey(key)&&!key.startsWith(JOURNAL_ROOT),
  watermark:async tx=>await tx.get<number>(JOURNAL_HEAD)??0,
  alarm:async tx=>{
    const role=nodeStage?await nodeStage.roleIn(tx):replicaRole;
    if(nodeStage?.sealedAlarm()!==undefined)return nodeStage.sealedAlarm()!;
     return await tx.get<number>(role==='standby'?JOURNAL_ROOT+'replica-alarm':'runtime:alarm')??null;
  },
}):null;
const replicationStorage=cow?.captureStore??logicalStorage;
const business=replicaRole?businessReplica(replicationStorage, {
  ...(generation?{paged:{raw:rawStorage,generation},cow:cow!}:{}),
  role:tx=>nodeStage?nodeStage.roleIn(tx):replicaRole==='active'?'active':'standby',
  readNativeAlarm:async tx=>nodeStage?.sealedAlarm()!==undefined?nodeStage.sealedAlarm()!:await tx.get<number>('runtime:alarm')??null,
  space:()=>{
    const disk=statfsSync(data);
    const size=db.sql.prepare('SELECT page_count*page_size AS bytes FROM pragma_page_count,pragma_page_size').get();
    return {bytes:Number(size!.bytes),free:disk.bavail*disk.bsize};
  },
  release:async(tx,e)=>{
    const gate=await tx.get<{route?:unknown;sync?:unknown}>('runtime:node-staged-gateway');
    if(!nodeStage||e.epoch!==stageEpoch||e.node!==process.env.BRIDGE_NODE_ID||gate?.sync||
        e.role==='standby'&&gate?.route)throw Error('node epoch still needed');
    db.sql.prepare("DELETE FROM kv WHERE namespace='hub' AND key NOT IN ('runtime:node-staged-gateway','runtime:source-writer-fence')").run();
    return true;
  },
  afterRelease:()=>db.run(()=>db.sql.exec('VACUUM; PRAGMA wal_checkpoint(TRUNCATE)')),
  isControlKey:isNodeStageKey
}):undefined;
const managed=Boolean(business||nodeStage);
const storage=managed?withAtomicBridgeJournal(nodeStage?.guard(replicationStorage)??replicationStorage).store:rawStorage;
if(managed)await adoptLegacyStorage(db,storage,data);
if(signerBox&&stageRole==='source'&&nodeStage?.permitsBackground()&&!await storage.get(clusterSessionSignerRecord))
  await storage.put(clusterSessionSignerRecord,await signerBox.seal(secret));
if(nodeStage?.admission().open.includes('accounts'))await verifySigner();

class Socket implements DeviceSocket {
  attachment: unknown;
  constructor(readonly ws: WebSocket, readonly tags: string[] = []) {}
  send(value: string): void {this.ws.send(value);}
  close(code: number, reason: string): void {this.ws.close(code,reason);}
  serializeAttachment(value: unknown): void {this.attachment = value;}
  deserializeAttachment(): unknown {return this.attachment;}
}
const sockets = new Set<Socket>();
const updateServer=process.env.BRIDGE_UPDATER_URL?async(value:Record<string,any>)=>{
  const response=await fetch(process.env.BRIDGE_UPDATER_URL!,{method:'POST',headers:{
    Authorization:'Bearer '+process.env.BRIDGE_UPDATER_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(value)});
  const result=await response.json() as Record<string,any>;
  if(!response.ok)throw new Error(result.error);return result;
}:undefined;
const serviceSettings={PUBLIC_URL:publicUrl,BRIDGE_SECRET:secret,RUNTIME:'node' as const,
  GITHUB_RELEASE_TOKEN:process.env.GITHUB_RELEASE_TOKEN,updateServer,
  webhookFetch:nodeWebhookFetch,
  // Fresh managed datasets keep blob bytes and OAuth records in the same journal.
  ...(!managed?{chatBlobs:chatBlobs(data)}:{})};
const core = new ComputerHubCore({storage,...(managed?{migrationSourceStore:logicalStorage}:{}),
  ...(nodeStage?{migrationAdmission:{read:async()=>nodeStage.admission()},waitUntil:(work:Promise<unknown>)=>
    {void nodeStage.observe(work).catch(error=>console.error('migration_work',error.name));}}:{}),
  acceptWebSocket: (socket,tags) => {const s = socket as Socket;s.tags.push(...tags);sockets.add(s);},
  getWebSockets: tag => [...sockets].filter(s => s.tags.includes(tag) && s.ws.readyState === WebSocket.OPEN),
  equal: timingSafeEqual}, serviceSettings);
const canRunBackground=()=>nodeStage?nodeStage.permitsBackground():replicaRole!=='standby';
rawStorage.onAlarm = async()=>{if(canRunBackground())await core.alarm();};
if(canRunBackground()){
  await rawStorage.restoreAlarm();
  const work=core.start();
  void (nodeStage?nodeStage.observe(work):work).catch(error=>console.error("chat_start",error.name));
}
const env: ApplicationEnv = {...serviceSettings,
  OAUTH_KV: (managed?consistentOAuthKV(storage):new OAuthKV(db)) as unknown as KVNamespace, service: request => core.fetch(request)};
const context = {waitUntil: (work: Promise<unknown>) => {void (nodeStage?nodeStage.observe(work):work).catch(console.error);},
  passThroughOnException: () => {}} as unknown as ExecutionContext;

let activePosts=0;
const server = createServer(async (incoming,outgoing) => {
  const path=incoming.url?.split('?')[0];
  if(path?.startsWith('/internal-runtime/stage-')){
    const lhs=Buffer.from(incoming.headers.authorization??'');
    const rhs=Buffer.from('Bearer '+(stageToken??''));
    if(!nodeStage||!stageToken||lhs.length!==rhs.length||!timingSafeEqual(lhs,rhs)){
      outgoing.writeHead(401).end();return;
    }
    try{
      const body=incoming.method==='GET'||incoming.method==='HEAD'?undefined:Readable.toWeb(incoming);
      const request=new Request(new URL(incoming.url!,publicUrl),{method:incoming.method,duplex:'half',body,
        headers:incoming.headers as HeadersInit} as RequestInit);
      const response=await nodeStage.control(request,core);
      outgoing.writeHead(response.status,Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    }catch{outgoing.writeHead(409).end();}
    return;
  }
  if(path?.startsWith('/internal-runtime/business-')){
    const configured=replicaToken;
    const actual=Buffer.from(incoming.headers.authorization??'');
    const expected=Buffer.from('Bearer '+configured);
    if(!business||!configured||actual.length!==expected.length||!timingSafeEqual(actual,expected)){
      outgoing.writeHead(401).end();return;
    }
    if(incoming.method!=='POST'){outgoing.writeHead(405).end();return;}
    try{
      const request=new Request(new URL(path,publicUrl),{method:'POST',duplex:'half',body:Readable.toWeb(incoming)} as RequestInit);
      const response=await business.control(request,path.slice('/internal-runtime/business-'.length));
      outgoing.writeHead(response.status,Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    }catch{outgoing.writeHead(409).end();}
    return;
  }
  if(!nodeStage&&replicaRole==='standby'&&!path?.startsWith('/internal-runtime/')){
    outgoing.writeHead(503).end();return;
  }
  if(incoming.url?.startsWith('/internal-runtime/') && process.env.BRIDGE_UPDATER_TOKEN &&
      incoming.headers.authorization==='Bearer '+process.env.BRIDGE_UPDATER_TOKEN) {
    outgoing.setHeader('Content-Type','application/json');
    if(incoming.url.endsWith('/resume')&&!nodeStage?.sourceDraining())core.draining=false;
    outgoing.end(JSON.stringify(incoming.url.endsWith('/drain')?{ready:activePosts===0 && core.drain()}:
      {version:VERSION,install_id:process.env.BRIDGE_INSTALL_ID}));return;
  }
  if(!['GET','HEAD'].includes(incoming.method!)){
    activePosts++;
    let finished=false;
    const finish=()=>{if(!finished){finished=true;activePosts--;}};
    outgoing.once('finish',finish);outgoing.once('close',finish);
  }
  const abort = new AbortController();
  outgoing.on("close",() => {if (!outgoing.writableEnded) abort.abort();});
  try {
    const headers = new Headers();
    for (const [key,value] of Object.entries(incoming.headers)) {
      for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) headers.append(key,item);
    }
    const body = ["GET","HEAD"].includes(incoming.method!) ? undefined : Readable.toWeb(incoming);
    const request = new Request(new URL(incoming.url!,publicUrl),{
      method:incoming.method,headers,body,duplex:"half",signal:abort.signal} as RequestInit);
    const view=nodeStage?.admission(),revision=nodeStage?.streams.revision;
    const application=async()=>await staticPreview(request) ?? await serveApplication(request,view?{...env,migrationOpen:view.open}:env,context);
    let response:Response;
    if(!nodeStage||!view)response=await application();
    else if(path===progressPath&&request.method==='GET')response=publicProgress(view);
    else if(path===routePath&&request.method==='GET'){
      const route=nodeStage.route(process.env.BRIDGE_NODE_ID);
      response=route?Response.json(route,{headers:{'Cache-Control':'no-store'}}):nodeStage.pendingResponse();
    }else if(!nodeStage.serving()||!view.open.includes('accounts')||pageModule(path!)&&!view.open.includes(pageModule(path!)!))response=waitingResponse(request,view);
    else {
      response=nodeStage.streams.response(revision!,await nodeStage.observe(application()),'服务器状态已改变');
      if(response.status===503&&isWorkbenchNavigation(request))response=waitingResponse(request,nodeStage.admission());
    }
    outgoing.statusCode = response.status;
    for (const [key,value] of response.headers) if (key !== "set-cookie") outgoing.setHeader(key,value);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) outgoing.setHeader("set-cookie",cookies);
    if (response.headers.get('content-type')?.startsWith('text/event-stream')) outgoing.flushHeaders();
    if (response.body) await pipeline(Readable.fromWeb(response.body as any),outgoing);
    else outgoing.end();
  } catch (error) {
    if (abort.signal.aborted) return;
    console.error("http",(error as Error).message);
    if(outgoing.headersSent){outgoing.destroy(error as Error);return;}
    outgoing.writeHead(500,{"Content-Type":"application/json"});
    outgoing.end(JSON.stringify({error:'request_failed'}));
  }
});
server.requestTimeout = 0;
const waitingTransport=new WebSocketServer({noServer:true,clientTracking:false,maxPayload:MAX_DEVICE_WIRE_BYTES});
waitingTransport.on('headers',headers=>headers.push('X-Bridge-Anonymous-Wait: 1'));
const websocket = new WebSocketServer({noServer:true,maxPayload:MAX_DEVICE_WIRE_BYTES});
server.on("upgrade",(request,connection,head) => {
  const path=new URL(request.url!,publicUrl).pathname;
  const allowed=()=>nodeStage?nodeStage.serving()&&nodeStage.admission().open.includes(path==='/chat/live'?'chat':path==='/device/connect'?'devices':'remote'):
    replicaRole!=='standby';
  const module=socketModule(path);
  if(nodeStage&&module&&!allowed()&&(nodeStage.route(process.env.BRIDGE_NODE_ID)||nodeStage.serving())){
    waitingTransport.handleUpgrade(request,connection,head,ws=>{
      const update=()=>{if(ws.readyState!==WebSocket.OPEN)return;
        const view=nodeStage.admission();
        if(view.open.includes(module))ws.close(1012,'Reconnect to authenticate');else ws.send(anonymousNotice(view));};
      nodeStage.waitingSockets.add(update);ws.once('close',()=>nodeStage.waitingSockets.delete(update));
      ws.on('error',()=>ws.terminate());update();
    });return;
  }
  if(!allowed()){connection.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');return;}
  void (async () => {
    const url = new URL(request.url!,publicUrl);
    if(core.draining&&url.pathname==='/manage/terminal/live'){connection.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');return;}
    const id = url.searchParams.get("id") || "";
    const key = request.headers.authorization?.replace(/^Bearer /,"") || "";
    let chatIdentity:Record<string,any>|undefined;
    const terminal=url.pathname==='/manage/terminal/live';
    if(terminal||url.pathname==='/chat/live') {
      const headers=new Headers();
      for(const [name,value] of Object.entries(request.headers))if(value!==undefined)
        headers.set(name,Array.isArray(value)?value.join(','):value);
      const result=await (terminal?authorizeTerminalLive:authorizeChatLive)(new Request(url,{headers}),env);
      if(result instanceof Response) {
        connection.end(`HTTP/1.1 ${result.status} Unauthorized\r\nConnection: close\r\n\r\n`);return;
      }
      chatIdentity=result;
    } else if (url.pathname !== "/device/connect" || !await core.authorizeDevice(id,key)) {
      connection.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");return;
    }
    if(!allowed()){connection.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');return;}
    websocket.handleUpgrade(request,connection,head,ws => {
      const socket = new Socket(ws);
      let messages = terminal?core.terminals.accept(socket,chatIdentity!):chatIdentity?core.acceptChat(socket,chatIdentity):core.acceptDevice(socket,id);
      if(nodeStage)messages=nodeStage.observe(messages);
      messages=messages.catch(error=>{console.error('websocket accept',error.message);socket.close(1008,'Chat access expired');});
      ws.on("message",data => {messages = messages.then(() => nodeStage?.sourceDraining()?
        core.drainMigrationSocket(socket,data.toString()):core.webSocketMessage(socket,data.toString()))
        .catch(error => {console.error("device",error.message);socket.close(1011,"Device transport error");});});
      ws.on("close",(code,reason) => {sockets.delete(socket);void core.webSocketClose(socket,code,reason.toString());});
      ws.on("error",error => {console.error("websocket",error.message);});
    });
  })().catch(error => {console.error("upgrade",error.message);connection.destroy();});
});
server.listen(Number(process.env.PORT || 8787),process.env.HOST || "127.0.0.1",() => {
  console.log(JSON.stringify({service:"computer-bridge",version:VERSION,public_url:publicUrl,
    host:process.env.HOST || "127.0.0.1",port:Number(process.env.PORT || 8787),data,
    install_id:process.env.BRIDGE_INSTALL_ID}));
});
async function stop(): Promise<void> {
  for (const socket of sockets) socket.ws.terminate();
  server.closeAllConnections();server.close();rawStorage.close();await db.close();process.exit(0);
}
process.once("SIGINT",() => {void stop();});
process.once("SIGTERM",() => {void stop();});
