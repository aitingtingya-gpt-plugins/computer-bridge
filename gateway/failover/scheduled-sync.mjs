const isCursor = value => Number.isSafeInteger(value) && value >= 0;

/**
 * One invocation in the adapter's replication window. Calendar returns a stable
 * nonempty string for an open window, or null when closed. It does not select a
 * source or promote a replica. The caller supplies the current fenced source.
 *
 * All transport operations receive windowKey. Source bounds are committed and
 * consistent: retainedAfter is the oldest cursor still usable for delta reads.
 * Source returns an exact snapshot at requested through, or throws if unavailable.
 * Delta reads return {through,changes:[{cursor,...}]} with strictly ordered
 * changes, never splitting a single cursor/commit. Each change may carry a
 * transaction's opaque mutations, including tombstones and attachment versions.
 *
 * Replica getCursor returns null if not seeded. Writes compare the durable
 * cursor against after and atomically apply the whole request and new cursor.
 * Writes return true only when committed, or false for a cursor conflict. Snapshot
 * replacement must replace, never merge. The replica adapter owns artifact
 * durability/verification, and fencing against writes to a promoted replica.
 *
 * Quota reserves before I/O; units are a sizing hint, not vendor-specific costs.
 * apply_delta units count actual operations inside journal mutations; an opaque
 * single-record change counts as one. A commit is never split to fit quota.
 * The planner must conservatively price all operations per shared pool and
 * window (including probe overhead, artifact preparation and retries). An
 * injected durable planner is required if limits must survive process restarts.
 */
