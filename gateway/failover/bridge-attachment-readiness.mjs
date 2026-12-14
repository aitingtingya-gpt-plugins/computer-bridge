import {Buffer} from 'node:buffer';
import {sha256} from '@noble/hashes/sha2.js';
const sizeOfChunk=262144;
const metadata=/^chat-attachment:(t[1-9]\d*):(a[1-9]\d*)$/;
const chunk=/^chat-chunk:(t[1-9]\d*):(a[1-9]\d*):(\d{10})$/;
const sha=/^[a-f0-9]{64}$/;

/** Verify installed attachment data, not just manifest batch digests.
 * The Hub stream is in key order; metadata precedes all payload chunks. */
export async function verifyBridgeAttachmentRows(rows) {
  const entries=new Map();
  let attachments=0, chunks=0, bytes=0, ready=0;
  for await(const {key,value} of rows){
    const m=metadata.exec(key);
    if(m){
      const id=m[1]+':'+m[2];
      if(entries.has(id)||value?.id!==m[2]||!Number.isSafeInteger(value.size)||value.size<0||
        !Number.isSafeInteger(value.offset)||value.offset<0||value.offset>value.size||
        value.chunks!==Math.ceil(value.offset/sizeOfChunk)||
        (value.state==='ready'?(value.offset!==value.size||typeof value.sha256!=='string'||!sha.test(value.sha256)):
          (value.state!=='uploading'||!Number.isSafeInteger(value.expires_at)||value.expires_at<=0)))
        throw Error('invalid or duplicate attachment metadata');
      entries.set(id,{meta:value,next:0,digest:value.state==='ready'?sha256.create():null});
      attachments++;continue;
    }
    const part=chunk.exec(key);if(!part)continue;
    const row=entries.get(part[1]+':'+part[2]), index=Number(part[3]);
    if(!row||row.next!==index||index>=row.meta.chunks)throw Error('orphan, duplicate, or noncontiguous attachment chunk');
    const expected=Math.min(sizeOfChunk,row.meta.offset-index*sizeOfChunk);
    if(typeof value!=='string'||value.length!==Math.ceil(expected/3)*4)throw Error('invalid attachment chunk length');
    const data=Buffer.from(value,'base64');
    if(data.length!==expected||data.toString('base64')!==value)throw Error('invalid attachment chunk encoding');
    row.digest?.update(data);row.next++;chunks++;bytes+=data.length;
  }
  for(const {meta,next,digest} of entries.values()){
    if(next!==meta.chunks)throw Error('missing attachment chunk');
    if(digest!==null){
      if(Buffer.from(digest.digest()).toString('hex')!==meta.sha256)throw Error('attachment digest mismatch');
      ready++;
    }
  }
  return {attachments,ready,chunks,bytes};
}
