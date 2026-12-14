import type {KeyStore} from '../../runtime';

export interface ChunkedSnapshot {storage:'chunks-v1';chunks:number;length:number;digest:string}
export interface SnapshotBaseline {header?:ChunkedSnapshot;parts?:readonly string[]}

export const snapshotPart=(key:string,index:number)=>key+':part:'+String(index).padStart(8,'0');

/** Save against the immutable chunks read and validated in the current transaction. */
export async function saveChunkedSnapshot(tx:KeyStore,key:string,json:string,digest:string,previous:SnapshotBaseline):Promise<void>{
  const size=16000,chunks=Math.ceil(json.length/size);
  for(let index=0;index<chunks;index++){
    const chunk=json.slice(index*size,(index+1)*size);
    if(chunk!==previous.parts?.[index])await tx.put(snapshotPart(key,index),chunk);
  }
  const header=previous.header;
  if(header)for(let index=chunks;index<header.chunks;index++)await tx.delete(snapshotPart(key,index));
  if(!header||header.chunks!==chunks||header.length!==json.length||header.digest!==digest)
    await tx.put(key,{storage:'chunks-v1',chunks,length:json.length,digest} satisfies ChunkedSnapshot);
}
