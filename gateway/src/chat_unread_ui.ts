// Embedded in the human chat page alongside its existing HTTP and live clients.
export const chatUnreadStyles = `
.chat-list-item{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:7px}
.chat-list-item strong,.chat-list-item .chat-list-meta{grid-column:1}
.chat-list-item .chat-unread{grid-column:2;grid-row:1 / span 2;justify-self:end;border-radius:99px;padding:1px 6px;min-width:18px;background:#d13d4b;color:#fff;font:600 11px/17px system-ui;text-align:center}
.chat-unread[hidden]{display:none}
`;

export const chatUnreadScript = String.raw`
  const badges=new Map(), dirtyBadges=new Set();
  let listSocket=null,listReconnect=null,listBackoff=0,badgeTimer=null,fetchingBadges=false;
  let visibleTail=0,tailGeneration=-1,readFrame=0,readSending=false,readRetry=null;
  const inactive=()=>document.hidden||window.bridgeWorkbenchActive===false||stopped||authExpired;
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
  function badgeLater(delay=0){
    if(badgeTimer===null&&!fetchingBadges&&dirtyBadges.size&&!inactive())badgeTimer=setTimeout(refreshBadges,delay);
  }
  async function refreshBadges(){
    badgeTimer=null;if(inactive()||fetchingBadges)return;
    const ids=[...dirtyBadges].slice(0,100);if(!ids.length)return;
    ids.forEach(id=>dirtyBadges.delete(id));fetchingBadges=true;let delay=0;
    try{
      const res=await api('unread',{chat_ids:ids});
      const returned=new Set();for(const row of res.chats){returned.add(row.chat_id);applyCounts(row);}
      for(const id of ids)if(!returned.has(id)){list.querySelector('[data-chat-id="'+id+'"]')?.remove();badges.delete(id);}
    }catch{ids.forEach(id=>dirtyBadges.add(id));delay=2000;}
    finally{fetchingBadges=false;badgeLater(delay);}
  }
  function refreshVisibleCounts(){
    for(const row of list.querySelectorAll('[data-chat-id]'))dirtyBadges.add(row.dataset.chatId);
    badgeLater();
  }
  function closeListSocket(){
    clearTimeout(listReconnect);listReconnect=null;clearTimeout(badgeTimer);badgeTimer=null;
    clearTimeout(readRetry);readRetry=null;
    if(listSocket){const s=listSocket;listSocket=null;s.onclose=null;s.close(1000,'List inactive');}
  }
  function connectListSocket(){
    if(inactive()||listSocket)return;
    const url=new URL('/chat/live?scope=list',location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';
    const s=new WebSocket(url);listSocket=s;
    s.onmessage=e=>{
      if(s!==listSocket)return;let v;try{v=JSON.parse(e.data);}catch{return;}
      if(v.type==='chat.list.ready'){listBackoff=0;refreshVisibleCounts();queueRead();}
      if(v.type==='chat.list.changed'&&/^t[1-9]\d*$/.test(v.chat_id)&&list.querySelector('[data-chat-id="'+v.chat_id+'"]')){
        dirtyBadges.add(v.chat_id);badgeLater();
      }
    };
    s.onclose=e=>{
      if(listSocket!==s)return;listSocket=null;
      if([1008,4401,4403].includes(e.code)){authExpired=true;closeLive();errors(new Error('聊天授权已失效，请重新登录'));return;}
      if(!inactive())listReconnect=setTimeout(connectListSocket,Math.min(1000*2**listBackoff++,15000));
    };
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
