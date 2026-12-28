export function peerHttpError(response,message,code){
  const error=Object.assign(Error(message),{status:response.status,code});
  const wait=response.headers.get('Retry-After');
  if(wait){
    const ms=/^\d+$/.test(wait)?Number(wait)*1000:Date.parse(wait)-Date.now();
    if(Number.isFinite(ms)&&ms>0)error.retryAfterMs=ms;
  }
  return error;
}

// Fetch-only transport; snapshots cross one page at a time.
export function bridgeBusinessPeer({origin,token,stageToken=token,epoch,id,pool,prefix='/__bridge_failover/',fetcher=fetch,deadlineMs=10000}){
  const url=new URL(origin);
  const node=prefix==='/internal-runtime/';
  if(!node&&prefix!=='/__bridge_failover/')throw Error('invalid business peer prefix');
  const local=node&&/^http:\/\/127\.0\.0\.1(?::[0-9]+)?\/?$/.test(origin);
  if((!local&&url.protocol!=='https:')||url.username||url.password||url.pathname!=='/'||url.search||url.hash)
    throw Error('business peer must be a pinned HTTPS origin or permitted loopback');
  if(!Number.isSafeInteger(epoch)||epoch<0||epoch>99999999999999||
    typeof token!=='string'||!token||/\s/.test(token)||
    typeof id!=='string'||!id||typeof pool!=='string'||!pool||
    !Number.isSafeInteger(deadlineMs)||deadlineMs<1||deadlineMs>120000)
    throw Error('invalid business peer configuration');

  async function request(action,body,auth=token){
    const remote=new URL(prefix+action,url);
    remote.searchParams.set('epoch',String(epoch));
    const hasBody=body!==undefined;
    const response=await fetcher(remote.toString(),{
      method:hasBody?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(deadlineMs),
      headers:{Authorization:'Bearer '+auth,...(hasBody?{'Content-Type':'application/json'}:{})},
      ...(hasBody?{body:JSON.stringify(body)}:{}),
    });
    if(response.ok)return response.json();
    const payload=await response.json().catch(()=>null);
    throw peerHttpError(response,'business peer '+action+' failed: HTTP '+response.status,payload?.error);
  }

  const send=(action,value={})=>request('business-'+action,value);
  return {
    id,pool,epoch,
    inventory:()=>send('storage-inventory'),pruneRetired:x=>send('storage-prune',x),releaseReplica:x=>send('storage-release',x),
    retireParked:x=>send('retire-parked',x),forkDelta:x=>send('fork',x),cancelFork:id=>send('fork-cancel',{id}),
    syncStatus:()=>request(node?'stage-status':'status',undefined,stageToken),
    syncPause:batchId=>request(node?'stage-sync-pause':'sync-pause',{batchId},stageToken),
    syncResume:batchId=>request(node?'stage-sync-resume':'sync-resume',{batchId},stageToken),
    ...(!node?{status:()=>request('status')}:{}),
    getVersion:()=>send('version'),sealAlarm:x=>send('seal-alarm',x),getBounds:()=>send('bounds'),
    getCursor:async()=>{
      const {cursor}=await send('cursor');
      if(cursor!==null&&(!Number.isSafeInteger(cursor)||cursor<0))
        throw Error('invalid business peer cursor');
      return cursor;
    },
    readSnapshot:value=>send('snapshot',value),
    readDelta:value=>send('delta',value),
    readSnapshotPage:value=>send('snapshot-page',value),readManifestSlice:x=>send('manifest-slice',x),
    snapshotPin:{
      pin:value=>send('snapshot-pin',value),
      page:value=>send('snapshot-pinned-page',value),
      close:id=>send('snapshot-unpin',{id}),
      prune:id=>send('snapshot-cow-prune',{id}),
    },
    pagedSnapshot:{
      begin:value=>send('snapshot-begin',value),
      append:value=>send('snapshot-append',value),
      publish:value=>send('snapshot-publish',value),
      abort:id=>send('snapshot-abort',{id}),
      park:descriptor=>send('snapshot-park',descriptor),
      prune:id=>send('snapshot-prune',{id}),
      status:()=>send('snapshot-status'),
    },
    replaceSnapshot:async value=>(await send('replace',value)).committed===true,
    applyDelta:async value=>(await send('apply',value)).committed===true,
  };
}
