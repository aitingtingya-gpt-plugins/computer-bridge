import {applyVersionSlice,stageVersionSlice} from './version-delta.mjs';
import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {transferPagedSnapshot} from './transfer-paged-snapshot.mjs';
import {runScheduledReplication} from './scheduled-sync.mjs';
import {seedFromSeal} from './seed-from-seal.mjs';
import {partitionBridgeRecords} from './bridge-snapshot-partition.mjs';

const sha=value=>createHash('sha256').update(value).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value));
const maxBytes=8*1024*1024;
function batchRows(rows){
  const batches=[];
  let group=[];
  for(const row of rows){
    if(group.length>=20||json([...group,row]).length>maxBytes){
      if(!group.length)throw Error('migration record exceeds transport limit');
      batches.push({body:json(group),count:group.length});group=[];
    }
    if(json([row]).length>maxBytes)throw Error('migration record exceeds transport limit');
    group.push(row);
  }
  if(group.length)batches.push({body:json(group),count:group.length});
  return batches;
}
/** Build manifests from the frozen Bridge store. A restart rebuilds manifests from the same fenced epoch. */
export function createBridgeStagedAdapter({source,target,readiness,catchUp,versionOnly=false,clock=Date.now,drainMs=20000}){
  if(source===target||typeof readiness!=='function')throw new TypeError('distinct peers and explicit staged readiness are required');
  let frozen,recordSet;
  const freeze=async (migrationId,batchId)=>{
    if(frozen?.migrationId===migrationId)return frozen;
    const end=clock()+drainMs;
    do{
      try{
        const result=await source.staged('freeze',{migrationId,...(batchId?{batchId}:{})});
        if(result.fenced!==true||result.epoch!==source.epoch||!(result.alarm===null||Number.isSafeInteger(result.alarm)))
          throw Error('source durable fence not confirmed');
        frozen={migrationId,alarm:result.alarm,versionedIdentity:result.versionedIdentity===true};return frozen;
      }catch(e){if(e.status!==409||e.code!=='draining_busy')throw e;}
      await sleep(100);
    }while(clock()<end);
    throw Error('source drain timed out');
  };
  const sealFor=async ctx=>{
    const {migrationId,sourceId,generation,sealStore}=ctx;
    const saved=await sealStore?.read(migrationId);
    if(saved){
      const {digest,...body}=saved;
      if(body.sourceId!==sourceId||body.sourceEpoch!==source.epoch||body.generation!==generation||
          body.migrationId!==migrationId||sha(json(body))!==digest)throw Error('invalid sealed inventory');
      return saved;
    }
    const {alarm,versionedIdentity}=await freeze(migrationId,ctx.batchId);
    const head=source.businessReplica?(await source.businessReplica(sourceId,sourceId).getBounds()).head:null;
    if(ctx.batchId&&head!==ctx.batchHead)throw Error('sealed daily head changed');
    if(sealStore&&(!Number.isSafeInteger(head)||head<0))throw Error('missing frozen source journal head');
    if(versionOnly&&versionedIdentity&&sealStore&&Number.isSafeInteger(head)){
      const body={sourceId,sourceEpoch:source.epoch,generation,migrationId,head,alarm,versionOnly:true};
      const seal={...body,digest:sha(json(body))};await sealStore.write(migrationId,seal);return seal;
    }
    const archive=source.source(alarm);
    const findRows=async function*(){
      for await(const row of archive.hub())yield {kind:'hub',...row};
      for await(const row of archive.oauth())yield {kind:'oauth',...row};
    };
    const buckets=await partitionBridgeRecords(findRows());
    const body={sourceId,sourceEpoch:source.epoch,generation,migrationId,head,alarm,buckets};
    const seal={...body,digest:sha(json(body))};
    await sealStore?.write(migrationId,seal);
    return seal;
  };
  let currentSeal;
  const sealed=async ctx=>{
    if(currentSeal?.migrationId!==ctx.migrationId)currentSeal=await sealFor(ctx);
    if(ctx.watermark&&ctx.watermark!==currentSeal.digest)throw Error('sealed source inventory changed');
    return currentSeal;
  };
  const manifests=async ctx=>{
    if(recordSet?.id===ctx.migrationId)return recordSet.plan;
    const seal=await sealed(ctx),{buckets}=seal;
    if(seal.versionOnly){
      const plans=Object.fromEntries(['accounts','devices','chat','remote'].map(module=>[module,{id:sha(json([seal.digest,module])),version:seal.head,plan:[],total:1}]));
      recordSet={id:ctx.migrationId,plan:plans};return plans;
    }
    // Shared runtime contains only explicitly classified scheduler data;
    // alarms arm after Remote, not while the earlier modules are opening.
    const plans=Object.fromEntries(['accounts','devices','chat','remote'].map(module=>{
      const rows=(module==='remote'?[...buckets.remote,...buckets['shared-runtime']]:buckets[module]).map(({kind,...row})=>row);
      const batches=batchRows(rows);
      const plan=batches.map(batch=>sha(batch.body));
      return [module,{rows,batches,plan,total:rows.length,id:sha(json({epoch:source.epoch,module,plan,total:rows.length}))}];
    }));
    recordSet={id:ctx.migrationId,plan:plans};return plans;
  };
  const accept=async (name,ctx)=>{
    const expected=(await manifests(ctx))[name];
    if(ctx.manifestId!==expected.id||ctx.total!==expected.total)throw Error('frozen manifest no longer matches');
    return expected;
  };
  return {
    async listenTarget({targetId,migrationId,generation,batchId}){
      return target.staged('standby',{targetId,migrationId,generation,...(batchId?{batchId}:{})});
    },
    async drainAndFenceSource(ctx){
      const seal=await sealed(ctx);
      return {fenced:true,watermark:seal.digest};
    },
    async attachTarget(ctx){
      const seal=await sealed(ctx),{alarm,head}=seal;
      const status=target.status?await target.status():null,ack=status?.attachment;
      let baseline;
      if(ack){
        if(!['staging','active'].includes(status.phase)||status.epoch!==target.epoch||ack.migrationId!==ctx.migrationId||
          ack.alarm!==alarm||ack.baseline!==null&&ack.baseline!==head)throw Error('target attached to a different seal');
        baseline=ack.baseline??undefined;
      }else baseline=catchUp?await catchUp({...ctx,head,seal:ctx.sealStore?seal:undefined}):undefined;
      // Replaying the identical start is read-only on an attached epoch. Its
      // business cursor is no longer a standby cursor once admission starts.
      const evidence=await target.staged('start',{migrationId:ctx.migrationId,alarm,baseline,...(ctx.batchId?{batchId:ctx.batchId}:{})});
      return {attached:evidence.attached===true&&evidence.epoch===target.epoch};
    },
    async getManifest(name,ctx){
      const result=(await manifests(ctx))[name];return {id:result.id,total:result.total};
    },
    async copyAndVerify(name,ctx){
      const {plan,batches,total,id,version}=await accept(name,ctx);
      const started=await target.staged('begin',{plan,total,version},{module:name});
      if(started.accepted!==true)throw Error('destination did not begin manifest');
      if(version!==undefined)return {manifestId:id,verified:1,clean:true,durable:true};
      let count=0;
      for(let index=0;index<batches.length;index++){
        const {body,count:n}=batches[index];count+=n;
        const result=await target.staged('batch',body,{module:name,index});
        if(result.durable!==true||!Number.isSafeInteger(result.verified)||result.verified<count||result.verified>total)
          throw Error('destination verification did not confirm stored rows');
        // A restarted coordinator may receive the already committed high
        // watermark for old pages. Never regress the visible count.
        if(result.verified>=ctx.verified)await ctx.reportVerified({manifestId:id,durable:true,verified:result.verified});
      }
      return {manifestId:id,verified:total,clean:true,durable:true};
    },
    async checkReadiness(name,ctx){
      const {plan,total,rows,version}=await accept(name,ctx);
      if(version!==undefined){
        if(!(await target.staged('verify',{plan,total,version},{module:name})).ready)return {ready:false};
        if(ctx.confirmRoute)await ctx.confirmRoute();
        const v=await target.staged('open',{plan,total,version,migrationId:ctx.migrationId,generation:ctx.generation},{module:name});
        return {ready:v.opened===true&&v.epoch===target.epoch};
      }
      const keysetDigest=sha(json(rows.map(r=>r.type+':'+r.key).sort()));
      if(!await readiness({module:name,target,plan,total,rows,keysetDigest}))return {ready:false};
      if(ctx.confirmRoute)await ctx.confirmRoute();
      const evidence=await target.staged('open',{plan,total,ready:true,migrationId:ctx.migrationId,generation:ctx.generation},{module:name});
      return {ready:evidence.opened===true&&evidence.epoch===target.epoch&&
        evidence.migration?.modules?.some(m=>m.name===name&&m.phase==='open'&&m.verified===total)===true};
    },
  };
}

