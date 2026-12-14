import type {Data} from '../types';
import {CHAT_EVENT_BYTES,jsonBytes} from './context';

export const timerError=(code:string,message:string)=>Object.assign(new Error(message),{code});
const bad=(message:string)=>timerError('invalid_timer',message);
const localDate=/^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?)(Z|[+-]\d\d:\d\d)?$/;
const commandDate=/\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)?/.source;
export function timerInstant(value:unknown):number{
  if(typeof value!=='string')throw bad('请提供日期和时间，默认使用北京时间');
  const match=localDate.exec(value);
  if(!match)throw bad('时间格式为 YYYY-MM-DD HH:mm[:ss]，默认使用北京时间');
  const [,date,time,zone]=match,at=Date.parse(date+'T'+time+(zone??'+08:00'));
  if(!Number.isFinite(at)||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date||Number(time.slice(0,2))>23)
    throw bad('请填写有效的日期和时间');
  return at;
}

export function timerId(value:unknown,label='定时器'):number{
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1)throw bad('请提供正确的'+label+'编号');
  return value;
}
const commandId=(s:string)=>timerId(Number(s.replace(/^#/,'')));
const atPattern=new RegExp('^at\\s+('+commandDate+')(?:\\s+([\\s\\S]+))?$','i');
const optionPattern=new RegExp('^(from|until)\\s+('+commandDate+')(?:\\s+|$)','i');
function schedule(input:string):Data{
  const at=atPattern.exec(input);
  if(at)return {kind:'once',at:at[1],...(at[2]?{text:at[2].replace(/^--\s+/,'')}:{})};
  const every=/^every\s+(\d+)([smhd])(?:\s+([\s\S]*))?$/i.exec(input);
  if(!every)throw bad('用法：/timer at 日期 时间 正文，或 /timer every 30s [from 日期 时间] [until 日期 时间] 正文');
  const unit=({s:1,m:60,h:3600,d:86400} as Record<string,number>)[every[2].toLowerCase()];
  const result:Data={kind:'interval',interval_seconds:Number(every[1])*unit};
  let rest=every[3]??'';
  for(;;){
    const found=optionPattern.exec(rest);
    if(!found)break;
    const key=found[1].toLowerCase()==='from'?'first_at':'until';
    if(result[key]!==undefined)throw bad('首次时间或截止时间重复');
    result[key]=found[2];rest=rest.slice(found[0].length);
  }
  if(/^(?:from|until)\s+\d{4}-/i.test(rest))throw bad('首次时间和截止时间必须包含日期和时间');
  if(rest)result.text=rest.replace(/^--\s+/,'');
  return {first_at:null,until:null,...result};
}

/** Only the human command endpoint parses slash syntax. Never parse a timer's payload. */
export function parseTimerCommand(input:string):Data{
  const value=input.trim().replace(/^\/timer(?:\s+|$)/i,'');
  if(!value||value==='list')return {operation:'list'};
  const m=/^(\S+)(?:\s+(\S+))?(?:\s+([\s\S]+))?$/.exec(value)!;
  const verb=m[1].toLowerCase(),arg=m[2]??'',tail=m[3]??'';
  if(verb==='at'||verb==='every')return {operation:'create',...schedule(value)};
  if(verb==='history')return {operation:'history',...(arg?{before:commandId(arg)}:{})};
  if((verb==='approve'||verb==='reject')&&!tail)return {operation:verb,proposal_id:commandId(arg)};
  if(['pause','resume','delete','show'].includes(verb)&&!tail)return {operation:verb,timer_id:commandId(arg)};
  if(verb==='edit'){
    const timer_id=commandId(arg);
    if(!tail)return {operation:'show',timer_id,edit:true};
    const body=/^text\s+([\s\S]+)$/.exec(tail);
    return {operation:'edit',timer_id,...(body?{text:body[1]}:schedule(tail))};
  }
  throw bad('未知定时命令。使用 /timer 查看列表和用法');
}

export type TimerSpec={text:string;kind:'once';at:number}|{
  text:string;kind:'interval';interval_seconds:number;first_at:number|null;until:number|null;
};
export function readSpec(input:Data,old?:TimerSpec):TimerSpec{
  const text=input.text===undefined?old?.text:input.text;
  if(typeof text!=='string'||!text.trim())throw bad('请填写要发送给模型的正文');
  if(jsonBytes(text)>CHAT_EVENT_BYTES-4096)throw bad('定时正文超出事件大小限制');
  const kind=input.kind??old?.kind;
  if(kind==='once'){
    if(input.interval_seconds!==undefined||input.first_at!==undefined||input.until!==undefined)
      throw bad('单次定时只需要发送时间');
    const at=input.at===undefined&&old?.kind==='once'?old.at:timerInstant(input.at);
    return {kind,text,at};
  }
  if(kind!=='interval'||input.at!==undefined)throw bad('请选择单次或循环定时');
  const previous=old?.kind==='interval'?old:undefined;
  const seconds=input.interval_seconds??previous?.interval_seconds;
  if(typeof seconds!=='number'||!Number.isSafeInteger(seconds)||seconds<30)
    throw bad('循环间隔最短 30 秒，请填写整数秒');
  const optional=(v:unknown,prior?:number|null)=>v===undefined?prior??null:v===null?null:timerInstant(v);
  const first_at=optional(input.first_at,previous?.first_at);
  const until=optional(input.until,previous?.until);
  return {kind,text,interval_seconds:seconds,first_at,until};
}

/** Calendar changes re-anchor the period. Changing only the text or cutoff does not. */
export function firstTick(spec:TimerSpec,now:number,old?:TimerSpec,anchor?:number):number{
  if(spec.kind==='once'){
    if(spec.at<=now)throw bad('单次发送时间必须在未来');
    return spec.at;
  }
  const same=old?.kind==='interval'&&old.first_at===spec.first_at;
  const keep=same&&old.interval_seconds===spec.interval_seconds&&anchor!==undefined;
  const first=keep?anchor:same&&spec.first_at!==null&&spec.first_at<=now?now+spec.interval_seconds*1000:
    spec.first_at??now+spec.interval_seconds*1000;
  if(!keep&&first<=now)throw bad('首次发送时间必须在未来');
  if(!Number.isFinite(new Date(first+spec.interval_seconds*1000).getTime()))throw bad('循环间隔超出可用时间范围');
  if(spec.until!==null&&spec.until<first)throw bad('截止时间不能早于首次发送时间');
  return first;
}
export function nextTick(spec:TimerSpec,anchor:number,after:number):number|null{
  if(spec.kind==='once')return anchor>after?anchor:null;
  const period=spec.interval_seconds*1000;
  const next=anchor>after?anchor:anchor+(Math.floor((after-anchor)/period)+1)*period;
  return spec.until!==null&&next>spec.until?null:next;
}
export function latestTick(spec:TimerSpec,anchor:number,now:number){
  if(spec.kind==='once')return anchor;
  const period=spec.interval_seconds*1000;
  return anchor+Math.floor((Math.min(spec.until??now,now)-anchor)/period)*period;
}
