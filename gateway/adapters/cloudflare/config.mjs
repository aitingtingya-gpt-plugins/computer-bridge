/** Generate explicit Pages bindings. Provisioning/migration stays in the owning
 * account's Hub Worker. Never put `migrations` on a Pages deployment. */
export function pagesConfiguration({projectName, publicOrigin, nodeId, hubScript, hubClass = 'FailoverPilotHub',
  oauthNamespaceId, generation, hubName = `epoch-${generation}`, outputDirectory = './dist', initialShared = false, originTokenSha256}) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(projectName) || !nodeId || !projectName || !hubScript || !originTokenSha256&&!oauthNamespaceId || !Number.isSafeInteger(generation) || generation < 0 ||
      hubName !== (initialShared ? 'shared' : `epoch-${generation}`) ||
      (initialShared && (generation !== 0 || hubClass !== 'ComputerHub')) || new URL(publicOrigin).origin !== publicOrigin)
    throw TypeError('Pages requires an explicit admitted epoch and same-account Hub/KV identities');
  if(originTokenSha256!==undefined&&!/^[a-f0-9]{64}$/.test(originTokenSha256))throw Error('invalid origin credential digest');
  return {
    name: projectName, pages_build_output_dir: outputDirectory,
    compatibility_date: '2026-10-28', compatibility_flags: ['nodejs_compat', 'global_fetch_strictly_public'],
    vars: {...(originTokenSha256?{BRIDGE_FIXED_INGRESS:'1',BRIDGE_ORIGIN_SHA256:originTokenSha256}:{}),PUBLIC_URL: publicOrigin, BRIDGE_HUB_NAME: hubName, BRIDGE_NODE_ID: nodeId, BRIDGE_GENERATION: String(generation), BRIDGE_CONTROL_ORIGIN: `https://${projectName}.pages.dev`, BRIDGE_INITIAL_SHARED: String(initialShared)},
    services: [{binding: 'HUB_CONTROL', service: hubScript}],
    durable_objects: {bindings: [{name: 'HUB', class_name: hubClass, script_name: hubScript}]},
    kv_namespaces: originTokenSha256?[]:[{binding: 'OAUTH_KV', id: oauthNamespaceId}],
  };
}
