import {dailyWindow} from '../../failover/scheduled-window.mjs';
/** Bundled adapter defaults only. UTC quota reset is 08:00 Beijing. */
export function cloudflareSyncPolicy(settings={}){
  return {...dailyWindow({offsetMinutes:480,startMinute:360,endMinute:480,windowTag:'cf-before-reset',...settings}),
    billingWindow:at=>new Date(at).toISOString().slice(0,10)};
}

/** Cloudflare alone owns this trigger. Forecast reserves still constrain the target. */
export function cloudflareQuotaVerdict({dimensions},sample,status){
  if(!status?.known||!sample?.used)return {due:false,accepts:false};
  const due=dimensions.some(({key,limit,threshold=.9})=>sample.used[key]>=limit*threshold);
  const service=dimensions.every(({key,limit,threshold=.9,serviceThreshold=threshold})=>sample.used[key]<limit*serviceThreshold);
  return {due,accepts:service&&!due&&status.accepts===true};
}

// The Node coordinator supplies wall-clock time; no CF timer or timezone leaks into core.
export function cloudflareDailyEvent(now,settings={}){
  const {offsetMinutes=480,startMinute=360}=settings;
  if(!cloudflareSyncPolicy(settings).windowKey(now))return null;
  const offset=offsetMinutes*60000, day=86400000;
  let scheduledAt=Math.floor((now+offset)/day)*day-offset+startMinute*60000;
  if(scheduledAt>now)scheduledAt-=day;
  return {kind:'daily',scheduledAt};
}
