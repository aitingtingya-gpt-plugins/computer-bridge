import {Agent as HttpAgent,request as http} from 'node:http';
import {Agent as HttpsAgent,request as https} from 'node:https';
import {createRequire} from 'node:module';
import {Readable} from 'node:stream';

const require = createRequire(import.meta.url);
const reserved = new Set(['host','connection','keep-alive','proxy-authenticate',
  'proxy-authorization','te','trailer','transfer-encoding','upgrade','forwarded','x-real-ip']);
const clean = (headers, ws = false) => {
  const extra = new Set(String(headers.connection ?? '').toLowerCase().split(',').map(v => v.trim()));
  return Object.fromEntries(Object.entries(headers).filter(([name, value]) => {
    const key = name.toLowerCase();
    return value !== undefined && !reserved.has(key) && !extra.has(key) &&
      !key.startsWith('x-bridge-pilot-') && !key.startsWith('x-forwarded-') &&
      key!=='x-bridge-device-rebind' &&
      !(ws && key.startsWith('sec-websocket-'));
  }));
};
function publicUrl(value) {
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\#\s]/.test(value)) return null;
  const raw = value.split('?')[0];
  let decoded;
  try { decoded = decodeURIComponent(raw); } catch { return null; }
  if (/%[\da-f]{2}/i.test(decoded) || /[\\\x00-\x20]/.test(decoded) ||
      /%2f/i.test(raw) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(decoded) ||
      /^\/(?:internal-|__bridge_failover)/i.test(decoded)) return null;
  return new URL(value, 'http://ingress.invalid');
}
const status = (res, code, label) => {
  res.writeHead(code, {'Content-Type':'application/json','Cache-Control':'no-store',
    ...(code === 503 ? {'Retry-After':'1'} : {})});
  res.end(JSON.stringify({code:label}));
};

