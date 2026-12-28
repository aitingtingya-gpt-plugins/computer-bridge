import {assertStagedKeyset} from '../../failover/staged-keyset';
import {StagedStreams,syncNotice,publicRouteIdentity,type RouteIdentity} from '../staged-availability';
import type {ComputerHubCore} from '../hub';
import {MIGRATION_MODULES,type MigrationModule} from '../migration-admission';
import {SOURCE_WRITER_FENCE_KEY} from '../source-writer-fence';
import type {KeyStore,Store} from '../runtime';
import {bridgeRecordOwner} from '../../failover/bridge-snapshot-partition.mjs';
import {isOAuthStorageKey,oauthStorageKey,stageOAuthRecord,type OAuthRecord} from '../../failover/bridge-oauth-store';
import {JOURNAL_HEAD} from '../../failover/bridge-atomic-journal';
import {checkModuleSlice,type ModuleProof} from '../../failover/stream-readiness';
import {verifyStagedModule} from '../../failover/staged-readiness';
import {stagedState,stagedStatus,stagedModule,stagedBegin,residentMatches,stagedResident,stagedPage,stagedVerify,stagedOpen,
  type StagedAdmission,type StagedManifest} from '../../failover/staged-admission';

const stageKey='runtime:node-staged-gateway';
const journalPrefix='__bridge_replication:';
const oauthPrefix='__bridge_oauth:';
const internalKey=(key:string)=>isNodeStageKey(key)||key.startsWith(journalPrefix)||key==='runtime:alarm';
export const isNodeStageKey=(key:string)=>key===stageKey||key===SOURCE_WRITER_FENCE_KEY||key.startsWith('__bridge_stage:sync-ended:');
type Role='source'|'replica';
type Phase='active'|'standby'|'staging'|'freezing'|'frozen';
type Gate={proofs?:Partial<Record<MigrationModule,ModuleProof>>;phase:Phase;epoch:number;alarm:number|null;route?:RouteIdentity;sync?:{batchId:string,alarm:number|null,drained:boolean};lastSync?:string;staged?:StagedAdmission;baseline?:number;freezeRequested?:string};
type Row={type:'hub';key:string;value:unknown}|({type:'oauth';key:string}&OAuthRecord);
const nonnegative=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const epochOf=(value:string|null)=>value&&/^(0|[1-9]\d{0,13})$/.test(value)?Number(value):null;
const checksum=async(body:Uint8Array)=>Buffer.from(await crypto.subtle.digest('SHA-256',body)).toString('hex');

/** Staged Node origin. The out-of-band caller never passes through the user application.
 * One SQLite instance owns this local source/target role and durable replica checkpoint. */
