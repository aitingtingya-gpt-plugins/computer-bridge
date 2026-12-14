export const CUTOVER_MODULES = Object.freeze(['accounts', 'devices', 'chat', 'remote']);

const dependencies = Object.freeze({
  accounts: [],
  devices: ['accounts'],
  chat: ['accounts', 'devices'],
  remote: ['accounts', 'devices', 'chat'],
});
const methods = ['drainAndFenceSource', 'attachTarget', 'getManifest', 'copyAndVerify', 'checkReadiness'];
const nonempty = value => typeof value === 'string' && !!value.trim();
const natural = value => Number.isSafeInteger(value) && value >= 0;

class CutoverWriteError extends Error {}

export function initialCutoverState(sourceId, targetId) {
  return {
    sourceId, targetId, migrationId: null, writer: sourceId, stage: 'idle', sourceFenced: false,
    sourceWatermark: null, targetAttached: false,
    modules: Object.fromEntries(CUTOVER_MODULES.map(name => [name, {
      phase: 'closed', manifestId: null, total: null, verified: 0, clean: false, failure: null,
    }])),
  };
}

export function describeCutover(state) {
  return { ...state, modules: Object.fromEntries(CUTOVER_MODULES.map(name => {
    const m = state.modules[name];
    return [name, {...m, percent: m.total === null ? null : m.total === 0
      ? (m.clean ? 100 : null) : 100 * (m.verified / m.total)}];
  })) };
}

/**
 * store.read() is strongly consistent; store.write(state) commits durably,
 * and store.runExclusive(fn) excludes concurrent migrations across instances.
 * Adapters must be idempotent for a given migrationId and fenced watermark.
 * The source adapter must drain admitted operations and enforce its fence at
 * the writer, not merely close a route. Target attachment allows transport
 * only. Target copy must not run outside this serialized switch operation.
 * The target uses the durable module phase as its only business admission
 * switch (no separately mutable flags). Progress attestations bind verified
 * unique records to the frozen manifest and must represent durable data.
 */
