import {defaultOptions} from 'tus-js-client';

// One request per storage block. Only a successful PATCH or HEAD acknowledges bytes.
const block=256*1024,protocols=new Map();
function base64(buffer){let binary='';const data=new Uint8Array(buffer);for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(binary);}
function metadata(text){return base64(new TextEncoder().encode(text));}
function retryAfter(value){
  if(!value)return 0;
  return /^\d+$/.test(value)?Number(value)*1000:Math.max(0,Date.parse(value)-Date.now())||0;
}
function wait(ms,signal,allowWake){
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(done,ms);
    function wake(e){if(e.type==='online'||e.detail==='ready')done();}
    function done(){
      clearTimeout(timer);
      signal.removeEventListener('abort',done);
      window.removeEventListener('online',wake);
      window.removeEventListener('workbench:connection',wake);
      if(signal.aborted)reject(signal.reason);else resolve();
    }
    signal.addEventListener('abort',done,{once:true});
    if(allowWake){
      window.addEventListener('online',wake);
      window.addEventListener('workbench:connection',wake);
    }
  });
}
function safeAddress(url,endpoint){
  if(!url)return;
  try{
    const u=new URL(url,endpoint);
    if(!u.username&&!u.password&&u.origin===endpoint.origin&&!u.search&&!u.hash&&
       u.pathname.startsWith(endpoint.pathname+'/')&&/^a[1-9]\d*$/.test(u.pathname.slice(endpoint.pathname.length+1)))return u.href;
  }catch{}
}

