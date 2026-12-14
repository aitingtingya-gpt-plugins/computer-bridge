import {createHash} from 'node:crypto';
import type {MigrationModule} from '../src/migration-admission';
import type {ComputerHubCore} from '../src/hub';
import {boundedSnapshotList,snapshotPageLimits} from './paged-replica-snapshot';
import type {KeyStore,Store} from '../src/runtime';
import type {StagedManifest} from './staged-admission';
import {bridgeRecordOwner} from './bridge-snapshot-partition.mjs';
import {oauthStoragePrefix} from './bridge-oauth-store';
import {checkReadinessPage,type ReadinessCursor} from './paged-readiness';

export type ModuleProof={after?:string;digest:string;total:number;values?:string;inventoryDone?:boolean;semantic?:ReadinessCursor};
const zero='0'.repeat(64);
// Resident inventory runs before Accounts unlocks the signed application.
// Only the later semantic readiness operation is allowed to ask for its core.
export async function checkModuleSlice(check:{inventoryOnly:true}|{core:ComputerHubCore},store:KeyStore,name:MigrationModule,manifest:StagedManifest,
  cursor?:ModuleProof):Promise<{done:false,next:ModuleProof}|{done:true,checked:number}>{
  if(!manifest.stream)throw Error('stream manifest is required');
  const c=cursor??{digest:zero,total:0};
  if(!c.inventoryDone){
    const scan=(tx:KeyStore)=>boundedSnapshotList(tx,{prefix:'',startAfter:c.after,limit:snapshotPageLimits.rows});
    const rows='transaction' in store?await (store as Store).transaction(scan):await scan(store);
    let {digest,total,after}=c;let values=c.values??zero;
    for(const [key,value] of rows){
      after=key;
      const oauth=key.startsWith(oauthStoragePrefix),owner=oauth?'accounts':bridgeRecordOwner({kind:'hub',key,value});
      if(!owner&&!['__bridge_replication:','__bridge_snapshot_pages:','__bridge_stage:'].some(prefix=>key.startsWith(prefix))&&
        !['runtime:source-writer-fence','runtime:node-staged-gateway','__bridge_failover_gate_v1'].includes(key))
        throw Error('unclassified business key at target');
      if(owner===name||owner==='shared-runtime'&&name==='remote'&&key!=='runtime:alarm'){
        digest=createHash('sha256').update(digest+'\n'+JSON.stringify(oauth?['oauth',key.slice(oauthStoragePrefix.length)]:['hub',key])).digest('hex');total++;
        if(manifest.stream.resident)values=createHash('sha256').update(values+'\n'+JSON.stringify([key,value])).digest('hex');
      }
    }
    const inventoryDone=rows.size<snapshotPageLimits.rows;
    if(inventoryDone&&(digest!==manifest.stream.keys||total!==manifest.total||manifest.stream.resident&&values!==manifest.stream.resident.valueDigest))throw Error('sealed module inventory differs at target');
    return {done:false,next:{after,digest,total,inventoryDone,...(manifest.stream.resident?{values}:{})}};
  }
  if('inventoryOnly' in check)return {done:true,checked:c.total};
  const e=await checkReadinessPage(check.core,store,name,c.semantic);
  return e.done?{done:true,checked:e.checked}:{done:false,next:{...c,semantic:e.cursor}};
}
