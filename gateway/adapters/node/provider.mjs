import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {resolve} from 'node:path';
import {createNodeStagePeer} from '../../failover/node-stage-peer.mjs';

// A managed Node/Linux service has an explicitly unmetered infrastructure pool.
// An operator with a metered VM supplies their own quota methods in a wrapper.
export function openNode(config,{directory}){
  const pool=config.pool??config.id, peers=new Map();
  function peer(generation){
    if(!peers.has(generation)){
      const endpoint=config.generations[generation];
      if(!endpoint)throw Error('no Node endpoint for '+config.id+' generation '+generation);
      peers.set(generation,createNodeStagePeer({origin:endpoint.origin,epoch:generation,
        token:process.env[config.tokenEnv],businessToken:process.env[config.businessTokenEnv??config.tokenEnv]}));
    }
    return peers.get(generation);
  }
  return {pool,dimensions:[],peer,billingWindow:()=>'unmetered',
    async deploy(generation){
      if(config.provision)await promisify(execFile)(resolve(directory,config.provision),[config.id,String(generation)]);
      const state=await peer(generation).status();
      if(state.epoch!==generation)throw Error('wrong Node generation');
      return state;
    },
    async availability(generation){try{return (await peer(generation).status()).epoch===generation;}catch(e){return e.status===503||e.cause?.code==='ECONNREFUSED'?false:'unknown';}},
    measure:()=>({pool,at:Date.now(),used:{}}),verdict:()=>({known:true,due:false,accepts:true}),
    quote:request=>({scope:JSON.stringify(['unmetered',pool]),budget:{},cost:{},request})
  };
}
