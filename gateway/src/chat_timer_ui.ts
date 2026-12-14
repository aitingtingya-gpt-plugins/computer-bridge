export const timerButton=`<button id="chat-timer" class="chat-mode-button" type="button" aria-label="定时消息" title="定时消息" aria-haspopup="dialog" disabled><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10.7" r="6.25"/><path d="M10 7.1v3.8l2.55 1.5M2.3 5.1l3-2.6m9.4 0 3 2.6M5.7 15.35l-1.4 1.9m10-1.9 1.4 1.9"/></svg><span id="chat-timer-count" hidden></span></button>`;

export const timerMarkup=`<dialog id="chat-timers" aria-labelledby="ct-title">
  <header><h2 id="ct-title">定时消息</h2><button id="ct-close" class="ct-icon" type="button" aria-label="关闭定时消息"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></header>
  <div id="ct-status" role="alert" hidden></div>
  <section id="ct-home">
    <div class="ct-toolbar"><span id="ct-summary" class="muted"></span><button type="button" id="ct-new"><svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 10h12M10 4v12"/></svg>新建定时</button></div>
    <div id="ct-list"></div>
    <footer><span>北京时间 · 仅当前对话</span><button type="button" id="ct-log" class="ct-link">触发记录</button></footer>
  </section>
  <form id="ct-form" hidden>
    <div class="ct-types" role="group" aria-label="定时类型">
      <button type="button" id="ct-once" aria-pressed="true">单次</button>
      <button type="button" id="ct-interval" aria-pressed="false">循环</button>
    </div>
    <div id="ct-single"><label for="ct-at">发送时间</label><input id="ct-at" type="datetime-local" step="1"></div>
    <div id="ct-repeat" hidden>
      <div><label for="ct-period">发送间隔</label>
        <div class="ct-period"><input id="ct-period" type="number" min="1" step="1" inputmode="numeric" aria-describedby="ct-minimum">
          <select id="ct-unit" aria-label="间隔单位"><option value="1">秒</option><option value="60">分钟</option><option value="3600">小时</option><option value="86400">天</option></select>
        </div>
        <small id="ct-minimum">最短 30 秒</small>
      </div>
      <div><label for="ct-first">首次发送 <span>选填</span></label><input id="ct-first" type="datetime-local" step="1" aria-describedby="ct-first-hint"><small id="ct-first-hint">留空则在一个完整间隔后首次发送</small></div>
      <div><label for="ct-until">截止时间 <span>选填</span></label><input id="ct-until" type="datetime-local" step="1"><small>留空则持续循环</small></div>
    </div>
    <div><label for="ct-text">发给模型的内容</label><textarea id="ct-text" rows="4" placeholder="输入定时消息，支持 Markdown" required></textarea></div>
    <footer><span>北京时间</span><div class="ct-actions"><button type="button" class="secondary" id="ct-cancel">取消</button><button type="submit" id="ct-save">创建定时</button></div></footer>
  </form>
</dialog>`;

