import {build} from "esbuild";
import {fileURLToPath} from "node:url";
import {appendLicenses} from './licenses.mjs';

const server=await build({entryPoints:["src/node/server.ts"],outfile:"build/server.mjs",bundle:true,minifyWhitespace:true,platform:"node",metafile:true,
  target:"node24",format:"esm",external:["ws"],
  alias:{"cloudflare:workers":fileURLToPath(new URL("src/node/entrypoint.ts",import.meta.url))},
  banner:{js:'import {createRequire} from "node:module"; const require=createRequire(import.meta.url);'}});
await appendLicenses('build/server.mjs',server.metafile);
const launcher=await build({entryPoints:["src/node/launcher.ts"],outfile:"build/launcher.mjs",bundle:true,platform:"node",metafile:true,
  target:"node24",format:"esm"});
await appendLicenses('build/launcher.mjs',launcher.metafile);
// Preserve the report transport artifact path; upstream task scheduling remains server-side.
const host=await build({entryPoints:["src/chat_module/host.ts"],outfile:"build/super-agent-host.mjs",bundle:true,platform:"node",metafile:true,
  target:"node24",format:"esm"});
await appendLicenses('build/super-agent-host.mjs',host.metafile);

const cluster=await build({entryPoints:['failover/node-cluster.mjs'],outfile:'build/cluster.mjs',bundle:true,
  platform:'node',target:'node24',format:'esm',external:['ws'],minifyWhitespace:true,metafile:true});
await appendLicenses('build/cluster.mjs',cluster.metafile);

// Package the independent Linux adapter for manifest-driven deployments.
await build({entryPoints:['adapters/node/provider.mjs'],outfile:'build/adapters/node.mjs',
  bundle:true,platform:'node',target:'node24',format:'esm'});

// The runtime ZIP contains its own static browser resources beside server.mjs.
await (await import('node:fs/promises')).cp('public','build/public',{recursive:true});
