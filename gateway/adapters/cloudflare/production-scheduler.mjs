import {canReverify,startReverification,retryDay,parkVerification} from '../../failover/published-prewarm.mjs';
import {prewarmCapacity} from './prewarm-capacity.mjs';
import {settlePackedPrefix} from './packed-settlement.mjs';
import {frontHandoffGate} from './front-handoff-gate.mjs';
import {createCloudCutover} from './cloud-cutover.mjs';
import {advanceDaily,closeDailyWindow} from '../../failover/fixed-daily-sync.mjs';
import {advancePrewarm} from '../../failover/verified-prewarm.mjs';
import {advanceReplicaSync} from '../../failover/resumable-sync.mjs';
import {createHash,timingSafeEqual} from 'node:crypto';
import {DAILY_SYNC_CRON,isDailyCron} from './scheduled-entry.mjs';
import {createCloudSyncDependencies} from './cloud-sync-deps.mjs';
import {deniedBudget} from '../../failover/transfer-budget.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex');
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const stub=env=>env.SYNC_CLOCK.get(env.SYNC_CLOCK.idFromName('bridge-daily-replication'));
const calendarDay=at=>new Date(at+28800000).toISOString().slice(0,10);
const auth=(req,token)=>typeof token==='string'&&token.length>0&&
  timingSafeEqual(Buffer.from(hash(req.headers.get('Authorization')??''),'hex'),Buffer.from(hash('Bearer '+token),'hex'));
export {auth as schedulerAuthorized};
const WATCH_CRON='*/5 * * * *';
const active=j=>j&&['queued','syncing','retrying'].includes(j.status);
const proof=m=>m&&({rows:m.rows,digest:m.digest,alarm:m.alarm,verifiedAt:m.verifiedAt});
function visible(job){
  if(!job)return {status:'idle'};
  const {id,copyProtocol,status,source,generation,head,targets,createdAt,updatedAt,error,stage,kind,at,manifest,writer,offer,paused,billingDay}=job;
  return {id,copyProtocol,status,kind,stage,source,generation,head,...(kind==='prewarm'?{...(canReverify(job)?{canReverify:true,verificationDeniedDay:retryDay(job)}:{canReverify:false}),pinId:job.pin?.id,result:job.result,expectedSource:job.expectedSource,expectedGeneration:job.expectedGeneration}:{}),createdAt,updatedAt,error,scheduledAt:at,trigger:job.trigger,lastDeclinedOffer:job.lastDeclinedOffer,candidates:job.candidates,writer,offer,paused,billingDay,manifest:proof(manifest),
    wakeAt:job.wakeAt,previousWriters:job.previousWriters,
    targets:targets?.map(({id,cursor,pages,rows,status,error,from,manifest,version,interrupted,verifiedAt,budget,nextRetryAt,promotion})=>
      ({id,cursor,pages,rows,status,error,from,manifest:proof(manifest),version,interrupted,verifiedAt,budget,nextRetryAt,promotion}))};
}

