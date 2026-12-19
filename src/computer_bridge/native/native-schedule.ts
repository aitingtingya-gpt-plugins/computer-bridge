/** Bridge never decides which tools can overlap. Load only definitions backing Bridge operations. */
import {channel} from 'node:diagnostics_channel'
import type {Context} from '@deepseek-ai/cordis'
import {DEFAULT_MAX_PARALLEL_TOOL_CALLS, ToolExecutionPipeline, executeToolBatch} from '@deepseek-ai/dsh-tools/pipeline'
import {ToolsService, type ToolDefinition} from '@deepseek-ai/dsh-tools'
import * as nativeRegistry from '@deepseek-ai/dsh-tool-registry-native'
import * as fileTools from '@deepseek-ai/dsh-tool-fs'
import * as searchTools from '@deepseek-ai/dsh-tool-fs-search'
import AttachmentStore from '@deepseek-ai/dsh-attachment-local'
import {applyWebFetchTool} from './third_party/dsh-tools/packages/web/tool-web/src/fetch.ts'
import {brandString} from '@deepseek-ai/dsh-brand'
import type {ToolCallId} from '@deepseek-ai/dsh-llm'

// Payloads and file names never enter timing diagnostics.
const operations = channel('computer-bridge.files')
type Request = {id: number, operation: string, path: string, args: Record<string, any>}
type Response = {result?:unknown, error?:{code:string,message:string}}
export function failure(error:any) {
  return {error:{code:error.code ?? error.name, message:error.message}}
}

// Translate wire parameters, including byte windows, without teaching Bridge DSH's policy.
function upstream(operation:string,path:string,args:Record<string,any>) {
  switch (operation) {
    case 'read': case 'read_lines':
      return {name:'read',arguments:{file_path:path,offset:args.line_offset,limit:args.line_limit}}
    case 'write':return {name:'write',arguments:{file_path:path,content:args.text}}
    case 'edit':return {name:'edit',arguments:{file_path:path,old_string:args.old,new_string:args.new,replace_all:args.all}}
    case 'patch':return {name:'apply_patch',arguments:{input:args.patch}}
    case 'image':return {name:'read_image',arguments:{file_path:path}}
    case 'search':return {name:'grep',arguments:{pattern:args.query,path}}
    case 'glob':return {name:'glob',arguments:{pattern:args.pattern,path}}
    case 'web':return {name:'web_fetch',arguments:{url:args.url}}
    default:return {name:'bridge.'+operation,arguments:{}}
  }
}

export async function nativeScheduler(ctx:Context) {
  // No model route is created here. Register only tools backing the Bridge wire protocol.
  await ctx.plugin((scope:Context)=>{
    scope.provide('agents',{list:()=>[]})
    scope.provide('systemPrompt',{tools:()=>()=>{},getSectionOrder:()=>0,section:()=>()=>{}})
    scope.provide('workingDirectory',{ensure:async()=>process.cwd()})
  })
  await ctx.plugin(ToolsService)
  await ctx.plugin(nativeRegistry)
  await ctx.plugin(AttachmentStore,{dshHome:process.cwd()})
  await ctx.plugin(fileTools)
  await ctx.plugin(searchTools,{sampleOverCapGlobResults:false})
  await ctx.plugin({name:'bridge-web-fetch', inject:['tools','agents','systemPrompt'], apply(scope:Context) {
    applyWebFetchTool(scope,30000,65536)
  }})
  const catalogue = new ToolExecutionPipeline(ctx,ctx.tools)
  const mode=(operation:string,path:string,args:Record<string,any>)=>{
    const tool=upstream(operation,path,args)
    const argsOnWire=Object.fromEntries(Object.entries(tool.arguments).filter(([,v])=>v!==undefined))
    return {...catalogue.executionMode({...tool,arguments:argsOnWire,callId:brandString<ToolCallId>('admission'),
      signal:new AbortController().signal}),limit:DEFAULT_MAX_PARALLEL_TOOL_CALLS}
  }

  async function batch(requests:Request[],execute:(r:Request)=>Promise<unknown>,send:(r:Request,result:Response)=>void){
    const records=new Map(requests.map(q=>[String(q.id),q]))
    const definitions=new Map<string, ToolDefinition>()
    const calls=requests.map(q=>{
      const tool=upstream(q.operation,q.path,q.args)
      // Bridge owns byte windows, version checks and payloads. Bind them to DSH's
      // classifier without declaring another concurrency rule or exposing a model tool.
      if(!definitions.has(tool.name)){
        const original=ctx.tools.get(tool.name)
        definitions.set(tool.name,{
          name:tool.name,description:'Bridge local file operation',parameters:{type:'object'},
          isConcurrencySafe:original?.isConcurrencySafe,
          output:{schema:{type:'boolean'},render:()=>[]},
          async execute(_args,exec){
            const request=records.get(exec.callId)!
            if(operations.hasSubscribers)operations.publish({phase:'start',id:request.id,operation:request.operation})
            try {send(request,{result:await execute(request)})}
            catch(error){send(request,failure(error))}
            finally {
              if(operations.hasSubscribers)operations.publish({phase:'finish',id:request.id,operation:request.operation})
              records.delete(exec.callId)
            }
            return true
          },
        })
      }
      return {id:brandString<ToolCallId>(String(q.id)),type:'tool-call' as const,name:tool.name,arguments:JSON.stringify(tool.arguments)}
    })
    const pipeline = new ToolExecutionPipeline(ctx,{get:name=>definitions.get(name)})
    try {
      const batch=await executeToolBatch({calls,signal:new AbortController().signal},pipeline)
      for(const {result} of batch.results){
        if(result.isError)throw result.error
      }
    }catch(error){for(const q of records.values())send(q,failure(error))}
  }
  return {mode,batch}
}
