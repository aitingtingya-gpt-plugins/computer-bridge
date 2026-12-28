// Per-node Worker adapter for the portable controller. Control and application
// requests are authenticated independently; neither credential is a user credential.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve} from 'node:path';
import {pagesControlPeer} from './control-peer.mjs';
import {createBridgeStagePeer} from '../../failover/bridge-staged-worker-adapter.mjs';
import {bridgeBusinessPeer} from '../../failover/bridge-business-peer.mjs';
import {createCloudflareQuotaPolicy} from './quota-policy.mjs';

export function openNode(config,{directory,publicOrigin}){
  const pages=config.endpoint==='pages';
  if(pages&&(!config.projectName||config.origin!=='https://'+config.projectName+'.pages.dev'||config.origin===publicOrigin))throw Error('Pages adapter needs the exact project origin');
  const pool=config.accountId,cache=new Map();
  const policy=createCloudflareQuotaPolicy({nodes:[config],quota:config.accountPolicy},{
    usageTokenFor:()=>process.env[config.usageTokenEnv],
    ledger(){throw Error('the portable controller owns the quota ledger');}
  });
  function peer(epoch){
    if(!cache.has(epoch)){
      const token=process.env[config.tokenEnv];
      const options={epoch,token,originToken:process.env[config.originTokenEnv]};
      const base=pages?pagesControlPeer({projectName:config.projectName,controlOrigin:config.origin,publicOrigin,...options}):
        createBridgeStagePeer({origin:config.origin,...options});
      if(pages)base.route.headers['x-bridge-pilot-node']=config.id;
      cache.set(epoch,{...base,businessReplica:(id,pool)=>bridgeBusinessPeer({origin:config.origin,epoch,id,pool,token})});
    }
    return cache.get(epoch);
  }
  return {pool,dimensions:policy.dimensions(config),peer,billingWindow:at=>new Date(at).toISOString().slice(0,10),
    async deploy(generation){
      if(config.provision)await promisify(execFile)(resolve(directory,config.provision),[config.id,String(generation)]);
      // A dedicated managed Worker maps each generation to its own named DO.
      const next=peer(generation);
      if(pages){
        const response=await fetch(new URL('/__bridge_origin_mode',config.origin),{headers:next.route.headers,
          cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw Error('protected Pages origin mode unavailable');
        const actual=await response.json();
        if(actual.targetId!==config.id||actual.mode!=='managed-epochs')throw Error('wrong Pages deployment');
      }
      const state=await next.status();
      if(state.epoch!==generation&&!(state.epoch===-1&&state.phase==='standby'))throw Error('unexpected Worker generation');
      return state;
    },
    async availability(generation){try{return (await peer(generation).status()).phase==='active';}catch(e){return e.status===503||e.cause?.code==='ECONNREFUSED'?false:'unknown';}},
    storage:()=>policy.storage(config.id),
    measure:(_node,options)=>policy.measure(config,options),verdict:(sample,status)=>policy.quotaVerdict({dimensions:policy.dimensions(config)},sample,status),
    quote:request=>policy.quote(request),quoteResult:request=>policy.quoteResult(request)
  };
}
