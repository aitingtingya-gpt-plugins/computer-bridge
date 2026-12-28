import {DurableObject} from "cloudflare:workers";
import {ComputerHubCore} from "./hub";
import {json, type Env} from "./types";
import type {DeviceSocket,Store,KeyStore,ListOptions} from "./runtime";
import {cloudflareWebhookFetch} from './webhook';
import {createSharedHubReplication} from '../failover/shared-hub-replication';

function keyStore(storage:DurableObjectStorage|DurableObjectTransaction):KeyStore{
  return {get:storage.get.bind(storage),put:storage.put.bind(storage),delete:storage.delete.bind(storage),
    requestAlarm:async time=>{
      const current=await storage.getAlarm();
      if(current!==null&&current<=time)return false;
      await storage.setAlarm(time);return true;
    },
    list:<T>(options:ListOptions)=>{
      const {endBefore,...rest}=options;
      return storage.list<T>({...rest,...(endBefore?{end:endBefore}:{})});
    }};
}
function durableStore(storage:DurableObjectStorage){
  const native=new WeakMap<KeyStore,DurableObjectStorage|DurableObjectTransaction>();
  const wrap=(s:DurableObjectStorage|DurableObjectTransaction)=>{
    const keys=keyStore(s);
    native.set(keys,s);
    return keys;
  };
  const store:Store={...wrap(storage),setAlarm:time=>storage.transaction(async tx=>{await wrap(tx).requestAlarm!(time);}),
    transaction:body=>storage.transaction(tx=>body(wrap(tx)))};
  return {store,readNativeAlarm:(tx:KeyStore)=>native.get(tx)!.getAlarm()};
}

/** Cloudflare is one runtime adapter; the service core is shared with ordinary Node.js. */
export class ComputerHub extends DurableObject<Env> {
  protected readonly core: ComputerHubCore;
  private readonly replication?:ReturnType<typeof createSharedHubReplication>;
  constructor(ctx: DurableObjectState, env: Env, source?:{waitUntil(work:Promise<unknown>):void}) {
    super(ctx, env);
    const {store:storage,readNativeAlarm}=durableStore(ctx.storage);
    if(!source&&env.BRIDGE_SHARED_HUB_REPLICATION==='1'){
      if(!env.BRIDGE_SHARED_HUB_REPLICATION_TOKEN||env.BRIDGE_SHARED_HUB_REPLICATION_TOKEN.length<32||
          env.BRIDGE_SHARED_HUB_REPLICATION_TOKEN===env.BRIDGE_SECRET)throw Error('shared replication requires independent control credentials');
      this.replication=createSharedHubReplication(storage,{readNativeAlarm});
    }
    this.core = new ComputerHubCore({storage:this.replication?.applicationStore??storage,
      ...(source?{migrationSourceStore:storage}:{}),
      waitUntil:source?work=>source.waitUntil(work):work=>ctx.waitUntil(work),
      acceptWebSocket: (socket, tags) => ctx.acceptWebSocket(socket as WebSocket, tags),
      getWebSockets: tag => ctx.getWebSockets(tag).filter(socket=>socket.readyState===WebSocket.OPEN),
      equal: (a, b) => crypto.subtle.timingSafeEqual(a, b)}, {...env,RUNTIME:'cloudflare',webhookFetch:cloudflareWebhookFetch,
        updateServer:env.UPDATER?async body=>{
          const response=await env.UPDATER!.fetch('https://update/',{method:'POST',body:JSON.stringify(body)});
          const result=await response.json<Record<string,any>>();
          if(!response.ok)throw new Error(result.error);return result;
        }:undefined});
    if(!source)ctx.waitUntil(this.core.start().catch(error=>console.error("chat_start",error.name)));
  }

  async fetch(request: Request): Promise<Response> {
    const replication=await this.replication?.fetch(request,{token:this.env.BRIDGE_SHARED_HUB_REPLICATION_TOKEN,bridgeSecret:this.env.BRIDGE_SECRET});
    if(replication)return replication;
    const url = new URL(request.url);
    if(url.pathname==='/manage/terminal/live'){
      if(this.core.draining)return json({error:'服务正在切换'},503);
      const identity=JSON.parse(decodeURIComponent(request.headers.get('x-computer-bridge-terminal')!));
      const pair=new WebSocketPair();
      try{await this.core.terminals.accept(pair[1],identity);}catch(error){return json({error:(error as Error).message},403);}
      return new Response(null,{status:101,webSocket:pair[0]});
    }
    if(url.pathname==='/chat/live') {
      const identity=JSON.parse(request.headers.get('x-computer-bridge-chat')!);
      const pair=new WebSocketPair();
      await this.core.acceptChat(pair[1],identity);
      return new Response(null,{status:101,webSocket:pair[0]});
    }
    if (url.pathname !== "/device/connect") return this.core.fetch(request);
    const id = url.searchParams.get("id")!;
    const key = request.headers.get("authorization")?.replace(/^Bearer /, "") || "";
    if (!await this.core.authorizeDevice(id, key)) return json({error: "device_unauthorized"}, 401);
    const pair = new WebSocketPair();
    await this.core.acceptDevice(pair[1], id);
    return new Response(null, {status: 101, webSocket: pair[0]});
  }
  webSocketMessage(socket: DeviceSocket, message: string | ArrayBuffer) {return this.core.webSocketMessage(socket, message);}
  webSocketClose(socket: DeviceSocket, code: number, reason: string) {
    (socket as WebSocket).close();
    return this.core.webSocketClose(socket, code, reason);
  }
  webSocketError(socket: DeviceSocket) {return this.core.webSocketError(socket);}
  alarm() {return this.core.alarm();}
}