export default {
  async scheduled(event,env){
    if(event.cron===WATCH_CRON){const r=await stub(env).fetch('https://clock/controller/wake',{method:'POST',body:JSON.stringify({cron:event.cron,scheduledAt:event.scheduledTime})});if(!r.ok)throw Error('watchdog wake failed');await r.body?.cancel();return;}
    if(!isDailyCron(event))return;
    const reply=await stub(env).fetch('https://clock/queue',{method:'POST',body:JSON.stringify({kind:'daily',trigger:'cron',at:event.scheduledTime})});
    if(!reply.ok)throw Error('could not schedule daily replication');await reply.body?.cancel();
  },
  async fetch(req,env){
    const path=new URL(req.url).pathname;
    if(path==='/route'&&req.method==='GET'){
      if(!auth(req,env.ROUTE_READ_TOKEN))return json({error:'unauthorized'},401);
      return stub(env).fetch('https://clock/route');
    }
    if(!auth(req,env.SCHEDULER_TOKEN))return json({error:'unauthorized'},401);
    if(path==='/controller/front-handoff'&&['GET','POST'].includes(req.method))
      return stub(env).fetch('https://clock'+path,{method:req.method,...(req.method==='POST'?{body:await req.text()}:{})});
    if(['/controller/status','/controller/history','/controller/receipt'].includes(path)&&req.method==='GET'||path==='/controller/switch'&&req.method==='POST'||
       path==='/controller/tick'&&req.method==='POST')
      return stub(env).fetch('https://clock'+path+new URL(req.url).search,{method:req.method,...(req.method==='POST'?{body:await req.text()}:{})});
    if(path==='/prewarm/settlement'&&['GET','POST'].includes(req.method)){
      // Every legacy singleton treats /status as read-only, including POST.
      // An older DO must never interpret a new administrative RPC as /queue.
      const r=await stub(env).fetch('https://clock/status?packedSettlement=v1',{method:req.method,...(req.method==='POST'?{body:await req.text()}:{})});
      if(r.headers.get('x-bridge-settlement')!=='v1')return json({error:'settlement_protocol_not_loaded'},503);
      return r;
    }
    if(['/status','/receipts'].includes(path)&&req.method==='GET')return stub(env).fetch('https://clock'+path+new URL(req.url).search);
    if(path==='/prewarm/budget'&&req.method==='GET')return stub(env).fetch('https://clock/prewarm/budget');
    if(path==='/prewarm/check'&&req.method==='GET')return stub(env).fetch('https://clock/prewarm/check'+new URL(req.url).search);
    if(path==='/prewarm'&&req.method==='POST'){
      let input;try{input=await req.json();}catch{return json({error:'invalid_json'},400);}
      const {requestId,expectedSource,expectedGeneration}=input??{};
      if(typeof requestId!=='string'||!/^[-_A-Za-z0-9]{1,96}$/.test(requestId)||typeof expectedSource!=='string'||!expectedSource||
        !Number.isSafeInteger(expectedGeneration)||expectedGeneration<0)return json({error:'explicit_baseline_identity_required'},400);
      return stub(env).fetch('https://clock/queue',{method:'POST',body:JSON.stringify({kind:'prewarm',at:Date.now(),
        resumeRequestId:requestId,expectedSource,expectedGeneration})});
    }
    if(path==='/daily'&&req.method==='POST'){
      // Immediate operator trigger, only during the configured window. No
      // client-supplied date and never mislabel this receipt as the 06:00 cron.
      return stub(env).fetch('https://clock/queue',{method:'POST',body:JSON.stringify({kind:'daily',at:Date.now(),trigger:'operator'})});
    }
    if(path==='/sync'&&req.method==='POST'){
      let data;
      try{data=JSON.parse(await req.text()||'{}');}catch{return json({error:'invalid_json'},400);}
      const prior=data?.resumeRequestId;
      if(prior!==undefined&&(typeof prior!=='string'||!/^[-_A-Za-z0-9]{1,128}$/.test(prior)))return json({error:'invalid_resume_request'},400);
      return stub(env).fetch('https://clock/queue',{method:'POST',body:JSON.stringify({kind:'manual',at:Date.now(),resumeRequestId:prior})});
    }
    return json({error:'not_found'},404);
  }
};

export class BridgeSyncClock{
  constructor(state,env){
    this.store=state.storage;
    this.copyProtocol='version-1';
    const ledger=Object.assign((scope,budget,cost,request)=>this.reserveBatch([{scope,budget,cost,request}]),
      {batch:entries=>this.reserveBatch(entries),batchResult:entries=>this.reserveBatchResult(entries),
        preview:entries=>this.reserveBatchResult(entries,{checkOnly:true})});
    this.deps=createCloudSyncDependencies(env,ledger);
    this.deps.sourceCaptureRows=async id=>(await prewarmCapacity(this.deps.nodes.find(n=>n.id===id),this.deps,this.store)).fundedCapture?.rows??0;
    if(this.deps.controller)this.gate=frontHandoffGate({s:this.store,d:this.deps,env});
    if(this.deps.controller)this.cloud=createCloudCutover({storage:this.store,deps:this.deps});
    else this.deps.currentWriter=this.deps.authority.read;
    this.deps.recordIo=x=>this.store.put('io:'+x.batchId+':'+x.at+':'+x.id,x);

  }

