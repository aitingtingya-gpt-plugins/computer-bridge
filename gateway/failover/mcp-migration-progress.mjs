import {CUTOVER_MODULES} from './module-cutover.mjs';
const names={accounts:'账户',devices:'设备',chat:'聊天',remote:'远控'};
const ns='computer-bridge/migration';

export function publicMigrationProgress(state){
  if(state?.batchId&&state.stage!=='complete')return {complete:[],current:null,waiting:[],message:'服务器同步中'};
  const input=state?.modules??{};
  const complete=[],waiting=[];
  let current=null;
  for(const k of CUTOVER_MODULES){
    const row=input[k]??{};
    if(row.phase==='open'){complete.push(names[k]);continue;}
    if(!current){
      const value=row.percent;
      current={module:names[k],percent:Number.isFinite(value)&&value>=0&&value<=100?Math.floor(value):null};
    }else waiting.push(names[k]);
  }
  const message='服务器切换中：'+(complete.length?'已完成 '+complete.join('、')+'；':'')+
    (current?current.module+(current.percent===null?' 正在准备':' '+current.percent+'%'):'正在交接')+
    (waiting.length?'；等待 '+waiting.join('、'):'');
  return {complete,current,waiting,message};
}
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function boundedPayload(request,limit){
  const reader=request.clone().body?.getReader();
  if(!reader)return null;
  const chunks=[];let bytes=0,exceeded=false;
  try{
    for(;;){
      const {done,value}=await reader.read();if(done)break;
      bytes+=value.byteLength;
      if(bytes>limit){exceeded=true;throw Error('request_too_large');}
      chunks.push(value);
    }
  }finally{
    if(exceeded)void reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks,bytes).toString('utf8'));
}

/**
 * Provider-neutral MCP progress boundary. During a real migration it must be
 * wired before backend OAuth state lookup. Raw credentials are never relaxed:
 * answered-before-auth responses expose only the same coarse status as UI and
 * cannot call the backend. In an open module, the normal OAuth/ACL handler
 * remains responsible for authorization and business work.
 */
export function createMcpMigrationHandler({readStatus,resolveTool,authorizeGate,forward,maxBodyBytes=1024*1024}){
  return async request=>{
    const state=await readStatus();
    if(!state||state.stage==='idle'||state.stage==='complete'||new URL(request.url).pathname!=='/mcp')return forward(request);
    const progress=publicMigrationProgress(state);
    if(request.method!=='POST')return reply({code:'MIGRATION_IN_PROGRESS',...progress},503);
    let rpc;
    try{rpc=await boundedPayload(request,maxBodyBytes);}catch(e){return reply({code:'INVALID_RPC_BODY'},e.message==='request_too_large'?413:400);}
    if(!rpc||Array.isArray(rpc)||rpc.jsonrpc!=='2.0'||typeof rpc.method!=='string')return reply({code:'INVALID_RPC_BODY'},400);
    if(rpc.id===undefined){
      if(rpc.method==='notifications/initialized'&&state.modules?.accounts?.phase==='open')return forward(request);
      return new Response(null,{status:202});
    }
    if(typeof rpc.id!=='string'&&typeof rpc.id!=='number')return reply({code:'INVALID_RPC_ID'},400);
    const closedText=progress.message+'。请求未执行。';
    if(rpc.method!=='tools/call'){
      const control=new Set(['initialize','ping','tools/list','resources/list','resources/read','prompts/list','prompts/get']);
      const stream=new Set(['events/list','events/subscribe','events/unsubscribe']);
      if(state.modules?.accounts?.phase==='open'&&(control.has(rpc.method)||
        stream.has(rpc.method)&&state.modules?.chat?.phase==='open'))return forward(request);
      return reply({jsonrpc:'2.0',id:rpc.id,error:{code:-32000,message:closedText,data:{status:'MIGRATION_IN_PROGRESS',...progress}}});
    }
    const name=rpc.params?.name;
    const classification=typeof name==='string'?resolveTool(name,rpc.params?.arguments):null;
    const ready=classification&&state.modules?.accounts?.phase==='open'&&await authorizeGate(classification,state);
    if(!ready)return reply({jsonrpc:'2.0',id:rpc.id,result:{isError:true,
      content:[{type:'text',text:closedText}],_meta:{[ns]:progress}}});
    const response=await forward(request);
    if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))return response;
    let message;
    try{message=await response.clone().json();}catch{return response;}
    if(!message?.result||typeof message.result!=='object'||Array.isArray(message.result))return response;
    message.result._meta={...message.result._meta,[ns]:progress};
    const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('content-encoding');headers.set('cache-control','no-store');
    return Response.json(message,{status:response.status,headers});
  };
}
