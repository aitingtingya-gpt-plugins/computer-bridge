/** Classifies portable records conservatively. Unmapped records block a
 * production staged import; callers must not silently discard them. */
const referenceOwners={u:'accounts',c:'devices',t:'chat',m:'chat',a:'chat',s:'remote',o:'remote',x:'remote',f:'remote',v:'remote',k:'remote',g:'remote'};
export const clusterSessionSignerRecord='cluster:sealed-session-signer:v1';
const refKind=x=>typeof x==='string'?/^(?:reference:|sequence:)?([a-z])(?:[1-9][0-9]*)?$/.exec(x)?.[1]:null;
export function bridgeRecordOwner(record,overrides={}){
  if(record?.kind==='alarm')return 'shared-runtime';
  if(record?.kind==='oauth')return 'accounts';
  if(record?.kind==='attachment')return 'chat';
  if(record?.kind!=='hub'||typeof record.key!=='string'||!record.key)return null;
  const {key,value}=record;
  const override=Object.hasOwn(overrides,key)?overrides[key]:null;
  if(override)return ['accounts','devices','chat','remote','shared-runtime'].includes(override)?override:null;
  if(key==='runtime:deadlines'||key==='runtime:alarm')return 'shared-runtime';
  if(key.startsWith('reference-index:'))return referenceOwners[refKind(value)]??null;
  if(key==='sequence:chat-subscription'||/^sequence:channel-seq:t[1-9]\d*$/.test(key))return 'chat';
  if(key.startsWith('reference:')||key.startsWith('sequence:'))return referenceOwners[refKind(key)]??null;
  if(/^(account:|account-name:|account-grant:|fs-epoch:)/.test(key)||key==='auth:password'||key===clusterSessionSignerRecord)return 'accounts';
  if(/^(device:|pair:|code:|update-job:|update-active:|bootstrap-asset:|updates:)/.test(key)||key==='update-sequence')return 'devices';
  if(/^chat[-:]/.test(key))return 'chat';
  if(/^(workspace:|request:|request-key:|owned:|command-approval:|command-form:|approval-unassigned:|human:|human-terminal:|human-file-worker:|file-transfer:|file-transfer-index:|download:|guidance:)/.test(key)||key==='modules:disabled'||key==='approval-unassigned-index:v1')return 'remote';
  return null;
}
export async function partitionBridgeRecords(source,{overrides}={}){
  const buckets={accounts:[],devices:[],chat:[],remote:[],'shared-runtime':[]};
  const seen=new Set();
  for await(const row of source){
    const owner=bridgeRecordOwner(row,overrides);
    if(!owner)throw Error('snapshot contains an unmapped record; staged import is not safe');
    const id=row.kind==='alarm'?'alarm':row.kind==='attachment'
      ?JSON.stringify([row.kind,row.chat,row.id,row.index]):JSON.stringify([row.kind,row.key]);
    if(seen.has(id))throw Error('snapshot contains a duplicate record');
    seen.add(id);buckets[owner].push(row);
  }
  return buckets;
}
