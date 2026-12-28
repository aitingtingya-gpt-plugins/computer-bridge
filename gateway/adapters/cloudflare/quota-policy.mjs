import {cloudflareUsage,cloudflareStorage} from './analytics.mjs';
import {cloudflareSyncPolicy, cloudflareDailyEvent, cloudflareQuotaVerdict} from './billing-window.mjs';
import {configNodes, quotaStatus} from '../../failover/rotation.mjs';
import {budgetedPagedSnapshot,pinnedSnapshotReadUnits} from '../../failover/transfer-paged-snapshot.mjs';
import {quoteFailure,transferBudget} from '../../failover/transfer-budget.mjs';

export const replicationOperations = Object.freeze(['bounds', 'cursor', 'read_delta', 'apply_delta',
  'read_snapshot', 'replace_snapshot', 'capture_snapshot', 'pin_snapshot', 'renew_snapshot', 'read_snapshot_page',
  'snapshot_status', 'abort_snapshot', 'begin_snapshot', 'write_snapshot_page', 'publish_snapshot']);
const day = at => new Date(at).toISOString().slice(0, 10);
const positive = n => Number.isFinite(n) && n > 0;
const nonnegative = n => Number.isFinite(n) && n >= 0;

/** Compute each spending cap independently of the actual cutover test. */
export function replicationAllowance(dimension,used,lag){
  const {limit,threshold=.9,migrateIn,migrateOut}=dimension;
  const reserve=Math.max(migrateIn,migrateOut),line=threshold*limit;
  const ceiling=Math.max(0,Math.min(line,limit-reserve));
  return {reserve,line,ceiling,legacy:Math.max(0,line-reserve),
    available:Math.max(0,Math.floor(ceiling-used-lag))};
}

/** Account-wide measured usage plus an explicit deployment cost model. Limits,
 * burn allowances and per-operation costs are deployment facts, never inferred
 * from a successful API request or defaulted to an unlimited plan. */
