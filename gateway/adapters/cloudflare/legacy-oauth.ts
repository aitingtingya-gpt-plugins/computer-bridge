type ListOptions={prefix?:string;cursor?:string;limit?:number};
type ListedKey={name:string;expiration?:number;metadata?:unknown};
type ListResult={keys:ListedKey[];list_complete:boolean;cursor:string};
type BufferedPage={prefix:string;next:string;keys:ListedKey[]};
type LegacyOAuthOptions={
  accountId:string;
  namespaceId:string;
  /** Secret scoped to the original account with Workers KV Storage Read. */
  token:string;
  request?:(url:URL,init:RequestInit)=>Promise<Response>;
};
const id=/^[a-f\d]{32}$/i;
const bearer=/^[A-Za-z\d_-]+$/;

/** Read-only fallback. A listing is not an authoritative snapshot or evidence
 * that a historical grant was never revoked. Do not use these reads as such. */
export function legacyOAuthKV({accountId,namespaceId,token,request=fetch}:LegacyOAuthOptions){
  if(!id.test(accountId)||!id.test(namespaceId)||!token||!bearer.test(token))
    throw TypeError('Legacy OAuth KV requires Cloudflare account and namespace IDs and a read-only token');
  const base='https://api.cloudflare.com/client/v4/accounts/'+accountId+'/storage/kv/namespaces/'+namespaceId;
  const encoder=new TextEncoder(), marker='cbkv1:';
  let signKey:Promise<CryptoKey>|undefined;
  const cursorKey=()=>signKey??=crypto.subtle.importKey(
    'raw',encoder.encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'],
  );
  const cursorBytes=(packed:string)=>encoder.encode(base+'\n'+packed);
  async function pack(page:BufferedPage){
    const packed=encodeURIComponent(JSON.stringify(page));
    const mac=new Uint8Array(await crypto.subtle.sign('HMAC',await cursorKey(),cursorBytes(packed)));
    return marker+Array.from(mac,n=>n.toString(16).padStart(2,'0')).join('')+':'+packed;
  }
  async function unpack(cursor:string,prefix:string):Promise<BufferedPage>{
    const [,mac,packed]=cursor.split(':',3);
    if(!/^[a-f\d]{64}$/.test(mac??'')||!packed||
      !await crypto.subtle.verify('HMAC',await cursorKey(),Uint8Array.from(mac.match(/../g)!,n=>parseInt(n,16)),cursorBytes(packed)))
      throw TypeError('Invalid legacy OAuth KV cursor');
    const page=JSON.parse(decodeURIComponent(packed)) as BufferedPage;
    if(page.prefix!==prefix)throw TypeError('Legacy OAuth KV cursor has a different prefix');
    return page;
  }
  async function listResult(keys:ListedKey[],next:string,prefix:string,limit?:number):Promise<ListResult>{
    if(limit!==undefined&&limit<keys.length){
      return {keys:keys.slice(0,limit),list_complete:false,cursor:await pack({prefix,next,keys:keys.slice(limit)})};
    }
    return {keys,list_complete:!next,cursor:next};
  }
  async function read(url:URL):Promise<Response>{
    try{
      return await request(url,{
        method:'GET',headers:{Authorization:'Bearer '+token},redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(15000),
      });
    }catch{throw Error('Legacy OAuth KV request failed');}
  }
  const discard=(response:Response)=>{void response.body?.cancel().catch(()=>{});};
  const accepted=(response:Response)=>{
    if(response.ok)return;
    discard(response);
    throw Error('Legacy OAuth KV HTTP '+response.status);
  };

  return Object.freeze({
    async get(key:string):Promise<string|null>{
      if(!key||key==='.'||key==='..'||encoder.encode(key).length>512)
        throw TypeError('Invalid legacy OAuth KV key');
      const response=await read(new URL(base+'/values/'+encodeURIComponent(key)));
      if(response.status===404){discard(response);return null;}
      accepted(response);
      try{return await response.text();}
      catch{throw Error('Legacy OAuth KV value could not be read');}
    },
    async list({prefix,cursor,limit}:ListOptions={}):Promise<ListResult>{
      if(limit!==undefined&&(!Number.isInteger(limit)||limit<1||limit>1000))
        throw TypeError('Legacy OAuth KV list limit must be 1–1000');
      if(cursor?.startsWith(marker)){
        const page=await unpack(cursor,prefix??'');
        return listResult(page.keys,page.next,page.prefix,limit);
      }
      const url=new URL(base+'/keys');
      if(prefix!==undefined)url.searchParams.set('prefix',prefix);
      if(cursor)url.searchParams.set('cursor',cursor);
      if(limit!==undefined)url.searchParams.set('limit',String(Math.max(10,limit)));
      const response=await read(url);
      accepted(response);
      let page:{success?:boolean;result?:ListedKey[];result_info?:{cursor?:unknown}};
      try{page=await response.json() as typeof page;}
      catch{throw Error('Invalid legacy OAuth KV list response');}
      const next=page?.result_info?.cursor??'';
      if(page?.success!==true||!Array.isArray(page.result)||typeof next!=='string'||(next&&next===cursor)||
         page.result.some(key=>typeof key?.name!=='string'||!key.name||
           (key.expiration!==undefined&&(!Number.isSafeInteger(key.expiration)||key.expiration<0))))
        throw Error('Invalid legacy OAuth KV list response');
      const keys=page.result.map(({name,expiration,metadata})=>({
        name,...(expiration===undefined?{}:{expiration}),...(metadata===undefined?{}:{metadata}),
      }));
      return listResult(keys,next,prefix??'',limit);
    },
  });
}

/** The fixed installer sets the digest only after the backing writer fence and
 * the original plus both standby manifests have been checked. Once published,
 * a miss is local, including when an older remote-read secret remains bound. */
export function inheritedOAuth(env:{
  PILOT_OAUTH_STORE?:string; BRIDGE_ADOPT_SHARED?:string; BRIDGE_VERIFIED_OAUTH_DIGEST?:string;
  BRIDGE_LEGACY_OAUTH_ACCOUNT_ID?:string; BRIDGE_LEGACY_OAUTH_NAMESPACE_ID?:string;
  BRIDGE_LEGACY_OAUTH_READ_TOKEN?:string; OAUTH_KV:KVNamespace
}){
  const stamp=env.BRIDGE_VERIFIED_OAUTH_DIGEST;
  if(stamp!==undefined){
    if(!/^[a-f0-9]{64}$/.test(stamp)||env.PILOT_OAUTH_STORE!=='1')throw Error('invalid durable OAuth installation');
    return undefined;
  }
  const initial=env.BRIDGE_ADOPT_SHARED==='1',accountId=env.BRIDGE_LEGACY_OAUTH_ACCOUNT_ID,
    namespaceId=env.BRIDGE_LEGACY_OAUTH_NAMESPACE_ID,token=env.BRIDGE_LEGACY_OAUTH_READ_TOKEN;
  if((initial||accountId||namespaceId||token)&&env.PILOT_OAUTH_STORE!=='1')throw Error('original OAuth reads require the durable OAuth journal');
  if(initial)return {
    get:(key:string)=>env.OAUTH_KV.get(key),
    list:async (options:Parameters<KVNamespace['list']>[0])=>{
      const page=await env.OAUTH_KV.list(options);return {...page,cursor:page.list_complete?'':page.cursor};
    }
  };
  return accountId||namespaceId||token?legacyOAuthKV({accountId:accountId??'',namespaceId:namespaceId??'',token:token??''}):undefined;
}
