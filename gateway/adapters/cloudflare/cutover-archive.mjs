// The data tables are deliberately separate from the controller's public route
// and status rows. A page and its continuation are committed in one SQLite transaction.
import {createHash} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
const schema=new WeakSet();
export function openCutoverArchive(storage,id){
  const sql=storage.sql;
  if(!schema.has(storage)){
    sql.exec('CREATE TABLE IF NOT EXISTS cut_seal(id TEXT PRIMARY KEY, state TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS cut_image(id TEXT, page INTEGER, after_key TEXT, next_key TEXT, digest TEXT, PRIMARY KEY(id,page), UNIQUE(id,after_key))');
    sql.exec('CREATE TABLE IF NOT EXISTS cut_bytes(id TEXT,page INTEGER,part INTEGER,value BLOB,PRIMARY KEY(id,page,part))');
    sql.exec('CREATE TABLE IF NOT EXISTS cut_batch(id TEXT,module TEXT,page INTEGER,part INTEGER,n INTEGER,digest TEXT,PRIMARY KEY(id,module,page,part))');
    sql.exec('CREATE TABLE IF NOT EXISTS cut_key(id TEXT,module TEXT,sort BLOB,name TEXT,PRIMARY KEY(id,module,sort))');
    sql.exec('CREATE TABLE IF NOT EXISTS cut_part2(id TEXT,module TEXT,offset INTEGER,idx INTEGER,page INTEGER,part INTEGER,n INTEGER,digest TEXT,PRIMARY KEY(id,module,offset))');
    schema.add(storage);
  }
  const first=(q,...args)=>sql.exec(q,...args).toArray()[0];
  const write=s=>sql.exec('INSERT OR REPLACE INTO cut_seal VALUES(?,?)',id,JSON.stringify(s));
  return {
    read(){const row=first('SELECT state FROM cut_seal WHERE id=?',id);return row&&JSON.parse(row.state);}, write,
    append(state,page,groups){
      storage.transactionSync(()=>{
        const n=state.pages,encoded=Buffer.from(page.body);
        sql.exec('INSERT INTO cut_image VALUES(?,?,?,?,?)',id,n,state.after??'',page.next,page.sha256);
        for(let i=0;i<encoded.length;i+=65536)sql.exec('INSERT INTO cut_bytes VALUES(?,?,?,?)',id,n,i/65536,encoded.subarray(i,i+65536));
        const summaries=state.format===2?{...state.summaries}:null;
        for(const [mod,batches] of groups)for(const [part,rows] of batches.entries()){
          const payload=JSON.stringify(rows);
          if(summaries){
            const v=summaries[mod]??{pages:0,total:0,digest:'0'.repeat(64),keys:'0'.repeat(64)},digest=sha(payload);
            sql.exec('INSERT INTO cut_part2 VALUES(?,?,?,?,?,?,?,?)',id,mod,v.total,v.pages,n,part,rows.length,digest);
            let keys=v.keys;for(const r of rows)keys=sha(keys+'\n'+JSON.stringify([r.type,r.key]));
            summaries[mod]={pages:v.pages+1,total:v.total+rows.length,digest:sha(v.digest+'\n'+digest),keys};continue;
          }
          sql.exec('INSERT INTO cut_batch VALUES(?,?,?,?,?,?)',id,mod,n,part,rows.length,sha(payload));
          for(const r of rows){const key=r.type+':'+r.key;
            sql.exec('INSERT INTO cut_key VALUES(?,?,?,?)',id,mod,Buffer.from(key,'utf16le').swap16(),key);}
        }
        write({...state,...(summaries?{summaries}:{}),pages:n+1,after:page.next,complete:page.next===null,digest:sha(state.digest+'\n'+page.sha256)});
      });
    },
    page(after){
      const r=first('SELECT page,next_key,digest FROM cut_image WHERE id=? AND after_key=?',id,after??'');
      if(!r)throw Error('sealed page cursor missing');
      const body=this.body(r.page,r.digest);return {body,sha256:r.digest,next:r.next_key};
    },
    body(page,expected){
      const chunks=sql.exec('SELECT value FROM cut_bytes WHERE id=? AND page=? ORDER BY part',id,page);
      const body=Buffer.concat(Array.from(chunks,row=>Buffer.from(row.value))).toString();
      if(!expected)expected=first('SELECT digest FROM cut_image WHERE id=? AND page=?',id,page)?.digest;
      if(sha(body)!==expected)throw Error('sealed archive digest differs');
      return body;
    },
    part(module,offset){return first('SELECT idx,page,part,n,digest FROM cut_part2 WHERE id=? AND module=? AND offset=?',id,module,offset);},
    // Bounded deletes; only the caller holding the persisted completed receipt may invoke this.
    releaseSlice(){
      const list=['cut_bytes','cut_image','cut_batch','cut_key','cut_part2'];
      for(const table of list){
        const removed=sql.exec('DELETE FROM '+table+' WHERE rowid IN (SELECT rowid FROM '+table+' WHERE id=? LIMIT 32)',id).rowsWritten;
        if(removed)return false;
      }
      const state=this.read();if(state&&!state.releasedAt)write({...state,releasedAt:Date.now(),after:null,seedPosition:null});
      return true;
    },
    manifest(module){
      const st=this.read();
      if(st?.resident){
        const b=st.resident,m=b.modules[module]??{total:0,keys:'0'.repeat(64),values:'0'.repeat(64)};
        const stream={pages:0,digest:'0'.repeat(64),keys:m.keys,resident:{valueDigest:m.values,head:b.head,...(b.migrationId?{migrationId:b.migrationId,generation:b.generation}:{batchId:b.id})}};
        return {plan:[],stream,total:m.total,id:sha(JSON.stringify([module,m.total,stream]))};
      }
      if(st?.format===2){
        const {total,...stream}=st.summaries?.[module]??{total:0,pages:0,digest:'0'.repeat(64),keys:'0'.repeat(64)};
        return {plan:[],stream,total,id:sha(JSON.stringify([module,total,stream]))};
      }
      const rows=sql.exec('SELECT page,part,n,digest FROM cut_batch WHERE id=? AND module=? ORDER BY page,part',id,module).toArray();
      const plan=rows.map(r=>r.digest),total=rows.reduce((n,r)=>n+r.n,0);
      return {rows,plan,total,id:sha(JSON.stringify([module,plan,total]))};
    },
    keysDigest(module){
      const h=createHash('sha256').update('[');let sep='';
      for(const r of sql.exec('SELECT name FROM cut_key WHERE id=? AND module=? ORDER BY sort',id,module)){
        h.update(sep+JSON.stringify(r.name));sep=',';
      }
      return h.update(']').digest('hex');
    }
  };
}
