import {escape,type Data} from './types';

export function cuaPanel(device:Data,nonce:string):string {
  if(device.capabilities?.includes('cua_dsh_v1')) {
    return `<details class="cua-panel" data-cua-native data-cua-device="${escape(device.id)}" data-csrf="${escape(nonce)}">
      <summary>桌面操作 · DSH CUA</summary>
      <p class="field-note" data-cua-status role="status">${device.online?'展开后读取桌面操作状态。':'电脑离线。'}</p>
      ${device.online?`<div class="cua-actions" data-cua-controls></div>
      <div data-cua-permissions></div>
      <ul data-cua-apps hidden aria-label="已拒绝的应用"></ul>
      <p class="field-note" data-cua-message role="status"></p>`:''}
    </details>`;
  }
  const capable=device.capabilities?.includes('cua_external_v1');
  const unavailable=capable?(!device.online?'电脑离线。':''):'请先更新这台电脑的 Bridge 客户端。';
  return `<details class="cua-panel" data-cua-device="${escape(device.id)}" data-csrf="${escape(nonce)}">
    <summary>CUA 驱动</summary>
    <p class="field-note" data-cua-status role="status">${escape(unavailable||'展开后读取目标电脑的驱动状态。')}</p>
    ${unavailable?'':`<div class="cua-actions">
      <button type="button" data-cua-action="status">刷新状态</button>
      <button type="button" data-cua-action="detect">查找驱动</button>
      <button type="button" data-cua-action="install">安装驱动</button>
      <button type="button" data-cua-action="unregister" hidden>取消注册</button>
      <button type="button" data-cua-action="uninstall" hidden>卸载驱动</button>
    </div>
    <ul data-cua-candidates aria-label="找到的驱动" hidden></ul>
    <form data-cua-register>
      <label>目标电脑上的驱动绝对路径<input name="path" type="text" required autocomplete="off" spellcheck="false"></label>
      <button type="submit">注册驱动</button>
    </form>
    <p class="field-note" data-cua-message role="status"></p>`}
  </details>`;
}

export const cuaStyles=`.cua-panel{border-top:1px solid var(--line);padding-top:12px;margin-top:14px}
.cua-panel>summary{cursor:pointer;font-size:13px;font-weight:600}
.cua-panel input{width:100%;box-sizing:border-box}
.cua-panel button{font-size:12px;padding:6px 11px}
.cua-panel button:disabled{opacity:.45;cursor:default}
.cua-panel code,.cua-panel p{overflow-wrap:anywhere}
.cua-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.cua-panel li{margin-bottom:6px}
.cua-panel li button{margin-left:8px}
.cua-panel [data-cua-message]:empty{display:none}`;

