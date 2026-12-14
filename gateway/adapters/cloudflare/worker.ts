import {WorkerEntrypoint} from 'cloudflare:workers';
import {FailoverPilotHub as ManagedHub,serveFailoverWorker,type PilotEnv} from '../../failover/worker-pilot';
import {inheritedOAuth} from './legacy-oauth';
import type {Data} from '../../src/types';

interface PagesHubEnv extends PilotEnv {
  BRIDGE_ADOPT_SHARED?:string;
  BRIDGE_VERIFIED_OAUTH_DIGEST?:string;
  BRIDGE_LEGACY_OAUTH_ACCOUNT_ID?:string;
  BRIDGE_LEGACY_OAUTH_NAMESPACE_ID?:string;
  BRIDGE_LEGACY_OAUTH_READ_TOKEN?:string;
}

export class ComputerHub extends ManagedHub {
  constructor(ctx:DurableObjectState,env:PagesHubEnv){
    const initial=env.BRIDGE_ADOPT_SHARED==='1';
    const legacy=inheritedOAuth(env);
    super(ctx,env,legacy,initial&&ctx.id.equals(env.HUB.idFromName('shared')));
  }
}

// Existing standbys can keep their deployed class and durable storage bindings.
export {ComputerHub as FailoverPilotHub};

/** Preserve the existing updater's private service binding to the source node's legacy Hub. */
export class Maintenance extends WorkerEntrypoint<PagesHubEnv> {
  #shared(){
    if(this.env.BRIDGE_ADOPT_SHARED!=='1')throw Error('shared Hub maintenance is unavailable');
    return this.env.HUB.get(this.env.HUB.idFromName('shared')) as DurableObjectStub<ComputerHub>;
  }
  async status(drain:boolean):Promise<Data>{
    return (await this.#shared().maintenance(drain?'drain':'status'))!;
  }
  async resume():Promise<void>{
    await this.#shared().maintenance('resume');
  }
}

export default {fetch:(request:Request,env:PagesHubEnv)=>serveFailoverWorker(request,env,env.BRIDGE_ADOPT_SHARED==='1')};
