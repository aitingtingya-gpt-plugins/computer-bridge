import type {ComputerHubCore} from '../src/hub';
import type {MigrationModule} from '../src/migration-admission';
import type {KeyStore} from '../src/runtime';
import {checkReadinessPage,type ReadinessCursor} from './paged-readiness';

/** Hosts without a per-invocation clock can consume the same verified pages
 * in one job. The Cloudflare controller persists the cursor between alarms. */
export async function verifyStagedModule(core:ComputerHubCore,store:KeyStore,module:MigrationModule){
  let cursor:ReadinessCursor|undefined;
  for(;;){const page=await checkReadinessPage(core,store,module,cursor);
    if(page.done)return {checked:page.checked};
    cursor=page.cursor;
  }
}
