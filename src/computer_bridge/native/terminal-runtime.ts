/** Bridge's device transport for the original DSH browser terminal and native PTY. */
import {Context} from '@deepseek-ai/cordis';
import {LocalSubprocessRuntime} from '@deepseek-ai/dsh-subprocess-local';
import {BrowserTerminal} from './third_party/dsh-terminal/packages/api/terminal-controller/src/terminal.ts';
import {resolveShell} from './third_party/dsh-terminal/packages/api/terminal-controller/src/shells.ts';
import {createInterface} from 'node:readline';
import {Console} from 'node:console';
import {isAbsolute} from 'node:path';
import {homedir} from 'node:os';
import {once} from 'node:events';
import type {TerminalInput} from './third_party/dsh-terminal/packages/api/terminal-controller/src/types.ts';

globalThis.console=new Console({stdout:process.stderr,stderr:process.stderr});
const ctx=new Context();
await ctx.plugin(LocalSubprocessRuntime);
const limits={maxInputBytes:65536,maxCols:400,maxRows:200};
type Frame=Record<string,any>;
class Input implements AsyncIterableIterator<TerminalInput> {
  private pending:TerminalInput[]=[];
  private wake?:()=>void;
  private closed=false;
  [Symbol.asyncIterator](){return this;}
  async next():Promise<IteratorResult<TerminalInput>> {
    if(!this.closed&&!this.pending.length)await new Promise<void>(r=>{this.wake=r;});
    if(this.closed)return {done:true,value:undefined};
    return {done:false,value:this.pending.shift()!};
  }
  push(c:TerminalInput){if(this.pending.length>=256)throw Error('终端输入过快');this.pending.push(c);this.wake?.();this.wake=undefined;}
  async return():Promise<IteratorResult<TerminalInput>> {this.closed=true;this.wake?.();return {done:true,value:undefined};}
}
type Attachment={channel:string;input:Input;signal:AbortController;sequence:number};
type Instance={terminal:BrowserTerminal,lease:NodeJS.Timeout,attachment?:Attachment};
const sessions=new Map<string,Instance>();
const retention={unattendedTimeoutMs:300000,activityPollIntervalMs:15000,cleanupRetryMs:3000};
function lifecycle(id:string,active:boolean){process.stdout.write(JSON.stringify({type:'terminal_lifecycle',id,active})+'\n');}
async function emit(id:string,channel:string,frame:Frame){
  if(!process.stdout.write(JSON.stringify({type:'terminal_event',id,channel,frame})+'\n'))await once(process.stdout,'drain');
}
function detach(v:Instance){const a=v.attachment;if(a){v.attachment=undefined;a.signal.abort();void a.input.return();}}
async function close(id:string,v:Instance){
  detach(v);await v.terminal.dispose();clearTimeout(v.lease);sessions.delete(id);lifecycle(id,false);
}
async function attach(v:Instance,id:string,channel:string){
  detach(v);
  const a={channel,input:new Input(),signal:new AbortController(),sequence:0};
  v.attachment=a;
  const hold=v.terminal.retain(a.signal.signal)[Symbol.asyncIterator]();
  try{
    await hold.next();
    for await(const f of v.terminal.attach(a.input,limits,a.signal.signal)){
      if(v.attachment!==a)break;
      if(f.type==='snapshot'){
        await emit(id,channel,{type:'snapshot',seq:f.sequence,screen:f.screen,cols:f.info.cols,rows:f.info.rows});
        await emit(id,channel,{type:'ready'});
      } else if(f.type==='output')await emit(id,channel,{type:'output',seq:f.sequence,data:f.data});
      else if(f.type==='ack'&&f.refusal)await emit(id,channel,{type:'error',message:f.refusal});
      if((f.type==='state'||f.type==='snapshot')&&f.info.state!=='running'){
        if(f.info.error)await emit(id,channel,{type:'error',message:f.info.error});
        await emit(id,channel,{type:'exit',code:f.info.exitCode});
        break;
      }
    }
  }catch(error){if(!a.signal.signal.aborted)await emit(id,channel,{type:'error',message:String(error)});}
  finally{if(v.attachment===a)detach(v);await hold.return?.();}
}
async function execute(c:Frame){
  if(c.action==='sync'){const keep=new Set(c.sessions);for(const [id,v] of sessions)if(!keep.has(id))await close(id,v);return;}
  if(c.action==='disconnect'){for(const v of sessions.values())detach(v);return;}
  const id=c.id,channel=c.channel;let v=sessions.get(id);
  if(c.action==='open'){
    if(!v){
      if(c.resume)throw Error('终端已结束，无法恢复');
      c.cwd=c.cwd||homedir();
      if(!isAbsolute(c.cwd))throw Error('终端工作目录必须是绝对路径');
      const shell=c.argv?{path:c.argv[0],name:c.argv[0],args:c.argv.slice(1)}:await resolveShell(ctx.subprocess,undefined);
      const handle=await ctx.subprocess.spawnTerminal({argv:[shell.path,...shell.args],cwd:c.cwd,rows:c.rows,cols:c.cols,terminalType:'xterm-256color',shellActivity:!c.argv,graceMs:1000});
      const terminal=new BrowserTerminal(handle,{id,title:shell.name,origin:'user',control:'user',shell,cwd:c.cwd,cols:c.cols,rows:c.rows,state:'running',exitCode:null},500,1024*1024);
      // Device is authoritative for expiry even if it loses contact with the gateway.
      const expiry=()=>{const current=sessions.get(id);if(!current)return;const left=c.expires_at-Date.now();if(left>0){current.lease=setTimeout(expiry,Math.min(left,2147483647)).unref();return;}void close(id,current).catch(console.error);};
      v={terminal,lease:setTimeout(expiry,Math.max(1,Math.min(c.expires_at-Date.now(),2147483647))).unref()};
      sessions.set(id,v);
      lifecycle(id,true);
      void handle.done.then(()=>lifecycle(id,false),()=>lifecycle(id,false));
      terminal.monitor(retention,()=>{},()=>{clearTimeout(v!.lease);sessions.delete(id);lifecycle(id,false);},console.error);
    }
    void attach(v,id,channel);return;
  }
  if(!v)return;
  if(c.action==='kill'){await close(id,v);return;}
  const a=v.attachment;if(!a||a.channel!==channel)return;
  if(c.action==='detach')detach(v);
  else if(c.action==='input')a.input.push({type:'write',sequence:++a.sequence,data:c.data});
  else if(c.action==='resize')a.input.push({type:'resize',sequence:++a.sequence,cols:c.cols,rows:c.rows});
}
try{
  for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
    const c=JSON.parse(line);
    try{await execute(c);}catch(error){if(c.action==='open'&&!sessions.has(c.id))lifecycle(c.id,false);await emit(c.id,c.channel,{type:'error',message:error instanceof Error?error.message:String(error)});}
  }
}finally{
  const closed=await Promise.allSettled([...sessions].map(([id,v])=>close(id,v)));
  await ctx.fiber.dispose();
  const failed=closed.find(result=>result.status==='rejected');
  if(failed?.status==='rejected')throw failed.reason;
}
// Windows' native console bindings leave MessagePorts referenced after DSH has
// joined every process and disposed its fiber. This host is stdin-owned; commit
// its last frame and exit instead of waiting for those unrelated loop handles.
await new Promise<void>(done=>process.stdout.write('',()=>done()));
process.exit(0);