export function catchUpSealedReplica({source,target,quota,clock=Date.now}){
  return async ({migrationId,head,seal,watermark})=>{
    const charge=async(n,operation,units)=>{if(!await quota.reserve({windowKey:migrationId,nodeId:n.id,pool:n.pool,operation,units}))throw Error('insufficient cutover quota: '+operation);};
    if(seal?.versionOnly){
      if(seal.migrationId!==migrationId||seal.digest!==watermark||seal.sourceId!==source.id||seal.head!==head)throw Error('frozen version differs');
      const cursor=await target.getCursor();if(cursor===head)return head;
      if(cursor!==null&&cursor>head)throw Error('target version ahead');
      const bounds=await source.getBounds();
      if(bounds.head!==head)throw Error('frozen source version changed');
      if(cursor!==null&&cursor>=bounds.retainedAfter){
        let after=cursor;
        if(target.forkDelta){
          const plan={key:sha(json([migrationId,target.id,head])),through:head,after,alarm:seal.alarm};
          while(!(await stageVersionSlice(source,target,plan)).published){}
          return head;
        }
        while(after<head)after=await applyVersionSlice(source,target,after,head);
        return after;
      }
      const id='pk1.'+sha(json([migrationId,target.id,head]));
      if(target.inventory){
        const {fork}=await target.inventory();
        if(fork&&fork.through<=head)await target.cancelFork(fork.id);
      }
      const result=await transferPagedSnapshot({id,through:head,after:cursor,restartStale:true,versionOnly:true,pinAlarm:seal.alarm,
        source:{readSnapshotPage:x=>source.readSnapshotPage({...x,bounded:true,rowLimit:128})},target:target.pagedSnapshot});
      return result.cursor;
    }
    await charge(target,'cursor',1);const cursor=await target.getCursor();
    const seed=()=>{
      if(!seal||seal.migrationId!==migrationId||seal.digest!==watermark||seal.head!==head||seal.sourceId!==source.id)throw Error('verified frozen archive required');
      return seedFromSeal({seal,target,after:cursor,charge});
    };
    // An empty target must inherit the sealed journal position too. Copying
    // only the module rows would restart its journal at zero.
    if(cursor===null)return seal&&target.pagedSnapshot?seed():undefined;
    if(!Number.isSafeInteger(cursor)||cursor<0||head!=null&&cursor>head)throw Error('standby cursor outside frozen range');
    if(cursor===head)return cursor;
    if(!await quota.reserve({windowKey:migrationId,nodeId:source.id,pool:source.pool,operation:'bounds',units:1}))return seed();
    let bounds;
    try{bounds=await source.getBounds();}catch(e){
      if(e.status>=500||['TimeoutError','AbortError'].includes(e.name)||['ECONNRESET','ECONNREFUSED','ETIMEDOUT','ENOTFOUND'].includes(e.cause?.code))return seed();
      throw e;
    }
    if(!Number.isSafeInteger(bounds.head)||head!=null&&bounds.head!==head||!Number.isSafeInteger(bounds.retainedAfter)||
       bounds.retainedAfter<0||bounds.retainedAfter>bounds.head)throw Error('source bounds differ from frozen inventory');
    if(cursor<bounds.retainedAfter)return seed();
    const result=await runScheduledReplication({calendar:{windowKey:()=>migrationId},now:clock(),
      source:{...source,getBounds:()=>bounds},replicas:[{...target,getCursor:()=>cursor}],
      quota:{reserve:r=>r.operation==='bounds'||r.operation==='cursor'||quota.reserve(r)},snapshotTransfer:async()=>({status:'replica_failed'})});
    if(result.status!=='complete'||result.replicas[0]?.cursor!==result.head||head!=null&&result.head!==head)
      throw Error('frozen writer tail was not replicated');
    return result.head;
  };
}