export function createModuleCutover({store, adapter, sourceId, targetId, generation = 1, publishTransport, sealStore, serviceCapacity}) {
  if (!nonempty(sourceId) || !nonempty(targetId) || sourceId === targetId) {
    throw new TypeError('cutover requires distinct sourceId and targetId');
  }
  for (const key of ['read', 'write', 'runExclusive']) {
    if (typeof store?.[key] !== 'function') throw new TypeError('missing cutover store method: ' + key);
  }
  for (const key of methods) {
    if (typeof adapter?.[key] !== 'function') throw new TypeError('missing cutover adapter method: ' + key);
  }
  const read = async () => {
    const state = await store.read();
    if (state == null) return initialCutoverState(sourceId, targetId);
    if (state.sourceId !== sourceId || state.targetId !== targetId) {
      throw new Error('recorded cutover node identities do not match');
    }
    return state;
  };
  const status = async () => describeCutover(await read());
  const guard = async (module, {provider, operation, dependencies: extra = []} = {}) => {
    if (!Object.hasOwn(dependencies, module) || !Array.isArray(extra) ||
        extra.some(key => !Object.hasOwn(dependencies, key))) return false;
    if (!['attachment', 'snapshot', 'read', 'write', 'enqueue', 'dispatch'].includes(operation)) return false;
    const state = await read();
    if (provider === sourceId) return state.stage === 'idle' ||
      (operation === 'snapshot' && state.sourceFenced);
    if (provider !== targetId) return false;
    if (operation === 'attachment') return !!(state.targetListening||state.targetAttached);
    if (!state.targetAttached || state.writer !== targetId) return false;
    if (operation === 'snapshot'||state.batchId&&state.stage!=='complete') return false;
    return [module, ...dependencies[module], ...extra].every(key => state.modules[key].phase === 'open');
  };

  const switchModules = ({migrationId,batchId,batchHead} = {}) => {
    if (!nonempty(migrationId)) throw new TypeError('cutover requires an explicit migrationId');
    return store.runExclusive(async () => {
      let state = await read();
      const commit = async patch => {
        const next = {...state, ...patch};
        try { await store.write(next); }
        catch (cause) { throw new CutoverWriteError('cutover state write not confirmed', {cause}); }
        state = next;
      };
      const update = (name, patch) => commit({modules: {...state.modules,
        [name]: {...state.modules[name], ...patch}}});
      const ctx = () => ({migrationId, sourceId, targetId, generation, ...(state.batchId?{batchId:state.batchId,batchHead:state.batchHead}:{}), watermark: state.sourceWatermark, sealStore});
      if (state.migrationId !== null && state.migrationId !== migrationId) {
        throw new Error('another migration is already recorded');
      }
      if (state.stage === 'complete') return describeCutover(state);
      if (state.stage === 'idle') await commit({migrationId,...(batchId?{batchId,batchHead}:{}), writer: null, stage: publishTransport?'routing':'fencing'});
      if(publishTransport){
        if(!state.targetListening){
          const ack=await adapter.listenTarget(ctx());
          if(!ack||ack.migrationId!==migrationId||ack.generation!==generation||ack.targetId!==targetId)
            throw Error('target transport identity not confirmed');
          await commit({targetListening:true,routePublication:{phase:'pending',targetId,generation,migrationId}});
        }
        if(state.routePublication?.phase!=='confirmed'){
          await publishTransport(ctx(),true);
          await commit({stage:'fencing',routePublication:{phase:'confirmed',targetId,generation,migrationId}});
        }
      }
      if (!state.sourceFenced) {
        const evidence = await adapter.drainAndFenceSource(ctx());
        if (evidence?.fenced !== true || !nonempty(evidence.watermark)) {
          throw new Error('source fence and final watermark not confirmed');
        }
        await commit({sourceFenced: true, sourceWatermark: evidence.watermark, stage: 'attaching'});
      }
      if (!state.targetAttached) {
        const evidence = await adapter.attachTarget(ctx());
        if (evidence?.attached !== true) throw new Error('target attachment not confirmed');
        await commit({targetAttached: true, writer: targetId, stage: 'migrating'});
      }

      for (const name of CUTOVER_MODULES) {
        if (state.modules[name].phase === 'open') continue;
        if (!dependencies[name].every(key => state.modules[key].phase === 'open')) {
          throw new Error('cutover module dependencies not open: ' + name);
        }
        let step = 'manifest';
        try {
          const m = state.modules[name];
          if (m.manifestId === null) {
            const manifest = await adapter.getManifest(name, ctx());
            if (!nonempty(manifest?.id) || !natural(manifest.total)) throw new Error('invalid frozen manifest');
            await update(name, {phase: 'copying', manifestId: manifest.id, total: manifest.total, failure: null});
          }
          const {manifestId, total} = state.modules[name];
          if (!state.modules[name].clean) {
            step = 'copy';
            if (state.modules[name].phase !== 'copying') await update(name, {phase: 'copying', failure: null});
            let accepting = true;
            let reports = Promise.resolve();
            const reportVerified = evidence => {
              if (!accepting) return Promise.reject(new Error('copy progress is closed'));
              reports = reports.then(async () => {
                if (evidence?.manifestId !== manifestId || evidence.durable !== true ||
                    !natural(evidence.verified) || evidence.verified > total ||
                    evidence.verified < state.modules[name].verified) throw new Error('invalid verified progress');
                if (evidence.verified > state.modules[name].verified) await update(name, {verified: evidence.verified});
              });
              // Also observe a rejection if the adapter batches reports before awaiting them.
              reports.catch(() => {});
              return reports;
            };
            let evidence;
            let error;
            let adapterFailed = false;
            try {
              evidence = await adapter.copyAndVerify(name, {...ctx(), manifestId, total,
                verified: state.modules[name].verified, reportVerified});
            } catch (cause) {
              adapterFailed = true;
              error = cause;
            } finally {
              accepting = false;
              await reports;
            }
            if (adapterFailed) throw error;
            if (evidence?.manifestId !== manifestId || evidence.durable !== true ||
                evidence.clean !== true || evidence.verified !== total) throw new Error('clean durable verification not confirmed');
            await update(name, {phase: 'verified', verified: total, clean: true, failure: null});
          }
          step = 'readiness';
          // Once fenced, keep the same migration. The final open grants full
          // service, so the adapter's current allowance must still cover it.
          if (name === CUTOVER_MODULES.at(-1) && serviceCapacity && !await serviceCapacity(targetId))
            throw new Error('target service capacity unavailable');
          const confirmRoute=publishTransport?()=>publishTransport(ctx(),false):null;
          const ready = await adapter.checkReadiness(name, {...ctx(), manifestId, total, confirmRoute});
          if (ready?.ready !== true) throw new Error('module readiness not confirmed');
          step = 'reopen';
        } catch (error) {
          if (error instanceof CutoverWriteError||error?.code==='cutover_slice') throw error;
          await update(name, {phase: 'failed', failure: step});
          return describeCutover(state);
        }
        // An ambiguous durable write cannot be followed by a stale failure
        // write: a retry reads the phase and never imports an opened module.
        await update(name, {phase: 'open', failure: null});
        if(adapter.bounded)return describeCutover(state);
      }
      if(publishTransport){
        const live=await publishTransport(ctx(),false);
        if(live.phase!=='active')throw Error('new writer has not acknowledged activation at the public origin');
      }
      await commit({stage: 'complete'});
      return describeCutover(state);
    });
  };
  return {status, switch: switchModules, guard};
}
