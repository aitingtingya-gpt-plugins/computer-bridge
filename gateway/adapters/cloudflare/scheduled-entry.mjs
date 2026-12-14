// Cloudflare cron is UTC. 22:00 UTC is 06:00 the next day in Beijing.
export const DAILY_SYNC_CRON='0 22 * * *';
export const DAILY_SYNC_PATH='/internal/failover/sync-now';
const beijingOffset=8*3600000, day=24*3600000;
const ordinaryStart=6*3600000;
const dailyStart=now=>Math.floor((now+beijingOffset)/day)*day+ordinaryStart-beijingOffset;
// Cron is configured to the minute. Keep the provider's original seconds
// in the receipt so delayed delivery still belongs to its original batch.
export function isDailyCron(event){
  if(event?.cron!==DAILY_SYNC_CRON||!Number.isSafeInteger(event.scheduledTime))return false;
  const offset=event.scheduledTime-dailyStart(event.scheduledTime);
  return offset>=0&&offset<60000;
}
const utf8=new TextEncoder();

async function authorized(request,secret){
  if(typeof secret!=='string'||!secret)return false;
  const header=request.headers.get('Authorization');
  if(!header?.startsWith('Bearer '))return false;
  const subtle=crypto.subtle;
  const digest=value=>subtle.digest('SHA-256',utf8.encode(value));
  const [actual,expected]=await Promise.all([digest(header.slice(7)),digest(secret)]);
  if(typeof subtle.timingSafeEqual==='function')return subtle.timingSafeEqual(actual,expected);
  const a=new Uint8Array(actual), b=new Uint8Array(expected);
  let mismatch=0;
  for(let i=0;i<a.length;i++)mismatch|=a[i]^b[i];
  return mismatch===0;
}

const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});

export function createWorkerScheduledEntry({run,secret,clock=Date.now}){
  if(typeof run!=='function'||typeof clock!=='function')throw TypeError('sync handler and clock are required');
  return {
    async fetch(request){
      if(new URL(request.url).pathname!==DAILY_SYNC_PATH)return null;
      if(request.method!=='POST')return json({error:'method_not_allowed'},405);
      if(!await authorized(request,secret))return json({error:'unauthorized'},401);
      const now=clock();
      if(!Number.isSafeInteger(now))throw TypeError('invalid clock');
      const result=await run({kind:'daily',scheduledAt:dailyStart(now),manual:true});
      return json(result,result?.status==='complete'?200:409);
    },
    async scheduled(controller){
      if(!isDailyCron(controller))return {status:'not_scheduled'};
      return run({kind:'daily',scheduledAt:controller.scheduledTime,manual:false});
    },
  };
}
