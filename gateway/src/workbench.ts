// Each section keeps its live document: drafts, directory navigation, readers and scroll anchors
// survive section changes. Only the first visit creates a document; inactive sections pause work.
import {chatUnreadBadgeStyles} from './chat_unread_ui';

const marks:Record<string,string>={
 devices:'<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8m-4-4v4"/>',
 chat:'<path d="M4 16.7V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-6l-5 4v-4H5a1 1 0 0 1-1-.3Z"/><path d="M8 9h8m-8 4h5"/>',
 files:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M3 10h18"/>',
 settings:'<path d="M4 6h8m4 0h4M4 12h2m4 0h10M4 18h10m4 0h2"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>'
};
export function workbenchNav(scope:string,expires:number):string{
 return '<nav class="wb-nav" aria-label="工作台" data-scope="'+scope+'" data-expires="'+expires+'">'+
 [['devices','/manage','设备'],['chat','/chat','智能体'],['files','/manage/files','远控'],['settings','/manage/settings','设置']].map(([key,url,label])=>
 '<a data-area="'+key+'" href="'+url+'" title="'+label+'" data-page-title="'+(key==='chat'?'聊天':label)+'"><span class="wb-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+marks[key]+'</svg>'+
 (key==='chat'?'<span class="chat-unread wb-chat-unread" hidden></span>':'')+'</span><span>'+label+'</span></a>').join('')+'</nav>';
}
export const workbenchCss=`
${chatUnreadBadgeStyles}

.wb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.wb-panel .dashboard{display:block}.fleet-toolbar,.fleet-toolbar>div,.fleet-heading{display:flex;align-items:center;gap:8px}.fleet-toolbar,.fleet-heading{justify-content:space-between}.fleet-toolbar{margin:0 0 20px;font-size:13px;color:var(--muted)}
.fleet-active-dot{height:7px;width:7px;border-radius:50%;background:#44806a}.fleet-divider{color:#c2cdc7;margin-inline:3px}
.fleet-add{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;background:#e7f1eb;color:#205940}.fleet-add:hover{background:#d8e8df}.fleet-add b{font:20px/1 sans-serif}
.fleet-pair{border:1px solid var(--line);border-radius:16px;padding:22px;width:min(380px,90vw);color:var(--ink);box-shadow:0 15px 55px #092e2426}.fleet-pair::backdrop{background:#1b342b55}.fleet-heading{margin-bottom:16px}.fleet-heading button{color:var(--muted);font-size:23px;background:none;line-height:1;padding:8px}
.wb-panel .device-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))!important}.wb-panel .device-card .chat-device-link{border:0;background:none;padding:4px 4px 4px 0;border-radius:4px}.wb-panel .device-card .chat-device-link:hover{color:#123e30;text-decoration:underline}.wb-panel .chat-device-link svg{width:17px;height:17px;margin-right:4px}.device-update-tools{margin-top:24px}.device-update-tools>button{border:0;background:none;color:var(--muted);font-size:12px;padding:4px 0}.device-update-tools>button:hover{color:var(--accent)}
html:has(.wb-nav){background:#f7f8fa}
body.management-page:has(.wb-nav){--rail:78px;--bottom:0px;--ink:#172c2b;--accent:#176d59;--soft:#e6f2ed;--muted:#647573;--line:#e1e8e5;display:block;position:fixed;inset:0;padding:0;margin:0;min-height:0;height:100dvh;overflow:hidden;background:#fafbf9;color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC',sans-serif}
.wb-nav{position:absolute;z-index:6;inset:0 auto 0 0;width:var(--rail);padding:18px 7px 12px;display:flex;align-items:center;flex-direction:column;gap:5px;background:#f0f4f1;border-right:1px solid var(--line)}
.wb-nav>a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:57px;width:60px;text-align:center;color:#63736d;border-radius:13px;font-size:11px;font-weight:550;line-height:1.4}
.wb-nav>a:hover{background:#e3ece6;color:#245943}.wb-nav>a[aria-current=page]{background:#d8ebe0;color:#14533f}.wb-nav>a:last-child{margin-top:auto}.wb-nav .wb-icon,.wb-nav svg{display:block;width:23px;height:23px;flex:none}
.wb-nav .wb-icon{position:relative;isolation:isolate}.wb-chat-unread{position:absolute;z-index:1;inset-inline-start:50%;bottom:calc(100% - 5px);pointer-events:none}
.wb-connection:not([hidden]){position:absolute;z-index:7;inset-block-start:calc(var(--wb-safe-top,0px) + 8px);inset-inline-start:calc(var(--rail) + (100% - var(--rail))/2);transform:translateX(-50%);width:max-content;max-width:calc(100% - var(--rail) - 24px);padding:8px 14px;border:1px solid var(--line);border-radius:10px;background:#edf6f1;color:#245943;box-shadow:0 2px 8px #172c2b16;font-size:13px;font-weight:600;text-align:center;pointer-events:none}
body.management-page>main.wb-panel,body.management-page>.wb-frame{position:absolute;inset:0 0 var(--bottom) var(--rail);height:auto;width:auto;max-width:none;min-height:0;min-width:0;margin:0;padding:clamp(16px,3vw,44px);overflow:auto;overscroll-behavior:contain;}
body.management-page iframe.wb-frame{border:0;padding:0;width:calc(100% - var(--rail));height:calc(100% - var(--bottom));background:#fafbf9}
body.management-page>main.wb-panel[hidden],.wb-frame[hidden]{display:none!important}
/* Let settings cards grow to their contents and scroll the workbench panel. */
body.settings-page>main.wb-panel{display:block}
body.chat-page>main.wb-panel{padding:0;overflow:hidden}.wb-panel .chat-layout{border:0;border-radius:0}.wb-panel .chat-sidebar{background:#f9faf8}.wb-panel .chat-icon-button,.wb-panel .measure-connection{background:transparent;border:0;color:var(--accent)}.wb-panel .chat-icon-button:hover,.wb-panel .measure-connection:hover{background:var(--soft)}
.wb-panel .device-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}.wb-panel .dashboard{gap:24px}.wb-panel :is(.device-card,.pair-card,.account-card,.updates-panel,.auth-card){box-shadow:none;border-color:var(--line);border-radius:14px}
.wb-panel .device-icon{background:#e9f2ec;border:0;color:#346b54}.wb-panel .device-card>summary{padding-right:0}.wb-panel .chat-device-link{display:inline-flex;align-items:center;margin-right:14px;margin-top:8px;font-size:13px;font-weight:570}.wb-panel .device-top{gap:8px}.wb-panel .pair-card{margin:0}.wb-panel .device-name{margin:0 0 4px}
.wb-panel :is(.module-row,.update-actions) button:not(:hover){background:var(--soft);color:var(--accent);border:0}.wb-panel .wb-group{max-width:1140px;margin-bottom:22px;background:white;border:1px solid var(--line);border-radius:14px;overflow:hidden}.wb-group>summary{display:flex;align-items:center;justify-content:space-between;list-style:none;padding:17px 22px;font-weight:640}.wb-group>summary::-webkit-details-marker{display:none}.wb-group>summary:after{content:'＋';color:var(--muted)}.wb-group[open]>summary:after{content:'−'}.wb-group>div{padding:0 22px 20px}.wb-group .auth-card,.wb-group .updates-panel{padding:0;margin:0;border:0}.wb-group .accounts-layout{gap:20px}.wb-group .updates-panel>div:first-child h2{display:none}.wb-panel .page-footer{margin-top:16px}
html[data-wb-embedded] body.management-page{--rail:0px;--bottom:0px;--wb-safe-top:0px;--wb-safe-left:0px;--wb-safe-right:0px}html[data-wb-embedded] .wb-nav{display:none}
@media(max-width:760px),(pointer:coarse) and (max-width:1024px) and (max-height:500px){
 body.management-page:has(.wb-nav){--rail:0px;--wb-safe-top:env(safe-area-inset-top,0px);--wb-safe-left:env(safe-area-inset-left,0px);--wb-safe-right:env(safe-area-inset-right,0px);--wb-tail:min(12px,env(safe-area-inset-bottom,0px));--bottom:calc(44px + var(--wb-tail));height:var(--wb-visible-height,100dvh);top:var(--wb-visible-top,0px);bottom:auto}
 .wb-nav{box-sizing:border-box;inset:auto 0 0;width:auto;height:var(--bottom);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:0;box-shadow:inset 0 1px var(--line);padding:0 var(--wb-safe-right) var(--wb-tail) var(--wb-safe-left);background:#f9fbf9}
 .wb-nav>a{width:auto;height:44px;min-height:44px;flex-direction:row;gap:6px;white-space:nowrap}.wb-nav>a:last-child{margin:0}.wb-nav>a[aria-current=page]{color:#147653;background:transparent}
 .wb-nav .wb-icon{position:relative;isolation:isolate}.wb-nav>a[aria-current=page] .wb-icon:before{content:'';position:absolute;inset:-3px -4px;z-index:-1;background:#def0e5;border-radius:7px}
 body.management-page>main.wb-panel{padding:16px 12px 10px}.wb-panel .dashboard,.wb-group .accounts-layout{grid-template-columns:minmax(0,1fr)}.wb-group>div{padding-inline:13px}.wb-panel .wb-group{margin-bottom:10px}
 body.chat-page>main.wb-panel{padding:0}
 html[data-wb-embedded] body.management-page:has(.wb-nav){--bottom:0px;--wb-safe-top:0px;--wb-safe-left:0px;--wb-safe-right:0px}
 body.management-page>:is(main.wb-panel,.wb-frame){top:var(--wb-safe-top);left:var(--wb-safe-left);right:var(--wb-safe-right)}
 body.management-page>iframe.wb-frame{width:calc(100% - var(--wb-safe-left) - var(--wb-safe-right));height:calc(100% - var(--bottom) - var(--wb-safe-top))}
}
/* The outer workbench accounts for safe areas once, also around retained frames. */
body.management-page.files-page>main.wb-panel{padding:0;overflow:hidden}
`;
export const workbenchBoot=String.raw`<script>
(()=>{
const embedded=window!==window.top;
if(embedded)document.documentElement.dataset.wbEmbedded='';
window.bridgeWorkbenchActive=!embedded||!window.frameElement?.hidden;
const section=p=>({'/manage':'devices','/chat':'chat','/manage/files':'files','/manage/profile':'settings','/manage/accounts':'settings','/manage/settings':'settings'})[p];
const own=section(location.pathname);
const address=()=>location.pathname+location.search+location.hash;
function unreadFeed(nav,connection,accessChanged){
 const link=nav.querySelector('[data-area=chat]'),badge=link.querySelector('.wb-chat-unread'),listeners=new Set();
 let socket=null,timer=null,backoff=0,closed=false,rows=new Map(),ready=false,pending=null;
 let revision=0;
 function total(except){
  if(!ready)return 0;
  let n=0;for(const row of rows.values())if(!row.removed&&row.device_id!==except)n+=row.ai_seq-row.read_ai_seq;
  return n;
 }
 function forDevice(device){
  if(!ready)return 0;
  let n=0;for(const row of rows.values())if(!row.removed&&row.device_id===device)n+=row.ai_seq-row.read_ai_seq;
  return n;
 }
 function render(){
  const n=total();badge.hidden=!n;badge.textContent=n>99?'99+':String(n);
  link.setAttribute('aria-label',n?link.title+'，'+n+' 条未读':link.title);
 }
 function merge(target,row){
  const old=target.get(row.chat_id);
  if(old?.removed)return old;
  const value=row.removed?row:{chat_id:row.chat_id,device_id:row.device_id??old?.device_id,
    ai_seq:Math.max(old?.ai_seq??0,row.ai_seq),read_ai_seq:Math.max(old?.read_ai_seq??0,row.read_ai_seq)};
  target.set(row.chat_id,value);return value;
 }
 // Both HTTP receipts and socket events update the same authoritative browser row.
 function update(row,expected=revision){
  if(closed||expected!==revision)return;
  const old=rows.get(row.chat_id);
  if(old?.removed)return;
  const value=merge(rows,row);
  if(pending)merge(pending,value);
  if(old&&old.ai_seq===value.ai_seq&&old.read_ai_seq===value.read_ai_seq&&old.device_id===value.device_id&&old.removed===value.removed)return;
  render();for(const fn of listeners)fn(value);
 }
 function connect(){
  clearTimeout(timer);timer=null;
  if(closed||document.hidden||socket)return;
  const url=new URL('/chat/live?scope=list&workbench=1',location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';
  const active=new WebSocket(url);pending=new Map();socket=active;
  let initialized=false;
  active.onmessage=event=>{
   if(socket!==active)return;
   const value=JSON.parse(event.data);
   if(value.type==='workbench.access.changed'){accessChanged();return;}
   if(value.type==='bridge.failover.progress'&&value.progress?.stage){
    if(value.progress.stage==='sync'){
      connection('sync');
      // Replace the authenticated list with the anonymous waiting connection.
      // It closes when the service is ready to supply a fresh authorized snapshot.
      if(initialized)active.close(4000,'Waiting for synchronization');
      return;
    }
    connection(value.progress.stage==='complete'?'ready':'switching');
   }else if(value.type==='chat.list.ready'){
    const next=new Map();
    for(const row of value.chats){
      const old=rows.get(row.chat_id);
      if(old&&(ready||!old.removed))next.set(row.chat_id,old);
      merge(next,row);
    }
    if(pending)for(const row of pending.values())merge(next,row);
    for(const id of rows.keys())if(!next.has(id))next.set(id,{chat_id:id,removed:true});
    rows=next;pending=null;ready=initialized=true;backoff=0;render();connection('ready');
    for(const fn of listeners)fn(null,[...rows.values()]);
   }else if(value.type==='chat.list.changed'){
    if(!initialized){merge(pending,value);return;}
    update(value);
   }
  };
  active.onclose=event=>{
   if(socket!==active)return;socket=null;pending=null;
   if(event.code===1008){accessChanged();stop();return;}
   if(event.code===4001){accessChanged();revision++;ready=false;rows=new Map([...rows.keys()].map(chat_id=>[chat_id,{chat_id,removed:true}]));render();for(const fn of listeners)fn(null,[],true);}
   else connection(event.code===1012?'switching':'retry');
   if(!closed&&!document.hidden)timer=setTimeout(connect,event.code===4001?0:Math.min(1000*2**backoff++,15000));
  };
 }
 function suspend(){clearTimeout(timer);timer=null;const active=socket;socket=null;pending=null;active?.close(1000,'Workbench inactive');}
 function clearRows(){revision++;const removed=[...rows.keys()].map(chat_id=>({chat_id,removed:true}));rows.clear();ready=false;render();for(const fn of listeners)fn(null,removed);}
 function stop(){closed=true;suspend();clearRows();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else connect();});
 addEventListener('pagehide',suspend);
 addEventListener('pageshow',connect);
 return {connect,stop,updateUnread:update,unreadRevision:()=>revision,unreadRow:id=>rows.get(id),
  unreadIds:()=>[...rows.values()].filter(r=>!r.removed).map(r=>r.chat_id),
  unreadTotal:total,unreadForDevice:forDevice,watchUnread(fn){listeners.add(fn);if(ready)fn(null,[...rows.values()]);return ()=>listeners.delete(fn);}};
}
function start(){
 const nav=document.querySelector('.wb-nav');if(!nav)return;
 const scope=nav.dataset.scope;document.documentElement.dataset.previewScope=scope;
 const panel=document.querySelector('main.wb-panel');
 const nativeReplace=history.replaceState.bind(history);
 const w=embedded?parent:window;
 document.addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  const a=e.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download'))return;
  const url=new URL(a.href,location.href);if(url.origin!==location.origin||!section(url.pathname)||url.searchParams.has('bind'))return;
  if(a.closest('.wb-nav')||a.classList.contains('chat-device-link')){e.preventDefault();w.bridgeWorkbench.go(url.pathname+url.search+url.hash,true,!!a.closest('.wb-nav'));}
 },true);
 // A cookie-changing form must replace the shell too; login is never framed.
 document.addEventListener('submit',e=>{const f=e.target;if(f.method==='post'){f.target='_top';if(e.submitter?.value==='logout'||(f.action.includes('/manage/profile')&&f.elements.password?.value))w.bridgeWorkbench.clear();}},true);
 window.bridgeWorkbenchAddress=url=>w.bridgeWorkbench.address(window,url);
 if(embedded)return;
 const first={key:own,node:panel,win:window,url:address()},views=new Map([[own,first]]);
 let current=first,expired=false;
 const status=document.createElement('aside');status.className='wb-connection';status.setAttribute('role','status');
 status.hidden=true;document.body.append(status);
 const switchKey='bridge:workbench-switching';
 let connectionState='ready';
 function connection(state){
  if(state===connectionState||state==='retry'&&connectionState==='switching'||connectionState==='sync'&&state!=='ready')return;
  connectionState=state;status.hidden=state==='ready';
  status.textContent=state==='sync'?'正在进行服务器数据自动同步':state==='switching'?'正在切换服务器…':state==='retry'?'正在重新连接服务器…':'';
  try{if(state==='switching')localStorage.setItem(switchKey,'1');else if(state==='ready')localStorage.removeItem(switchKey);}catch{}
  for(const v of views.values())if(v.win)v.win.dispatchEvent(new v.win.CustomEvent('workbench:connection',{detail:state}));
  if(state==='ready'&&current.retry){current.retry=false;current.node.src=current.url;}
 }
 try{if(localStorage.getItem(switchKey))connection('switching');}catch{}
 navigator.serviceWorker?.register('/workbench-reconnect.js').catch(()=>{});
 const unread=unreadFeed(nav,connection,()=>{
  for(const v of views.values())if(v.win)v.win.dispatchEvent(new v.win.Event('workbench:access-changed'));
 });
 function inform(v,active){if(!v?.win||v.win.bridgeWorkbenchActive===active)return;v.win.bridgeWorkbenchActive=active;v.win.dispatchEvent(new v.win.Event(active?'workbench:activate':'workbench:deactivate'));}
 function updateNav(){for(const a of nav.querySelectorAll('a')){if(a.dataset.area===current.key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}document.title=nav.querySelector('[aria-current]')?.dataset.pageTitle+' · Computer Bridge';}
 function clear(){unread.stop();for(const v of views.values())v.win?.dispatchEvent(new v.win.Event('workbench:clear'));try{localStorage.setItem('bridge:logout',scope+':'+Date.now());}catch{}}
 function invalidate(){if(expired)return;expired=true;for(const v of views.values()){v.node.hidden=true;inform(v,false);}clear();location.replace('/manage');}
 const expires=Number(nav.dataset.expires);function deadline(){const left=expires-Date.now();if(left<=0)invalidate();else setTimeout(deadline,Math.min(2140000000,left));}if(expires)deadline();
 const channelKey='bridge:workbench-session';try{localStorage.setItem(channelKey,scope);}catch{}
 addEventListener('storage',e=>{if((e.key===channelKey&&e.newValue!==scope)||(e.key==='bridge:logout'&&e.newValue?.startsWith(scope+':')))invalidate();});
 function go(path,push=false,fromNav=false){
  const url=new URL(path,location.origin),key=section(url.pathname);if(!key||url.origin!==location.origin||expired)return;
  let v=views.get(key);const exact=url.pathname+url.search+url.hash;
  if(!v){if(connectionState!=='ready')return;const frame=document.createElement('iframe');frame.className='wb-frame';frame.dataset.area=key;frame.title=nav.querySelector('[data-area='+key+']').dataset.pageTitle;v={key,node:frame,url:exact,win:null};views.set(key,v);
   frame.addEventListener('load',()=>{const child=frame.contentWindow;let doc;try{doc=child.document;}catch{v.retry=true;connection('retry');return;}
    const waiting=doc.documentElement.dataset.workbenchReconnect;if(waiting){connection(waiting);return;}
    if(!doc.querySelector('.wb-nav')||doc.documentElement.dataset.previewScope!==scope){
     if(connectionState!=='ready'){v.retry=true;return;}
     invalidate();return;
    }v.win=child;inform(v,v===current);});
   frame.src=exact;document.body.append(frame);
  }
  const prev=current;if(v!==prev){inform(prev,false);prev.node.hidden=true;v.node.hidden=false;current=v;inform(v,true);}
  const desired=fromNav?v.url:exact;if(v.url!==desired){v.url=desired;v.win?.dispatchEvent(new v.win.CustomEvent('workbench:navigate',{detail:desired}));}
  if(push&&address()!==desired)history.pushState({section:key},'',desired);updateNav();
 }
 window.bridgeWorkbench={go,clear,invalidate,connectionState:()=>connectionState,watchUnread:unread.watchUnread,
  updateUnread:unread.updateUnread,unreadRow:unread.unreadRow,unreadRevision:unread.unreadRevision,unreadIds:unread.unreadIds,
  unreadTotal:unread.unreadTotal,unreadForDevice:unread.unreadForDevice,address(child,url){const v=[...views.values()].find(item=>item.win===child)||[...views.values()].find(item=>item.node.contentWindow===child);if(!v||section(new URL(url,location.origin).pathname)!==v.key)return;
  v.url=url;if(v===current)nativeReplace({section:v.key},'',url);}};
 addEventListener('popstate',()=>go(address()));
 function resize(){
  const vv=visualViewport,field=current.win?.document.activeElement,style=document.body.style;
  const editing=field?.isContentEditable||field?.matches('textarea:not([readonly]),input:not([readonly]):is(:not([type]),[type=text],[type=search],[type=password],[type=email],[type=url],[type=tel],[type=number])');
  // Rotating an iOS home-screen window can leave a safe-area-sized visual offset with no keyboard.
  if(!editing||vv?.scale!==1||innerHeight-vv.height<=100){
   style.removeProperty('--wb-visible-height');style.removeProperty('--wb-visible-top');return;
  }
  style.setProperty('--wb-visible-height',vv.height+'px');style.setProperty('--wb-visible-top',vv.offsetTop+'px');
 }
 addEventListener('resize',resize);visualViewport?.addEventListener('resize',resize);visualViewport?.addEventListener('scroll',resize);resize();
 updateNav();unread.connect();
}
window.bridgeWorkbenchInit=start;
})();</script>`;
