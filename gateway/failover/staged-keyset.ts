import {sha256} from '@noble/hashes/sha2.js';
import type {KeyStore} from '../src/runtime';
import type {MigrationModule} from '../src/migration-admission';
import {bridgeRecordOwner} from './bridge-snapshot-partition.mjs';
import {oauthStoragePrefix} from './bridge-oauth-store';

export async function assertStagedKeyset(store:KeyStore,module:MigrationModule,expected:string|undefined){
  if(!expected||!/^[a-f0-9]{64}$/.test(expected))throw Error('missing sealed module inventory');
  const keys:string[]=[];
  let startAfter:string|undefined;
  for(;;){
    const rows=await store.list({prefix:'',startAfter,limit:128});
    for(const [key,value] of rows){
      if(key.startsWith(oauthStoragePrefix)){
        if(module==='accounts')keys.push('oauth:'+key.slice(oauthStoragePrefix.length));
      }else{
        const owner=bridgeRecordOwner({kind:'hub',key,value});
        if(owner===module||owner==='shared-runtime'&&module==='remote'&&key!=='runtime:alarm')keys.push('hub:'+key);
        else if(!owner&&!['__bridge_replication:','__bridge_snapshot_pages:','__bridge_stage:'].some(prefix=>key.startsWith(prefix))&&
          !['runtime:source-writer-fence','runtime:node-staged-gateway','__bridge_failover_gate_v1'].includes(key))
          throw Error('unclassified business key at target');
      }
    }
    if(rows.size<128)break;
    startAfter=[...rows.keys()].at(-1);
  }
  const digest=[...sha256(new TextEncoder().encode(JSON.stringify(keys.sort())))].map(b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==expected)throw Error('sealed module inventory differs at target');
}
