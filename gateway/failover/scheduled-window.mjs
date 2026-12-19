/**
 * Fixed-offset window utility for adapters. The caller selects schedule and
 * zone. This module never starts a timer, performs a switch or reads quota.
 */
export function dailyWindow({offsetMinutes,startMinute,endMinute,windowTag='daily'}){
  for(const n of [offsetMinutes,startMinute,endMinute])if(!Number.isInteger(n))throw Error('invalid schedule');
  if(Math.abs(offsetMinutes)>840||startMinute<0||startMinute>1439||endMinute<0||endMinute>1440||
    endMinute===startMinute||typeof windowTag!=='string'||!windowTag)throw Error('invalid schedule');
  const localDay=now=>{
    const local=new Date(Number(now)+offsetMinutes*60000);
    if(!Number.isFinite(local.valueOf()))return null;
    const minute=local.getUTCHours()*60+local.getUTCMinutes(),crosses=endMinute<startMinute;
    const open=crosses?minute>=startMinute||minute<endMinute:minute>=startMinute&&minute<endMinute;
    if(crosses&&minute<endMinute)local.setUTCDate(local.getUTCDate()-1);
    return {date:local.toISOString().slice(0,10),open};
  };
  return {
    batchDate:now=>localDay(now)?.date??null,
    windowEnd(now){
      const day=localDay(now);
      return day?.open?Date.parse(day.date+'T00:00:00Z')+
        (endMinute-offsetMinutes+(endMinute<startMinute?1440:0))*60000:null;
    },
    windowKey(now){const day=localDay(now);return day?.open?windowTag+':'+day.date:null;}
  };
}