  async reserveBatch(entries){
    return (await this.reserveBatchResult(entries)).status==='granted';
  }
  reserveBatchResult(entries,{checkOnly=false}={}){
    return this.store.transaction(async tx=>{
      const balances=new Map(),operations=new Map();
      for(const {scope,budget,cost,request={}} of entries){
        if(JSON.parse(scope)[0]!=='cloudflare:'+new Date().toISOString().slice(0,10))
          return {status:'window_closed',reason:'window_closed'};
        const key='quota:'+scope;
        const op=request.reservationId&&key+':'+request.reservationId+(request.transferSide?':'+request.transferSide:'');
        if(op){
          const sig=JSON.stringify([cost,request.operation,request.units,request.nodeId,request.transferSide]);
          const prior=await tx.get(op);
          if(prior!==undefined){if(prior!==sig)throw Error('changed quota reservation');continue;}
          operations.set(op,sig);
        }
        const prior=balances.get(key)??await tx.get(key);
        const left=Object.fromEntries(Object.entries(budget).map(([k,v])=>[k,Math.min(v,prior?.[k]??v)]));
        for(const [k,v] of Object.entries(cost)){
          if(!Number.isFinite(left[k])||!Number.isFinite(v)||v<0||left[k]<v)return deniedBudget(request,k,left[k],v);
          left[k]-=v;
        }
        balances.set(key,left);
      }
      if(checkOnly)return {status:'available'};
      for(const [k,v] of [...balances,...operations])await tx.put(k,v);
      return {status:'granted'};
    });
  }

