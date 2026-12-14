/** Portable reference adapter: commits, records and cursors share one SQLite transaction. */
import {DatabaseSync} from 'node:sqlite';

const integer=x=>Number.isSafeInteger(x)&&x>=0;
const rowKey=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const normalized=rows=>{
  if(!Array.isArray(rows)||!rows.every(r=>r&&rowKey(r.key)&&(r.op==='delete'||r.op==='put'&&r.value!==undefined)))
    throw Error('invalid portable mutations');
  return rows.map(r=>r.op==='delete'?{op:r.op,key:r.key}:{op:r.op,key:r.key,value:JSON.parse(JSON.stringify(r.value))});
};
export function openNodeReplica({id,pool,path,primary=false}){
  const db=new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS s (singleton INTEGER PRIMARY KEY CHECK(singleton=1),head INTEGER, floor INTEGER NOT NULL, writer INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS j (cursor INTEGER PRIMARY KEY, mutations TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS r (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  db.prepare('INSERT OR IGNORE INTO s VALUES(1,?,?,?)').run(primary?0:null,0,primary?1:0);
  const state=()=>db.prepare('SELECT head,floor,writer FROM s WHERE singleton=1').get();
  const txn=f=>{
    db.exec('BEGIN IMMEDIATE');
    try{const out=f();db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}
  };
  const put=db.prepare('INSERT OR REPLACE INTO r VALUES(?,?)');
  const del=db.prepare('DELETE FROM r WHERE key=?');
  const save=db.prepare('INSERT INTO j VALUES(?,?)');
  const apply=rows=>{
    for(const {op,key,value} of normalized(rows)){
      if(op==='delete')del.run(key);
      else put.run(key,JSON.stringify(value));
    }
  };
  const assertWritable=current=>{if(current.writer!==1)throw Error('writer not authorized');};
  return {id,pool,
    close:()=>db.close(),
    readRecord:key=>{const r=db.prepare('SELECT value FROM r WHERE key=?').get(key);return r?JSON.parse(r.value):undefined;},
    getCursor:()=>state().head,
    getBounds:()=>{const s=state();return {head:s.head,retainedAfter:s.floor};},
    commit(rows){
      return txn(()=>{
        const s=state();assertWritable(s);
        const changes=normalized(rows);
        if(!changes.length)return s.head;
        const cursor=s.head+1;
        if(!integer(cursor))throw Error('journal cursor exhausted');
        apply(changes);save.run(cursor,JSON.stringify(changes));db.prepare('UPDATE s SET head=?').run(cursor);
        return cursor;
      });
    },
    fence(){return txn(()=>{const s=state();db.exec('UPDATE s SET writer=0');return s.head;});},
    compact(through){
      return txn(()=>{
        const s=state();
        if(!integer(through)||through<s.floor||through>s.head)throw Error('invalid compaction cursor');
        db.prepare('DELETE FROM j WHERE cursor<=?').run(through);db.prepare('UPDATE s SET floor=?').run(through);
      });
    },
    readDelta({after,through,limit}){
      return txn(()=>{
        const s=state();
        if(!integer(after)||after<s.floor||!integer(through)||through>s.head||through<=after||
          !integer(limit)||limit<1||limit>1024)throw Error('unavailable delta range');
        const changes=db.prepare('SELECT cursor,mutations FROM j WHERE cursor>? AND cursor<=? ORDER BY cursor LIMIT ?')
          .all(after,through,limit).map(x=>({cursor:x.cursor,mutations:JSON.parse(x.mutations)}));
        if(!changes.length||changes[0].cursor!==after+1)throw Error('delta gap');
        return {through:changes.at(-1).cursor,changes};
      });
    },
    readSnapshot({through}){
      return txn(()=>{
        const s=state();
        if(s.head===null||through!==s.head)throw Error('source moved before snapshot; retry from a fresh watermark');
        return {cursor:s.head,rows:db.prepare('SELECT key,value FROM r ORDER BY key').all().map(r=>({op:'put',key:r.key,value:JSON.parse(r.value)}))};
      });
    },
    applyDelta({after,batch}){
      return txn(()=>{
        const s=state();
        if(s.writer!==0||s.head===null||after!==s.head)return false;
        if(!integer(batch?.through)||batch.through<=after||!Array.isArray(batch.changes)||batch.changes.length!==batch.through-after)throw Error('invalid delta range');
        let cursor=after;
        for(const c of batch.changes){
          if(c.cursor!==++cursor)throw Error('delta gap');
          const m=normalized(c.mutations);apply(m);save.run(cursor,JSON.stringify(m));
        }
        db.prepare('UPDATE s SET head=?').run(batch.through);return true;
      });
    },
    replaceSnapshot({after,snapshot}){
      return txn(()=>{
        const s=state();
        if(s.writer!==0||after!==s.head)return false;
        if(!integer(snapshot?.cursor)||s.head!==null&&snapshot.cursor<s.head)throw Error('invalid snapshot watermark');
        const rows=normalized(snapshot.rows);
        if(rows.some(r=>r.op!=='put')||new Set(rows.map(r=>r.key)).size!==rows.length)throw Error('invalid snapshot records');
        db.exec('DELETE FROM r; DELETE FROM j');apply(rows);
        db.prepare('UPDATE s SET head=?, floor=?').run(snapshot.cursor,snapshot.cursor);
        return true;
      });
    }
  };
}
