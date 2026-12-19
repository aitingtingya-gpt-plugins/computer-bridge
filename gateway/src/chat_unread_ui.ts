export const chatUnreadBadgeStyles = `
.chat-unread{border-radius:99px;padding:1px 6px;min-width:18px;background:#d13d4b;color:#fff;font:600 11px/17px system-ui;text-align:center}
.chat-unread[hidden]{display:none}
`;

export const chatUnreadStyles = `
.chat-list-item{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:7px}
.chat-list-item strong,.chat-list-item .chat-list-meta{grid-column:1}
.chat-list-item .chat-unread{grid-column:2;grid-row:1 / span 2;justify-self:end}
.chat-device-picker{flex:1;min-width:0;position:relative}
.chat-device-picker:has(.chat-unread:not([hidden])) select{padding-inline-end:65px}
.chat-device-picker .chat-unread{position:absolute;inset-inline-end:34px;top:50%;transform:translateY(-50%);pointer-events:none}
`;

export const chatUnreadScript = String.raw`
  const unreadShell=window.top.bridgeWorkbench;
  let stopListWatching=null;
  let visibleTail=0,tailGeneration=-1,readFrame=0,readSending=false,readRetry=null;
  const inactive=()=>document.hidden||window.bridgeWorkbenchActive===false||stopped||authExpired;
  function showOtherUnread(){
    const n=unreadShell.unreadTotal(device),badge=$('chat-other-unread');
    badge.hidden=!n;setText(badge,n>99?'99+':String(n));
    const label=n?'其他设备 '+n+' 条未读':'';
    badge.title=label;
    deviceSelect.setAttribute('aria-label',label?'选择电脑，'+label:'选择电脑');
    for(const item of initial.devices)renderDeviceUnread(item.id,unreadShell.unreadForDevice(item.id));
  }
  function renderUnread(row){
    if(!row)return;
    const item=list.querySelector('[data-chat-id="'+row.chat_id+'"]');
    if(row.removed){item?.remove();return;}
    const badge=item?.querySelector('.chat-unread');if(!badge)return;
    const n=Math.max(0,row.ai_seq-row.read_ai_seq);badge.hidden=!n;
    setText(badge,n>99?'99+':String(n));
    badge.setAttribute('aria-label',n+' 条未读');badge.title=n+' 条未读';
  }
  function applyCounts(row,revision){
    const id=row.chat_id??row.id;
    if(!Number.isSafeInteger(row.ai_seq)||!Number.isSafeInteger(row.read_ai_seq))return;
    unreadShell.updateUnread({chat_id:id,device_id:row.device_id,ai_seq:row.ai_seq,read_ai_seq:row.read_ai_seq},revision);
    // A list refresh may have replaced a DOM element without changing its count.
    renderUnread(unreadShell.unreadRow(id));
  }
  function closeListUnread(){
    clearTimeout(readRetry);readRetry=null;
    stopListWatching?.();stopListWatching=null;
  }
  function connectListUnread(){
    if(inactive()||stopListWatching)return;
    stopListWatching=unreadShell.watchUnread((row,snapshot,reset)=>{
      if(reset){
        for(const badge of list.querySelectorAll('.chat-unread'))badge.hidden=true;
      }
      for(const value of snapshot||[row])renderUnread(value);
      showOtherUnread();queueRead();
    });
    showOtherUnread();
  }
  function canRead(){
    return chat&&tailGeneration===generation&&!inactive()&&document.hasFocus()&&messages.clientHeight>0
      &&messages.scrollHeight-messages.scrollTop-messages.clientHeight<4
      &&!document.querySelector('dialog[open],.chat-layout[data-drawer=true]')
      &&claimPicker.hidden&&$('chat-slash-menu').hidden;
  }
  function queueRead(){
    if(readFrame||readSending||readRetry!==null||!canRead()||visibleTail<=(unreadShell.unreadRow(chat.id)?.read_ai_seq??0))return;
    // Allow an actual foreground paint between applying a sync batch and acknowledging it.
    readFrame=requestAnimationFrame(()=>{readFrame=requestAnimationFrame(()=>{readFrame=0;void markRenderedRead();});});
  }
  async function markRenderedRead(){
    if(readSending||!canRead())return;
    const id=chat.id,through=visibleTail,device_id=chat.device_id,revision=unreadShell.unreadRevision();
    if(through<=(unreadShell.unreadRow(id)?.read_ai_seq??0))return;
    readSending=true;
    try{applyCounts({...await api('read',{chat_id:id,through_ai_seq:through}),device_id},revision);}
    catch{if(!inactive())readRetry=setTimeout(()=>{readRetry=null;queueRead();},2000);}
    finally{readSending=false;queueRead();}
  }
  function renderedTail(value){
    if(value.more||!Number.isSafeInteger(value.through_ai_seq))return;
    visibleTail=value.through_ai_seq;tailGeneration=generation;queueRead();
  }
  let checkingUnread=false;
  async function reconcileUnread(){
    if(inactive()||checkingUnread)return;
    const revision=unreadShell.unreadRevision(),ids=new Set(unreadShell.unreadIds());
    if(chat)ids.add(chat.id);
    checkingUnread=true;
    try{
      const pending=[...ids];
      while(pending.length&&!inactive()&&revision===unreadShell.unreadRevision()){
        const part=pending.splice(0,100);
        const {chats}=await api('unread',{chat_ids:part});
        if(revision!==unreadShell.unreadRevision())return;
        const known=new Set(chats.map(row=>row.chat_id));
        for(const row of chats)applyCounts({...row,device_id:unreadShell.unreadRow(row.chat_id)?.device_id},revision);
        for(const id of part)if(!known.has(id))unreadShell.updateUnread({chat_id:id,removed:true},revision);
      }
    }catch{/* A reconnect supplies an authorized snapshot. */}
    finally{checkingUnread=false;}
  }
  window.addEventListener('focus',()=>{queueRead();void reconcileUnread();});
  window.addEventListener('online',reconcileUnread);
  window.addEventListener('workbench:activate',reconcileUnread);
  messages.addEventListener('scroll',queueRead,{passive:true});
  document.addEventListener('close',queueRead,true);
  const coverageObserver=new MutationObserver(queueRead);
  coverageObserver.observe(document.querySelector('.chat-layout'),{attributes:true,attributeFilter:['data-drawer']});
  for(const overlay of [claimPicker,$('chat-slash-menu')])coverageObserver.observe(overlay,{attributes:true,attributeFilter:['hidden']});
`;
