import {remainingBudget} from '../../failover/transfer-budget.mjs';
// Select an actual COW journal cap (first-write before-images), not a smaller
// reservation for an unchanged pin. Always leave room for opening, reading a
// page, renewing, closing and pruning one bounded page at the quoted rates.
export async function prewarmCapacity(node,d,s){
 const quote=(operation,units)=>d.policy.quote({pool:node.accountId,nodeId:node.id,operation,units});
 const full=await quote('capture_snapshot',d.pinLimits.maxRows);
 if(!full)return {node:node.id,available:false};
 const [balance,basis]=await Promise.all([s.get('quota:'+full.scope),s.get('quota-basis:'+full.scope)]);
 const headroom=remainingBudget(full,balance,basis);
 const ops=await Promise.all([quote('pin_snapshot',2),quote('renew_snapshot',2),quote('read_snapshot_page',d.pinLimits.readUnits),quote('write_snapshot_page',66)]);
 const out={node:node.id,available:true,headroom,captureCost:full.cost,fundedCapture:null};
 if(ops.some(q=>q?.scope!==full.scope))return out;
 for(let rows=d.pinLimits.maxRows;rows>=1;rows=Math.floor(rows/2)){
   const q=rows===d.pinLimits.maxRows?full:await quote('capture_snapshot',rows);
   if(q?.scope!==full.scope)break;
   const cost={...q.cost};for(const item of [...ops,ops[1]])for(const [k,v] of Object.entries(item.cost))cost[k]=(cost[k]??0)+v;
   if(Object.entries(cost).every(([k,v])=>headroom[k]>=v)){out.fundedCapture={rows,cost:q.cost,startingCost:cost};break;}
 }
 return out;
}
