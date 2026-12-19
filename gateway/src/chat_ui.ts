import {searchMarkup,searchScript,searchStyles} from './chat_search_ui';
import {timerButton,timerMarkup,timerScript,timerStyles} from './chat_timer_ui';
import {clientProgressScript} from '../failover/client-progress';
import {attachmentDialog,attachmentScript,attachmentStyles} from './chat_attachment_ui';
import {chatUnreadScript,chatUnreadStyles} from './chat_unread_ui';
import {escape, type Data} from './types';
import {accountNavigation} from './accounts_ui';
import {connectionPresentationScript} from './connections_ui';
import {chatLayoutStyles,chatLayoutScript} from './chat_layout';
import {markdownPath,markdownCss} from './chat_assets';
import {deviceSettingsMarkup,deviceSettingsStyles,deviceSettingsScript} from './chat_device_settings';

/** Browser chat shares the account session; model subscriptions have a separate lifetime. */
export function chatPage(actor:Data,devices:Data[],selectedDevice='',selectedChat=''):string {
  const initial=JSON.stringify({account_id:actor.id,csrf:actor.nonce,devices:devices.map(device=>({id:device.id,name:device.name,
    system:device.system,online:device.online,connection_state:device.connection_state,latency_ms:device.latency_ms,latency_state:device.latency_state,latency_checked_at:device.latency_checked_at})),device:selectedDevice,chat:selectedChat}).replaceAll('<','\\u003c');
  return `${accountNavigation(actor)}
    <div id="chat-notice" class="notice error" role="alert" hidden></div>
    <div id="chat-failover-status" class="notice" role="status" aria-atomic="true" hidden></div>
    <section class="chat-layout" aria-label="双向聊天">
      <aside id="chat-sidebar" class="chat-sidebar" aria-label="电脑与对话"><div class="chat-sidebar-heading"><span>电脑与对话</span><button type="button" id="chat-sidebar-close" class="chat-icon-button" aria-label="收起侧栏" title="收起侧栏">‹</button></div><div class="chat-device-row"><div class="chat-device-picker"><select id="chat-device" hidden aria-hidden="true" tabindex="-1"></select><details id="chat-device-menu"><summary id="chat-device-current" aria-label="选择电脑"></summary><fieldset id="chat-device-options"><legend>选择电脑</legend></fieldset></details><span id="chat-other-unread" class="chat-unread" aria-hidden="true" hidden></span></div><span id="chat-device-latency" class="connection-quality" aria-label="电脑连接延迟" hidden></span></div>
        <div class="chat-list-heading"><h2>对话</h2><button type="button" id="chat-new">＋ 新建</button></div>
        <form id="chat-resume" class="chat-resume"><input id="chat-id" placeholder="对话 ID，如 t1" aria-label="对话 ID" autocomplete="off"><button type="submit">打开</button></form>
        <div id="chat-list" class="chat-list" aria-label="历史对话"></div>
      </aside>
      <div id="chat-sidebar-resize" class="chat-resize chat-resize-side" role="separator" aria-label="调整侧栏宽度" aria-orientation="vertical" aria-controls="chat-sidebar" tabindex="0"></div>
      <button id="chat-sidebar-backdrop" class="chat-sidebar-backdrop" aria-label="关闭侧栏" type="button" hidden></button>
      <section class="chat-thread" aria-label="聊天内容">
        <div class="chat-message-pane"><button type="button" id="chat-sidebar-open" class="chat-icon-button" aria-label="电脑与对话" title="电脑与对话" aria-controls="chat-sidebar">☰</button><div id="chat-messages" class="chat-messages" tabindex="0" aria-label="消息记录"><div class="chat-empty">在这里与已连接的 GPT／Dot 继续交流。</div></div></div>
        <div id="chat-approval-picker" class="chat-approval-picker" hidden><div class="chat-review-heading"><strong>领取到当前对话</strong><button id="chat-claim-close" class="secondary" type="button">关闭</button></div><div id="chat-claim-options"></div></div>
        <p id="chat-claim-status" class="chat-review-feedback" role="status" hidden></p>
        <div id="chat-compose-resize" class="chat-resize chat-resize-compose" role="separator" aria-label="调整输入区高度" aria-orientation="horizontal" aria-controls="chat-compose" tabindex="0"></div>
        <form id="chat-compose" class="chat-compose">
          <div id="chat-slash-menu" class="chat-slash-menu" role="listbox" aria-label="聊天命令" hidden></div>
          <div id="chat-compose-tools" class="chat-compose-tools"><button id="chat-interaction" class="chat-mode-button" type="button" title="在输入框按 Shift+Tab 切换" hidden><span id="chat-interaction-label">普通</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/></svg></button><input id="chat-files" type="file" multiple hidden><button id="chat-attach" class="chat-mode-button" type="button" aria-label="添加附件" title="添加附件" disabled><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m7 11 5-5a2 2 0 0 1 3 3l-6 6a3.3 3.3 0 0 1-5-5l6-6"/></svg></button>${timerButton}<button id="chat-review-open" class="chat-mode-button" type="button" hidden>待审</button><button id="chat-claim-approval" class="chat-mode-button" type="button" hidden>领取审批</button></div>
          <div id="chat-quote-preview" class="chat-quote" hidden><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 10c0-3 1-5 4-6v2c-1 1-2 2-2 3h3v6H3zm9 0c0-3 1-5 4-6v2c-1 1-2 2-2 3h3v6h-5z"/></svg><span id="chat-quote-text"></span><button id="chat-quote-clear" class="chat-mode-button" type="button" aria-label="取消引用" title="取消引用">×</button></div><div id="chat-attachments" class="chat-attachments"></div>
          <textarea id="chat-text" rows="3" placeholder="输入消息，支持粘贴图片或拖入文件" aria-label="消息" disabled></textarea>
          <span id="chat-goal-state" class="chat-collaboration muted" role="status" hidden></span>
          <div id="chat-compose-actions" class="chat-compose-actions"><span id="chat-upload-status" class="muted" role="status"></span><button id="chat-send" type="submit" disabled>发送 ↑</button></div>
        </form>
      </section>
    </section>
    ${timerMarkup}
    ${searchMarkup}
    ${attachmentDialog}
    <dialog id="chat-quote-dialog" aria-labelledby="chat-quote-heading"><h2 id="chat-quote-heading">引用消息</h2><p class="field-note">选择要引用的消息，或用 /quote m1 指定更早消息。/quote cancel 取消引用。</p><div id="chat-quote-options"></div><button id="chat-quote-close" class="secondary" type="button">取消</button></dialog>
    <dialog id="chat-channel-dialog" aria-labelledby="chat-channel-heading"><h2 id="chat-channel-heading">请手动告知 Dot</h2><p id="chat-channel-device" class="muted"></p><p id="chat-channel-status" class="field-note"></p><div class="chat-id-copy"><input id="chat-channel-id" readonly aria-label="对话 ID"><button type="button" id="chat-channel-id-copy">复制 ID</button></div><div class="chat-id-copy chat-phrase-copy"><input id="chat-channel-phrase" readonly aria-label="建议发送给 Dot 的话术"><button type="button" id="chat-channel-copy">复制话术</button></div><p class="field-note">若 Dot 在提醒显示期间完成接入或暂停，本窗口会自动关闭；否则请处理完后手动关闭。</p><div class="chat-dialog-actions"><button type="button" id="chat-channel-close">关闭</button></div></dialog>
    <dialog id="chat-export-dialog"><h2>导出会话</h2><p id="chat-export-progress" role="status"></p><div class="chat-dialog-actions"><button id="chat-export-cancel" type="button" class="secondary">取消</button></div></dialog>
    <dialog id="chat-title-dialog"><form method="dialog"><h2 id="chat-title-heading">新建对话</h2><label>标题<input id="chat-title-input" maxlength="120" autocomplete="off"></label><div id="chat-create-options"><label>模式<select id="chat-create-mode"><option value="chat">Chat · 连续对话</option><option value="super_agent">Super Agent · 任务协作</option></select></label><p class="field-note">创建后固定模式。Super Agent 需要支持任务工具的 Work / Dot 宿主，不会自行启动隐藏模型。</p><div id="chat-repository-options" hidden><label>仓库（可选）<select id="chat-create-repository"><option value="none">不绑定仓库</option><option value="github">GitHub</option><option value="cnb">腾讯 CNB</option></select></label><label id="chat-repository-field" hidden>仓库 HTTPS 地址<input id="chat-repository-url" type="url" placeholder="https://github.com/owner/repo"></label><p class="field-note">仅 Super Agent 可选绑定仓库，且只是上下文，不自动克隆、登录、推送或订阅。</p></div></div><div class="chat-dialog-actions"><button value="cancel" class="secondary">取消</button><button value="save">保存</button></div></form></dialog>
    <dialog id="chat-delete-dialog"><form method="dialog"><h2>删除对话</h2><p>删除这段对话的消息、附件和聊天内任务记录。电脑文件不受影响；已启动的电脑命令和外部操作不会自动停止或撤销。</p><div class="chat-dialog-actions"><button value="cancel" class="secondary">取消</button><button value="delete" class="chat-danger">删除</button></div></form></dialog>
    ${deviceSettingsMarkup}<script src="${markdownPath}"></script><script type="application/json" id="chat-initial">${initial}</script>${connectionPresentationScript}${chatScript}${chatLayoutScript}`;
}

export function chatBindingPage(actor:Data,details:Data,csrf:string,error=''):string {
  const device=details.device || {};
  return `${accountNavigation(actor)}<section class="auth-card">${error?`<p class="notice error" role="alert">${escape(error)}</p>`:''}
    <h2>登录终端聊天</h2><div class="auth-details">电脑：<strong>${escape(device.name || details.device_name || '')}</strong> <code>${escape(device.id || details.device_id || '')}</code><br>账号：${escape(actor.username)} <code>${escape(actor.id)}</code></div>
    <p>登录后，终端可以访问此账号有权管理的全部电脑及对话；使用 /logout 返回本机身份。</p><form method="post"><input type="hidden" name="csrf" value="${escape(csrf)}"><button name="decision" value="approve">登录此账号</button><button name="decision" value="deny" class="secondary">取消</button></form></section>`;
}

