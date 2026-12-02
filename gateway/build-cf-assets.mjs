// Shared sidecar for base and Work Tree. Precompute Wrangler-compatible hashes at build time.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {blake3} from '@noble/hashes/blake3.js';
import {zipSync,strToU8} from 'fflate';
const manifest={},files={};const headers=await readFile('public/_headers','utf8');
async function visit(dir){for(const item of (await readdir('public/'+dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const rel=dir+item.name;
 if(item.isDirectory()){await visit(rel+'/');continue;}if(rel.startsWith('_'))continue;
 const raw=await readFile('public/'+rel),ext=extname(rel).slice(1),hash=Buffer.from(blake3(strToU8(raw.toString('base64')+ext))).toString('hex').slice(0,32);
 manifest['/'+rel]={hash,size:raw.length};files[rel]=raw;}}
await visit('');files['manifest.json']=strToU8(JSON.stringify({manifest,headers}));await writeFile(process.argv[2],zipSync(files,{level:0,mtime:new Date(1980,0,1)}));
