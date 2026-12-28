import {json,type Data} from './types';
import type {DeviceTransport} from './transport';

/** Only the authenticated web route calls this. No request record, chat, blob or replay. */
export async function humanDesktop(transport:DeviceTransport,device:string,info:Data|undefined,
    input:Data,authorize:()=>Promise<void>):Promise<Response>{
  if(!info)return json({error:'电脑不存在',code:'device_missing'},404);
  if(!transport.socket(device))return json({error:'这台电脑已离线，请在连接后重试',code:'device_offline'},409);
  if(!['Darwin','Windows'].includes(info.system))return json({error:'目前支持查看 Mac 和 Windows 电脑',code:'desktop_unsupported'},409);
  if(!info.capabilities?.includes('human_desktop_v1'))
    return json({error:'这台电脑需要更新 Computer Bridge 后才能查看桌面',code:'desktop_update'},409);

  const method='bridge.human_desktop';
  if(input.action==='list'){
    const result=await transport.rpc(device,method,{action:'list'},false,AbortSignal.timeout(15000),
      undefined,Date.now()+15000,authorize);
    await authorize();
    return json(result);
  }
  if(input.action!=='capture')return json({error:'未知桌面操作'},400);
  const abort=new AbortController(),encoder=new TextEncoder();
  const {screen,desktop}=input;
  const stream=new ReadableStream<Uint8Array>({
    async start(controller){
      const send=(event:Data)=>{
        if(!abort.signal.aborted)controller.enqueue(encoder.encode(JSON.stringify(event)+'\n'));
      };
      try{
        const result=await transport.rpc(device,method,{action:'capture',screen,desktop},false,
          abort.signal,undefined,Date.now()+45000,authorize,stage=>send({stage}));
        await authorize();
        if(result?.screen!==screen||result?.desktop!==desktop||!result.jpeg)
          throw new Error('电脑返回的画面与所选桌面不符，请重新选择');
        send({result});
      }catch(error){
        const e=error as Data;
        send({code:e.code,error:e.message||'未能获取桌面画面，请重试'});
      }finally{
        if(!abort.signal.aborted)controller.close();
      }
    },
    cancel(){abort.abort();}
  });
  return new Response(stream,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8',
    'Cache-Control':'private, no-store, no-transform','X-Content-Type-Options':'nosniff'}});
}
