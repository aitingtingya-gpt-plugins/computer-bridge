// Adopt original client registrations into the source's ordinary replication log.
// The operator transports fingerprints; the Hub obtains the actual bytes from its
// original binding. Never fetch bearer, refresh, or grant values with this tool.
import {readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {readCloudflareToken} from './credentials.mjs';
import {registrationDigest} from '../../failover/legacy-registrations.ts';

const [file,mode,out]=process.argv.slice(2);
if(!file||!out||!['compare','copy'].includes(mode))throw Error('Usage: copy-legacy-registrations.mjs PRIVATE_CLUSTER.json compare|copy PRIVATE_RECEIPT.json');
const dir=dirname(resolve(file)),cfg=JSON.parse(await readFile(file,'utf8'));
const node=cfg.nodes.find(n=>n.id===cfg.sourceId),epoch=0;
if(!node||node.origin!=='https://'+node.projectName+'.pages.dev'||!node.oauthNamespaceId)throw Error('original Hub and namespace required');
const auth=ref=>readCloudflareToken(ref,dir);
const [cf,control]=await Promise.all([auth(node.usageCredential),auth(node.controlCredential)]);
const get=async(url,token,body)=>{
  const r=await fetch(url,{method:body?'POST':'GET',headers:{...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error('registration reconciliation HTTP '+r.status);
  return r;
};
const hub=async(action,body)=>(await get(new URL('/__bridge_failover/'+action+'?epoch='+epoch,node.origin),control,body)).json();
async function writer(){
  const [r,s]=await Promise.all([(await get(new URL('/.well-known/computer-bridge-route',cfg.publicOrigin))).json(),hub('status')]);
  if(r.targetId!==node.id||r.generation!==epoch||s.phase!=='active'||s.epoch!==epoch||s.syncPaused||s.freezeRequested)
    throw Error('original active writer changed');
}
const base='https://api.cloudflare.com/client/v4/accounts/'+node.accountId+'/storage/kv/namespaces/'+node.oauthNamespaceId;
async function fingerprints(){
  const witnesses=[];let cursor='';
  do{
    const query=new URLSearchParams({prefix:'client:',limit:'1000',...(cursor?{cursor}:{})});
    const list=await(await get(base+'/keys?'+query,cf)).json();
    if(!list.success||!Array.isArray(list.result))throw Error('cannot read original client registry');
    for(let i=0;i<list.result.length;i+=6){
      const group=list.result.slice(i,i+6);
      witnesses.push(...await Promise.all(group.map(async k=>{
        if(!k.name.startsWith('client:'))throw Error('unexpected registration key type');
        const value=await(await get(base+'/values/'+encodeURIComponent(k.name),cf)).text();
        return {key:k.name,sha256:await registrationDigest(k.name,{value,expires:k.expiration??null,metadata:k.metadata??null})};
      })));
    }
    const next=list.result_info?.cursor??'';if(next&&next===cursor)throw Error('registry cursor did not advance');cursor=next;
  }while(cursor);
  witnesses.sort((a,b)=>Buffer.compare(Buffer.from(a.key),Buffer.from(b.key)));
  if(new Set(witnesses.map(k=>k.key)).size!==witnesses.length)throw Error('registry changed during enumeration');
  return witnesses;
}
async function pass(mode,entries){
  const total={missing:0,copied:0,identical:0,overridden:0};
  for(let i=0;i<entries.length;i+=8){
    const group=entries.slice(i,i+8),r=await hub('legacy-registrations',{mode,entries:group});
    if(!Object.keys(total).every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)||r.missing+r.identical+r.overridden!==group.length||
      r.copied!==(mode==='copy'?r.missing:0))throw Error('incomplete registration receipt');
    for(const k of Object.keys(total))total[k]+=r[k];
  }
  return total;
}
await writer();
const entries=await fingerprints(),before=await pass('compare',entries);
const written=mode==='copy'?await pass('copy',entries):null;
const readback=mode==='copy'?await pass('compare',entries):before;
await writer();
if(mode==='copy'&&readback.missing)throw Error('source still has unreplicated client registrations');
const receipt={at:new Date().toISOString(),mode,source:node.id,epoch,count:entries.length,
  sha256:createHash('sha256').update(JSON.stringify(entries)).digest('hex'),before,written,readback,
  scope:'original client registrations only; expiry, metadata and stronger local overrides preserved'};
await writeFile(out,JSON.stringify(receipt,null,2)+'\n',{mode:0o600,flag:'wx'});
console.log(JSON.stringify(receipt));
