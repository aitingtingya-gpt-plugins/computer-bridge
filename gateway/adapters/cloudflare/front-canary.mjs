const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const utf=s=>new TextEncoder().encode(s);
export const canaryPath='/__bridge_front_canary';
const sign=async(secret,parts)=>{
  const k=await crypto.subtle.importKey('raw',utf(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',k,utf(JSON.stringify(parts))));
};
export const requestProof=(key,origin,nonce)=>sign(key,['front-canary-request-v1',origin,nonce]);
const answer=(key,report)=>sign(key,['front-canary-answer-v1',report]);
export async function canaryResponse(request,env,identity){
  const u=new URL(request.url),nonce=u.searchParams.get('nonce'),front=env.BRIDGE_FRONT_ORIGIN;
  if(!front||!env.ROUTE_READ_TOKEN||request.method!=='GET'||![front,env.PUBLIC_URL].includes(u.origin)||
    !nonce||!/^[0-9a-f]{32}$/.test(nonce)||request.headers.get('x-bridge-canary')!==await requestProof(env.ROUTE_READ_TOKEN,u.origin,nonce))
    return new Response(null,{status:404});
  let result;
  try{result=await identity();}catch{result={state:'unconfirmed'};}
  const report={nonce,front,servedAt:u.origin,publicOrigin:env.PUBLIC_URL,...result};
  return Response.json({report,proof:await answer(env.ROUTE_READ_TOKEN,report)},{headers:{'cache-control':'no-store'}});
}
export async function readFrontCanary({origin,front,publicOrigin,key,fetcher=fetch}){
  const nonce=hex(crypto.getRandomValues(new Uint8Array(16)));
  const url=new URL(canaryPath,origin);url.searchParams.set('nonce',nonce);
  const r=await fetcher(url,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(12000),
    headers:{'x-bridge-canary':await requestProof(key,origin,nonce)}});
  if(!r.ok)throw Error('front canary did not answer: HTTP '+r.status);
  const {report,proof}=await r.json();
  if(report?.nonce!==nonce||report.front!==front||report.servedAt!==origin||report.publicOrigin!==publicOrigin||proof!==await answer(key,report))
    throw Error('fixed-front identity was not confirmed');
  return report;
}
export const writerMatches=(a,b)=>a?.targetId===b.targetId&&a.generation===b.generation&&
  a.migrationId===b.migrationId&&a.phase==='active'&&!a.batchId;
