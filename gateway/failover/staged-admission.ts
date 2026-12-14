import {createHash} from 'node:crypto';
import {MIGRATION_MODULES,type MigrationModule} from '../src/migration-admission';

type Progress = {
  plan:readonly string[];
  total:number;
  pages:number;
  verified:number;
  opened:boolean;
  readinessVerified?:boolean;version?:number;
  stream?:StreamManifest;rolling?:string;lastPage?:string;
};
export type StagedAdmission = {
  migrationId:string;
  modules:Partial<Record<MigrationModule,Progress>>;
};
type ResidentProof={head:number;valueDigest:string}&(
  {batchId:string;migrationId?:never;generation?:never}|{migrationId:string;generation:number;batchId?:never}
);
type ProofRoute={batchId?:string;migrationId:string|null;generation:number};
export type StreamManifest={pages:number;digest:string;keys:string;resident?:ResidentProof};
const validIdentity=(r:ResidentProof)=>r.batchId!==undefined?
  typeof r.batchId==='string'&&!!r.batchId&&r.migrationId===undefined&&r.generation===undefined:
  typeof r.migrationId==='string'&&!!r.migrationId&&Number.isSafeInteger(r.generation)&&r.generation>0;
export const residentMatches=(r:ResidentProof,route:ProofRoute|undefined,head:number|undefined)=>
  !!route&&r.head===head&&validIdentity(r)&&(route.batchId!==undefined?r.batchId===route.batchId:
    r.batchId===undefined&&r.migrationId===route.migrationId&&r.generation===route.generation);
export type StagedManifest = {version?:number;plan:readonly string[];total:number;stream?:StreamManifest};
const zero='0'.repeat(64);
const sameStream=(a?:StreamManifest,b?:StreamManifest)=>a?.pages===b?.pages&&a?.digest===b?.digest&&a?.keys===b?.keys&&a?.resident?.head===b?.resident?.head&&a?.resident?.batchId===b?.resident?.batchId&&a?.resident?.migrationId===b?.resident?.migrationId&&a?.resident?.generation===b?.resident?.generation&&a?.resident?.valueDigest===b?.resident?.valueDigest;

const hashPattern=/^[0-9a-f]{64}$/;
export const stagedModule=(name:string|null):MigrationModule|undefined=>
  MIGRATION_MODULES.find(module=>module===name);
export function stagedState(migrationId:string):StagedAdmission{
  if(typeof migrationId!=='string'||!migrationId.trim()||migrationId.length>128)throw Error('invalid migration ID');
  return {migrationId,modules:{}};
}
export function stagedStatus(state:StagedAdmission){
  return {
    open:MIGRATION_MODULES.filter(name=>state.modules[name]?.opened),
    progress:{modules:MIGRATION_MODULES.map(name=>{
      const phase=state.modules[name];
      return {name,phase:phase?.opened?'open':phase?'copying':'closed',verified:phase?.verified??0,
        total:phase?.total??null,percent:phase?.total?(100*phase.verified/phase.total):phase?.opened?100:null};
    })},
  };
}
function next(state:StagedAdmission,name:MigrationModule){
  const index=MIGRATION_MODULES.indexOf(name);
  if(index<0 || MIGRATION_MODULES.slice(0,index).some(module=>!state.modules[module]?.opened))
    throw Error('preceding module not yet open');
}
function update(state:StagedAdmission,name:MigrationModule,module:Progress):StagedAdmission{
  return {...state,modules:{...state.modules,[name]:module}};
}
export function stagedBegin(state:StagedAdmission,name:MigrationModule,{plan,total,stream,version}:StagedManifest){
  next(state,name);
  if(version!==undefined){
    if(!Number.isSafeInteger(version)||version<0||stream||total!==1||!Array.isArray(plan)||plan.length)throw Error('invalid staged version');
  }else if(stream){
    if(!Array.isArray(plan)||plan.length||!Number.isSafeInteger(stream.pages)||stream.pages<0||!hashPattern.test(stream.digest)||
      !hashPattern.test(stream.keys)||!Number.isSafeInteger(total)||total<stream.pages||(!stream.resident&&total>stream.pages*20)||
      stream.resident&&(stream.pages!==0||stream.digest!==zero||!validIdentity(stream.resident)||!Number.isSafeInteger(stream.resident.head)||stream.resident.head<0||!hashPattern.test(stream.resident.valueDigest)))throw Error('invalid stream manifest');
  }else if(!Array.isArray(plan)||plan.length>10000||plan.some(digest=>typeof digest!=='string'||!hashPattern.test(digest))||
     !Number.isSafeInteger(total)||total<plan.length||total>plan.length*20)throw Error('invalid staged manifest');
  const old=state.modules[name];
  if(old){
    if(old.version!==version||old.total!==total||!sameStream(old.stream,stream)||JSON.stringify(old.plan)!==JSON.stringify(plan))throw Error('staged manifest changed');
    return state;
  }
  return update(state,name,{plan,total,pages:0,verified:version===undefined?0:1,version,opened:false,...(stream?{stream,rolling:zero}:{})});
}
export function stagedPage(state:StagedAdmission,name:MigrationModule,index:number,digest:string,count:number){
  next(state,name);
  const current=state.modules[name];
  if(!current||current.version!==undefined||current.opened||!Number.isSafeInteger(index)||index<0||index>current.pages||!hashPattern.test(digest)||
    (current.stream?(index>=current.stream.pages||index<current.pages&&(index!==current.pages-1||digest!==current.lastPage)):current.plan[index]!==digest)||
    !Number.isSafeInteger(count)||count<1||count>20)throw Error('unexpected staged page');
  if(index<current.pages)return state;
  if(current.verified+count>current.total)throw Error('staged row count exceeded');
  return update(state,name,{...current,pages:index+1,verified:current.verified+count,...(current.stream?{lastPage:digest,rolling:createHash('sha256').update(current.rolling+'\n'+digest).digest('hex')}:{})});
}
export function stagedResident(state:StagedAdmission,name:MigrationModule,m:StagedManifest,route:ProofRoute|undefined,head:number|undefined){
  const current=state.modules[name],r=m.stream?.resident;
  if(!r||!residentMatches(r,route,head)||route?.migrationId!==state.migrationId||!current||!sameStream(current.stream,m.stream)||current.total!==m.total)
    throw Error('different sealed resident batch');
  return current.verified===m.total?state:update(state,name,{...current,verified:m.total});
}
function verifiedManifest(state:StagedAdmission,name:MigrationModule,{plan,total,stream,version}:StagedManifest){
  next(state,name);
  const current=state.modules[name];
  if(!current||current.version!==version||current.pages!==(current.stream?.pages??current.plan.length)||!sameStream(current.stream,stream)||
    current.stream&&current.rolling!==current.stream.digest||current.verified!==current.total||
    current.total!==total||JSON.stringify(current.plan)!==JSON.stringify(plan))throw Error('readiness does not match staged manifest');
  return current;
}
export function stagedVerify(state:StagedAdmission,name:MigrationModule,manifest:StagedManifest){
  const current=verifiedManifest(state,name,manifest);
  return current.readinessVerified?state:update(state,name,{...current,readinessVerified:true});
}
export function stagedOpen(state:StagedAdmission,name:MigrationModule,manifest:StagedManifest){
  const current=verifiedManifest(state,name,manifest);
  if(!current.readinessVerified)throw Error('target readiness not verified');
  return current.opened?state:update(state,name,{...current,opened:true});
}
