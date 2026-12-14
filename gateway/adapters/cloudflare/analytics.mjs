const endpoint='https://api.cloudflare.com/client/v4/graphql';
const usageQuery=doWrites=>`query($account:string!, $start:Time!, $end:Time!) {
  viewer {accounts(filter:{accountTag:$account}) {
    workersInvocationsAdaptive(limit:1,filter:{datetime_geq:$start,datetime_lt:$end}) {sum {requests}}
    ${doWrites?'durableObjectsPeriodicGroups(limit:1,filter:{datetime_geq:$start,datetime_lt:$end}) {sum {rowsWritten}}':''}
  }}
}`;
const quotaDatasets=[
  'workersInvocationsAdaptive','durableObjectsInvocationsAdaptiveGroups',
  'durableObjectsPeriodicGroups','durableObjectsStorageGroups','kvOperationsAdaptiveGroups'
];
const settingsQuery=`query($account:string!) {
  viewer {accounts(filter:{accountTag:$account}) {
    settings {${quotaDatasets.map(n=>n+' {enabled availableFields maxDuration}').join(' ')}}
  }}
}`;
async function readAccount({account,token,query,variables,fetcher,timeoutMs}){
  if(!/^[a-f0-9]{32}$/i.test(account) || !token) throw Error('Cloudflare account or Analytics token is missing');
  const r=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{
    Authorization:'Bearer '+token,'Content-Type':'application/json'
  },body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(timeoutMs)});
  if(!r.ok)throw Error('Cloudflare Analytics HTTP '+r.status);
  const j=await r.json();
  const a=j.data?.viewer?.accounts;
  if(j.errors?.length || !Array.isArray(a) || a.length!==1)throw Error('Cloudflare Analytics unavailable');
  return a[0];
}
export async function cloudflareSettings({account,token},{fetcher=fetch,timeoutMs=8000}={}){
  const response=await readAccount({account,token,query:settingsQuery,variables:{account},fetcher,timeoutMs});
  if(!response.settings||typeof response.settings!=='object')throw Error('Cloudflare dataset settings unavailable');
  return Object.fromEntries(quotaDatasets.map(key=>[key,response.settings[key]??null]));
}
// Use the account window, not a scriptName filter. Analytics is not the
// enforcement ledger. Reserve burn during the data lag separately.
export async function cloudflareUsage({account,token,queries=[],dimensions=[]}, {fetcher=fetch, now=Date.now, timeoutMs=8000}={}){
  const at=now();
  const start=new Date(at);start.setUTCHours(0,0,0,0);
  const variables={account,start:start.toISOString(),end:new Date(at).toISOString()};
  const read=query=>readAccount({account,token,query,variables,fetcher,timeoutMs});
  const count=(rows,field)=>{
    if(Array.isArray(rows)&&!rows.length)throw Error('Cloudflare returned no usage data; capacity is unknown');
    if(!Array.isArray(rows)||rows.length!==1)throw Error('expected one aggregate result for a quota dimension');
    const n=rows[0]?.sum?.[field];
    if(!Number.isFinite(n)||n<0)throw Error('invalid Cloudflare usage');
    return n;
  };
  const doWrites=dimensions.some(d=>d.key==='do_writes')&&!queries.some(q=>q.key==='do_writes');
  const base=await read(usageQuery(doWrites));
  const used={workers:count(base.workersInvocationsAdaptive,'requests')};
  if(doWrites)used.do_writes=count(base.durableObjectsPeriodicGroups,'rowsWritten');
  for(const {key,query,dataset,field} of queries){
    if(!key||Object.hasOwn(used,key))throw Error('duplicate quota metric');
    const a=await read(query);
    used[key]=count(a[dataset],field);
  }
  // Avoid a reading that straddled the daily account reset.
  if(new Date(now()).toISOString().slice(0,10)!==variables.start.slice(0,10))throw Error('Cloudflare daily window changed during the query');
  return {at,pool:account,used};
}
