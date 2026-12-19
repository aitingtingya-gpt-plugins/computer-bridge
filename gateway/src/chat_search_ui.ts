export const searchMarkup = `<dialog id="chat-search" aria-labelledby="chat-search-heading">
  <header><h2 id="chat-search-heading">搜索聊天记录</h2>
    <button type="button" id="chat-search-close" aria-label="关闭搜索" title="关闭搜索">
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>
    </button></header>
  <form id="chat-search-form">
    <div class="chat-search-scope" role="group" aria-label="搜索范围">
      <button type="button" id="chat-search-chat" aria-pressed="true">本会话</button>
      <button type="button" id="chat-search-device" aria-pressed="false">本设备</button>
    </div>
    <div class="chat-search-line">
      <label for="chat-search-query">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.8"/><path d="m13 13 4.5 4.5"/></svg>
        <input id="chat-search-query" type="search" placeholder="消息正文或附件名" aria-label="搜索关键词" maxlength="128" autocomplete="off" required>
      </label>
      <button type="submit">搜索</button>
    </div>
  </form>
  <div id="chat-search-status" class="muted" role="status"></div>
  <div id="chat-search-list" aria-label="搜索结果"></div>
</dialog>`;

export const searchStyles = `
#chat-search{width:min(580px,calc(100vw - 28px));max-width:none;max-height:min(760px,calc(100dvh - 36px));padding:20px 22px 16px;box-sizing:border-box;color:var(--ink);overscroll-behavior:contain}
#chat-search[open]{display:flex;flex-direction:column;gap:14px}
#chat-search header,.chat-search-line,.chat-search-line label,.chat-search-scope,.search-hit-heading{display:flex;align-items:center;gap:9px}
#chat-search header{justify-content:space-between}
#chat-search h2{font-size:19px;font-weight:650;line-height:1.4;letter-spacing:0;margin:0}
#chat-search-close{display:grid;place-items:center;width:32px;height:32px;margin-right:-5px;padding:0;background:none;border:0;color:var(--muted)}
#chat-search-close:hover{background:var(--soft);color:var(--hover)}
.chat-search-scope{gap:2px;background:var(--soft);padding:3px;border-radius:10px;margin-bottom:12px}
.chat-search-scope button{flex:1;font-size:14px;padding:7px 12px;background:transparent;color:var(--muted);border:0;border-radius:8px}
.chat-search-scope button[aria-pressed=true]{background:white;color:var(--accent);box-shadow:0 1px 4px #17493320}
.chat-search-line label{margin:0;font-weight:400;flex:1;min-width:0;color:var(--muted);padding:0 11px;border:1px solid var(--line,#dce7e3);border-radius:10px}
.chat-search-line label:focus-within{border-color:var(--accent);box-shadow:0 0 0 2px #16725914}
.chat-search-line svg{flex-shrink:0}
#chat-search-query{flex:1;min-width:0;font:inherit;font-size:16px;color:var(--ink);border:0;padding:0;height:40px;box-shadow:none;outline:0}
.chat-search-line button{font-size:14px;min-height:42px;padding:8px 18px;flex:none}
#chat-search-status{font-size:13px;line-height:1.5;overflow-wrap:anywhere}
#chat-search-list{min-height:0;overflow:auto;overscroll-behavior:contain;margin:-5px -7px 0}
#chat-search-list:empty{display:none}
#chat-search-list button{display:block;text-align:left;white-space:normal;overflow-wrap:anywhere;width:100%;box-sizing:border-box;background:none;color:inherit;padding:12px 8px;border:0;border-bottom:1px solid var(--line,#e5ece9);border-radius:6px;line-height:1.55;font-size:15px;font-weight:400;content-visibility:auto;contain-intrinsic-size:auto 84px}
#chat-search-list button:is(:hover,:focus-visible){background:var(--soft);outline-offset:-2px}
.search-hit-heading{justify-content:space-between;margin-bottom:5px;font-size:13px}
.search-hit-heading strong{color:var(--accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.search-hit-heading time{font-size:12px;white-space:nowrap;color:var(--muted)}
#chat-search-list mark{border-radius:3px;background:#ffedb3;color:inherit}
#chat-search-list small{font-size:12px;color:var(--muted);margin-right:8px}
#chat-messages .chat-search-focus{outline:2px solid var(--accent);outline-offset:-2px;border-radius:10px}
@media(max-width:520px){#chat-search{padding:15px;gap:12px}.chat-search-line button{padding-inline:14px}}
`;

