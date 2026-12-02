/** Authenticated browser filesystem actions. This route is not part of MCP. */
import type {Actor} from './accounts';
import type {FileTransferHttp} from './file_transfer_http';
import {json,type Data} from './types';
export async function humanFileAction(device:string,value:Data,actor:Actor,revision:number,transfers:FileTransferHttp,
    rpc:(device:string,method:string,args:Data,signal:AbortSignal)=>Promise<Data>,authorize:()=>Promise<void>):Promise<Response>{
  await authorize();
  if(value.action==='open')return json({device:value.device,revision});
  if(!['roots','list','mkdir','rename','trash','delete','preview','preview_stat','preview_read','preview_thumbnail','download_begin','upload_begin','find','job_status','job_cancel','copy_items','move_items','text_save'].includes(value.action))return json({error:'未知文件操作'},400);
  const session='human-files:'+actor.id;
  const args:Data={action:value.action,session,grant:actor.epoch+":"+revision};
  for(const k of ['path','offset','length','version','size','sha256','overwrite','name','paths','permanent','sort','descending','filter','destination','content_b64','policy','job_id','request_key','query','seen'])if(value[k]!==undefined)args[k]=value[k];
  const result=await rpc(device,'bridge.human_files',args,AbortSignal.timeout(120_000));
  await authorize();
  if(!value.action.endsWith('_begin'))return json(result);
  const http=await transfers.issue(result,{device,args,account:actor.id,transfer_revision:revision,
    human:{name:result.name,mime:result.mime,preview:value.preview===true,
           session_expires:value.session_expires}},actor.epoch);
  return json({url:http.url,size:result.size,sha256:result.sha256,max_patch_size:http.max_patch_size});
}