export const timerStyles=`
#chat-timer{position:relative;justify-content:center}
#chat-timer[data-running]{color:var(--accent)}
#chat-timer-count{position:absolute;top:0;right:0;min-width:13px;padding:0 3px;border-radius:10px;background:var(--accent);color:white;font:600 10px/13px system-ui;pointer-events:none}
#chat-timers{width:min(460px,calc(100vw - 28px));max-width:none;max-height:min(760px,calc(100dvh - 36px));padding:22px 24px 18px;overflow:auto;overscroll-behavior:contain;box-sizing:border-box}
#chat-timers [hidden],#chat-timer-count[hidden]{display:none}
#chat-timers header,#chat-timers .ct-toolbar,#chat-timers footer,.ct-item-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
#chat-timers header{margin-bottom:16px}
#chat-timers h2{font-size:19px;font-weight:650;line-height:1.4;margin:0;letter-spacing:0}
#chat-timers button,.ct-proposal button{font-size:13px;padding:7px 12px;display:inline-flex;gap:5px;align-items:center;justify-content:center}
#chat-timers button.ct-icon,#chat-timers button.ct-link,.ct-proposal button.ct-link{color:var(--accent);background:transparent;border:0;border-radius:7px;padding:5px 7px;min-height:30px}
#chat-timers button.ct-icon{width:32px;height:32px;color:var(--muted);margin-right:-5px}
#chat-timers button.ct-link:hover,#chat-timers button.ct-icon:hover,.ct-proposal button.ct-link:hover{background:var(--soft);color:var(--hover)}
#chat-timers button.ct-delete{color:#ac413e}
#chat-timers button.ct-delete:hover{background:#fff0ee;color:#983d37}
#chat-timers footer{margin-top:16px;border-top:1px solid var(--line);padding-top:14px;color:var(--muted);font-size:12px}
.ct-toolbar{font-size:13px;padding:0 0 12px}
.ct-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#ct-list,#ct-form,#ct-repeat{display:grid;gap:12px;min-width:0;grid-template-columns:minmax(0,1fr)}
#ct-form{gap:16px}
#ct-form footer{margin-top:0}
#ct-form label{display:block;margin:0 0 6px;font-weight:550;color:var(--ink)}
#ct-form label span,#ct-form small{font-size:12px;font-weight:400;color:var(--muted)}
#ct-form small{display:block;margin-top:5px}
#ct-form input,#ct-form textarea,#ct-form select{display:block;min-width:0;width:100%;max-width:100%;font:inherit;font-size:14px;line-height:1.5;background:white;color:var(--ink);margin:0;box-sizing:border-box;padding:9px 11px;border:1px solid #d9dfe6;border-radius:8px;min-height:40px}
#ct-form textarea{min-height:94px;max-height:26dvh;resize:vertical}
#ct-form :is(input,textarea,select):focus{outline:2px solid #286c591c;border-color:var(--accent)}
.ct-types,.ct-period{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.ct-period{grid-template-columns:minmax(0,1fr) 105px;gap:8px}
.ct-types{background:var(--bg);padding:3px;border-radius:10px}
#chat-timers .ct-types button{background:transparent;color:var(--muted);border:1px solid transparent;border-radius:8px;font-size:14px}
#chat-timers .ct-types [aria-pressed=true]{color:var(--accent);background:var(--card);border-color:var(--line);font-weight:600}
.ct-item,.ct-proposal{border:1px solid var(--line);border-radius:11px;padding:13px 14px;overflow-wrap:anywhere;background:var(--card);font-size:13px;line-height:1.55;min-width:0}
.ct-item-head strong{font-size:14px;font-weight:600}
.ct-item-head span{font-size:12px;padding:2px 8px;border-radius:10px;background:var(--bg);color:var(--muted);flex:none}
.ct-item-head [data-state=active]{color:var(--accent);background:var(--soft)}
.ct-item .ct-actions{margin:6px 0 -5px -7px;gap:5px}
.ct-item .ct-delete{margin-left:auto;margin-right:-6px}
.ct-text{font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;margin:7px 0}
.ct-time{color:var(--muted);font-size:12px;line-height:1.7;white-space:pre-line}
.ct-empty{padding:24px 10px 30px;display:grid;justify-items:center;text-align:center;gap:6px}
.ct-empty svg{height:30px;width:30px;color:var(--accent);margin-bottom:6px}
.ct-empty strong{font-size:15px}.ct-empty span{font-size:13px;line-height:1.7;color:var(--muted)}
#ct-status{margin:0 0 12px;color:#a03935;background:#fff5f3;border-radius:8px;padding:9px 12px;font-size:13px}
.ct-proposal{max-width:100%;align-self:stretch;margin:8px 0;flex:none;border-color:#d5e5de}
.ct-proposal .ct-actions{margin-top:10px}
.ct-proposal .ct-change{border-left:2px solid var(--line);padding-left:10px;white-space:pre-wrap;font-size:13px;margin:8px 0;max-height:30dvh;overflow:auto}
.ct-proposal .ct-change+.ct-change{border-color:var(--accent)}
.chat-timer-entry{align-self:center;width:100%;font-size:12px;flex:none;text-align:center;color:var(--muted);margin:5px 0;overflow-wrap:anywhere}
.chat-timer-entry summary{display:inline-flex;align-items:center;gap:5px;cursor:pointer;list-style:none;max-width:100%;min-height:24px}
.chat-timer-entry summary::-webkit-details-marker{display:none}
.chat-timer-entry summary svg{width:15px;height:15px;flex:none}
.chat-timer-entry summary:after{content:'';width:5px;height:5px;border-right:1px solid;border-bottom:1px solid;transform:rotate(45deg);margin:-2px 3px 0 2px}
.chat-timer-entry[open] summary:after{transform:rotate(225deg);margin-top:3px}
.chat-timer-entry .ct-text{font-size:13px;color:var(--ink);text-align:start;margin:4px auto;padding:9px 12px;border-radius:9px;background:var(--bg);max-width:580px}
.chat-timer-entry[data-state=failed] summary{color:#a03935}
.chat-timer-entry .chat-message-body{white-space:normal}
.chat-timer-entry .chat-message-body>:first-child{margin-top:0}
.chat-timer-entry .chat-message-body>:last-child{margin-bottom:0}
@media(max-width:560px){#chat-timers{padding:16px;max-height:calc(100dvh - 22px)}#ct-form :is(input,textarea,select){font-size:16px}#chat-timers button,#chat-timers button.ct-link,.ct-proposal button{min-height:40px}.ct-item{padding:12px}#ct-form{gap:12px}.ct-item-head strong{font-size:13px}}
`;

