// Each receiver advances data and its version in one transaction. A lost reply
// is resolved against that version, including after a scheduler restart.
export async function applyVersionSlice(source,target,after,head,check=()=>{}){
  const limit=Math.min(32,head-after);
  check();
  const batch=await source.readDelta({after,through:head,limit});
  if(!Number.isSafeInteger(batch.through)||batch.through<=after||batch.through>after+limit||
     !Array.isArray(batch.changes)||batch.changes.length!==batch.through-after)
    throw Error('invalid frozen journal tail');
  check();
  try{
    if(!await target.applyDelta({after,batch}))throw Error('standby version changed');
  }catch(error){
    if(await target.getCursor()!==batch.through)throw error;
  }
  return batch.through;
}

// The visible cursor stays at 'after' until every slice is present. A retry
// resumes from the receiver's private cursor, never from the sender's guess.
export async function stageVersionSlice(source,target,{key,after,through,alarm},check=()=>{}){
  check();
  const view=await target.inventory();
  if(view.cursor===through&&view.alarm===alarm)return {published:true,cursor:through};
  if(view.cursor!==after)throw Error('standby base changed');
  const id=(view.image?.startsWith('pk1.')?'pk1.':'delta-')+key;
  const plan={id,after,through,alarm};
  if(view.upload){
    if(view.upload.through>=through)throw Error('another snapshot has priority');
    await target.pagedSnapshot.abort(view.upload.id);
  }
  if(view.fork&&view.fork.id!==id){
    if(view.fork.through>through)throw Error('another delta has priority');
    await target.cancelFork(view.fork.id);
  }
  check();
  const state=await target.forkDelta({plan});
  if(!state.ready||state.published)return state;
  const batch=await source.readDelta({after:state.cursor,through,limit:Math.min(32,through-state.cursor)});
  check();
  if(!Number.isSafeInteger(batch.through)||batch.through<=state.cursor||batch.through>through||
    batch.through-state.cursor>32||batch.changes?.length!==batch.through-state.cursor)
    throw Error('invalid staged journal tail');
  return target.forkDelta({plan,delta:{after:state.cursor,batch}});
}
