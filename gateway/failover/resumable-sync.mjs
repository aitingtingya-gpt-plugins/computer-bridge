import {stageVersionSlice} from './version-delta.mjs';
import {createHash} from 'node:crypto';
import {runScheduledReplication} from './scheduled-sync.mjs';
import {transferPagedSnapshot,pinnedSnapshotReadUnits} from './transfer-paged-snapshot.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const keyFor=(...parts)=>hash(JSON.stringify(parts));

// One restartable slice of a replication job. The owner persists the job between slices.
export async function advanceReplicaSync(j,deps){
    const {authority,peers,quota,reserveTransfer,pinLimits}=deps;
    const current=await authority.read();
    if(!current?.id||current.migrating)throw Error('writer is switching');
    if(j.source&&(current.id!==j.source||current.generation!==j.generation)){
      j.status='writer_changed';return;
    }
    j.source=current.id;j.generation=current.generation;
    const {source,replicas}=await peers(current);
    const charge=(peer,operation,units,more={})=>quota.reserve({windowKey:j.windowKey,nodeId:peer.id,pool:peer.pool,operation,units,...more});
    const requireCharge=async(...args)=>{if(!await charge(...args))throw Error('insufficient sync quota: '+args[1]);};
    const bounds=async()=>{
      await requireCharge(source,'bounds',1);
      const result=await source.getBounds();
      if(!Number.isSafeInteger(result.head)||!Number.isSafeInteger(result.retainedAfter)||result.retainedAfter<0||result.head<result.retainedAfter)
        throw Error('invalid source bounds');
      return result;
    };
    if(j.stage==='initialize'){
      const b=await bounds();j.head=b.head;j.retainedAfter=b.retainedAfter;j.targets=[];
      let recipients=replicas;
      if(deps.backups){
        const target=await deps.backups.choose(j,source,replicas,deps.reserveTransferResult);
        if(!target)return;
        recipients=[target];
        const v=await source.getVersion();
        if(v.cursor<j.head)throw Error('manual copy head changed');
        j.head=v.cursor;j.manifest={alarm:v.alarm};
      }
      for(const peer of recipients){
        await requireCharge(peer,'cursor',1);j.targets.push({id:peer.id,cursor:await peer.getCursor()});
      }
      if(j.targets.some(t=>t.cursor>j.head))throw Error('standby ahead of origin');
      if(j.targets.some(t=>t.cursor===null||t.cursor<b.retainedAfter)){
        const id='p-'+keyFor(pinLimits.lineage,source.id,j.pinWindow??j.windowKey,'current');
        await requireCharge(source,'capture_snapshot',pinLimits.maxRows,{reservationId:'cow-capture:'+id});
        await requireCharge(source,'pin_snapshot',2);
        const p=await source.snapshotPin.pin({id,maxRows:pinLimits.maxRows,maxBytes:pinLimits.maxBytes,expiresAt:Date.now()+pinLimits.ttlMs});
        if(p.id!==id||!Number.isSafeInteger(p.through)||p.through<0)throw Error('invalid pinned source');
        j.pin={id,head:p.through,alarm:p.alarm,expiresAt:p.expiresAt};
        if(j.head<p.through)j.head=p.through;
        if(deps.backups)j.manifest={alarm:p.alarm};
      }
      j.stage='copy';return;
    }
    const t=(j.pin&&j.targets.find(t=>t.cursor===null||t.cursor<j.retainedAfter&&t.cursor<j.pin.head))??j.targets.find(t=>t.cursor===null||t.cursor<j.head);
    if(!t){
      if(j.pin){
        if(!j.pin.closed){
          await requireCharge(source,'renew_snapshot',2);await source.snapshotPin.close(j.pin.id);
          j.pin.closed=true;return;
        }
        if(!((await source.snapshotPin.prune(j.pin.id)).done))return;
        delete j.pin;
      }
      if(deps.backups){
        const peer=replicas.find(p=>p.id===j.targets[0].id);
        await peer.sealAlarm({through:j.head,alarm:j.manifest.alarm});
        await deps.backups.publish(j,peer);
        j.targets[0].status='verified';
      }
      j.stage='verified';j.status='complete';return;
    }
    const target=replicas.find(p=>p.id===t.id);
    if(!target)throw Error('replica not configured');
    await requireCharge(target,'cursor',1);
    t.cursor=await target.getCursor();
    if(t.cursor!==null&&t.cursor>j.head)throw Error('manual job superseded');
    if(t.cursor===j.head)return;
    if(!t.reserved){
      if(!await reserveTransfer({windowKey:j.windowKey,head:j.head,from:source.id,to:target.id,sourcePool:source.pool,targetPool:target.pool,cursor:t.cursor,reservationId:'manual-transfer:'+j.id+':'+target.id+':'+j.head}))
        throw Error('insufficient transfer quota');
      t.reserved=true;
    }
    if(j.pin&&(t.cursor===null||t.cursor<j.retainedAfter&&t.cursor<j.pin.head)){
      const p=j.pin;
      if(p.expiresAt-Date.now()<Math.max(1000,pinLimits.ttlMs/3)){
        await requireCharge(source,'renew_snapshot',2);
        const ack=await source.snapshotPin.pin({id:p.id,through:p.head,maxRows:pinLimits.maxRows,maxBytes:pinLimits.maxBytes,expiresAt:Date.now()+pinLimits.ttlMs});
        p.expiresAt=ack.expiresAt;
      }
      const id='r-'+keyFor(pinLimits.lineage,target.id,p.head,j.id);
      if(deps.backups&&!t.checkpoint){
        const {fork}=await target.inventory();
        if(fork&&fork.through<=j.head)await target.cancelFork(fork.id);
      }
      const wrap=(name,op,units)=>async v=>{await requireCharge(target,op,typeof units==='function'?units(v):units);return target.pagedSnapshot[name](v);};
      const res=await transferPagedSnapshot({
        source:{readSnapshotPage:async x=>{
          await requireCharge(source,'read_snapshot_page',pinnedSnapshotReadUnits);
          const page=await source.snapshotPin.page({...x,id:p.id});
          if(!Number.isInteger(page.readUnits)||page.readUnits<1||page.readUnits>pinnedSnapshotReadUnits)throw Error('unbounded snapshot read');
          return page;
        }},
        target:{begin:wrap('begin','begin_snapshot',2),status:wrap('status','snapshot_status',1),
          abort:wrap('abort','abort_snapshot',2),append:wrap('append','write_snapshot_page',v=>JSON.parse(v.body).length+2),
          publish:wrap('publish','publish_snapshot',5)},
        id,after:t.cursor,through:p.head,restartStale:true,pageLimit:6,checkpoint:t.checkpoint,pinAlarm:p.alarm,
      });
      t.pages=res.pages;t.rows=res.rows;t.checkpoint=res.checkpoint??null;
      if(!res.pending)t.cursor=res.cursor;
      return;
    }
    if(t.cursor===null)throw Error('missing source image');
    const b=await bounds();
    if(t.cursor<b.retainedAfter){
      // A long-running initial seed may fall outside retention. Never apply a gap.
      if(j.pin){await source.snapshotPin.close(j.pin.id);delete j.pin;}
      j.stage='initialize';j.pinWindow=j.windowKey+':reset:'+b.head;return;
    }
    if(deps.backups){
      const s=await stageVersionSlice(source,target,{key:keyFor(j.id,j.generation,j.head,t.id),
        after:t.cursor,through:j.head,alarm:j.manifest.alarm});
      t.stagedCursor=s.cursor;
      if(s.published)t.cursor=s.cursor;
      return;
    }
    const through=Math.min(j.head,t.cursor+8);
    const r=await runScheduledReplication({calendar:{windowKey:()=>j.windowKey},now:j.at,quota,
      source:{...source,getBounds:async()=>({...b,head:through})},replicas:[{...target,getCursor:async()=>t.cursor}],batchSize:8});
    if(r.status!=='complete'||r.replicas[0]?.cursor!==through)
      throw Error('delta sync: '+(r.replicas[0]?.status??r.status)+' '+(r.replicas[0]?.stage??''));
    t.cursor=through;
  }
