// Single host migration between existing Pages projects. It never changes the business writer.
import {DatabaseSync} from 'node:sqlite';
import {openSync,closeSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {scopedCloudflareRequest} from './route-driver.mjs';
import {readCloudflareToken} from './credentials.mjs';
import {readFrontCanary,writerMatches} from './front-canary.mjs';

const must=(condition,message)=>{if(!condition)throw Error(message);};
const http={method:'GET'},post=data=>({method:'POST',body:JSON.stringify(data)});
const projectPath=p=>'/accounts/'+p.accountId+'/pages/projects/'+p.project;
const fields=r=>Object.fromEntries(['id','type','name','content','proxied','ttl','comment','tags','settings'].filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]]));
function receipts(file){
  for(const name of [file,file+'.lock'])closeSync(openSync(name,'a',0o600));
  const db=new DatabaseSync(file),lock=new DatabaseSync(file+'.lock');
  db.exec('PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS receipt(k INTEGER PRIMARY KEY,value TEXT NOT NULL)');
  lock.exec('BEGIN IMMEDIATE');
  return {read:()=>JSON.parse(db.prepare('SELECT value FROM receipt WHERE k=1').get()?.value??'null'),
    write:v=>db.prepare('INSERT OR REPLACE INTO receipt VALUES(1,?)').run(JSON.stringify(v)),
    close:()=>{lock.close();db.close();}};
}
export async function handoff({action,id,oneStep=false,pins,store,dns,api,baseline,canary,gate,publicWriter}){
  const {source,front,publicOrigin,writer,zoneId,recordId}=pins,host=new URL(publicOrigin).hostname;
  must(/^[a-zA-Z0-9_-]{1,96}$/.test(id)&&source.project!==front.project&&typeof writer.targetId==='string'&&writer.targetId.length>0,'invalid one-time handoff identity');
  let receipt=store.read();
  if(receipt)must(receipt.id===id&&equal(receipt.pins,pins),'receipt belongs to another handoff/configuration');
  if(action==='status')return receipt??{phase:'unprepared'};
  const note=(phase,extra={})=>{receipt={...receipt,...extra,phase,updatedAt:new Date().toISOString()};store.write(receipt);};
  const bindPath=p=>projectPath(p)+'/domains/'+host;
  async function domain(p){
    try{const d=await api(p,bindPath(p),http);must(d.name===host,'custom domain readback differs');return d;}
    catch(e){if(e.status===404)return null;throw e;}
  }
  const desired=r=>({...fields(r),content:front.project+'.pages.dev',comment:'bridge-fixed-front:'+createHash('sha256').update(id).digest('hex').slice(0,32)});
  const rpath='/zones/'+zoneId+'/dns_records/'+recordId;
  const getRecord=()=>dns(rpath,http);
  async function projects(){
    for(const p of [source,front]){
      const project=await api(p,projectPath(p),http),deployment=await api(p,projectPath(p)+'/deployments/'+p.deploymentId,http);
      must(project.name===p.project&&project.subdomain===p.project+'.pages.dev'&&project.canonical_deployment?.id===p.deploymentId&&
        deployment.id===p.deploymentId&&deployment.environment==='production'&&deployment.latest_stage?.status==='success'&&
        deployment.env_vars?.PUBLIC_URL?.value===publicOrigin,'project or production deployment changed');
      if(p===front)must(deployment.env_vars?.BRIDGE_FRONT_ORIGIN?.value==='https://'+front.project+'.pages.dev'&&
        deployment.services?.BRIDGE_COORDINATOR?.service===pins.controllerScript,'front does not bind the pinned coordinator');
    }
  }
  const getGate=async()=>{const g=await gate();must(g.required===true,'controller must require explicit first handoff arm');return g;};
  const ready=proof=>proof.state==='observed'&&writerMatches(proof.pointer,writer)&&writerMatches(proof.writer,writer);
  const actual=async()=>{const live=await baseline();must(writerMatches(live,writer),'original shared writer not confirmed');return live;};
  const publicOld=async()=>{
    const live=await publicWriter();
    must(live.targetId===writer.targetId&&live.generation===writer.generation&&
      (!Object.hasOwn(live,'phase')||writerMatches(live,writer)),'public predecessor identity differs');return live;
  };
  const sourceId=d=>d?.id??d?.domain_id;
  const checkDNS=r=>{const a=fields(receipt.originalRecord);must(equal(fields(r),a)||equal(fields(r),desired(receipt.originalRecord)),'DNS configuration changed outside this handoff');};
  await projects();
  if(action==='prepare'){
    const [record,old,other,originProof,live,published,g]=await Promise.all([getRecord(),domain(source),domain(front),canary(false),actual(),publicOld(),getGate()]);
    must(record.id===recordId&&record.type==='CNAME'&&record.name===host&&record.content===source.project+'.pages.dev','original CNAME identity differs');
    must(old?.status==='active'&&sourceId(old)&&!other,'original Pages binding not exclusively active (old='+old?.status+', front='+other?.status+')');
    must(ready(originProof),'official project canary did not reach the original writer');
    must(!g.state||g.state==='rolled_back'||g.id===id&&g.state==='held','controller already holds another handoff');
    if(receipt){must(receipt.phase==='prepared'&&equal(fields(record),fields(receipt.originalRecord))&&sourceId(old)===sourceId(receipt.oldBinding),'prepare differs from existing receipt');return receipt;}
    receipt={version:1,id,pins,originalRecord:record,oldBinding:old,published,live,frontCanary:originProof,createdAt:new Date().toISOString()};
    note('prepared');return receipt;
  }
  must(receipt,'prepare the same handoff first');
  if(receipt.phase==='complete'){must(action!=='rollback','fixed front already armed; rollback is not permitted');return receipt;}
  if(receipt.phase==='rolled_back'){must(action==='rollback','handoff already rolled back; prepare a new ID/receipt');return receipt;}
  const before=await getGate();
  if(before.id===id&&before.state==='armed'){must((action==='apply'||action==='arm')&&receipt.phase==='arming','controller already armed');note('complete',{controller:before});return receipt;}
  if(action==='rollback'&&before.id===id&&before.state==='rolled_back'){must(receipt.phase==='releasing_rollback','rollback receipt differs');note('rolled_back',{controller:before});return receipt;}
  if(action==='apply'||action==='arm'){
    if(action==='arm')must(['ready_to_arm','arming'].includes(receipt.phase),'apply must confirm the public front first');
    must(!receipt.direction||receipt.direction==='forward','rollback has already started');
    const probe=await canary(false);must(ready(probe),'front official project canary not ready');
    await actual();checkDNS(await getRecord());
    const old=await domain(source),next=await domain(front);
    if(receipt.phase==='prepared')must(old?.status==='active'&&sourceId(old)===sourceId(receipt.oldBinding)&&!next,'old binding differs before hold');
    const g=await gate('begin',id);must(g.id===id&&g.state==='held','exclusive controller hold missing');
    if(old){
      must(sourceId(old)===sourceId(receipt.oldBinding)&&!next,'legacy domain identity changed');
      note('releasing_old',{direction:'forward'});await api(source,bindPath(source),{method:'DELETE'});
      if(oneStep){must(!await domain(source),'old domain removal not confirmed');note('old_released');return receipt;}
    }
    if(!await domain(front)){note('attaching_front',{direction:'forward'});await api(front,projectPath(front)+'/domains',post({name:host}));
      if(oneStep){const attached=await domain(front);must(attached,'target attach not confirmed');note('front_attached',{frontBinding:attached});return receipt;}}
    const dnsNow=await getRecord();checkDNS(dnsNow);
    if(!equal(fields(dnsNow),desired(receipt.originalRecord))){
      const {content,comment}=desired(receipt.originalRecord);note('publishing_dns');
      await dns(rpath,{method:'PATCH',body:JSON.stringify({content,comment})});
    }
    const [bound,retired,publishedDNS]=await Promise.all([domain(front),domain(source),getRecord()]);checkDNS(publishedDNS);
    must(!retired&&equal(fields(publishedDNS),desired(receipt.originalRecord)),'forward resource readback differs');
    note('awaiting_public',{frontBinding:bound,publishedRecord:publishedDNS});
    if(bound?.status!=='active')return receipt;
    let confirmed;try{confirmed=await canary(true);}catch{return receipt;}
    if(!ready(confirmed))return receipt;
    if(action==='apply'){note('ready_to_arm',{publicCanary:confirmed});return receipt;}
    note('arming',{publicCanary:confirmed});const armed=await gate('arm',id);
    must(armed.id===id&&armed.state==='armed','controller arm not confirmed');note('complete',{controller:armed});return receipt;
  }
  must(action==='rollback','unknown action');
  must(before.state==='held'&&before.id===id,'rollback requires the original, unarmed handoff hold');
  await actual();checkDNS(await getRecord());
  const to=await domain(front),from=await domain(source);
  if(receipt.direction!=='rollback'){
    let report;try{report=await canary(true);}catch{}
    // Unreachable networks alone do not prove failure of an active binding.
    must((!to||to.status!=='active'||report&&report.state==='observed'&&!ready(report))&&!ready(report??{}),'front failure not proved; do not remove active domain');
    note('rolling_back',{direction:'rollback',rollbackEvidence:{frontStatus:to?.status??'not_attached',canonical:report??null}});
  }
  if(to){must(!from,'unexpected simultaneous bindings');await api(front,bindPath(front),{method:'DELETE'});}
  if(!await domain(source)){note('restoring_old');await api(source,projectPath(source)+'/domains',post({name:host}));}
  const original=fields(receipt.originalRecord),r=await getRecord();checkDNS(r);
  if(!equal(fields(r),original))await dns(rpath,{method:'PATCH',body:JSON.stringify({content:original.content,comment:original.comment??null})});
  const old=await domain(source);
  must(equal(fields(await getRecord()),original)&&!await domain(front),'restored resources differ');
  note('awaiting_old',{restoredBinding:old});
  if(old?.status!=='active')return receipt;
  try{await publicOld();}catch{return receipt;}
  await actual();note('releasing_rollback');const released=await gate('rollback',id);
  must(released.id===id&&released.state==='rolled_back','controller rollback release not confirmed');note('rolled_back',{controller:released});return receipt;
}

