import {readFile,writeFile,mkdir,cp,readdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {zipSync} from 'fflate';
import {dependencyLicenses} from './licenses.mjs';
const out='public/preview/v1',pdf='node_modules/pdfjs-dist',pdfdir=out+'/pdf-6.5.438';await rm(out,{recursive:true,force:true});await mkdir(pdfdir,{recursive:true});
const built=await build({entryPoints:['src/preview/viewer.mjs'],external:['/preview/*'],bundle:true,format:'esm',target:'es2022',platform:'browser',metafile:true,minify:true,write:false});
const code=built.outputFiles[0].text+'\n/* '+(await dependencyLicenses(built.metafile)).replaceAll('*/','* /')+' */',hash=createHash('sha256').update(code).digest('hex').slice(0,16);
await writeFile(out+'/viewer-'+hash+'.js',code);await writeFile(out+'/viewer.js',`export * from './viewer-${hash}.js';\n`);
for(const name of ['viewer.css','media.html','media.js','media-sw.js'])await cp('src/preview/'+name,out+'/'+name);
for(const n of ['pdf.min.mjs','pdf.worker.min.mjs'])await cp(pdf+'/build/'+n,pdfdir+'/'+n);
const packed={},notices=[await readFile(pdf+'/LICENSE','utf8')];for(const dir of ['cmaps','standard_fonts','wasm','iccs'])for(const n of (await readdir(pdf+'/'+dir)).sort()){
 const b=await readFile(pdf+'/'+dir+'/'+n);if(n.startsWith('LICENSE'))notices.push(dir+'/'+n+'\n'+b.toString());else if(n.endsWith('.icc'))await writeFile(pdfdir+'/'+n,b);else if(!n.startsWith('quickjs'))packed[dir+'/'+n]=[b,{mtime:new Date(1980,0,1)}];}
await writeFile(pdfdir+'/resources.bin',zipSync(packed,{level:6,mtime:new Date(1980,0,1)}));await writeFile(pdfdir+'/LICENSE.txt',notices.join('\n\n'));
await writeFile('public/_headers','/preview/v1/*\n  X-Content-Type-Options: nosniff\n  Cache-Control: public, max-age=0, must-revalidate\n/preview/v1/pdf-6.5.438/*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Content-Type-Options: nosniff\n');

const archive=out+'/archive-2.0.2';await mkdir(archive,{recursive:true});
for(const n of ['libarchive.js','worker-bundle.js','libarchive.wasm'])await cp('node_modules/libarchive.js/dist/'+n,archive+'/'+n);
await cp('node_modules/libarchive.js/LICENSE',archive+'/LICENSE.txt');

// Load the terminal renderer only when a human opens a pane. No runtime CDN.
const terminal=out+'/terminal-6.0.0';await mkdir(terminal,{recursive:true});
const term=await build({stdin:{contents:"export {Terminal} from '@xterm/xterm';export {FitAddon} from '@xterm/addon-fit';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,metafile:true,write:false});
await writeFile(terminal+'/screen.js',term.outputFiles[0].text+'\n/* '+(await dependencyLicenses(term.metafile)).replaceAll('*/','* /')+' */\n');
await cp('node_modules/@xterm/xterm/css/xterm.css',terminal+'/screen.css');
