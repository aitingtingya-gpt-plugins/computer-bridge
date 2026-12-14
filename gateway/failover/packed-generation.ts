import {gzipSync,gunzipSync} from 'node:zlib';
import {Buffer} from 'node:buffer';
import type {KeyStore,ListOptions} from '../src/runtime';

type Row=[string,unknown];
type Block=Row[]|string;
// Incoming snapshots are already JSON. Keep the old array representation for
// small blocks and live edits. A compressed block has the same upper fence, so
// an update can replace just that block without rewriting a generation.
function pack(rows:Row[]):Block{
  const body=JSON.stringify(rows);
  if(body.length<1024)return rows;
  const data=gzipSync(body,{level:1}).toString('base64');
  return data.length<body.length?data:rows;
}
const unpack=(block:Block):Row[]=>typeof block==='string'?
  JSON.parse(gunzipSync(Buffer.from(block,'base64')).toString('utf8')):block;
const decode=(entry:[string,Block]|undefined):[string,Row[]]|undefined=>
  entry&&[entry[0],unpack(entry[1])];
const bytes=new TextEncoder();
export const packedId=(id:unknown):id is string=>typeof id==='string'&&/^pk1\.[a-f0-9]{64}$/.test(id);
const cmp=(a:string,b:string)=>{
  if(a===b)return 0;
  const l=bytes.encode(a),r=bytes.encode(b);
  for(let i=0;i<Math.min(l.length,r.length);i++)if(l[i]!==r[i])return l[i]!-r[i]!;
  return l.length-r.length;
};
// First UTF-8 key strictly above an entire prefix, including non-BMP text.
function past(prefix:string):string|undefined{
  const chars=Array.from(prefix);
  while(chars.length){
    const cp=chars.pop()!.codePointAt(0)!;
    if(cp<0x10ffff)return chars.join('')+String.fromCodePoint(cp===0xd7ff?0xe000:cp+1);
  }
}
/** Ordered native KV pages. The physical key is an inclusive upper fence
 * for a block. A block can be split without changing either neighbor. All
 * reads and edits use the caller's actual storage transaction. */
export function packedGeneration(tx:KeyStore,space:string){
  const maxRows=32,maxBytes=4*1024*1024;
  const at=async(k:string):Promise<[string,Row[]]|undefined>=>{
    const name=space+k,exact=await tx.get<Block>(name);
    return exact?[name,unpack(exact)]:decode((await tx.list<Block>({prefix:space,startAfter:name,limit:1})).entries().next().value);
  };
  async function write(name:string,rows:Row[]){
    if(!rows.length){await tx.delete(name);return;}
    if(rows.length>1&&(rows.length>maxRows||bytes.encode(JSON.stringify(rows)).length>maxBytes)){
      const lower=rows.slice(0,Math.ceil(rows.length/2)),upper=rows.slice(lower.length);
      await write(space+lower.at(-1)![0],lower);await write(name,upper);return;
    }
    await tx.put(name,rows);
  }
  async function change(key:string,value:unknown,del:boolean){
    const block=await at(key);
    if(!block){if(!del)await write(space+key,[[key,value]]);return false;}
    const [name,old]=block,rows=old.slice(),index=rows.findIndex(([k])=>cmp(k,key)>=0),found=index>=0&&rows[index]![0]===key;
    if(del&&!found)return false;
    if(del)rows.splice(index,1);
    else rows.splice(index<0?rows.length:index,found?1:0,[key,value]);
    await write(name,rows);return found;
  }
  async function list<T>({prefix,startAfter,endBefore,limit,reverse}:ListOptions){
    const out=new Map<string,T>();if(limit===0)return out;
    const upper=past(prefix),end=endBefore===undefined?upper:upper===undefined||cmp(endBefore,upper)<0?endBefore:upper;
    const begin=startAfter===undefined||cmp(startAfter,prefix)<0?prefix:startAfter;
    if(end!==undefined&&cmp(begin,end)>=0)return out;
    let block:[string,Row[]]|undefined;
    if(!reverse)block=await at(begin);
    else if(end!==undefined)block=await at(end);
    if(reverse&&!block)block=decode((await tx.list<Block>({prefix:space,reverse:true,limit:1})).entries().next().value);
    while(block){
      const [name,rows]=block;
      for(let i=0;i<rows.length;i++){
        const [k,v]=rows[reverse?rows.length-1-i:i]!;
        if(startAfter!==undefined&&cmp(k,startAfter)<=0||cmp(k,prefix)<0){if(reverse)return out;continue;}
        if(end!==undefined&&cmp(k,end)>=0){if(!reverse)return out;continue;}
        out.set(k,v as T);
        if(limit!==undefined&&out.size>=limit)return out;
      }
      block=decode((await tx.list<Block>({prefix:space,...(reverse?{endBefore:name,reverse:true}:{startAfter:name}),limit:1})).entries().next().value);
    }
    return out;
  }
  // Application code may start several operations before awaiting them. Two
  // writes in the same transaction must not both replace the same old block.
  let tail=Promise.resolve();
  const edit=<T>(op:()=>Promise<T>)=>{const r=tail.then(op);tail=r.then(()=>{},()=>{});return r;};
  return {
    get:<T>(key:string)=>tail.then(async()=>(await at(key))?.[1].find(([k])=>k===key)?.[1] as T|undefined),
    put:<T>(key:string|Record<string,T>,value?:T)=>edit(async()=>{
      const entries=typeof key==='string'?[[key,value] as const]:Object.entries(key);
      for(const [k,v] of entries)await change(k,v,false);
    }),
    delete:(key:string|string[])=>edit(async()=>{
      if(typeof key==='string')return change(key,undefined,true);
      let n=0;for(const k of key)n+=Number(await change(k,undefined,true));return n;
    }),list:<T>(opts:ListOptions)=>tail.then(()=>list<T>(opts)),
    // A staging descriptor has already checked the order, size and SHA of
    // these rows and holds exclusive append ownership of this fresh space.
    append:async(rows:{key:string;value:unknown}[])=>{
      for(let i=0;i<rows.length;i+=maxRows){
        const block=rows.slice(i,i+maxRows);
        await tx.put(space+block.at(-1)!.key,pack(block.map(r=>[r.key,r.value] as Row)));
      }
    },
  };
}
