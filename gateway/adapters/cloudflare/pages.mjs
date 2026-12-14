/** Pages is the public application entry, with a local same-account Hub binding.
 * HUB points at an existing Worker-owned namespace; Pages cannot own a DO class.
 * Each deployment pins one explicit Hub object. No request selects a generation.
 */
import {isWorkbenchNavigation,workbenchReconnectPage} from '../../src/workbench_reconnect.ts';

export default {
  async fetch(request, env) {
    const source = new URL(request.url);
    // Control is accepted only on the pinned project hostname. The owning
    // Worker validates its original bearer token and explicit epoch. No URL,
    // credentials or epoch are synthesized here and no generic proxy is exposed.
    if (source.pathname.startsWith('/__bridge_failover/') &&
        source.origin === env.BRIDGE_CONTROL_ORIGIN && source.origin !== env.PUBLIC_URL)
      return env.HUB_CONTROL.fetch(request);
    const originProbe=env.BRIDGE_FIXED_INGRESS==='1'&&source.pathname==='/__bridge_origin_mode'&&request.method==='GET';
    if ((!originProbe&&source.pathname.startsWith('/__bridge_')) || source.pathname === '/internal' || /^\/internal[/-]/.test(source.pathname))
      return new Response(null, {status: 404});
    if(env.BRIDGE_FIXED_INGRESS==='1'){
      if(source.origin!==env.BRIDGE_CONTROL_ORIGIN)return new Response(null,{status:404});
      const token=request.headers.get('x-bridge-pilot-origin')??'';
      const epoch=request.headers.get('x-bridge-pilot-epoch');
      if(!token||!env.BRIDGE_ORIGIN_SHA256)return new Response(null,{status:401});
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),
        b=>b.toString(16).padStart(2,'0')).join('');
      if(digest!==env.BRIDGE_ORIGIN_SHA256)return new Response(null,{status:401});
      if(request.headers.get('x-bridge-pilot-node')!==env.BRIDGE_NODE_ID||!epoch||!/^(0|[1-9][0-9]{0,13})$/.test(epoch))
        return new Response(null,{status:409});
      if(originProbe)return Response.json({targetId:env.BRIDGE_NODE_ID,mode:'managed-epochs'},
        {headers:{'cache-control':'no-store'}});
      if(source.pathname.startsWith('/preview/v1/')){
        // Assets receive no user, origin or control credentials.
        const headers=new Headers();
        for(const name of ['range','if-range','if-none-match','if-modified-since','accept-encoding']){
          if(request.headers.has(name))headers.set(name,request.headers.get(name));
        }
        return env.ASSETS.fetch(new Request(request,{headers}));
      }
      // The Hub Worker verifies its independent origin secret and routes this epoch to the
      // actual Durable Object. Never substitute the static BRIDGE_HUB_NAME from an older build.
      return env.HUB_CONTROL.fetch(request);
    }
    if (source.pathname.startsWith('/preview/v1/')) {
      if (!env.ASSETS) throw new Error('Pages static assets binding is required');
      return env.ASSETS.fetch(request);
    }
    const canonical = new URL(env.PUBLIC_URL);
    if (canonical.protocol !== 'https:' || canonical.origin !== env.PUBLIC_URL ||
        !env.BRIDGE_HUB_NAME || !env.HUB)
      throw new Error('Pages requires a canonical public origin and an explicit local Hub binding');
    canonical.pathname = source.pathname;
    canonical.search = source.search;
    const headers = new Headers(request.headers);
    for (const name of ['x-bridge-pilot-control', 'x-bridge-pilot-origin', 'x-bridge-pilot-epoch',
      'x-computer-bridge-chat', 'x-computer-bridge-terminal']) headers.delete(name);
    // Forward the Response untouched: buffering or reconstruction loses 101
    // webSocket upgrades and would buffer event streams.
    const hub = env.HUB.get(env.HUB.idFromName(env.BRIDGE_HUB_NAME));
    const response=await hub.fetch(new Request(canonical, new Request(request, {headers})));
    if(response.status===503&&isWorkbenchNavigation(request)&&!response.headers.has('X-Bridge-Workbench-Reconnect')){
      await response.body?.cancel();
      return workbenchReconnectPage(true);
    }
    return response;
  },
};
