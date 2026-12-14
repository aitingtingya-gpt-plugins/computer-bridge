import type {Store} from './runtime';

/** One native alarm, shared by independent maintenance and event delivery deadlines. */
export class HubScheduler {
  private tail:Promise<unknown>=Promise.resolve();
  constructor(private storage:Store){}
  private run(work:()=>Promise<void>):Promise<void>{
    const result=this.tail.then(work);this.tail=result.catch(()=>{});return result;
  }
  schedule(name:string,time:number):Promise<void>{
    return this.run(async()=>{
      const next=await this.storage.transaction(async tx=>{
        const deadlines=await tx.get<Record<string,number>>('runtime:deadlines') || {};
        if(deadlines[name]===undefined||time<deadlines[name]){
          deadlines[name]=time;
          await tx.put('runtime:deadlines',deadlines);
        }
        const target=Math.max(Date.now()+10,Math.min(...Object.values(deadlines)));
        // Reconcile even when the logical deadline was stable: the native alarm
        // may have been consumed already. requestAlarm keeps an earlier alarm.
        if(tx.requestAlarm){await tx.requestAlarm(target);return undefined;}
        return target;
      });
      if(next!==undefined)await this.storage.setAlarm(next);
    });
  }
  async fired():Promise<Set<string>>{
    let due=new Set<string>();
    await this.run(async()=>{
      const result=await this.storage.transaction(async tx=>{
        const deadlines=await tx.get<Record<string,number>>('runtime:deadlines') || {};
        const fired=new Set<string>(),now=Date.now();
        for(const [name,time] of Object.entries(deadlines))if(time<=now){fired.add(name);delete deadlines[name];}
        if(fired.size)await tx.put('runtime:deadlines',deadlines);
        const remaining=Object.values(deadlines);
        if(!remaining.length)return {fired};
        const target=Math.max(Date.now()+10,Math.min(...remaining));
        if(tx.requestAlarm){await tx.requestAlarm(target);return {fired};}
        return {fired,target};
      });
      due=result.fired;
      if(result.target!==undefined)await this.storage.setAlarm(result.target);
    });
    return due;
  }
  store():Store{
    const base=this.storage;
    return {get:base.get.bind(base),put:base.put.bind(base),delete:base.delete.bind(base),
      list:base.list.bind(base),transaction:base.transaction.bind(base),
      setAlarm:time=>this.schedule('maintenance',time)};
  }
}
