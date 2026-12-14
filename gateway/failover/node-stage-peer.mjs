import {spawn} from 'node:child_process';
import {lstat,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {bridgeBusinessPeer} from './bridge-business-peer.mjs';
/** Managed Node Bridge equivalent of the staged Worker peer. Control bearer
 * credentials are confined to the configured internal origin, not ingress. */
const actionNames=new Set(['standby','start','freeze','begin','batch','verify','open','status','hub','oauth']);
export function createNodeStagePeer({origin,epoch,token,businessToken=token,deadlineMs=15000,fetcher=fetch}){
  const base=new URL(origin);
  if(!token||!Number.isSafeInteger(epoch)||epoch<0||base.username||base.password||
    base.pathname!=='/'||base.search||base.hash||
    !(base.protocol==='https:'||base.protocol==='http:'&&base.hostname==='127.0.0.1'))
    throw Error('invalid Node stage control origin or epoch');
  const control=async(action,body,query={})=>{
    if(!actionNames.has(action))throw Error('unknown Node stage operation');
    const url=new URL('/internal-runtime/stage-'+action,base);
    url.search=new URLSearchParams({...query,epoch});
    const response=await fetcher(url,{
      method:body===undefined?'GET':'POST',redirect:'error',
      headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},
      ...(body===undefined?{}:{body:Buffer.isBuffer(body)?body:JSON.stringify(body)}),
      signal:AbortSignal.timeout(deadlineMs)
    });
    const evidence=await response.json().catch(()=>({}));
    if(!response.ok){
      const error=Error('Node Bridge '+action+' rejected (HTTP '+response.status+')');
      error.status=response.status;error.code=evidence?.error;
      throw error;
    }
    return evidence;
  };
  const pages=type=>async function*(){
    const seen=new Set();
    let cursor;
    do{
      const page=await control(type,undefined,cursor?{cursor}:{});
      if(!Array.isArray(page.items)||!(page.cursor===null||typeof page.cursor==='string'&&page.cursor.length>0)||
        (page.cursor&&seen.has(page.cursor)))throw Error('invalid Node Bridge export pagination');
      for(const row of page.items){
        if(row?.type!==type||typeof row.key!=='string')throw Error('invalid Node Bridge export record');
        yield row;
      }
      cursor=page.cursor;if(cursor)seen.add(cursor);
    }while(cursor);
  };
  return {route:{origin:base.origin},epoch,staged:control,status:()=>control('status'),
    businessReplica:(id,pool)=>bridgeBusinessPeer({origin,token:businessToken,stageToken:token,epoch,id,pool,
      prefix:'/internal-runtime/',deadlineMs,fetcher}),
    source:alarm=>({alarm:()=>alarm,hub:pages('hub'),oauth:pages('oauth')})};
}

/** Local managed executable; a consumed epoch directory is never reprovisioned. */
export function createLocalNodeFleet({dataRoot,entry,publicUrl,bridgeSecret,token,businessToken=token,
  origins,initialEpoch=0,deadlineMs=15000,env={}}){
  if(!dataRoot||!entry||!token||!businessToken||typeof origins!=='function'||
    typeof bridgeSecret!=='string'||bridgeSecret.length<6||!Number.isSafeInteger(deadlineMs)||deadlineMs<1||
    !Number.isSafeInteger(initialEpoch)||initialEpoch<0)throw Error('invalid local node fleet');
  const root=resolve(dataRoot),program=resolve(entry),canonical=new URL(publicUrl).origin;
  const children=new Set();
  let closed=false;
  async function start({id,pool,epoch},phase,existing){
    if(closed||!(/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id??''))||typeof pool!=='string'||!pool||
       !Number.isSafeInteger(epoch)||epoch<initialEpoch||epoch>99999999999999||
       !(['active','standby','waiting','staging','freezing','frozen'].includes(phase))||
       !existing&&!(phase==='standby'&&epoch>initialEpoch||phase==='active'&&epoch===initialEpoch))
      throw Error('invalid local node generation');
    const origin=origins(id,epoch);
    if(typeof origin!=='string'||!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origin))
      throw Error('local fleet requires a manifested loopback port');
    const port=origin.split(':').at(-1);
    if(!port||Number(port)<1)throw Error('invalid local fleet port');
    await mkdir(root,{recursive:true,mode:0o700});
    const marker=resolve(root,'.initial-source'),data=resolve(root,`${id}-${epoch}`);
    const first=epoch===initialEpoch&&phase==='active';
    if(existing){
      if(!(await lstat(data)).isDirectory()||!(await lstat(resolve(data,'bridge.sqlite3'))).isFile()||
         first&&(await readFile(marker,'utf8'))!==id)throw Error('invalid persisted node directory');
    }else{
      if(first)await writeFile(marker,id,{mode:0o600,flag:'wx'});
      await mkdir(data,{mode:0o700});
    }
    if(closed)throw Error('local fleet closed');
    const peer=createNodeStagePeer({origin,epoch,token,businessToken,deadlineMs});
    const idOfLaunch=`${id}-${epoch}`;
    const child=spawn(process.execPath,[program],{stdio:['ignore','pipe','ignore'],env:{
      ...env,HOST:'127.0.0.1',PORT:port,DATA_DIR:data,PUBLIC_URL:canonical,BRIDGE_SECRET:bridgeSecret,
      BRIDGE_NODE_ID:id,BRIDGE_STAGE_ROLE:first?'source':'replica',BRIDGE_STAGE_EPOCH:String(epoch),
      BRIDGE_BUSINESS_REPLICA_ROLE:first?'active':'standby',BRIDGE_PAGED_SNAPSHOTS:'1',
      BRIDGE_STAGE_TOKEN:token,BRIDGE_UPDATER_TOKEN:businessToken,BRIDGE_INSTALL_ID:idOfLaunch,
    }});
    const exited=new Promise(r=>child.once('close',r));
    const stop=()=>{child.kill();return exited;};
    children.add(stop);
    void exited.then(()=>children.delete(stop));
    try{
      await new Promise((ok,bad)=>{
        let lines='';
        const timer=setTimeout(()=>reject(Error('local node readiness timeout')),deadlineMs);
        const reject=error=>{clearTimeout(timer);bad(error);};
        child.once('error',reject);
        child.once('exit',()=>reject(Error('local node exited before readiness')));
        child.stdout.setEncoding('utf8').on('data',chunk=>{
          lines+=chunk;
          for(let newline;(newline=lines.indexOf('\n'))!==-1;){
            const line=lines.slice(0,newline);lines=lines.slice(newline+1);
            let ready;try{ready=JSON.parse(line);}catch{continue;}
            if(ready?.service==='computer-bridge'&&ready.install_id===idOfLaunch&&ready.data===data&&ready.port===Number(port)){
              clearTimeout(timer);ok();return;
            }
          }
          if(lines.length>16384)lines='';
        });
      });
      const status=await peer.status();
      if(closed||child.exitCode!==null||child.signalCode!==null||status.epoch!==epoch||status.phase!==phase)
        throw Error('local node role not ready');
      return {...peer,replica:peer.businessReplica(id,pool)};
    }catch(error){
      await stop();throw error;
    }
  }
  return {
    provision:input=>start(input,input.role===undefined||input.role==='standby'?'standby':input.role==='source'?'active':null,false),
    mount:input=>start(input,input.phase,true),
    close:async()=>{closed=true;await Promise.all([...children].map(stop=>stop()));},
  };
}
