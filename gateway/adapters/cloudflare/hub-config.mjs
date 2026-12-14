import {isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';

const main = fileURLToPath(new URL('./worker.ts', import.meta.url));
const accountId = /^[a-f0-9]{32}$/i;
const secretName = /(?:PASSWORD|SECRET|TOKEN|_KEY)$/i;

/** Prepare one existing Cloudflare Worker for the managed Hub, with its existing
 * routes and storage lineage. This returns data only; it does not write, deploy,
 * provision secrets, change routes or authorize a cutover. */
export function cloudflareHubConfiguration({nodeId, config, publicOrigin, legacyOAuth, verifiedOAuth, assetsDirectory, sourceId = legacyOAuth?.sourceId}) {
  if (![nodeId, sourceId].every(id => typeof id === 'string' && id.length))
    throw TypeError('Supply both nodeId and the initial sourceId');
  const adoption = nodeId === sourceId;
  const origin = URL.parse(publicOrigin);
  if (origin?.protocol !== 'https:' || origin.origin !== publicOrigin)
    throw TypeError('Hub configuration requires the pinned canonical HTTPS origin');
  if (!config?.name || !accountId.test(config.account_id) || config.env || config.define || config.build?.command)
    throw TypeError('Hub configuration requires a single existing Wrangler Worker without build or environment overrides');
  if (!accountId.test(legacyOAuth?.accountId) || !accountId.test(legacyOAuth?.namespaceId))
    throw TypeError('Hub configuration requires the original OAuth account and namespace IDs');
  if (Object.keys(config.vars ?? {}).some(name => secretName.test(name)))
    throw TypeError('Use Cloudflare secret bindings instead of plaintext Hub credentials');
  const hubs = config.durable_objects?.bindings?.filter(binding => binding.name === 'HUB');
  const oauth = (config.kv_namespaces??[]).filter(binding => binding.binding === 'OAUTH_KV');
  const alreadyDetached=!!verifiedOAuth&&config.vars?.PILOT_OAUTH_STORE==='1'&&config.vars?.BRIDGE_VERIFIED_OAUTH_DIGEST===verifiedOAuth.digest&&oauth.length===0;
  if (hubs?.length !== 1 || hubs[0].script_name ||
      !['ComputerHub', ...(!adoption ? ['FailoverPilotHub'] : [])].includes(hubs[0].class_name) ||
      (!alreadyDetached && (oauth.length !== 1 || !accountId.test(oauth[0].id))))
    throw TypeError('Hub configuration must preserve existing local HUB and OAUTH_KV bindings');
  if (adoption ? config.account_id !== legacyOAuth.accountId || (!alreadyDetached && oauth[0].id !== legacyOAuth.namespaceId) ||
      config.vars?.PUBLIC_URL !== publicOrigin : config.account_id === legacyOAuth.accountId)
    throw TypeError('Hub configuration does not match the original identity and adopted origin');
  if ((config.assets || assetsDirectory !== undefined) && (typeof assetsDirectory !== 'string' || !isAbsolute(assetsDirectory)))
    throw TypeError('Hub assets require an explicit absolute build directory');

  const vars = {
    ...config.vars, BRIDGE_NODE_ID:nodeId, PUBLIC_URL: publicOrigin, PILOT_BUSINESS_REPLICATION: '1',
    PILOT_PAGED_SNAPSHOTS: '1', PILOT_OAUTH_STORE: '1', BRIDGE_REQUIRE_CLUSTER_SIGNER: '1',
    BRIDGE_ADOPT_SHARED: adoption ? '1' : '0',
  };
  const required = new Set([...(config.secrets?.required ?? []), 'BRIDGE_SECRET', 'PILOT_CONTROL_TOKEN', 'PILOT_ORIGIN_TOKEN',
    'BRIDGE_CLUSTER_WRAP_KEY']);
  if(verifiedOAuth){
    if(verifiedOAuth.namespace!==legacyOAuth.namespaceId||verifiedOAuth.sourceId!==sourceId||verifiedOAuth.generation!==0||
      !Number.isSafeInteger(verifiedOAuth.through)||verifiedOAuth.through<0||!verifiedOAuth.watermark||
      verifiedOAuth.backingWritersFenced!==true||!Number.isSafeInteger(verifiedOAuth.rows)||verifiedOAuth.rows<0||
      !/^[a-f0-9]{64}$/.test(verifiedOAuth.digest))throw TypeError('wrong original OAuth seal for this installation');
    vars.BRIDGE_VERIFIED_OAUTH_DIGEST=verifiedOAuth.digest;
  }
  if (adoption || vars.BRIDGE_VERIFIED_OAUTH_DIGEST) {
    delete vars.BRIDGE_LEGACY_OAUTH_ACCOUNT_ID;
    delete vars.BRIDGE_LEGACY_OAUTH_NAMESPACE_ID;
    required.delete('BRIDGE_LEGACY_OAUTH_READ_TOKEN');
  } else {
    vars.BRIDGE_LEGACY_OAUTH_ACCOUNT_ID = legacyOAuth.accountId;
    vars.BRIDGE_LEGACY_OAUTH_NAMESPACE_ID = legacyOAuth.namespaceId;
    required.add('BRIDGE_LEGACY_OAUTH_READ_TOKEN');
  }
  return {
    ...config, main, vars, ...(verifiedOAuth?{kv_namespaces:(config.kv_namespaces??[]).filter(binding=>binding.binding!=='OAUTH_KV'&&binding.id!==(adoption?legacyOAuth.namespaceId:oauth[0]?.id))} : {}), secrets: {required: [...required]},
    ...(assetsDirectory ? {assets: {html_handling: 'none', ...config.assets, directory: assetsDirectory}} : {}),
  };
}