export function createStableIngress({
  authorize, classify, gate, route, fastPause, mayAttach, initialProgress, pausedResponse, httpFetch, initialProvider = null,
  WebSocket = require('ws').WebSocket, WebSocketServer = require('ws').WebSocketServer,
  maxPayload = 16 * 1024 * 1024, rebindDeviceSockets = false
}) {
  if (![authorize, classify, gate, route].every(fn => typeof fn === 'function')) {
    throw new TypeError('stable ingress requires authorize, classify, gate and route');
  }
  const wsAgents=process.env.NODE_USE_ENV_PROXY==='1'?{
    'ws:':new HttpAgent({proxyEnv:process.env}), 'wss:':new HttpsAgent({proxyEnv:process.env})
  }:null;
  const server = new WebSocketServer({noServer:true, maxPayload, perMessageDeflate:false});
  const rebindPath=request=>rebindDeviceSockets&&request.url?.split('?')[0]==='/device/connect'&&
    request.headers['x-bridge-device-rebind']==='1';
  server.on('headers',(headers,request)=>{
    if(rebindPath(request))headers.push('X-Bridge-Device-Rebind: 1');
  });
  const clients = new Set();
  const requests = new Set();
  let provider = initialProvider;
  let generation = 0;
  let closed = false;

  const canPass = context => {
    try {
      const permission = classify(context);
      return !!permission?.module && !!permission.operation && gate(permission, context) === true;
    } catch { return false; }
  };
  const upstreamFor = (context, ws) => {
    if (provider === null || closed) return null;
    const config = route({provider,context});
    if (!config) return null;
    const {origin,headers,handshakeTimeout,omitClientCredentials} = typeof config === 'string' ? {origin:config} : config;
    const url = new URL(origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    url.pathname = context.url.pathname;
    url.search = context.url.search;
    url.hash = '';
    if (ws) url.protocol = url.protocol === 'http:' ? 'ws:' : 'wss:';
    const forwarded={...context.headers};
    if(omitClientCredentials){delete forwarded.authorization;delete forwarded.cookie;}
    return {url,headers:{...forwarded,...headers},handshakeTimeout};
  };
  const envelope = (socket, body) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(body), {binary:false});
  };
  const reject = (session, code) => envelope(session.client, {type:'bridge.failover.rejected',code});

  const canAttach = context => {
    try { return !mayAttach || mayAttach(context) === true; } catch { return false; }
  };

  const paused=(res,context)=>{
    const body=pausedResponse?.(context);
    if(!body)return status(res,503,'MODULE_PAUSED');
    res.writeHead(503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Retry-After':'1'});
    res.end(JSON.stringify(body));
  };

  function attach(session) {
    if (session.backend || session.client.readyState !== WebSocket.OPEN) return;
    const context = {...session.context, provider};
    if (!canAttach(context)) return;
    let target;
    try { target = upstreamFor(context, true); } catch { return; }
    if (!target) return;
    let backend;
    try {
      const options = {agent:wsAgents?.[target.url.protocol],headers:target.headers, maxPayload, perMessageDeflate:false, handshakeTimeout:target.handshakeTimeout??10_000};
      backend = session.client.protocol ? new WebSocket(target.url, session.client.protocol, options)
        : new WebSocket(target.url, options);
    } catch { return; }
    session.backend = backend;
    let handshake;
    backend.once('open',()=>{
      if(session.pendingHello?.backend===backend&&session.backend===backend){
        const {data}=session.pendingHello;session.pendingHello=null;
        if(canPass({...session.context,kind:'ws-in',provider,data,isBinary:false}))backend.send(data,{binary:false});
      }
      if(session.rebind&&session.backend===backend){
        envelope(session.client,{type:'bridge.failover.device-ready'});
        handshake=setTimeout(()=>{
          if(session.backend===backend)session.client.close(1011,'Device initialization timed out');
        },10_000);
        handshake.unref();
      }
    });
    const clear = () => {
      clearTimeout(handshake);
      if(session.pendingHello?.backend===backend)session.pendingHello=null;
      if (session.backend !== backend) return;
      session.backend = null;
    };
    // A subscribed chat socket is receive-only. Without a close the browser
    // would keep waiting on a dead upstream until another cutover.
    const chatSocket=context.url.pathname==='/chat/live';
    const disconnected=code=>{
      if(session.backend===backend){
        if(session.rebind)session.client.close(1011,'Device origin transport unavailable');
        else if(chatSocket)session.client.close(code===1012?1012:1011,'Reconnect chat');
      }
      clear();
    };
    backend.on('error',()=>disconnected(1011));
    const deny = code => {
      if (session.backend !== backend) return;
      clear();
      session.client.close(code,'Upstream authorization rejected');
    };
    backend.on('unexpected-response', (_request,response) => {
      const code = ({401:4401,403:4403,404:4404})[response.statusCode];
      if (code) deny(code);
      else disconnected(code);
      response.destroy();
      backend.terminate();
    });
    backend.on('close', code => {
      clearTimeout(handshake);
      if ([1008,4401,4403,4404].includes(code)) deny(code);
      else disconnected(code);
    });
    backend.on('message', (data, isBinary) => {
      if (session.backend !== backend || session.client.readyState !== WebSocket.OPEN) return;
      if (!canPass({...session.context,kind:'ws-out',provider,data,isBinary})) return;
      if (!isBinary) {
        try {
          const frame=JSON.parse(data.toString()),type=frame?.type;
          // Only the sync signal from the current chat origin may cross this
          // boundary. Migration and routing messages belong to the controller.
          if(chatSocket&&type==='bridge.failover.progress'&&frame.progress?.stage==='sync')
            return envelope(session.client,{type,progress:{stage:'sync'}});
          if (type?.startsWith('bridge.failover.')) return;
          if(type==='hello_ack'&&session.rebind)clearTimeout(handshake);
        } catch { /* An upstream business frame need not be JSON. */ }
      }
      session.client.send(data, {binary:isBinary});
    });
  }

  async function handleUpgrade(request, socket, head) {
    const bad = code => {
      if (!socket.destroyed) socket.end('HTTP/1.1 '+code+' Upgrade Rejected\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    };
    socket.on('error', () => socket.destroy());
    const url = publicUrl(request.url);
    if (!url || request.headers.upgrade?.toLowerCase() !== 'websocket') return bad(400);
    socket.pause();
    const context = {kind:'upgrade', url, request, headers:clean(request.headers,true)};
    let principal;
    try { principal = await authorize(context); } catch { return bad(503); }
    if (typeof principal?.scope !== 'string' || !principal.scope) return bad(401);
    if (closed || socket.destroyed) return bad(503);
    // Admission is independent of module readiness. The authorizer must authorize the path
    // and classify the socket scope without depending on the replaceable upstream.
    server.handleUpgrade(request, socket, head, client => {
      const session = {client,context:{...context,principal},backend:null,rebind:rebindPath(request)};
      clients.add(session);
      client.on('error', () => client.terminate());
      client.on('close', () => {
        clients.delete(session);
        session.backend?.terminate();
      });
      client.on('message', (data,isBinary) => {
        const current = {...session.context,kind:'ws-in',provider,data,isBinary};
        if (!canPass(current)) return reject(session,'MODULE_PAUSED');
        if (session.backend?.readyState !== WebSocket.OPEN) {
          attach(session);
          // An old Agent sends its hello immediately after the client-side upgrade.
          // Hold only this handshake, once, tied to this exact pending origin socket.
          if(!session.rebind&&!isBinary&&!session.pendingHello&&context.url.pathname==='/device/connect'&&
              session.backend?.readyState===WebSocket.CONNECTING){
            let hello;try{hello=JSON.parse(data.toString());}catch{}
            if(hello?.type==='hello'){session.pendingHello={backend:session.backend,data};return;}
          }
          return reject(session,'UPSTREAM_UNAVAILABLE');
        }
        session.backend.send(data,{binary:isBinary});
      });
      if(initialProgress){
        let progress;
        try{progress=initialProgress(session.context);}catch{/* no unauthorized fallback */}
        if(progress)envelope(client,{type:'bridge.failover.progress',progress});
      }
      attach(session);
      socket.resume();
    });
  }

  async function handleHttp(request,res) {
    const url = publicUrl(request.url);
    if (!url) return status(res,400,'INVALID_PATH');
    const context = {kind:'http',url,request,headers:clean(request.headers)};
    let principal;
    let target;
    let activeGeneration;
    try {
      if (closed) return status(res,503,'UPSTREAM_UNAVAILABLE');
      if (fastPause?.({...context,provider}) === true) return paused(res,context);
      activeGeneration = generation;
      principal = await authorize(context);
      if (res.destroyed) return;
      if (typeof principal?.scope !== 'string' || !principal.scope) return status(res,401,'UNAUTHORIZED');
      if (activeGeneration !== generation ||
          !canPass({...context,principal,provider})) return paused(res,context);
      target = upstreamFor({...context,principal,provider},false);
    } catch { return status(res,503,'UPSTREAM_UNAVAILABLE'); }
    if (!target) return status(res,503,'UPSTREAM_UNAVAILABLE');
    if(httpFetch&&target.url.protocol==='https:'){
      const abort=new AbortController();
      const upstream={destroy:()=>abort.abort()};
      requests.add(upstream);
      const release=()=>requests.delete(upstream);
      res.once('close',()=>{if(!res.writableEnded)upstream.destroy();release();});
      request.once('error',upstream.destroy);
      try{
        const body=['GET','HEAD'].includes(request.method)?undefined:Readable.toWeb(request);
        const response=await httpFetch(target.url,{method:request.method,headers:target.headers,body,
          ...(body?{duplex:'half'}:{}),redirect:'manual',signal:abort.signal});
        if(activeGeneration!==generation||closed||res.destroyed){
          await response.body?.cancel();return res.destroy();
        }
        const headers=clean(Object.fromEntries(response.headers));
        delete headers['content-length'];delete headers['content-encoding'];
        const cookies=response.headers.getSetCookie();if(cookies.length)headers['set-cookie']=cookies;
        res.writeHead(response.status,headers);
        if(response.body)Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res);
        else res.end();
      }catch{
        if(res.destroyed)return;
        if(res.headersSent)res.destroy();
        else status(res,503,'UPSTREAM_UNAVAILABLE');
      }
      return;
    }
    const upstream = (target.url.protocol === 'https:' ? https : http)(target.url,
      {method:request.method,headers:target.headers});
    requests.add(upstream);
    upstream.on('response', response => {
      res.writeHead(response.statusCode,clean(response.headers));
      response.on('error',() => res.destroy());
      response.pipe(res);
    });
    upstream.on('error',() => {
      if (res.headersSent) res.destroy();
      else if (!res.destroyed) status(res,503,'UPSTREAM_UNAVAILABLE');
    });
    upstream.on('close',() => requests.delete(upstream));
    res.on('close',() => { if (!res.writableEnded) upstream.destroy(); });
    request.on('error',() => upstream.destroy());
    request.pipe(upstream);
  }

  return {
    handleHttp,handleUpgrade,
    refreshSockets() {
      if (closed) return;
      // Completing a gate can establish a deferred subscription. Existing origin
      // transports are retired only by replaceUpstream after source drain/fence.
      for (const session of clients) attach(session);
    },
    replaceUpstream(next) {
      if (closed) return;
      ++generation;
      provider = next;
      for (const request of requests) request.destroy();
      for (const session of clients) {
        const old = session.backend;
        session.backend = null;session.pendingHello=null;
        if(session.rebind)envelope(session.client,{type:'bridge.failover.device-paused'});
        old?.terminate();
        attach(session);
      }
    },
    broadcastProgress(scope,payload) {
      if (typeof scope !== 'string' || !scope) throw new TypeError('progress requires an explicit scope');
      for (const {client,context} of clients) {
        if (context.principal.scope === scope) envelope(client,{type:'bridge.failover.progress',progress:payload});
      }
    },
    close() {
      closed = true;
      ++generation;
      for (const request of requests) request.destroy();
      for (const session of clients) {
        session.backend?.terminate();
        session.client.terminate();
      }
      for(const agent of Object.values(wsAgents??{}))agent.destroy();
      server.close();
    }
  };
}
