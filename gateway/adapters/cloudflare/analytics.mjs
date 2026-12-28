import {quoteFailure} from '../../failover/transfer-budget.mjs';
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
const fault=(quotaReason,message,extra)=>Object.assign(Error(message),{quotaReason,...extra});
function retryDelay(value){
  if(!value)return;
  const ms=/^\d+$/.test(value)?Number(value)*1000:Date.parse(value)-Date.now();
  if(Number.isFinite(ms)&&ms>0)return ms;
}
async function readAccount({account,token,query,variables,fetcher,timeoutMs,datasets}){
  if(!/^[a-f0-9]{32}$/i.test(account) || !token) throw fault('configuration','Cloudflare account or Analytics token is missing');
  const r=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{
    Authorization:'Bearer '+token,'Content-Type':'application/json'
  },body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(timeoutMs)});
  if(!r.ok){
    const reason=[401,403].includes(r.status)?'credentials':r.status===429?'rate_limited':
      [400,404,422].includes(r.status)?'configuration':'measurement_unavailable';
    throw fault(reason,'Cloudflare Analytics HTTP '+r.status,{retryAfterMs:retryDelay(r.headers.get('retry-after'))});
  }
  const j=await r.json();
  const a=j.data?.viewer?.accounts;
  if(j.errors?.length || !Array.isArray(a) || a.length!==1){
    const messages=j.errors?.map(e=>e.message).join(' ')??'';
    const reason=/authentication|unauthori[sz]ed|forbidden|permission denied|invalid (?:api )?token|not authorized/i.test(messages)?'credentials':
      /unknown field|cannot query field|invalid query|syntax error/i.test(messages)?'configuration':'measurement_unavailable';
    const error=fault(reason,'Cloudflare Analytics unavailable',{retryAfterMs:retryDelay(r.headers.get('retry-after'))});
    // A GraphQL field error can coexist with valid sibling data. Only use
    // siblings when every error names a field of the one requested account.
    const fields=j.errors?.map(e=>e.path)??[];
    if(a?.length===1&&a[0]&&fields.length&&fields.every(path=>Array.isArray(path)&&
      path[0]==='viewer'&&path[1]==='accounts'&&path[2]===0&&datasets?.includes(path[3]))){
      return {...a[0],...Object.fromEntries(fields.map(path=>[path[3],error]))};
    }
    throw error;
  }
  return a[0];
}
export async function cloudflareSettings({account,token},{fetcher=fetch,timeoutMs=8000}={}){
  const response=await readAccount({account,token,query:settingsQuery,variables:{account},fetcher,timeoutMs});
  if(!response.settings||typeof response.settings!=='object')throw Error('Cloudflare dataset settings unavailable');
  return Object.fromEntries(quotaDatasets.map(key=>[key,response.settings[key]??null]));
}
// Keep the exact account, filters and cutoff of the aggregate. A UTC
// billing day has at most 24 distinct groups. Custom queries can supply
// their own hourlyQuery if they do not use the standard sum form.
function groupByHour(query){
  if(!/\blimit\s*:\s*1\b/.test(query)||!/\bsum\s*\{/.test(query))
    throw Error('quota dimension needs an hourlyQuery');
  return query.replace(/\blimit\s*:\s*1\b/g,'limit:25').replace(/\bsum\s*\{/g,'dimensions {datetimeHour} sum {');
}
// Use the account window, not a scriptName filter. Analytics is not the
// enforcement ledger. Reserve burn during the data lag separately.
export async function cloudflareUsage({account,token,queries=[],dimensions=[]}, {fetcher=fetch, now=Date.now, timeoutMs=8000, confirmAt}={}){
  const hourly=confirmAt!==undefined,at=hourly?confirmAt:now();
  const start=new Date(at);start.setUTCHours(0,0,0,0);
  const variables={account,start:start.toISOString(),end:new Date(at).toISOString()};
  const read=async(query,hourlyQuery,datasets)=>readAccount({account,token,variables,fetcher,timeoutMs,datasets,
    query:hourly?(hourlyQuery??groupByHour(query)):query});
  const count=(rows,field,dimension)=>{
    if(Array.isArray(rows)&&!rows.length)throw fault('empty_usage','Cloudflare returned no usage data; capacity is unknown',{dimension});
    if(!Array.isArray(rows)||(!hourly&&rows.length!==1))throw fault('invalid_usage','expected one aggregate result for a quota dimension',{dimension});
    let total=0;
    const seen=new Set();
    for(const row of rows){
      if(hourly){
        const hour=Date.parse(row?.dimensions?.datetimeHour);
        if(!Number.isFinite(hour)||hour%3600000||hour<start.getTime()||hour>=at||seen.has(hour))
          throw fault('invalid_usage','invalid Cloudflare hourly group',{dimension});
        seen.add(hour);
      }
      const value=row?.sum?.[field];
      if(!Number.isFinite(value)||value<0)throw fault('invalid_usage','invalid Cloudflare usage',{dimension});
      total+=value;
    }
    return total;
  };
  const doWrites=dimensions.some(d=>d.key==='do_writes')&&!queries.some(q=>q.key==='do_writes');
  const keys=['workers',...(doWrites?['do_writes']:[]),...queries.map(q=>q.key)];
  if(keys.some(k=>!k)||new Set(keys).size!==keys.length)throw fault('configuration','duplicate quota metric');
  // A query can supply more than one dimension. Parse each independently and
  // keep the other queries at the same cutoff, including on empty results.
  const datasets=['workersInvocationsAdaptive',...(doWrites?['durableObjectsPeriodicGroups']:[])];
  const results=await Promise.allSettled([read(usageQuery(doWrites),undefined,datasets),
    ...queries.map(q=>read(q.query,q.hourlyQuery,[q.dataset]))]);
  const used={},missing={},errors=[];
  const collect=(key,dataset,field,result)=>{
    try{
      if(result.status==='rejected')throw result.reason;
      const rows=result.value?.[dataset];
      if(rows instanceof Error)throw rows;
      used[key]=count(rows,field,key);
    }catch(error){
      const failure=quoteFailure(error);
      missing[key]=failure.reason;
      errors.push({...failure,dimension:key,message:error.message});
    }
  };
  collect('workers','workersInvocationsAdaptive','requests',results[0]);
  if(doWrites)collect('do_writes','durableObjectsPeriodicGroups','rowsWritten',results[0]);
  queries.forEach(({key,dataset,field},i)=>collect(key,dataset,field,results[i+1]));
  // Avoid a reading that straddled the daily account reset.
  if(new Date(now()).toISOString().slice(0,10)!==variables.start.slice(0,10))throw fault('window_closed','Cloudflare daily window changed during the query');
  if(errors.length){
    // Keep the strict measurement API for reservations and service admission.
    // Only diagnostics consume these partial values. Never cache a failed read.
    const fatal=errors.find(e=>e.status==='error'),failure=fatal??errors[0];
    const retryAfterMs=Math.max(...errors.map(e=>e.retryAfterMs??0));
    const partialMeasurement={pool:account,at,used,missing,
      ...(missing.workers==='empty_usage'?{probeOnEmpty:'workers'}:{})};
    throw fault(failure.reason,failure.message,{dimension:failure.dimension,partialMeasurement,
      ...(retryAfterMs?{retryAfterMs}:{})});
  }
  return {at,pool:account,used};
}

// Namespace peaks are conservative during the hour after a reclamation. In
// particular, do not count the same account allowance once per deployed Hub.
export async function cloudflareStorage({account,token},{fetcher=fetch,at=Date.now(),limit=5_000_000_000,reserve=128_000_000}={}){
  const query='query($account:string!, $start:Time!, $end:Time!) {viewer{accounts(filter:{accountTag:$account}){durableObjectsSqlStorageGroups(limit:1000,filter:{datetime_geq:$start,datetime_lt:$end}){dimensions{namespaceId} max{storedBytes}}}}}';
  const variables={account,start:new Date(at-3600000).toISOString(),end:new Date(at).toISOString()};
  const result=await readAccount({account,token,query,variables,fetcher,timeoutMs:12000});
  const rows=result.durableObjectsSqlStorageGroups;
  if(!Array.isArray(rows)||!rows.length||rows.length>=1000||rows.some(r=>!Number.isSafeInteger(r?.max?.storedBytes)||r.max.storedBytes<0))
    return {reason:'storage_unknown'};
  const used=rows.reduce((n,r)=>n+r.max.storedBytes,0);
  return {at,limit,used,reserve,free:Math.max(0,limit-used-reserve)};
}