export const chatStyles=`
${attachmentStyles}
#chat-device[hidden]{display:none}#chat-device-options .chat-unread{position:static;transform:none;margin-inline-start:auto}#chat-device-menu{position:relative;min-width:0}#chat-device-current{display:block;cursor:pointer;border:1px solid var(--line);border-radius:9px;padding:10px 12px;background:var(--paper,#fff);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#chat-device-current::after{content:" ▾"}.chat-device-picker:has(#chat-other-unread:not([hidden])) #chat-device-current{padding-inline-end:62px}#chat-device-options{position:absolute;z-index:4;inset-inline:0;margin:4px 0 0;padding:4px;min-inline-size:0;max-height:min(44dvh,280px);overflow:auto;background:var(--paper,#fff);color:var(--ink);border:1px solid var(--line);border-radius:9px;box-shadow:0 6px 20px #101a3320}#chat-device-options legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.chat-device-option{display:flex;align-items:center;gap:8px;padding:6px;min-height:36px;cursor:pointer}.chat-device-option:focus-within,.chat-device-option:hover{background:var(--muted-bg,#e6eee9)}input.chat-device-radio{width:auto;margin:0;flex:none}.chat-device-option-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.chat-draft-thumb{width:32px;height:32px;object-fit:cover;border-radius:4px;flex:none}.chat-draft-thumb[hidden]{display:none}

.chat-approval{min-width:0;width:min(680px,100%);border:1px solid #cddfd5;border-radius:12px;background:#f8fcfa;padding:14px 16px}.chat-approval summary{font-weight:600;color:var(--accent);overflow-wrap:anywhere}.chat-approval dl{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;margin:14px 0;font-size:13px}.chat-approval dt{color:var(--muted)}.chat-approval dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.chat-approval pre{margin:0;padding:10px;background:white;border:1px solid var(--line);border-radius:8px;max-height:240px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 ui-monospace,monospace}.chat-approval-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}.chat-approval-actions button{font-size:12px;padding:7px 10px}.chat-approval-notice{font-size:12px;margin:8px 0 0;color:var(--muted)}.chat-message[data-kind=approval]{max-width:100%;width:min(680px,100%)}
.chat-sidebar select{width:100%;font:inherit;color:var(--ink);background:white;border:1px solid #dce1e9;border-radius:9px;padding:11px 40px 11px 10px;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%2353627c' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E");background-position:right 14px center;background-repeat:no-repeat}.chat-list-heading{display:flex;justify-content:space-between;align-items:center;margin:26px 0 12px}.chat-list-heading h2{font-size:15px}.chat-list-heading button{font-size:12px;padding:6px 9px}.chat-resume{display:flex;gap:6px;margin-bottom:15px}.chat-resume input{padding:8px;font-size:12px}.chat-resume button{padding:6px 10px;font-size:12px;background:#e8eeea;color:var(--accent)}.chat-list{display:flex;flex-direction:column;gap:6px}.chat-list-item{text-align:left;background:transparent;color:var(--ink);font-weight:400;border:1px solid transparent;padding:11px;min-width:0}.chat-list-item:hover{background:#eff3f0}.chat-list-item[aria-current=true]{background:#e9f2ed;border-color:#cfe1d5}.chat-list-item strong{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.chat-list-item span{font-size:11px;color:var(--muted)}.chat-empty{display:grid;place-items:center;height:100%;min-height:100px;color:var(--muted);text-align:center;font-size:13px}.chat-message{margin:0 0 22px;max-width:94%;overflow-wrap:anywhere}.chat-message[data-role=user]{margin-left:auto}.chat-message-meta{color:var(--muted);font-size:11px;margin:0 2px 5px}.chat-message[data-role=user] .chat-message-meta{text-align:right}.chat-message-body{padding:12px 15px;background:#f4f5f7;border:1px solid #eef0f3;border-radius:13px;white-space:pre-wrap;font-size:14px;line-height:1.8}.chat-message[data-role=user] .chat-message-body{background:#edf5f0;border-color:#e1ede5}.chat-message-files{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.chat-file{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:9px;padding:8px 11px;font-size:12px;max-width:100%;background:white}.chat-file img{max-width:min(250px,100%);max-height:200px;border-radius:5px;object-fit:contain}.chat-file-preview{flex-direction:column;align-items:start}.chat-file small{color:var(--muted)}.secondary{background:#f0f3f1;color:var(--accent);border-color:#dce7df}.secondary:hover{background:#e4ece7;color:var(--accent)}button:disabled{opacity:.5;cursor:default}.chat-attachments{display:flex;flex-wrap:wrap;gap:7px}.chat-attachment{display:flex;align-items:center;gap:8px;padding:6px 9px;border:1px solid var(--line);border-radius:8px;font-size:12px;background:#f9fafb}.chat-attachment button{font-size:13px;padding:0 4px;background:transparent;color:var(--muted)}.chat-compose.dragging{background:#edf5f0;outline:2px dashed #9abbab;outline-offset:-6px}.chat-history-note{text-align:center;color:var(--muted);font-size:12px;margin:0 0 12px}.chat-list-more{display:block;margin:0 auto 22px;background:transparent;color:var(--accent);font-size:12px;padding:5px 10px}.chat-id-copy{display:flex;gap:10px;align-items:center}.chat-id-copy input{font:700 20px ui-monospace,monospace;min-width:0}.chat-phrase-copy{margin-top:12px}.chat-phrase-copy input{font:600 14px ui-monospace,monospace}.chat-id-copy button{white-space:nowrap}#chat-channel-status{margin:0 0 14px;white-space:pre-wrap;line-height:1.7}#chat-channel-dialog .field-note{font-size:13px;line-height:1.7;margin-top:14px}dialog{max-width:440px;width:calc(100% - 36px);border:1px solid var(--line);border-radius:15px;padding:26px;color:var(--ink);box-shadow:0 18px 80px #1d263926}dialog::backdrop{background:#15292155}dialog h2{margin-bottom:20px}dialog label{font-size:13px}dialog p{font-size:14px}.chat-dialog-actions{display:flex;gap:10px;justify-content:end;margin-top:20px}.chat-danger{background:#a64f48}.chat-device-link{display:inline-flex;align-items:center;gap:5px;font-size:12px;border:1px solid #d2e3d8;border-radius:7px;background:#f5faf7;padding:5px 9px;margin:12px 0 0}.chat-device-link:hover{background:#eaf4ef}
.chat-compose{position:relative}.chat-slash-menu{position:absolute;left:14px;right:14px;bottom:min(calc(100% + 8px),calc(var(--chat-available-height,100dvh) - var(--menu-height)));z-index:8;--menu-height:min(240px,calc(var(--chat-available-height,100dvh) * .65));max-height:var(--menu-height);overflow:auto;background:white;border:1px solid var(--line);border-radius:10px;padding:5px;box-shadow:0 8px 30px #1d26391a}.chat-slash-menu button{display:flex;gap:14px;align-items:center;width:100%;min-height:44px;padding:10px 12px;background:transparent;border:0;border-radius:6px;color:var(--ink);text-align:left;font-size:14px;font-weight:400}.chat-slash-menu button[aria-selected=true]{background:#e4eee8}.chat-slash-menu strong{min-width:95px;color:var(--accent)}.chat-slash-menu span{color:var(--muted)}
.chat-quote{display:flex;gap:6px;align-items:center;min-width:0;flex-shrink:0;padding:2px 4px 2px 8px;border:1px solid var(--line);border-radius:7px;background:var(--panel,#f8faf9);font-size:12px;color:var(--muted)}.chat-quote[hidden]{display:none}.chat-quote>svg{width:16px;height:16px;flex:none;color:var(--accent)}.chat-quote span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.chat-quote #chat-quote-clear{min-width:25px;min-height:25px;width:25px;height:25px;padding:0;justify-content:center;font-size:17px}.chat-quote-citation{margin:3px 0 5px;min-width:0}.chat-quote-citation>summary{cursor:pointer;list-style:none;min-height:24px}.chat-quote-citation>summary::-webkit-details-marker{display:none}.chat-quote-citation>summary>span{min-width:0}.chat-quote-citation>summary::after{content:"";flex:none;width:5px;height:5px;margin:0 4px;border-right:1px solid currentColor;border-bottom:1px solid currentColor;transform:rotate(-45deg)}.chat-quote-citation[open]>summary::after{transform:rotate(45deg)}.chat-quote-citation-body{margin:4px 0 0;padding:4px 8px;color:var(--muted);font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}#chat-quote-options{display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow:auto}#chat-quote-options button{text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}
.chat-collaboration:not([hidden]){display:block;flex-shrink:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#chat-goal-state{font-size:12px}.chat-maintenance-status{margin:4px 0;padding:0;color:var(--muted);font-size:11px;line-height:1.4}.chat-maintenance-status summary{display:inline-flex;align-items:center;gap:5px;cursor:pointer;list-style:none;border:1px solid var(--line);border-radius:7px;min-height:24px;padding:2px 6px}.chat-maintenance-status summary::-webkit-details-marker{display:none}.chat-maintenance-status summary::before{content:"";width:6px;height:6px;flex:none;border-radius:50%;background:currentColor}.chat-maintenance-status summary::after{content:"›";font-size:14px}.chat-maintenance-status[open] summary::after{transform:rotate(90deg)}.chat-maintenance-status[data-state=running]{color:var(--accent)}.chat-maintenance-status[data-outcome=maintained]{color:#387357}.chat-maintenance-status[data-outcome=deferred]{color:#756539}.chat-maintenance-status[data-state=failed]{color:#a64f48}.chat-maintenance-detail{margin:4px 0 0 7px;white-space:pre-wrap;overflow-wrap:anywhere}
.chat-review-heading,.chat-message-header{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.chat-message-header .chat-message-meta{margin-block:0}.chat-message-header{margin-bottom:5px}.chat-message-actions{display:flex;gap:3px;flex:none;margin-left:auto}.chat-message-action{display:inline-grid;place-items:center;width:30px;height:30px;padding:0;background:transparent;color:var(--accent);border:1px solid transparent;border-radius:6px}.chat-message-action:hover,.chat-message-action[aria-pressed=true]{background:#e8f0ec;border-color:#d2e3d8}.chat-message-action svg{width:17px;height:17px;pointer-events:none}.chat-message-raw{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:12px 15px;background:#f4f5f7;border:1px solid #eef0f3;border-radius:13px;font:13px/1.65 ui-monospace,monospace}.chat-message[data-role=user] .chat-message-raw{background:#edf5f0;border-color:#e1ede5}.chat-message-source[hidden],.chat-message-rendered[hidden],.chat-review-feedback[hidden],.chat-review-reason[hidden],.chat-review-actions[hidden],.chat-approval-picker[hidden]{display:none}.chat-message-feedback,.chat-review-feedback{font-size:12px;color:var(--muted);margin:6px 0 0;overflow-wrap:anywhere}.chat-message[data-kind=plan-review]{width:min(760px,100%);max-width:100%}.chat-plan-footer,.chat-approval-picker{padding:8px 12px;background:var(--panel,#f8faf9);border:1px solid var(--line);border-radius:9px;margin:6px 0}.chat-review-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.chat-review-actions button,.chat-approval-picker button{font-size:12px;padding:6px 10px}.chat-review-reason{display:grid;gap:6px;margin-top:8px;font-size:12px}.chat-review-reason textarea{width:100%;resize:vertical}.chat-review-reason>button{justify-self:start;padding:6px 10px;font-size:12px}.chat-approval-picker{margin:0 10px 6px;max-height:30%;overflow:auto;flex-shrink:0}.chat-approval-picker #chat-claim-options{display:grid;gap:4px;margin-top:6px}.chat-approval-picker #chat-claim-options button{white-space:pre-wrap;text-align:left;overflow-wrap:anywhere}#chat-claim-status{padding:0 12px 6px}.chat-approval pre{max-height:none;overflow:auto}
${chatLayoutStyles}
${chatUnreadStyles}
${markdownCss}
${deviceSettingsStyles}
${timerStyles}
${searchStyles}
`;

