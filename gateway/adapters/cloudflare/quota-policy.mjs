import {cloudflareUsage} from './analytics.mjs';
import {cloudflareSyncPolicy, cloudflareDailyEvent, cloudflareQuotaVerdict} from './billing-window.mjs';
import {configNodes, quotaStatus} from '../../failover/rotation.mjs';
import {budgetedPagedSnapshot,pinnedSnapshotReadUnits} from '../../failover/transfer-paged-snapshot.mjs';

export const replicationOperations = Object.freeze(['bounds', 'cursor', 'read_delta', 'apply_delta',
  'read_snapshot', 'replace_snapshot', 'capture_snapshot', 'pin_snapshot', 'renew_snapshot', 'read_snapshot_page',
  'snapshot_status', 'abort_snapshot', 'begin_snapshot', 'write_snapshot_page', 'publish_snapshot']);
const day = at => new Date(at).toISOString().slice(0, 10);
const positive = n => Number.isFinite(n) && n > 0;
const nonnegative = n => Number.isFinite(n) && n >= 0;

/** Account-wide measured usage plus an explicit deployment cost model. Limits,
 * burn allowances and per-operation costs are deployment facts, never inferred
 * from a successful API request or defaulted to an unlimited plan. */
export function createCloudflareQuotaPolicy(settings, {usageTokenFor, ledger, fetcher = fetch, clock = Date.now} = {}) {
  if (typeof usageTokenFor !== 'function' || typeof ledger !== 'function') throw Error('usage credentials and durable quota ledger are required');
  const cfg = settings.quota, cacheMs = cfg?.cacheMs ?? 5000;
  const reserveWindowMs = cfg?.reserveWindowMs ?? 300000;
  if (!Number.isSafeInteger(cacheMs) || cacheMs < 0 || cacheMs > 30000 ||
      !Number.isSafeInteger(reserveWindowMs) || reserveWindowMs < 0) throw Error('invalid Cloudflare quota sampling intervals');
  const nodes = configNodes(settings.nodes.map(n => ({id: n.id, pool: n.accountId, dimensions: n.quota?.dimensions})));
  const originals = new Map(settings.nodes.map(n => [n.id, n])), pools = new Map();
  const vector = (value, dimensions, label, allowZero = false) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).some(k => !dimensions.some(d => d.key === k)) ||
        Object.values(value).some(n => !nonnegative(n)) || (!allowZero && !Object.values(value).some(positive)))
      throw Error('invalid Cloudflare quota cost: ' + label);
    return value;
  };
  for (const n of nodes) {
    const raw = originals.get(n.id), q = raw.quota;
    if (!/^[a-f0-9]{32}$/i.test(n.pool) || !n.dimensions.some(d => d.key === 'workers')) throw Error('account-wide workers quota is required');
    if(n.dimensions.some(d=>d.serviceThreshold!==undefined&&!(Number.isFinite(d.serviceThreshold)&&d.serviceThreshold>0&&d.serviceThreshold<=1)))
      throw Error('invalid Cloudflare service threshold');
    for (const d of n.dimensions) if (!['workers', 'do_writes'].includes(d.key) && !q.queries?.some(x => x.key === d.key))
      throw Error('missing Analytics query for quota dimension ' + d.key);
    for (const op of replicationOperations) {
      const cost = q.operationCosts?.[op];
      vector(cost?.base ?? {}, n.dimensions, op + '.base', true);
      vector(cost?.perUnit ?? {}, n.dimensions, op + '.perUnit', true);
      if (![...Object.values(cost?.base ?? {}), ...Object.values(cost?.perUnit ?? {})].some(positive))
        throw Error('missing positive quota cost for ' + op);
    }
    // Core apply_delta units are mutation operations, including deletes and
    // alarms, rather than transaction count. Metadata overhead belongs in base
    // and the conservative per-operation multiplier.
    if (n.dimensions.some(d => d.key === 'do_writes') && !positive(q.operationCosts.apply_delta.perUnit?.do_writes))
      throw Error('apply_delta must price each mutation in do_writes');
    for (const side of ['source', 'target']) vector(q.transferCosts?.[side], n.dimensions, 'transfer.' + side);
    // Sharing an account also means sharing its cost/usage model and ledger.
    const signature = JSON.stringify(q);
    if (pools.has(n.pool) && pools.get(n.pool).signature !== signature) throw Error('shared account quota models differ');
    pools.set(n.pool, {node: raw, dimensions: n.dimensions, signature});
  }
  const snapshot = cfg?.snapshot;
  if (!snapshot || !['maxRows', 'maxBytes', 'readUnits', 'ttlMs'].every(k => Number.isSafeInteger(snapshot[k]) && snapshot[k] > 0) ||
      snapshot.readUnits < pinnedSnapshotReadUnits || typeof snapshot.lineage !== 'string' || !snapshot.lineage)
    throw Error('bounded paged snapshot settings are required');
  const cache = new Map();
  const measurePool = pool => {
    const entry = pools.get(pool); if (!entry) throw Error('unknown quota account');
    const at = clock(), previous = cache.get(pool);
    if (previous && previous.day === day(at) && (previous.pending || at - previous.at <= cacheMs)) return previous.promise;
    const current = {day: day(at), at, pending: true};
    current.promise = Promise.resolve().then(async () => cloudflareUsage({account: pool,
      token: await usageTokenFor(entry.node.id), dimensions: entry.dimensions, queries: entry.node.quota.queries ?? []},
    {fetcher, now: clock, timeoutMs: cfg.timeoutMs ?? 8000})).then(sample => {
      current.at = sample.at; current.pending = false; return sample;
    }, error => {if (cache.get(pool) === current) cache.delete(pool); throw error;});
    cache.set(pool, current); return current.promise;
  };
  const getBudget = async ({pool}) => {
    const entry = pools.get(pool); if (!entry) return null;
    const sample = await measurePool(pool), at = clock();
    if (day(sample.at) !== day(at) || sample.at > at || at - sample.at > 60000) return null;
    const budget = {};
    for (const d of entry.dimensions) {
      if (!nonnegative(sample.used[d.key])) return null;
      // Keep sync inside the configured account threshold, including analytics
      // lag and the larger of inbound/outbound migration reserve.
      budget[d.key] = Math.max(0, Math.floor((d.threshold ?? .9) * d.limit - sample.used[d.key] -
        Math.max(d.migrateOut, d.migrateIn) - d.burnPerMs * (at - sample.at + reserveWindowMs)));
    }
    return budget;
  };
  const getCost = ({pool, operation, units, transferSide}) => {
    const q = pools.get(pool)?.node.quota; if (!q) return null;
    if (operation === 'transfer') return q.transferCosts[transferSide] ?? null;
    if (!Number.isSafeInteger(units) || units < 1 || !replicationOperations.includes(operation)) return null;
    const model = q.operationCosts[operation], keys = new Set([...Object.keys(model.base ?? {}), ...Object.keys(model.perUnit ?? {})]);
    const cost=Object.fromEntries([...keys].map(k=>[k,(model.base?.[k]??0)+units*(model.perUnit?.[k]??0)]));
    // A new COW before-image and pin counters can both write per unique key.
    if(operation==='capture_snapshot'&&pools.get(pool).dimensions.some(d=>d.key==='do_writes'))
      cost.do_writes=Math.max(cost.do_writes??0,2*units+1);
    return cost;
  };
  // A fresh planner observes new real usage; its debit lives in the common
  // durable UTC-day/account ledger, so retries/restarts cannot reset capacity.
  const quote = async request => {
    const cycle = day(clock()), cost = getCost(request);
    if(!cost) return null;
    const budget = await getBudget(request).catch(()=>null);
    if(!budget || cycle!==day(clock())) return null;
    return {scope:JSON.stringify(['cloudflare:'+cycle,request.pool]),budget,cost,request};
  };
  const reserve = async request => {
    const q=await quote(request);
    return q ? ledger(q.scope,q.budget,q.cost,q.request) : false;
  };
  return {
    quote,
    calendar: cloudflareSyncPolicy(cfg.calendar), dailyEvent: now => cloudflareDailyEvent(now, cfg.calendar),
    quotaVerdict: (node, sample) => cloudflareQuotaVerdict(node, sample,
      quotaStatus(node.dimensions, sample, clock(), {maxAgeMs: 60000, reserveWindowMs})),
    dimensions: n => nodes.find(x => x.id === n.id)?.dimensions,
    measure: n => measurePool(originals.get(n.id)?.accountId), quota: {reserve},
    reserveTransfer: async request => {
      if (!pools.has(request.sourcePool) || !pools.has(request.targetPool)) return false;
      const entries=await Promise.all([[request.sourcePool,'source'],[request.targetPool,'target']].map(
        ([pool,transferSide])=>quote({...request,pool,operation:'transfer',transferSide,
          reservationId:request.reservationId&&request.reservationId+':'+transferSide})));
      if(entries.some(e=>!e)||entries.some(e=>JSON.parse(e.scope)[0]!=='cloudflare:'+day(clock())))return false;
      // Both sides are evaluated and debited in one storage transaction.
      return ledger.batch(entries);

    },
    pagedSnapshot: budgetedPagedSnapshot({lineage: snapshot.lineage, pinLimits: ({now}) => ({
      maxRows: snapshot.maxRows, maxBytes: snapshot.maxBytes, readUnits: snapshot.readUnits, expiresAt: now + snapshot.ttlMs})}),
  };
}
