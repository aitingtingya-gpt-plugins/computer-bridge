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
        deadlines[name]=Math.min(deadlines[name]??Infinity,time);
        await tx.put('runtime:deadlines',deadlines);
        return Math.max(Date.now()+10,Math.min(...Object.values(deadlines)));
      });
      await this.storage.setAlarm(next);
    });
  }
  async fired():Promise<Set<string>>{
    const due=new Set<string>();
    await this.run(async()=>{
      const deadlines=await this.storage.transaction(async tx=>{
        const deadlines=await tx.get<Record<string,number>>('runtime:deadlines') || {};
        for(const [name,time] of Object.entries(deadlines))if(time<=Date.now()){due.add(name);delete deadlines[name];}
        await tx.put('runtime:deadlines',deadlines);return deadlines;
      });
      if(Object.keys(deadlines).length)await this.storage.setAlarm(Math.max(Date.now()+10,Math.min(...Object.values(deadlines))));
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
