/** Conversation timers are independent of user input, assistant messages and task dispatch. */
import type {KeyStore} from '../runtime';
import type {Data} from '../types';
import {firstTick,latestTick,nextTick,readSpec,timerError,timerId,type TimerSpec} from './timer_commands';

export interface TimerChat {
  id:string;sequence:number;timer_serial?:number;timer_fires?:number;timer_proposals?:number;
  timer_running?:number;timer_revision?:number;
}
type Owner='user'|'model';
type Change='edit'|'pause'|'resume'|'delete';
type State='active'|'paused'|'completed';
type Pending={id:number;attempts:number;retry_at:number|null};
interface Timer {
  id:number;owner:Owner;revision:number;state:State;spec:TimerSpec;anchor:number;
  next_at:number|null;wake_at?:number;pending:Pending[];proposal?:number;
  last_at?:number;body_revision?:number;
}
interface Proposal {
  id:number;timer_id:number;revision:number;operation:Change;spec?:TimerSpec;
  reason:string;anchor_sequence:number;created_at:number;before:Data;
}
interface Fire {
  id:number;timer_id:number;trigger_id:string;owner:Owner;kind:TimerSpec['kind'];body_revision:number;
  anchor_sequence:number;scheduled_at:number;created_at:number;updated_at:number;
  state:'waiting'|'pending'|'delivered'|'failed';error?:string;claimed?:boolean;
}
export interface TimerDue {chat:string;id:number;at:number}
export interface TimerSend {fire:Fire;text:string;attempt:number}
const pad=(id:number)=>String(id).padStart(16,'0');
const duePrefix='chat-timer-due:';
const dueKey=(chat:string,id:number,at:number)=>duePrefix+pad(at)+':'+chat+':'+id;
const timers=(chat:string)=>'chat-timer:'+chat+':';
const timerKey=(chat:string,id:number)=>timers(chat)+pad(id);
const logs=(chat:string)=>'chat-timer-log:'+chat+':';
const logKey=(chat:string,id:number)=>logs(chat)+pad(id);
const bodies=(chat:string)=>'chat-timer-body:'+chat+':';
const bodyKey=(chat:string,f:Pick<Fire,'timer_id'|'body_revision'>)=>bodies(chat)+f.timer_id+':'+f.body_revision;
const reviews=(chat:string)=>'chat-timer-review:'+chat+':';
const reviewKey=(chat:string,id:number)=>reviews(chat)+pad(id);
const stamp=(time:number|null|undefined)=>time==null?null:new Date(time).toISOString();
const publicSpec=(s:TimerSpec)=>s.kind==='once'?{...s,at:stamp(s.at)}:{...s,first_at:stamp(s.first_at),until:stamp(s.until)};
const view=(r:Timer)=>({timer_id:r.id,owner:r.owner,revision:r.revision,state:r.state,...publicSpec(r.spec),
  next_at:stamp(r.next_at),last_at:stamp(r.last_at),waiting:r.pending.some(p=>p.retry_at===null),
  ...(r.proposal?{proposal_id:r.proposal}:{})});
const retired=()=>timerError('timer_not_found','定时器不存在或已销毁');
const stale=()=>timerError('timer_conflict','定时器已变化，请刷新后重试');
const proposalView=(p:Proposal)=>({proposal_id:p.id,timer_id:p.timer_id,operation:p.operation,reason:p.reason,
  anchor_sequence:p.anchor_sequence,created_at:stamp(p.created_at),before:p.before,
  after:p.operation==='delete'?null:p.spec?publicSpec(p.spec):{state:p.operation==='pause'?'paused':'active'}});
const fireView=(f:Fire,text:string)=>({id:f.id,timer_id:f.timer_id,trigger_id:f.trigger_id,kind:f.kind,owner:f.owner,
  anchor_sequence:f.anchor_sequence,text,scheduled_at:stamp(f.scheduled_at),created_at:stamp(f.created_at),
  updated_at:stamp(f.updated_at),state:f.state,...(f.error?{error:f.error}:{})});