export async function runScheduledReplication({
  calendar, now, source, replicas, quota, batchSize = 128, snapshotTransfer,
}) {
  const windowKey = await calendar.windowKey(now);
  if (windowKey === null) return { status: 'outside_window' };
  if (typeof windowKey !== 'string' || !windowKey ||
      !Number.isSafeInteger(batchSize) || batchSize < 1) throw Error('invalid replication window or batch size');

  const ids = new Set();
  for (const node of [source, ...replicas]) {
    if (typeof node?.id !== 'string' || !node.id ||
        typeof node.pool !== 'string' || !node.pool || ids.has(node.id)) {
      throw Error('replication requires distinct node IDs and explicit quota pools');
    }
    ids.add(node.id);
  }
  const reserve = async (node, operation, units, details={}) =>
    (await quota.reserve({ windowKey, operation, nodeId: node.id, pool: node.pool, units, ...details })) === true;
  const states = replicas.map(replica => ({ replica, cursor: null, status: 'pending' }));
  const result = (status, head = null) => ({
    status, windowKey, head,
    replicas: states.map(({ replica, cursor, status, stage }) => ({
      id: replica.id, cursor, status, ...(stage ? { stage } : {}),
    })),
  });

  if (!states.length) return result('complete');
  if (!await reserve(source, 'bounds', 1)) return result('source_quota');
  let bounds;
  try { bounds = await source.getBounds({ windowKey }); } catch { return result('source_failed'); }
  const { head, retainedAfter } = bounds ?? {};
  if (!isCursor(head) || !isCursor(retainedAfter) || retainedAfter > head) {
    throw Error('invalid committed source bounds');
  }

  async function attempt(state, stage, run) {
    try {
      await run();
    } catch {
      state.status = 'replica_failed';
      state.stage = stage;
    }
  }

  for (const state of states) {
    await attempt(state, 'cursor', async () => {
      if (!await reserve(state.replica, 'cursor', 1)) {
        state.status = 'quota';
        return;
      }
      const cursor = await state.replica.getCursor({ windowKey });
      if (cursor !== null && (!isCursor(cursor) || cursor > head)) throw Error('invalid replica cursor');
      state.cursor = cursor;
      if (cursor === head) state.status = 'complete';
    });
  }

  const needsSnapshot = state => state.status === 'pending' &&
    (state.cursor === null || state.cursor < retainedAfter);
  // Source reads are lazy, bounded and shared across all recipients.
  let snapshot;
  for (const state of states.filter(needsSnapshot)) {
    if(snapshotTransfer){
      await attempt(state,'snapshot',async()=>{
        const outcome=await snapshotTransfer({
          source,replica:state.replica,after:state.cursor,head,windowKey,now,
          reserveSource:(operation,units,details)=>reserve(source,operation,units,details),
          reserveTarget:(operation,units)=>reserve(state.replica,operation,units),
        });
        if(outcome?.status==='complete'&&outcome.cursor===head){
          state.cursor=head;state.status='complete';return;
        }
        if(!['quota','source_quota','source_failed','replica_failed','cursor_conflict'].includes(outcome?.status))
          throw Error('invalid paged snapshot result');
        state.status=outcome.status;state.stage='snapshot';
      });
      continue;
    }
    if (snapshot === undefined) {
      if (!await reserve(source, 'read_snapshot', 1)) {
        for (const waiting of states.filter(needsSnapshot)) waiting.status = 'source_quota';
        break;
      }
      try {
        snapshot = await source.readSnapshot({ through: head, windowKey });
        if (snapshot?.cursor !== head) throw Error('snapshot cursor mismatch');
      } catch {
        for (const waiting of states.filter(needsSnapshot)) waiting.status = 'source_failed';
        break;
      }
    }
    await attempt(state, 'snapshot', async () => {
      if (!await reserve(state.replica, 'replace_snapshot', 1)) {
        state.status = 'quota';
        return;
      }
      const committed = await state.replica.replaceSnapshot({ after: state.cursor, snapshot, windowKey });
      if (committed !== true) {
        state.status = 'cursor_conflict';
        return;
      }
      state.cursor = head;
      state.status = 'complete';
    });
  }

  let batch;
  for (;;) {
    const pending = states.filter(state => state.status === 'pending');
    if (!pending.length) break;
    const after = Math.min(...pending.map(state => state.cursor));
    // Keep a partially used batch until every eligible replica has applied it.
    if (!batch || after >= batch.through) {
      let limit = batchSize;
      while (limit >= 1 && !await reserve(source, 'read_delta', limit)) limit = Math.floor(limit / 2);
      if (limit < 1) {
        for (const state of pending) state.status = 'source_quota';
        break;
      }
      try {
        batch = await source.readDelta({ after, through: head, limit, windowKey });
        let previous = after;
        if (!isCursor(batch?.through) || batch.through <= after || batch.through > head ||
            !Array.isArray(batch.changes) || batch.changes.length > limit ||
            !batch.changes.every(change => {
              const {cursor} = change;
              if (Object.hasOwn(change, 'mutations') &&
                  (!Array.isArray(change.mutations) || !change.mutations.length)) return false;
              if (!isCursor(cursor) || cursor <= previous || cursor > batch.through) return false;
              previous = cursor;
              return true;
            })) throw Error('invalid source delta');
      } catch {
        for (const state of pending) state.status = 'source_failed';
        break;
      }
    }
    for (const state of pending) {
      if (state.cursor >= batch.through) continue;
      await attempt(state, 'delta', async () => {
        let changes = batch.changes.filter(change => change.cursor > state.cursor);
        let through = batch.through;
        while (!await reserve(state.replica, 'apply_delta', Math.max(1, changes.reduce(
          (units, change) => units + (change.mutations?.length ?? 1), 0)))) {
          if (changes.length < 2) {
            state.status = 'quota';
            return;
          }
          changes = changes.slice(0, Math.floor(changes.length / 2));
          through = changes.at(-1).cursor;
        }
        const committed = await state.replica.applyDelta({
          after: state.cursor, batch: { through, changes }, windowKey,
        });
        if (committed !== true) {
          state.status = 'cursor_conflict';
          return;
        }
        state.cursor = through;
        if (through === head) state.status = 'complete';
      });
    }
  }

  return result(states.every(state => state.status === 'complete') ? 'complete' : 'partial', head);
}

/**
 * In-process planner, shared across invocations/replicas. getBudget supplies a
 * pool's usable budget (after production headroom) by dimension, for the given
 * window. getCost maps a request to a conservative dimensional cost. Unknown
 * budgets or dimensions fail closed. Denied requests spend nothing.
 */
export function createPoolQuotaPlanner({ getBudget, getCost, ledger, cycle = ({windowKey}) => windowKey }) {
  const windows = new Map();
  return {
    async reserve(request) {
      const { windowKey, pool } = request;
      let pools = windows.get(windowKey);
      if (!pools) windows.set(windowKey, pools = new Map());
      if (!pools.has(pool)) {
        pools.set(pool, Promise.resolve().then(() => getBudget({ windowKey, pool })).then(
          available => available && new Map(Object.entries(available)),
          () => null,
        ));
      }
      const available = await pools.get(pool);
      const cost = await getCost(request);
      if (!available || !cost || typeof cost !== 'object' || Array.isArray(cost)) return false;
      if(ledger)return ledger(JSON.stringify([await cycle(request),pool]),Object.fromEntries(available),cost,request);
      const entries = Object.entries(cost);
      if (!entries.every(([key, amount]) => Number.isFinite(amount) && amount >= 0 &&
          Number.isFinite(available.get(key)) && available.get(key) >= amount)) return false;
      // No await between check and debit, including same-pool concurrent calls.
      for (const [key, amount] of entries) available.set(key, available.get(key) - amount);
      return true;
    },
  };
}
