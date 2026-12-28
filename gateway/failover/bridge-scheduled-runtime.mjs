import {advanceReplicaSync} from './resumable-sync.mjs';
import {runRelayedScheduledReplication} from './relayed-scheduled-sync.mjs';

const methods=['getBounds','getCursor','readSnapshot','readDelta','replaceSnapshot','applyDelta'];
/** Production composition for adapter-provided trigger timestamps. The lock
 * serializes a whole replication run with writer promotion. Provider callbacks
 * may hold immutable account credentials in closures; the core never sees them.
 * Optional progress is durable across instances and uses the same lease. */
export function createBridgeScheduledRuntime({calendar,trigger,authority,withReplicationLease,peers,quota,reserveTransfer,
  publish=()=>{},clock=Date.now,batchSize=128,pagedSnapshot,progress,backups,reserveTransferResult,pinLimits}){
  if(typeof calendar?.windowKey!=='function'||typeof trigger?.permits!=='function'||
     typeof authority?.read!=='function'||typeof withReplicationLease!=='function'||
     typeof peers!=='function'||typeof quota?.reserve!=='function'||typeof reserveTransfer!=='function'||
     progress&&(typeof progress.read!=='function'||typeof progress.write!=='function'))
    throw new TypeError('schedule, authority, lease and quota interfaces are required');

  const execute=async (event,manual=false)=>{
    const scheduledAt=event?.scheduledAt;
    if(!Number.isSafeInteger(scheduledAt)||(!manual&&!await trigger.permits(event)))
      return {status:'not_scheduled'};
    const now=clock();
    const windowKey=manual?'manual:'+event.requestId:await calendar.windowKey(scheduledAt);
    const runCalendar=manual?{windowKey:()=>windowKey}:calendar;
    // Retrying or starting another manual job must not mint a fresh quota
    // allowance merely because its durable progress key is different.
    const quotaWindowKey=manual?(await calendar.windowKey(now)??'manual-day:'+new Date(now).toISOString().slice(0,10)):windowKey;
    if(windowKey===null||await runCalendar.windowKey(now)!==windowKey)
      return {status:'outside_window'};
    return withReplicationLease(windowKey,async()=>{
      const current=await authority.read();
      if(!current?.id||current.generation==null||current.migrating)return {status:'authority_unavailable'};
      const present=await peers(current);
      if(present?.source?.id!==current.id||!Array.isArray(present.replicas))throw Error('replication origin is not authoritative');
      const check=async()=>{
        const state=await authority.read();
        if(!state||state.migrating||state.id!==current.id||state.generation!==current.generation||
          await runCalendar.windowKey(clock())!==windowKey)throw Error('replication window or writer changed');
      };
      await check();
      const topology=JSON.stringify([present.source,...present.replicas.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)]
        .map(peer=>[peer.id,peer.pool]));
      const prior=await progress?.read(windowKey);
      if(prior?.result?.status==='complete'&&prior.windowKey===windowKey&&prior.source===current.id&&
         prior.generation===current.generation&&prior.topology===topology){
        await check();
        return prior.result;
      }
      if(backups){
        const inherited=prior?.generation===current.generation&&prior.source===current.id&&prior.topology===topology;
        const job=inherited&&prior.job||{id:windowKey,windowKey:quotaWindowKey,at:now,kind:manual?'manual':'scheduled',stage:'initialize',status:'syncing'};
        const base={windowKey,generation:current.generation,source:current.id,topology};
        const limits=pinLimits??{lineage:topology,maxRows:4096,maxBytes:67108864,ttlMs:120000};
        do{
          await check();
          if(job.wakeAt>clock())break;
          await advanceReplicaSync(job,{authority,peers:()=>present,quota,reserveTransfer,reserveTransferResult,backups,pinLimits:limits});
          await progress.write({...base,job});
        }while(job.status==='syncing'&&!job.wakeAt);
        const result={windowKey,status:job.wakeAt?'retrying':job.status,head:job.head,replicas:job.targets??[],backup:job.backup,wakeAt:job.wakeAt};
        const receipt={...base,result,...(job.wakeAt?{job}:{})};
        await progress.write(receipt);await publish(receipt);return result;
      }
      const guarded=async (fn,self,params)=>{await check();return fn.apply(self,params);};
      const guardOps=container=>Object.freeze(Object.fromEntries(Object.entries(container??{}).filter(
        ([,fn])=>typeof fn==='function').map(([name,fn])=>[name,(...params)=>guarded(fn,container,params)])));
      const guard=peer=>Object.freeze({id:peer.id,pool:peer.pool,...Object.fromEntries(methods
        .filter(name=>typeof peer[name]==='function').map(name=>[name,(...params)=>guarded(peer[name],peer,params)])),
        ...(peer.snapshotPin?{snapshotPin:guardOps(peer.snapshotPin)}:{}),
        ...(peer.pagedSnapshot?{pagedSnapshot:guardOps(peer.pagedSnapshot)}:{}),
      });
      const result=await runRelayedScheduledReplication({
        calendar:runCalendar,now:scheduledAt,source:guard(present.source),replicas:present.replicas.map(guard),
        quota:{async reserve(input){await check();return quota.reserve({...input,windowKey:quotaWindowKey});}},
        reserveTransfer:async input=>{await check();return reserveTransfer({...input,windowKey:quotaWindowKey});},batchSize,snapshotTransfer:pagedSnapshot,
      });
      const receipt={windowKey,generation:current.generation,source:current.id,topology,result};
      if(progress){await check();await progress.write(receipt);}
      await publish(receipt);
      return result;
    });
  };
  return {scheduled:execute,manual:event=>{
    if(typeof event?.requestId!=='string'||!event.requestId||event.requestId.length>128||event.requestId.trim()!==event.requestId)
      throw TypeError('manual replication requires an explicit request ID');
    return execute(event,true);
  }};
}