async function readTimer(tx:KeyStore,chat:string,id:number){
  const row=await tx.get<Timer>(timerKey(chat,id));
  if(!row)throw retired();
  return row;
}
function changed(chat:TimerChat,was:State|undefined,is:State|undefined){
  chat.timer_revision=(chat.timer_revision??0)+1;
  chat.timer_running=(chat.timer_running??0)+Number(is==='active')-Number(was==='active');
}
async function save(tx:KeyStore,chat:string,r:Timer){
  const next=Math.min(r.next_at??Infinity,...r.pending.map(x=>x.retry_at??Infinity));
  if(r.wake_at!==undefined&&r.wake_at!==next)await tx.delete(dueKey(chat,r.id,r.wake_at));
  if(Number.isFinite(next)){
    if(r.wake_at!==next)await tx.put(dueKey(chat,r.id,next),{chat,id:r.id,at:next} satisfies TimerDue);
    r.wake_at=next;await tx.requestAlarm?.(next);
  }else delete r.wake_at;
  await tx.put(timerKey(chat,r.id),r);
}

export async function nextTimerAlarm(tx:KeyStore){
  return (await tx.list<TimerDue>({prefix:duePrefix,limit:1})).values().next().value?.at;
}
export function dueTimers(tx:KeyStore,at:number){
  return tx.list<TimerDue>({prefix:duePrefix,endBefore:duePrefix+pad(at+1),limit:32});
}
async function timerHistory(tx:KeyStore,chat:string,before?:number){
  const rows=[...(await tx.list<Fire>({prefix:logs(chat),reverse:true,limit:51,...(before?{endBefore:logKey(chat,before)}:{})})).values()];
  const more=rows.length>50;
  if(more)rows.pop();
  const text=new Map<string,Promise<string|undefined>>();
  const entries=await Promise.all(rows.reverse().map(async f=>{
    const k=bodyKey(chat,f);
    if(!text.has(k))text.set(k,tx.get<string>(k));
    return fireView(f,(await text.get(k))!);
  }));
  return {timer_entries:entries,timer_before:more?entries[0].id:null};
}
async function proposals(tx:KeyStore,chat:string){
  return [...(await tx.list<Proposal>({prefix:reviews(chat)})).values()].map(proposalView);
}
export async function timerFeed(tx:KeyStore,c:TimerChat,known?:number):Promise<Data>{
  if(!c.timer_revision||known===c.timer_revision)return {};
  return {timer_revision:c.timer_revision,timer_running:c.timer_running??0,
    timer_proposals:await proposals(tx,c.id),...await timerHistory(tx,c.id)};
}
export async function readTimers(tx:KeyStore,c:TimerChat,args:Data):Promise<Data>{
  if(args.operation==='history')return timerHistory(tx,c.id,args.before===undefined?undefined:timerId(args.before));
  if(args.operation==='show'){
    const r=await readTimer(tx,c.id,timerId(args.timer_id));
    return {timer:view(r),edit:!!args.edit,...(r.proposal?{proposal:proposalView((await tx.get<Proposal>(reviewKey(c.id,r.proposal)))!)}:{})};
  }
  const rows=[...(await tx.list<Timer>({prefix:timers(c.id)})).values()];
  return {timers:rows.map(view),timer_proposals:await proposals(tx,c.id),timer_running:c.timer_running??0};
}

function changeTimer(r:Timer,op:Change,spec:TimerSpec|undefined,now:number){
  if(op==='delete')return;
  if(r.state==='completed')throw timerError('timer_completed','定时已结束，请新建定时器');
  if(op==='pause'){
    if(r.state!=='active')throw timerError('timer_paused','定时已经暂停');
    r.state='paused';r.next_at=null;
  }else if(op==='resume'){
    if(r.state!=='paused')throw timerError('timer_active','定时已经启用');
    r.next_at=nextTick(r.spec,r.anchor,now);
    if(r.next_at===null)throw timerError('timer_expired','发送时间或截止时间已过，请先编辑到未来再恢复');
    r.state='active';
  }else if(spec){
    const anchor=firstTick(spec,now,r.spec,r.anchor);
    // A text-only edit racing the alarm must not skip the tick already due.
    const sameGrid=spec.kind==='interval'&&r.spec.kind==='interval'&&r.anchor===anchor
      &&r.spec.interval_seconds===spec.interval_seconds;
    const next=sameGrid&&r.next_at!==null&&(spec.until===null||r.next_at<=spec.until)
      ?r.next_at:nextTick(spec,anchor,now);
    if(next===null)throw timerError('timer_expired','截止时间前没有可用的发送时间');
    r.next_at=r.state==='paused'?null:next;
    r.anchor=anchor;r.spec=spec;
  }
  r.revision++;
}
async function clearProposal(tx:KeyStore,chat:string,r:Timer){
  if(r.proposal!==undefined){await tx.delete(reviewKey(chat,r.proposal));delete r.proposal;}
}
async function cancelPending(tx:KeyStore,chat:string,r:Timer,now:number){
  for(const p of r.pending){
    const k=logKey(chat,p.id),fire=await tx.get<Fire>(k);
    // A host can claim while its HTTP response is still in flight. Once
    // claimed, cancelling the schedule must not leave the receipt pending.
    if(fire?.claimed){
      fire.state='delivered';fire.updated_at=now;delete fire.error;
      await tx.put(k,fire);
    }else await tx.delete(k);
  }
  r.pending=[];
}