export const timerScript=String.raw`
  const chatTimer=(()=>{
    const button=$('chat-timer'),badge=$('chat-timer-count'),dialog=$('chat-timers'),form=$('ct-form'),home=$('ct-home');
    const status=$('ct-status'),listNode=$('ct-list'),title=$('ct-title'),summary=$('ct-summary');
    const icon=()=>button.querySelector('svg').cloneNode(true);
    const element=(name,cls,body)=>{
      const node=document.createElement(name);if(cls)node.className=cls;if(body!==undefined)node.textContent=body;return node;
    };
    const control=(label,fn,cls='ct-link')=>{
      const b=element('button',cls,label);b.type='button';b.addEventListener('click',()=>void fn());return b;
    };
    const local=iso=>iso?new Date(Date.parse(iso)+28800000).toISOString().slice(0,19):'';
    const date=iso=>local(iso).replace('T',' ');
    const units=[[86400,'天'],[3600,'小时'],[60,'分钟'],[1,'秒']];
    const unitOf=seconds=>units.find(([s])=>seconds%s===0);
    const duration=seconds=>{const [n,label]=unitOf(seconds);return seconds/n+' '+label;};
    const kind=t=>t.kind==='once'?'单次':'每 '+duration(t.interval_seconds);
    const schedule=t=>t.kind==='once'?date(t.at):[kind(t),t.first_at?'首次 '+date(t.first_at):'',t.until?'截止 '+date(t.until):''].filter(Boolean).join(' · ');
    const state=t=>t.waiting?'等待订阅':({active:'运行中',paused:'已暂停',completed:'已结束'}[t.state]);
    const action={edit:'修改',delete:'销毁',resume:'恢复',pause:'暂停'};
    const delivery={waiting:'等待订阅',pending:'等待投递',delivered:'宿主已接收',failed:'投递失败'};
    const error=msg=>{status.textContent=msg;status.hidden=!msg;if(msg)dialog.scrollTop=0;};
    const report=e=>dialog.open?error(e.message):errors(e);
    let revision=0,entries=[],proposals=[],editing=null,screen='list',kindValue='once',busy=false,loadVersion=0,attempt;
    const current=(id,own)=>id===chat?.id&&own===generation;
    async function mutate(data){
      const id=chat.id,own=generation;
      if(busy)return;
      busy=true;clearError();error('');$('ct-save').disabled=true;
      const signature=JSON.stringify([id,data]);
      if(attempt?.signature!==signature)attempt={signature,key:crypto.randomUUID()};
      try{
        const result=await api('timer',{chat_id:id,...data,request_key:attempt.key});
        attempt=null;
        if(!current(id,own))return;
        return result;
      }catch(e){
        if(e.status&&e.status<500)attempt=null;
        if(current(id,own))report(e);
      }finally{busy=false;$('ct-save').disabled=false;}
    }
    function proposalCard(p){
      const card=element('section','ct-proposal');card.dataset.proposalId=p.proposal_id;
      const heading='模型申请'+action[p.operation]+'定时 #'+p.timer_id;
      card.append(element('strong','',heading));
      if(p.reason)card.append(element('div','ct-text',p.reason));
      const before=state(p.before)+' · '+schedule(p.before)+'\n'+p.before.text;
      const after=p.operation==='edit'?schedule(p.after)+'\n'+p.after.text:p.operation==='delete'?'永久销毁，不能恢复':p.operation==='pause'?'暂停发送':'恢复发送';
      card.append(element('div','ct-change','当前  '+before),element('div','ct-change','变更后  '+after));
      const decide=async operation=>{
        if(await mutate({operation,proposal_id:p.proposal_id})){
          await requestSync();if(dialog.open)await refreshList();
        }
      };
      const actions=element('div','ct-actions');
      actions.append(control('批准',()=>decide('approve'),'ct-approve'),control('拒绝',()=>decide('reject'),'secondary'),element('span','ct-time','申请 #'+p.proposal_id));
      card.append(actions);return card;
    }
    function entryNode(f){
      const el=element('details','chat-timer-entry');el.dataset.timerEntry=f.id;el.dataset.state=f.state;
      const label=element('summary');
      label.append(icon(),element('span','','定时 #'+f.timer_id+' · '+date(f.scheduled_at)+' · '+delivery[f.state]));
      const text=element('div','ct-text',f.text);
      el.append(label,text);
      el.addEventListener('toggle',()=>{
        if(!el.open||text.classList.contains('chat-message-body')||!window.bridgeMarkdown)return;
        text.classList.add('chat-message-body');
        window.bridgeMarkdown.render(text,f.text,(dialog.contains(el)?'log-':'timeline-')+f.trigger_id);
      });
      if(f.error)el.append(element('div','ct-time',f.error));
      return el;
    }
    function timeline(){
      const bottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<5;
      const anchor=!bottom&&window.bridgeChatLayout?.capture(),open=new Set();
      for(const old of messages.querySelectorAll('[data-timer-entry],.ct-proposal')){
        if(old.open)open.add(old.dataset.timerEntry);
        window.bridgeChatLayout?.unwatch(old);old.remove();
      }
      const items=entries.map(e=>[e,entryNode(e)]).concat(proposals.map(p=>[p,proposalCard(p)]));
      if(items.length)messages.querySelector('.chat-empty')?.remove();
      for(const [item,node] of items.sort((a,b)=>a[0].created_at.localeCompare(b[0].created_at))){
        if(firstLoaded>1&&item.anchor_sequence<firstLoaded&&!item.proposal_id)continue;
        if(open.has(node.dataset.timerEntry))node.open=true;
        const next=ordered.find(n=>Number(n.dataset.sequence)>item.anchor_sequence);
        messages.insertBefore(node,next??null);window.bridgeChatLayout?.watch(node);
      }
      if(bottom)messages.scrollTop=messages.scrollHeight;else if(anchor)window.bridgeChatLayout?.restore(anchor);
    }
    function counter(count){
      badge.textContent=count>99?'99+':String(count);badge.hidden=!count;
      button.toggleAttribute('data-running',!!count);
      button.title=count?'定时消息 · '+count+' 个运行中':'定时消息';
    }
    function update(value){
      if(!value.timer_revision||value.timer_revision<=revision)return;
      revision=value.timer_revision;entries=value.timer_entries||[];proposals=value.timer_proposals||[];
      counter(value.timer_running);timeline();
      if(dialog.open&&screen==='list'&&!busy)void refreshList();
    }
    function reset(){
      if(dialog.open)dialog.close();
      loadVersion++;revision=0;entries=[];proposals=[];editing=null;attempt=null;counter(0);
    }
    function view(name,heading){
      screen=name;title.textContent=heading;home.hidden=name==='edit';form.hidden=!home.hidden;
      $('ct-new').hidden=name!=='list';$('ct-log').textContent=name==='list'?'触发记录':'返回列表';error('');
      if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
    }
    function timerRow(t){
      const row=element('article','ct-item');row.dataset.timerId=t.timer_id;
      const head=element('div','ct-item-head'),pill=element('span','',state(t));pill.dataset.state=t.state;
      head.append(element('strong','','#'+t.timer_id+' · '+kind(t)),pill);row.append(head);
      row.append(element('div','ct-text',t.text));
      const owner=t.owner==='user'?'用户创建':'模型创建';
      const next=t.next_at?'下次 '+date(t.next_at):t.last_at?'上次 '+date(t.last_at):'';
      row.append(element('div','ct-time',[owner,next||schedule(t)].join(' · ')+(t.until&&next?'\n截止 '+date(t.until):'')));
      const actions=element('div','ct-actions');
      const change=async operation=>{
        if(await mutate({operation,timer_id:t.timer_id,expected_revision:t.revision})){
          await requestSync();if(dialog.open)await refreshList();
        }
      };
      if(t.state!=='completed'){
        actions.append(control('编辑',()=>edit(t)));
        const op=t.state==='active'?'pause':'resume';actions.append(control(action[op],()=>change(op)));
      }
      actions.append(control('销毁',()=>{
        const confirm=element('div','ct-actions');
        confirm.append(element('span','ct-time','销毁后不可恢复'),control('取消',()=>confirm.replaceWith(actions)),control('确认销毁',()=>change('delete'),'ct-link ct-delete'));
        actions.replaceWith(confirm);
      },'ct-link ct-delete'));
      row.append(actions);return row;
    }
    async function refreshList(){
      const id=chat.id,own=generation,run=++loadVersion;
      try{
        const result=await api('timer',{operation:'list',chat_id:id});
        if(!current(id,own)||run!==loadVersion||!dialog.open||screen!=='list')return;
        counter(result.timer_running);
        summary.textContent=result.timers.length?'共 '+result.timers.length+' 个 · '+result.timer_running+' 个运行中':'当前对话';
        listNode.replaceChildren(...result.timer_proposals.map(proposalCard),...result.timers.map(timerRow));
        if(!result.timers.length){
          const empty=element('div','ct-empty');
          empty.append(icon(),element('strong','','还没有定时消息'),element('span','','在指定时间或按固定间隔发送给模型'));
          listNode.append(empty);
        }
      }catch(e){if(current(id,own)&&run===loadVersion)report(e);}
    }
    function showList(){
      if(!chat)return;
      view('list','定时消息');listNode.replaceChildren();summary.textContent='正在读取…';void refreshList();
    }
    async function history(before){
      const id=chat.id,own=generation,run=++loadVersion;
      if(!before){view('history','触发记录');listNode.replaceChildren();summary.textContent='最新记录在前';}
      try{
        const result=await api('timer',{operation:'history',chat_id:id,before});
        if(!current(id,own)||run!==loadVersion||!dialog.open||screen!=='history')return;
        listNode.querySelector('.ct-more')?.remove();
        listNode.append(...result.timer_entries.reverse().map(entryNode));
        if(!listNode.childElementCount)listNode.append(element('p','muted','暂无触发记录'));
        if(result.timer_before)listNode.append(control('更早的记录',()=>history(result.timer_before),'ct-link ct-more'));
      }catch(e){if(current(id,own)&&run===loadVersion)report(e);}
    }
    function selectKind(kind){
      kindValue=kind;
      const interval=kind==='interval';
      $('ct-once').setAttribute('aria-pressed',String(!interval));
      $('ct-interval').setAttribute('aria-pressed',String(interval));
      $('ct-single').hidden=interval;$('ct-repeat').hidden=!interval;
      $('ct-at').disabled=interval;$('ct-at').required=!interval;
      for(const id of ['ct-period','ct-unit','ct-first','ct-until'])$(id).disabled=!interval;
      $('ct-period').required=interval;
    }
    function edit(t){
      const value=t??{};
      editing=t;attempt=null;loadVersion++;view('edit',t?'编辑定时 #'+t.timer_id:'新建定时');
      $('ct-at').value=local(value.at);
      const seconds=value.interval_seconds??300,unit=unitOf(seconds)[0];
      $('ct-period').value=String(seconds/unit);$('ct-unit').value=String(unit);
      $('ct-first').value=local(value.first_at);$('ct-until').value=local(value.until);
      $('ct-text').value=value.text??'';$('ct-save').textContent=t?'保存更改':'创建定时';
      selectKind(value.kind??'once');
      (kindValue==='once'?$('ct-at'):$('ct-period')).focus();
    }
    form.addEventListener('input',()=>{if(!status.hidden)error('');});
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const data={operation:editing?'edit':'create',kind:kindValue,text:$('ct-text').value};
      if(editing){data.timer_id=editing.timer_id;data.expected_revision=editing.revision;}
      const instant=(id,old)=>{
        const value=$(id).value;if(!value)return null;
        const normalized=value.length===16?value+':00':value;
        return normalized===local(old)?old:normalized;
      };
      if(kindValue==='once')data.at=instant('ct-at',editing?.at);
      else{
        data.interval_seconds=Number($('ct-period').value)*Number($('ct-unit').value);
        if(data.interval_seconds<30){error('循环间隔最短 30 秒');$('ct-period').focus();return;}
        data.first_at=instant('ct-first',editing?.first_at);data.until=instant('ct-until',editing?.until);
      }
      const own=generation,version=loadVersion;
      if(await mutate(data)){
        await requestSync();
        if(own===generation&&version===loadVersion&&dialog.open)showList();
      }
    });
    button.addEventListener('click',showList);
    $('ct-close').addEventListener('click',()=>dialog.close());
    $('ct-new').addEventListener('click',()=>edit(null));
    $('ct-cancel').addEventListener('click',showList);
    $('ct-log').addEventListener('click',()=>screen==='history'?showList():void history());
    $('ct-once').addEventListener('click',()=>selectKind('once'));
    $('ct-interval').addEventListener('click',()=>selectKind('interval'));
    async function command(raw){
      if(!chat||busy)return;
      const own=generation,original=text.value,arg=raw.trim().slice('/timer'.length).trim();
      closeSlash();clearError();
      const clear=()=>{
        if(own===generation&&text.value===original&&original.trim().startsWith('/')){
          setDraftText('');sendKey=null;recall=null;
        }
      };
      if(!arg||arg==='list'){clear();showList();return;}
      if(arg==='history'){clear();await history();return;}
      const result=await mutate({operation:'command',input:arg});
      if(!result||own!==generation)return;
      clear();
      if(result.edit){edit(result.timer);return;}
      if(result.operation==='show'&&result.timer){
        view('show','定时 #'+result.timer.timer_id);summary.textContent='当前对话';
        listNode.replaceChildren(...(result.proposal?[proposalCard(result.proposal)]:[]),timerRow(result.timer));
        return;
      }
      if(result.timer_entries){view('history','触发记录');summary.textContent='更早的记录';listNode.replaceChildren(...result.timer_entries.reverse().map(entryNode));return;}
      const r=result.timer;
      showNotice(result.rejected?'已拒绝定时变更':result.deleted?'定时 #'+result.timer_id+' 已销毁':r?'定时 #'+r.timer_id+' · '+state(r)+(r.next_at?'，下次 '+date(r.next_at):''):'定时设置已保存','info');
      await requestSync();
    }
    return {update,reset,timeline,command,get revision(){return revision;},get visible(){return entries.length||proposals.length;}};
  })();
`;
