import type {Data} from './types';

export function desktopAccess(settings:Data|undefined):boolean {
  return settings?.access?.full_access===true && settings.access_applied===settings.access.revision;
}

export function requireDesktopAccess(settings:Data|undefined):void {
  if(!desktopAccess(settings))throw Object.assign(new Error('开启桌面操作需要完全访问权限'),{code:'cua_access'});
}

export function requireDesktopEnabled(settings:Data|undefined):void {
  requireDesktopAccess(settings);
  if(settings?.cua_enabled===false)throw Object.assign(new Error('此电脑已关闭桌面操作'),{code:'cua_disabled'});
}

// Adapt only the upstream help text for clients using Bridge-managed consent.
// Program output, denial messages and screenshots must pass through unchanged.
export function desktopHelp(action:string,result:Data):Data {
  const reply=result._cua_result;
  if(!reply||reply.isError||!['cua_get_api_reference','cua_reset'].includes(action))return result;
  const content=reply.content.map((block:Data)=>{
    if(block.type!=='text')return block;
    const text=action==='cua_reset'
      ?block.text.replace('Application access granted earlier still applies;', 'Bridge desktop permissions and existing app denials still apply;')
      :block.text.replace('cua.getApp requests user consent;',
        'Bridge requires full access and desktop control to be enabled on the device. cua.getApp does not ask for separate app approval;')
        .replace('After consent, applications', 'After selection, applications')
        .replace('You can request system input.', 'System input is available with desktop control.')
        .replace('Leave useSystemInput unset for ordinary operations, even after approval.', 'Leave useSystemInput unset for ordinary background operations.')
        .replace(/When approval is enabled, the first explicit system input requests permission;.*?Wait for an outstanding request to finish\./,
          'Bridge enables system input with full access and desktop control. No further approval is required. ' +
          'Use useSystemInput: true on each supported action when physical input is needed. Confirm the target window and focus first. ' +
          'Prefer setValue for a whole editable field and selectText for a literal selection. ' +
          'For a Windows text replacement, verify the field and original text first. In one program, call await win.selectText(id, original) immediately followed by await win.typeText(replacement). ' +
          'A pause or an intervening tree read can lose focus. Read the resulting text and selection after the pair. ' +
          'On Windows, to send Ctrl+A use win.pressKey("a", ["ctrl"], {useSystemInput: true}) after focusing the editor. ' +
          'Windows typeText sends window messages, paste replaces the clipboard and sends Ctrl+V, and scroll uses the system pointer. ' +
          'Recheck the focused field and its value after window-directed typing. A locked Windows session can deny clipboard access even if the editor is visible. ' +
          'For macOS background paste use app.paste with an enabled Paste menu item. If it is disabled, prefer the editable control. ' +
          'Only if a fresh read confirms no insertion, activate the intended app, verify focus and then paste. ' +
          'For clipboard content already prepared, use app.pressKey("v", ["cmd"], {useSystemInput: true}) on macOS or win.pressKey("v", ["ctrl"], {useSystemInput: true}) on Windows. ' +
          'Do not pass useSystemInput to paste, typeText or scroll. Preserve requested formatting. ' +
          'For double-click, take a fresh screenshot after activation, scrolling or resizing, then win.click([x,y], {clickCount: 2}) on the intended word in screenshot pixels. ' +
          'For a physical double-click also set useSystemInput: true. Dispatched does not prove success. ' +
          'Check fresh content, selection or scroll position. Never repeat an uncertain write or paste.');
    return {...block,text};
  });
  return {...result,_cua_result:{...reply,content}};
}

export function hostDecision(record:Data,answer:Data):string {
  if(answer.action!=='accept')return answer.action==='decline'?'rejected':'cancelled';
  return record.module_confirmation&&answer.content?.start!==true?'rejected':'allowed-once';
}

export function managementRequest(settings:Data|undefined,args:Data):Data {
  const action=args.cua_action;
  if(!['status','disable','unregister','uninstall'].includes(action))requireDesktopAccess(settings);
  if(settings?.capabilities?.includes('cua_dsh_v1')){
    if(!['status','enable','disable','permissions','request_permission','open_settings','reveal',
      'applications','revoke','retry_approval'].includes(action))
      throw new Error('未知的 DSH CUA 管理操作');
    const {permission,profile,application}=args;
    return {action,permission,profile,application};
  }
  if(!settings?.capabilities?.includes('cua_external_v1'))
    throw new Error('请先更新这台电脑的 Bridge 客户端');
  if(!['status','detect','register','unregister','install','uninstall'].includes(action))
    throw new Error('未知的 CUA 管理操作');
  if(action!=='register')return {action};
  if(typeof args.path!=='string'||!args.path.trim())throw new Error('请选择目标电脑上的驱动路径');
  return {action,path:args.path};
}
