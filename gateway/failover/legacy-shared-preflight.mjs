/** Pure read-only check for the legacy shared-object compatibility upgrade.
 * A matching class/namespace positively rules out one wrong-storage deployment,
 * but never proves that the candidate's runtime will address 'shared', retain
 * OAuth semantics, or enforce a durable source fence.
 */
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const cfIdentity=/^[0-9a-f]{32}$/i;

function bindingMap(settings){
  const list=settings?.bindings;
  if(!Array.isArray(list))return null;
  const map=new Map();
  for(const row of list){
    if(typeof row?.name!=='string'||!row.name||typeof row.type!=='string'||map.has(row.name))return null;
    map.set(row.name,row);
  }
  return map;
}
function stringSet(xs){return Array.isArray(xs)&&xs.every(x=>typeof x==='string')?[...new Set(xs)].sort().join(','):null;}
function comparable(value){
  if(Array.isArray(value))return value.map(comparable);
  if(value&&typeof value==='object')
    return Object.fromEntries(Object.keys(value).sort().map(k=>[k,comparable(value[k])]));
  return value;
}
const canonical=value=>JSON.stringify(comparable(value));
function bareOrigin(value){
  try{return typeof value==='string'&&value.startsWith('https://')&&new URL(value).origin===value;}
  catch{return false;}
}

/** The settings are readbacks for the *same* owner-verified Worker/account.
 * Fetching or authorizing a version, replacing assets and changing routes are
 * explicitly outside this helper. Cloudflare only discloses secret presence.
 */
export function checkLegacySharedBindings({current,candidate,canonicalOrigin}){
  const blockers=[];
  const a=bindingMap(current),b=bindingMap(candidate);
  if(!bareOrigin(canonicalOrigin))blockers.push('canonical_origin_not_pinned');
  if(!a||!b)return {compatibleBindings:false,blockers:[...blockers,'worker_binding_metadata_missing']};
  const hub=a.get('HUB'),targetHub=b.get('HUB');
  if(hub?.type!=='durable_object_namespace'||hub.class_name!=='ComputerHub'||
      !cfIdentity.test(hub.namespace_id??'')||hub.script_name)
    blockers.push('source_is_not_verified_legacy_computerhub');
  if(targetHub?.type!=='durable_object_namespace'||targetHub.class_name!=='ComputerHub'||
      !hub?.namespace_id||targetHub.namespace_id!==hub.namespace_id||targetHub.script_name)
    blockers.push('candidate_does_not_preserve_exact_shared_hub_namespace');
  const kv=a.get('OAUTH_KV'),targetKv=b.get('OAUTH_KV');
  if(kv?.type!=='kv_namespace'||!cfIdentity.test(kv.namespace_id??'')||
      targetKv?.type!=='kv_namespace'||targetKv.namespace_id!==kv?.namespace_id)
    blockers.push('legacy_oauth_namespace_not_preserved');
  if(a.get('PUBLIC_URL')?.type!=='plain_text'||a.get('PUBLIC_URL')?.text!==canonicalOrigin||
      b.get('PUBLIC_URL')?.type!=='plain_text'||b.get('PUBLIC_URL')?.text!==canonicalOrigin)
    blockers.push('public_origin_mismatch');
  if(a.get('BRIDGE_SECRET')?.type!=='secret_text'||b.get('BRIDGE_SECRET')?.type!=='secret_text')
    blockers.push('signing_secret_binding_not_preserved');
  for(const [name,old] of a){
    const proposed=b.get(name);
    if(!proposed||proposed.type!==old.type){
      blockers.push('existing_binding_not_preserved');break;
    }
    // API readbacks don't reveal secrets. Compare all visible behavior for
    // retained service/namespace/text bindings; never print the actual values.
    if(old.type!=='secret_text'&&old.type!=='secret_key'&&canonical(proposed)!==canonical(old)){
      blockers.push('existing_binding_value_differs');break;
    }
  }
  if(typeof current?.compatibility_date!=='string'||current.compatibility_date!==candidate?.compatibility_date||
      stringSet(current.compatibility_flags)===null||
      stringSet(current.compatibility_flags)!==stringSet(candidate.compatibility_flags))
    blockers.push('worker_compatibility_settings_changed');
  return {compatibleBindings:blockers.length===0,blockers};
}

/** Only the artifact intake check, not a substitute for verifying the actual
 * permanent fence and legacy-OAuth consistency before opening any target.
 */
export function checkLegacyArchiveOrigin({archive,frozenSource}){
  if(archive?.liveCopy!==false)return {eligible:false,blocker:'live_copy_is_never_final'};
  if(frozenSource?.phase!=='frozen'||frozenSource.permanent!==true||
      typeof frozenSource.migrationId!=='string'||!frozenSource.migrationId||
      typeof frozenSource.watermark!=='string'||!frozenSource.watermark||
      archive.migrationId!==frozenSource.migrationId||archive.watermark!==frozenSource.watermark)
    return {eligible:false,blocker:'exact_durable_source_fence_not_verified'};
  if(archive.oauthAuthoritative!==true||frozenSource.oauthFenced!==true)
    return {eligible:false,blocker:'legacy_oauth_namespace_not_fenced_and_reconciled'};
  return {eligible:true,requiresSeparateDigestAndModuleReadiness:true};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [currentFile,candidateFile,canonicalOrigin]=process.argv.slice(2);
  if(!currentFile||!candidateFile||!canonicalOrigin){
    console.error('supply current settings, candidate settings, and the pinned canonical HTTPS origin');
    process.exitCode=2;
  }else{
    try{
      const read=async path=>{const v=JSON.parse(await readFile(path,'utf8'));return v.settings??v;};
      const current=await read(currentFile),candidate=await read(candidateFile);
      const check=checkLegacySharedBindings({current,candidate,canonicalOrigin});
      console.log(JSON.stringify({...check,productionChanged:false,cutoverAuthorized:false}));
      if(!check.compatibleBindings)process.exitCode=1;
    }catch{console.error('could not read pinned Worker settings');process.exitCode=2;}
  }
}
