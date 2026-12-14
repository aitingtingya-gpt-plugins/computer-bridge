import {readFile} from 'node:fs/promises';
import {
  catchUpSealedReplica, createBridgeStagedAdapter, createNodeStagePeer, dailyWindow,
} from './build/cluster.mjs';

const settings = JSON.parse(await readFile(process.env.BRIDGE_CLUSTER_NODES_FILE ?? 'cluster.nodes.json', 'utf8'));
const calendar = dailyWindow({offsetMinutes:0,startMinute:180,endMinute:240,...settings.window});
const quota = {reserve:() => true};
const peer = (id, generation) => {
  const endpoint = settings.nodes[id]?.[generation];
  if (!endpoint) throw Error(`Missing endpoint for ${id}, generation ${generation}`);
  return createNodeStagePeer({origin:endpoint.origin,epoch:generation,token:process.env[endpoint.tokenEnv],
    businessToken:process.env[endpoint.businessTokenEnv ?? endpoint.tokenEnv]});
};
const replica = (id, generation) => peer(id, generation).businessReplica(id, id);

export default {
  publicOrigin:settings.publicOrigin, sourceId:settings.sourceId, statePath:settings.statePath,
  listen:{host:'127.0.0.1',port:settings.port ?? 8787},
  nodes:Object.keys(settings.nodes).map(id => ({id,pool:id,dimensions:[],measure:() => null,
    businessReplica:generation => replica(id,generation)})),
  calendar, dailyEvent:at => calendar.windowKey(at) ? {kind:'daily',scheduledAt:at} : null,
  quota, reserveTransfer:() => true, quotaVerdict:() => ({due:false,accepts:true}),
  canPrepare:async (node,generation) => (await peer(node.id,generation).status()).phase === 'standby',
  // App permissions are enforced by each origin. The public listener never exposes the node control endpoints.
  authorize:({url}) => /^\/internal(?:[/-]|$)/.test(url.pathname) ? null : {scope:'public'},
  route:({provider,generation}) => peer(provider,generation).route,
  adapterFor({sourceId,targetId,generation}) {
    return createBridgeStagedAdapter({versionOnly:true,source:peer(sourceId,generation-1),target:peer(targetId,generation),
      catchUp:catchUpSealedReplica({source:replica(sourceId,generation-1),target:replica(targetId,generation),quota}),
      readiness:async ({target,module,plan,total,keysetDigest}) => (await target.staged('verify',{plan,total,keysetDigest},{module})).ready === true});
  },
};
