import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const folder=new URL('./vendor/',import.meta.url);
const {commit,files}=JSON.parse(await readFile(new URL('UPSTREAM.json',folder),'utf8'));
assert.equal(commit,'b830ec950faba0a46dda564be3e2d854afed94f1');
assert.deepEqual((await readdir(folder)).sort(),[...Object.keys(files),'UPSTREAM.json'].sort());
const upstream=process.argv[2];
for(const [name,{sha256,upstream:sourcePath,excerpt}] of Object.entries(files)){
  const contents=await readFile(new URL(name,folder),'utf8');
  assert.equal(createHash('sha256').update(contents).digest('hex'),sha256,name);
  if(!upstream)continue;
  const original=execFileSync('git',['-C',upstream,'show',commit+':'+sourcePath],{encoding:'utf8'});
  if(!excerpt){assert.equal(contents,original,name);continue;}
  const from=original.indexOf(excerpt[0]),to=original.indexOf(excerpt[1],from);
  assert.ok(from>=0&&to>from,name);
  const exact=original.slice(from,to).trimEnd();
  if(name==='plan-policy.ts'){
    const paragraphs=exact.split('\n').map(line=>line.replace(/^ {14}/,'')).join('\n');
    const policy=JSON.parse(contents.trim().slice('export const PLAN_POLICY = '.length));
    assert.equal(policy,paragraphs,name);
  }else assert.ok(contents.includes(exact),name);
}
console.log('Verified DSH goal and plan excerpts at '+commit);