  async fetch(req){
    const url=new URL(req.url);
    if(url.pathname==='/route'||url.pathname.startsWith('/controller/')){
      if(!this.cloud)return json({error:'controller_not_configured'},404);
      if(url.pathname==='/controller/front-handoff'){
        if(req.method==='GET')return json(await this.gate.status());
        const {action,id}=await req.json();if(!['begin','arm','rollback'].includes(action))return json({error:'bad_front_action'},400);
        try{await this.cloud.route();return json(await this.gate.update(action,id));}catch(e){return json({error:e.message},409);}
      }
      if(url.pathname==='/route')return json(await this.cloud.route());
      if(url.pathname==='/controller/status')return json({...await this.cloud.status(),transferBudgetProtocol:1});
      if(url.pathname==='/controller/receipt'){
        const id=url.searchParams.get('migrationId');
        if(!id||id.length>128)return json({error:'migration_id_required'},400);
        const receipt=await this.store.get('controller:done:'+id);
        return receipt?json(receipt):json({error:'no_activation_receipt'},404);
      }
      if(url.pathname==='/controller/history'){
        const after=url.searchParams.get('after'),prefix='controller:check:';
        if(after&&!after.startsWith(prefix))return json({error:'invalid_cursor'},400);
        const rows=await this.store.list({prefix,...(after?{startAfter:after}:{}),limit:50});
        return json({checks:[...rows.values()],next:rows.size===50?[...rows.keys()].at(-1):null});
      }
      if(url.pathname==='/controller/switch'){
        const {targetId,migrationId}=await req.json();
        if(typeof migrationId!=='string'||!migrationId||typeof targetId!=='string')return json({error:'target_and_migration_id_required'},400);
        try{return json(await this.cloud.decide({id:migrationId,to:targetId}),202);}
        catch{return json({error:'controller_rejected_switch'},409);}
      }
      if(url.pathname==='/controller/wake'){const wake=await req.json();
        if(wake.cron===WATCH_CRON&&Number.isSafeInteger(wake.scheduledAt))await this.store.put('controller:last-watchdog',{...wake,receivedAt:Date.now()});
      }
      await this.store.transaction(async tx=>{await tx.delete('controller:next-inspect');const now=Date.now()+10,prior=await tx.getAlarm();
        if(prior===null||prior>now)await tx.setAlarm(now);});
      return json({queued:true},202);
    }
    if(url.pathname==='/status'&&url.searchParams.get('packedSettlement')==='v1'){
      let response;
      if(req.method==='GET')response=json({protocol:'v1'});
      else try{response=json(await settlePackedPrefix(this.store,this.deps,await req.json()));}catch(e){response=json({error:e.message},409);}
      response.headers.set('x-bridge-settlement','v1');return response;
    }
    if(url.pathname==='/prewarm/check'){
      const source=url.searchParams.get('source'),g=url.searchParams.get('generation'),generation=Number(g);
      if(!g||!this.deps.nodes.some(n=>n.id===source)||!Number.isSafeInteger(generation)||generation<0)return json({error:'invalid_expected_writer'},400);
      const r=await this.deps.prewarmRoute().catch(()=>null);
      if(!r||r.targetId!==source||r.generation!==generation||r.phase!==null&&r.phase!=='active')return json({ready:false,reason:'public_route_unconfirmed',observed:r});
      const peers=await this.deps.peers({id:source,generation}),roles=await Promise.all([peers.source,...peers.replicas].map(async p=>{
        const main=p.id===source,epoch=generation+(main?0:1),v=await p.syncStatus().catch(()=>null);
        return {node:p.id,phase:v?.phase??null,observedEpoch:v?.epoch??null,requestedEpoch:epoch,
          ready:!!v&&v.phase===(main?'active':'standby')&&(v.epoch===epoch||!main&&v.epoch===-1)&&!v.syncPaused&&!v.freezeRequested&&(main||!v.migrationId&&!v.targetId)};
      }));
      return json({ready:roles.every(v=>v.ready),route:r,roles});
    }
    if(url.pathname==='/prewarm/budget'){
      const pools=await Promise.all(this.deps.nodes.map(n=>prewarmCapacity(n,this.deps,this.store)));
      return json({utcDay:new Date().toISOString().slice(0,10),pools});
    }
    if(url.pathname==='/receipts'){
      const id=url.searchParams.get('id'),after=url.searchParams.get('after');
      if(!id||!/^(?:daily:\d{4}-\d\d-\d\d|prewarm:[-_A-Za-z0-9]{1,96})$/.test(id))return json({error:'invalid_batch_id'},400);
      const prefix='io:'+id+':';
      if(after&&!after.startsWith(prefix))return json({error:'invalid_cursor'},400);
      const rows=await this.store.list({prefix,...(after?{startAfter:after}:{}),limit:50});
      return json({receipts:[...rows.values()],next:rows.size===50?[...rows.keys()].at(-1):null});
    }
    if(url.pathname==='/status'){
      const id=url.searchParams.get('id'),current=await this.store.get('job'),
        job=!id||id===current?.id?current:await this.store.get('history:'+id);
      if(id&&!job)return json({error:'batch_not_found'},404);
      return json({...visible(job),alarm:await this.store.getAlarm(),cron:DAILY_SYNC_CRON});
    }
    const {kind,at,resumeRequestId,trigger,expectedSource,expectedGeneration,recovery,verifyPublished}=await req.json();
    if(kind==='daily'&&trigger==='operator'&&this.deps.calendar.windowKey(at)===null)
      return json({error:'outside_replication_window'},409);
    const id=kind==='daily'?'daily:'+(this.deps.calendar.batchDate?.(at)??calendarDay(at)):kind+':'+(resumeRequestId??crypto.randomUUID());
    let value;
    await this.store.transaction(async tx=>{
      const job=await tx.get('job');
      if(kind==='daily'&&this.gate&&!await this.gate.ready(tx)){value={status:'unarmed',id,kind};return;}
      if(this.cloud&&kind!=='daily'&&await tx.get('controller:intent')){value={status:'conflict',activeId:'migration'};return;}
      const prior=await tx.get('history:'+id);
      if(verifyPublished===true){
        if(kind!=='prewarm'||!prior||prior.expectedSource!==expectedSource||prior.expectedGeneration!==expectedGeneration||prior.recovery?.previous!==recovery?.previous){value={status:'conflict',activeId:'verification_identity_differs'};return;}
        if(active(job)){value=job.id===id?job:{status:'conflict',activeId:job.id};return;}
        if(!canReverify(prior)||retryDay(prior)>=new Date().toISOString().slice(0,10)){value=prior;return;}
        value=startReverification(prior,Date.now());await tx.put('verification-history:'+id+':'+prior.billingDay+':'+prior.stage,prior);
        await tx.put('job',value);await tx.put('history:'+id,value);await tx.setAlarm(Date.now()+50);return;
      }
      if(job?.id===id&&active(job)){
        if(kind==='prewarm'&&(job.expectedSource!==expectedSource||job.expectedGeneration!==expectedGeneration||job.recovery?.previous!==recovery?.previous)){
          value={status:'conflict',activeId:id};return;
        }
        value=job;if(await tx.getAlarm()===null)await tx.setAlarm(Date.now()+50);return;
      }
      if(prior){value=kind==='prewarm'&&(prior.expectedSource!==expectedSource||prior.expectedGeneration!==expectedGeneration||
        prior.recovery?.previous!==recovery?.previous)?{status:'conflict',activeId:id}:prior;return;}
      if(recovery){
        const prev=await tx.get('history:'+recovery.previous),targets=this.deps.nodes.filter(n=>n.id!==expectedSource);
        if(kind!=='prewarm'||prev?.kind!=='prewarm'||prev.status!=='partial'||prev.source!==expectedSource||prev.generation!==expectedGeneration||
          !targets.every(n=>{const rec=prev.result?.targets?.find(t=>t.id===n.id),u=recovery.uploads?.[n.id];return u&&rec?.state==='quota'&&
            rec.retainedUpload?.id===u.id&&rec.retainedUpload.through===u.through&&u.after===rec.cursor;})){
          value={status:'conflict',activeId:'previous_result_differs'};return;
        }
      }
      if(kind==='daily'){
        const latest=await tx.get('lastDaily');
        if(latest&&latest>=id){value={id,at,kind,status:'superseded'};await tx.put('history:'+id,value);return;}
        await tx.put('lastDaily',id);
      }
      value={id,kind,at,...(['prewarm','daily'].includes(kind)?{copyProtocol:this.copyProtocol}:{}),...(kind==='prewarm'?{expectedSource,expectedGeneration,...(recovery?{recovery}:{})}:{}),trigger:kind==='daily'?(trigger??'scheduled'):'operator',createdAt:Date.now(),updatedAt:Date.now(),status:'queued',stage:'initialize',
        billingDay:new Date(at).toISOString().slice(0,10),windowKey:kind==='daily'?this.deps.calendar.windowKey(at):id,resumed:!!resumeRequestId};
      if(active(job)){
        if(kind==='daily'){
          const old=await tx.get('queuedDaily');
          if(old)await tx.put('history:'+old.id,{...old,status:'superseded'});
          await tx.put('queuedDaily',value);await tx.put('history:'+id,value);
        }else value={status:'conflict',activeId:job.id};
        return;
      }
      await tx.put('job',value);await tx.put('history:'+id,value);
      await tx.setAlarm(Date.now()+50);
    });
    if(value.status==='conflict')return json({error:'replication_batch_active',activeId:value.activeId},409);
    return json(visible(value),active(value)?202:200);
  }

