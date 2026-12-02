/** A logged-in browser controls a device PTY. No terminal operations are exported to MCP. */
import type {DeviceSocket,HubContext} from './runtime';
import {opaque,type Data} from './types';

const prefix='human-terminal:';
const idPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const dimensions=(cols:unknown,rows:unknown)=>Number.isInteger(cols)&&Number(cols)>=2&&Number(cols)<=400&&Number.isInteger(rows)&&Number(rows)>=1&&Number(rows)<=200;
const wire=(s:DeviceSocket,v:Data)=>s.send(JSON.stringify(v));

export class HumanTerminals{
  constructor(private ctx:HubContext,private authorize:(account:string,epoch:number,device:string,file?:boolean)=>Promise<void>,
    private resolveDevice:(d:string)=>Promise<string>,private device:(d:string)=>DeviceSocket|undefined,
    private schedule:(time:number)=>Promise<void>,private draining:()=>boolean){}
  async accept(ws:DeviceSocket,p:Data){
    const device=await this.resolveDevice(p.device);
    await this.authorize(p.account,p.epoch,device);
    if(!idPattern.test(p.session)||!['left','right'].includes(p.side)||typeof p.cwd!=='string'||p.cwd.length>8192||
      !dimensions(p.cols,p.rows)||!Number.isFinite(p.expires_at)||p.expires_at<=Date.now())throw Error('终端参数无效');
    const a={...p,device,kind:'terminal',id:p.session,channel:opaque(),started:false};
    ws.serializeAttachment(a);
    this.ctx.acceptWebSocket(ws,['human-terminals','human-pty:'+a.id,'human-device:'+device]);
    await this.schedule(p.expires_at);
  }
  private command(device:string,v:Data){
    const socket=this.device(device);if(!socket)throw Error('设备当前离线');
    wire(socket,{...v,type:'terminal_control'});
  }
  private fail(ws:DeviceSocket,message:string,code=1008){wire(ws,{type:'error',message});ws.close(code,'Terminal unavailable');}
  async message(ws:DeviceSocket,message:string|ArrayBuffer){
    const a=ws.deserializeAttachment() as Data;
    try{
      if(typeof message!=='string'||message.length>400000||a.expires_at<=Date.now())throw Error('终端登录已过期或数据无效');
      const f=JSON.parse(message);
      if(!a.started){
        if(this.draining())throw Error('服务器正在切换，暂时无法连接终端');
        if(f?.type!=='start'||f.nonce!==a.nonce)throw Error('终端登录验证失败');
        const caps=await this.ctx.storage.get<Data>('device:'+a.device);
        if(!this.device(a.device))throw Error('设备当前离线');
        if(!caps?.capabilities?.includes('human_terminal_v1'))throw Error('电脑端需要更新才能打开终端');
        if(f.argv!==undefined&&(!Array.isArray(f.argv)||!f.argv.length||f.argv.length>128||!f.argv[0]||
          f.argv.some((s:unknown)=>typeof s!=='string'||s.length>8192||s.includes('\0'))))throw Error('运行参数无效');
        await this.authorize(a.account,a.epoch,a.device,Boolean(f.argv));
        const key=prefix+a.id;
        await this.ctx.storage.transaction(async tx=>{
          const old=await tx.get<Data>(key);
          if(old){
            if(old.account!==a.account||old.epoch!==a.epoch||old.device!==a.device||old.side!==a.side||
              old.login!==a.login||!a.resume||f.argv!==undefined)throw Error('终端会话不匹配');
          }else if(a.resume)throw Error('终端已结束，无法恢复');
          const saved={account:a.account,epoch:a.epoch,login:a.login,file:old?.file??Boolean(f.argv),device:a.device,side:a.side,expires_at:a.expires_at,channel:a.channel};
          await tx.put(key,saved);
        });
        const saved=await this.ctx.storage.get<Data>(key);
        if(saved)await this.authorize(a.account,a.epoch,a.device,saved.file);
        if(saved?.channel!==a.channel||Date.now()>=a.expires_at)throw Error('终端连接已关闭');
        for(const other of this.ctx.getWebSockets('human-pty:'+a.id)){
          const prev=other.deserializeAttachment() as Data;
          if(prev.channel!==a.channel&&prev.started)other.close(1000,'Reattached');
        }
        ws.serializeAttachment({...a,started:true,nonce:null});
        this.command(a.device,{action:'open',id:a.id,channel:a.channel,cwd:a.cwd,cols:a.cols,rows:a.rows,
          expires_at:a.expires_at,resume:a.resume,...(f.argv?{argv:f.argv}:{})});
        return;
      }
      if(f.type==='close'){
        await this.remove(a.id,a.channel);return;
      }
      if(f.type==='input'&&typeof f.data==='string'&&new TextEncoder().encode(f.data).length<=65536){
        this.command(a.device,{action:'input',id:a.id,channel:a.channel,data:f.data});return;
      }
      if(f.type==='resize'&&dimensions(f.cols,f.rows)){
        this.command(a.device,{action:'resize',id:a.id,channel:a.channel,cols:f.cols,rows:f.rows});return;
      }
      throw Error('未知终端操作');
    }catch(error){this.fail(ws,(error as Error).message);}
  }
  async removeDevice(device:string){
    for(const [key,r] of await this.ctx.storage.list<Data>({prefix}))if(r.device===device)await this.remove(key.slice(prefix.length));
  }
  async remove(id:string,channel?:string){
    const key=prefix+id;
    const a=await this.ctx.storage.transaction(async tx=>{
      const r=await tx.get<Data>(key);if(!r||(channel&&r.channel!==channel))return;
      await tx.delete(key);return r;
    });
    if(!a)return;
    const socket=this.device(a.device);if(socket)wire(socket,{type:'terminal_control',action:'kill',id,channel:a.channel});
    for(const s of this.ctx.getWebSockets('human-pty:'+id))s.close(1000,'Terminal closed');
  }
  detached(ws:DeviceSocket){
    const a=ws.deserializeAttachment() as Data;
    const socket=this.device(a.device);
    if(a.started&&socket)wire(socket,{type:'terminal_control',action:'detach',id:a.id,channel:a.channel});
  }
  disconnected(device:string){
    for(const ws of this.ctx.getWebSockets('human-device:'+device))ws.close(1012,'Device reconnecting');
  }
  async reconnect(device:string){
    const records=await this.ctx.storage.list<Data>({prefix});
    const sessions=[...records].filter(([,r])=>r.device===device&&r.expires_at>Date.now()).map(([key])=>key.slice(prefix.length));
    if(this.device(device))this.command(device,{action:'sync',sessions});
  }
  event(device:string,v:Data){
    if(!v.frame||!idPattern.test(v.id))return;
    for(const ws of this.ctx.getWebSockets('human-pty:'+v.id)){
      const a=ws.deserializeAttachment() as Data;
      if(a.started&&a.device===device&&a.channel===v.channel&&a.expires_at>Date.now())wire(ws,v.frame);
    }
  }
  async recheck(account?:string,device?:string,logout?:string){
    let next=Infinity;
    for(const ws of this.ctx.getWebSockets('human-terminals')){
      const a=ws.deserializeAttachment() as Data;
      if(a.started||(account&&a.account!==account)||(device&&a.device!==device))continue;
      if(a.expires_at<=Date.now()||logout===a.login){ws.close(1008,'Terminal login expired');continue;}
      if(account||device)try{await this.authorize(a.account,a.epoch,a.device);}catch{ws.close(1008,'Terminal access expired');continue;}
      next=Math.min(next,a.expires_at);
    }
    for(const [key,r] of await this.ctx.storage.list<Data>({prefix})){
      if((account&&r.account!==account)||(device&&r.device!==device))continue;
      if(r.expires_at<=Date.now()||logout===r.login){await this.remove(key.slice(prefix.length));continue;}
      if(account||device){
        try{await this.authorize(r.account,r.epoch,r.device,r.file);}catch{await this.remove(key.slice(prefix.length));continue;}
      }
      next=Math.min(next,r.expires_at);
    }
    if(!account&&!device&&next<Infinity)await this.schedule(next);
  }
}
