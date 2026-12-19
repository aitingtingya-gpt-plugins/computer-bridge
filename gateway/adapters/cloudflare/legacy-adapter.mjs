import {cloudflareQuotaVerdict,cloudflareSyncPolicy,cloudflareDailyEvent} from './billing-window.mjs';
import {configNodes} from '../../failover/rotation.mjs';

const worker=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const matches=(pattern,value)=>typeof value==='string'&&pattern.test(value);
const fields=new Set(['id','accountId','workerName','origin','dimensions','schedule']);
const dimensionFields=new Set(['key','limit','threshold','migrateOut','migrateIn','burnPerMs']);
const scheduleFields=new Set(['offsetMinutes','startMinute','endMinute','windowTag']);
const isConfig=(v,allowed)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.has(k));

/**
 * The application composition root registers this descriptor, not the core.
 * Configure a logical node id, Cloudflare accountId, workerName, HTTPS origin,
 * and at least one quota dimension. Multiple Workers in the same Cloudflare
 * account share one quota pool. No default account, routing, or credentials.
 *
 * Provide readMetrics({accountId, dimensions, confirmAt?}) -> {pool, at, used} using
 * account-wide counters; pool must be the pinned accountId, at Unix ms, and
 * used keyed by dimension. Invalid or unavailable readings return null to
 * quota-cutover. Example: wrap cloudflareUsage with your account credential
 * resolver, preserving its pool and observation time. Credentials stay in
 * the client's closure; no API client, network I/O or timers start here.
 *
 * Provide transport({node, operation, input}) where node is the frozen,
 * non-secret identity {id, accountId, workerName, origin}. Operation names,
 * inputs and return values are the scheduled-sync source/replica contract:
 * getBounds, readSnapshot, readDelta; getCursor, replaceSnapshot, applyDelta.
 * The transport enforces authentication, fencing, durable cursors, committed
 * snapshot bounds and atomic compare-and-apply. Business writes, quota and authority are managed by the cluster controller.
 */
export function createCloudflareAdapter(config,{readMetrics,transport,makeBusinessReplica}={}){
  if(!isConfig(config,fields)||!matches(/^[A-Za-z0-9_-]+$/,config.id)||
      !matches(/^[a-f0-9]{32}$/,config.accountId)||!matches(worker,config.workerName)||
      !Array.isArray(config.dimensions)||!config.dimensions.length||
      config.dimensions.some(d=>!isConfig(d,dimensionFields)||(d.threshold!==undefined&&d.threshold!==.9))||
      (config.schedule!==undefined&&!isConfig(config.schedule,scheduleFields)))
    throw new TypeError('invalid Cloudflare node configuration');
  let origin;
  try{origin=new URL(config.origin);}catch{throw new TypeError('Cloudflare transport requires a bare HTTPS origin');}
  if(origin.protocol!=='https:'||origin.origin!==config.origin)
    throw new TypeError('Cloudflare transport requires a bare HTTPS origin');
  if(typeof readMetrics!=='function'||typeof transport!=='function')
    throw new TypeError('Cloudflare metrics and transport must be injected');
  const {id,accountId,workerName}=config;
  const metricsDimensions=Object.freeze(config.dimensions.map(d=>Object.freeze({...d})));
  const dimensions=Object.freeze(metricsDimensions.map(d=>Object.freeze({...d,threshold:d.threshold??.9})));
  configNodes([{id,pool:accountId,dimensions}]);
  const node=Object.freeze({id,accountId,workerName,origin:origin.origin});
  const adapterIdentity={id,pool:accountId};
  const businessReplica=makeBusinessReplica===undefined?undefined:epoch=>{
    if(!Number.isSafeInteger(epoch)||epoch<0)throw new TypeError('invalid replica epoch');
    return makeBusinessReplica({node,epoch});
  };
  if(makeBusinessReplica!==undefined&&typeof makeBusinessReplica!=='function')
    throw new TypeError('Cloudflare replica transport must be injected');
  const methods=list=>Object.freeze({...adapterIdentity,...Object.fromEntries(list.map(operation=>[
    operation,async input=>transport({node,operation,input}),
  ]))});
  const measure=async (claimed,options)=>{
    if(claimed!==undefined&&(claimed?.id!==id||claimed?.pool!==accountId))
      throw new TypeError('Cloudflare metrics node pin mismatch');
    try{
      const metrics=await readMetrics({...options,accountId,dimensions:metricsDimensions});
      if(metrics?.pool!==accountId||!Number.isSafeInteger(metrics.at)||metrics.at<0||
        !dimensions.every(({key})=>Object.hasOwn(metrics.used??{},key)&&
          Number.isFinite(metrics.used[key])&&metrics.used[key]>=0))return null;
      return {pool:accountId,at:metrics.at,used:Object.fromEntries(dimensions.map(({key})=>[key,metrics.used[key]]))};
    }catch{return null;}
  };
  const calendar=Object.freeze(cloudflareSyncPolicy(config.schedule));
  return Object.freeze({...adapterIdentity,dimensions,calendar,billingWindow:calendar.billingWindow,dailyEvent:now=>cloudflareDailyEvent(now,config.schedule),
    measure,quotaVerdict:cloudflareQuotaVerdict,...(businessReplica?{businessReplica}:{}),source:methods(['getBounds','readSnapshot','readDelta']),
    replica:methods(['getCursor','replaceSnapshot','applyDelta'])});
}
