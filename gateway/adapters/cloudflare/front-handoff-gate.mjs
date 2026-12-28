import {publishedCopies} from '../../failover/version-receipt.mjs';
import {readFrontCanary,writerMatches} from './front-canary.mjs';
export const armKey='controller:front-handoff';
const pending=j=>j&&['queued','retrying','syncing'].includes(j.status);
export function frontHandoffGate({s,d,env}){
  const cfg=d.controller,required=cfg?.requireArm===true;
  const settings=typeof env.CLUSTER_CONFIG==='string'?JSON.parse(env.CLUSTER_CONFIG):env.CLUSTER_CONFIG;
  const expected={targetId:cfg.sourceId,generation:cfg.initialGeneration,migrationId:cfg.initialMigrationId,phase:'active'};
  const status=async()=>({required,...await s.get(armKey)});
  const ready=async tx=>!required||(await tx.get(armKey))?.state==='armed';
  async function update(action,id){
    if(!required||!/^[-_a-zA-Z0-9]{1,96}$/.test(id??'')||!cfg.frontProject)throw Error('explicit initial handoff configuration required');
    const prior=await s.get(armKey);
    if(prior?.id===id&&((action==='arm'&&prior.state==='armed')||(action==='rollback'&&prior.state==='rolled_back')))return prior;
    const current=await d.nodeIdentity(expected.targetId,expected.generation);
    if(!writerMatches(current,expected))throw Error('original writer is not active');
    let attestation;
    if(action==='arm'){
      const proof=await readFrontCanary({origin:settings.publicOrigin,front:'https://'+cfg.frontProject+'.pages.dev',publicOrigin:settings.publicOrigin,key:env.ROUTE_READ_TOKEN});
      if(proof.state!=='observed'||!writerMatches(proof.writer,expected)||!writerMatches(proof.pointer,expected))throw Error('public hostname did not reach the verified fixed front and active writer');
      attestation=proof;
    }
    return s.transaction(async tx=>{
      const t=await tx.get(armKey),pointer=await tx.get('controller:route'),job=await tx.get('job');
      if(!writerMatches(pointer,expected)||await tx.get('controller:intent')||pending(job)&&job.kind!=='prewarm')throw Error('controller has active business transition');
      if(action!=='rollback'&&cfg.initialPrewarmId){
        const warm=await tx.get('history:'+cfg.initialPrewarmId)??job,baseline=warm?.result,src=baseline?.sourceManifest;
        if(warm?.kind!=='prewarm'||warm.id!==cfg.initialPrewarmId||warm.status!=='complete'||baseline.source!==cfg.sourceId||
          baseline.generation!==cfg.initialGeneration||!publishedCopies(baseline,d.nodes.filter(n=>n.id!==cfg.sourceId).map(n=>n.id))&&(!src||src.modules?.unmapped!==0||!src.oauth||
          baseline.targets?.length!==1||!d.nodes.filter(n=>n.id!==cfg.sourceId).some(n=>baseline.targets.some(t=>t.id===n.id&&t.state==='verified'&&
            t.cursor===baseline.through&&t.manifest?.digest===src.digest&&t.manifest.bytes===src.bytes&&t.manifest.rows===src.rows))))
          throw Error('initial standby content evidence missing in original controller');
      }
      if(action==='begin'){
        if(t?.id===id&&t.state==='held')return t;
        if(t&&!(t.state==='rolled_back'&&t.id!==id))throw Error('different or completed handoff');
        const saved={id,state:'held',writer:expected,startedAt:Date.now()};await tx.put(armKey,saved);return saved;
      }
      if(t?.id!==id||t?.state!=='held')throw Error('this handoff does not own the hold');
      const next={...t,state:action==='arm'?'armed':'rolled_back',finishedAt:Date.now(),...(attestation?{attestation}:{})};
      await tx.put(armKey,next);if(action==='arm')await tx.setAlarm(Date.now()+100);return next;
    });
  }
  return {status,ready,update};
}
