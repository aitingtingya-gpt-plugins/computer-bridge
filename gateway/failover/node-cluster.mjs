import {backupKey,createBackupPool,publishBackup,verifiedReference} from './pool-backup.mjs';
import {createServer} from 'node:http';
import {loadProviderManifest} from './provider-cluster.mjs';
import {createServer as createTlsServer} from 'node:https';
import {randomUUID} from 'node:crypto';
import {existsSync,realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openNodeCutoverStore} from './node-cutover-store.mjs';
import {createStagedBridgeIngress} from './staged-bridge-ingress.mjs';
import {createCutoverCoordinator} from './cutover-coordinator.mjs';
import {createRoutePublication} from './route-publication.mjs';
import {createPoolQuotaPlanner} from './scheduled-sync.mjs';
import {createBridgeScheduledRuntime} from './bridge-scheduled-runtime.mjs';
import {selectDailyJob,saveDailyJob,readDailyJob} from './dated-replication-queue.mjs';
import {preparing} from './daily-transfer.mjs';
import {peerHttpError} from './bridge-business-peer.mjs';
import {advanceDaily,closeDailyWindow,declineDailyOffer} from './fixed-daily-sync.mjs';
import {quotaStatus} from './rotation.mjs';
import {createLiveQuotaCutover} from './quota-cutover.mjs';
export {createLocalNodeFleet,createNodeStagePeer} from './node-stage-peer.mjs';
export {bridgeBusinessPeer} from './bridge-business-peer.mjs';
export {createBridgeStagedAdapter,catchUpSealedReplica} from './bridge-staged-adapter.mjs';
export {dailyWindow} from './scheduled-window.mjs';

