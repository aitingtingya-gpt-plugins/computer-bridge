import {isWorkbenchNavigation,workbenchReconnectPage} from '../../src/workbench_reconnect.ts';

import {canaryResponse,canaryPath} from './front-canary.mjs';

const unavailable=request=>isWorkbenchNavigation(request)?workbenchReconnectPage(true):
  Response.json({error:'route_unavailable',executed:false},{status:503,headers:{'cache-control':'no-store','retry-after':'2'}});
const reserved=path=>{
  const decoded=decodeURIComponent(path);
  return /%(?:[a-f0-9]{2})|[\\\x00-\x1f]/i.test(decoded)||/^\/(?:__bridge_|internal(?:$|[/-]))/i.test(decoded);
};
export default {
  async fetch(request,env){
    const incoming=new URL(request.url);
    if(incoming.pathname===canaryPath)return canaryResponse(request,env,async()=>{
      const r=await env.BRIDGE_COORDINATOR.fetch(new Request('https://coordinator.internal/route',{headers:{authorization:'Bearer '+env.ROUTE_READ_TOKEN}}));
      if(!r.ok)return {state:'unconfirmed',stage:'controller',httpStatus:r.status};const pointer=await r.json();
      const n=(typeof env.BRIDGE_NODES==='string'?JSON.parse(env.BRIDGE_NODES):env.BRIDGE_NODES)[pointer.targetId];
      if(!n)return {state:'unconfirmed',stage:'node_map'};
      const upstream=await fetch(new URL('/.well-known/computer-bridge-route',n.origin),{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(9000),
        headers:{'x-bridge-pilot-origin':env[n.tokenBinding],'x-bridge-pilot-epoch':String(pointer.generation),'x-bridge-pilot-node':pointer.targetId}});
      if(!upstream.ok){await upstream.body?.cancel();return {state:'unconfirmed',stage:'backend',httpStatus:upstream.status};}
      const data=await upstream.json(),{targetId,generation,migrationId,phase,batchId}=data;
      return {state:'observed',pointer:{targetId:pointer.targetId,generation:pointer.generation,migrationId:pointer.migrationId,phase:pointer.phase},
        writer:{targetId,generation,migrationId,phase,...(batchId?{batchId}:{})}};
    });
    if(incoming.origin!==env.PUBLIC_URL)return new Response(null,{status:404});
    try{if(reserved(incoming.pathname))return new Response(null,{status:404});}
    catch{return new Response(null,{status:400});}
    const nodes=typeof env.BRIDGE_NODES==='string'?JSON.parse(env.BRIDGE_NODES):env.BRIDGE_NODES;
    let route;
    try{
      const state=await env.BRIDGE_COORDINATOR.fetch(new Request('https://coordinator.internal/route',{
        headers:{authorization:'Bearer '+env.ROUTE_READ_TOKEN,'cache-control':'no-store'},signal:AbortSignal.timeout(5000)}));
      if(!state.ok){await state.body?.cancel();return unavailable(request);}
      route=await state.json();
    }catch{return unavailable(request);}
    if(!route||!Object.hasOwn(nodes,route.targetId)||!Number.isSafeInteger(route.generation)||route.generation<0)
      return unavailable(request);
    const node=nodes[route.targetId],origin=new URL(node.origin);
    if(origin.protocol!=='https:'||origin.origin!==node.origin||origin.origin===incoming.origin||
        typeof env[node.tokenBinding]!=='string'||!env[node.tokenBinding])return unavailable(request);
    origin.pathname=incoming.pathname;origin.search=incoming.search;
    const headers=new Headers(request.headers);
    for(const name of [...headers.keys()])if(name==='host'||name==='forwarded'||name.startsWith('x-forwarded-')||
      name.startsWith('x-bridge-pilot-')||name==='x-computer-bridge-chat'||name==='x-computer-bridge-terminal')headers.delete(name);
    headers.set('x-bridge-pilot-node',route.targetId);
    headers.set('x-bridge-pilot-epoch',String(route.generation));
    headers.set('x-bridge-pilot-origin',env[node.tokenBinding]);
    // Return the original response so 101, SSE, TUS and multiple Set-Cookie values survive.
    // No data-plane retry: an interrupted mutation may have been applied.
    const outbound=new Request(origin,new Request(request,{headers,redirect:'manual'}));
    return fetch(outbound,{redirect:'manual',cache:'no-store'});
  }
};
