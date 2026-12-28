import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {closeSync,openSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deniedBudget,remainingBudget} from './transfer-budget.mjs';

/** Independent Node coordinator store. The writer lock is separate from the
 * data DB so verified progress is still durable/visible during a long copy. */
export function openNodeCutoverStore(filename){
  const path=resolve(filename);
  const state=new DatabaseSync(path);
  const lock=new DatabaseSync(path+'.lock.sqlite');
  // The sealed archive includes OAuth records; never put it in public coordinator status or progress.
  const sealPath=path+'.seals.sqlite';
  closeSync(openSync(sealPath,'a',0o600));
  const archives=new DatabaseSync(sealPath);
  archives.exec('PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS seal(id TEXT PRIMARY KEY,value TEXT NOT NULL)');
  const seals={read:id=>JSON.parse(archives.prepare('SELECT value FROM seal WHERE id=?').get(id)?.value??'null'),
    remove(id){
      if(!entered)throw Error('coordinator lease required for sealed inventory');
      if(archives.prepare('DELETE FROM seal WHERE id=?').run(id).changes)archives.exec('VACUUM');
    },
    write(id,seal){
      if(!entered)throw Error('coordinator lease required for sealed inventory');
      archives.prepare('INSERT INTO seal VALUES(?,?)').run(id,JSON.stringify(seal));
    }};
  let entered=false,closed=false;
  state.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS migration (singleton INTEGER PRIMARY KEY CHECK(singleton=1), value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sync_receipt (window TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS quota_reservation (scope TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS quota_basis (scope TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS quota_operation (scope TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(scope,id));
    CREATE TABLE IF NOT EXISTS quota_reconciliation (scope TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(scope,id));
    CREATE UNIQUE INDEX IF NOT EXISTS quota_reconciliation_evidence ON quota_reconciliation(scope,json_extract(value,'$.request.evidence.sha256'))`);
  lock.exec('PRAGMA busy_timeout=0; CREATE TABLE IF NOT EXISTS guard (singleton INTEGER PRIMARY KEY)');
  const read=()=>{const row=state.prepare('SELECT value FROM migration WHERE singleton=1').get();return row?JSON.parse(row.value):null;};
  const write=value=>{
    if(closed||!entered)throw Error('coordinator writer lock required');
    state.prepare('INSERT INTO migration VALUES(1,?) ON CONFLICT(singleton) DO UPDATE SET value=excluded.value').run(JSON.stringify(value));
  };
  async function runExclusive(fn){
    if(closed||entered)throw Error('another local coordinator action is running');
    try{lock.exec('BEGIN IMMEDIATE');}catch(e){throw Error('another coordinator owns the migration record',{cause:e});}
    entered=true;
    try{return await fn();}
    finally{entered=false;lock.exec('ROLLBACK');}
  }
  const progress={
    read:key=>JSON.parse(state.prepare('SELECT value FROM sync_receipt WHERE window=?').get(key)?.value??'null'),
    write:receipt=>{
      if(!entered)throw Error('sync receipt requires coordinator lock');
      state.prepare('INSERT OR REPLACE INTO sync_receipt VALUES(?,?)').run(receipt.windowKey,JSON.stringify(receipt));
    }
  };
  progress.inspection=row=>{
    if(!entered)throw Error('inspection requires coordinator lock');
    if(!Number.isFinite(row.finishedAt))return;
    const day=new Date(row.startedAt).toISOString().slice(0,10);
    const windowKey='controller:day:'+day;
    const d=progress.read(windowKey)??{windowKey,count:0,results:{}};
    d.count++;d.last=row.finishedAt;d.results[row.status]=(d.results[row.status]??0)+1;
    if(row.status!=='unchanged')d.lastException=row;
    const entries=[d,{...row,windowKey:'controller:'+row.startedAt},{...row,windowKey:'controller:last'}];
    if(row.decision||row.candidates?.length)entries.push({...row,windowKey:'controller:decision:'+row.startedAt});
    progress.writeBatch(entries);
    state.prepare(`DELETE FROM sync_receipt WHERE window IN
      (SELECT window FROM sync_receipt WHERE window GLOB 'controller:[0-9]*' AND
       CAST(substr(window,12) AS INTEGER)<? AND json_extract(value,'$.decision') IS NULL
       AND coalesce(json_array_length(value,'$.candidates'),0)=0 ORDER BY window LIMIT 4)`).run(row.startedAt-86400000);
  };
  progress.writeBatch=receipts=>{
    if(!entered)throw Error('sync receipts require coordinator lock');
    state.exec('BEGIN IMMEDIATE');
    try{for(const receipt of receipts)progress.write(receipt);state.exec('COMMIT');}
    catch(e){state.exec('ROLLBACK');throw e;}
  };
  function debit({scope,budget,cost,request={}}){
    if(!entered)throw Error('quota reservation requires coordinator lock');
    const operationId=request.reservationId;
    const operation=JSON.stringify({cost,operation:request.operation,units:request.units,nodeId:request.nodeId});
    if(operationId){
      const prior=state.prepare('SELECT value FROM quota_operation WHERE scope=? AND id=?').get(scope,operationId);
      if(prior){if(prior.value!==operation)throw Error('quota reservation identifier differs');return true;}
    }
    const old=JSON.parse(state.prepare('SELECT value FROM quota_reservation WHERE scope=?').get(scope)?.value??'null');
    const basis=request.quotaBasis&&JSON.parse(state.prepare('SELECT value FROM quota_basis WHERE scope=?').get(scope)?.value??'null');
    const left=remainingBudget({budget,request},old,basis);
    for(const [key,value] of Object.entries(cost)){
      if(!Object.hasOwn(left,key)||!Number.isFinite(left[key])||!Number.isFinite(value)||value<0||left[key]<value)
        return deniedBudget(request,key,left[key],value);
      left[key]-=value;
    }
    state.prepare('INSERT OR REPLACE INTO quota_reservation VALUES(?,?)').run(scope,JSON.stringify(left));
    if(request.quotaBasis&&JSON.stringify(basis)!==JSON.stringify(request.quotaBasis.ceiling))
      state.prepare('INSERT OR REPLACE INTO quota_basis VALUES(?,?)').run(scope,JSON.stringify(request.quotaBasis.ceiling));
    if(operationId)state.prepare('INSERT INTO quota_operation VALUES(?,?,?)').run(scope,operationId,operation);
    return true;
  }
  function reserveBatchResult(entries,{checkOnly=false}={}){
    if(!entered)throw Error('quota reservation requires coordinator lock');
    state.exec('BEGIN IMMEDIATE');
    try{
      for(const entry of entries){
        const result=debit(entry);
        if(result!==true){state.exec('ROLLBACK');return result;}
      }
      state.exec(checkOnly?'ROLLBACK':'COMMIT');return {status:checkOnly?'available':'granted'};
    }catch(error){state.exec('ROLLBACK');throw error;}
  }
  const reserveBatch=entries=>reserveBatchResult(entries).status==='granted';
  const reserve=(scope,budget,cost,request)=>reserveBatch([{scope,budget,cost,request}]);
  reserve.batch=reserveBatch;
  reserve.batchResult=reserveBatchResult;
  reserve.preview=entries=>reserveBatchResult(entries,{checkOnly:true});
  /** Explicit reconciliation of a proved overestimate, not a ledger reset.
   * Caller supplies an externally verified operation receipt and conservative
   * consumed upper bound. Unknown attempts must remain outside estimate. The
   * immutable audit and balance credit commit together, once per evidence ID. */
  function reconcile(scope,request){
    if(!entered)throw Error('quota reconciliation requires coordinator lock');
    const {id,expected,budget,estimate,consumed,evidence}=request??{};
    const vector=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length>0&&
      Object.values(v).every(n=>Number.isFinite(n)&&n>=0);
    if(typeof id!=='string'||!id||!vector(expected)||!vector(budget)||!vector(estimate)||!vector(consumed)||
       !evidence||typeof evidence!=='object'||!/^([a-f0-9]{64})$/.test(evidence.sha256)||
       Object.keys(estimate).some(k=>!Object.hasOwn(consumed,k)||consumed[k]>estimate[k]||!Object.hasOwn(budget,k))||
       Object.keys(consumed).some(k=>!Object.hasOwn(estimate,k)))throw Error('invalid quota reconciliation evidence');
    const encoded=JSON.stringify(request),fingerprint=createHash('sha256').update(encoded).digest('hex');
    const prior=state.prepare('SELECT value FROM quota_reconciliation WHERE scope=? AND id=?').get(scope,id);
    if(prior){const receipt=JSON.parse(prior.value);if(receipt.fingerprint!==fingerprint)throw Error('quota reconciliation identifier differs');return receipt;}
    const old=JSON.parse(state.prepare('SELECT value FROM quota_reservation WHERE scope=?').get(scope)?.value??'null');
    if(!old||Object.keys(old).length!==Object.keys(expected).length||
       Object.entries(old).some(([k,v])=>v!==expected[k]))throw Error('quota reconciliation balance moved');
    const left={...old},credited={};
    for(const k of Object.keys(estimate)){
      if(!Object.hasOwn(old,k))throw Error('quota reconciliation dimension differs');
      credited[k]=Math.min(estimate[k]-consumed[k],Math.max(0,budget[k]-old[k]));
      left[k]+=credited[k];
    }
    const receipt={scope,id,fingerprint,at:Date.now(),before:old,after:left,credited,request};
    state.exec('BEGIN IMMEDIATE');
    try{
      state.prepare('INSERT INTO quota_reconciliation VALUES(?,?,?)').run(scope,id,JSON.stringify(receipt));
      state.prepare('UPDATE quota_reservation SET value=? WHERE scope=?').run(JSON.stringify(left),scope);
      state.exec('COMMIT');return receipt;
    }catch(error){state.exec('ROLLBACK');throw error;}
  }
  return {read,write,seals,progress,reserve,reserveBatch,reserveBatchResult,reconcile,runExclusive,close(){
    if(entered)throw Error('cannot close running coordinator');closed=true;archives.close();lock.close();state.close();
  }};
}
