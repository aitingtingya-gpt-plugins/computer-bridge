// Device-local host for the upstream DSH provider; no DSH model or global plugin installation.
// Upstream owns the MCP process, its call validation, tool registration, and reconnect lifecycle.
import {Context} from '@deepseek-ai/cordis';
import Registry from '@deepseek-ai/dsh-computer-use';
import * as Provider from '@deepseek-ai/dsh-experimental-computer-use-cua-driver-mcp';
import {createInterface} from 'node:readline';

const ctx=new Context(), definitions=new Map<string,any>();
const prefix='mcp__cua-driver-mcp__';
const emit=(o:unknown)=>process.stdout.write(JSON.stringify(o)+'\n');

// Keep the original capture geometry and observation tokens. Codec conversion is
// solely for Bridge transport; the downstream click still uses driver coordinates.
async function fitImages(result:any){
 const limit=192_000;
 if(!result?.content?.some((b:any)=>b.type==='image')||Buffer.byteLength(JSON.stringify(result))<=limit)return result;
 const images=result.content.filter((b:any)=>b.type==='image');
 const {default:sharp}=await import('sharp');
 for(const quality of [82,63,45]) {
   const blocks=await Promise.all(images.map(async(b:any)=>({...b,mimeType:'image/jpeg',
     data:(await sharp(Buffer.from(b.data,'base64')).flatten({background:'#fff'}).jpeg({quality}).toBuffer()).toString('base64')})));
   let i=0;
   const candidate={...result,content:result.content.map((b:any)=>b.type==='image'?blocks[i++]:b)};
   if(Buffer.byteLength(JSON.stringify(candidate))<=limit)return candidate;
 }
 throw new Error('截图超过传输上限；请缩小选定窗口或使用驱动的局部观察动作。');
}
await ctx.plugin((scope:Context)=>scope.provide('tools',{register(def:any){
 if(!def.name.startsWith(prefix))throw new Error('Unexpected provider');
 const key=def.name.slice(prefix.length);
 definitions.set(key,def);return ()=>{if(definitions.get(key)===def)definitions.delete(key)};
}}));
async function invoke(name:string,args:unknown){
 const def=definitions.get(name);
 if(!def)throw new Error('CUA action unavailable: '+name);
 return def.execute(args,{signal:AbortSignal.timeout(35000)});
}
async function permissions(){
 // This real, no-prompt roundtrip detects a disconnected driver even when DSH retains
 // its last catalogue during reconnect. No window observation or input occurs.
 return (await invoke('check_permissions',{prompt:false})).structuredContent;
}
try{
 await ctx.plugin(Registry);
 await ctx.plugin(Provider,{command:process.argv[2],args:['mcp'],toolCallTimeoutMs:30000});
 emit({ready:true});
 for await(const line of createInterface({input:process.stdin})){
  const {id,op,action,payload}=JSON.parse(line);
  try{
   let result;
   if(op==='check')result={permissions:await permissions()};
   else if(op==='list'){const access=await permissions();result={permissions:access,tools:[...definitions].map(([name,x])=>({name,description:x.description,inputSchema:x.parameters}))};}
   else if(op==='call'){result=await fitImages(await invoke(action,payload));}
   else throw new Error('Unknown Bridge operation');
   emit({id,result});
  }catch(e){emit({id,error:String(e instanceof Error?e.message:e)});}
 }
}finally{await ctx.fiber.dispose();}
