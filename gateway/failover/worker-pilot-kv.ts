/** Isolate every migration generation, including negative KV cache entries. */
interface OauthMetadata {expires?:number; value?:unknown}
export function generationKV(kv:KVNamespace,epoch:number){
  const root='bridge-pilot:'+epoch+':';
  async function get(key:string,type?:string|{type?:string}){
    const entry=await kv.getWithMetadata<OauthMetadata>(root+key);
    if(entry.value===null||entry.metadata?.expires && entry.metadata.expires<=Date.now()/1000)return null;
    return (typeof type==='string'?type:type?.type)==='json'?JSON.parse(entry.value):entry.value;
  }
  async function put(key:string,value:string,opts:{expiration?:number;expirationTtl?:number;metadata?:unknown}={}){
    const now=Math.floor(Date.now()/1000);
    const expires=opts.expiration??(opts.expirationTtl===undefined?undefined:now+opts.expirationTtl);
    if(expires!==undefined&&expires<=now)return;
    await kv.put(root+key,value,{
      // Native KV refuses an expiry less than 60 s ahead. Retain that short
      // remainder logically without extending eligibility.
      ...(expires!==undefined&&expires-now>60?{expiration:expires}:{}),
      metadata:{expires,value:opts.metadata},
    });
  }
  async function list(opts:{prefix?:string;cursor?:string;limit?:number}={}){
    const page=await kv.list<OauthMetadata>({...opts,prefix:root+(opts.prefix??'')});
    return {...page,keys:page.keys.flatMap(k=>{
      const expires=k.metadata?.expires??k.expiration;
      if(expires&&expires<=Date.now()/1000)return [];
      return [{name:k.name.slice(root.length),expiration:expires,metadata:k.metadata?.value}];
    })};
  }
  return {get,put,list,delete:(key:string)=>kv.delete(root+key)};
}

// A page may have written this same value before an interrupted response.
// Retry only CF's same-key write throttle, on the staging path.
export async function writeMigrationKV(work:()=>Promise<void>,
  pause:(ms:number)=>Promise<void>=ms=>new Promise(r=>setTimeout(r,ms))){
  try{await work();}catch(e){
    if(!(e instanceof Error)||!/(?:^|[\s(])429(?:[\s):]|$)/.test(e.message))throw e;
    await pause(1100);
    await work();
  }
}
