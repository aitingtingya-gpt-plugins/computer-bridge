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