  async alarm(){
    const job=await this.store.get('job');
    if(this.cloud){
      if(job?.kind==='daily'&&active(job)&&!await this.gate.ready(this.store)){
        await this.store.setAlarm(Date.now()+this.cloud.inspectMs);return;
      }
      let verdict;
      try{verdict=await this.cloud.inspect(job);}
      catch(e){
        const old=await this.store.get('controller:last-error'),failures=(old?.failures??0)+1;
        await this.store.put('controller:last-error',{at:Date.now(),failures,error:String(e.message).slice(0,150),
          ...(/^[a-z_]{1,60}$/.test(e.code??'')?{code:e.code}:{})});
        await this.store.setAlarm(Date.now()+Math.min(this.cloud.inspectMs,1000*2**Math.min(10,failures)));return;
      }
      if(await this.store.get('controller:last-error'))await this.store.delete('controller:last-error');
      if(verdict.busy||!active(job)){await this.store.setAlarm(Date.now()+(verdict.delay??this.cloud.inspectMs));return;}
      if(job.wakeAt>Date.now()&&verdict.status!=='complete'){
        await this.store.setAlarm(Math.min(job.wakeAt,Date.now()+Math.max(1,verdict.delay??this.cloud.inspectMs)));return;
      }
    }
    await this.advanceJob();
    if(this.cloud&&await this.store.getAlarm()===null)await this.store.setAlarm(Date.now()+100);
  }

