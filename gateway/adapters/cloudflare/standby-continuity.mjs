// Read the current published cursors around one fresh, domain-separated signer
// challenge. The operator never reads the browser signing key or stores proofs.
import {randomBytes,timingSafeEqual} from 'node:crypto';

export async function standbyContinuity({nodes,publicOrigin},source,generation,through,credential,request=fetch){
  if(!Number.isSafeInteger(through)||through<0||!Number.isSafeInteger(generation)||generation<0||
     nodes.length<2||!nodes.some(n=>n.id===source))throw Error('expected a source, replicas and a fixed watermark');
  const nonce=randomBytes(32).toString('base64url');
  const readings=await Promise.all(nodes.map(async n=>{
    if(!/^[a-z0-9-]+$/.test(n.projectName)||n.origin!=='https://'+n.projectName+'.pages.dev'||n.origin===publicOrigin)
      throw Error('expected dedicated Pages control origin');
    const main=n.id===source,epoch=generation+(main?0:1),token=await credential(n.controlCredential);
    const post=async(action,body)=>{
      const r=await request(n.origin+'/__bridge_failover/'+action+'?epoch='+epoch,{method:'POST',redirect:'error',cache:'no-store',
        headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
      return {http:r.status,body:await r.json().catch(()=>null)};
    };
    const cursor=async()=>{const r=await post('business-cursor',{});if(r.http!==200||!(r.body?.cursor===null||
      Number.isSafeInteger(r.body?.cursor)&&r.body.cursor>=0))throw Error(n.id+' committed cursor not confirmed');return r.body.cursor;};
    const before=main?null:await cursor();
    const r=await post('signing-proof',{nonce}),proof=r.http===200&&typeof r.body?.proof==='string'&&/^[a-f0-9]{64}$/.test(r.body.proof)?Buffer.from(r.body.proof,'hex'):null;
    const after=main?null:await cursor();
    return {id:n.id,epoch,before,after,proof,http:r.http};
  }));
  const original=readings.find(r=>r.id===source).proof;
  const members=readings.map(({id,epoch,before,after,proof,http})=>{
    const signer=!proof?'unavailable':!original?'source_unavailable':timingSafeEqual(proof,original)?'match':'different';
    return {id,epoch,...(id===source?{}:{before,after}),http,signer,ready:signer==='match'&&(id===source||before===through&&after===through)};
  });
  return {at:new Date().toISOString(),source,generation,through,confirmed:members.every(r=>r.ready),members};
}