const chatScript=String.raw`<script>
(()=>{
  ${clientProgressScript}
  const initial=JSON.parse(document.getElementById('chat-initial').textContent);
  const paneHidden=()=>document.hidden || window.bridgeWorkbenchActive===false;
  const $=id=>document.getElementById(id);
  const deviceRows=new Map();
  const notice=$('chat-notice'),deviceSelect=$('chat-device'),list=$('chat-list'),messages=$('chat-messages'),composer=$('chat-compose'),text=$('chat-text');
  function setDraftText(value){text.value=value;window.bridgeChatLayout?.resizeComposer();}
  let device=initial.device || initial.devices[0]?.id || '',chat=null,before=null,sending=false,uploading=false,attachments=[],generation=0,syncCursor=0,syncRun=null,live=null,reconnectTimer=null,retry=0,stopped=false,authExpired=false,manualDisconnect=null,deletingChat=null;
  const messageData=new Map(),citationLoads=new Map(),citationReaders=new WeakMap();let citationObserver;let quote=null;const recallMessages=new Map();let recall=null;const historyNote=document.createElement('div');historyNote.className='chat-history-note';historyNote.setAttribute('role','status');
  let historyRun=null,historyLoad=null,historyFrame=0,historyGeneration=-1,historyBlocked=false,reconcile=null,latencyRun=null,latencyTimer=null,latencyTarget=null;
  const seen=new Map(),drafts=new Map(),uploads=new Map(),uncertain=new Map(),largeBodies=new Map();let controller=new AbortController(),uploadRun=null;
  const approvalStates=new Map(),approvalBusy=new Set(),planRows=new Map(),actionRows=new Set();let ordered=[],firstLoaded=0;
  const modeButton=$('chat-interaction'),reviewButton=$('chat-review-open'),claimButton=$('chat-claim-approval'),claimPicker=$('chat-approval-picker');
  const interactionNames={normal:'普通',plan:'计划',auto:'自动'},nextMode={normal:'plan',plan:'auto',auto:'normal'};
  let interactionBusy=false,claimRun=null,pendingApprovals=null,lastPending=null,claimableCount=0,claimExpiryTimer=null;
  window.bridgeChatView={nodes:()=>ordered,byId:id=>seen.get(id),generation:()=>generation};
  const showNotice=(text,tone='error')=>{notice.className=tone==='info'?'notice':tone==='warning'?'notice warning':'notice error';notice.setAttribute('role',tone==='info'?'status':'alert');notice.textContent=text;notice.hidden=false;};
  const failoverNotice=$('chat-failover-status'),reconnectingChat='正在重新连接聊天…';
  const showFailover=text=>{if(failoverNotice.textContent!==text)failoverNotice.textContent=text;failoverNotice.hidden=false;};
  const errors=error=>{showNotice(error.message || String(error),'error');};
  const clearError=()=>{notice.hidden=true;notice.textContent='';notice.className='notice error';};
  async function api(action,args={},signal=controller.signal){const response=await fetch('/chat/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({...args,csrf:initial.csrf}),signal}).catch(error=>{if(error.name==='TypeError')error.network=true;throw error;});const value=await response.json().catch(error=>{if(response.ok)throw error;return {};});if(!response.ok || value.error){const error=new Error(typeof value.error==='string'?value.error:value.error?.message || '请求未完成');error.status=response.status;error.retryAfter=response.headers.get('Retry-After');error.failoverPaused=response.status===503&&value.code==='MODULE_PAUSED';if(error.failoverPaused){error.message=bridgeFailoverFeedback({type:'bridge.failover.rejected',code:value.code});if(failoverNotice.hidden||failoverNotice.textContent===reconnectingChat)showFailover(error.message);}if(response.status===401){authExpired=true;closeLive();closeListUnread();(window.bridgeWorkbench||parent.bridgeWorkbench)?.invalidate();}throw error;}return value;}
  const beijingDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const displayDate=value=>value?beijingDate.format(new Date(typeof value==='number' && value<1e12?value*1000:value)):'';
  const bytes=value=>value<1024?value+' B':value<1048576?(value/1024).toFixed(1)+' KiB':(value/1048576).toFixed(1)+' MiB';
  const shortDevice=id=>initial.devices.find(d=>d.id===id);
  function controls(){const enabled=!!chat && !sending && !uploading,pending=chat&&uncertain.has(chat.id);$('chat-send').disabled=!enabled;$('chat-send').textContent=pending?'确认发送结果':'发送 ↑';$('chat-attach').disabled=!enabled||pending;$('chat-timer').disabled=!chat;text.disabled=!chat&&!device;text.readOnly=!!pending||sending;$('chat-quote-clear').disabled=!!pending||sending||uploading;text.placeholder=chat?'输入消息，支持粘贴图片或拖入文件':'输入 / 查看电脑设置命令';renderCollaboration();}
  const isPlainChat=()=>!!chat&&chat.mode!=='super_agent';
  const pendingReview=()=>isPlainChat()&&chat.interaction_mode==='plan'&&chat.plan_review?.state==='pending'?chat.plan_review:null;
  function goalText(goal){if(!goal)return '当前没有目标';const phase=goal.phase==='active'?(goal.activation==='armed'?'进行中':'待恢复'):({paused:'已暂停',complete:'已完成',blocked:'已卡住'}[goal.phase]||'');return '目标'+phase+' · '+goal.roundsStarted+'/'+goal.maxGoalRounds+' 轮 · '+goal.objective;}
  function renderCollaboration(){
    const mode=chat?.interaction_mode||'normal';
    modeButton.hidden=!isPlainChat();
    modeButton.dataset.mode=mode;setText($('chat-interaction-label'),interactionNames[mode]);modeButton.disabled=interactionBusy||sending||uploading;
    const goal=$('chat-goal-state');goal.hidden=!isPlainChat()||!chat.goal;setText(goal,goal.hidden?'':goalText(chat.goal));
    const count=pendingReviews().length;reviewButton.hidden=!count;setText(reviewButton,'待审 '+count);
    claimButton.hidden=!chat||!claimableCount;claimButton.disabled=!!claimRun;
    for(const button of actionRows)button.disabled=sending||uploading||!!(chat&&uncertain.has(chat.id));
  }
  function syncClaimable(value){
    clearTimeout(claimExpiryTimer);claimExpiryTimer=null;
    claimableCount=value.claimable_approval_count??0;
    if(!claimableCount&&!claimRun)closeClaim();
    const expires=value.next_claimable_approval_expires_at;
    if(claimableCount&&expires>Date.now()){
      const own=generation;
      claimExpiryTimer=setTimeout(()=>{claimExpiryTimer=null;if(own===generation)void requestSync();},expires-Date.now()+1);
    }
  }
  async function setInteraction(mode,prompt=''){
    if(!isPlainChat()||interactionBusy||sending||uploading)return;
    const id=chat.id,own=generation;interactionBusy=true;controls();
    try{await api('interaction',{chat_id:id,operation:'set',mode,expected_revision:chat.interaction_revision??0,request_key:crypto.randomUUID(),...(prompt?{text:prompt}:{})});await requestSync();}
    finally{interactionBusy=false;if(own===generation){controls();text.focus();}}
  }
  function cycleInteraction(){return setInteraction(nextMode[chat?.interaction_mode||'normal']).catch(error=>{errors(error);void requestSync();});}
  modeButton.addEventListener('click',()=>void cycleInteraction());
  const notificationLabels={waiting:'等待接收方上线',pending:'正在发送中',retrying:'正在发送中',received:'宿主已接收',blocked:'通知配置异常',failed:'通知未送达',none:''};
  function messageStatus(item){const notification=notificationLabels[item.notification?.state] || '';return ['已保存',notification].filter(Boolean).join(' · ');}
  function shortTaskTitle(value,columns=32){
    const raw=String(value||'').trim().replace(/\s+/g,' ');
    let width=0,cut=0,pos=0;
    for(const ch of raw){
      const code=ch.codePointAt(0)||0;
      const w=(code>=0x1100&&(code<=0x115f||code===0x2329||code===0x232a||(code>=0x2e80&&code<=0xa4cf&&code!==0x303f)||(code>=0xac00&&code<=0xd7a3)||(code>=0xf900&&code<=0xfaff)||(code>=0xfe10&&code<=0xfe19)||(code>=0xfe30&&code<=0xfe6f)||(code>=0xff00&&code<=0xff60)||(code>=0xffe0&&code<=0xffe6)||code>=0x1f300))?2:1;
      if(width+w<=columns-1)cut=pos+ch.length;
      if(width+w>columns)return raw.slice(0,cut)+'…';
      width+=w;pos+=ch.length;
    }
    return raw;
  }
  function messageSender(item){
    if(item.task_title){
      const full=String(item.task_title).trim();
      return {label:'任务 · '+shortTaskTitle(full,32),title:'任务 · '+full};
    }
    if(item.sender_role==='master')return {label:'Master',title:''};
    if(item.role==='assistant')return {label:'GPT／Dot',title:''};
    return {label:'用户',title:''};
  }
  ${attachmentScript}
  function setText(node,value){if(node.textContent!==value)node.textContent=value;}
  ${chatUnreadScript}
  const CHANNEL_FALLBACK_MS=Math.max(50,Number(window.bridgeChannelFallbackMs)||60000);
  const CHANNEL_DIAG_TEXT={
    edge_challenge:'通道推送被边缘安全拦截（HTTP 403）',
    signature_rejected:'通道签名验证被拒',
    timestamp_rejected:'通道时间戳超出允许窗口',
    subscription_unavailable:'Dot 侧插件订阅已失效或未找到',
    authentication_rejected:'通道认证被拒',
    permission_denied:'通道权限不足',
    rate_limited:'通道请求触发限流',
    callback_address:'回调地址或 DNS 校验未通过',
    timeout:'通道推送请求超时',
    network_error:'通道推送网络异常',
    gone_removed:'原订阅已返回 410 并自动清理',
  };
  function isChannelSatisfied(value,action){
    if(!value)return false;
    return action==='connect'?(value.state==='connected'&&value.subscribed!==false):(value.subscribed===false||value.state==='waiting');
  }
  function describeChannelReason(channelObj){
    if(channelObj?.delivered>0)return '通知已送达，Dot 尚未完成操作';
    if(channelObj?.state==='retrying')return '通知仍在后台重试';
    if(channelObj?.state==='unconfigured')return '当前未启用 Dot 自动通知';
    if(channelObj?.state==='failed'){
      const err=channelObj.last_error||{};
      const base=CHANNEL_DIAG_TEXT[err.category]||(err.status?'通道推送返回 HTTP '+err.status:'通知未送达 Dot');
      const code=err.status&&err.category!=='timeout'&&err.category!=='network_error'&&err.category!=='callback_address'&&!base.includes(String(err.status))?'（HTTP '+err.status+'）':'';
      const ray=err.cf_ray?' · '+err.cf_ray:'';
      return base+code+ray;
    }
    return '尚未确认通知送达';
  }
  function channelNotice(action,channelObj){
    const waiting=action==='connect'?'等待接入':'等待暂停订阅';
    if(channelObj?.delivered>0)return '已通知 Dot，'+waiting;
    if(channelObj?.state==='unconfigured')return 'Dot 自动通知未启用';
    if(channelObj?.state==='failed')return '通知未送达 Dot';
    if(channelObj?.state==='notified')return 'Dot 尚未完成操作，'+waiting;
    return '正在通知 Dot…';
  }
  function syncDevicePicker(){
    const item=shortDevice(device);
    $('chat-device-current').textContent=item?item.name+' · '+item.id:'暂无可用电脑';
    for(const [id,row] of deviceRows)row.input.checked=id===device;
  }
  function renderDeviceUnread(id,n){
    const row=deviceRows.get(id);if(!row)return;
    row.badge.hidden=!(n>0);row.badge.textContent=n>99?'99+':String(n||0);
    row.input.setAttribute('aria-label',row.name+(n>0?'，'+n+' 条未读':''));
  }
  function setChat(value,channelInfo=null){
    const previous=chat,oldDevice=device;chat=value;const d=shortDevice(chat.device_id);device=chat.device_id;if(deviceSelect.value!==device)deviceSelect.value=device;syncDevicePicker();
    const label=d?.name || chat.device_name || device;
    if(oldDevice!==device){showOtherUnread();startLatency();}
    if(previous?.id!==chat.id||previous?.title!==chat.title||previous?.updated_at!==chat.updated_at){const selected=list.querySelector('[data-chat-id="'+chat.id+'"]');if(selected){setText(selected.querySelector('strong'),chat.title || '未命名对话');setText(selected.querySelector('.chat-list-meta'),(chat.mode==='super_agent'?'Super Agent':'Chat')+' · '+chat.id+' · '+displayDate(chat.updated_at || chat.created_at));}}
    const userDisconnected=manualDisconnect&&manualDisconnect.chat===chat.id&&manualDisconnect.at>Date.now();
    if(previous?.id===chat.id && previous.state==='connected' && chat.state==='waiting' && !userDisconnected && (!channelWatch || channelWatch.chat!==chat.id)){
      showNotice('Dot 连接已断开，可在需要时运行 /connect 或手动前往 Dot 告知：连接对话 '+chat.id,'warning');
    }
    if(chat.state==='connected' && chat.subscribed!==false && manualDisconnect?.chat===chat.id)manualDisconnect=null;
    const watch=channelWatch;
    if(watch?.chat===chat.id){
      if(isChannelSatisfied(chat,watch.action)){
        const hadDialog=$('chat-channel-dialog').open;
        const finished=watch.action==='connect'?'Dot 已连接对话 '+chat.id:'Dot 已暂停对话 '+chat.id+' 的事件订阅';
        clearChannelWatch(true);
        showNotice(finished+(hadDialog?'，已自动关闭提醒':''),'info');
      }else if(watch.channel?.state==='retrying'&&watch.channel.sequence!=null&&channelInfo?.sequence===watch.channel.sequence&&channelInfo.chat_id===chat.id&&channelInfo.action===watch.action){
        const previousNotice=channelNotice(watch.action,watch.channel),nextNotice=channelNotice(watch.action,channelInfo);
        watch.channel=channelInfo;
        if(previousNotice!==nextNotice)showNotice(nextNotice,'info');
      }
    }
    applyCounts(value);controls();const url='/chat?device='+encodeURIComponent(device)+'&id='+encodeURIComponent(chat.id);if(window.bridgeWorkbenchAddress)window.bridgeWorkbenchAddress(url);else if(location.pathname+location.search!==url)history.replaceState(null,'',url);
  }
  let listEpoch=0,listedDevice=null;
  async function refreshList(){const epoch=++listEpoch;listedDevice=device;if(!device){list.textContent='暂无可用电脑';return;}const current=device;let cursor=0;list.replaceChildren();async function load(){const value=await api('list',{device_id:current,after:cursor,limit:30});if(epoch!==listEpoch||current!==device)return;list.querySelector('[data-more]')?.remove();for(const item of value.chats || []){const button=document.createElement('button');button.type='button';button.className='chat-list-item';button.dataset.chatId=item.id;button.setAttribute('aria-current',String(item.id===chat?.id));const title=document.createElement('strong');title.textContent=item.title || '未命名对话';const meta=document.createElement('span');meta.className='chat-list-meta';meta.textContent=(item.mode==='super_agent'?'Super Agent':'Chat')+' · '+item.id+' · '+displayDate(item.updated_at || item.created_at);const badge=document.createElement('span');badge.hidden=true;badge.className='chat-unread';button.append(title,meta,badge);button.addEventListener('click',()=>openChat(item.id).catch(errors));list.append(button);applyCounts(item);}cursor=value.next_cursor;if(cursor!==null && cursor!==undefined){const more=document.createElement('button');more.type='button';more.dataset.more='true';more.className='chat-list-more';more.textContent='更多对话';more.addEventListener('click',()=>{more.disabled=true;load().catch(error=>{more.disabled=false;errors(error);});});list.append(more);}if(!list.childNodes.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='这台电脑还没有对话';list.append(empty);}}await load();}
  function approvalState(value){
    if(value.state==='invalidated')return '授权已变化';
    if(['expired','revoked'].includes(value.state))return {expired:'审批已过期',revoked:'授权已撤销'}[value.state];
    if(value.state==='ended')return value.decision==='rejected'?'已拒绝':value.decision==='cancelled'?'已取消':'审批已结束';
    if(value.decision)return ({'allowed-once':value.tool?'已批准本次调用':'已批准本次命令',rejected:'已拒绝',cancelled:'已取消'}[value.decision] || '审批已处理')+(value.delivery_pending?' · 决定已保存，等待电脑接收':' · 决定已送达');
    return value.state==='pending'?'等待审批':'审批已结束';
  }
  function renderApproval(item,node){
    const value=item.approval,previous=approvalStates.get(value.id),signature=JSON.stringify(value);
    if(previous?.signature===signature)return;
    approvalStates.set(value.id,{value,signature,node});node.dataset.kind='approval';
    let details=node.querySelector('.chat-approval');
    if(!details){
      details=document.createElement('details');details.className='chat-approval';
      const summary=document.createElement('summary');summary.dataset.approvalState='';details.append(summary);
      const fields=document.createElement('dl');
      for(const [key,label] of [['device','电脑'],['cwd','目录'],['command',value.tool?'工具调用':'命令'],['justification','理由'],['expires_at','有效期']]){const term=document.createElement('dt'),entry=document.createElement('dd');term.textContent=label;const content=key==='command'?document.createElement('pre'):entry;content.dataset.approvalField=key;if(content!==entry){content.tabIndex=0;entry.append(content);}fields.append(term,entry);}details.append(fields);
      const note=document.createElement('p');note.className='field-note';
      note.textContent=value.tool?(value.module_confirmation?value.module_confirmation+' '+(value.permission_confirmation?'本次也需要设备工具确认。':''):'')+'仅批准这一次工具调用，工作区限制保持不变。':(value.permission_confirmation?'本次同时申请使用命令工具。':'')+'批准后，本次命令及其子进程、后续输入将以当前登录用户权限在工作区沙盒外运行。';details.append(note);
      const actions=document.createElement('div');actions.className='chat-approval-actions';
      const choices=[['cancelled',value.tool?'取消调用':'取消命令'],['rejected','拒绝'],['allowed-once','批准本次']];
      for(const [decision,label] of choices){const button=document.createElement('button');button.type='button';button.dataset.decision=decision;button.textContent=label;if(decision!=='allowed-once')button.className='secondary';button.addEventListener('click',()=>decideApproval(value.id,decision));actions.append(button);}details.append(actions);
      const notice=document.createElement('p');notice.className='chat-approval-notice';notice.setAttribute('role','status');details.append(notice);node.append(details);
    }
    const pending=value.state==='pending'&&!value.decision;
    if(!previous || previous.value.state==='pending'&&value.state!=='pending' || !previous?.value.decision&&value.decision)details.open=pending;
    details.querySelector('[data-approval-state]').textContent=(value.module_confirmation?'模块确认':value.tool?'工具审批':'命令审批')+' · '+approvalState(value);
    for(const entry of details.querySelectorAll('[data-approval-field]')){const field=entry.dataset.approvalField;entry.textContent=field==='device'?value.device_name+' · '+value.device_id:field==='expires_at'?displayDate(value.expires_at):value[field] || '';}
    details.querySelector('.chat-approval-actions').hidden=!pending;
    for(const button of details.querySelectorAll('[data-decision]'))button.disabled=!pending||approvalBusy.has(value.id);
    if(!pending)details.querySelector('.chat-approval-notice').textContent='';
  }
  async function decideApproval(id,decision){
    const current=approvalStates.get(id),chatId=chat?.id;
    if(!current||!chatId||approvalBusy.has(id)||current.value.state!=='pending'||current.value.decision)return;
    const isCurrent=()=>chat?.id===chatId&&approvalStates.get(id)?.node===current.node;
    approvalBusy.add(id);const card=current.node.querySelector('.chat-approval');for(const button of card.querySelectorAll('[data-decision]'))button.disabled=true;card.querySelector('.chat-approval-notice').textContent='正在提交…';
    try{await api('approval-decide',{id,decision,chat_id:chatId});if(isCurrent())await requestSync();}
    catch(error){if(isCurrent()){await requestSync();if(isCurrent()&&approvalStates.get(id).value.state==='pending'&&!approvalStates.get(id).value.decision)card.querySelector('.chat-approval-notice').textContent=error.message || String(error);}}
    finally{approvalBusy.delete(id);if(isCurrent()){const state=approvalStates.get(id)?.value;for(const button of card.querySelectorAll('[data-decision]'))button.disabled=state?.state!=='pending'||!!state.decision;}}
  }
  const actionIcons={
    source:'<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16"/>',
    copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    quote:'<path d="M3 13c0-5 2-7 6-8v3c-2 1-3 2-3 4h4v7H3zm11 0c0-5 2-7 6-8v3c-2 1-3 2-3 4h4v7h-7z"/>'
  };
  function messageHeader(node,meta){
    const header=document.createElement('div'),actions=document.createElement('div');
    header.className='chat-message-header';actions.className='chat-message-actions';header.append(meta,actions);node.append(header);return actions;
  }
  function messageButton(actions,kind,label,callback){
    const button=document.createElement('button');button.type='button';button.className='chat-message-action';
    button.dataset.action=kind;button.setAttribute('aria-label',label);button.title=label;
    button.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+actionIcons[kind]+'</svg>';
    button.addEventListener('click',callback);actions.append(button);return button;
  }
  function addMessageBody(node,actions,source,id){
    const body=document.createElement('div'),rendered=document.createElement('div'),raw=document.createElement('pre'),feedback=document.createElement('span');
    body.className='chat-message-source';rendered.className='chat-message-body chat-message-rendered';raw.className='chat-message-raw';
    raw.textContent=source;raw.hidden=true;
    feedback.className='chat-message-feedback';feedback.setAttribute('role','status');feedback.hidden=true;
    body.append(rendered,raw);node.append(body,feedback);window.bridgeMarkdown.render(rendered,source,id);
    const toggle=messageButton(actions,'source','显示原文',()=>showRaw(toggle.getAttribute('aria-pressed')!=='true'));
    function showRaw(active){
      const anchor=window.bridgeChatLayout?.capture();
      toggle.setAttribute('aria-pressed',String(active));toggle.title=active?'恢复排版':'显示原文';toggle.setAttribute('aria-label',toggle.title);
      raw.hidden=!active;rendered.hidden=active;
      if(anchor)window.bridgeChatLayout.restore(anchor);
    }
    toggle.setAttribute('aria-pressed','false');
    messageButton(actions,'copy','复制原文',async()=>{
      try{await navigator.clipboard.writeText(source);feedback.textContent='已复制原文';}
      catch{
        showRaw(true);const selection=window.getSelection(),range=document.createRange();
        range.selectNodeContents(raw);selection.removeAllRanges();selection.addRange(range);feedback.textContent='已选中原文，请复制';
      }
      feedback.hidden=false;
    });
  }
  const canQuote=item=>(item.role==='user'||item.role==='assistant')&&!item.kind&&!item.approval_id&&!item.command_processed;
  function renderMessage(item){const previous=messageData.get(item.id);if(!Array.isArray(item.attachments)&&Array.isArray(previous?.attachments))item={...item,attachments:previous.attachments};messageData.set(item.id,item);if(item.role==='user' && !item.kind && !item.approval_id && item.text)recallMessages.set(item.id,{sequence:item.sequence || Number(item.id.slice(1)),text:item.text});if(item.approval_id)return null;const key=item.id;let node=seen.get(key);const delivered=messageStatus(item),senderInfo=messageSender(item);if(node){const sender=node.querySelector('[data-sender]');if(sender){if(sender.textContent!==senderInfo.label)sender.textContent=senderInfo.label;if(senderInfo.title){if(sender.title!==senderInfo.title)sender.title=senderInfo.title;}else if(sender.hasAttribute('title'))sender.removeAttribute('title');}const status=node.querySelector('[data-delivery]');if(status && status.textContent!==delivered)status.textContent=delivered;if(item.kind==='approval'&&item.approval)renderApproval(item,node);if(Array.isArray(item.attachments))renderMessageFiles(node,item.attachments,chat.id);return node;}node=document.createElement('article');node.className='chat-message';node.dataset.role=item.role==='assistant'?'assistant':'user';node.dataset.id=key;node.dataset.sequence=String(item.sequence || Number(key.slice(1)));const meta=document.createElement('div');meta.className='chat-message-meta';const sender=document.createElement('span');sender.dataset.sender='true';sender.textContent=senderInfo.label;if(senderInfo.title)sender.title=senderInfo.title;meta.append(sender,' · '+key+' · '+displayDate(item.created_at));const delivery=document.createElement('span');delivery.dataset.delivery='true';delivery.textContent=delivered;delivery.style.marginLeft='8px';meta.append(delivery);const actions=messageHeader(node,meta);if(item.reply_to)node.append(messageCitation(item.reply_to));if(item.kind==='approval'&&item.approval)renderApproval(item,node);else{if(item.text)addMessageBody(node,actions,item.text,item.id);if(canQuote(item)){const button=messageButton(actions,'quote','引用消息',()=>{if(!button.disabled)selectQuote(messageData.get(item.id));});actionRows.add(button);}}if(item.attachments?.length)renderMessageFiles(node,item.attachments,chat.id);seen.set(key,node);return node;}
  const maintenanceRows=new Map();
  function pendingReviews(){
    const review=pendingReview(),result=review?[{key:'plan:'+review.id,sequence:review.anchor_sequence??planRows.get(review.id)?.value.anchor_sequence??Number.MAX_SAFE_INTEGER}]:[];
    const approvals=pendingApprovals??[...approvalStates.values()].filter(({value})=>value.state==='pending'&&!value.decision).map(({value,node})=>({id:value.id,sequence:Number(node.dataset.sequence)}));
    return result.concat(approvals.map(item=>({key:item.id,sequence:item.sequence}))).sort((a,b)=>a.sequence-b.sequence);
  }
  function renderPlan(value){
    const key='plan:'+value.id,prior=planRows.get(value.id);
    if(prior&&prior.value.updated_revision>value.updated_revision)return prior.node;
    if(prior&&JSON.stringify(prior.value)===JSON.stringify(value))return prior.node;
    const node=prior?.node??document.createElement('article');
    if(!prior){
      node.className='chat-message';node.dataset.id=key;node.dataset.planReviewId=value.id;node.dataset.kind='plan-review';node.dataset.role='assistant';node.tabIndex=-1;
      const meta=document.createElement('div');meta.className='chat-message-meta';meta.textContent='Dot 的方案';
      const actions=messageHeader(node,meta);addMessageBody(node,actions,value.markdown,key);
      const footer=document.createElement('div');footer.className='chat-plan-footer';
      const status=document.createElement('div');status.className='chat-review-heading';status.dataset.planState='';status.setAttribute('role','status');footer.append(status);
      const controls=document.createElement('div');controls.className='chat-review-actions';
      const reasonBox=document.createElement('div');reasonBox.className='chat-review-reason';
      const reasonLabel=document.createElement('label');reasonLabel.textContent='拒绝理由（选填）';
      const reason=document.createElement('textarea');reason.rows=2;reason.maxLength=4000;reasonLabel.append(reason);reasonBox.append(reasonLabel);
      const submit=document.createElement('button');submit.type='button';submit.dataset.decision='reject';submit.className='secondary';submit.textContent='拒绝并要求修改';reasonBox.append(submit);
      const feedback=document.createElement('p');feedback.className='chat-review-feedback';feedback.setAttribute('role','status');feedback.hidden=true;
      for(const [decision,label] of [['normal','同意并进入普通模式'],['auto','同意并进入自动模式']]){
        const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.decision=decision;
        if(decision!=='normal')button.className='secondary';
        if(decision==='auto')button.title='本对话暂时跳过设备工具规则；工作区限制和单次沙盒外命令审批仍适用。';
        button.addEventListener('click',()=>void decidePlan(value.id,decision,''));controls.append(button);
      }
      submit.addEventListener('click',()=>void decidePlan(value.id,'reject',reason.value));
      const modeNote=document.createElement('p');modeNote.className='chat-review-feedback';
      modeNote.textContent='自动模式暂时跳过本对话的设备工具规则；工作区限制和单次沙盒外命令审批仍适用。';
      footer.append(controls,modeNote,reasonBox,feedback);node.append(footer);
      planRows.set(value.id,{node,value,busy:false,feedback,controls,reasonBox,status,modeNote});
      seen.set(key,node);
    }
    const row=planRows.get(value.id);row.value=value;node.dataset.sequence=String(value.anchor_sequence);node.dataset.reviewOrder=String(value.created_revision);
    updatePlanStatus(row);
    return node;
  }
  function updatePlanStatus(row){
    const {value,status,controls,reasonBox,feedback,node,modeNote}=row,pending=value.state==='pending';
    const label=value.state==='rejected'?'已要求修改':value.state==='approved'?(value.decision==='auto'?'已同意 · 自动模式':'已同意 · 普通模式'):value.state==='cancelled'?'审阅已取消':'待审阅方案';
    setText(status,label+(value.reason?' · '+value.reason:''));node.dataset.state=value.state;
    if(!pending)feedback.hidden=true;
    reasonBox.hidden=controls.hidden=modeNote.hidden=!pending;
    for(const button of [...controls.querySelectorAll('button'),...reasonBox.querySelectorAll('button')])button.disabled=!pending||row.busy;
    reasonBox.querySelector('textarea').readOnly=row.busy;
  }
  async function decidePlan(id,decision,reason){
    const row=planRows.get(id),chatId=chat?.id,own=generation;
    if(!row||!chatId||row.busy||row.value.state!=='pending')return;
    const current=()=>generation===own&&planRows.get(id)===row;
    row.busy=true;row.feedback.textContent='正在提交…';row.feedback.hidden=false;updatePlanStatus(row);
    try{
      const result=await api('plan',{chat_id:chatId,operation:'decide',review_id:id,decision,request_key:crypto.randomUUID(),...(decision==='reject'?{reason}:{})});
      if(current()){
        if(result.review)mergePlanReviews([{...row.value,...result.review}]);
        await requestSync();
      }
    }catch(error){
      if(current()){await requestSync();if(current()&&row.value.state==='pending'){row.feedback.textContent=error.message;row.feedback.hidden=false;}}
    }finally{if(current()){row.busy=false;updatePlanStatus(row);}}
  }
  function mergePlanReviews(items){
    const bottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<4,anchor=!bottom&&window.bridgeChatLayout?.capture();
    let changed=false;
    for(const value of items??[]){
      if(!value.id||typeof value.markdown!=='string'||!Number.isSafeInteger(value.anchor_sequence))continue;
      const old=planRows.get(value.id),mounted=old?.node.isConnected,previous=old?.value;
      const node=renderPlan(value),visible=planRows.get(value.id).value;
      if(!mounted&&firstLoaded&&visible.anchor_sequence<firstLoaded&&before)continue;
      if(!mounted||previous.anchor_sequence!==visible.anchor_sequence||previous.created_revision!==visible.created_revision){
        const prior=ordered.indexOf(node);if(prior>=0)ordered.splice(prior,1);
        const at=ordered.findIndex(other=>Number(other.dataset.sequence)>visible.anchor_sequence||
          Number(other.dataset.sequence)===visible.anchor_sequence&&other.dataset.reviewOrder!==undefined&&Number(other.dataset.reviewOrder)>visible.created_revision);
        const index=at<0?ordered.length:at;messages.insertBefore(node,ordered[index]??null);ordered.splice(index,0,node);
        if(!mounted)window.bridgeChatLayout?.watch(node);
      }
      changed||=previous!==visible;
    }
    if(ordered.length)messages.querySelector('.chat-empty')?.remove();
    if(changed&&bottom)messages.scrollTop=messages.scrollHeight;else if(changed&&anchor)window.bridgeChatLayout.restore(anchor);
  }
  function mergeCurrentPlan(previous=null){
    const review=chat?.plan_review;
    if(!review?.id||(!previous&&review.state!=='pending'))return;
    const row=planRows.get(review.id);
    if(review.anchor_sequence!==undefined){mergePlanReviews([review]);return;}
    if(row&&row.value.updated_revision>=0)return;
    mergePlanReviews([{anchor_sequence:row?.value.anchor_sequence??Number(ordered.at(-1)?.dataset.sequence??0),created_revision:-1,updated_revision:-1,...review}]);
  }
  async function morePlanReviews(value,chatId,own,signal){
    let cursor=value.review_next_cursor;
    while(cursor&&generation===own){
      const page=await api('history',{chat_id:chatId,review_after:cursor},signal);
      if(generation!==own)return;
      mergePlanReviews(page.plan_reviews);cursor=page.review_next_cursor;
    }
  }
  async function locatePending(key,repeat=false){
    const pending=pendingReviews();if(!pending.length)return false;
    const target=key?pending.find(item=>item.key===key):pending[(repeat?pending.findIndex(item=>item.key===lastPending)+1:0)%pending.length];
    if(!target)return false;
    const own=generation,id=chat.id;
    const lookup=()=>{const node=target.key.startsWith('plan:')?seen.get(target.key):approvalStates.get(target.key)?.node;return node?.isConnected?node:null;};
    let node=lookup();
    while(!node&&before&&own===generation){
      const cursor=before;
      await loadOlder();
      if(own!==generation||chat?.id!==id)return false;
      node=lookup();if(!node&&before===cursor)break;
    }
    if(!node)return false;
    lastPending=target.key;const details=node.querySelector('.chat-approval');if(details)details.open=true;
    node.tabIndex=-1;node.scrollIntoView({block:'start'});node.focus({preventScroll:true});return true;
  }
  function claimStatus(label){const status=$('chat-claim-status');status.hidden=!label;setText(status,label);}
  function closeClaim(){claimPicker.hidden=true;$('chat-claim-options').replaceChildren();}
  async function claimApproval(approval){
    if(!chat||claimRun)return;
    const run={generation,id:chat.id};claimRun=run;claimButton.disabled=true;claimStatus('正在读取审批…');
    const current=()=>claimRun===run&&run.generation===generation;
    try{
      let selected=approval;
      if(!selected){
        const value=await api('approval-claim',{chat_id:run.id});if(!current())return;
        const choices=value.approvals??[];
        if(!choices.length){
          syncClaimable({});closeClaim();claimStatus('没有可领取的审批。');renderCollaboration();await requestSync();
          return;
        }
        if(choices.length>1){
          const options=$('chat-claim-options');options.replaceChildren();
          for(const item of choices){
            const button=document.createElement('button');button.type='button';button.className='secondary';
            button.textContent=item.summary+' · '+displayDate(item.expires_at);button.addEventListener('click',()=>void claimApproval(item.id));options.append(button);
          }
          claimStatus('');claimPicker.hidden=false;options.firstElementChild.focus();return;
        }
        selected=choices[0].id;
      }
      const value=await api('approval-claim',{chat_id:run.id,id:selected});if(!current())return;
      closeClaim();await requestSync();if(current()){claimStatus('已领取到当前对话。');await locatePending(value.id??selected);}
    }catch(error){if(current()){claimStatus(error.message);await requestSync();}}
    finally{if(current()){claimRun=null;if(!claimableCount)closeClaim();renderCollaboration();}}
  }
  reviewButton.addEventListener('click',()=>void locatePending(null,true).catch(error=>claimStatus(error.message)));
  claimButton.addEventListener('click',()=>void claimApproval());
  function leaveClaim(){closeClaim();(claimButton.hidden?text:claimButton).focus();}
  $('chat-claim-close').addEventListener('click',leaveClaim);
  claimPicker.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();leaveClaim();}});
  function maintenanceLabel(item){
    if(item.state==='failed')return '上下文维护失败';
    if(item.outcome==='deferred')return '上下文维护已顺延';
    if(item.outcome==='unchanged')return '上下文检查无变化';
    if(item.outcome==='maintained'||item.state==='completed')return '上下文维护完成';
    return item.state==='running'?'正在维护上下文':'等待维护上下文';
  }
  function mergeMaintenance(items){
    const bottom=messages.scrollHeight-messages.scrollTop-messages.clientHeight<4,anchor=!bottom&&window.bridgeChatLayout?.capture();
    for(const item of items||[]){
      if(!/^cm[0-9]+$/.test(item.id)||!Number.isSafeInteger(item.anchor_sequence))continue;
      const previous=maintenanceRows.get(item.id);
      if(previous && previous.updated_at>item.updated_at)continue;
      maintenanceRows.set(item.id,item);
    }
    for(const item of maintenanceRows.values()){
      if(firstLoaded&&item.anchor_sequence<firstLoaded)continue;
      let node=messages.querySelector('[data-maintenance-id="'+item.id+'"]');
      if(!node){
        node=document.createElement('details');node.dataset.maintenanceId=item.id;node.className='chat-maintenance-status';
        const label=document.createElement('summary'),heading=document.createElement('span'),detail=document.createElement('div');
        heading.setAttribute('role','status');label.append(heading);detail.className='chat-maintenance-detail';node.append(label,detail);
        window.bridgeChatLayout?.watch(node);
      }
      const label=maintenanceLabel(item),detail=node.querySelector('.chat-maintenance-detail');
      setText(node.querySelector('summary span'),label);
      setText(detail,[item.text!==label?item.text:'',displayDate(item.updated_at||item.created_at)].filter(Boolean).join(' · '));node.dataset.state=item.state;node.dataset.outcome=item.outcome||'';
      const next=ordered.find(n=>Number(n.dataset.sequence)>item.anchor_sequence);
      let following=node.nextElementSibling;while(following?.dataset.maintenanceAnchor===String(item.anchor_sequence))following=following.nextElementSibling;
      if(!node.isConnected||following!==(next??null))messages.insertBefore(node,next||null);
      node.dataset.maintenanceAnchor=String(item.anchor_sequence);
    }
    if(bottom)messages.scrollTop=messages.scrollHeight;else if(anchor)window.bridgeChatLayout.restore(anchor);
  }
  function clearMessages(){chatTimer.reset();releaseChatFiles();tailGeneration=-1;visibleTail=0;window.bridgeChatLayout?.unwatch();recallMessages.clear();messageData.clear();citationLoads.clear();citationObserver?.disconnect();recall=null;seen.clear();maintenanceRows.clear();approvalStates.clear();planRows.clear();actionRows.clear();pendingApprovals=null;lastPending=null;claimRun=null;syncClaimable({});claimStatus('');ordered=[];firstLoaded=0;messages.replaceChildren();}
  function insertMessages(items,historyPage=false){
    let changed=false;const fragment=document.createDocumentFragment();
    for(let item of items || []){
      if(item.cached_body){const previous=messageData.get(item.id);if(!previous)continue;item={...item,text:previous.text,attachments:item.attachments??previous.attachments};}
      const sequence=item.sequence || Number(item.id.slice(1));
      if(!historyPage && firstLoaded && sequence<firstLoaded&&!seen.has(item.id))continue;
      if(!firstLoaded||sequence<firstLoaded)firstLoaded=sequence;
      const old=seen.get(item.id);if(historyPage&&old){if(Array.isArray(item.attachments))changed=renderMessageFiles(old,item.attachments,chat.id)||changed;continue;}
      const oldFiles=old&&messageFileKeys.get(old),oldState=old?.querySelector('[data-delivery]')?.textContent,oldApproval=item.approval&&approvalStates.get(item.approval.id)?.signature;
      const node=renderMessage(item);if(!node)continue;if(!old)window.bridgeChatLayout?.watch(node);
      if(old){changed ||= oldFiles!==messageFileKeys.get(node)||oldState!==node.querySelector('[data-delivery]')?.textContent||oldApproval!==(item.approval&&approvalStates.get(item.approval.id)?.signature);continue;}
      if(!ordered.length||sequence>Number(ordered.at(-1).dataset.sequence)){ordered.push(node);fragment.append(node);}
      else {if(fragment.childNodes.length)messages.append(fragment);let low=0,high=ordered.length;while(low<high){const middle=(low+high)>>1;if(Number(ordered[middle].dataset.sequence)<sequence)low=middle+1;else high=middle;}messages.insertBefore(node,ordered[low] || null);ordered.splice(low,0,node);}changed=true;
    }
    if(fragment.childNodes.length)messages.append(fragment);
    if(ordered.length)messages.querySelector('.chat-empty')?.remove();
    return changed;
  }
  function historyHint(label){
    if(!label){historyNote.remove();return;}setText(historyNote,label);if(messages.firstChild!==historyNote)messages.prepend(historyNote);
  }
  function cancelHistory(){cancelAnimationFrame(historyFrame);historyFrame=0;historyLoad=null;if(historyRun){historyRun.abort.abort();historyRun=null;}}
  function scheduleHistory(){if(!historyBlocked && !historyFrame && !historyRun && !stopped && !paneHidden())historyFrame=requestAnimationFrame(()=>{historyFrame=0;if(before && historyGeneration===generation && messages.scrollTop<messages.clientHeight)void loadOlder();});}
  messages.addEventListener('scroll',()=>{if(messages.scrollTop>=messages.clientHeight)historyBlocked=false;scheduleHistory();},{passive:true});
  function retryHistory(){if(historyBlocked){historyBlocked=false;scheduleHistory();}}
  messages.addEventListener('wheel',event=>{if(event.deltaY<0)retryHistory();},{passive:true});messages.addEventListener('touchstart',retryHistory,{passive:true});messages.addEventListener('keydown',event=>{if(['Home','PageUp','ArrowUp'].includes(event.key))retryHistory();});
  function loadOlder(){
    if(historyLoad)return historyLoad;
    const promise=loadOlderPage().finally(()=>{if(historyLoad===promise)historyLoad=null;});
    return historyLoad=promise;
  }
  async function loadOlderPage(){
    if(!chat || !before || historyRun || reconcile || historyGeneration!==generation || stopped || paneHidden())return;
    const page={id:chat.id,generation,cursor:syncCursor,before,abort:new AbortController()};historyRun=page;const markerAnchor=window.bridgeChatLayout.capture();historyHint('正在读取更早消息…');window.bridgeChatLayout.restore(markerAnchor);
    try{
      const value=await api('history',{chat_id:page.id,before:page.before,limit:50,timer_revision:chatTimer.revision||undefined},page.abort.signal);
      if(historyRun!==page || page.generation!==generation || paneHidden())return;
      // A live update can arrive while history is loading. Keep current nodes and reconcile the newly visible ones.
      const ids=new Set(value.messages.filter(item=>!seen.has(item.id)).map(item=>item.id));
      const anchor=window.bridgeChatLayout.capture();insertMessages(value.messages,true);if(chatTimer.visible)chatTimer.timeline();mergeMaintenance(value.maintenance_statuses);chatTimer.update(value);before=value.has_older?value.first_cursor:null;mergePlanReviews(value.plan_reviews);historyHint(before?'':'已到最早消息');window.bridgeChatLayout.restore(anchor);
      await morePlanReviews(value,page.id,page.generation,page.abort.signal);if(historyRun!==page)return;renderCollaboration();
      if(ids.size){reconcile={generation,cursor:page.cursor,ids};await requestSync();}
      if(historyRun===page){historyRun=null;scheduleHistory();}
    }catch(error){if(historyRun===page && error.name!=='AbortError'){historyBlocked=true;historyHint('更早消息读取失败，再向上滚动可重试');}}
    finally{if(historyRun===page)historyRun=null;}
  }
  function mergeMessages(items){
    const layout=window.bridgeChatLayout,anchor=layout?.capture();
    const bottom=!anchor&&messages.scrollHeight-messages.scrollTop-messages.clientHeight<4,changed=insertMessages(items);
    if(changed&&anchor)layout.restore(anchor);else if(changed&&bottom)messages.scrollTop=messages.scrollHeight;return changed;
  }
  async function openChat(id){
    if(uploading || sending)throw new Error('请等待当前消息或附件发送完成');
    if(chat)drafts.set(chat.id,{text:text.value,attachments:[...attachments],sendKey,quote});
    clearError();const own=++generation;cancelHistory();historyGeneration=-1;reconcile=null;closeLive();clearChannelWatch(true);closeSlash();recall=null;$('chat-quote-dialog').close();
    try{
      const value=await api('sync',{chat_id:id,cursor:0});if(own!==generation)return;
      authExpired=false;setChat(value.chat,value.channel);syncCursor=value.cursor;const draft=drafts.get(id);setDraftText(draft?.text || '');attachments=draft?.attachments || [];sendKey=draft?.sendKey || null;quote=draft?.quote || null;renderQuote();renderAttachments();
      clearMessages();insertMessages(value.messages,true);mergeMaintenance(value.maintenance_statuses);chatTimer.update(value);
      before=value.has_older?value.first_cursor:null;mergePlanReviews(value.plan_reviews);mergeCurrentPlan();pendingApprovals=value.pending_approvals??null;syncClaimable(value);controls();
      historyGeneration=own;historyBlocked=false;historyHint(!before&&value.messages.length?'已到最早消息':'');
      if(!ordered.length&&!chatTimer.visible){const empty=document.createElement('div');empty.className='chat-empty';empty.textContent='消息会保留在这段对话中。Dot 接入对话后即可交流。';messages.append(empty);}
      messages.scrollTop=messages.scrollHeight;renderedTail(value);scheduleHistory();retry=0;connectLive();
      if(listedDevice!==device||!list.querySelector('[data-chat-id="'+id+'"]'))await refreshList();
      else for(const row of list.querySelectorAll('[data-chat-id]'))row.setAttribute('aria-current',String(row.dataset.chatId===id));if(own===generation){window.dispatchEvent(new Event('bridge-chat-opened'));if(!window.bridgeChatLayout?.isCompact())text.focus();}void morePlanReviews(value,id,own).then(()=>{if(own===generation)renderCollaboration();}).catch(error=>{if(own===generation)claimStatus(error.message);});
    }catch(error){if(own===generation && chat){historyGeneration=own;connectLive();}throw error;}
  }
  let deferredSync=false,sendRequestChat=null;
  function syncArgs(id,cursor){return {chat_id:id,cursor,timer_revision:chatTimer.revision||undefined,...(cursor?{cached_messages:ordered.slice(-100).map(n=>n.dataset.id)}:{})};}
  function requestSync(){
    if(chat && (sendRequestChat===chat.id || window.bridgeWorkbenchActive===false)){deferredSync=true;return Promise.resolve();}
    deferredSync=false;
    if(paneHidden() || stopped || authExpired || !chat || chat.id===deletingChat)return Promise.resolve();
    const id=chat.id,own=generation;
    if(syncRun?.generation===own){syncRun.again=true;return syncRun.promise;}
    const run={generation:own,again:true,promise:null};syncRun=run;
    run.promise=(async()=>{
      while((run.again || reconcile?.generation===own) && own===generation && !paneHidden() && !stopped && !authExpired && id!==deletingChat){
        const check=reconcile;
        if(check?.generation===own){
          const value=await api('sync',syncArgs(id,check.cursor));if(own!==generation || reconcile!==check || paneHidden() || stopped || id===deletingChat)return;
          mergeMessages(value.messages.filter(item=>check.ids.has(item.id)));mergeMaintenance(value.maintenance_statuses);chatTimer.update(value);mergePlanReviews(value.plan_reviews);renderCollaboration();check.cursor=value.cursor;
          if(!value.more){reconcile=null;scheduleHistory();}continue;
        }
        run.again=false;const value=await api('sync',syncArgs(id,syncCursor));
        if(own!==generation||id===deletingChat)return;
        if(failoverNotice.textContent===reconnectingChat)failoverNotice.hidden=true;
        const previous=chat.plan_review;mergeMessages(value.messages);mergeMaintenance(value.maintenance_statuses);chatTimer.update(value);mergePlanReviews(value.plan_reviews);pendingApprovals=value.pending_approvals??null;syncClaimable(value);setChat(value.chat,value.channel);mergeCurrentPlan(previous);renderCollaboration();syncCursor=value.cursor;retry=0;renderedTail(value);
        if(value.more)run.again=true;
      }
    })().catch(error=>{
      if(own!==generation||id===deletingChat||error.name==='AbortError'||error.failoverPaused)return;
      if(error.network||error.status>=500){
        if(failoverNotice.hidden)showFailover(reconnectingChat);
        live?.close(4000,'Sync unavailable');
      }else errors(error);
    }).finally(()=>{if(syncRun===run)syncRun=null;});
    return run.promise;
  }
  function closeLive(){
    clearTimeout(reconnectTimer);reconnectTimer=null;
    if(live){const socket=live;live=null;socket.onclose=null;socket.close(1000,'Chat view inactive');}
  }
  function connectLive(){
    if(paneHidden() || stopped || authExpired || !chat || live || chat.id===deletingChat)return;
    const id=chat.id,own=generation,url=new URL('/chat/live',location.href);url.protocol=url.protocol==='https:'?'wss:':'ws:';url.searchParams.set('chat_id',id);
    let opened=false,invalidated=false;const socket=new WebSocket(url);live=socket;
    function syncHint(){
      if(invalidated)return;invalidated=true;
      setTimeout(()=>{invalidated=false;if(own===generation&&(!live||live===socket))void requestSync();},0);
    }
    socket.onopen=()=>{if(live!==socket || own!==generation)return;opened=true;};
    socket.onmessage=event=>{
      if(live!==socket || own!==generation)return;let value;try{value=JSON.parse(event.data);}catch{return;}
      const feedback=bridgeFailoverFeedback(value);if(feedback){showFailover(feedback);return;}
      if(value.type==='approvals.changed'){syncHint();return;}
      if(value.chat_id!==id)return;
      if(value.type==='chat.ready'){failoverNotice.hidden=true;retryHistory();}if(value.type==='chat.changed' || value.type==='chat.ready')syncHint();
    };
    socket.onclose=event=>{
      if(live!==socket || own!==generation)return;live=null;
      if([1008,4401,4403,4404].includes(event.code)){authExpired=true;errors(new Error(event.code===4404?'对话已删除或不可访问':'聊天授权已失效，请重新登录'));return;}
      if(paneHidden() || stopped || authExpired)return;
      if(!opened)void requestSync();
      reconnectTimer=setTimeout(()=>{reconnectTimer=null;connectLive();},Math.min(1000*2**retry++,15000));
    };
    socket.onerror=()=>{};
  }
  let attachmentOrder=0;
  const phaseLabel={paused:'已暂停',finalizing:'正在提交并校验',verifying:'正在校验',service:'等待聊天服务恢复',reconnecting:'等待网络重连',failed:'等待重试',expired:'已过期，请重新选择文件'};
  function uploadStatus(job){
    const size=job.file.size,percent=size?Math.min(99,Math.floor((job.offset??0)*100/size)):0;
    const phase=job.phase==='service'&&window.top?.bridgeWorkbench?.connectionState?.()==='sync'?'正在进行服务器数据自动同步':phaseLabel[job.phase];
    $('chat-upload-status').textContent=job.file.name+' '+(job.phase==='verifying'?phase:percent+'%'+(phase?' · '+phase:''));
  }
  const orderedAttachments=(ready,queue=[])=>[...ready,...queue].sort((a,b)=>(a.pickOrder??Infinity)-(b.pickOrder??Infinity));
  function renderAttachments(){
    const container=$('chat-attachments'),used=new Set(),id=chat?.id,queue=id?uploads.get(id)||[]:[];
    container.replaceChildren();
    if(!queue.length)$('chat-upload-status').textContent='';
    for(const item of orderedAttachments(attachments,queue)){
      const tag=document.createElement('span'),label=document.createElement('span'),remove=document.createElement('button');
      tag.className='chat-attachment';remove.type='button';
      if(item.file){
        const active=uploading&&item===queue[0];
        addDraftThumb(tag,id+':job:'+item.key,item.file,used);
        label.textContent=item.file.name+' · '+(phaseLabel[item.phase]||(active?'上传中':'等待上传'));
        remove.textContent=active?'暂停':'×';remove.setAttribute('aria-label',(active?'暂停上传 ':'取消上传 ')+item.file.name);
        remove.onclick=()=>{
          if(uploading&&item===queue[0]){item.phase='paused';uploadRun?.abort();return;}
          const index=queue.indexOf(item);
          if(index>=0){queue.splice(index,1);void item.record?.clear();}
          if(!uploading)$('chat-upload-status').textContent='';
          renderAttachments();
        };
      }else{
        addDraftThumb(tag,id+':ready:'+item.id,pickedFiles.get(id+':'+item.id),used);
        label.textContent=item.name+' · '+bytes(item.size);remove.textContent='×';remove.disabled=sending||uncertain.has(id);
        remove.setAttribute('aria-label','移除附件 '+item.name);
        remove.onclick=()=>{attachments=attachments.filter(file=>file.id!==item.id);sendKey=null;renderAttachments();};
      }
      tag.append(label,remove);container.append(tag);
    }
    releaseDraftThumbs(used);
    if(queue.length&&!uploading){
      const first=queue[0];
      if(first.phase)uploadStatus(first);
      if(first.expired)return;
      const retry=document.createElement('button');retry.type='button';retry.className='secondary';
      retry.textContent=first.phase==='paused'?'继续上传':'重试上传';
      retry.addEventListener('click',()=>{first.phase=null;runUploads().catch(errors);});container.append(retry);
    }
  }
  async function addFiles(files){
    if(!files.length||!chat||uploading||sending||uncertain.has(chat.id))return;
    const queue=(uploads.get(chat.id)||[]).filter(item=>!item.expired);
    for(const file of files){
      if(queue.some(({file:f})=>f.name===file.name&&f.type===file.type&&f.size===file.size&&f.lastModified===file.lastModified))continue;
      queue.push({file,key:crypto.randomUUID(),pickOrder:attachmentOrder++});
    }
    uploads.set(chat.id,queue);
    if(queue[0].phase==='paused'){renderAttachments();$('chat-files').value='';return;}
    await runUploads();
  }
  async function runUploads(allowSending=false){
    if(!chat||uploading||sending&&!allowSending||uncertain.has(chat.id))return;
    const id=chat.id,own=generation,queue=uploads.get(id)||[];
    if(!queue.length||queue[0].phase==='paused')return;
    const run=uploadRun=new AbortController(),signal=AbortSignal.any([controller.signal,run.signal]);
    clearError();uploading=true;controls();
    try{while(queue.length){
      const job=queue[0],file=job.file;
      const phase=value=>{
        if(signal.aborted||generation!==own)return;
        if(job.phase!==value){job.phase=value;renderAttachments();}
        uploadStatus(job);
      };
      phase('uploading');
      const accepted=job.finished||await window.bridgeChatUploads.upload(job,{chatId:id,csrf:initial.csrf,
        api:(action,args,requestSignal)=>api(action,args,requestSignal??signal),signal,phase,
        progress:offset=>{job.offset=offset;phase(offset===file.size?'verifying':'uploading');}});
      job.finished=accepted;
      if(signal.aborted||chat?.id!==id||generation!==own||!queue.includes(job))break;
      await keepUpload(id,accepted,file);
      if(signal.aborted||chat?.id!==id||generation!==own||!queue.includes(job))break;
      if(!attachments.some(a=>a.id===accepted.id))attachments.push({...accepted,pickOrder:job.pickOrder});
      queue.splice(queue.indexOf(job),1);sendKey=null;renderAttachments();
    }}catch(error){
      if(!signal.aborted){
        if(queue[0])queue[0].phase=queue[0].expired?'expired':'failed';
        throw error;
      }
    }finally{uploadRun=null;uploading=false;$('chat-upload-status').textContent='';$('chat-files').value='';controls();renderAttachments();}
  }
  function messageCitation(id){
    const chatId=chat.id,own=generation;
    const citation=document.createElement('details'),label=document.createElement('summary');
    const snippet=document.createElement('span'),preview=document.createElement('div');
    citation.className='chat-quote-citation';label.className='chat-quote';preview.className='chat-quote-citation-body';
    snippet.textContent='正在读取原消息';preview.textContent='引用 '+id;
    label.append($('chat-quote-preview').querySelector('svg').cloneNode(true),snippet);citation.append(label,preview);
    function display(original){
      const body=original.text?.trim()?original.text:'（附件消息）';
      snippet.textContent=body.replace(/\s+/g,' ').trim();preview.textContent='引用 '+id+'\n'+body;
      citation.dataset.loaded='true';
    }
    let reading=false;
    const load=async()=>{
      if(generation!==own||chat?.id!==chatId||citation.dataset.loaded||reading)return;
      const cached=messageData.get(id);if(cached){display(cached);return;}
      reading=true;
      let pending=citationLoads.get(id);
      if(!pending){
        pending=findMessage(id,chatId);citationLoads.set(id,pending);
        pending.catch(()=>{if(citationLoads.get(id)===pending)citationLoads.delete(id);});
      }
      try{const original=await pending;if(generation===own&&chat?.id===chatId)display(original);}
      catch{if(generation===own&&chat?.id===chatId)snippet.textContent='原消息不可用';}
      finally{reading=false;}
    };
    const known=messageData.get(id);
    if(known)display(known);
    else if(typeof IntersectionObserver==='function'){
      citationObserver ||= new IntersectionObserver(entries=>{
        for(const entry of entries)if(entry.isIntersecting){
          citationObserver.unobserve(entry.target);void citationReaders.get(entry.target)?.();
        }
      },{root:messages});
      citationReaders.set(citation,load);citationObserver.observe(citation);
    }else queueMicrotask(load);
    citation.addEventListener('toggle',()=>{if(citation.open)void load();});
    return citation;
  }
  function renderQuote(){const box=$('chat-quote-preview'),label=$('chat-quote-text');box.hidden=!quote;
    label.textContent=quote?quote.id+' · '+(quote.text||'（附件消息）').replace(/\s+/g,' ').trim().slice(0,160):'';label.title=label.textContent;
    $('chat-quote-clear').disabled=sending||uploading||!!(chat&&uncertain.has(chat.id));}
  async function findMessage(id,chatId=chat?.id){
    if(!chatId||!/^m[1-9][0-9]*$/.test(id)||!Number.isSafeInteger(Number(id.slice(1))))throw new Error('请输入消息 ID，例如 /quote m1');
    const cached=chat?.id===chatId&&messageData.get(id);if(cached)return cached;
    const value=await api('history',{chat_id:chatId,after:Number(id.slice(1))-1,limit:1});const item=value.messages?.find(item=>item.id===id);if(!item)throw new Error('这条消息不存在或当前无权读取');return item;
  }
  function selectQuote(item){if(!canQuote(item))throw new Error('只能引用当前对话中的普通消息');quote={id:item.id,text:item.text||''};sendKey=null;renderQuote();text.focus();}
  async function chooseQuote(parts){
    const id=chat?.id,own=generation;if(!id)return;if(uncertain.has(id))throw new Error('请先确认原消息发送结果');
    if(parts[0]==='cancel'){quote=null;sendKey=null;renderQuote();text.focus();return;}
    if(parts.length){const item=await findMessage(parts[0],id);if(chat?.id!==id||generation!==own)return;selectQuote(item);setDraftText(parts.slice(1).join(' '));return;}
    const choices=[...messageData.values()].filter(canQuote).sort((a,b)=>b.sequence-a.sequence);
    if(!choices.length)throw new Error('已加载的记录中没有可引用的消息；可用 /quote m1 指定更早消息');
    const options=$('chat-quote-options');options.replaceChildren();for(const item of choices){const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent=item.id+' · '+(item.text||'（附件消息）').slice(0,180);button.addEventListener('click',()=>{if(chat?.id!==id||generation!==own)return;selectQuote(item);$('chat-quote-dialog').close();});options.append(button);}
    $('chat-quote-dialog').showModal();options.querySelector('button')?.focus();
  }
  $('chat-quote-clear').addEventListener('click',()=>{if(sending||uploading||chat&&uncertain.has(chat.id))return;quote=null;sendKey=null;renderQuote();text.focus();});
  $('chat-quote-close').addEventListener('click',()=>{$('chat-quote-dialog').close();text.focus();});
  let sendKey=null;
  composer.addEventListener('submit',async event=>{
    event.preventDefault();if(isSlashCommand(text.value)){void runSlash(text.value);return;}if(!chat || sending || uploading || (!text.value.trim() && !attachments.length))return;
    clearError();sending=true;controls();const id=chat.id;let body=uncertain.get(id);
    try{
      if(!body){let content=text.value;const stale=largeBodies.get(id);if(stale&&stale.text!==content){if(stale.job.finished)attachments=attachments.filter(item=>item.id!==stale.job.finished.id);uploads.set(id,(uploads.get(id)||[]).filter(job=>job!==stale.job));largeBodies.delete(id);}
        if(new TextEncoder().encode(JSON.stringify({text:content})).length>1500000){
          const cmdMatch=chat.mode==='super_agent'?/^\s*(\/(?:task-new|new)|\/task\s+\S+)\s+([\s\S]+)$/.exec(content):null;
          const uploadText=cmdMatch&&cmdMatch[2].trim()?cmdMatch[2]:content,keptText=cmdMatch&&cmdMatch[2].trim()?cmdMatch[1].replace(/\s+/,' '):'';
          let previous=largeBodies.get(id);
          if(!previous||previous.text!==content){if(previous?.job.finished)attachments=attachments.filter(item=>item.id!==previous.job.finished.id);previous={text:content,job:{file:new File([uploadText],'message-body.md',{type:'text/markdown;charset=utf-8'}),key:crypto.randomUUID()}};largeBodies.set(id,previous);}
          if(!previous.job.finished){const queue=uploads.get(id)||[];if(!queue.includes(previous.job))queue.push(previous.job);uploads.set(id,queue);await runUploads(true);if(!previous.job.finished||previous.job.phase==='paused')return;}
          if(!attachments.some(item=>item.id===previous.job.finished.id))attachments.push(previous.job.finished);content=keptText;
        }
        sendKey ||= crypto.randomUUID();body={chat_id:id,text:content,attachments:orderedAttachments(attachments).map(a=>a.id),...(quote?{reply_to:quote.id}:{}),request_key:sendKey};
      }
      sendRequestChat=id;const value=await api('send',{...body,keep_local_text:true});
      if(value.message.local_text)value.message.text=body.text;
      uncertain.delete(id);if(chat?.id!==id)return;mergeMessages([value.message]);sendKey=null;setDraftText('');attachments=[];quote=null;renderQuote();drafts.delete(id);largeBodies.delete(id);renderAttachments();
    }catch(error){if(error.failoverPaused){errors(error);}else if(body&&(!error.status||error.status>=500)){uncertain.set(id,body);errors(new Error('结果待确认。点击“确认发送结果”查询原消息，不会重复发送。'));}else{uncertain.delete(id);errors(error);}}finally{sendRequestChat=null;sending=false;controls();if(deferredSync||live?.readyState!==WebSocket.OPEN)void requestSync();}
  });
  text.addEventListener('input',()=>{sendKey=null;recall=null;refreshSlash();});
  text.addEventListener('keydown',event=>{
    if(event.isComposing || event.keyCode===229)return;
    if(!slashMenu.hidden){
      if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();slashIndex=(slashIndex+(event.key==='ArrowUp'?-1:1)+slashItems.length)%slashItems.length;paintSlash();return;}
      if(event.key==='Escape'){event.preventDefault();closeSlash();return;}
      if(event.key==='Tab'){event.preventDefault();setDraftText(slashItems[slashIndex].name);closeSlash();return;}
      if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();void runSlash(slashItems[slashIndex].name);return;}
    }
    if(event.key==='Tab'&&event.shiftKey&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&isPlainChat()&&!document.querySelector('dialog[open]')){event.preventDefault();if(!event.repeat)void cycleInteraction();return;}
    if(event.key==='Enter'&&!event.shiftKey&&isSlashCommand(text.value)){event.preventDefault();void runSlash(text.value);return;}
    if((event.key==='ArrowUp'||event.key==='ArrowDown') && !event.ctrlKey&&!event.metaKey&&!event.altKey&&!text.readOnly&&!document.querySelector('dialog[open]') && (recall!==null || event.key==='ArrowUp'&&text.value==='')){
      const values=recall || [...recallMessages.values()].sort((a,b)=>a.sequence-b.sequence).map(m=>m.text);
      if(values.length){event.preventDefault();if(recall===null){recall=values;recall.index=values.length;}recall.index=Math.max(0,Math.min(recall.length,recall.index+(event.key==='ArrowUp'?-1:1)));setDraftText(recall[recall.index] || '');text.setSelectionRange(text.value.length,text.value.length);if(recall.index===recall.length)recall=null;}return;
    }
    if(event.key==='Enter' && (event.ctrlKey || event.metaKey)){event.preventDefault();composer.requestSubmit();}
  });
  $('chat-attach').addEventListener('click',()=>$('chat-files').click());$('chat-files').addEventListener('change',()=>addFiles(Array.from($('chat-files').files)).catch(errors));
  composer.addEventListener('dragover',event=>{event.preventDefault();composer.classList.add('dragging');});composer.addEventListener('dragleave',()=>composer.classList.remove('dragging'));composer.addEventListener('drop',event=>{event.preventDefault();composer.classList.remove('dragging');addFiles(Array.from(event.dataTransfer.files)).catch(errors);});text.addEventListener('paste',event=>{const files=Array.from(event.clipboardData.files);if(files.length){event.preventDefault();addFiles(files).catch(errors);}});
  deviceSelect.addEventListener('change',()=>{if(uploading || sending){deviceSelect.value=device;syncDevicePicker();return;}if(chat)drafts.set(chat.id,{text:text.value,attachments:[...attachments],sendKey,quote});generation++;historyGeneration=-1;cancelHistory();reconcile=null;closeLive();device=deviceSelect.value;syncDevicePicker();showOtherUnread();startLatency();approvalStates.clear();chat=null;attachments=[];quote=null;renderQuote();$('chat-quote-dialog').close();clearMessages();syncCursor=0;before=null;setDraftText('');renderAttachments();messages.replaceChildren();clearChannelWatch(true);controls();history.replaceState(null,'','/chat?device='+encodeURIComponent(device));refreshList().catch(errors);});
  $('chat-resume').addEventListener('submit',event=>{event.preventDefault();const id=$('chat-id').value.trim();if(!/^t[1-9][0-9]*$/.test(id)){errors(new Error('请输入对话短 ID，例如 t1'));return;}openChat(id).catch(errors);});
  const titleDialog=$('chat-title-dialog');let titleAction='create',createAttempt=null,createDraft=null,createBusy=false;
  function syncCreateRepository(){const agent=$('chat-create-mode').value==='super_agent';$('chat-repository-options').hidden=!agent;$('chat-repository-field').hidden=!agent||$('chat-create-repository').value==='none';}
  $('chat-create-mode').addEventListener('change',syncCreateRepository);
  $('chat-create-repository').addEventListener('change',syncCreateRepository);
  $('chat-new').addEventListener('click',()=>{
    if(!device||createBusy)return;titleAction='create';$('chat-title-heading').textContent=createAttempt?'确认新建结果':'新建对话';
    $('chat-create-options').hidden=false;const draft=createAttempt||(createDraft?.device_id===device?createDraft:null);$('chat-title-input').value=draft?.title||'';
    $('chat-create-mode').value=draft?.mode||'chat';$('chat-create-repository').value=draft?.repository?.provider||'none';$('chat-repository-url').value=draft?.repository?.url||'';
    syncCreateRepository();
    for(const id of ['chat-title-input','chat-create-mode','chat-create-repository','chat-repository-url'])$(id).disabled=!!createAttempt;
    titleDialog.returnValue='';titleDialog.showModal();(createAttempt?titleDialog.querySelector('[value="save"]'):$('chat-title-input')).focus();
  });
  titleDialog.addEventListener('close',async()=>{
    if(titleDialog.returnValue!=='save'||createBusy)return;
    const confirmingCreate=titleAction==='create'&&!!createAttempt;
    try{
      const title=$('chat-title-input').value.trim();
      if(titleAction==='create'){
        const mode=$('chat-create-mode').value,provider=$('chat-create-repository').value;
        createAttempt ||= mode==='super_agent'?{device_id:device,title,mode,repository:provider==='none'?null:{provider,url:$('chat-repository-url').value.trim()},request_key:crypto.randomUUID()}:{device_id:device,title,mode,request_key:crypto.randomUUID()};
        createDraft=null;createBusy=true;$('chat-new').disabled=true;
        const value=await api('create',createAttempt);createAttempt=null;const created=value.chat||value;await openChat(created.id);
        startChannelWatch(created.id,'connect',value.channel);
      }else if(chat){const id=chat.id,own=generation;const value=await api('rename',{chat_id:id,title});if(own===generation&&id===chat?.id){if(value.chat&&(!chat.updated_at||value.chat.updated_at>=chat.updated_at))setChat({...chat,title:value.chat.title,updated_at:value.chat.updated_at});if(live?.readyState!==WebSocket.OPEN)await requestSync();}}
    }catch(error){
      if(titleAction==='create'&&createAttempt){
        if(error.failoverPaused){
          // This retry was not executed; an older ambiguous attempt still needs
          // the original key. A first attempt can return to an editable draft.
          if(!confirmingCreate){
            createDraft={device_id:createAttempt.device_id,title:$('chat-title-input').value,mode:$('chat-create-mode').value,
              repository:{provider:$('chat-create-repository').value,url:$('chat-repository-url').value}};
            createAttempt=null;
          }
        }else if(error.status&&error.status<500)createAttempt=null;
        else error=new Error('新建结果待确认。再次点击“新建”将查询同一请求，不会重复创建。');
      }
      errors(error);
    }finally{createBusy=false;$('chat-new').disabled=false;}
  });
  $('chat-delete-dialog').addEventListener('close',async()=>{
    if($('chat-delete-dialog').returnValue!=='delete'||!chat||deletingChat)return;
    const targetId=chat.id;
    deletingChat=targetId;closeLive();clearChannelWatch(true);
    try{
      await api('delete',{chat_id:targetId});
      unreadShell.updateUnread({chat_id:targetId,removed:true});
      drafts.delete(targetId);uploads.delete(targetId);largeBodies.delete(targetId);
      if(chat?.id===targetId){
        generation++;historyGeneration=-1;cancelHistory();reconcile=null;
        chat=null;attachments=[];quote=null;renderQuote();$('chat-quote-dialog').close();renderAttachments();clearMessages();controls();
        showNotice('对话 '+targetId+' 已删除','info');
      }
      await refreshList();
    }catch(error){errors(error);}
    finally{deletingChat=null;connectLive();void requestSync();}
  });
  let channelWatch=null,channelFallbackDeferred=false,channelRequest=0,exportRun=null;
  function clearChannelWatch(closeDialog=false){
    if(channelWatch){clearTimeout(channelWatch.timer);channelWatch=null;}
    channelFallbackDeferred=false;
    if(closeDialog&&$('chat-channel-dialog').open)$('chat-channel-dialog').close();
  }
  function showChannelFallback(watch){
    const action=watch.action;
    const dialog=$('chat-channel-dialog');
    if(document.querySelector('dialog[open]')){channelFallbackDeferred=true;return;}
    channelFallbackDeferred=false;
    const d=shortDevice(chat.device_id),label=d?.name || chat.device_name || chat.device_id;
    setText($('chat-channel-heading'),action==='connect'?'请手动告知 Dot 连接对话':'请手动告知 Dot 暂停对话');
    setText($('chat-channel-device'),label+' · '+chat.device_id+' · '+chat.id);
    const reason=describeChannelReason(watch.channel);
    const phrase=action==='connect'?'连接对话 '+chat.id:'暂停对话 '+chat.id;
    setText($('chat-channel-status'),(action==='connect'?'Dot 已超过 1 分钟未自动连接此对话':'Dot 已超过 1 分钟未响应暂停事件订阅')+'（'+reason+'）。\n建议手动前往 Dot 告知它发送或执行：');
    $('chat-channel-id').value=chat.id;
    $('chat-channel-phrase').value=phrase;
    $('chat-channel-id-copy').textContent='复制 ID';
    $('chat-channel-copy').textContent='复制话术';
    dialog.showModal();
  }
  async function maybeShowChannelFallback(watch){
    if(!watch||watch.timer!==null||watch.fallbackShown||paneHidden()||stopped||authExpired)return;
    await requestSync();
    if(channelWatch!==watch||watch.fallbackShown||paneHidden()||authExpired||isChannelSatisfied(chat,watch.action))return;
    watch.fallbackShown=true;
    showChannelFallback(watch);
  }
  function startChannelWatch(chatId,action,channelInfo=null){
    if(!chat || chat.id!==chatId)return;
    clearChannelWatch(true);
    if(isChannelSatisfied(chat,action)){
      showNotice(action==='connect'?'对话 '+chatId+' 已处于 Dot 连接状态':'对话 '+chatId+' 已暂停事件订阅','info');
      return;
    }
    showNotice(channelNotice(action,channelInfo),'info');
    const watch={chat:chatId,action,timer:null,channel:channelInfo,fallbackShown:false};
    channelWatch=watch;
    watch.timer=setTimeout(()=>{watch.timer=null;void maybeShowChannelFallback(watch);},CHANNEL_FALLBACK_MS);
  }
  async function controlChannel(action){
    const id=chat.id,own=generation,request=++channelRequest;
    clearChannelWatch(true);
    manualDisconnect=action==='disconnect'?{chat:id,at:Date.now()+CHANNEL_FALLBACK_MS+30000}:null;
    showNotice(channelNotice(action,null),'info');
    try{
      const result=await api(action,{chat_id:id});
      if(generation!==own||channelRequest!==request)return;
      if(result.chat)setChat(result.chat);
      startChannelWatch(id,action,result.channel);
    }catch(error){
      if(generation!==own||channelRequest!==request)return;
      manualDisconnect=null;errors(error);
    }
  }
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',()=>{
    if(channelFallbackDeferred&&channelWatch&&chat?.id===channelWatch.chat&&!isChannelSatisfied(chat,channelWatch.action))showChannelFallback(channelWatch);
  });
  ${deviceSettingsScript}
  ${timerScript}
  ${searchScript}
  const slashMenu=$('chat-slash-menu'),slashCommands=[{name:'/goal',description:'查看或管理目标：edit、pause、resume、clear',chatOnly:true},{name:'/plan',description:'进入计划模式，/plan off 返回普通模式',chatOnly:true},{name:'/quote',description:'引用普通消息，/quote cancel 取消引用'},{name:'/search',description:'搜索本会话或本设备的聊天记录',device:true},{name:'/permissions',description:'管理这台电脑的权限',device:true},{name:'/workspaces',description:'管理这台电脑的工作区',device:true},{name:'/export',description:'下载完整会话与附件 ZIP'},{name:'/connect',description:'通知 Dot 连接当前对话'},{name:'/disconnect',description:'通知 Dot 暂停当前对话的事件订阅'},{name:'/timer',description:'定时消息 · 单次、循环、暂停和管理'},{name:'/title',description:'修改当前对话标题'},{name:'/delete',description:'删除当前对话并通知 Dot 清理连接'},{name:'/tasks',description:'Super Agent：任务列表',agent:true},{name:'/task-new',description:'Super Agent：新建任务',agent:true,argument:true},{name:'/task',description:'Super Agent：定向跟进任务',agent:true,argument:true},{name:'/cancel',description:'Super Agent：取消后续工作',agent:true,argument:true},{name:'/retry',description:'Super Agent：明确重试',agent:true,argument:true},{name:'/pause',description:'Super Agent：暂停调度',agent:true},{name:'/task-resume',description:'Super Agent：恢复调度',agent:true}];let slashItems=[],slashIndex=0,slashDismissed=null;
  function hideSlash(){slashMenu.hidden=true;text.setAttribute('aria-expanded','false');text.removeAttribute('aria-activedescendant');}
  function closeSlash(){hideSlash();slashDismissed=text.value;}
  function paintSlash(){const top=slashMenu.scrollTop;slashMenu.replaceChildren();for(const [i,command] of slashItems.entries()){const item=document.createElement('button');item.type='button';item.id='chat-slash-option-'+i;item.tabIndex=-1;item.setAttribute('role','option');item.setAttribute('aria-selected',String(i===slashIndex));const name=document.createElement('strong'),description=document.createElement('span');name.textContent=command.name;description.textContent=command.description;item.append(name,description);item.addEventListener('pointerdown',e=>e.preventDefault());item.addEventListener('click',()=>void runSlash(command.name));slashMenu.append(item);}
    slashMenu.scrollTop=top;
    const selected=slashMenu.children[slashIndex];
    if(!selected||slashMenu.hidden)return;
    text.setAttribute('aria-activedescendant',selected.id);
    const topEdge=slashMenu.getBoundingClientRect().top+slashMenu.clientTop,bottomEdge=topEdge+slashMenu.clientHeight,item=selected.getBoundingClientRect();
    if(item.top<topEdge)slashMenu.scrollTop-=topEdge-item.top;
    else if(item.bottom>bottomEdge)slashMenu.scrollTop+=item.bottom-bottomEdge;}
  function refreshSlash(){const prefix=text.value;if(!device || !/^\/[a-z-]*$/i.test(prefix)||text.selectionStart!==prefix.length||prefix===slashDismissed){hideSlash();return;}slashItems=slashCommands.filter(c=>(chat||c.device)&&(!c.agent||chat?.mode==='super_agent')&&(!c.chatOnly||isPlainChat())&&c.name.startsWith(prefix.toLowerCase()));slashIndex=0;if(!slashItems.length){hideSlash();return;}slashMenu.hidden=false;text.setAttribute('aria-expanded','true');slashMenu.scrollTop=0;paintSlash();}
  function isSlashCommand(value){return slashCommands.some(c=>!c.agent&&(value.trim().split(/\s+/,1)[0]===c.name));}
  async function runSlash(value){
    const [command,...parts]=value.trim().split(/\s+/),entry=slashCommands.find(c=>c.name===command);if(!entry||!device||(!chat&&!entry.device))return;if(command==='/search')return chatSearch(value);if(command==='/timer')return chatTimer.command(value);if(entry.agent){if(chat?.mode!=='super_agent')return;text.value=command+(entry.argument?' ':'');closeSlash();text.focus();if(!entry.argument)composer.requestSubmit();return;}if(entry.chatOnly){
      if(!isPlainChat()||interactionBusy||sending||uploading)return;
      const own=generation,argument=value.trim().slice(command.length).trim();
      setDraftText('');recall=null;sendKey=null;closeSlash();clearError();
      try{
        if(command==='/plan')await setInteraction(argument==='off'?'normal':'plan',argument==='off'?'':argument);
        else{
          const result=await api('goal',{chat_id:chat.id,operation:'command',input:argument,request_key:crypto.randomUUID()});
          if(own===generation){showNotice(goalText(result.goal),'info');await requestSync();}
        }
      }catch(error){if(own===generation){if(!text.value)setDraftText(value);errors(error);void requestSync();}}
      return;
    }
    setDraftText('');recall=null;sendKey=null;closeSlash();
    if(entry.device)await showDeviceSettings(command.slice(1),chat?.device_id||device);
    else if(command==='/quote'){try{await chooseQuote(parts);}catch(error){errors(error);}}
    else if(command==='/connect'||command==='/disconnect')await controlChannel(command.slice(1));
    else if(command==='/title'){titleAction='rename';$('chat-create-options').hidden=true;$('chat-title-input').disabled=false;$('chat-title-heading').textContent='修改标题';$('chat-title-input').value=parts.join(' ')||chat.title||'';titleDialog.returnValue='';titleDialog.showModal();$('chat-title-input').focus();}
    else if(command==='/delete'){$('chat-delete-dialog').returnValue='';$('chat-delete-dialog').showModal();}
    else if(command==='/export'){
      if(exportRun)return;const target={...chat},abort=new AbortController();exportRun=abort;const dialog=$('chat-export-dialog');$('chat-export-progress').textContent='正在读取完整会话…';dialog.showModal();
      try{const result=await window.bridgeChatExport(api,target,value=>{$('chat-export-progress').textContent=value;},abort.signal);const url=URL.createObjectURL(result.blob),link=document.createElement('a');link.href=url;link.download=result.filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);dialog.close();}
      catch(error){if(error.name!=='AbortError')errors(error);}finally{if(dialog.open)dialog.close();exportRun=null;}
    }
  }
  $('chat-export-cancel').addEventListener('click',()=>{exportRun?.abort();$('chat-export-dialog').close();});$('chat-export-dialog').addEventListener('cancel',()=>exportRun?.abort());
  text.setAttribute('aria-controls','chat-slash-menu');text.setAttribute('aria-autocomplete','list');
  $('chat-channel-close').addEventListener('click',()=>$('chat-channel-dialog').close());
  async function copy(element,button,label){try{await navigator.clipboard.writeText(element.value);button.textContent='已复制';}catch{element.focus();element.select();errors(new Error('请复制已选中的'+label));}}
  $('chat-channel-id-copy').addEventListener('click',()=>copy($('chat-channel-id'),$('chat-channel-id-copy'),'对话 ID'));
  $('chat-channel-copy').addEventListener('click',()=>copy($('chat-channel-phrase'),$('chat-channel-copy'),'建议话术'));
  for(const item of initial.devices){
    const option=document.createElement('option');option.value=item.id;deviceSelect.append(option);
    const row=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span'),badge=document.createElement('span');
    row.className='chat-device-option';input.className='chat-device-radio';input.type='radio';input.name='chat-device-choice';input.value=item.id;
    name.className='chat-device-option-name';name.textContent=item.name+' · '+item.id;badge.className='chat-unread';badge.hidden=true;
    row.append(input,name,badge);$('chat-device-options').append(row);deviceRows.set(item.id,{input,badge,name:name.textContent});
    input.addEventListener('change',()=>{if(!input.checked)return;deviceSelect.value=item.id;deviceSelect.dispatchEvent(new Event('change'));});
    input.addEventListener('click',e=>{if(e.detail>0){$('chat-device-menu').open=false;$('chat-device-current').focus();}});
  }
  deviceSelect.value=device;syncDevicePicker();
  $('chat-device-menu').addEventListener('keydown',e=>{if(e.key==='Escape'&&$('chat-device-menu').open){e.preventDefault();$('chat-device-menu').open=false;$('chat-device-current').focus();}});
  function pauseLatency(){clearTimeout(latencyTimer);latencyTimer=null;latencyRun?.abort();latencyRun=null;}
  function startLatency(){
    pauseLatency();const target=device,badge=$('chat-device-latency');badge.hidden=!target;
    if(latencyTarget!==target){latencyTarget=target;delete badge.dataset.checkedAt;if(target){const known=shortDevice(target);if(typeof known?.online==='boolean')window.bridgeConnection.render(badge,known);else{badge.textContent='测量中';badge.dataset.quality='warning';badge.removeAttribute('title');}}}
    if(!target || stopped || paneHidden() || authExpired)return;
    async function refresh(){
      const active=new AbortController();latencyRun=active;
      try{const result=await api('devices',{device_id:target},active.signal);
        if(latencyRun!==active || target!==device || paneHidden())return;
        const current=result.computers[0];if(current)window.bridgeConnection.render(badge,current);else{badge.textContent='不可访问';badge.dataset.quality='offline';delete badge.dataset.checkedAt;}
      }catch(error){if(latencyRun===active && !active.signal.aborted){badge.textContent=error.status===401?'登录已过期':'延迟未测得';badge.dataset.quality='warning';badge.removeAttribute('title');delete badge.dataset.checkedAt;}}
      finally{if(latencyRun===active){latencyRun=null;if(!stopped && !paneHidden() && !authExpired)latencyTimer=setTimeout(refresh,60000);}}
    }
    const checked=Date.parse(badge.dataset.checkedAt||'');const delay=Math.max(0,60000-(Date.now()-checked));if(delay>0)latencyTimer=setTimeout(refresh,delay);else void refresh();
  }
  function visibility(){if(paneHidden()){cancelHistory();pauseLatency();if(document.hidden){closeLive();closeListUnread();}}else{
    historyBlocked=false;connectListUnread();connectLive();if(deferredSync)void requestSync();showOtherUnread();queueRead();void maybeShowChannelFallback(channelWatch);startLatency();scheduleHistory();
  }}
  window.addEventListener('workbench:clear',()=>{uploadRun?.abort();uploads.clear();drafts.clear();});
  window.addEventListener('workbench:connection',event=>{
    if(event.detail==='ready'){failoverNotice.hidden=true;if(chat&&!paneHidden())void requestSync();}
    const job=chat&&uploads.get(chat.id)?.[0];
    if(uploading&&job&&['sync','switching'].includes(event.detail)){job.phase='service';uploadStatus(job);renderAttachments();}
  });
  document.addEventListener('visibilitychange',visibility);window.addEventListener('workbench:activate',visibility);window.addEventListener('workbench:deactivate',visibility);
  window.addEventListener('workbench:navigate',e=>{const u=new URL(e.detail,location.origin),target=u.searchParams.get('device'),id=u.searchParams.get('id');if(target&&device!==target&&!uploading&&!sending){deviceSelect.value=target;deviceSelect.dispatchEvent(new Event('change'));}if(id&&id!==chat?.id)openChat(id).catch(errors);});
  const reconcileQuietState=()=>{if(!paneHidden() && !stopped && !authExpired && chat && live?.readyState!==WebSocket.OPEN)void requestSync();};
  let stateReconcileTimer=setInterval(reconcileQuietState,60000);
  window.addEventListener('pagehide',()=>{clearInterval(stateReconcileTimer);clearTimeout(claimExpiryTimer);clearChannelWatch(false);stopped=true;cancelHistory();pauseLatency();closeLive();closeListUnread();controller.abort();});
  window.addEventListener('pageshow',event=>{if(event.persisted){stopped=false;controller=new AbortController();if(chat&&uploads.get(chat.id)?.[0]?.phase!=='paused')void runUploads().catch(errors);stateReconcileTimer=setInterval(reconcileQuietState,60000);connectListUnread();connectLive();void requestSync();queueRead();startLatency();scheduleHistory();}});
  startLatency();connectListUnread();
  (initial.chat?openChat(initial.chat):refreshList()).catch(errors);controls();
})();
</script>`;

