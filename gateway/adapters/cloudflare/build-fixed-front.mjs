import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync,realpathSync} from 'node:fs';
export async function buildFixedFront(out){
  await mkdir(out,{recursive:true});
  await build({entryPoints:[fileURLToPath(new URL('fixed-front.mjs',import.meta.url))],
    outfile:join(out,'_worker.js'),bundle:true,format:'esm',platform:'neutral',target:'es2022'});
  await writeFile(join(out,'_routes.json'),JSON.stringify({version:1,include:['/*'],exclude:[]}));
}
if(process.argv[1]&&existsSync(process.argv[1])&&fileURLToPath(import.meta.url)===realpathSync(process.argv[1])){
  if(!process.argv[2])throw Error('Usage: node build-fixed-front.mjs <pages-output-directory>');
  await buildFixedFront(resolve(process.argv[2]));
}
