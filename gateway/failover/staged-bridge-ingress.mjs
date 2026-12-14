import {createModularIngressRuntime} from './modular-ingress-runtime.mjs';
import {createBridgeMcpIngress,createNodeBridgeMcpListener} from './bridge-mcp-ingress.mjs';
import {bridgeBrowserModule,bridgeToolModule} from './bridge-operation-modules.mjs';

const publicModule=({kind,url,request})=>{
  const p=url.pathname;
  const module=p==='/manage'?'accounts':
    ['/manage/settings','/health'].includes(p)||p.startsWith('/.well-known/')?'accounts':
    p==='/device/connect'?'devices':bridgeBrowserModule(p,request.method)??'remote';
  return {module,operation:kind==='upgrade'?'attachment':
    ['GET','HEAD'].includes(request.method)?'read':'write'};
};
/** Fixed-origin composition. The caller owns the listener, persistence,
 * TLS, authorization policy and a pinned route for each backend. */
export async function createStagedBridgeIngress({sourceId,targetId,store,adapter,adapterFor,publishTransport,sealStore,serviceCapacity,publicOrigin,route,authorize,
  fetcher=fetch,httpFetch,bridgeScope='migration',WebSocket,WebSocketServer,rebindDeviceSockets=true}){
  if(typeof authorize!=='function'||typeof route!=='function')throw new TypeError('trusted authorization and route required');
  const ingress=await createModularIngressRuntime({sourceId,targetId,store,adapter,adapterFor,publishTransport,sealStore,serviceCapacity,route,authorize,
    classify:publicModule,scope:bridgeScope,WebSocket,WebSocketServer,httpFetch,rebindDeviceSockets});
  let observed=await ingress.readStatus();
  const mcp=createBridgeMcpIngress({
    readStatus:async()=>{observed=await ingress.readStatus();return observed;},
    resolveTool:(name,args)=>bridgeToolModule(name,args??{}),
    authorizeGate:(module,state)=>(!state.batchId||state.stage==='complete')&&state.targetAttached&&state.writer===state.targetId&&state.modules[module]?.phase==='open',
    select:()=>{
      const id=observed.stage==='idle'?observed.sourceId:
        observed.targetAttached&&observed.writer===observed.targetId?observed.writer:null;
      if(!id)return null;
      const generation=observed.generation??(observed.stage==='idle'?0:1);
      const selected=route({provider:id,generation,migrationId:observed.migrationId,
        context:{kind:'mcp',url:new URL('/mcp',publicOrigin)}});
      if(!selected)return null;
      const cfg=typeof selected==='string'?{origin:selected}:selected;
      const upstream=new URL('/mcp',cfg.origin);
      return {generation:id+':'+generation,async forward(request){
        const headers=new Headers(request.headers);
        for(const [key,value] of Object.entries(cfg.headers??{}))headers.set(key,value);
        return fetcher(upstream,{method:request.method,headers,signal:request.signal,redirect:'manual',
          ...(request.body?{body:request.body,duplex:'half'}:{})});
      }};
    }
  });
  const handleHttp=await createNodeBridgeMcpListener({publicOrigin,application:ingress.handleHttp,mcp});
  return {...ingress,handleHttp};
}
