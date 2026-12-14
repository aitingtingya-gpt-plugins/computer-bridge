import {createServer,request as http} from 'node:http';
import {request as https} from 'node:https';
import {Readable} from 'node:stream';
const hop=new Set(['x-bridge-pilot-origin','x-bridge-pilot-epoch','x-bridge-pilot-control','connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade']);
const trimmed=headers=>{
  const names=new Set([...hop,...String(headers.connection??'').toLowerCase().split(',').map(s=>s.trim())]);
  return Object.fromEntries(Object.entries(headers).filter(([name,value])=>value!==undefined&&!names.has(name)));
};
function target(req,getOrigin){
  // This listener is an origin server, not an open forward proxy.
  if(!req.url?.startsWith('/')||req.url.startsWith('//'))return null;
  const relative=new URL(req.url,'http://local.invalid');
  if(relative.pathname.startsWith('/internal-')||relative.pathname.startsWith('/__bridge_failover/'))return null;
  const route=getOrigin();
  if(!route)return null;
  const {origin,headers={}}=typeof route==='string'?{origin:route}:route;
  return {url:new URL(relative.pathname+relative.search,origin),headers:{...trimmed(req.headers),...headers}};
}
const offline=res=>{res.writeHead(503,{'Retry-After':'1','Cache-Control':'no-store'});res.end();};
function start(url,options){return (url.protocol==='https:'?https:http)(url,options);}
export function fixedIngress(getOrigin,{httpFetch}={}){
  const server=createServer((req,res)=>{
    const route=target(req,getOrigin);
    if(!route)return offline(res);
    if(httpFetch&&route.url.protocol==='https:'){
      const abort=new AbortController();
      res.once('close',()=>{if(!res.writableEnded)abort.abort();});
      const body=['GET','HEAD'].includes(req.method)?undefined:Readable.toWeb(req);
      void httpFetch(route.url,{method:req.method,headers:route.headers,body,
        ...(body?{duplex:'half'}:{}),redirect:'manual',signal:abort.signal
      }).then(response=>{
        const headers=trimmed(Object.fromEntries(response.headers));
        // Fetch decodes content and combines duplicate headers; forward
        // independent cookies and let the client receive reframed bytes.
        delete headers['content-encoding'];delete headers['content-length'];
        const cookies=response.headers.getSetCookie();if(cookies.length)headers['set-cookie']=cookies;
        res.writeHead(response.status,headers);res.flushHeaders();
        if(!response.body){res.end();return;}
        Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res);
      }).catch(()=>{if(!res.destroyed){if(res.headersSent)res.destroy();else offline(res);}});
      return;
    }
    const upstream=start(route.url,{method:req.method,headers:route.headers});
    upstream.on('response',response=>{
      res.writeHead(response.statusCode,trimmed(response.headers));
      res.flushHeaders();
      response.on('error',()=>res.destroy());
      response.pipe(res);
    });
    upstream.on('error',()=>{if(res.headersSent)res.destroy();else offline(res);});
    res.on('close',()=>{if(!res.writableEnded)upstream.destroy();});
    req.on('error',()=>upstream.destroy());
    req.pipe(upstream);
  });
  server.on('upgrade',(req,client,head)=>{
    const route=target(req,getOrigin);
    const fail=()=>client.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
    if(!route||req.headers.upgrade?.toLowerCase()!=='websocket')return fail();
    const upstream=start(route.url,{method:'GET',headers:{...route.headers,Connection:'Upgrade',Upgrade:'websocket'}});
    client.on('error',()=>upstream.destroy());
    client.on('close',()=>upstream.destroy());
    upstream.on('error',()=>{if(!client.destroyed)fail();});
    upstream.on('response',res=>{
      client.end('HTTP/1.1 '+res.statusCode+' Upgrade Rejected\r\nConnection: close\r\n\r\n');
      res.resume();
    });
    upstream.on('upgrade',(res,socket,rest)=>{
      const header=res.rawHeaders;
      client.write('HTTP/1.1 101 Switching Protocols\r\n'+header.map((v,i)=>i%2?v+'\r\n':v+': ').join('')+'\r\n');
      if(rest.length)client.write(rest);
      if(head.length)socket.write(head);
      socket.on('error',()=>client.destroy());
      socket.on('close',()=>client.destroy());
      client.on('close',()=>socket.destroy());
      client.pipe(socket).pipe(client);
    });
    upstream.end();
  });
  return server;
}