export async function openNodeStages(raw:Store,role:Role,epoch:number,verifySigner?:()=>Promise<void>){
  const existing=await raw.get<Gate>(stageKey);
  if(existing&&existing.epoch!==epoch)throw Error('stage epoch conflicts with configured data directory');
  let gate:Gate=existing??{phase:role==='source'?'active':'standby',epoch,alarm:null};
  let pending=Promise.resolve();
  let busy=0;
  const streams=new StagedStreams();
  const waitingSockets=new Set<()=>void>();
  const admission=()=>{
    if(gate.sync||gate.route?.batchId&&(gate.phase==='standby'||gate.phase==='staging'))return {open:[] as MigrationModule[],progress:null,sync:true};
    if(gate.phase==='standby'&&gate.route?.migrationId)return stagedStatus(stagedState(gate.route.migrationId));
    if(gate.phase==='active')return {open:MIGRATION_MODULES,progress:null};
    if(gate.phase==='staging'&&gate.staged)return stagedStatus(gate.staged);
    return {open:[] as MigrationModule[],progress:gate.staged?stagedStatus(gate.staged).progress:null};
  };
  const serving=()=>gate.phase==='active'||gate.phase==='staging';
  const permitsBackground=()=>admission().open.includes('chat');
  const sourceDraining=()=>gate.phase==='freezing'||!!gate.sync;
  const roleIn=async(tx:KeyStore)=>{
    const phase=(await tx.get<Gate>(stageKey))?.phase??gate.phase;
    return phase==='staging'||phase==='freezing'?'blocked':phase;
  };
  const pendingResponse=()=>Response.json({error:'migration_pending',executed:false,
    message:'服务器切换中；请求未执行',migration:admission().progress},{status:503});
  function observe<T>(work:Promise<T>):Promise<T>{
    busy++;
    return work.finally(()=>{busy--;});
  }
  const notifyWaiting=()=>{for(const update of waitingSockets)update();};
  async function save(next:Gate){await raw.put(stageKey,next);gate=next;notifyWaiting();}
  function guard(base:Store):Store{
    const assertWrite=async(tx:KeyStore,entries:readonly [string,unknown][])=>{
      const observed=(await tx.get<Gate>(stageKey))??gate;
      if(observed.sync?.drained||await tx.get(SOURCE_WRITER_FENCE_KEY)||observed.phase==='frozen'||observed.phase==='standby')
        throw Error('Node business writer is fenced');
      if(observed.phase!=='staging')return;
      const open=stagedStatus(observed.staged!).open;
      for(const [key,value] of entries){
        const owner=isOAuthStorageKey(key)?'accounts':bridgeRecordOwner({kind:'hub',key,value});
        if(owner==='shared-runtime'||key.startsWith(journalPrefix))continue;
        if(!owner||!open.includes(owner))throw Error('Node module writer is fenced');
      }
    };
    const scoped=(tx:KeyStore):KeyStore=>({
      get:tx.get.bind(tx),list:tx.list.bind(tx),
      put:async<T>(key:string|Record<string,T>,value?:T)=>{
        await assertWrite(tx,typeof key==='string'?[[key,value]]:Object.entries(key));
        if(typeof key==='string')await tx.put(key,value);else await tx.put(key);
      },
      delete:async key=>{
        const keys=typeof key==='string'?[key]:key;
        const entries=await Promise.all(keys.map(async (name):Promise<[string,unknown]> =>
          [name,name.startsWith('reference-index:')?await tx.get(name):undefined]));
        await assertWrite(tx,entries);return tx.delete(key);
      },
      requestAlarm:tx.requestAlarm?async time=>{await assertWrite(tx,[]);return tx.requestAlarm!(time);}:undefined,
    });
    return {
      get:base.get.bind(base),list:base.list.bind(base),
      put:<T>(key:string|Record<string,T>,value?:T)=>base.transaction(tx=>
        typeof key==='string'?scoped(tx).put(key,value):scoped(tx).put(key)),
      delete:key=>base.transaction(tx=>scoped(tx).delete(key)),
      transaction:body=>base.transaction(tx=>body(scoped(tx))),
      setAlarm:time=>base.transaction(async tx=>{await scoped(tx).requestAlarm!(time);}),
    };
  }
  async function command(request:Request,core:ComputerHubCore){
    const u=new URL(request.url), action=u.pathname.slice('/internal-runtime/stage-'.length);
    if(epochOf(u.searchParams.get('epoch'))!==epoch)return Response.json({error:'invalid_epoch'},{status:400});
    const g=gate;
    if(action==='status'&&request.method==='GET')return Response.json({phase:g.phase,epoch,syncPaused:!!g.sync,...(g.staged?{attachment:{migrationId:g.staged.migrationId,baseline:g.baseline??null,alarm:g.alarm}}:{}),...g.route,...(g.sync?{batchId:g.sync.batchId}:{}),migration:admission().progress});
    if((action==='hub'||action==='oauth')&&request.method==='GET'&&g.phase==='frozen'){
      const last=u.searchParams.get('cursor')??undefined,limit=20;
      const page=await raw.list({prefix:action==='oauth'?oauthPrefix:'',startAfter:last,limit});
      const entries=[...page];
      const items=action==='oauth'?entries.map(([key,value])=>({type:'oauth',key:key.slice(oauthPrefix.length),...(value as OAuthRecord)})):
        entries.filter(([key])=>!internalKey(key)&&!isOAuthStorageKey(key)).map(([key,value])=>({type:'hub',key,value}));
      return Response.json({items,cursor:entries.length===limit?entries.at(-1)![0]:null});
    }
    if(request.method!=='POST')return Response.json({error:'invalid_stage_method'},{status:405});
    if(action==='standby'){
      const {targetId,migrationId,generation,batchId}=await request.json<RouteIdentity>();
      if(batchId!==undefined&&(typeof batchId!=='string'||!batchId)||typeof migrationId!=='string'||!migrationId||typeof targetId!=='string'||!targetId||generation!==epoch)return Response.json({error:'invalid_standby_identity'},{status:400});
      if((g.route&&(g.route.batchId!==batchId||g.route.migrationId!==migrationId||g.route.generation!==epoch||g.route.targetId!==targetId))||
        !g.route&&g.phase!=='standby')return Response.json({error:'staged_migration_conflict'},{status:409});
      if(!g.route)await save({...g,route:{targetId,migrationId,generation,...(batchId?{batchId}:{})}});
      return Response.json({waiting:true,...gate.route,epoch,phase:gate.phase==='standby'?'waiting':gate.phase});
    }
    if(action==='sync-pause'||action==='sync-resume'){
      const {batchId}=await request.json<{batchId:string}>();
      const conflict=()=>Response.json({error:'sync_conflict'},{status:409});
      if(!batchId||typeof batchId!=='string'||g.phase!=='active'||g.freezeRequested||g.sync&&g.sync.batchId!==batchId)return conflict();
      if(action==='sync-resume'){
        if(!g.sync)return g.lastSync===batchId?Response.json({batchId,paused:false,drained:true}):conflict();
        const next={...g,sync:undefined,lastSync:batchId};
        await raw.transaction(async tx=>{await tx.put(stageKey,next);await tx.put('__bridge_stage:sync-ended:'+batchId,true);const deadlines=await tx.get<Record<string,number>>('runtime:deadlines')??{};
          const wake=Math.min(g.sync!.alarm??Infinity,...Object.values(deadlines));if(Number.isFinite(wake))await tx.requestAlarm!(Math.max(wake,Date.now()));});
        gate=next;notifyWaiting();
        return Response.json({batchId,paused:false,drained:true});
      }
      if(!g.sync){
        if(g.lastSync===batchId||await raw.get('__bridge_stage:sync-ended:'+batchId))return Response.json({error:'sync_already_resumed'},{status:409});
        gate=await raw.transaction(async tx=>{const next={...g,sync:{batchId,drained:false,alarm:await tx.get<number>('runtime:alarm')??null}};
          await tx.put(stageKey,next);await tx.delete('runtime:alarm');return next;});
        streams.changed(syncNotice);core.broadcastAvailability(syncNotice);
      }
      if(!gate.sync!.drained){
        if(busy||!core.quiescent())return Response.json({error:'draining_busy'},{status:409});
        gate=await raw.transaction(async tx=>{
          const alarm=Math.min(gate.sync!.alarm??Infinity,(await tx.get<number>('runtime:alarm'))??Infinity);
          const next={...gate,sync:{batchId,alarm:Number.isFinite(alarm)?alarm:null,drained:true}};
          await tx.put(stageKey,next);await tx.delete('runtime:alarm');return next;});

      }
      return Response.json({batchId,paused:true,drained:true});
    }
    if(action==='freeze'){
      const {migrationId,batchId}=await request.json<{migrationId:string;batchId?:string}>();
      if(g.freezeRequested&&g.freezeRequested!==migrationId)return Response.json({error:'different_source_migration'},{status:409});
      if(g.phase==='frozen')return Response.json({fenced:true,epoch,versionedIdentity:true,alarm:g.alarm});
      if(g.sync?.batchId!==batchId)return Response.json({error:'sync_conflict'},{status:409});
      if(g.phase!=='active'&&g.phase!=='freezing')return Response.json({error:'invalid_migration_phase'},{status:409});
      if(g.phase==='active'){
        stagedState(migrationId);
        // Stop new external admission immediately. Already admitted work
        // and transport completions retain write access until core seals.
        gate={...g,phase:'freezing',freezeRequested:migrationId};streams.changed('正在切换服务器');
        await raw.put(stageKey,gate);
      }
      if(busy>0||!await core.fenceMigrationSource(migrationId)||busy>0)
        return Response.json({error:'draining_busy'},{status:409});
      const frozen=await raw.transaction(async tx=>{
        const state:Gate={...gate,phase:'frozen',alarm:gate.sync?gate.sync.alarm:await tx.get<number>('runtime:alarm')??null,sync:undefined};
        await tx.put(stageKey,state);await tx.delete('runtime:alarm');return state;
      });
      gate=frozen;
      return Response.json({fenced:true,epoch,versionedIdentity:true,alarm:frozen.alarm});
    }
    if(action==='start'){
      const body=await request.json<{migrationId:string;alarm:number|null;baseline?:number;batchId?:string}>();
      if(g.route?.batchId!==body.batchId||g.route&&(body.migrationId!==g.route.migrationId||g.route.generation!==epoch))return Response.json({error:'staged_migration_conflict'},{status:409});
      if(body.alarm!==null&&(!nonnegative(body.alarm)||!body.alarm))return Response.json({error:'invalid_alarm'},{status:400});
      if(g.phase==='staging'||g.phase==='active'&&g.staged)return body.migrationId===g.staged?.migrationId&&body.alarm===g.alarm&&body.baseline===g.baseline?
        Response.json({attached:true,epoch}):Response.json({error:'staged_migration_conflict'},{status:409});
      if(g.phase!=='standby')return Response.json({error:'invalid_migration_phase'},{status:409});
      const next:Gate={...g,phase:'staging',alarm:body.alarm,staged:stagedState(body.migrationId),baseline:body.baseline};
      await raw.transaction(async tx=>{
        // A migration epoch cannot merge with old data in a reused directory.
        if(body.baseline!==undefined){
          if(!nonnegative(body.baseline)||await tx.get(JOURNAL_HEAD)!==body.baseline)throw Error('replica cursor is not sealed');
        }else{
          const seen=await tx.list({prefix:'',limit:2});
          if([...seen.keys()].some(key=>key!==stageKey))throw Error('stage target requires a fresh epoch data directory');
        }
        await tx.put(stageKey,next);
      });
      gate=next;
      return Response.json({attached:true,epoch});
    }
    const name=stagedModule(u.searchParams.get('module'));
    if(!g.staged||!name||g.phase!=='staging'&&g.phase!=='active')
      return Response.json({error:'invalid_staged_module'},{status:409});
    if(action==='begin'){
      const m=await request.json<StagedManifest>(),r=m.stream?.resident;
      if(m.version!==undefined&&(!g.route||g.baseline!==m.version))return Response.json({error:'version_conflict'},{status:409});
      if(r&&!residentMatches(r,g.route,g.baseline))return Response.json({error:'resident_batch_conflict'},{status:409});
      const staged=stagedBegin(g.staged,name,m);
      if(staged!==g.staged)await save({...g,staged});
      return Response.json({accepted:true});
    }
    if(action==='batch'){
      const index=epochOf(u.searchParams.get('index'));
      const length=Number(request.headers.get('content-length')||0);
      if(index===null||length>8*1024*1024)throw Error('invalid staged batch');
      const reader=request.body?.getReader();if(!reader)throw Error('missing staged batch');
      const parts:Uint8Array[]=[];let bytes=0;
      try{
        for(;;){
          const part=await reader.read();if(part.done)break;
          bytes+=part.value.length;
          if(bytes>8*1024*1024)throw Error('staged batch exceeds limit');
          parts.push(part.value);
        }
      }finally{await reader.cancel();}
      const buffer=Buffer.concat(parts,bytes);
      const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(buffer)) as Row[];
      if(!Array.isArray(rows)||rows.some(row=>!row||typeof row.key!=='string'||!row.key||
        (row.type==='hub'?row.value===undefined||bridgeRecordOwner({kind:'hub',key:row.key,value:row.value})!==name&&
          !(name==='remote'&&row.key==='runtime:deadlines'):row.type!=='oauth'||name!=='accounts'||
          typeof row.value!=='string'||row.expires!==null&&(!nonnegative(row.expires)||row.expires===0&&row.value!==''))))
        throw Error('invalid staged rows');
      if(new Set(rows.map(row=>row.type+':'+row.key)).size!==rows.length)throw Error('duplicate staged rows');
      const staged=stagedPage(g.staged,name,index,await checksum(buffer),rows.length);
      const next:Gate={...g,staged};
      if(staged!==g.staged)await raw.transaction(async tx=>{
        for(const row of rows){
          if(g.baseline!==undefined){
            const key=row.type==='oauth'?oauthStorageKey(row.key):row.key;
            const value=row.type==='oauth'?{value:row.value,expires:row.expires,metadata:row.metadata}:row.value;
            if(JSON.stringify(await tx.get(key))!==JSON.stringify(value))throw Error('sealed replica differs from source');
          }else if(row.type==='oauth'){
            await stageOAuthRecord(tx,row.key,{value:row.value,expires:row.expires,metadata:row.metadata});
          }else if(row.key==='runtime:deadlines'){
            const incoming=row.value as Record<string,number>;
            if(!incoming||typeof incoming!=='object'||Array.isArray(incoming)||
               Object.values(incoming).some(time=>!nonnegative(time)))throw Error('invalid runtime deadlines');
            const deadlines=await tx.get<Record<string,number>>(row.key)??{};
            for(const [key,time] of Object.entries(incoming))deadlines[key]=Math.min(time,deadlines[key]??Infinity);
            await tx.put(row.key,deadlines);
          }else{
            if(await tx.get(row.key)!==undefined)throw Error('duplicate staged record across pages');
            await tx.put(row.key,row.value);
            if(JSON.stringify(await tx.get(row.key))!==JSON.stringify(row.value))throw Error('target readback differs');
          }
        }
        await tx.put(stageKey,next);
      });
      gate=next;
      return Response.json({durable:true,verified:staged.modules[name]!.verified});
    }
    if(action==='prove-resident'){
      const m=await request.json<StagedManifest>(),staged=stagedResident(g.staged,name,m,g.route,g.baseline);
      const proof=await checkModuleSlice({inventoryOnly:true},raw,name,m,g.proofs?.[name]);
      if(!proof.done){await save({...g,proofs:{...g.proofs,[name]:proof.next}});return Response.json({pending:true});}
      if(staged!==g.staged)await save({...g,staged});
      return Response.json({durable:true,verified:proof.checked});
    }
    if(action==='verify'){
      if(name==='accounts')await verifySigner?.();
      const proof=await request.json<StagedManifest & {keysetDigest?:string}>();
      const staged=stagedVerify(g.staged,name,proof);
      if(staged!==g.staged){
        if(proof.version!==undefined){await save({...g,staged});return Response.json({ready:true});}
        if(proof.stream){
          const evidence=await checkModuleSlice({core},raw,name,proof,g.proofs?.[name]);
          if(!evidence.done){await save({...g,proofs:{...g.proofs,[name]:evidence.next}});return Response.json({ready:false,pending:true});}
          const proofs={...g.proofs};delete proofs[name];await save({...g,proofs,staged});return Response.json({ready:true,checked:evidence.checked});
        }
        if(g.route||proof.keysetDigest)await assertStagedKeyset(raw,name,proof.keysetDigest!);
        const {checked}=await verifyStagedModule(core,raw,name);
        await save({...g,staged});
        return Response.json({ready:true,checked});
      }
      return Response.json({ready:true});
    }
    if(action==='open'){
      const proof=await request.json<StagedManifest & Partial<RouteIdentity>>();
      if(g.route&&(proof.migrationId!==g.route.migrationId||proof.generation!==g.route.generation))return Response.json({error:'staged_migration_conflict'},{status:409});
      const staged=stagedOpen(g.staged,name,proof);
      if(staged!==g.staged){
        const next:Gate={...g,staged,phase:name==='remote'?'active':'staging'};
        await raw.transaction(async tx=>{
          await tx.put(stageKey,next);
          if(name==='remote'){
            const deadlines=await tx.get<Record<string,number>>('runtime:deadlines')??{};
            const wake=Math.min(next.alarm??Infinity,...Object.values(deadlines));
            if(Number.isFinite(wake))await tx.requestAlarm!(Math.max(Date.now(),wake));
          }
        });
        gate=next;notifyWaiting();
        if((name==='remote'||name==='chat')&&permitsBackground())void observe(core.start()).catch(error=>console.error('chat_start',error.name));
      }
      return Response.json({opened:true,epoch,migration:stagedStatus(staged).progress});
    }
    return Response.json({error:'unsupported_staged_operation'},{status:404});
  }
  return {
    route:(targetId?:string)=>{const route=gate.route??(gate.phase==='active'&&targetId?{targetId,migrationId:gate.staged?.migrationId??null,generation:epoch}:null);
      return route?publicRouteIdentity(route,gate):null;},
    sealedAlarm:()=>gate.phase==='frozen'?gate.alarm:gate.sync?.alarm,
    waitingSockets,streams,guard,admission,serving,permitsBackground,sourceDraining,roleIn,observe,pendingResponse,
    control(request:Request,core:ComputerHubCore){
      const result=pending.then(()=>command(request,core));
      pending=result.then(()=>{},()=>{});
      return result.catch(()=>Response.json({error:'migration_operation_failed'},{status:409}));
    },
  };
}
