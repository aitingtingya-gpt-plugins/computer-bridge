// The same command buttons back the toolbar menu, list context menu, and file shortcuts.
export function fileCommandMenu({root,el,button,current,selectContext,show}){
 const get=id=>root.querySelector('#'+id),list=get('listing'),bar=get('fm-list-tools'),opener=get('fm-overflow'),menu=el('div'),items=[];
 menu.id='file-command-menu';menu.className='remote-file-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','文件操作');menu.setAttribute('popover','manual');menu.hidden=true;root.append(menu);
 opener.setAttribute('aria-controls',menu.id);opener.setAttribute('aria-haspopup','menu');list.tabIndex=0;let invoker,parentInput;
 function dismiss(restore=false){if(menu.hidden)return;menu.hidePopover?.();menu.hidden=true;opener.setAttribute('aria-expanded','false');
  if(restore&&invoker?.isConnected)invoker.focus({preventScroll:true});invoker=null}
 function add(label,fn,options={}){const b=button(label,()=>{dismiss(true);try{Promise.resolve(fn()).catch(e=>show(e.message))}catch(e){show(e.message)}});
  b.className='remote-menu-item';b.setAttribute('role','menuitem');b.tabIndex=-1;if(options.keys)b.setAttribute('aria-keyshortcuts',options.keys);menu.append(b);items.push({b,...options});return b}
 function pop(x,y,owner,context){if(!current().dir)return;dismiss();invoker=owner;
  for(const i of items){i.b.hidden=context?i.context===false:!!i.owner&&i.owner.getClientRects().length>0&&i.overflowOnly===true;
   if(i.owner){i.b.disabled=i.owner.disabled;i.b.textContent=i.owner.getAttribute('aria-label')||i.owner.title}
  }
  menu.hidden=false;menu.showPopover?.();menu.style.left='0';menu.style.top='0';
  const box=menu.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(x,innerWidth-box.width-4))+'px';menu.style.top=Math.max(4,Math.min(y,innerHeight-box.height-4))+'px';
  opener.setAttribute('aria-expanded',String(!context));menu.querySelector('button:not(:disabled):not([hidden])')?.focus({preventScroll:true})
 }
 opener.onclick=()=>{if(!menu.hidden){dismiss(true);return}const p=opener.getBoundingClientRect();pop(p.left,p.bottom,opener,false)};
 function inList(ev){const row=ev.target.closest('.file-row');if(!current().dir||row?.disabled||ev.target.closest('#more'))return;
  ev.preventDefault();selectContext(row?.dataset.path||null);const who=row||list;who.focus({preventScroll:true});const pos=who.getBoundingClientRect();
  pop(ev.clientX||pos.left+4,ev.clientY||pos.top+4,who,true)
 }
 list.addEventListener('contextmenu',inList);
 list.addEventListener('keydown',ev=>{if(ev.key==='ContextMenu'||ev.key==='F10'&&ev.shiftKey){inList(ev)}});
 const outside=ev=>{if(!menu.hidden&&!menu.contains(ev.target)&&!opener.contains(ev.target))dismiss()};
 // The workbench rail lives above the retained file frame. Neither document
 // receives the other one's pointer event, so observe both where applicable.
 document.addEventListener('pointerdown',outside,true);
 if(window.parent!==window){
  const followParent=()=>{parentInput?.abort();parentInput=new AbortController();
   window.parent.document.addEventListener('pointerdown',outside,{capture:true,signal:parentInput.signal})};
  followParent();
  window.addEventListener('pageshow',event=>{if(event.persisted)followParent()});
 }
 list.addEventListener('scroll',()=>dismiss(),{passive:true});
 window.addEventListener('resize',()=>dismiss());
 window.addEventListener('workbench:deactivate',()=>dismiss());
 window.addEventListener('pagehide',()=>{dismiss();parentInput?.abort()});
 menu.onkeydown=ev=>{if(ev.key==='Escape'){ev.preventDefault();dismiss(true);return}
  if(ev.key==='Tab'){dismiss(true);return}
  if(!['ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;ev.preventDefault();const enabled=[...menu.querySelectorAll('button:not(:disabled):not([hidden])')],i=enabled.indexOf(document.activeElement);
  enabled[ev.key==='Home'?0:ev.key==='End'?enabled.length-1:(i+(ev.key==='ArrowUp'?-1:1)+enabled.length)%enabled.length]?.focus()
 };
 function proxy(id,options={}){const b=get(id);return add(b.title,()=>b.click(),{owner:b,...options})}
 function keys(shortcuts){
  root.addEventListener('keydown',ev=>{if(ev.defaultPrevented||ev.altKey||ev.target.closest('input,textarea,select,[contenteditable],dialog,.remote-dock,.xterm,[role=menu]'))return;
   if(!list.contains(ev.target)&&!bar.contains(ev.target))return;
   const mod=ev.ctrlKey||ev.metaKey,k=(mod?'mod+':'')+(ev.shiftKey?'shift+':'')+ev.key.toLowerCase();
   if(k==='mod+c'&&getSelection()?.toString())return;
   const b=shortcuts[k];if(!b||b.disabled||!current().dir)return;
   ev.preventDefault();b.click()
  });
 }
 return {add,proxy,dismiss,keys}
}
