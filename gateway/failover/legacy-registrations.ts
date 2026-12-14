import type {Store} from '../src/runtime';
import {oauthStorageKey,type LegacyOAuthRead,type OAuthRecord} from './bridge-oauth-store.ts';

type Witness={key:string;sha256:string};
const encoder=new TextEncoder();
export async function registrationDigest(key:string,record:OAuthRecord){
  const data=encoder.encode(JSON.stringify([key,record.value,record.expires,record.metadata]));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
}

/** The caller sends fingerprints from a second reader, never replacement values.
 * Only copy absent client registrations. Existing local records (including a
 * revocation or an expired replacement) win as they do on ordinary requests. */
export async function reconcileRegistrations(store:Store,legacy:LegacyOAuthRead,input:{mode:'compare'|'copy';entries:Witness[]}){
  if(!input||!['compare','copy'].includes(input.mode)||!Array.isArray(input.entries)||
    input.entries.length<1||input.entries.length>8||new Set(input.entries.map(e=>e?.key)).size!==input.entries.length||
    input.entries.some(e=>typeof e?.key!=='string'||!e.key.startsWith('client:')||e.key.length<=7||
      encoder.encode(e.key).length>512||!/^[a-f0-9]{64}$/.test(e.sha256)))throw Error('invalid_registration_witness');
  const records=await Promise.all(input.entries.map(async({key,sha256})=>{
    const [page,value]=await Promise.all([legacy.list({prefix:key,limit:1}),legacy.get(key)]);
    const item=page.keys.find(k=>k.name===key);
    if(!item||value===null)throw Error('registration_source_missing');
    const record={value,expires:item.expiration??null,metadata:item.metadata??null};
    if(await registrationDigest(key,record)!==sha256)throw Error('registration_source_differs');
    return {key:oauthStorageKey(key),record};
  }));
  return store.transaction(async tx=>{
    const result={missing:0,copied:0,identical:0,overridden:0};
    for(const {key,record} of records){
      const prior=await tx.get<OAuthRecord>(key);
      if(prior===undefined){
        result.missing++;
        if(input.mode==='copy'){await tx.put(key,record);result.copied++;}
      }else if(prior.value===record.value&&prior.expires===record.expires&&JSON.stringify(prior.metadata)===JSON.stringify(record.metadata))
        result.identical++;
      else result.overridden++;
    }
    return result;
  });
}