export function createCloudflareQuotaPolicy(settings, {usageTokenFor, ledger, fetcher = fetch, clock = Date.now} = {}) {
  if (typeof usageTokenFor !== 'function' || typeof ledger !== 'function') throw Error('usage credentials and durable quota ledger are required');
  const cfg = settings.quota, cacheMs = cfg?.cacheMs ?? 5000;
  const reserveWindowMs = cfg?.reserveWindowMs ?? 300000;
  if (!Number.isSafeInteger(cacheMs) || cacheMs < 0 || cacheMs > 30000 ||
      !Number.isSafeInteger(reserveWindowMs) || reserveWindowMs < 0) throw Error('invalid Cloudflare quota sampling intervals');
  const nodes = configNodes(settings.nodes.map(n => ({id: n.id, pool: n.accountId, dimensions: n.quota?.dimensions?.map(d=>({...d,threshold:d.threshold??.9}))})));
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
    if(q.transferCosts.delta)for(const side of ['source','target'])vector(q.transferCosts.delta[side],n.dimensions,'delta.'+side);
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
  const measurePool = (pool, {confirmAt} = {}) => {
    const entry = pools.get(pool); if (!entry) throw Error('unknown quota account');
    const read = async () => cloudflareUsage({account: pool,
      token: await usageTokenFor(entry.node.id), dimensions: entry.dimensions, queries: entry.node.quota.queries ?? []},
      {fetcher, now: clock, timeoutMs: cfg.timeoutMs ?? 8000, confirmAt});
    // Independent confirmation neither joins nor replaces the aggregate cache.
    if (confirmAt !== undefined) return read();
    const at = clock(), previous = cache.get(pool);
    if (previous && previous.day === day(at) && (previous.pending || at - previous.at <= cacheMs)) return previous.promise;
    const current = {day: day(at), at, pending: true};
    current.promise = read().then(sample => {
      current.at = sample.at; current.pending = false; return sample;
    }, error => {if (cache.get(pool) === current) cache.delete(pool); throw error;});
    cache.set(pool, current); return current.promise;
  };
  const calendar=cloudflareSyncPolicy(cfg.calendar);
  const getBudget = async (pool,entry,details) => {
    const sample = await measurePool(pool).catch(error=>{
      const partial=error.partialMeasurement;
      if(partial)Object.assign(details,{measuredAt:partial.at,used:partial.used,missing:partial.missing});
      throw error;
    }), at = clock();
    if (day(sample.at) !== day(at))return {status:'window_closed',reason:'window_closed'};
    if(sample.at > at || at - sample.at > 60000)return {status:'unknown',reason:'stale_usage'};
    details.measuredAt=sample.at;
    details.used=sample.used;
    const budget = {},lag={};
    for (const d of entry.dimensions) {
      if (!nonnegative(sample.used[d.key])) return {status:'unknown',reason:'invalid_usage',dimension:d.key};
      // Both limits apply to total spend. The portion above the switch
      // threshold already covers part (or all) of the migration reserve.
      lag[d.key]=d.burnPerMs*(at-sample.at+reserveWindowMs);
      budget[d.key]=replicationAllowance(d,sample.used[d.key],lag[d.key]).available;
    }
    details.lag=lag;
    return {budget};
  };
  const getCost = ({pool, operation, units, transferSide, transferKind, purpose}) => {
    const q = pools.get(pool)?.node.quota; if (!q) return null;
    if (operation === 'transfer') {
      if(transferKind==='verify'){
        // No pages, no local fork. Price status/version reads and sealing the alarm.
        const operation=transferSide==='source'?'bounds':'cursor';
        const cost=getCost({pool,operation,units:1});
        return Object.fromEntries(Object.entries(cost).map(([k,v])=>[k,4*v]));
      }
      // Delta and full are complete transfer envelopes, not per-mutation
      // tariffs. Delta includes the destination's local copy of the base.
      return (transferKind==='delta'?q.transferCosts.delta?.[transferSide]:null)??q.transferCosts[transferSide]??null;
    }
    const reclaim=operation==='reclaim_replica'||purpose==='reclaim_replica';
    if (!Number.isSafeInteger(units) || units < 1 || !(reclaim?units<=64:replicationOperations.includes(operation))) return null;
    const model = q.operationCosts[reclaim?'write_snapshot_page':operation], keys = new Set([...Object.keys(model.base ?? {}), ...Object.keys(model.perUnit ?? {})]);
    const cost=Object.fromEntries([...keys].map(k=>[k,(model.base?.[k]??0)+units*(model.perUnit?.[k]??0)]));
    // A sweep deletes at most 'units' physical rows and updates a cursor.
    // Do not charge the cost of encoding and inserting a replacement page.
    if(reclaim&&pools.get(pool).dimensions.some(d=>d.key==='do_writes'))cost.do_writes=units+2;
    // A new COW before-image and pin counters can both write per unique key.
    if(operation==='capture_snapshot'&&pools.get(pool).dimensions.some(d=>d.key==='do_writes'))
      cost.do_writes=Math.max(cost.do_writes??0,2*units+1);
    return cost;
  };
  // A fresh planner observes new real usage; its debit lives in the common
  // durable UTC-day/account ledger, so retries/restarts cannot reset capacity.
  const quoteResult = async request => {
    const cycle = day(clock()), cost = getCost(request);
    if(!cost)return {status:'error',reason:'configuration'};
    const pool=pools.get(request.pool),details={required:cost,reserved:{},threshold:{},ceiling:{}},legacy={};
    for(const d of pool.dimensions){
      const cap=replicationAllowance(d,0,0);
      details.reserved[d.key]=cap.reserve;
      details.threshold[d.key]=cap.line;
      details.ceiling[d.key]=cap.ceiling;
      legacy[d.key]=cap.legacy;
    }
    request={...request,quotaBasis:{ceiling:details.ceiling,legacy}};
    if(request.transferKind)details.transferKind=request.transferKind;
    const result=await getBudget(request.pool,pool,details).catch(quoteFailure);
    if(cycle!==day(clock()))return {status:'window_closed',reason:'window_closed',details};
    if(!result.budget)return {...result,details};
    return {status:'quoted',details,entry:{scope:JSON.stringify(['cloudflare:'+cycle,request.pool]),budget:result.budget,cost,request}};
  };
  const quote=async request=>(await quoteResult(request)).entry??null;
  const reserve = async request => {
    const q=await quote(request);
    return q ? ledger(q.scope,q.budget,q.cost,q.request) : false;
  };
  const reserveTransferResult=(request,{checkOnly}={})=>{
    const cycle=day(clock());
    return transferBudget(request,{quote:quoteResult,checkOnly,
      open:()=>cycle===day(clock())&&(request.billingDay===undefined||
        request.billingDay===cycle&&calendar.windowKey(clock())===request.windowKey),
      preview:ledger.preview,commit:entries=>ledger.batchResult?ledger.batchResult(entries):ledger.batch(entries)});
  };
  return {
    quote,quoteResult,reserveTransferResult,
    storage:async id=>{
      const node=originals.get(id);
      if(!node.quota.dimensions.some(d=>d.key==='do_writes')&&!cfg.storage)return {};
      try{return await cloudflareStorage({account:node.accountId,token:await usageTokenFor(id)},
        {...cfg.storage,fetcher,at:clock()});}
      catch(e){return {reason:['credentials','configuration'].includes(e.quotaReason)?e.quotaReason:'storage_unknown',retryAfterMs:e.retryAfterMs};}
    },
    calendar, dailyEvent: now => cloudflareDailyEvent(now, cfg.calendar),
    quotaVerdict: (node, sample) => cloudflareQuotaVerdict(node, sample,
      quotaStatus(node.dimensions, sample, clock(), {maxAgeMs: 60000, reserveWindowMs})),
    dimensions: n => nodes.find(x => x.id === n.id)?.dimensions,
    measure: (n, options) => measurePool(originals.get(n.id)?.accountId, options), quota: {reserve},
    reserveTransfer: async request => (await reserveTransferResult(request)).status==='granted',
    pagedSnapshot: budgetedPagedSnapshot({lineage: snapshot.lineage, pinLimits: ({now}) => ({
      maxRows: snapshot.maxRows, maxBytes: snapshot.maxBytes, readUnits: snapshot.readUnits, expiresAt: now + snapshot.ttlMs})}),
  };
}