  async advanceJob(){
    const job=await this.store.get('job');
    if(!active(job))return;
    const previousWriter=job.writer;
    let delay=100;
    try{
      if(job.kind==='daily'&&(!job.windowKey||new Date().toISOString().slice(0,10)!==job.billingDay||this.deps.calendar.windowKey(Date.now())!==job.windowKey)){
        job.status='syncing';await closeDailyWindow(job,this.deps);delay=2000;
      }else{
        job.status='syncing';
        if(job.kind==='daily')await advanceDaily(job,this.deps);
        else if(job.kind==='prewarm')await advancePrewarm(job,this.deps);
        else await advanceReplicaSync(job,this.deps);
        if(job.offer||job.stage==='awaiting_service_capacity')delay=2000;
        if(job.wakeAt)delay=Math.max(1,job.wakeAt-Date.now());
      }
      delete job.error;job.failures=0;
    }catch(err){
      // Limit operator receipts to operation/status, never include source data or URL query parameters.
      job.error=String(err?.message??'sync_error').slice(0,160);
      job.failures=(job.failures??0)+1;
      job.status=job.failures<8||job.kind==='daily'&&(job.paused||job.stage==='pause'||job.offer)?'retrying':'failed';
      const parked=parkVerification(job,err.code);
      if(!parked&&job.kind==='prewarm'&&job.stage!=='cleanup'&&job.pin&&(job.failures>=3||err.code==='quota')){
        for(const t of job.targets)if(!['verified','quota','failed'].includes(t.status)){t.status='failed';t.error='source_'+(err.code??'unconfirmed');}
        job.stage='cleanup';job.status='syncing';
      }
      if(job.kind==='prewarm'&&!job.pin&&['quota','writer_does_not_match','peer_role_does_not_match'].includes(err.code))job.status='failed';
      if(!parked&&job.kind==='prewarm'&&err.code==='billing_window_ended')job.status='expired';
      delay=Math.min(300000,1000*2**job.failures);
    }
    job.updatedAt=Date.now();
    await this.store.transaction(async tx=>{
      await tx.put('job',job);
      if(!active(job)||job.copyProtocol!=='version-1')await tx.put('history:'+job.id,job);
      if(this.cloud&&job.kind==='daily'&&job.writer&&!previousWriter){
        await tx.delete('controller:next-inspect');delay=50;
      }
      if(active(job)){
        let wake=Date.now()+delay;
        if(this.cloud&&job.writer){
          const inspection=await tx.get('controller:next-inspect');
          if(inspection)wake=Math.min(wake,Math.max(Date.now()+1,inspection));
        }
        return tx.setAlarm(wake);
      }
      const next=await tx.get('queuedDaily');
      if(next){
        await tx.delete('queuedDaily');
        await tx.put('job',next);await tx.setAlarm(Date.now()+50);
      }
    });
  }
}