/** The model/user distinction is supplied by the authenticated entry point, never by input. */
export async function writeTimer(tx:KeyStore,c:TimerChat,args:Data,model:boolean,now:number):Promise<Data>{
  const chat=c.id;
  if(args.operation==='create'){
    const spec=readSpec(args),anchor=firstTick(spec,now);
    const id=c.timer_serial=(c.timer_serial??0)+1;
    const r:Timer={id,spec,anchor,owner:model?'model':'user',revision:1,state:'active',next_at:anchor,pending:[]};
    await save(tx,chat,r);changed(c,undefined,r.state);
    return {applied:true,timer:view(r)};
  }
  if(args.operation==='claim'){
    if(!model)throw timerError('model_connection_required','只有模型可以领取定时事件');
    const id=timerId(args.entry_id,'触发记录'),k=logKey(chat,id),fire=await tx.get<Fire>(k);
    if(!fire||fire.trigger_id!==args.trigger_id||fire.claimed||fire.state==='waiting'||fire.state==='failed')return {claimed:false};
    fire.claimed=true;await tx.put(k,fire);
    return {claimed:true,trigger_id:fire.trigger_id};
  }
  let op=args.operation,proposal:Proposal|undefined;
  if(op==='approve'||op==='reject'){
    if(model)throw timerError('timer_human_required','定时变更必须由用户确认');
    proposal=await tx.get<Proposal>(reviewKey(chat,timerId(args.proposal_id,'申请')));
    if(!proposal)throw stale();
  }
  const r=await readTimer(tx,chat,proposal?.timer_id??timerId(args.timer_id));
  if(args.expected_revision!==undefined&&args.expected_revision!==r.revision)throw stale();
  if(proposal){
    if(proposal.revision!==r.revision||r.proposal!==proposal.id)throw stale();
    if(op==='reject'){
      await clearProposal(tx,chat,r);await save(tx,chat,r);changed(c,r.state,r.state);
      return {applied:false,rejected:true,proposal_id:proposal.id,timer:view(r)};
    }
    op=proposal.operation;
  }
  if(!['edit','pause','resume','delete'].includes(op))throw timerError('invalid_timer','未知的定时操作');
  const spec=op==='edit'?proposal?.spec??readSpec(args,r.spec):undefined;
  const updated={...r};
  changeTimer(updated,op,spec,now);
  if(model&&r.owner==='user'){
    if(r.proposal)throw timerError('timer_request_pending','该定时器已有待确认的申请');
    const id=c.timer_proposals=(c.timer_proposals??0)+1;
    const p:Proposal={id,timer_id:r.id,revision:r.revision,operation:op,spec,reason:String(args.reason??'').trim(),
      anchor_sequence:c.sequence,created_at:now,before:view(r)};
    r.proposal=id;await tx.put(reviewKey(chat,id),p);await save(tx,chat,r);changed(c,r.state,r.state);
    return {applied:false,approval_required:true,proposal:proposalView(p)};
  }
  await clearProposal(tx,chat,updated);
  if(op==='delete'||op==='pause')await cancelPending(tx,chat,updated,now);
  if(op==='delete'){
    if(r.wake_at!==undefined)await tx.delete(dueKey(chat,r.id,r.wake_at));
    await tx.delete(timerKey(chat,r.id));changed(c,r.state,undefined);
    return {applied:true,deleted:true,timer_id:r.id};
  }
  await save(tx,chat,updated);changed(c,r.state,updated.state);
  return {applied:true,timer:view(updated)};
}

/** Materialize the latest elapsed tick, advance the original clock and reserve
 * delivery atomically. A retry of this alarm cannot create a second occurrence. */
