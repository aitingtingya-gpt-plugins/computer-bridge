const tag = 'computer-bridge-route-v1';
const recordState = record => {
  let state;
  try { state = JSON.parse(record.comment); } catch { throw Error('DNS route has no pinned Bridge generation'); }
  if (state.kind !== tag || typeof state.targetId !== 'string' || !Number.isSafeInteger(state.generation) || state.generation < 0)
    throw Error('DNS route generation is invalid');
  return state;
};

/** Cloudflare API credentials are injected by the application composition root.
 * dnsRequest(path, init) is scoped to the single owning zone.
 * pagesRequest(node, path, init) is scoped to that node's account.
 * Both return the Cloudflare JSON `result`, not the response envelope.
 * No API secret enters core config, DNS metadata or browser bindings.
 */
export function createPagesRouteDriver({publicOrigin, zoneId, recordId, nodes, dnsRequest, pagesRequest, probe = fetch,
  deploymentFor = (node, generation) => node.deployments?.[generation] ?? node.deploymentId}) {
  const origin = new URL(publicOrigin);
  if (origin.protocol !== 'https:' || origin.origin !== publicOrigin || !zoneId || !recordId ||
      typeof dnsRequest !== 'function' || typeof pagesRequest !== 'function') throw TypeError('invalid Pages route configuration');
  const targets = new Map(nodes.map(node => [node.id, Object.freeze({...node})]));
  if (targets.size !== nodes.length) throw TypeError('duplicate Pages node');
  const endpoint = `/zones/${zoneId}/dns_records/${recordId}`;
  const content = node => new URL(node.origin).hostname;
  async function current() {
    const record = await dnsRequest(endpoint, {method: 'GET'});
    const state = recordState(record);
    const node = targets.get(state.targetId);
    if (!node || record.type !== 'CNAME' || record.name !== origin.hostname || record.content !== content(node))
      throw Error('canonical DNS record disagrees with its Bridge route generation');
    return {record, state};
  }
  const checkIntent = intent => {
    if (intent.publicOrigin !== publicOrigin || !targets.has(intent.targetId) || !targets.has(intent.sourceId) ||
        !Number.isSafeInteger(intent.generation) || intent.generation < 1 || !intent.migrationId)
      throw Error('invalid Pages route intent');
  };
  const baseFor = node => `/accounts/${node.accountId}/pages/projects/${node.projectName}`;
  const domainPath = node => `${baseFor(node)}/domains/${origin.hostname}`;
  async function domainFor(node) {
    try { return await pagesRequest(node, domainPath(node), {method: 'GET'}); }
    catch (error) { if (error.status === 404) return null; throw error; }
  }
  async function targetReady(intent) {
      const node = targets.get(intent.targetId);
      const base = baseFor(node);
      const deploymentId = await deploymentFor(node, intent.generation);
      if (!deploymentId) throw Error('target generation has no pinned Pages deployment');
      const deployment = await pagesRequest(node, `${base}/deployments/${deploymentId}`, {method: 'GET'});
      if (deployment.environment !== 'production' || deployment.latest_stage?.status !== 'success' ||
          deployment.env_vars?.BRIDGE_HUB_NAME?.value !== `epoch-${intent.generation}` ||
          deployment.env_vars?.PUBLIC_URL?.value !== publicOrigin)
        throw Error('target Pages deployment does not pin the admitted generation and public origin');
      const project = await pagesRequest(node, base, {method: 'GET'});
      if (project.canonical_deployment?.id !== deploymentId)
        throw Error('pinned Pages deployment is not the production deployment');
  }
  async function verifyLive(url, intent) {
    const response = await probe(new URL('/.well-known/computer-bridge-route', url), {
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw Error('Pages live route is unavailable');
    const data = await response.json();
    if (data.targetId !== intent.targetId || data.generation !== intent.generation ||
        data.migrationId !== intent.migrationId || !['waiting','staging','active'].includes(data.phase))
      throw Error('Pages live hostname does not serve the intended generation');
    return data;
  }
  return Object.freeze({
    async preflight(intent) {
      checkIntent(intent);
      const {state} = await current();
      if (state.targetId !== intent.sourceId || state.generation !== intent.generation - 1)
        throw Error('canonical Pages route does not identify the predecessor');
      const predecessor = targets.get(intent.sourceId);
      if (predecessor.managedDomain !== true || targets.get(intent.targetId).managedDomain !== true)
        throw Error('cold Pages handoff requires prior managed-domain initialization');
      const sourceDomain = await domainFor(predecessor);
      if (sourceDomain?.name !== origin.hostname || sourceDomain.status !== 'active')
        throw Error('predecessor Pages domain is not the managed canonical binding');
      await targetReady(intent);
      const tls = await probe(new URL('/.well-known/computer-bridge-route', targets.get(intent.targetId).origin), {
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000)});
      if (tls.status !== 503 && !tls.ok) throw Error('target Pages TLS endpoint is unavailable');
    },
    async readback(intent) {
      checkIntent(intent);
      const {state} = await current();
      // The predecessor is a control-plane read even when its writer is fenced.
      // Publication confirmation additionally proves public DNS/TLS/application.
      if (state.targetId === intent.targetId && state.generation === intent.generation) {
        await targetReady(intent);
        const domain = await domainFor(targets.get(intent.targetId));
        if (domain?.name !== origin.hostname || domain.status !== 'active')
          throw Error('published Pages custom domain is not active');
        return verifyLive(publicOrigin, intent);
      }
      return {targetId: state.targetId, generation: state.generation};
    },
    async publish(intent) {
      checkIntent(intent);
      const {record, state} = await current();
      if (state.targetId === intent.targetId && state.generation === intent.generation) return;
      if (state.targetId !== intent.sourceId || state.generation !== intent.generation - 1)
        throw Error('canonical Pages route changed outside this migration');
      const node = targets.get(intent.targetId);
      await verifyLive(node.origin, intent);
      await targetReady(intent);
      const predecessor = targets.get(intent.sourceId);
      if (predecessor.managedDomain !== true || node.managedDomain !== true)
        throw Error('cold Pages handoff requires prior managed-domain initialization');
      // Coordinator has already durably persisted publication pending. These
      // operations reconcile their own resource state after an unknown response.
      if (await domainFor(predecessor))
        await pagesRequest(predecessor, domainPath(predecessor), {method: 'DELETE'});
      if (!await domainFor(node))
        await pagesRequest(node, `${baseFor(node)}/domains`, {method: 'POST', body: JSON.stringify({name: origin.hostname})});
      await dnsRequest(endpoint, {method: 'PATCH', body: JSON.stringify({
        type: 'CNAME', name: origin.hostname, content: content(node), proxied: false, ttl: record.ttl,
        comment: JSON.stringify({kind: tag, targetId: intent.targetId, generation: intent.generation,
          migrationId: intent.migrationId}),
      })});
    },
  });
}

/** A narrow API client for adapter composition; tokens stay in this closure. */
export function scopedCloudflareRequest({token, prefix, fetcher = fetch}) {
  if (!token || !prefix.startsWith('/')) throw TypeError('Cloudflare API token and scope prefix required');
  return async (path, init = {}) => {
    if (path !== prefix && !path.startsWith(prefix + '/')) throw Error('Cloudflare API request outside configured scope');
    const headers = new Headers(init.headers);
    headers.set('Authorization', 'Bearer ' + token);
    if (init.body) headers.set('Content-Type', 'application/json');
    const response = await fetcher('https://api.cloudflare.com/client/v4' + path,
      {...init, headers, redirect: 'error', signal: AbortSignal.timeout(15000)});
    const raw = await response.text();
    if (init.method === 'DELETE' && response.ok && !raw.trim()) return null;
    let payload;
    try { payload = JSON.parse(raw); } catch {}
    if (!response.ok || payload?.success !== true) {
      const error = Error('Cloudflare API HTTP ' + response.status); error.status = response.status; throw error;
    }
    return payload.result;
  };
}
