import {chooseCommand} from './remote_profiles.mjs';

const assets='/preview/v1/terminal-6.0.0/';
let renderer;
function loadRenderer(){
  if(!renderer){
    const link=document.createElement('link');link.rel='stylesheet';link.href=assets+'screen.css';
    const css=new Promise((ok,no)=>{link.onload=ok;link.onerror=()=>no(Error('无法载入终端样式'));});
    document.head.append(link);
    renderer=Promise.all([import(assets+'screen.js'),css,document.fonts.ready]).then(([mod])=>mod).catch(e=>{renderer=null;link.remove();throw e;});
  }
  return renderer;
}
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
function button(text,label,handler){const b=make('button','',text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=handler;return b;}

export function mountTerminals({root,device,dir,file}){
  const select=root.querySelector('#file-device'),scope=document.documentElement.dataset.previewScope||root.dataset.nonce;
  const owner='bridge:terminal-panes:'+scope;
  let saved={};try{saved=JSON.parse(sessionStorage.getItem(owner)||'{}');}catch{}
  let target='',permitted=false;
  const all=new Map(),docks=new Map();
  const save=()=>sessionStorage.setItem(owner,JSON.stringify(saved));
  const cfg=(id,side)=>((saved[id]??={})[side]??={open:false,height:36,tabs:[]});
  const message=text=>{root.querySelector('#status').textContent=text;};
  const prefs=()=>select.selectedOptions[0]?.dataset||{};
  const visible=()=>!document.hidden&&window.bridgeWorkbenchActive!==false;
  function send(t,frame){if(t.socket?.readyState===WebSocket.OPEN)t.socket.send(JSON.stringify(frame));}
  function fit(t){
    if(!t.view||!t.host.offsetWidth||t.host.offsetHeight<24)return;
    try{t.fit.fit();}catch{return;}
    const dims=t.view.cols+':'+t.view.rows;
    if(t.ready&&dims!==t.dims){t.dims=dims;send(t,{type:'resize',cols:t.view.cols,rows:t.view.rows});}
  }
  function detach(t){clearTimeout(t.timer);t.timer=null;const ws=t.socket;t.socket=null;t.ready=false;if(ws&&ws.readyState<2)ws.close();}
  async function attach(t){
    if(t.connecting||t.socket||t.ended||!permitted||t.device!==target||!visible()||!t.host.isConnected||!t.host.offsetWidth)return;
    t.connecting=true;
    try{
      if(!t.view){
        const {Terminal,FitAddon}=await loadRenderer();if(!all.has(t.id)||!t.host.isConnected)return;
        t.view=new Terminal({cursorBlink:true,scrollback:1500,fontSize:13,fontFamily:'ui-monospace, SFMono-Regular, Consolas, monospace',theme:{background:'#152322',foreground:'#e3eeea',cursor:'#bde6cf'}});
        t.fit=new FitAddon();t.view.loadAddon(t.fit);t.view.open(t.host);
        t.view.onData(data=>{
          if(!t.ready||t.ended)return;
          // Keep each key/paste frame below the transport limit without splitting a surrogate pair.
          for(let i=0;i<data.length;){let end=Math.min(data.length,i+16_384);
            if(end<data.length&&data.charCodeAt(end-1)>=0xd800&&data.charCodeAt(end-1)<=0xdbff)end--;
            send(t,{type:'input',data:data.slice(i,end)});i=end;
          }
        });
        t.observe=new ResizeObserver(()=>fit(t));t.observe.observe(t.host);
      }
      if(t.device!==target||!visible()||!t.host.offsetWidth||!permitted||t.socket)return;
      fit(t);
      const url=new URL('/manage/terminal/live',location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';
      url.search=new URLSearchParams({device:t.device,session:t.id,side:t.side,cwd:t.cwd||'',cols:String(t.view.cols),rows:String(t.view.rows),after:String(t.seq),resume:t.started?'1':'0'});
      const ws=new WebSocket(url);t.socket=ws;t.ready=false;t.state='连接中';status(t);
      ws.onopen=()=>{if(t.socket!==ws)return;
        send(t,{type:'start',nonce:root.dataset.nonce,...(!t.started&&t.argv?{argv:t.argv}:{})});
        t.started=true;t.meta.started=true;save();
      };
      ws.onmessage=({data})=>{
        if(t.socket!==ws)return;let f;try{f=JSON.parse(data);}catch{return;}
        switch(f.type){
          case 'snapshot':if(Number.isSafeInteger(f.seq))t.seq=f.seq;t.view.reset();if(f.cols&&f.rows)t.view.resize(f.cols,f.rows);t.view.write(f.screen||'');break;
          case 'gap': t.view.reset();t.seq=f.seq??t.seq;break;
          case 'output': if(Number.isSafeInteger(f.seq)&&f.seq<=t.seq)break;t.seq=f.seq??t.seq;t.view.write(f.data);break;
          case 'ready': t.ready=true;t.dims='';t.retries=0;t.state='已连接';fit(t);if(document.activeElement===docks.get(t.side)?.toggle)t.view.focus();break;
          case 'exit':t.ready=false;t.ended=true;t.meta.ended=true;t.state='已退出'+(Number.isInteger(f.code)?' · '+f.code:'');save();break;
          case 'error':t.ready=false;t.ended=true;t.state=f.message||'终端连接失败';break;
        }
        status(t);
      };
      ws.onclose=e=>{
        if(t.socket!==ws)return;t.socket=null;t.ready=false;
        if([1008,4401,4403,4404].includes(e.code)){t.ended=true;t.state=e.reason||'终端不可用';}
        if(!t.ended){t.state='等待重连';if(visible()&&t.device===target&&t.host.offsetWidth)t.timer=setTimeout(()=>attach(t),Math.min(15000,600*2**Math.min(5,t.retries++)));}
        status(t);
      };
    }catch(e){t.state=e.message;status(t);}finally{t.connecting=false;}
  }
  function status(t){const d=docks.get(t.side);if(d?.active===t){d.status.textContent=t.state||'';d.status.title=t.state||'';}}
  function tab(meta,side){
    let t=all.get(meta.id);if(t)return t;
    const host=make('div','remote-screen');t={...meta,meta,host,side,device:target,seq:0,retries:0,state:meta.ended?'已退出':'',ended:!!meta.ended};all.set(t.id,t);return t;
  }
  function release(t){detach(t);t.observe?.disconnect();t.view?.dispose();t.host.remove();all.delete(t.id);}
  function paint(side){
    const d=docks.get(side);if(!d)return;
    const c=cfg(target,side);d.toggle.hidden=!permitted;d.toggle.setAttribute('aria-expanded',String(c.open&&permitted));
    d.box.hidden=!permitted||!c.open;d.tabs.replaceChildren();d.active=null;d.status.textContent='';
    for(const t of all.values())if(t.side===side)t.host.hidden=true;
    if(d.box.hidden)return;
    d.box.style.setProperty('--term-size',c.height+'%');
    d.grip.setAttribute('aria-valuenow',String(c.height));
    for(const meta of c.tabs){
      const t=tab(meta,side);if(!t.host.isConnected)d.screens.append(t.host);
      const on=(c.selected||c.tabs[0].id)===t.id;
      const b=button(t.name,'切换到 '+t.name,()=>{c.selected=t.id;save();paint(side);});b.setAttribute('aria-pressed',String(on));d.tabs.append(b);
      t.host.hidden=!on;if(on){d.active=t;status(t);attach(t);fit(t);}
    }
  }
  function open(side,cwd,name,argv){
    const c=cfg(target,side);if(c.tabs.length>=8)throw Error('请先关闭无用的终端标签。');
    const meta={id:crypto.randomUUID(),cwd,name,started:false};c.tabs.push(meta);c.open=true;c.selected=meta.id;
    const t=tab(meta,side);t.argv=argv;save();paint(side);return t;
  }
  function hide(side){cfg(target,side).open=false;save();paint(side);}
  function parentPath(path){const i=Math.max(path.lastIndexOf('/'),path.lastIndexOf('\\'));return i<0?'':i===0||i===2&&path[1]===':'?path.slice(0,i+1):path.slice(0,i);}
  for(const [side,panel] of [['left','#listpane'],['right','#preview']]){
    const host=root.querySelector(panel),toggle=root.querySelector('#term-'+side);if(!host||!toggle)continue;
    const box=make('section','remote-dock'),bar=make('div','remote-bar'),tabs=make('div','remote-tabs'),state=make('span','remote-state'),screens=make('div','remote-screens'),grip=make('div','remote-grip');
    box.id='remote-dock-'+side;box.hidden=true;toggle.setAttribute('aria-controls',box.id);
    grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','horizontal');grip.setAttribute('aria-label','调整终端高度');grip.setAttribute('aria-valuemin','18');grip.setAttribute('aria-valuemax','75');
    const setHeight=p=>{const c=cfg(target,side);c.height=Math.max(18,Math.min(75,Math.round(p)));box.style.setProperty('--term-size',c.height+'%');grip.setAttribute('aria-valuenow',String(c.height));};
    grip.onpointerdown=e=>{if(e.button===0){e.preventDefault();grip.setPointerCapture(e.pointerId);}};
    grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId)){const h=host.getBoundingClientRect();setHeight((h.bottom-e.clientY)*100/h.height);}};
    grip.onpointerup=e=>{if(grip.hasPointerCapture(e.pointerId)){grip.releasePointerCapture(e.pointerId);save();}};
    grip.onkeydown=e=>{if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();setHeight(e.key==='Home'?18:e.key==='End'?75:cfg(target,side).height+(e.key==='ArrowUp'?5:-5));save();}};
    const close=button('×','关闭此标签并结束进程',()=>{
      const d=docks.get(side),t=d.active;if(!t)return;
      if(!t.ended&&t.started&&t.socket?.readyState!==WebSocket.OPEN){message('连接恢复后可以结束远端进程。');return;}
      if(t.socket?.readyState===WebSocket.OPEN)send(t,{type:'close'});
      release(t);const c=cfg(target,side);c.tabs=c.tabs.filter(x=>x.id!==t.id);c.selected=c.tabs.at(-1)?.id;c.open=!!c.tabs.length;save();paint(side);
    });
    bar.append(tabs,state,button('−','收起终端，保留进程',()=>hide(side)),close);box.append(grip,bar,screens);host.append(box);
    docks.set(side,{toggle,box,tabs,status:state,screens,grip});
    toggle.onclick=()=>{const c=cfg(target,side);if(c.open){hide(side);return;}
      if(c.tabs.length){c.open=true;save();paint(side);}else open(side,side==='left'?dir():parentPath(file()?.path||'')||dir(),'终端');
    };
  }
  function switchDevice(id){
    const p=prefs();if(id!==target){for(const t of all.values())if(t.device!==id)detach(t);target=id;}
    permitted=!!id&&p.terminal==='true';root.dataset.terminalAccess=String(permitted);root.dataset.fileAccess=String(p.files==='true');
    for(const side of docks.keys())paint(side);
  }
  function activeView(){for(const t of all.values())if(!visible())detach(t);if(visible())for(const side of docks.keys())paint(side);}
  window.addEventListener('workbench:activate',activeView);window.addEventListener('workbench:deactivate',activeView);document.addEventListener('visibilitychange',activeView);
  window.addEventListener('workbench:clear',()=>{for(const t of all.values())release(t);saved={};sessionStorage.removeItem(owner);permitted=false;for(const side of docks.keys())paint(side);});
  window.addEventListener('pagehide',()=>{for(const t of all.values())detach(t);});
  window.bridgeRemoteRun=async({device:id,path,cwd,name})=>{
    if(id!==target||!permitted||prefs().files!=='true')throw Error('运行文件需要此设备的文件和终端权限。');
    const argv=await chooseCommand({parent:root,name,path,system:prefs().system,device:id,scope});
    if(argv&&id===target&&permitted)open('right',cwd||parentPath(path),name,argv);
  };
  switchDevice(device());
  return {switchDevice};
}