export async function openBridgeCluster({
  nodes,store,sourceId,calendar,dailyEvent,quota,budget,reserveTransfer,reserveTransferResult,pagedSnapshot,quotaVerdict,canPrepare,
  dailyOwner='node',readDailyOffer,runExternalManual,capacityEvidence,serviceCapacity,ensureReplicaGeneration,storageCapacity,pinLimits,clock=Date.now,intervalMs=30000,startWake,report=()=>{},listen,tls,routeDriver,headless=false,...ingressOptions
}){
  if(!store?.progress||typeof dailyEvent!=='function'||typeof canPrepare!=='function'||
     typeof ingressOptions.adapterFor!=='function'||(!routeDriver&&!listen)||
     !Number.isSafeInteger(intervalMs)||intervalMs<1000||nodes?.length<2||!nodes?.some(n=>n.id===sourceId)||
     nodes.some(n=>typeof n.businessReplica!=='function'||typeof n.measure!=='function'))
    throw TypeError('invalid cluster configuration');
  if(!['node','external'].includes(dailyOwner)||dailyOwner==='external'&&typeof readDailyOffer!=='function')throw TypeError('one daily scheduling authority required');
  if(routeDriver&&listen)throw Error('direct routing does not use an embedded listener');
  if(listen&&!tls&&listen.host!=='127.0.0.1')throw Error('public cluster listener requires TLS');
  if(!quota&&(!store.reserve||typeof budget?.getBudget!=='function'||typeof budget?.getCost!=='function'))
    throw TypeError('durable quota budget required');
  quota??=createPoolQuotaPlanner({...budget,ledger:store.reserve});
  let inside=false;
  const exclusive=fn=>store.runExclusive(async()=>{inside=true;try{return await fn();}finally{inside=false;}});
  const peer=(node,generation)=>node.businessReplica(generation);
  const capacity=serviceCapacity??(async id=>{
    const n=nodes.find(n=>n.id===id),sample=await n.measure(n);
    if(n.dimensions.length&&sample?.pool!==n.pool)return false;
    const status=quotaStatus(n.dimensions,sample,clock(),{maxAgeMs:60000,reserveWindowMs:300000});
    return status.known&&(quotaVerdict?quotaVerdict(n,sample,status):status).accepts;
  });
  const publication=routeDriver&&createRoutePublication({driver:routeDriver,store,publicOrigin:ingressOptions.publicOrigin});
  const sealStore=store.seals;
  const publicIdentity=async()=>{
    if(routeDriver){
      const active=await readActive();
      return routeDriver.readback({publicOrigin:ingressOptions.publicOrigin,targetId:active.id,
        generation:active.generation,migrationId:active.migrationId??null});
    }
    const url=new URL('/.well-known/computer-bridge-route',ingressOptions.publicOrigin);
    const response=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw peerHttpError(response,'public transport is not ready');
    return response.json();
  };
  const publishTransport=publication?publication.confirm:async ctx=>{
    const data=await publicIdentity();
    if(data.targetId!==ctx.targetId||data.generation!==ctx.generation||data.migrationId!==ctx.migrationId||
        !['waiting','staging','active'].includes(data.phase))throw Error('public transport identity differs');
    return data;
  };
  const cutoverOptions={...ingressOptions,sourceId,sealStore,publishTransport,serviceCapacity:capacity,adapterFor:input=>ingressOptions.adapterFor({...input,quota}),
    store:{read:store.read,write:store.write,runExclusive:fn=>{
      if(!inside)throw Error('cutover must own the control lease');
      return fn();
    }}};
  const ingress=!headless&&!routeDriver?await createStagedBridgeIngress(cutoverOptions):null;
  const coordinator=ingress??await createCutoverCoordinator(cutoverOptions);
  async function readActive(){
    const state=await store.read();
    if(!state||state.stage==='idle')return {id:sourceId,generation:0};
    if(state.stage==='complete'&&(!publication||publication.completed(state)))
      return {id:state.writer,generation:state.generation,migrationId:state.migrationId};
    return {id:null,generation:state.generation,migrating:true,migration:{id:state.migrationId,
      from:state.sourceId,to:state.targetId,expectedGeneration:state.generation-1}};
  }
  const replica=(id,epoch)=>peer(nodes.find(n=>n.id===id),epoch);
  const changeBackup=async (writer,fn)=>{
    const live=await readActive();
    if(!inside||live.id!==writer.id||live.generation!==writer.generation)throw Error('backup writer changed');
    const old=await store.progress.read(backupKey);
    const next=fn(old);
    if(old!==next)await store.progress.write({...next,windowKey:backupKey});
    return next;
  };
  const backups=createBackupPool({read:()=>store.progress.read(backupKey),change:changeBackup,
    peer:replica,space:storageCapacity,clock,
    fundCleanup:(target,units)=>quota.reserve({windowKey:'reclamation',nodeId:target.id,pool:target.pool,
      operation:'write_snapshot_page',purpose:'reclaim_replica',units})});
  // The route activation and the sealed inventory live in separate stores.
  // A restart after activation repeats this step under the same writer lease.
  async function reconcileBackup(){
    const writer=await readActive();
    if(!writer.id||!writer.migrationId||!sealStore)return;
    const state=await store.read(),seal=await sealStore.read(writer.migrationId);
    if(!seal||seal.generation!==writer.generation||seal.sourceId!==state.sourceId||
       seal.digest!==state.sourceWatermark||seal.sourceEpoch!==writer.generation-1)return;
    const old=await backups.snapshot();
    if(old.current?.writerGeneration!==writer.generation){
      const prev=await replica(state.sourceId,seal.sourceEpoch);
      const ref=await verifiedReference(prev,seal.sourceEpoch,seal.head,'frozen',seal.alarm);
      await changeBackup(writer,b=>publishBackup(b,{writer,ref,batchId:state.batchId??writer.migrationId,
        expectedRevision:old.revision,now:clock()}));
    }
    if((await backups.snapshot()).current?.writerGeneration===writer.generation)
      await sealStore.remove?.(writer.migrationId);
  }
  const maintain=async()=>{
    await reconcileBackup();
    const writer=await readActive();
    if(!writer.id)return;
    for(let i=0;i<4;i++){
      const result=await backups.maintain(writer);
      if(!result?.pending)return;
    }
  };
  const processing=j=>j&&['queued','syncing','retrying'].includes(j.status);
  const ownerJob=async()=>{
    if(dailyOwner==='external')return readDailyOffer();
    const current=await readDailyJob(store.progress);
    if(processing(current))return current;
    const queued=await store.progress.read('daily:queued');
    return queued?.status==='queued'?queued:current;
  };
  const allowControl=async(batchId,migrationId,targetId,batchHead)=>{
    const job=await ownerJob();
    if(processing(job)&&(!batchId||job.id!==batchId||job.offer?.migrationId!==migrationId||
      job.offer?.targetId!==targetId||job.offer?.through!==batchHead))throw Error('replication batch owns the cluster');
    if(batchId&&!processing(job))throw Error('batch offer is no longer active');
    return job;
  };
  const daily=createBridgeScheduledRuntime({calendar,trigger:{permits:e=>e.kind==='daily'},clock,
    authority:{read:readActive},withReplicationLease:(_window,fn)=>exclusive(async()=>{await allowControl();await reconcileBackup();return fn();}),progress:store.progress,
    peers:async active=>({source:await peer(nodes.find(n=>n.id===active.id),active.generation),
      replicas:await Promise.all(nodes.filter(n=>n.id!==active.id).map(n=>peer(n,active.generation+1)))}),
    quota,reserveTransfer,pagedSnapshot,backups,pinLimits,reserveTransferResult});
  const prepare=async(node,active,verified=false)=>{
    const target=await peer(node,active.generation+1);
    if(target.id!==node.id||target.pool!==node.pool||!await canPrepare(node,active.generation+1))return false;
    if(verified)return true;
    const src=await replica(active.id,active.generation);
    if(src.pool===target.pool)return false;
    return (await backups.admit(src,target)).eligible;
  };
  const move=async({to,id,batchId,batchHead})=>{
    const migrationId=id??randomUUID();
    if(publication&&(await store.read())?.migrationId!==migrationId){
      const active=await readActive();
      if(active.migrating)throw Error('another migration is already recorded');
      await publication.preflight({sourceId:active.id,targetId:to,migrationId,generation:active.generation+1});
    }
    const result=await coordinator.switch({targetId:to,migrationId,batchId,batchHead});
    if(result.stage==='complete')await reconcileBackup().catch(e=>report({backupError:e.message}));
    return result;
  };
  const cutover=createLiveQuotaCutover({nodes,readActive,now:clock,withControlLease:exclusive,enabled:true,
    quotaWindow:{publicIdentity,update:async(windowKey,change)=>{
      // This read/write is covered by the same durable lease as inspect().
      const result=change(await store.progress.read(windowKey));
      if(result.save)await store.progress.write({windowKey,...result.save});
      return result;
    }},
    observe:async record=>{if(store.progress.inspection)return store.progress.inspection(record);
      await store.progress.write({windowKey:'controller:'+record.startedAt,...record});
      await store.progress.write({windowKey:'controller:last',...record});},measure:(n,options)=>n.measure(n,options),quotaVerdict,canPrepare:prepare,perform:move,resume:move});

  const readStatus=async()=>{
    const state={...await coordinator.readStatus(),backup:await backups.describe(await readActive())};
    if(publication&&state.stage==='complete'&&!state.routePublication){
      const {migrationId,targetId,generation}=state;
      return {...state,routePublication:{migrationId,targetId,generation,phase:'pending'}};
    }
    return state;
  };
  const sync=(requestId=randomUUID())=>dailyOwner==='external'?exclusive(async()=>{
    await allowControl();
    if(!runExternalManual)throw Error('use the owning scheduler for manual replication');
    return runExternalManual(requestId);
  }):daily.manual({kind:'manual',scheduledAt:clock(),requestId});
  const switchTo=({targetId,migrationId,batchId,batchHead}={})=>{
    if(!nodes.some(n=>n.id===targetId)||typeof migrationId!=='string'||!migrationId||
       migrationId.length>128||migrationId.trim()!==migrationId)
      throw TypeError('switch requires a configured destination and an explicit migration ID');
    return exclusive(async()=>{
      const job=await allowControl(batchId,migrationId,targetId,batchHead);
      const active=await readActive();
      const record=await store.read();
      if(record?.migrationId===migrationId){
        if(batchId!==undefined&&(record.batchId!==batchId||record.batchHead!==batchHead))throw Error('recorded batch differs');
        if(record.targetId!==targetId)throw Error('recorded destination differs');
      }else{
        if(active.migrating)throw Error('another migration is already recorded');
        if(record?.retiredMigrationIds?.includes(migrationId))throw Error('migration ID already completed');
        if(active.id===targetId)throw Error('destination already serves the public origin');
        if(batchId!==undefined){
          if(job.offer.sourceId!==active.id||job.offer.expectedGeneration!==active.generation)
            throw Error('daily offer no longer owns source epoch');
          const source=await peer(nodes.find(n=>n.id===active.id),active.generation);
          if((await source.syncStatus()).batchId!==batchId||(await source.getBounds()).head!==batchHead)
            throw Error('batch does not own the fixed source');
        }
        if(!await prepare(nodes.find(n=>n.id===targetId),active,!!batchId))throw Error('destination replica is not ready');
        // A persisted offer can outlive its measurement across a restart.
        // Only its owner may withdraw it, and only before this migration starts.
        if(batchId!==undefined&&!await capacity(targetId)){
          if(dailyOwner!=='node')throw Error('target service capacity unavailable');
          declineDailyOffer(job,job.offer,clock());
          await saveDailyJob(store.progress,job);
          return {status:'reconsidering_idle_candidates'};
        }
      }
      return move({to:targetId,id:migrationId,batchId,batchHead});
    });
  };
  let server;
  if(ingress){
    const handleHttp=(request,response)=>{void ingress.refresh().then(
      ()=>ingress.handleHttp(request,response),()=>response.writeHead(503).end());};
    server=tls?createTlsServer(tls,handleHttp):createServer(handleHttp);
    server.on('upgrade',(request,socket,head)=>{void ingress.refresh().then(
      ()=>ingress.handleUpgrade(request,socket,head),()=>socket.destroy());});
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(listen,()=>{server.off('error',reject);resolve();});});
  }
  let work,stopping=false;
  const tick=()=>work??=Promise.resolve().then(async()=>{
    await ingress?.refresh();
    // In Cloudflare-managed fleets the Worker owns the batch; this controller
    // alone grants a writer. Never run the Node calendar alongside that clock.
    const event=dailyOwner==='node'&&dailyEvent(clock());
    const marked=await store.progress.read('daily:current');
    let syncResult=null,switchResult;
    const act=async offer=>{
      const live=await readActive();
      if(live.migration?.id!==offer.migrationId&&live.migrationId!==offer.migrationId&&
        (live.id!==offer.sourceId||live.generation!==offer.expectedGeneration))
        throw Error('daily offer no longer owns source epoch');
      if(live.migrationId===offer.migrationId&&live.id===offer.targetId)return;
      return switchTo({targetId:offer.targetId,migrationId:offer.migrationId,batchId:offer.batchId,batchHead:offer.through});
    };
    if(dailyOwner==='external'){
      let job;
      try{job=await readDailyOffer();}catch{
        // The clock is not the failover controller. If its host is down,
        // consult the source's actual pause, and the durable migration record.
        const active=await readActive(), saved=await store.read();
        if(active.id){
          let syncState;
          try{syncState=await (await peer(nodes.find(n=>n.id===active.id),active.generation)).syncStatus();}
          catch{/* Unreadable sources require the ordinary controller's independent seal. */}
          if(syncState?.syncPaused)return {switchResult:{status:'daily_clock_unavailable',batchId:syncState.batchId},syncResult:null};
        }else if(saved?.batchId&&saved.stage!=='complete')return {switchResult:await cutover.inspect(),syncResult:null};
      }
      if(processing(job)&&job.kind==='manual')return {switchResult:{status:'manual_replication'},syncResult:job};
      if(processing(job)&&job.kind==='daily'){
        if(job.writer||preparing(job))return {switchResult:await cutover.inspect(),syncResult:job};
        if(job.offer)switchResult=await act(job.offer);
        return {switchResult:switchResult??{status:'daily_sync'},syncResult:job};
      }
    }else if(event||processing(marked)||(await store.progress.read('daily:queued'))?.status==='queued'){
      if(processing(marked)&&(marked.writer||preparing(marked))){
        // The same writer lease serializes quota cutover and transfer slices.
        // Keep a cutover (including lost activation replies) ahead of copying.
        switchResult=await cutover.inspect();
        if(switchResult.decision||(await readActive()).migrating)return {switchResult,syncResult:marked};
      }
      const peers=async active=>({source:await peer(nodes.find(n=>n.id===active.id),active.generation),
        replicas:await Promise.all(nodes.filter(n=>n.id!==active.id).map(n=>peer(n,active.generation+1)))});
      const save=j=>saveDailyJob(store.progress,j);
      const job=await exclusive(async()=>{
        const j=await selectDailyJob(store.progress,calendar,event);
        if(!processing(j))return j;
        try{
          if(j.stage==='initialize')await reconcileBackup();
          const dailyDeps={nodes,backups,publicIdentity,authority:{read:readActive},currentWriter:readActive,clock,calendar,peers,recordIo:x=>store.progress.write({...x,windowKey:'io:'+x.batchId+':'+x.id}),ensureReplicaGeneration,capacityEvidence,serviceCapacity:capacity,quota,reserveTransfer,reserveTransferResult};
          if(!j.windowKey||calendar.windowKey(clock())!==j.windowKey||(calendar.billingWindow?.(clock())??calendar.windowKey(clock()))!==j.billingDay)
            await closeDailyWindow(j,dailyDeps);
          else if(j.wakeAt>clock()&&(j.writer||preparing(j))&&(await readActive()).generation!==(j.writer?.generation??j.generation)){
            delete j.wakeAt;await advanceDaily(j,dailyDeps);
          }else if(j.wakeAt>clock())return j;
          else for(let i=0;i<32&&processing(j);i++){
            const before=j.writer;
            await advanceDaily(j,dailyDeps);
            await save(j);
            if(j.offer||j.wakeAt||j.stage==='awaiting_service_capacity'||!before&&j.writer)break;
          }
          delete j.error;
        }catch(e){j.error=String(e.message).slice(0,140);j.status='retrying';}
        await save(j);return j;
      });
      if(job?.offer&&processing(job))switchResult=await act(job.offer);
      if(processing(job)&&job.writer&&!switchResult)switchResult=await cutover.inspect();
      syncResult=switchResult?.status==='reconsidering_idle_candidates'?await readDailyJob(store.progress):job;
      if(processing(job))return {switchResult:switchResult??{status:'daily_sync'},syncResult};
      const queued=await store.progress.read('daily:queued');
      if(queued?.status==='queued')return {switchResult:{status:'daily_queued',batchId:queued.id},syncResult};
    }
    switchResult??=await cutover.inspect();
    if(dailyOwner==='node')await exclusive(maintain).catch(e=>report({backupError:e.message}));
    return {switchResult,syncResult};
  }).finally(()=>{work=undefined;});
  let timer;
  const schedule=async()=>{
    if(stopping)return;
    const started=clock();
    const result=await tick().catch(e=>({error:e.name}));
    report(result);
    if(stopping||startWake)return;
    const job=result.syncResult;
    // Keep the normal inspection cadence for a live writer. A paused
    // batch with no other work can sleep until its own durable deadline.
    const normal=started+intervalMs;
    const next=!job?.wakeAt?normal:job.writer||preparing(job)?Math.min(normal,job.wakeAt):job.wakeAt;
    timer=setTimeout(schedule,Math.max(1,next-clock()));
  };
  const stopWake=headless?null:startWake?await startWake(schedule,intervalMs):()=>clearTimeout(timer);
  if(!headless)void schedule();
  return {server,tick,readStatus,sync,switch:switchTo,close:async()=>{
    stopping=true;await stopWake?.();await work?.catch(()=>{});
    if(ingress){
      await ingress.close();
      await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
    }
  }};
}

