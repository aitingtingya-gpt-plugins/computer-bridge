import {Buffer} from 'node:buffer';
/** Portable logical records for the Worker/Node adapter boundary.
 * Control-plane fencing and consistency checks are the caller's responsibility.
 * OAuth values are opaque strings. CF attachment :hash rows remain hub rows. */
const chunk=/^chat-chunk:(t[1-9]\d*):(a[1-9]\d*):(\d{10})$/;
const nodeAlarm='runtime:alarm';
const validBytes=/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const validAlarm=t=>t===null||Number.isSafeInteger(t)&&t>0;
const from64=s=>{
  if(typeof s!=='string'||!validBytes.test(s))throw Error('invalid attachment encoding');
  const bytes=Buffer.from(s,'base64');
  if(bytes.toString('base64')!==s)throw Error('noncanonical attachment encoding');
  return bytes;
};
function validateOAuth({key,value,expires,metadata}){
  if(typeof key!=='string'||!key.length||typeof value!=='string'||
      !(expires===null||Number.isSafeInteger(expires)&&expires>0))throw Error('invalid OAuth record');
  return {kind:'oauth',key,value,expires,metadata:metadata??null};
}
function attachment(chat,id,index,bytes){
  if(!/^t[1-9]\d*$/.test(chat)||!/^a[1-9]\d*$/.test(id)||!Number.isSafeInteger(index)||index<0||index>9999999999||!(bytes instanceof Uint8Array))
    throw Error('invalid attachment record');
  return {kind:'attachment',chat,id,index,bytes};
}
function parseHub(key,value){
  if(typeof key!=='string'||!key.length)throw Error('invalid hub key');
  return {kind:'hub',key,value};
}
export async function* fromWorker(source){
  const alarm=await source.alarm();
  if(!validAlarm(alarm))throw Error('invalid source alarm');
  yield {kind:'alarm',time:alarm};
  for await(const {key,value} of source.hub()){
    const m=chunk.exec(key);
    if(m)yield attachment(m[1],m[2],Number(m[3]),from64(value));
    else{
      if(key===nodeAlarm)throw Error('unexpected Node runtime alarm in Worker data');
      yield parseHub(key,value);
    }
  }
  for await(const row of source.oauth())yield validateOAuth(row);
}
export async function* fromNode(source){
  const alarm=await source.alarm();
  if(!validAlarm(alarm))throw Error('invalid source alarm');
  yield {kind:'alarm',time:alarm};
  for await(const {key,value} of source.hub()){
    if(key===nodeAlarm)continue;
    if(chunk.test(key))throw Error('unexpected Worker attachment payload in Node data');
    yield parseHub(key,value);
  }
  for await(const {chat,id,index,bytes} of source.attachments())yield attachment(chat,id,index,bytes);
  for await(const row of source.oauth())yield validateOAuth(row);
}
export async function writeStaged(runtime,target,source){
  if(runtime!=='worker' && runtime!=='node')throw Error('unknown destination runtime');
  let alarm,count=0;
  // The target must be an empty inactive generation, never a live gateway.
  for await(const item of source){
    switch(item.kind){
      case 'alarm':
        if(alarm!==undefined||count!==0||!validAlarm(item.time))throw Error('unexpected alarm record');
        alarm=item.time;break;
      case 'hub':
        if(item.key===nodeAlarm||chunk.test(item.key))throw Error('reserved hub key in logical snapshot');
        await target.putHub(item.key,item.value);break;
      case 'oauth':{
        const {key,value,expires,metadata}=validateOAuth(item);
        await target.putOAuth(key,value,{expires,metadata});break;
      }
      case 'attachment':{
        const {chat,id,index,bytes}=attachment(item.chat,item.id,item.index,item.bytes);
        if(runtime==='node')await target.putAttachment(chat,id,index,bytes);
        else await target.putHub('chat-chunk:'+chat+':'+id+':'+String(index).padStart(10,'0'),Buffer.from(bytes).toString('base64'));
        break;
      }
      default:throw Error('unknown logical record');
    }
    count++;
  }
  if(alarm===undefined)throw Error('snapshot alarm record missing');
  // Persist the intended wake only. A suspended destination must not allow
  // this alarm or any producers to run before the coordinator commits.
  await target.stageAlarm(alarm);
  return {complete:true,count};
}