export async function takeTimer(tx:KeyStore,c:TimerChat,ref:TimerDue,online:boolean,now:number):Promise<TimerSend|undefined>{
  const chat=c.id,r=await tx.get<Timer>(timerKey(chat,ref.id));
  if(!r||r.wake_at!==ref.at){await tx.delete(dueKey(chat,ref.id,ref.at));return;}
  const previous=r.state;
  if(r.next_at!==null&&r.next_at<=now){
    const scheduled_at=latestTick(r.spec,r.anchor,now);
    r.last_at=scheduled_at;r.next_at=nextTick(r.spec,r.anchor,now);
    if(r.next_at===null){
      r.state='completed';r.revision++;
      await clearProposal(tx,chat,r);
    }
    // No endpoint ever received the parked tick. Only the latest occurrence
    // should be presented on reconnect, not one stale prompt per interval.
    for(const p of r.pending)if(p.retry_at===null&&!p.attempts)await tx.delete(logKey(chat,p.id));
    r.pending=r.pending.filter(p=>p.retry_at!==null||p.attempts);
    const id=c.timer_fires=(c.timer_fires??0)+1;
    const f:Fire={id,timer_id:r.id,owner:r.owner,kind:r.spec.kind,trigger_id:chat+'-timer-'+r.id+'-'+id,
      body_revision:r.revision,scheduled_at,anchor_sequence:c.sequence,created_at:now,updated_at:now,
      state:online?'pending':'waiting'};
    // Repeated messages refer to one immutable copy of their original text.
    if(r.body_revision!==r.revision){
      await tx.put(bodyKey(chat,f),r.spec.text);r.body_revision=r.revision;
    }
    await tx.put(logKey(chat,id),f);
    r.pending.push({id,attempts:0,retry_at:online?now:null});
  }
  const slot=r.pending.find(p=>p.retry_at!==null&&p.retry_at<=now);
  let send:TimerSend|undefined;
  if(slot){
    const k=logKey(chat,slot.id),fire=(await tx.get<Fire>(k))!;
    if(fire.claimed){
      fire.state='delivered';r.pending=r.pending.filter(p=>p.id!==slot.id);
    }else if(!online){slot.retry_at=null;fire.state='waiting';}
    else{
      slot.attempts++;slot.retry_at=now+20_000;fire.state='pending';
      send={fire,text:(await tx.get<string>(bodyKey(chat,fire)))!,attempt:slot.attempts};
    }
    fire.updated_at=now;await tx.put(k,fire);
  }
  await save(tx,chat,r);changed(c,previous,r.state);
  return send;
}

/** Record only a receipt for the reserved attempt. A late success for the
 * same occurrence wins over a timeout, but cannot change another trigger. */
export async function finishTimer(tx:KeyStore,c:TimerChat,send:TimerSend,result:{ok:boolean;retryAt?:number;wait?:boolean;error?:string}){
  const r=await tx.get<Timer>(timerKey(c.id,send.fire.timer_id));
  const slot=r?.pending.find(p=>p.id===send.fire.id);
  if(!r||!slot||slot.attempts!==send.attempt&&!result.ok)return false;
  const k=logKey(c.id,slot.id),fire=(await tx.get<Fire>(k))!;
  const delivered=result.ok||fire.claimed;
  fire.updated_at=Date.now();
  if(delivered||!result.wait&&result.retryAt===undefined){
    fire.state=delivered?'delivered':'failed';r.pending=r.pending.filter(p=>p.id!==slot.id);
  }else{
    fire.state=result.wait?'waiting':'pending';slot.retry_at=result.retryAt??null;
  }
  if(delivered)delete fire.error;else fire.error=result.error;
  await tx.put(k,fire);await save(tx,c.id,r);changed(c,r.state,r.state);return true;
}

export async function resumeTimerDelivery(tx:KeyStore,c:TimerChat){
  if(!c.timer_serial)return;
  for(const r of (await tx.list<Timer>({prefix:timers(c.id)})).values()){
    const waiting=r.pending.filter(p=>p.retry_at===null);
    if(!waiting.length)continue;
    // Coalesce an offline tick with an already overdue deadline before dispatch.
    for(const p of waiting)if(p.attempts||r.next_at===null||r.next_at>Date.now())p.retry_at=Date.now();
    await save(tx,c.id,r);
  }
}
export async function eraseTimers(tx:KeyStore,c:TimerChat){
  if(!c.timer_serial)return;
  for(const r of (await tx.list<Timer>({prefix:timers(c.id)})).values())
    if(r.wake_at!==undefined)await tx.delete(dueKey(c.id,r.id,r.wake_at));
  for(const prefix of [timers(c.id),reviews(c.id),logs(c.id),bodies(c.id)]){
    const rows=await tx.list({prefix});
    if(rows.size)await tx.delete([...rows.keys()]);
  }
}