// Retain old tus-js-client fingerprints until the authenticated resource is confirmed.
// Keep the creation key across a lost POST response, even when no URL was received.
async function resumeRecord(job,chatId,endpoint){
  const f=job.file,fingerprint=['computer-bridge',chatId,f.name,f.type,f.size,f.lastModified].join('|');
  const key='bridge:upload:'+document.documentElement.dataset.previewScope+':'+fingerprint;
  let previous;
  try{previous=JSON.parse(localStorage.getItem(key));}catch{}
  if(previous?.key&&/^[a-zA-Z0-9_.:-]{1,200}$/.test(previous.key)){
    job.key=previous.key;
    job.uploadUrl=safeAddress(previous.url,endpoint);
    job.legacy=previous.legacy;
  }else if(!job.uploadUrl){
    const entries=await defaultOptions.urlStorage.findUploadsByFingerprint(fingerprint).catch(()=>[]);
    const old=entries.find(entry=>safeAddress(entry.uploadUrl,endpoint));
    if(old){job.uploadUrl=safeAddress(old.uploadUrl,endpoint);job.legacy=old.urlStorageKey;}
  }
  return {
    save(){try{localStorage.setItem(key,JSON.stringify({key:job.key,url:job.uploadUrl,legacy:job.legacy}));}catch{}},
    async clear(){
      try{if(JSON.parse(localStorage.getItem(key))?.key===job.key)localStorage.removeItem(key);}catch{}
      if(job.legacy?.startsWith('tus::'+fingerprint+'::'))await defaultOptions.urlStorage.removeUpload(job.legacy).catch(()=>{});
    }
  };
}
function offsetFrom(response,size){
  const value=response.headers.get('Upload-Offset');
  if(!/^\d+$/.test(value??'')||Number(value)>size)throw Error('服务器返回的上传进度无效');
  return Number(value);
}
export async function uploadAttachment(job,{chatId,csrf,api,progress,signal,phase=()=>{}}){
  const file=job.file,size=file.size,endpoint=new URL('/chat/uploads/'+encodeURIComponent(chatId),location.href);
  const requestSignal=()=>AbortSignal.any([signal,AbortSignal.timeout(45000)]);
  function offline(error){
    if(error instanceof TypeError)error.network=true;
    throw error;
  }
  const command=(action,args)=>api(action,args,requestSignal()).catch(offline);
  async function request(method,url,headers={},body){
    const response=await fetch(url,{method,credentials:'same-origin',cache:'no-store',redirect:'error',signal:requestSignal(),
      headers:{'Tus-Resumable':'1.0.0','X-CSRF-Token':csrf,...headers},body}).catch(offline);
    if(method==='OPTIONS'&&[404,405,501].includes(response.status))return false;
    if(!response.ok){
      const status=response.status;
      const message=status===410?'上传已过期，请重新选择文件':status===404?'附件或对话已不存在，请重新选择文件':
        status===401?'登录已失效，请重新登录':status===403?'没有上传权限':status===413?'附件超过大小限制':
        status===429&&method==='POST'?'未完成的附件过多，请稍后重试':'附件上传失败（HTTP '+status+'）';
      void response.body?.cancel();
      throw Object.assign(Error(message),{method,status,retry:retryAfter(response.headers.get('Retry-After'))});
    }
    return response;
  }
  async function legacy(){
    const upload=await command('upload-start',{chat_id:chatId,name:file.name||'附件',size,mime_type:file.type||'application/octet-stream',request_key:job.key});
    for(let offset=upload.attachment.offset;upload.attachment.state!=='ready'&&offset<size;){
      signal.throwIfAborted();
      const data=await file.slice(offset,offset+upload.chunk_size).arrayBuffer();
      const written=await command('upload-chunk',{chat_id:chatId,attachment_id:upload.attachment.id,offset,data:base64(data)});
      offset=written.next_offset;ack(offset);
    }
    phase('verifying');
    return (await command('upload-complete',{chat_id:chatId,attachment_id:upload.attachment.id})).attachment;
  }
  let failures=0;
  function ack(offset){
    if(offset>(job.offset??0))failures=0;
    job.offset=offset;progress(offset,size);
  }
  async function transfer(){
    if(!protocols.has(chatId)){
      const options=await request('OPTIONS',endpoint);
      protocols.set(chatId,!!options&&!!options.headers.get('Tus-Version')?.split(',').some(v=>v.trim()==='1.0.0'));
    }
    if(!protocols.get(chatId))return legacy();
    job.record??=await resumeRecord(job,chatId,endpoint);
    signal.throwIfAborted();
    if(!job.uploadUrl){
      job.record.save();
      const create=await request('POST',endpoint,{'Upload-Length':String(size),'Idempotency-Key':job.key,
        'Upload-Metadata':'filename '+metadata(file.name||'附件')+',filetype '+metadata(file.type||'application/octet-stream')});
      job.uploadUrl=safeAddress(create.headers.get('Location'),endpoint);
      if(!job.uploadUrl)throw Error('上传资源地址无效');
      job.record.save();
    }
    // A failed HEAD must never be converted to an implicit new POST.
    const head=await request('HEAD',job.uploadUrl);
    if(head.headers.get('Upload-Length')!==String(size))throw Error('续传文件大小不一致');
    let offset=offsetFrom(head,size);ack(offset);
    while(offset<size){
      const end=Math.min(size,offset+block-offset%block);
      if(end===size)phase('finalizing');
      const response=await request('PATCH',job.uploadUrl,{'Content-Type':'application/offset+octet-stream',
        'Upload-Offset':String(offset)},file.slice(offset,end));
      if(offsetFrom(response,size)!==end)throw Error('服务器确认的分片长度不一致');
      offset=end;ack(offset);
    }
    phase('verifying');
    const attachment_id=new URL(job.uploadUrl).pathname.split('/').at(-1);
    const {attachment}=await command('upload-complete',{chat_id:chatId,attachment_id});
    if(attachment?.state!=='ready'||attachment.id!==attachment_id)throw Error('附件尚未完成校验');
    await job.record.clear();
    return attachment;
  }
  for(;;){
    signal.throwIfAborted();
    try{return await transfer();}
    catch(error){
      signal.throwIfAborted();
      const {status,method}=error;
      if(status===410||status===404){
        await job.record?.clear();job.expired=true;
        throw error;
      }
      const after=error.retry||retryAfter(error.retryAfter);
      const retryable=error.name==='TimeoutError'||error.network||status===408||
        status===409&&method==='PATCH'||status===429&&(method!=='POST'||after>0)||status>=500;
      if(!retryable)throw error;
      phase(status===503||error.failoverPaused?'service':'reconnecting');
      const delay=Math.min(15000,1000*2**Math.min(failures++,4));
      await wait(Math.max(delay,after),signal,!after);
    }
  }
}
window.bridgeChatUploads={upload:uploadAttachment};
