import {applyVersionSlice,stageVersionSlice} from './version-delta.mjs';
import {createHash} from 'node:crypto';
import {bridgeRecordOwner} from './bridge-snapshot-partition.mjs';
import {transferPagedSnapshot} from './transfer-paged-snapshot.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const yieldSlice=()=>{throw Object.assign(Error('next cutover slice'),{code:'cutover_slice'});};
export const isCutoverSlice=e=>e?.code==='cutover_slice';
const query=(peer,action,body,fields)=>peer.request(action,{method:body===undefined?'GET':'POST',body,query:fields});
const owned=(items)=>{
  const modules=new Map();
  for(const {key,value} of items){
    const oauth=key.startsWith('__bridge_oauth:');
    const row=oauth?{type:'oauth',key:key.slice('__bridge_oauth:'.length),value:value.value,expires:value.expires,metadata:value.metadata??null}:{type:'hub',key,value};
    let name=bridgeRecordOwner({kind:row.type,...row});
    if(name==='shared-runtime')name='remote';
    if(!name)throw Error('unclassified sealed business record');
    if(!modules.has(name))modules.set(name,[]);
    const groups=modules.get(name);let batch=groups.at(-1);
    if(!batch||batch.length===20)groups.push(batch=[]);
    batch.push(row);
  }
  return modules;
};
// The archive supplied by the adapter is scoped to one immutable migration.
// No alarm loads the source dataset, or sends a module, in its entirety.
export function createPagedCutoverAdapter({source,target,archive,sourceId,targetId,generation,verifiedBatch,versionOnly=false,stagedDelta=false}){
  const check=ctx=>{
    const s=archive.read();
    if(s&&(s.sourceId!==sourceId||s.targetId!==targetId||s.generation!==generation||s.migrationId!==ctx.migrationId||
      ctx.watermark&&ctx.watermark!==s.digest))throw Error('wrong sealed migration');
    return s;
  };
  const getManifest=(module,ctx)=>{
    if(!check(ctx)?.complete)throw Error('source seal incomplete');
    const sealed=archive.read();
    const m=sealed.versionOnly?{id:hash(JSON.stringify([sealed.digest,module])),total:1,plan:[],version:sealed.head}:archive.manifest(module);
    if(ctx.manifestId&&ctx.manifestId!==m.id)throw Error('sealed module manifest changed');
    return m;
  };
  const snapCall=(action,body)=>query(target,'business-snapshot-'+action,body);
  return {
    bounded:true,
    listenTarget:ctx=>query(target,'stage-standby',{targetId,generation,migrationId:ctx.migrationId,batchId:ctx.batchId}),
    async drainAndFenceSource(ctx){
      let s=check(ctx);
      if(!s){
        const f=await query(source,'stage-freeze',{migrationId:ctx.migrationId,batchId:ctx.batchId});
        if(f.fenced!==true||f.epoch!==generation-1)throw Error('old writer fence not confirmed');
        const {head,retainedAfter}=await query(source,'business-bounds',{});
        if(!Number.isSafeInteger(head)||head<0||ctx.batchId&&head!==ctx.batchHead)throw Error('sealed source head differs');
        s={format:2,summaries:{},sourceId,targetId,generation,migrationId:ctx.migrationId,head,retainedAfter,alarm:f.alarm,after:null,pages:0,complete:false,
          digest:hash(JSON.stringify([ctx.migrationId,sourceId,targetId,generation,head,f.alarm]))};
        if(versionOnly){
          s={...s,versionOnly:true,complete:true};
        }else if(verifiedBatch){
          if(ctx.batchId!==verifiedBatch.id||head!==verifiedBatch.head||verifiedBatch.alarm!==f.alarm)throw Error('verified daily seal differs');
          s={...s,resident:verifiedBatch,complete:true,digest:hash(JSON.stringify([s.digest,verifiedBatch]))};
        }else if(!ctx.batchId){
          const {cursor}=await query(target,'business-cursor',{});
          if(Number.isSafeInteger(cursor)&&Number.isSafeInteger(retainedAfter)&&cursor>=retainedAfter&&cursor<=head){
            s.localSeal={rows:0,after:null,digest:'0'.repeat(64),modules:{}};
          }
        }
        archive.write(s);
      }
      if(!s.complete&&s.localSeal){
        const p=await query(source,'business-manifest-slice',{through:s.head,state:s.localSeal});
        if(p.through!==s.head||p.alarm!==s.alarm||!Number.isSafeInteger(p.rows)||p.rows<s.localSeal.rows||
          !/^[a-f0-9]{64}$/.test(p.digest)||!p.modules||
          p.after!==null&&(typeof p.after!=='string'||!p.after||s.localSeal.after!==null&&Buffer.compare(Buffer.from(p.after),Buffer.from(s.localSeal.after))<=0))
          throw Error('local frozen source receipt differs');
        if(p.after!==null)archive.write({...s,localSeal:p});
        else{
          const resident={migrationId:s.migrationId,generation,head:s.head,alarm:s.alarm,rows:p.rows,digest:p.digest,modules:p.modules};
          archive.write({...s,localSeal:null,resident,complete:true,digest:hash(JSON.stringify([s.digest,resident]))});
        }
        yieldSlice();
      }
      if(!s.complete){
        const p=await query(source,'business-snapshot-page',{through:s.head,after:s.after,bounded:true,rowLimit:32});
        if(p.through!==s.head||p.alarm!==s.alarm||typeof p.body!=='string'||hash(p.body)!==p.sha256||
            p.next!==null&&(typeof p.next!=='string'||!p.next||s.after!==null&&Buffer.compare(Buffer.from(p.next),Buffer.from(s.after))<=0))
          throw Error('invalid frozen source page');
        archive.append(s,p,owned(JSON.parse(p.body)));yieldSlice();
      }
      return {fenced:true,watermark:s.digest};
    },
    async attachTarget(ctx){
      const s=check(ctx);if(!s?.complete)throw Error('cannot attach without final seal');
      if(!s.seeded){
        const ack=await query(target,'business-cursor',{});
        if(ack.cursor!==null&&(!Number.isSafeInteger(ack.cursor)||ack.cursor>s.head))throw Error('invalid standby watermark');
        if(s.resident&&!s.resident.migrationId&&ack.cursor!==s.head)throw Error('verified daily destination moved');
        if(s.resident?.migrationId&&(!Number.isSafeInteger(ack.cursor)||ack.cursor<s.retainedAfter))
          throw Error('standby is outside the sealed journal range');
        if(ack.cursor!==s.head){
          if(Number.isSafeInteger(ack.cursor)&&Number.isSafeInteger(s.retainedAfter)&&ack.cursor>=s.retainedAfter){
            if(s.versionOnly&&stagedDelta){
              const send=(action,body={})=>query(target,'business-'+action,body);
              await stageVersionSlice({readDelta:q=>query(source,'business-delta',q)},{
                inventory:()=>send('storage-inventory'),forkDelta:x=>send('fork',x),cancelFork:id=>send('fork-cancel',{id}),
                pagedSnapshot:{abort:id=>send('snapshot-abort',{id})},
              },{key:hash(ctx.migrationId),through:s.head,after:ack.cursor,alarm:s.alarm});
            }else if(s.versionOnly){
              await applyVersionSlice({readDelta:q=>query(source,'business-delta',q)},{
                applyDelta:async q=>(await query(target,'business-apply',q)).committed,
                getCursor:async()=>(await query(target,'business-cursor',{})).cursor,
              },ack.cursor,s.head);
            }else{
              const batch=await query(source,'business-delta',{after:ack.cursor,through:s.head,limit:8});
              if(!Number.isSafeInteger(batch.through)||batch.through<=ack.cursor||batch.through>s.head||
                !Array.isArray(batch.changes)||batch.changes.length!==batch.through-ack.cursor)throw Error('invalid frozen journal tail');
              const applied=await query(target,'business-apply',{after:ack.cursor,batch});
              if(!applied.committed&&(await query(target,'business-cursor',{})).cursor!==batch.through)throw Error('replica journal apply unconfirmed');
            }
            yieldSlice();
          }
          if(stagedDelta&&!s.seedPosition){
            const {fork}=await query(target,'business-storage-inventory',{});
            if(fork&&fork.through<=s.head)await query(target,'business-fork-cancel',{id:fork.id});
          }
          const result=await transferPagedSnapshot({id:(s.versionOnly?'pk1.':'cut-')+hash(ctx.migrationId),through:s.head,after:ack.cursor,
            restartStale:true,pageLimit:s.versionOnly?6:1,versionOnly:s.versionOnly,checkpoint:s.seedPosition,pinAlarm:s.alarm,
            source:{readSnapshotPage:async({after})=>s.versionOnly?query(source,'business-snapshot-page',{through:s.head,after,bounded:true,rowLimit:128}):({...archive.page(after),through:s.head,alarm:s.alarm})},
            target:{status:()=>snapCall('status',{}),abort:id=>snapCall('abort',{id}),begin:v=>snapCall('begin',v),
              append:v=>snapCall('append',v),publish:v=>snapCall('publish',v)}});
          if(result.pending){archive.write({...s,seedPosition:result.checkpoint});yieldSlice();}
          if(result.cursor!==s.head)throw Error('standby snapshot publication unconfirmed');
        }
        archive.write({...s,seeded:true});
      }
      const a=await query(target,'stage-start',{migrationId:ctx.migrationId,batchId:ctx.batchId,baseline:s.head,alarm:s.alarm});
      return {attached:a.attached===true&&a.epoch===generation};
    },
    async getManifest(module,ctx){const {id,total}=getManifest(module,ctx);return {id,total};},
    async copyAndVerify(module,ctx){
      const m=getManifest(module,ctx),params={module};
      if(!ctx.verified){
        if(!(await query(target,'stage-begin',{plan:m.plan,total:m.total,stream:m.stream,version:m.version},params)).accepted)throw Error('target refused sealed manifest');
      }
      if(m.version!==undefined){
        await ctx.reportVerified({manifestId:m.id,durable:true,verified:1});
        return {manifestId:m.id,verified:1,clean:true,durable:true};
      }
      if(m.stream?.resident){
        const ack=await query(target,'stage-prove-resident',{plan:[],stream:m.stream,total:m.total},params);
        if(ack.pending)yieldSlice();
        if(!ack.durable||ack.verified!==m.total)throw Error('resident data did not match the fixed batch');
        await ctx.reportVerified({manifestId:m.id,durable:true,verified:m.total});
        return {manifestId:m.id,verified:m.total,clean:true,durable:true};
      }
      if(m.stream&&ctx.verified<m.total){
        const row=archive.part(module,ctx.verified);
        if(!row)throw Error('sealed part missing at verified offset');
        const batch=owned(JSON.parse(archive.body(row.page))).get(module)?.[row.part],body=JSON.stringify(batch);
        if(hash(body)!==row.digest)throw Error('sealed part digest differs');
        const done=ctx.verified+row.n,a=await query(target,'stage-batch',body,{module,index:row.idx});
        if(!a.durable||a.verified!==done)throw Error('unconfirmed target batch');
        await ctx.reportVerified({manifestId:m.id,durable:true,verified:done});
        if(done<m.total)yieldSlice();
      }
      let done=0;
      for(let index=0;index<(m.rows?.length??0);index++){
        const row=m.rows[index];done+=row.n;if(done<=ctx.verified)continue;
        const batch=owned(JSON.parse(archive.body(row.page))).get(module)?.[row.part],body=JSON.stringify(batch);
        if(hash(body)!==row.digest)throw Error('archived batch checksum differs');
        const a=await query(target,'stage-batch',body,{module,index});
        if(!a.durable||a.verified!==done)throw Error('target batch readback differs');
        await ctx.reportVerified({manifestId:m.id,durable:true,verified:done});
        if(done<m.total)yieldSlice();break;
      }
      return {manifestId:m.id,verified:m.total,clean:true,durable:true};
    },
    async checkReadiness(module,ctx){
      const m=getManifest(module,ctx),proof={plan:m.plan,total:m.total,stream:m.stream,version:m.version},params={module};
      const ack=await query(target,'stage-verify',m.stream||m.version!==undefined?proof:{...proof,keysetDigest:archive.keysDigest(module)},params);
      if(m.stream&&ack.pending)yieldSlice();
      if(!ack.ready)throw Error('target module not verified');
      await ctx.confirmRoute();
      const a=await query(target,'stage-open',{...proof,migrationId:ctx.migrationId,generation,ready:true},params);
      return {ready:a.opened===true&&a.epoch===generation};
    }
  };
}
