import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import type {Store} from '../runtime';
import type {Database} from './storage';
import {oauthStorageKey,type OAuthRecord} from '../../failover/bridge-oauth-store';

const migration='standalone-to-managed-v1';
/** Local migration receipts stay outside the portable business namespace. */
export function assertStorageMode(db:Database,managed:boolean):void {
  db.sql.exec('CREATE TABLE IF NOT EXISTS node_storage_migrations(name TEXT PRIMARY KEY, complete INTEGER NOT NULL)');
  if(!managed&&db.sql.prepare('SELECT name FROM node_storage_migrations WHERE name=?').get(migration))
    throw Error('This data directory uses managed storage; managed mode must remain enabled');
}

/** Runs before listeners/background work start, under the lifetime exclusive
 * SQLite ownership lock. Every imported record is journaled atomically. A crash
 * may leave a prefix, but never exposes partial migration to application traffic.
 * Restart verifies that prefix and continues; the final local receipt prevents
 * legacy OAuth rows from resurrecting tokens revoked after the upgrade. */
export async function adoptLegacyStorage(db:Database,store:Store,directory:string):Promise<void>{
  const receipt=db.sql.prepare('SELECT complete FROM node_storage_migrations WHERE name=?').get(migration) as {complete:number}|undefined;
  if(receipt?.complete===1)return;
  db.sql.prepare('INSERT OR IGNORE INTO node_storage_migrations VALUES(?,0)').run(migration);
  const importRecord=async(key:string,value:unknown)=>store.transaction(async tx=>{
    const existing=await tx.get(key);
    if(existing!==undefined){
      if(JSON.stringify(existing)!==JSON.stringify(value))throw Error('Legacy storage import conflicts with managed record: '+key);
      return;
    }
    await tx.put(key,value);
  });
  let cursor='';
  for(;;){
    const page=db.sql.prepare("SELECT key,value,expires,metadata FROM kv WHERE namespace='oauth' AND key>? ORDER BY key LIMIT 64")
      .all(cursor) as unknown as {key:string;value:string;expires:number|null;metadata:string|null}[];
    for(const row of page){
      const record:OAuthRecord={value:row.value,expires:row.expires,metadata:row.metadata===null?null:JSON.parse(row.metadata)};
      await importRecord(oauthStorageKey(row.key),record);cursor=row.key;
    }
    if(page.length<64)break;
  }
  // Read attachment identity/count from durable metadata, never directory names;
  // uncommitted filesystem tails are not part of the acknowledged upload.
  const windowsFile=join(directory,'chat-attachment-chunks.sqlite3');
  const windows=existsSync(windowsFile)?new DatabaseSync(windowsFile,{readOnly:true}):undefined;
  try{
    let startAfter:string|undefined;
    for(;;){
      const page=await store.list<{id:string;chunks:number}>({prefix:'chat-attachment:',startAfter,limit:32});
      for(const [key,attachment] of page){
        const match=/^chat-attachment:(t[1-9]\d*):(a[1-9]\d*)$/.exec(key);
        if(!match||attachment.id!==match[2]||!Number.isSafeInteger(attachment.chunks)||attachment.chunks<0)
          throw Error('Invalid legacy attachment metadata: '+key);
        const [,chat,id]=match;
        for(let index=0;index<attachment.chunks;index++){
          const target='chat-chunk:'+chat+':'+id+':'+String(index).padStart(10,'0');
          const existing=await store.get(target);
          const row=windows?.prepare('SELECT data FROM chunks WHERE chat=? AND attachment=? AND chunk=?').get(chat,id,index) as {data:Uint8Array}|undefined;
          const file=join(directory,'chat-attachments',chat,id,String(index));
          // A pre-existing managed dataset has no external copy. On an
          // interrupted legacy copy the original is still available to compare.
          if(!row&&!existsSync(file)&&existing!==undefined)continue;
          const bytes=row?Buffer.from(row.data):await readFile(file);
          const checksum=await store.get<string>(target+':hash');
          if(checksum!==undefined&&createHash('sha256').update(bytes).digest('hex')!==checksum)
            throw Error('Legacy attachment checksum mismatch: '+target);
          await importRecord(target,bytes.toString('base64'));
        }
        startAfter=key;
      }
      if(page.size<32)break;
    }
  }finally{windows?.close();}
  db.sql.prepare('UPDATE node_storage_migrations SET complete=1 WHERE name=?').run(migration);
}
