#!/usr/bin/env node
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp, readFile, writeFile, rename, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {buildPages} from './build.mjs';
import {pagesConfiguration} from './config.mjs';
import {scopedCloudflareRequest} from './route-driver.mjs';

const execute = promisify(execFile);
const wrangler = fileURLToPath(new URL('../../node_modules/wrangler/bin/wrangler.js', import.meta.url));

/** Deploy exactly one existing Pages project. Never provisions Hub, KV, domain
 * or DNS resources. The only durable local write is a verified generation map.
 * CLI outcome is recovered from Wrangler's machine-readable deployment receipt,
 * then independently read back from the scoped Pages API. No automatic redeploy.
 */
export async function deployPagesNode(settings, {receiptPath, credentials = process.env,
  request, build = buildPages,
  run = (args, options) => execute(process.execPath, [wrangler, ...args], {...options, maxBuffer: 8 * 1024 * 1024}),
} = {}) {
  const {accountId, projectName, nodeId, generation, branch, tokenEnv} = settings;
  const token = credentials[tokenEnv];
  if (!accountId || !branch || !tokenEnv || !token || !receiptPath)
    throw TypeError('single-node account, production branch, credential environment name and receipt path required');
  const config = pagesConfiguration(settings);
  const base = `/accounts/${accountId}/pages/projects/${projectName}`;
  const api = request ?? scopedCloudflareRequest({token, prefix: base});
  const project = await api(base, {method: 'GET'});
  if (project.name !== projectName || project.production_branch !== branch || `https://${project.subdomain}` !== config.vars.BRIDGE_CONTROL_ORIGIN)
    throw Error('existing Pages project or production branch does not match the deployment pin');
  let manifest;
  try {manifest = JSON.parse(await readFile(receiptPath, 'utf8'));}
  catch (error) {if (error.code !== 'ENOENT') throw error;}
  if (manifest && (manifest.nodeId !== nodeId || manifest.accountId !== accountId || manifest.projectName !== projectName))
    throw Error('deployment receipt belongs to a different node/account/project');
  const temporary = await mkdtemp(join(tmpdir(), 'bridge-pages-deploy-'));
  try {
    const out = join(temporary, 'dist');
    await build({outputDirectory: out});
    config.pages_build_output_dir = './dist';
    // Current Wrangler Pages explicitly rejects --config; use a private cwd
    // containing the standard filename instead of inheriting another account.
    await writeFile(join(temporary, 'wrangler.json'), JSON.stringify(config), {mode: 0o600});
    const output = join(temporary, 'wrangler-output.jsonl');
    const env = {...credentials, CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token,
      WRANGLER_OUTPUT_FILE_PATH: output, WRANGLER_SEND_METRICS: 'false', CI: 'true'};
    delete env.CLOUDFLARE_API_KEY; delete env.CLOUDFLARE_EMAIL;
    let commandError;
    try {await run(['pages', 'deploy', out, '--project-name', projectName, '--branch', branch, '--force'], {cwd: temporary, env});}
    catch (error) {commandError = error;}
    let rows;
    try {rows = (await readFile(output, 'utf8')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));}
    catch {throw Error('Pages deployment result is unknown; no authoritative CLI receipt; do not automatically redeploy', {cause: commandError});}
    const receipt = rows.findLast(row => row.type === 'pages-deploy' && row.pages_project === projectName);
    if (!receipt?.deployment_id) throw Error('Pages deployment result is unknown; no matching deployment ID');
    const deploymentId = receipt.deployment_id;
    const deployed = await api(`${base}/deployments/${deploymentId}`, {method: 'GET'});
    const current = await api(base, {method: 'GET'});
    const vars = deployed.env_vars;
    if ((settings.originTokenSha256&&(vars?.BRIDGE_FIXED_INGRESS?.value!=='1'||vars?.BRIDGE_ORIGIN_SHA256?.value!==settings.originTokenSha256))||
        deployed.id !== deploymentId || deployed.environment !== 'production' ||
        deployed.latest_stage?.name !== 'deploy' || deployed.latest_stage.status !== 'success' ||
        current.canonical_deployment?.id !== deploymentId || vars?.PUBLIC_URL?.value !== settings.publicOrigin ||
        vars?.BRIDGE_HUB_NAME?.value !== config.vars.BRIDGE_HUB_NAME || vars?.BRIDGE_NODE_ID?.value !== nodeId ||
        vars?.BRIDGE_GENERATION?.value !== String(generation) ||
        vars?.BRIDGE_CONTROL_ORIGIN?.value !== config.vars.BRIDGE_CONTROL_ORIGIN ||
        vars?.BRIDGE_INITIAL_SHARED?.value !== config.vars.BRIDGE_INITIAL_SHARED ||
        deployed.services?.HUB_CONTROL?.service !== settings.hubScript ||
        `https://${current.subdomain}` !== config.vars.BRIDGE_CONTROL_ORIGIN ||
        deployed.durable_object_namespaces?.HUB?.service !== settings.hubScript ||
        deployed.durable_object_namespaces?.HUB?.class_name !== (settings.hubClass ?? 'FailoverPilotHub') ||
        (config.vars.BRIDGE_FIXED_INGRESS==='1'?Object.keys(deployed.kv_namespaces??{}).length!==0:
          deployed.kv_namespaces?.OAUTH_KV?.namespace_id !== settings.oauthNamespaceId))
      throw Error('Pages deployment exists but production/generation readback is not confirmed; do not redeploy automatically');
    const value = {deploymentId, generation, hubName: config.vars.BRIDGE_HUB_NAME, publicOrigin: settings.publicOrigin,
      origin: deployed.url, controlOrigin: config.vars.BRIDGE_CONTROL_ORIGIN, verifiedAt: new Date().toISOString()};
    const next = {schema: 1, nodeId, accountId, projectName, deployments: {...manifest?.deployments, [generation]: value}};
    const destination = resolve(receiptPath), pending = destination + '.pending';
    await writeFile(pending, JSON.stringify(next, null, 2) + '\n', {mode: 0o600});
    await rename(pending, destination);
    return value;
  } finally {await rm(temporary, {recursive: true, force: true});}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [settingsPath, receiptPath] = process.argv.slice(2);
  if (!settingsPath || !receiptPath) throw Error('Usage: node deploy.mjs <private-node-settings.json> <deployment-receipts.json>');
  const settings = JSON.parse(await readFile(settingsPath, 'utf8'));
  const result = await deployPagesNode(settings, {receiptPath});
  console.log(JSON.stringify({nodeId: settings.nodeId, generation: result.generation, deploymentId: result.deploymentId}));
}
