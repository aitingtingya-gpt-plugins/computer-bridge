import {createBridgeStagePeer} from '../../failover/bridge-staged-worker-adapter.mjs';

/** Control transport for one verified production Pages project. Its dedicated
 * same-account Service Binding reaches the owning Worker even when workers.dev
 * is disabled. Original Worker auth and epoch checks remain authoritative. */
export function pagesControlPeer({projectName, controlOrigin, publicOrigin, ...options}) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(projectName) ||
      controlOrigin !== `https://${projectName}.pages.dev` || controlOrigin === publicOrigin)
    throw TypeError('control requires the pinned private production Pages origin');
  return createBridgeStagePeer({deadlineMs:180000, ...options, origin: controlOrigin});
}
