// node --experimental-strip-types scripts/summarize-matched.mjs <shard-directory> > report.csv
// Keep stdout machine-readable. Counts and failed controls go to stderr.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {towerChampion} from '../lib/tower-v23.ts';

const dir=process.argv[2]??'.';
const ids=PLAYABLE_CHAMPIONS.map(c=>c.id);
const match=r=>[r.seed,r.n,r.id].join('/');
const shared=new Map();
function identical(key,value){
 if(shared.has(key))assert.deepEqual(value,shared.get(key),key);
 else shared.set(key,value);
}
function read(prefix,design,seeds,sizes){
 const result=new Map();
 const names=fs.readdirSync(dir).filter(f=>new RegExp('^'+prefix+'[0-9]+[.]jsonl$').test(f));
 for(const name of names){
  const lines=fs.readFileSync(path.join(dir,name),'utf8').trim().split(/\r?\n/);
  for(const line of lines){
   const r=JSON.parse(line),key=match(r);
   assert.equal(r.design,design);
   assert.ok(!result.has(key),'Duplicate '+key);
   assert.deepEqual(r.helpers,r.n===1?[]:['steezo']);
   assert.equal(r.rooms.length,r.floor);
   assert.equal(r.rewards.length,r.n);
   assert.equal(r.clear,r.floor===9&&r.rooms.at(-1).clear);
   for(const [i,m] of r.rooms.entries()){
    assert.equal(m.id,'floor-'+(i+1)+'-'+'000001220'[i]);
    assert.equal(m.clear,i<r.rooms.length-1||r.clear);
    identical(r.seed+'/'+m.id,[m.map,m.foes]);
   }
   for(const seat of r.rewards){
    assert.equal(seat.length,r.clear?8:r.floor-1);
    if(design!=='draft')seat.forEach((value,i)=>identical(design+'/'+i,value));
   }
   result.set(key,r);
  }
 }
 assert.equal(result.size,ids.length*seeds.length*sizes.length,prefix);
 return result;
}
const columns=['result','battle_rounds','founder_turns','guard','cast','strike','AP','clash','effects_only','KO','longest_room','prizes'];
const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
const emit=a=>console.log(a.map(quote).join(','));
emit(['starter','id','schedule','seed','seats','teammate',...['before','after'].flatMap(label=>columns.map(c=>label+'_'+c))]);
function metrics(r){
 const battles=r.rooms.filter(m=>m.rounds);
 const sum=k=>battles.reduce((n,m)=>n+m[k],0);
 return [r.clear?'W':r.floor,...['rounds','turns','guard','cast','strike','spent','clash','effects','ko'].map(sum),
  Math.max(...battles.map(m=>m.rounds)),r.rewards.map(seat=>seat.join('/')).join(' | ')];
}
function panel(design,baseline,candidate,seeds,sizes){
 const old=read(baseline,design,seeds,sizes),current=read(candidate,design,seeds,sizes);
 for(const seed of seeds)for(const n of sizes){
  const stage=x=>x.clear?10:x.floor;
  const stats={before:0,after:0,later:0,earlier:0,same:0};
  for(const id of ids){
   const key=match({seed,n,id}),a=old.get(key),b=current.get(key);
   assert.ok(a&&b,key);
   stats.before+=Number(a.clear);
   stats.after+=Number(b.clear);
   stats[stage(a)>stage(b)?'earlier':stage(a)<stage(b)?'later':'same']++;
   emit([towerChampion(id,'hero').displayName,id,design,seed,n,b.helpers.join('/'),...metrics(a),...metrics(b)]);
  }
  console.error(design,seed,n,stats);
 }
}
panel('controlled','base','final',['FIRE','MOSS'],[1,2]);
panel('support','supportbase','supportfinal',['FIRE'],[1]);
panel('draft','legalbase','draft',['FIRE'],[1,2]);