async function main(){
  const [configPath,command='serve',...args]=process.argv.slice(2);
  if(!configPath||!['serve','status','sync','switch','daily-status'].includes(command)||(command==='sync'?args.length>1:args.length!==(command==='switch'?2:command==='daily-status'?1:0)))
    throw Error('Usage: node cluster.mjs <config.mjs|manifest.json> [serve|status|daily-status YYYY-MM-DD|sync [request-id]|switch <target-id> <migration-id>]');
  const manifest=configPath.endsWith('.json')?await loadProviderManifest(configPath):null;
  const legacy=manifest?null:(await import(pathToFileURL(resolve(configPath)).href)).default;
  const store=await (manifest?.openStore??openNodeCutoverStore)((manifest??legacy).statePath);
  let cluster;
  try{
    const config=manifest?manifest.compose(store):legacy;
    if(command==='daily-status'){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(args[0]))throw Error('expected YYYY-MM-DD');
      if(config.dailyOwner==='external')throw Error('read this date from the external scheduler /status?id=daily:YYYY-MM-DD');
      const receipt=await store.progress.read('daily:'+args[0]);
      if(!receipt)throw Error('daily batch not found');
      console.log(JSON.stringify(receipt));return;
    }
    cluster=await openBridgeCluster({...config,store,headless:command!=='serve',report:result=>console.log(JSON.stringify(result))});
    if(command==='serve'){
      for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await cluster.close();store.close();});
      return;
    }
    const result=command==='status'?await cluster.readStatus():command==='sync'?await cluster.sync(args[0]):
      await cluster.switch({targetId:args[0],migrationId:args[1]});
    console.log(JSON.stringify(result));
    if(command==='switch'&&result.stage!=='complete')process.exitCode=1;
  }finally{
    if(command!=='serve'||!cluster){await cluster?.close();store.close();}
  }
}

if(import.meta.main??(process.argv[1]&&existsSync(process.argv[1])&&
   import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href))
  void main().catch(error=>{console.error(error.message);process.exitCode=1;});
