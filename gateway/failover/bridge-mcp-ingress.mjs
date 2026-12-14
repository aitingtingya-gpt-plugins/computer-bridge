import {createMcpMigrationHandler} from './mcp-migration-progress.mjs';
import {createMcpSessionIngress} from './mcp-session-ingress.mjs';

/** Trusted listener mounts this handler only on /mcp. OAuth and account
 * authorization stay at each origin; the front only gates readiness and
 * remaps transport IDs. No credential is retained in the session map. */
export function createBridgeMcpIngress({readStatus,resolveTool,authorizeGate,select,
  maxSessions,idleMs,initializationBytes,handshakeTimeoutMs,upstreamIdleProbeMs,now,maxBodyBytes}){
  const forward=createMcpSessionIngress({select,maxSessions,idleMs,initializationBytes,handshakeTimeoutMs,upstreamIdleProbeMs,now});
  return createMcpMigrationHandler({readStatus,resolveTool,authorizeGate,forward,maxBodyBytes});
}

/** Trusted Node listener mount. The configured public URL, not a forwarded
 * Host or a user-supplied URL, defines the MCP origin. Other paths remain on
 * the ordinary modular HTTP handler. */
export async function createNodeBridgeMcpListener({publicOrigin,application,mcp}){
  const {Readable}=await import('node:stream');
  const {pipeline}=await import('node:stream/promises');
  const endpoint=new URL('/mcp',publicOrigin);
  if(typeof application!=='function'||typeof mcp!=='function')throw new TypeError('HTTP and MCP handlers required');
  return async (incoming,outgoing)=>{
    const raw=incoming.url??'';
    let path;
    try{path=new URL(raw,endpoint).pathname;}catch{return application(incoming,outgoing);}
    if(path!=='/mcp')return application(incoming,outgoing);
    if(raw!=='/mcp'&&!raw.startsWith('/mcp?')){
      outgoing.writeHead(400,{'content-type':'application/json','cache-control':'no-store'});
      outgoing.end(JSON.stringify({code:'INVALID_MCP_PATH'}));
      return;
    }
    const signal=new AbortController();
    outgoing.once('close',()=>{if(!outgoing.writableEnded)signal.abort();});
    try{
      const headers=new Headers();
      for(const [key,raw] of Object.entries(incoming.headers)){
        if(raw===undefined||['host','connection','transfer-encoding','upgrade'].includes(key)||
          key.startsWith('x-bridge-pilot-')||key.startsWith('x-forwarded-')||
          key.startsWith('x-computer-bridge-'))continue;
        for(const item of Array.isArray(raw)?raw:[raw])headers.append(key,item);
      }
      const method=incoming.method;
      const request=new Request(endpoint,{headers,method,signal:signal.signal,
        ...(['GET','HEAD'].includes(method)?{}:{body:Readable.toWeb(incoming),duplex:'half'})});
      const response=await mcp(request);
      if(outgoing.destroyed){void response.body?.cancel().catch(()=>{});return;}
      outgoing.statusCode=response.status;
      for(const [key,value] of response.headers)if(!['connection','transfer-encoding','set-cookie','content-length','content-encoding'].includes(key))
        outgoing.setHeader(key,value);
      const cookies=response.headers.getSetCookie();
      if(cookies.length)outgoing.setHeader('set-cookie',cookies);
      if(response.headers.get('content-type')?.startsWith('text/event-stream'))outgoing.flushHeaders();
      if(response.body)await pipeline(Readable.fromWeb(response.body),outgoing);
      else outgoing.end();
    }catch{
      if(outgoing.destroyed)return;
      if(outgoing.headersSent)return outgoing.destroy();
      outgoing.writeHead(502,{'content-type':'application/json','cache-control':'no-store'});
      outgoing.end(JSON.stringify({code:'MCP_UPSTREAM_UNAVAILABLE'}));
    }
  };
}
