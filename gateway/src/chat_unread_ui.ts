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
  const badges=new Map(), unreadShell=window.top.bridgeWorkbench;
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
  function applyCounts(row){
    const id=row.chat_id??row.id;if(!Number.isSafeInteger(row.ai_seq)||!Number.isSafeInteger(row.read_ai_seq))return;
    const old=badges.get(id);
    const ai=Math.max(old?.ai??0,row.ai_seq),read=Math.max(old?.read??0,row.read_ai_seq);
    badges.set(id,{ai,read});
    const badge=list.querySelector('[data-chat-id="'+id+'"] .chat-unread');if(!badge)return;
    const n=Math.max(0,ai-read);badge.hidden=!n;
    setText(badge,n>99?'99+':String(n));
    badge.setAttribute('aria-label',n+' 条未读');badge.title=n+' 条未读';
  }
  function removeUnread(id){
    list.querySelector('[data-chat-id="'+id+'"]')?.remove();
    badges.delete(id);
  }
  function closeListUnread(){
    clearTimeout(readRetry);readRetry=null;
    stopListWatching?.();stopListWatching=null;
  }
  function connectListUnread(){
    if(inactive()||stopListWatching)return;
    stopListWatching=unreadShell.watchUnread((row,snapshot,reset)=>{
      if(reset){
        badges.clear();
        for(const badge of list.querySelectorAll('.chat-unread'))badge.hidden=true;
      }
      for(const value of snapshot||[row]){
        if(value.removed)removeUnread(value.chat_id);
        else applyCounts(value);
      }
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
    if(readFrame||readSending||readRetry!==null||!canRead()||visibleTail<=(badges.get(chat.id)?.read??0))return;
    // Allow an actual foreground paint between applying a sync batch and acknowledging it.
    readFrame=requestAnimationFrame(()=>{readFrame=requestAnimationFrame(()=>{readFrame=0;void markRenderedRead();});});
  }
  async function markRenderedRead(){
    if(readSending||!canRead())return;
    const id=chat.id,through=visibleTail;if(through<=(badges.get(id)?.read??0))return;
    readSending=true;
    try{applyCounts(await api('read',{chat_id:id,through_ai_seq:through}));}
    catch{if(!inactive())readRetry=setTimeout(()=>{readRetry=null;queueRead();},2000);}
    finally{readSending=false;queueRead();}
  }
  function renderedTail(value){
    if(value.more||!Number.isSafeInteger(value.through_ai_seq))return;
    visibleTail=value.through_ai_seq;tailGeneration=generation;queueRead();
  }
  window.addEventListener('focus',queueRead);
  messages.addEventListener('scroll',queueRead,{passive:true});
  document.addEventListener('close',queueRead,true);
  const coverageObserver=new MutationObserver(queueRead);
  coverageObserver.observe(document.querySelector('.chat-layout'),{attributes:true,attributeFilter:['data-drawer']});
  for(const overlay of [claimPicker,$('chat-slash-menu')])coverageObserver.observe(overlay,{attributes:true,attributeFilter:['hidden']});
`;
