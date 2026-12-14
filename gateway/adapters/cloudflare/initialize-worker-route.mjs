const kind = 'computer-bridge-route-v1';

/** One-time cold conversion of an explicitly pinned Worker custom domain to
 * Pages, serving that SAME existing shared writer. The caller's durable receipt
 * survives an unknown detach/DNS response. This preserves the active writer.
 * Repeated calls finish the same initialization; they never detach another app.
 */
export function createInitialWorkerRoute({publicOrigin, zoneId, node, originalWorker, dnsRequest,
  pagesRequest, workerRequest, receiptStore, probe = fetch}) {
  const host = new URL(publicOrigin).hostname;
  if (new URL(publicOrigin).origin !== publicOrigin || !publicOrigin.startsWith('https:') ||
      !node.id || node.origin !== `https://${node.projectName}.pages.dev` ||
      !originalWorker.domainId || !originalWorker.script || originalWorker.accountId !== node.accountId ||
      typeof receiptStore?.load !== 'function' || typeof receiptStore?.save !== 'function')
    throw TypeError('initial route requires exact original Worker and durable receipt');
  const domain = `/accounts/${node.accountId}/workers/domains/${originalWorker.domainId}`;
  const pagesBase = `/accounts/${node.accountId}/pages/projects/${node.projectName}`;
  const records = `/zones/${zoneId}/dns_records`;
  const identity = JSON.stringify({publicOrigin, zoneId, accountId: node.accountId, projectName: node.projectName,
    deploymentId: node.deploymentId, domainId: originalWorker.domainId, script: originalWorker.script});
  const getDomain = async () => {
    try {return await workerRequest(domain, {method: 'GET'});}
    catch (e) {if (e.status === 404) return null; throw e;}
  };
  const checkWorker = d => {
    if (d.id !== originalWorker.domainId || d.hostname !== host || d.zone_id !== zoneId ||
        d.service !== originalWorker.script || (d.environment && d.environment !== 'production'))
      throw Error('initial canonical Worker binding differs from the configured predecessor');
  };
  const getRecords = () => dnsRequest(records + '?name=' + encodeURIComponent(host), {method: 'GET'});
  const managed = r => {
    let state; try {state = JSON.parse(r.comment);} catch {return false;}
    return r.type === 'CNAME' && r.name === host && r.content === new URL(node.origin).hostname &&
      r.proxied === false && state.kind === kind && state.targetId === node.id && state.generation === 0;
  };
  async function ready(url) {
    const r = await probe(new URL('/.well-known/computer-bridge-route', url),
      {redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000)});
    if (!r.ok) throw Error('initial Pages writer is not ready');
    const j = await r.json();
    if (j.targetId !== node.id || j.generation !== 0) throw Error('initial Pages writer identity differs');
  }
  async function deployment() {
    const [p, d] = await Promise.all([pagesRequest(node, pagesBase, {method: 'GET'}),
      pagesRequest(node, `${pagesBase}/deployments/${node.deploymentId}`, {method: 'GET'})]);
    const vars = d.env_vars;
    if (`https://${p.subdomain}` !== node.origin || p.canonical_deployment?.id !== node.deploymentId ||
        d.id !== node.deploymentId || d.environment !== 'production' || d.latest_stage?.status !== 'success' ||
        vars?.PUBLIC_URL?.value !== publicOrigin || vars?.BRIDGE_HUB_NAME?.value !== 'shared' ||
        vars?.BRIDGE_INITIAL_SHARED?.value !== 'true' || vars?.BRIDGE_NODE_ID?.value !== node.id ||
        vars?.BRIDGE_GENERATION?.value !== '0' || vars?.BRIDGE_CONTROL_ORIGIN?.value !== node.origin ||
        d.durable_object_namespaces?.HUB?.service !== originalWorker.script ||
        d.durable_object_namespaces?.HUB?.class_name !== 'ComputerHub' ||
        d.services?.HUB_CONTROL?.service !== originalWorker.script)
      throw Error('initial Pages deployment does not bind the original shared ComputerHub writer');
    await ready(node.origin);
  }
  return Object.freeze({
    async publish() {
      await deployment();
      let receipt = await receiptStore.load();
      if (receipt && receipt.identity !== identity) throw Error('initial route receipt belongs to another predecessor');
      const old = await getDomain();
      if (old) checkWorker(old);
      let found = await getRecords();
      if (found.length > 1) throw Error('initial canonical hostname has multiple DNS records');
      if (!receipt) {
        if (!old || found.length !== 1) throw Error('initial original Worker/DNS predecessor is missing');
        receipt = {identity, phase: 'pending', originalRecord: found[0]};
        await receiptStore.save(receipt);
      } else if (found[0] && !managed(found[0]) &&
          JSON.stringify(found[0]) !== JSON.stringify(receipt.originalRecord))
        throw Error('initial canonical DNS changed outside this initialization');
      // Pending is durable before either the Worker binding or DNS changes.
      if (old) await workerRequest(domain, {method: 'DELETE'});
      let binding;
      try {binding = await pagesRequest(node, `${pagesBase}/domains/${host}`, {method: 'GET'});}
      catch (e) {if (e.status !== 404) throw e;}
      if (!binding) await pagesRequest(node, `${pagesBase}/domains`, {method: 'POST', body: JSON.stringify({name: host})});
      found = await getRecords();
      if (found.length > 1) throw Error('initial canonical DNS has multiple records after detach');
      if (found[0] && !managed(found[0]) && JSON.stringify(found[0]) !== JSON.stringify(receipt.originalRecord))
        throw Error('initial canonical DNS changed during detach');
      if (!found[0] || !managed(found[0])) {
        const value = {type: 'CNAME', name: host, content: new URL(node.origin).hostname, proxied: false, ttl: 60,
          comment: JSON.stringify({kind, targetId: node.id, generation: 0})};
        await dnsRequest(found[0] ? `${records}/${found[0].id}` : records,
          {method: found[0] ? 'PATCH' : 'POST', body: JSON.stringify(value)});
      }
      // A successful API write alone never confirms public TLS activation.
      const actual = await pagesRequest(node, `${pagesBase}/domains/${host}`, {method: 'GET'});
      if (actual.name !== host || actual.status !== 'active') throw Error('initial Pages domain activation pending');
      await ready(publicOrigin);
      const [record] = await getRecords();
      if (!record || !managed(record)) throw Error('initial canonical DNS readback differs');
      await receiptStore.save({...receipt, phase: 'complete', recordId: record.id});
      return {targetId: node.id, generation: 0, recordId: record.id};
    },
  });
}
