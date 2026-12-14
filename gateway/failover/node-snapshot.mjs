import {DatabaseSync} from 'node:sqlite';
import {mkdir,opendir,readFile,writeFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {fromNode,fromWorker,writeStaged} from './layout.mjs';

export async function requireCheckpoint(dir){
  const dirty=await stat(join(dir,'bridge.sqlite3-wal')).then(s=>s.size>0,e=>{
    if(e.code==='ENOENT')return false;
    throw e;
  });
  if(dirty)throw Error('source WAL was not checkpointed');
}

export async function stageNode(dir,source){
  const db=new DatabaseSync(join(dir,'bridge.sqlite3'));
  try{
    db.exec(`PRAGMA synchronous=FULL;
      CREATE TABLE kv(namespace TEXT NOT NULL,key TEXT NOT NULL,value TEXT NOT NULL,
        expires INTEGER,metadata TEXT,PRIMARY KEY(namespace,key)); BEGIN`);
    const insert=db.prepare('INSERT INTO kv VALUES(?,?,?,?,?)');
    await writeStaged('node',{
      putHub:(key,value)=>insert.run('hub',key,JSON.stringify(value),null,null),
      putOAuth:(key,value,{expires,metadata})=>insert.run('oauth',key,value,expires,JSON.stringify(metadata)),
      async putAttachment(chat,id,index,bytes){
        const base=join(dir,'chat-attachments',chat,id);
        await mkdir(base,{recursive:true,mode:0o700});
        await writeFile(join(base,String(index)),bytes,{mode:0o600,flag:'wx',flush:true});
      },
      stageAlarm:time=>{if(time!==null)insert.run('hub','runtime:alarm',JSON.stringify(time),null,null);}
    },fromWorker(source));
    db.exec('COMMIT');
  }finally{db.close();}
}

async function* entries(path,missing=false){
  let dir;
  try{dir=await opendir(path);}catch(e){if(missing&&e.code==='ENOENT')return;throw e;}
  yield* dir;
}

export async function withNodeExport(dir,consume){
  await requireCheckpoint(dir);
  const db=new DatabaseSync(join(dir,'bridge.sqlite3'),{readOnly:true});
  try{
    const sql=db.prepare('SELECT key,value,expires,metadata FROM kv WHERE namespace=? ORDER BY key');
    const alarm=JSON.parse(db.prepare("SELECT value FROM kv WHERE namespace='hub' AND key='runtime:alarm'").get()?.value??'null');
    const records=fromNode({
      alarm:()=>alarm,
      *hub(){for(const {key,value} of sql.iterate('hub'))yield {key,value:JSON.parse(value)};},
      *oauth(){for(const row of sql.iterate('oauth'))if(row.expires===null||row.expires>Date.now()/1000)
        yield {...row,metadata:JSON.parse(row.metadata)};},
      async *attachments(){
        const base=join(dir,'chat-attachments');
        for await(const chat of entries(base,true)){
          if(!chat.isDirectory()||!/^t[1-9]\d*$/.test(chat.name))throw Error('invalid attachment directory');
          for await(const id of entries(join(base,chat.name))){
            if(!id.isDirectory()||!/^a[1-9]\d*$/.test(id.name))throw Error('invalid attachment directory');
            for await(const file of entries(join(base,chat.name,id.name))){
              if(file.name.endsWith('.part')&&file.isFile())continue;
              if(!file.isFile()||!/^(0|[1-9]\d{0,9})$/.test(file.name))throw Error('invalid attachment file');
              yield {chat:chat.name,id:id.name,index:Number(file.name),bytes:await readFile(join(base,chat.name,id.name,file.name))};
            }
          }
        }
      },
    });
    const rows=async function*(){
      for await(const item of records){
        if(item.kind==='hub')yield {type:'hub',key:item.key,value:item.value};
        if(item.kind==='oauth'){const {kind,...v}=item;yield {type:'oauth',...v};}
        if(item.kind==='attachment')yield {type:'hub',key:'chat-chunk:'+item.chat+':'+item.id+':'+String(item.index).padStart(10,'0'),value:item.bytes.toString('base64')};
      }
    };
    return await consume(rows(),alarm);
  }finally{db.close();}
}
