const text=new TextEncoder(), decodeText=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const encode=(b:Uint8Array)=>btoa(Array.from(b,c=>String.fromCharCode(c)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const decode=(s:string):Uint8Array<ArrayBuffer>=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));

export function clusterSessionSigner(wrap:string|undefined,origin:string){
  if(!wrap||!/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(wrap))return null;
  const additionalData=text.encode('computer-bridge:cluster:sealed-session-signer:v1\0'+origin);
  const key=crypto.subtle.importKey('raw',decode(wrap),'AES-GCM',false,['encrypt','decrypt']);
  return {
    async seal(secret:string){
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},await key,text.encode(secret)));
      return {nonce:encode(iv),ciphertext:encode(ciphertext)};
    },
    async open(value:unknown):Promise<string|null>{
      const row=value as {nonce?:unknown;ciphertext?:unknown}|null;
      if(typeof row?.nonce!=='string'||!/^[A-Za-z0-9_-]{16}$/.test(row.nonce)||
        typeof row.ciphertext!=='string'||!/^[A-Za-z0-9_-]+$/.test(row.ciphertext))return null;
      try{
        const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(row.nonce),additionalData},await key,decode(row.ciphertext));
        return decodeText.decode(bytes)||null;
      }catch{return null;}
    },
  };
}
