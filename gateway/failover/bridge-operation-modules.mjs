/** Bridge application mapping; authorization itself remains backend-owned.
 * Unknown tools/paths are deliberately not opened before migration completes.
 */
const readOnlyDevices=new Set(['computer.list']);
const chatTools=new Set(['chat.goal','chat.plan','chat.list','chat.create','chat.resume','chat.context',
 'chat.working_context','chat.maintenance','chat.subscription_handoff','chat.history','chat.reply','chat.pending',
 'chat.receipt','chat.processing','chat.trace','chat.summary','chat.attachment','chat.channel','chat.disconnect',
 'chat.task','chat.timer','chat.repository']);
const remoteTools=new Set(['computer.recover','computer.lock_mode','computer.workspaces','computer.open',
 'computer.files','computer.transfer','computer.skills','computer.agents','computer.present','computer.web',
 'computer.jobs','computer.image','computer.exec','computer.input','computer.wait','computer.stop',
 'computer.release','computer.modules','computer.module_tools','computer.module_call']);
export function bridgeToolModule(name,args){
 if(readOnlyDevices.has(name))return args?.chat_context===undefined?'devices':'remote';
 if(name==='chat.attachment'&&args!==undefined&&args?.operation!=='info'&&args?.operation!=='read')return 'remote';
 if(chatTools.has(name))return 'chat';
 if(remoteTools.has(name))return 'remote';
 return null;
}
export function bridgeBrowserModule(path,method){
 if(['/authorize','/token','/register','/manage/accounts','/manage/profile'].includes(path))return 'accounts';
 if(path.startsWith('/device/pair')||path==='/device/connect')return 'devices';
 if(path==='/chat'||path.startsWith('/chat/'))return 'chat';
 if(path==='/manage'&&method==='GET')return 'devices';
 if(path.startsWith('/manage/terminal/')||path.startsWith('/transfers/')||
  path.startsWith('/manage/files/')||path==='/manage/files'||path.startsWith('/download/'))return 'remote';
 return null;
}
