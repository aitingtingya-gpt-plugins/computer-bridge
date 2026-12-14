import {workerPeer} from './worker-peer.mjs';
// Existing deployments can keep the original export; the controller itself
// has no Worker transport dependency and is also used by plain Node peers.
export {createBridgeStagedAdapter as createBridgeStagedWorkerAdapter} from './bridge-staged-adapter.mjs';

const json=value=>Buffer.from(JSON.stringify(value));
export function createBridgeStagePeer({origin,epoch,token,originToken,deadlineMs=15000,fetcher=fetch}){
  const legacy=workerPeer({origin,epoch,token,originToken,deadlineMs,fetcher});
  const base=new URL(origin);
  const staged=async(action,body,query={})=>{
    const url=new URL('/__bridge_failover/stage-'+action,base);
    url.search=new URLSearchParams({epoch,...query});
    const r=await fetcher(url,{method:'POST',body:Buffer.isBuffer(body)?body:json(body),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(deadlineMs),redirect:'error'});
    const evidence=await r.json();
    if(!r.ok){const e=Error('Bridge '+action+' rejected (HTTP '+r.status+')');e.status=r.status;e.code=evidence.error;throw e;}
    return evidence;
  };
  return {...legacy,epoch,staged};
}
