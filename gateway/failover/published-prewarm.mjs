// Only a fully scanned source and already published replicas may skip copying.
// A parked prefix or an unconfirmed publication must never take this path.
function allPublished(j){
 const m=j?.manifest;
 return j?.kind==='prewarm'&&m?.after===null&&Number.isSafeInteger(m.verifiedAt)&&m.modules?.unmapped===0&&Number.isSafeInteger(j.head)&&
  /^[a-f0-9]{64}$/.test(m.digest)&&j.targets?.length>0&&j.targets.every(t=>t.published&&t.cursor===j.head);
}
export function parkVerification(j,code){
 if(!allPublished(j)||!(code==='billing_window_ended'&&['verify','verify-authority','cleanup'].includes(j.stage)||code==='quota'&&['verify-authority','cleanup'].includes(j.stage)))return false;
 for(const t of j.targets)if(['reading','verify-pin'].includes(t.status)){t.status='quota';t.error='quota';t.verificationDeniedDay=j.billingDay;}
 j.stage='cleanup-budget';j.status='partial';return true;
}
export const retryDay=j=>j.stage==='finished'?j.targets.filter(t=>t.status==='quota').map(t=>t.verificationDeniedDay??j.billingDay).sort().at(-1):j.billingDay;
export function canReverify(j){
 if(!allPublished(j)||j.status!=='partial')return false;
 if(j.stage==='cleanup-budget')return true;
 const m=j.manifest;
 return j.stage==='finished'&&j.pin?.closed&&j.pin.pruned&&j.targets.every(t=>(!t.pin||t.pin.closed&&t.pin.pruned)&&
   (t.status==='quota'&&t.error==='quota'||t.status==='verified'&&t.manifest?.digest===m.digest&&t.manifest?.rows===m.rows))&&
  j.targets.some(t=>t.status==='quota');
}
export function startReverification(j,at){
 const day=new Date(at).toISOString().slice(0,10);
 if(!canReverify(j)||!(retryDay(j)<day))throw Error('no_published_verification_to_resume');
 if(j.stage==='cleanup-budget')return {...structuredClone(j),status:'queued',stage:'cleanup',billingDay:day,updatedAt:at,failures:0};
 const next=structuredClone(j);next.status='queued';next.stage='verify-authority';next.billingDay=day;next.updatedAt=at;
 next.verificationRound=day;next.failures=0;delete next.error;delete next.result;
 for(const t of next.targets){
   // Recheck every immutable replica, including earlier successes: the source
   // might have advanced independently since the last verification round.
   t.status='verify-pin';delete t.pin;delete t.manifest;delete t.verifiedAt;delete t.error;
 }
 return next;
}
