import {CUTOVER_MODULES} from './module-cutover.mjs';
import {createCutoverCoordinator} from './cutover-coordinator.mjs';
import {createStableIngress} from './stable-ingress.mjs';
import {publicMigrationProgress} from './mcp-migration-progress.mjs';

const moduleDependencies={accounts:[],devices:['accounts'],chat:['accounts','devices'],remote:['accounts','devices','chat']};

/** The embedded listener follows the portable coordinator's persisted generations. */
export async function createModularIngressRuntime({sourceId,targetId,store,adapter,adapterFor,publishTransport,sealStore,serviceCapacity,authorize,classify,route,
  scope='migration',WebSocket,WebSocketServer,httpFetch,rebindDeviceSockets=false}){
  if(typeof scope!=='string'||!scope||scope.length>256||scope.trim()!==scope)throw Error('invalid ingress scope');
  const coordinator=await createCutoverCoordinator({sourceId,targetId,store,adapter,adapterFor,publishTransport,sealStore,serviceCapacity,onCommit:observe});
  let observed=coordinator.initial;
  const activeProvider=()=>(observed?.targetListening||observed?.targetAttached)?observed.targetId:observed?.sourceId??sourceId;
  function observe(record){
    const prior=activeProvider();
    observed=record;
    const next=activeProvider();
    if(next!==prior)listener.replaceUpstream(next);
    const status=coordinator.expose(record);
    listener.broadcastProgress(scope,{...publicMigrationProgress(status),stage:status.stage});
    listener.refreshSockets();
  }
  const refresh=async()=>{
    const before=observed;
    const latest=await store.read();
    if(before===observed&&JSON.stringify(latest)!==JSON.stringify(observed))observe(latest);
  };
  const machineForIngress=({module,dependencies:more=[]},context)=>{
    if(!CUTOVER_MODULES.includes(module)||!Array.isArray(more)||more.some(x=>!CUTOVER_MODULES.includes(x)))return false;
    if(!observed||observed.stage==='idle')return context.provider===activeProvider();
    if(context.provider===observed.targetId&&observed.targetListening&&context.kind==='http'&&context.request?.method==='GET'){
      const path=context.url.pathname;
      if(['/.well-known/computer-bridge-route','/.well-known/computer-bridge-progress'].includes(path))return true;
      if((observed.batchId&&observed.stage!=='complete'||!observed.modules.accounts.clean)&&context.headers?.accept?.includes('text/html')&&
          ['/','/manage','/chat','/manage/files','/manage/settings','/manage/profile','/manage/accounts'].includes(path))return true;
    }
    if(observed.batchId&&observed.stage!=='complete')return false;
    if(context.provider!==observed.targetId||!observed.targetAttached||observed.writer!==observed.targetId)return false;
    return [module,...moduleDependencies[module],...more].every(name=>observed.modules[name]?.phase==='open');
  };
  const gateOpen=()=>!observed||observed.stage==='idle'||observed.stage==='complete';
  const paused=()=>!gateOpen()?{code:'MIGRATION_IN_PROGRESS',executed:false,...publicMigrationProgress(coordinator.expose(observed))}:null;
  const routing=details=>{
    const generation=(observed?.targetListening||observed?.targetAttached) ? observed.generation??1 :
      observed ? Math.max(0,(observed.generation??1)-1) : 0;
    return route({...details,generation,migrationId:observed?.migrationId??null});
  };
  const listener=createStableIngress({authorize,classify,gate:machineForIngress,route:routing,WebSocket,WebSocketServer,
    httpFetch,rebindDeviceSockets,initialProvider:activeProvider(),pausedResponse:paused,
    initialProgress:context=>!gateOpen()&&context.principal.scope===scope
      ? {...publicMigrationProgress(coordinator.expose(observed)),stage:observed.stage}:null,
    mayAttach:context=>machineForIngress(classify(context)??{},context),
    fastPause:context=>!gateOpen()&&!machineForIngress(classify(context)??{},context)});
  const mayUse=async(module,{provider,operation,dependencies=[]}={})=>{
    if(!CUTOVER_MODULES.includes(module)||!Array.isArray(dependencies)||
      dependencies.some(name=>!CUTOVER_MODULES.includes(name))||
      !['attachment','snapshot','read','write','enqueue','dispatch'].includes(operation))return false;
    const state=await coordinator.readStatus();
    if(provider===state.sourceId)return state.stage==='idle'||(operation==='snapshot'&&state.sourceFenced);
    if(provider!==state.targetId||!state.targetAttached||state.writer!==state.targetId)return false;
    if(operation==='attachment')return true;
    if(operation==='snapshot'||state.batchId&&state.stage!=='complete')return false;
    return [module,...moduleDependencies[module],...dependencies].every(name=>state.modules[name].phase==='open');
  };
  return {handleHttp:listener.handleHttp,handleUpgrade:listener.handleUpgrade,close:listener.close,
    refresh,switch:coordinator.switch,readStatus:coordinator.readStatus,mayUse};
}
