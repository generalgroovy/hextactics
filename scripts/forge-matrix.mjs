// Run matched climbs in bounded workers. Output is one JSON object per line.
// node --experimental-strip-types scripts/forge-matrix.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 3
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {heroes} from '../lib/forge/content.ts';
import {signIds} from '../lib/forge/schools.ts';

const [seeds='FIRE,MOSS,INK,TIDE,CRAG,GALE',jobs='3',filter=signIds.join(',')]=process.argv.slice(2);
const queue=filter.split(','),distinct=new Set(seeds.split(','));
assert.ok(distinct.size===seeds.split(',').length&&[...distinct].every(s=>/^[A-Z0-9-]{1,14}$/.test(s)));
assert.ok(Number.isInteger(+jobs)&&+jobs>0&&+jobs<=8);
assert.ok(queue.length===new Set(queue).size&&queue.every(k=>signIds.includes(k)));
const file=fileURLToPath(new URL('./forge-climbs.mjs',import.meta.url));
const seen=new Set(),picks=new Map(),expected=distinct.size*Object.keys(heroes).length*queue.length;
async function worker(){
 while(queue.length){
  const sign=queue.shift();
  const child=spawn(process.execPath,['--experimental-strip-types',file,seeds,'1','mixed','draft','*','111111111','steezo',sign,'--read'],{stdio:['ignore','pipe','inherit'],windowsHide:true});
  const exit=new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve)});
  let pending='';
  for await(const data of child.stdout.setEncoding('utf8')){
   pending+=data;
   let end;
   while((end=pending.indexOf('\n'))!==-1){
    const text=pending.slice(0,end).trim();pending=pending.slice(end+1);
    if(!text)continue;
    const r=JSON.parse(text),key=r.seed+'/'+r.id,match=key+'/'+r.sign;
    assert.ok(Object.hasOwn(heroes,r.id)&&distinct.has(r.seed)&&r.sign===sign&&!seen.has(match));seen.add(match);
    assert.ok(r.log.every(([id],i)=>id==='f'+(i+1)+'l1')&&r.clear===Boolean(r.floor===9&&r.log.at(-1)[2]==='party'));
    // Rewards may vary across champions, never across signs for the same champion and seed.
    const prev=picks.get(key)??[],n=Math.min(prev.length,r.picks.length);
    assert.deepEqual(r.picks.slice(0,n),prev.slice(0,n),match);
    if(r.picks.length>prev.length)picks.set(key,r.picks);
    process.stdout.write(text+'\n');
   }
  }
  assert.equal(pending.trim(),'');assert.equal(await exit,0,sign);
 }
}
await Promise.all(Array.from({length:+jobs},worker));
assert.equal(seen.size,expected);