export const cuaScript=String.raw`<script>(()=>{
 for(const panel of document.querySelectorAll('[data-cua-native]')){
  const controls=panel.querySelector('[data-cua-controls]');
  if(!controls)continue;
  const permissions=panel.querySelector('[data-cua-permissions]'),apps=panel.querySelector('[data-cua-apps]');
  const status=panel.querySelector('[data-cua-status]'),message=panel.querySelector('[data-cua-message]');
  let pending=false;
  function button(parent,label,action,params={}){
   const item=document.createElement('button');item.type='button';item.textContent=label;
   item.dataset.cuaAction=action;item.addEventListener('click',()=>load(action,params));parent.append(item);return item;
  }
  function render(value){
   const state={restricted:'开启桌面操作需要完全访问权限',available:'已开启',disabled:'已关闭',missing:'请重新安装电脑端运行组件',unsupported:'当前系统暂不支持'}[value.state];
   status.textContent=[state,value.version,value.platform,value.running?value.running+' 个运行中的会话':''].filter(Boolean).join(' · ');
   controls.replaceChildren();permissions.replaceChildren();
   button(controls,'刷新状态','status');
   if(value.state==='restricted'){
    const enable=button(controls,'开启桌面操作','enable');enable.disabled=true;enable.title=state;
   }else if(value.installed)button(controls,value.enabled?'关闭桌面操作':'开启桌面操作',value.enabled?'disable':'enable');
   if(value.state!=='available'){apps.replaceChildren();apps.hidden=true;return;}
   button(controls,'已拒绝的应用','applications');
   if(!value.permissions)return;
   const p=value.permissions;
   if(p.platform==='darwin'){
    const name=value.application_name||'DSH Computer Use.app';
    const note=document.createElement('p');note.className='field-note';
    note.textContent=name+' · 辅助功能'+(p.accessibility?'已授权':'未授权')+' · 屏幕录制'+(p.screenRecording?'已授权':'未授权');
    permissions.append(note);
    if(!p.accessibility||!p.screenRecording){
     const row=document.createElement('div');row.className='cua-actions';permissions.append(row);
     if(!p.accessibility)button(row,'申请辅助功能','request_permission',{permission:'accessibility'});
     if(!p.screenRecording)button(row,'申请屏幕录制','request_permission',{permission:'screenRecording'});
     button(row,'在 Finder 中显示','reveal');
     const tip=document.createElement('p');tip.className='field-note';tip.textContent='如果系统列表中没有该应用，请在目标电脑上将它从 Finder 拖入权限列表。';permissions.append(tip);
    }
   }else if(p.platform==='windows'){
    const note=document.createElement('p');note.className='field-note';
    note.textContent=[p.sessionLocked?'桌面已锁定':'',p.captureAvailable?'可截图':'无法截图',p.elevated?'已提升权限':'普通权限'].filter(Boolean).join(' · ');
    permissions.append(note);
   }
  }
  async function request(action,params={}){
   const response=await fetch('/manage/api/cua',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':panel.dataset.csrf},
    body:JSON.stringify({device_id:panel.dataset.cuaDevice,cua_action:action,...params})});
   const value=await response.json();if(!response.ok||value.backend!=='dsh')throw Error(value.error?.message||value.error||'读取桌面状态失败');
   return value;
  }
  async function load(action,params){
   if(pending)return;
   pending=true;message.textContent='正在读取目标电脑…';
   const busy=panel.querySelectorAll('button:enabled');
   for(const el of busy)el.disabled=true;
   try{
    const value=await request(action,params);
    message.textContent='';
    if(value.applications){
     apps.replaceChildren();apps.hidden=false;
     const blocked=value.applications.filter(app=>!app.allowed);
     if(!blocked.length)message.textContent='没有已拒绝的应用。';
     for(const app of blocked){
      const li=document.createElement('li');li.textContent=app.name;
      button(li,'解除拒绝','retry_approval',{profile:app.profile,application:app.id});apps.append(li);
     }
    }else render(value.permissions||!value.enabled?value:await request('status'));
   }catch(error){message.textContent=error.message;}
   finally{pending=false;for(const el of busy)el.disabled=false;}
  }
  panel.addEventListener('toggle',()=>{if(panel.open)load('status');});
 }
 for(const panel of document.querySelectorAll('[data-cua-device]:not([data-cua-native])')){
  const form=panel.querySelector('[data-cua-register]');if(!form)continue;
  const status=panel.querySelector('[data-cua-status]'),message=panel.querySelector('[data-cua-message]');
  const candidates=panel.querySelector('[data-cua-candidates]'),path=form.elements.path;
  let pending=false;
  const labels={login_required:'登录已过期，请重新登录。',admin_required:'需要管理员权限。',invalid_form:'页面已过期，请刷新后重试。'};
  function render(value){
   panel.dataset.restricted=String(value.state==='restricted');
   const state={restricted:'开启桌面操作需要完全访问权限',available:'已注册 · 可用',permission_required:'已注册 · 缺少系统权限',unavailable:'已注册 · 驱动不可用',
     missing:'已注册 · 找不到驱动',registered:'已注册'}[value.state]||(value.registered?'已注册':value.managed?'已安装 · 待注册':'未注册');
   const source=value.managed?'Bridge 安装':value.registered?'手动注册':'';
   const permissions=value.missing_permissions?.length?'请开启：'+value.missing_permissions.join('、'):'';
   status.textContent=[state,source,value.version,value.path,permissions,value.error].filter(Boolean).join(' · ');
   panel.querySelector('[data-cua-action="install"]').hidden=!!(value.registered||value.managed);
   panel.querySelector('[data-cua-action="unregister"]').hidden=!value.registered;
   panel.querySelector('[data-cua-action="uninstall"]').hidden=!value.managed;
   candidates.replaceChildren();
   for(const tool of value.candidates||[]){
    const row=document.createElement('li'),label=document.createElement('code'),use=document.createElement('button');
    label.textContent=tool.path+(tool.version?' · '+tool.version:'');
    use.type='button';use.textContent='使用此路径';use.addEventListener('click',()=>{path.value=tool.path;path.focus();});
    row.append(label,use);candidates.append(row);
   }
   candidates.hidden=!candidates.childElementCount;
  }
  async function load(action,driver){
   if(pending)return;
   pending=true;for(const el of panel.querySelectorAll('button,input'))el.disabled=true;
   message.textContent=action==='install'?'正在安装驱动…':action==='uninstall'?'正在卸载驱动…':'正在读取目标电脑…';
   try{
    const response=await fetch('/manage/api/cua',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':panel.dataset.csrf},
      body:JSON.stringify({device_id:panel.dataset.cuaDevice,cua_action:action,...(driver?{path:driver}:{})})});
    const value=await response.json();
    if(!response.ok||typeof value.registered!=='boolean'){
     const code=typeof value.error==='string'?value.error:value.error?.code;
     throw Error(labels[code]||value.error?.message||code||'操作失败');
    }
    render(value);
    if(action==='install'&&!value.registered&&value.path)path.value=value.path;
    message.textContent=action==='detect'?(candidates.hidden?'没有找到可用的驱动。':'请选择要注册的驱动。'):
      ({install:value.registered?'驱动已安装。':'驱动已安装，请注册后使用。',uninstall:'驱动已卸载。',register:'驱动已注册。',unregister:'已取消注册，原程序仍保留。'}[action]||'');
   }catch(error){message.textContent=error.message;}
   finally{
    pending=false;
    for(const el of panel.querySelectorAll('button,input'))
     el.disabled=panel.dataset.restricted==='true' && !['status','uninstall','unregister'].includes(el.dataset.cuaAction);
   }
  }
  panel.addEventListener('toggle',()=>{if(panel.open)load('status');});
  panel.addEventListener('click',event=>{
   const action=event.target.closest('button')?.dataset.cuaAction;if(!action)return;
   if(action==='uninstall'&&!window.confirm('卸载由 Bridge 安装的驱动？'))return;
   if(action==='unregister'&&!window.confirm('取消注册这个驱动？原程序不会被删掉。'))return;
   load(action);
  });
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const driver=path.value.trim();
   const unc=driver.charCodeAt(0)===92&&driver.charCodeAt(1)===92;
   if(!driver.startsWith('/')&&!unc&&!/^[a-z]:[\\/]/i.test(driver)){
    message.textContent='请输入目标电脑上的驱动绝对路径。';path.focus();return;
   }
   load('register',driver);
  });
 }
})()</script>`;
