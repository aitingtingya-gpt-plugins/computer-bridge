import {build} from 'esbuild';
import {mkdir, cp, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export async function buildPages({outputDirectory, assetsDirectory = fileURLToPath(new URL('../../public/', import.meta.url))}) {
  const out = resolve(outputDirectory);
  await mkdir(out, {recursive: true});
  await cp(resolve(assetsDirectory), out, {recursive: true});
  await build({entryPoints: [fileURLToPath(new URL('./pages.mjs', import.meta.url))],
    outfile: resolve(out, '_worker.js'), bundle: true, format: 'esm', platform: 'neutral', target: 'es2022'});
  // Pages handler serves application routes and delegates preview assets to ASSETS.
  await writeFile(resolve(out, '_routes.json'), JSON.stringify({version: 1, include: ['/*'], exclude: []}));
  return out;
}