export const searchScript = String.raw`
  const chatSearch=(()=>{
    const dialog=$('chat-search'),input=$('chat-search-query'),list=$('chat-search-list');
    const status=$('chat-search-status'),here=$('chat-search-chat'),all=$('chat-search-device');
    let scope,source,run,locating=false;
    const current=task=>dialog.open&&run===task&&device===source.device;
    function reset(){
      run?.abort();run=null;list.replaceChildren();
      status.textContent=scope==='device'?'搜索本设备可访问的所有对话，按对话分组。':'搜索当前对话的全部消息。';
    }
    function choose(value){
      scope=value;
      here.setAttribute('aria-pressed',String(scope==='chat'));
      all.setAttribute('aria-pressed',String(scope==='device'));
      reset();
    }
    function row(item){
      const el=document.createElement('button'),heading=document.createElement('span');
      const title=document.createElement('strong'),date=document.createElement('time');
      const meta=document.createElement('small'),mark=document.createElement('mark');
      el.type='button';el.dataset.chat=item.chat_id;el.dataset.message=item.id;
      heading.className='search-hit-heading';
      title.textContent=item.chat_id+' · '+item.title;title.title=item.title;
      date.dateTime=item.created_at;date.textContent=displayDate(item.created_at);
      heading.append(title,date);
      meta.textContent=(item.role==='user'?'用户':'智能体')+' · '+item.id;
      mark.textContent=item.match;
      el.append(heading,meta,item.attachment?'附件 · ':'',item.prefix,mark,item.suffix);
      el.addEventListener('click',()=>void locate(item));
      return el;
    }
    async function search(){
      const query=input.value.trim();
      reset();
      if(!query){input.focus();return;}
      const task=run=new AbortController();
      let cursor=null,scanned=0;
      try{
        do{
          status.textContent='正在搜索… 已查 '+scanned+' 条，匹配 '+list.childElementCount+' 条';
          const page=await api('search',{device_id:source.device,scope,query,cursor,
            ...(scope==='chat'?{chat_id:source.chat}:{})},task.signal);
          if(!current(task))return;
          scanned+=page.scanned;cursor=page.next_cursor;
          list.append(...page.results.map(row));
        }while(cursor);
        status.textContent=list.childElementCount
          ?'共 '+list.childElementCount+' 条匹配消息 · 选择结果定位原消息':'没有匹配的消息';
      }catch(error){if(current(task))status.textContent='搜索中断，请重新搜索 · '+error.message;}
    }
    async function locate(item){
      if(locating)return;
      if(sending||uploading){status.textContent='请等待当前消息或附件发送完成';return;}
      run?.abort();
      const task=run=new AbortController();
      locating=true;
      status.textContent='正在定位 '+item.chat_id+' · '+item.id+'…';
      try{
        if(chat?.id!==item.chat_id)await openChat(item.chat_id);
        const own=generation;
        while(current(task)&&own===generation&&chat?.id===item.chat_id&&!seen.has(item.id)&&before){
          const previous=before;
          await loadOlder();
          if(before===previous)break;
        }
        if(!current(task)||own!==generation||chat?.id!==item.chat_id)return;
        const node=seen.get(item.id);
        if(!node?.isConnected)throw new Error('未能加载原消息，请重试');
        dialog.close();
        node.tabIndex=-1;node.focus({preventScroll:true});
        node.scrollIntoView({block:'center'});node.classList.add('chat-search-focus');
        setTimeout(()=>node.classList.remove('chat-search-focus'),3200);
      }catch(error){if(current(task))status.textContent=error.message;}
      finally{locating=false;}
    }
    $('chat-search-form').addEventListener('submit',event=>{event.preventDefault();void search();});
    input.addEventListener('input',reset);
    here.addEventListener('click',()=>{choose('chat');void search();});
    all.addEventListener('click',()=>{choose('device');void search();});
    dialog.addEventListener('keydown',event=>{
      if(event.isComposing)return;
      if(event.key==='Escape'){event.preventDefault();dialog.close();return;}
      if(!['ArrowUp','ArrowDown'].includes(event.key)||!list.childElementCount)return;
      event.preventDefault();
      const active=document.activeElement;
      const next=event.key==='ArrowDown'
        ?(list.contains(active)?active.nextElementSibling:list.firstElementChild)
        :(list.contains(active)?active.previousElementSibling:input);
      (next||input).focus();
    });
    $('chat-search-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{if(!dialog.open){reset();input.value='';}});
    return value=>{
      const args=value.trim().slice('/search'.length).trim();
      const flag=/^--(device|chat)(?:\s+|$)/.exec(args);
      source={device,chat:chat?.id};
      here.disabled=!source.chat;
      input.value=flag?args.slice(flag[0].length):args;
      choose(source.chat?(flag?.[1]||'chat'):'device');
      setDraftText('');closeSlash();recall=null;sendKey=null;
      dialog.showModal();input.focus();if(input.value)void search();
    };
  })();
`;
