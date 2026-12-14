import {createHash,randomUUID} from 'node:crypto';

const header='mcp-session-id';
const protocol='mcp-protocol-version';
const legacyEnded='MCP session ended; initialize a new connection';
const reply=(status,code)=>Response.json({code},{status,headers:{'cache-control':'no-store'}});
const pending=()=>Response.json({code:'MCP_REBIND_PENDING',requestExecuted:false,
  message:'服务器切换中，MCP 会话尚未接通。请求未执行。'},{status:503,headers:{'cache-control':'no-store'}});
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,256}$/.test(s);
const credential=request=>{
  const value=request.headers.get('authorization');
  return value?.startsWith('Bearer ') && value.length>7
    ? createHash('sha256').update(value).digest('base64url') : null;
};
async function boundedText(message,maxBytes){
  const reader=message.body?.getReader();
  if(!reader)throw new Error('JSON body required');
  let size=0;
  const chunks=[];
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maxBytes){void reader.cancel().catch(()=>{});throw new RangeError('body too large');}
      chunks.push(value);
    }
  }finally{reader.releaseLock();}
  return Buffer.concat(chunks,size).toString('utf8');
}
async function boundedJson(message,maxBytes){return JSON.parse(await boundedText(message,maxBytes));}
async function ended(response){
  if(response.status!==404||!/^text\/plain(?:;|$)/i.test(response.headers.get('content-type')??''))return false;
  try{return await boundedText(response.clone(),128)===legacyEnded;}catch{return false;}
}
function rewritten(request,id){
  const headers=new Headers(request.headers);
  headers.delete(header);
  if(id)headers.set(header,id);
  return new Request(request,{headers});
}
function controlRequest(request,payload,backendId,version,limit){
  const headers=new Headers(request.headers);
  for(const h of [header,protocol,'content-length','content-encoding','last-event-id','mcp-method','mcp-name'])headers.delete(h);
  headers.set('content-type','application/json');
  headers.set('accept','application/json, text/event-stream');
  if(backendId)headers.set(header,backendId);
  if(version)headers.set(protocol,version);
  return new Request(request.url,{method:'POST',headers,body:JSON.stringify(payload),
    signal:AbortSignal.timeout(limit)});
}

/**
 * Dedicated listener-local compatibility layer for legacy MCP logical sessions.
 * Outer progress/readiness gate must run before this layer. The adapter selects
 * an immutable trusted origin connection (same generation => same origin).
 * Pings are limited to idle, authenticated legacy POST sessions. Only the
 * origin's exact session-ended response triggers replacement; no business
 * messages, subscriptions, last-event replay, or a retry of a sent request.
 */