async function main(){
  const [settings,action,id,file,step]=process.argv.slice(2);
  must(settings&&file&&id&&['prepare','apply','arm','rollback','status'].includes(action)&&(!step||step==='--one-step'&&action==='apply'),'Usage: handoff-front-domain.mjs SETTINGS prepare|apply|arm|rollback|status ID RECEIPT.sqlite [--one-step]');
  const c=JSON.parse(await readFile(settings,'utf8')),base=dirname(resolve(settings)),h=c.frontHandoff;
  const originNode=c.nodes.find(n=>n.id===c.controller.sourceId);
  const frontNode=c.nodes.find(n=>n.id===(c.schedulerNode??c.controller.sourceId));
  must(originNode&&frontNode,'configured source and scheduler nodes required');
  must(h?.legacyProject&&h.legacyProject!==originNode.projectName&&h.legacyDeploymentId&&h.frontDeploymentId&&c.controller.requireArm===true,'independent legacy Pages and pinned deployments required');
  const source={project:h.legacyProject,accountId:originNode.accountId,deploymentId:h.legacyDeploymentId};
  const front={project:c.frontProject,accountId:h.frontAccountId??frontNode.accountId,deploymentId:h.frontDeploymentId};
  const writer={targetId:c.controller.sourceId,generation:c.controller.initialGeneration,migrationId:c.controller.initialMigrationId,phase:'active'};
  const ctl=new URL(h.controllerOrigin);must(ctl.protocol==='https:'&&ctl.origin===h.controllerOrigin&&ctl.hostname.startsWith((c.schedulerName??'computer-bridge-daily-sync')+'.')&&ctl.hostname.endsWith('.workers.dev'),'pinned controller URL required');
  const pins={publicOrigin:c.publicOrigin,source,front,writer,zoneId:c.zoneId,recordId:c.recordId,controllerOrigin:ctl.origin,controllerScript:c.schedulerName??'computer-bridge-daily-sync',protectedOrigin:originNode.origin};
  const ref=r=>readCloudflareToken(r,base);
  const get=async(u,options={})=>{const r=await fetch(u,{...options,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('pinned endpoint returned HTTP '+r.status+' ('+new URL(u).pathname+')');return r.json();};
  const store=receipts(resolve(file));
  try{
    const readToken=c.routeReadCredential?await ref(c.routeReadCredential):(await readFile(resolve(base,'daily-route-read.token'),'utf8')).trim();
    const admin=(await readFile(resolve(base,'daily-scheduler.token'),'utf8')).trim(),originSecret=await ref(originNode.originCredential);
    const oldApi=scopedCloudflareRequest({prefix:projectPath(source),token:await ref(h.legacyPagesCredential??originNode.pagesCredential)});
    const newApi=scopedCloudflareRequest({prefix:projectPath(front),token:await ref(h.frontPagesCredential??frontNode.pagesCredential)});
    const stage=await handoff({action,id,oneStep:step==='--one-step',pins,store,api:(p,...rest)=>(p===source?oldApi:newApi)(...rest),
      dns:scopedCloudflareRequest({prefix:'/zones/'+c.zoneId+'/dns_records/'+c.recordId,token:await ref(c.dnsCredential)}),
      gate:(op,id)=>get(ctl.origin+'/controller/front-handoff',{headers:{authorization:'Bearer '+admin,'content-type':'application/json'},...(op?post({action:op,id}):{})}),
      baseline:()=>get(originNode.origin+'/.well-known/computer-bridge-route',{headers:{'x-bridge-pilot-node':writer.targetId,'x-bridge-pilot-epoch':String(writer.generation),'x-bridge-pilot-origin':originSecret}}),
      publicWriter:()=>get(c.publicOrigin+'/.well-known/computer-bridge-route'),
      canary:canonical=>readFrontCanary({origin:canonical?c.publicOrigin:'https://'+front.project+'.pages.dev',front:'https://'+front.project+'.pages.dev',publicOrigin:c.publicOrigin,key:readToken})});
    console.log(JSON.stringify({id,phase:stage.phase,receipt:resolve(file),recordId:c.recordId,writer:stage.controller?.writer??writer}));
  }finally{store.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
