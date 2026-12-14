// Used inside the coordinator's single SQLite writer lease. The date row is
// the receipt; 'current' and 'queued' are pointers saved in the same transaction.
const currentKey='daily:current',queueKey='daily:queued';
const ongoing=j=>!!j&&['syncing','retrying','queued'].includes(j.status);
const row=(j,key)=>({...j,windowKey:key,replicationWindow:j.windowKey});
const unpack=r=>r&&({...r,windowKey:r.replicationWindow});
export const readDailyJob=async p=>unpack(await p.read(currentKey));
export const saveDailyJob=(p,j)=>p.writeBatch([row(j,currentKey),row(j,j.id)]);
export async function selectDailyJob(p,calendar,event){
  const current=await readDailyJob(p);
  let queued=unpack(await p.read(queueKey));
  if(queued?.status!=='queued')queued=null;
  const writes=[];
  if(event){
    const at=event.scheduledAt,date=calendar.batchDate?.(at)??new Date(at).toISOString().slice(0,10),id='daily:'+date;
    if(!await p.read(id)){
      const windowKey=calendar.windowKey(at);
      const incoming={id,copyProtocol:'version-1',kind:'daily',at,windowKey,billingDay:calendar.billingWindow?.(at)??windowKey,status:'queued',stage:'initialize'};
      if(current&&id<=current.id||queued&&id<=queued.id)writes.push(row({...incoming,status:'superseded'},id));
      else{
        if(queued)writes.push(row({...queued,status:'superseded'},queued.id));
        queued=incoming;writes.push(row(queued,queueKey),row(queued,id));
      }
    }
  }
  let chosen=current;
  if(!ongoing(current)&&queued){
    chosen={...queued,status:'syncing'};writes.push({windowKey:queueKey,status:'empty'},row(chosen,currentKey),row(chosen,chosen.id));
  }
  if(writes.length)await p.writeBatch(writes);
  return chosen;
}
