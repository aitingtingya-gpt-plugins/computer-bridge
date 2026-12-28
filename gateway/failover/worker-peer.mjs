import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const digest=b=>createHash('sha256').update(b).digest('hex');

export function workerPeer({origin,token,originToken,epoch,fetcher=fetch,deadlineMs=10000}){
  const url=new URL(origin);
  if(url.protocol!=='https:' && !(url.protocol==='http:'&&url.hostname==='127.0.0.1'))throw Error('Worker migration requires TLS outside loopback');
  if(!/^(0|[1-9]\d{0,13})$/.test(String(epoch))||!token||!originToken||token===originToken)throw Error('invalid Worker migration configuration');
  async function request(action,{method='POST',query={},body}={}){
    const remote=new URL('/__bridge_failover/'+action,url);
    remote.search=new URLSearchParams({epoch,...query});
    const response=await fetcher(remote.toString(),{method,redirect:'error',body,
      headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
      signal:AbortSignal.timeout(deadlineMs)});
    const j=await response.json();
    if(response.ok)return j;
    const ex=new Error('Worker migration '+action+' failed: HTTP '+response.status);
    ex.status=response.status;
    ex.code=j?.error;
    throw ex;
  }
  async function freeze(){
    const end=Date.now()+deadlineMs;
    do{
      try{
        const f=await request('freeze');
        if(!f.frozen||f.epoch!==epoch)throw Error('source freeze not confirmed');
        return f.alarm;
      }catch(e){
        if(e.status!==409||e.code!=='draining_busy')throw e;
        await delay(50);
      }
    }while(Date.now()<end);
    throw Error('source did not drain');
  }
  const pages=type=>async function*(){
    const known=new Set();
    let cursor;
    do{
      const page=await request(type,{method:'GET',query:cursor?{cursor}:{}});
      if(!Array.isArray(page.items)||!(page.cursor===null||typeof page.cursor==='string'&&page.cursor.length>0)||
        (page.cursor&&known.has(page.cursor)))throw Error('invalid Worker export pagination');
      if(page.cursor)known.add(page.cursor);
      for(const row of page.items){
        if(row?.type!==type||typeof row.key!=='string')throw Error('invalid Worker export row');
        yield row;
      }
      cursor=page.cursor;
    }while(cursor);
  };
  async function stage(rows,alarm,{authorizeImport}={}){
    const staging=await mkdtemp(join(tmpdir(),'bridge-worker-handoff-'));
    try{
      const plan=[];
      const batchBytes=[];
      let hubRows=0,oauthKeys=0;
      let batch=[];
      const flush=async()=>{
        if(!batch.length)return;
        const body=Buffer.from(JSON.stringify(batch));
        if(body.length>8*1024*1024||plan.length>=1000)throw Error('pilot migration window too large');
        await writeFile(join(staging,String(plan.length)),body,{mode:0o600,flag:'wx'});
        plan.push(digest(body));batchBytes.push(body.length);batch=[];
      };
      for await(const row of rows){
        if(row.type==='hub')hubRows++;
        else if(row.type==='oauth')oauthKeys++;
        else throw Error('invalid snapshot row type');
        batch.push(row);
        if(batch.length===20)await flush();
      }
      await flush();
      // Complete the manifest and evaluate the destination budget before the first
      // control request to the destination. The hook receives no records or credential data.
      await authorizeImport?.({hubRows,oauthKeys,batchBytes});
      const {next:cursor}=await request('begin',{body:JSON.stringify({plan,alarm})});
      if(!Number.isSafeInteger(cursor)||cursor<0||cursor>plan.length)throw Error('destination returned an invalid page cursor');
      for(let i=cursor;i<plan.length;i++){
        const body=await readFile(join(staging,String(i)));
        const {next}=await request('batch',{query:{index:i},body});
        if(next!==i+1)throw Error('destination did not acknowledge the page');
      }
      const sealed=await request('seal');
      if(!sealed.sealed||sealed.epoch!==epoch||JSON.stringify(sealed.plan)!==JSON.stringify(plan))throw Error('destination manifest did not verify');
      return sealed;
    }finally{await rm(staging,{recursive:true,force:true});}
  }
  const activate=async(action='activate')=>{
    const status=await request(action);
    if(!status.active||status.epoch!==epoch)throw Error('destination activation not confirmed');
  };
  return {
    freeze,stage,activate:()=>activate(),
    bootstrap:()=>activate('bootstrap'),
    status:()=>request('status',{method:'GET'}),
    businessReplica(id,pool){
      const send=(action,value={})=>request('business-'+action,{body:JSON.stringify(value)});
      return {id,pool,epoch,
        inventory:()=>send('storage-inventory'),pruneRetired:x=>send('storage-prune',x),releaseReplica:x=>send('storage-release',x),
        retireParked:x=>send('retire-parked',x),forkDelta:x=>send('fork',x),cancelFork:id=>send('fork-cancel',{id}),
        syncStatus:()=>request('status',{method:'GET'}),syncPause:batchId=>request('sync-pause',{body:JSON.stringify({batchId})}),
        syncResume:batchId=>request('sync-resume',{body:JSON.stringify({batchId})}),getVersion:()=>send('version'),sealAlarm:x=>send('seal-alarm',x),getBounds:()=>send('bounds'),getCursor:()=>send('cursor').then(x=>x.cursor),
        readSnapshot:x=>send('snapshot',x),readDelta:x=>send('delta',x),
        readSnapshotPage:x=>send('snapshot-page',x),readManifestSlice:x=>send('manifest-slice',x),
        snapshotPin:{
          pin:x=>send('snapshot-pin',x),page:x=>send('snapshot-pinned-page',x),
          close:id=>send('snapshot-unpin',{id}),prune:id=>send('snapshot-cow-prune',{id}),
        },
        pagedSnapshot:{
          begin:x=>send('snapshot-begin',x),append:x=>send('snapshot-append',x),
          publish:x=>send('snapshot-publish',x),abort:id=>send('snapshot-abort',{id}),
          prune:id=>send('snapshot-prune',{id}),status:()=>send('snapshot-status'),
        },
        replaceSnapshot:x=>send('replace',x).then(r=>r.committed),
        applyDelta:x=>send('apply',x).then(r=>r.committed)};
    },
    source:alarm=>({alarm:()=>alarm,hub:pages('hub'),oauth:pages('oauth')}),
    resume:()=>activate('resume'),
    route:{origin:url.origin,headers:{'x-bridge-pilot-epoch':String(epoch),'x-bridge-pilot-origin':originToken}},
  };
}
