import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

const meta=/^chat-attachment:(t[1-9]\d*):(a[1-9]\d*)$/;
const payload=/^chat-chunk:t[1-9]\d*:a[1-9]\d*:\d{10}$/;
const chunkSize=262144;

/** Project a frozen Node database's selected chunk layout into canonical Hub
 * records. For upgraded databases one upload may span legacy and journaled
 * bytes; the committed metadata decides which offsets exist, while new stored
 * bytes always beat the older file/Windows database copy. */
export async function* frozenNodeAttachmentPayloads(db,dir) {
  const hub=db.prepare("SELECT key,value FROM kv WHERE namespace='hub' AND key GLOB 'chat-attachment:*' ORDER BY key");
  const get=db.prepare("SELECT value FROM kv WHERE namespace='hub' AND key=?");
  const winPath=join(dir,'chat-attachment-chunks.sqlite3');
  const win=existsSync(winPath)?new DatabaseSync(winPath,{readOnly:true}):null;
  try{
    const old=win?.prepare('SELECT data FROM chunks WHERE chat=? AND attachment=? AND chunk=?');
    for(const {key,value} of hub.iterate()){
      const m=meta.exec(key);
      if(!m)throw Error('invalid attachment metadata key');
      const [,chat,id]=m,a=JSON.parse(value);
      if(a?.id!==id||!Number.isSafeInteger(a.offset)||!Number.isSafeInteger(a.size)||a.offset<0||
        a.offset>a.size||a.chunks!==Math.ceil(a.offset/chunkSize)||!['uploading','ready'].includes(a.state))
        throw Error('invalid attachment metadata');
      for(let index=0;index<a.chunks;index++){
        const expected=Math.min(chunkSize,a.offset-index*chunkSize);
        const key='chat-chunk:'+chat+':'+id+':'+String(index).padStart(10,'0');
        const current=get.get(key);
        if(current!==undefined){
          // The readiness check authenticates exact length, canonical encoding and full SHA.
          yield {type:'hub',key,value:JSON.parse(current.value)};
        }else{
          const sqlite=old?.get(chat,id,index)?.data;
          const raw=sqlite??await readFile(join(dir,'chat-attachments',chat,id,String(index)));
          if(raw.length<expected||(a.state==='ready'&&raw.length!==expected))throw Error('invalid legacy attachment chunk length');
          // A TUS file can contain bytes from a write whose offset never committed.
          yield {type:'hub',key,value:Buffer.from(raw.subarray(0,expected)).toString('base64')};
        }
      }
    }
  }finally{win?.close();}
}

export const isBridgeNodeAttachmentPayload=key=>payload.test(key);
