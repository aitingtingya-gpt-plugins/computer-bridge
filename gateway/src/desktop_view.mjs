const stages={
  switch:'正在切换到所选桌面…',capture:'正在截图…',restore:'正在切回原桌面…',transfer:'正在接收截图…',
};
const messages={
  device_offline:'这台电脑已离线，请在连接后重试',connection_interrupted:'连接中断，请重新查看桌面',
  request_pending:'等待电脑响应超时，请稍后重新查看',migration_pending:'服务器正在切换，请在远控恢复后重试',
  migration_source_fenced:'服务器正在切换，请在远控恢复后重试',
  device_forbidden:'已失去这台电脑的远控权限',account_unavailable:'登录已过期，请重新登录',
};
const dimensions=t=>t.width+' × '+t.height;
const nameOf=t=>t.screen_name+' · '+t.desktop_name;
function problem(e){
  const code=e.code||e.error;
  return Object.assign(new Error(messages[code]||e.message||e.error||'无法查看桌面，请重试'),{code});
}
async function receive(response,onStage){
  const reader=response.body.getReader(),decoder=new TextDecoder();
  const pieces=[];
  try{
    while(true){
      const {value,done}=await reader.read();
      if(done)throw Error('截图传输中断，请重新查看');
      const lines=decoder.decode(value,{stream:true}).split('\n');
      pieces.push(lines[0]);
      for(let i=1;i<lines.length;i++){
        const event=JSON.parse(pieces.join(''));pieces.length=0;pieces.push(lines[i]);
        if(event.error)throw problem(event);
        if(event.result)return event.result;
        if(stages[event.stage])onStage(stages[event.stage]);
      }
    }
  }finally{reader.releaseLock()}
}

export function mountDesktopView({csrf,device,option,el,btn,glyph}){
  const $=id=>document.getElementById('fm-desktop'+id);
  const dialog=$(''),title=$('-title'),machine=$('-device'),body=$('-content'),actions=$('-actions');
  const buttons=['fm-view-desktop','fm-phone-desktop'].map(id=>document.getElementById(id));
  let job,imageUrl,count=0;
  function release(){
    job?.abort();job=undefined;
    if(imageUrl)URL.revokeObjectURL(imageUrl);
    imageUrl=undefined;
    body.replaceChildren();actions.replaceChildren();actions.hidden=true;
    delete dialog.dataset.image;
  }
  function close(){
    release();
    dialog.close();
    for(const button of buttons)button.setAttribute('aria-expanded','false');
  }
  function action(label,symbol,run,primary=false){
    const button=btn(null,run);
    if(symbol)button.append(glyph(symbol));
    button.append(el('span',label));
    if(primary)button.className='is-primary';
    actions.append(button);actions.hidden=false;
    return button;
  }
  function showTargets({targets,notice}){
    if(!targets?.length)throw Error('没有可查看的桌面');
    count=targets.length;
    title.textContent='选择屏幕和桌面';
    const groups=new Map();
    for(const target of targets){
      if(!groups.has(target.screen)){
        const group=el('section'),header=el('h3');
        header.append(glyph('device'),el('span',target.screen_name),el('small',dimensions(target)));
        group.append(header);body.append(group);groups.set(target.screen,group);
      }
      const row=btn(null,()=>load(target));
      row.className='desktop-choice';
      row.dataset.current=String(target.current);
      row.append(el('span',target.desktop_name),el('small',target.current?'当前显示':'截后切回'),glyph('forward'));
      groups.get(target.screen).append(row);
    }
    if(notice)body.append(el('p',notice));
    body.querySelector('button')?.focus({preventScroll:true});
  }
  async function showImage(target,shot,request,notice){
    const raw=atob(shot.jpeg),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const image=el('img'),frame=el('div');
    image.src=imageUrl=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
    image.alt=nameOf(target)+'的截图';image.draggable=false;
    await image.decode();
    if(job!==request)return;
    const time=new Date(shot.captured_at).toLocaleTimeString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'});
    machine.textContent+=' · '+dimensions(shot)+' · '+time;
    dialog.dataset.image='true';
    frame.className='desktop-frame';frame.append(image);
    body.replaceChildren(frame);
    if(shot.restore==='failed'){
      const warning=el('p','已截图，但无法确认已切回原桌面，请检查电脑当前桌面。');
      warning.setAttribute('role','alert');body.append(warning);
    }else if(notice)body.append(el('p',notice));
    const zoom=action('原图',null,()=>{
      const actual=frame.classList.toggle('actual');
      zoom.firstChild.textContent=actual?'适应':'原图';
      zoom.setAttribute('aria-pressed',String(actual));
    });
    zoom.setAttribute('aria-label','切换原始大小和适应窗口');zoom.setAttribute('aria-pressed','false');
    if(count>1)action('换个桌面',null,()=>load(null,true));
    action('再截一张','refresh',()=>load(target),true);
  }
  async function load(target=null,choose=false,notice=''){
    release();
    const id=device(),request=job=new AbortController();
    const name=option(id).textContent.replace(/ · 离线$/,'');
    title.textContent=target?nameOf(target):'查看桌面';machine.textContent=name;
    const status=el('div',target?'正在连接电脑…':'正在读取屏幕和桌面…');
    status.className='desktop-status';status.setAttribute('role','status');body.append(status);
    const timer=setTimeout(()=>request.abort('timeout'),target?50000:20000);
    const current=()=>job===request&&id===device()&&dialog.open;
    try{
      const payload=target?{device:id,action:'capture',screen:target.screen,desktop:target.desktop}:{device:id,action:'list'};
      const response=await fetch('/manage/files/desktop',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},
        body:JSON.stringify(payload),cache:'no-store',signal:request.signal});
      if(!current())return;
      if(!response.ok)throw problem(await response.json().catch(()=>({error:'无法连接电脑，请重试'})));
      if(!target){
        const result=await response.json();
        if(!current())return;
        count=result.targets?.length||0;
        if(count===1&&!choose)return load(result.targets[0],false,result.notice);
        body.replaceChildren();showTargets(result);
      }else{
        const shot=await receive(response,stage=>{status.textContent=stage});
        if(current())await showImage(target,shot,request,notice);
      }
    }catch(e){
      if(!current())return;
      const hint=request.signal.reason==='timeout'?'等待电脑响应超时，请稍后重试':
        e.name==='TypeError'?'连接中断，请重新查看桌面':e.message;
      release();
      const error=el('div',hint);error.setAttribute('role','alert');error.className='desktop-error';body.append(error);
      if(!['device_forbidden','account_unavailable'].includes(e.code))
        action('重新查看','refresh',()=>load(),true);
    }finally{clearTimeout(timer)}
  }
  function open(){
    if(dialog.open||!device())return;
    for(const button of buttons)button.setAttribute('aria-expanded','true');
    dialog.showModal();
    load();
  }
  for(const button of buttons)button.onclick=open;
  $('-close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onclick=e=>{if(e.target===dialog)close()};
  window.addEventListener('pagehide',close);
  window.addEventListener('workbench:access-changed',close);
  window.addEventListener('workbench:deactivate',close);
  window.addEventListener('workbench:connection',e=>{
    if(e.detail==='switching'||e.detail==='sync')close();
  });
  return {close};
}
