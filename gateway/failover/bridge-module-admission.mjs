import {bridgeBrowserModule,bridgeToolModule} from './bridge-operation-modules.mjs';
const afterAll=['devices','chat','remote'];
const deviceLate=new Set(['remove','rename','access','workspace_save','workspace_remove','lock_mode']);
const chatLate=new Set(['approval-decide','approval-claim','cua','device-access-save','upload-from-device']);
const effect=(v,d,operation)=>v&&{module:v,dependencies:d,operation};
/** Application-level conservative admission. This does not replace OAuth,
 * request admission, storage-class ownership, or the source's writer fence. */
export function classifyBridgeOperation({path,method='GET',action=null,tool,arguments:args}={}){
 if(tool!==undefined){
   const module=bridgeToolModule(tool,args);
   if(!module)return null;
   if(tool==='chat.attachment'&&args?.operation!=='info'&&args?.operation!=='read')return effect(module,['remote'],'write');
   return effect(module,[],tool==='computer.list'?'read':'dispatch');
 }
 const module=path==='/manage'&&method==='POST'?'devices':bridgeBrowserModule(path,method);
 if(!module)return null;
 if(module==='accounts'){
   if(['/register','/token','/authorize'].includes(path))return effect(module,[],'dispatch');
   if(method==='GET')return effect(module,[],'read');
   // Credentials/revocation can close sockets, invalidate file epochs and
   // cancel chat/remote work. Unknown mutations are not split.
   return effect(module,afterAll,'write');
 }
 if(module==='devices'){
   if(path==='/device/connect')return effect(module,[],'attachment');
   if(method==='GET')return effect(module,[],'read');
   if(action==='approve'||path==='/device/pair')return effect(module,[],'write');
   if(deviceLate.has(action))return effect(module,['chat','remote'],'write');
   return null;
 }
 if(module==='chat'){
   if(chatLate.has(action))return effect(module,['remote'],'dispatch');
   if(method==='POST'&&typeof action!=='string')return null;
   return effect(module,[],method==='GET'?'read':'dispatch');
 }
 return effect(module,[],method==='GET'?'read':'dispatch');
}
