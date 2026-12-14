import {createModuleCutover,describeCutover,initialCutoverState} from './module-cutover.mjs';

const id=value=>typeof value==='string'&&value.length>0&&value.length<=256&&value.trim()===value;

/** One migration record owns data movement and any subsequent route publication. */
export async function createCutoverCoordinator({sourceId,targetId,store,adapter,adapterFor,publishTransport,sealStore,serviceCapacity,initialGeneration=0,onCommit=()=>{}}){
  if(!Number.isSafeInteger(initialGeneration)||initialGeneration<0||!id(sourceId)||(!adapterFor&&(!id(targetId)||sourceId===targetId||!adapter))||
     (adapterFor!==undefined&&typeof adapterFor!=='function'))
    throw Error('invalid cutover coordinator configuration');
  const initial=await store.read();
  if(initial&&((initial.initialSource??initial.sourceId)!==sourceId||
     (!adapterFor&&(initial.sourceId!==sourceId||initial.targetId!==targetId))))
    throw Error('persistent cutover node mismatch');
  const expose=record=>describeCutover(record??initialCutoverState(sourceId,targetId??null));
  const switchGeneration=({targetId:requestedTarget,migrationId,batchId,batchHead}={})=>{
    if(!id(migrationId))throw Error('cutover requires an explicit migrationId');
    if(batchId!==undefined&&(!id(batchId)||!Number.isSafeInteger(batchHead)||batchHead<0))throw Error('invalid fixed batch');
    if(requestedTarget!==undefined&&!id(requestedTarget))throw Error('invalid destination node');
    return store.runExclusive(async()=>{
      const existing=await store.read();
      const inFlight=existing&&existing.stage!=='complete'&&existing.stage!=='idle';
      const same=existing?.migrationId===migrationId;
      if(!adapterFor&&requestedTarget!==undefined&&requestedTarget!==targetId)throw Error('fixed pair destination differs');
      if(same){
        if(batchId!==undefined&&(existing.batchId!==batchId||existing.batchHead!==batchHead))throw Error('recorded batch identity differs');
        batchId=existing.batchId;batchHead=existing.batchHead;
        if(requestedTarget!==undefined&&requestedTarget!==existing.targetId)throw Error('recorded destination differs');
        if(existing.stage==='complete')return expose(existing);
      }
      if(inFlight&&!same)throw Error('another migration is already recorded');
      const retired=existing?.retiredMigrationIds??[];
      if(retired.includes(migrationId))throw Error('migration ID already completed');
      if(!adapterFor&&existing?.stage==='complete')throw Error('fixed pair cannot start another generation');
      const chosen=requestedTarget??(same?existing.targetId:targetId);
      const origin=same?existing.sourceId:existing?.stage==='complete'?existing.writer:sourceId;
      if(!id(chosen)||!id(origin)||chosen===origin)throw Error('cutover requires distinct configured nodes');
      const prior=existing?.generation??(existing?1:initialGeneration);
      const generation=same?prior:prior+1;
      if(!Number.isSafeInteger(generation))throw Error('invalid persisted migration generation');
      const retiredMigrationIds=same||existing?.stage!=='complete'?retired:[...retired,existing.migrationId];
      const selectedAdapter=adapterFor
        ? await adapterFor({sourceId:origin,targetId:chosen,migrationId,generation})
        : adapter;
      let local=same?existing:null;
      const wrapped={read:async()=>local,runExclusive:fn=>fn(),async write(next){
        const record={...next,initialSource:sourceId,generation,retiredMigrationIds};
        await store.write(record);
        local=record;
        onCommit(record);
      }};
      const machine=createModuleCutover({sourceId:origin,targetId:chosen,store:wrapped,adapter:selectedAdapter,generation,publishTransport,sealStore,serviceCapacity});
      const result=await machine.switch({migrationId,batchId,batchHead});
      return {...result,generation};
    });
  };
  return {initial,expose,switch:switchGeneration,readStatus:async()=>expose(await store.read())};
}