export function createMcpSessionIngress({select,maxSessions=512,idleMs=3600_000,
  initializationBytes=64*1024,handshakeTimeoutMs=8000,upstreamIdleProbeMs=25_000,now=Date.now}){
  if(typeof select!=='function'||!Number.isSafeInteger(maxSessions)||maxSessions<1||
    ![idleMs,initializationBytes,handshakeTimeoutMs].every(n=>Number.isSafeInteger(n)&&n>0)||
    !Number.isSafeInteger(upstreamIdleProbeMs)||upstreamIdleProbeMs<0)
    throw new TypeError('invalid MCP session ingress options');
  const sessions=new Map();
  let initializing=0;
  const reap=()=>{
    const at=now();
    for(const [id,s] of sessions)if(!s.pending&&!s.inFlight&&at-s.lastSeen>=idleMs)sessions.delete(id);
  };
  const current=()=>{
    const route=select();
    return route&&route.generation!=null&&typeof route.forward==='function'?route:null;
  };
  async function prepare(session,route,request){
    if(session.pending?.generation===route.generation)return session.pending.promise;
    if(session.pending)return false;
    const healthyRoute=session.generation===route.generation&&!session.upstreamEnded;
    const probe=healthyRoute&&request.method==='POST'&&!request.headers.has('last-event-id')&&
      upstreamIdleProbeMs>0&&!session.inFlight&&now()-session.lastSeen>=upstreamIdleProbeMs;
    if(healthyRoute&&!probe)return true;
    const pending={generation:route.generation,promise:null};
    session.pending=pending;
    pending.promise=(async()=>{
      try{
        if(probe){
          let expired=false;
          try{
            const ping=await route.forward(controlRequest(request,{jsonrpc:'2.0',id:'ingress-ping-'+randomUUID(),
              method:'ping'},session.upstream,session.version,handshakeTimeoutMs));
            expired=await ended(ping);
            void ping.body?.cancel().catch(()=>{});
          }catch{/* No positive expiry evidence. Do not replace this origin session. */}
          if(current()?.generation!==route.generation)return false;
          if(!expired)return true;
          session.upstreamEnded=true;
        }
        const init={...session.initialize,id:'ingress-init-'+randomUUID()};
        const received=await route.forward(controlRequest(request,init,null,null,handshakeTimeoutMs));
        if(!received.ok||!received.headers.get('content-type')?.includes('application/json')){
          void received.body?.cancel().catch(()=>{});
          return false;
        }
        const upstream=received.headers.get(header);
        if(!validId(upstream)){void received.body?.cancel().catch(()=>{});return false;}
        const rpc=await boundedJson(received,initializationBytes);
        if(rpc?.jsonrpc!=='2.0'||rpc.id!==init.id||
          rpc.result?.protocolVersion!==session.version||rpc.error)return false;
        if(current()?.generation!==route.generation)return false;
        const notified=await route.forward(controlRequest(request,
          {jsonrpc:'2.0',method:'notifications/initialized'},upstream,session.version,handshakeTimeoutMs));
        void notified.body?.cancel().catch(()=>{});
        if(notified.status!==202||current()?.generation!==route.generation)return false;
        session.rebound=true;
        session.upstream=upstream;
        session.upstreamEnded=false;
        session.generation=route.generation;
        session.lastSeen=now();
        return true;
      }catch{return false;}
    })();
    try{return await pending.promise;}finally{if(session.pending===pending)session.pending=null;}
  }
  return async request=>{
    const route=current();
    if(!route)return reply(503,'MCP_ORIGIN_UNAVAILABLE');
    const publicId=request.headers.get(header);
    const identity=credential(request);
    reap();
    if(publicId!==null){
      if(!validId(publicId))return reply(400,'INVALID_MCP_SESSION');
      const session=sessions.get(publicId);
      if(!session||!identity||identity!==session.identity)return reply(404,'MCP_SESSION_NOT_FOUND');
      // A replacement origin has a fresh event stream. Its IDs can never
      // be interpreted as the old origin's history, even after rebind.
      const resume=request.headers.has('last-event-id');
      const invalidHistory=()=>resume&&(session.rebound||session.upstreamEnded||session.generation!==route.generation);
      if(invalidHistory())return reply(409,'MCP_EVENT_RESUME_UNAVAILABLE');
      if(request.method==='DELETE'&&session.upstreamEnded){sessions.delete(publicId);return reply(404,'MCP_SESSION_NOT_FOUND');}
      if(!await prepare(session,route,request))return pending();
      if(invalidHistory())return reply(409,'MCP_EVENT_RESUME_UNAVAILABLE');
      if(current()?.generation!==route.generation)return pending();
      if(request.signal.aborted)return reply(499,'MCP_REQUEST_ABORTED');
      session.lastSeen=now();
      const upstreamAtDispatch=session.upstream;
      session.inFlight++;
      let response;
      try{response=await route.forward(rewritten(request,upstreamAtDispatch));}
      finally{session.inFlight--;session.lastSeen=now();}
      if(request.method==='DELETE'&&response.ok)sessions.delete(publicId);
      if(await ended(response)&&session.generation===route.generation&&session.upstream===upstreamAtDispatch){
        // Return the original 404 unchanged. Only a subsequent, independent
        // caller operation may initialize a fresh upstream session.
        session.upstreamEnded=true;
      }
      if(!response.headers.has(header))return response;
      const headers=new Headers(response.headers);
      headers.set(header,publicId);
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
    }
    // Modern requests carry their own negotiated state; only a real origin
    // session header is evidence that the isolated legacy adapter is needed.
    const response=await route.forward(request.clone());
    const upstream=response.headers.get(header);
    if(upstream===null){void request.body?.cancel().catch(()=>{});return response;}
    if(!response.ok||request.method!=='POST'||!identity||!validId(upstream)||
      !response.headers.get('content-type')?.includes('application/json')){
      void response.body?.cancel().catch(()=>{});
      void request.body?.cancel().catch(()=>{});
      return reply(502,'UNSUPPORTED_MCP_INITIALIZATION');
    }
    if(sessions.size+initializing>=maxSessions){
      void response.body?.cancel().catch(()=>{});
      void request.body?.cancel().catch(()=>{});
      return reply(503,'MCP_SESSION_CAPACITY');
    }
    initializing++;
    try{
      const [initialize,accepted]=await Promise.all([
        boundedJson(request,initializationBytes),boundedJson(response.clone(),initializationBytes)
      ]);
      const version=accepted?.result?.protocolVersion;
      if(initialize?.jsonrpc!=='2.0'||initialize.method!=='initialize'||accepted?.jsonrpc!=='2.0'||
        initialize.id!==accepted.id||typeof version!=='string'||accepted.error){
        void response.body?.cancel().catch(()=>{});
        return reply(502,'UNSUPPORTED_MCP_INITIALIZATION');
      }
      if(current()?.generation!==route.generation){
        void response.body?.cancel().catch(()=>{});
        return reply(503,'MCP_REBIND_PENDING');
      }
      const id=randomUUID();
      sessions.set(id,{identity,initialize,version,upstream,generation:route.generation,lastSeen:now(),pending:null,inFlight:0});
      const headers=new Headers(response.headers);
      headers.set(header,id);
      return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
    }catch{
      void response.body?.cancel().catch(()=>{});
      return reply(502,'UNSUPPORTED_MCP_INITIALIZATION');
    }finally{initializing--;}
  };
}
