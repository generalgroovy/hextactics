import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,openingBattle,step,Invalid,type Move,type Run} from '../lib/forge/run.ts';
import {suggestions,routeAdvice,threePathBonus,splitBonus} from '../lib/forge/crossing.ts';
import {baseHp,trailHealth} from '../lib/forge/travel-health.ts';
import {departureCost,departureHealth,entryHealth,travel} from '../lib/forge/journey.ts';
import {cache,doors,prizes} from '../lib/forge/world.ts';
import {spells} from '../lib/forge/content.ts';

const act=(r:Run,i:number,m:Move)=>step(r,i,{...m,floor:r.floor});
function group(n=8,linked=true,floor=6,legacy=false){
 const build=(hero:string)=>({hero,sign:'comet' as const,name:''});
 let r=begin('TIDE',build('oh_tipi'),true);
 for(const h of ['steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'].slice(0,n-1))r=enroll(r,build(h));
 delete r.teamPlays; // Keep these launch fixtures on v115 provisions.
 if(legacy)delete r.provisions;
 if(!linked)r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats){
  s.routes=Array.from({length:floor-1},(_,i)=>i>=3?s.seat%(i===3?2:3):1);
  s.clues=2;
 }
 return r;
}
const pick=(r:Run,lanes:number[])=>r.seats.reduce((a,s)=>act(a,s.seat,{op:'pick',lane:lanes[s.seat]}),r);
const ready=(r:Run)=>r.seats.reduce((a,s)=>act(a,s.seat,{op:'lock',lane:s.lane!}),r);

test('A three-path crossing supplies every fighter once, even on consecutive forks. A tentative third lane can be undone',()=>{
 for(const n of [7,8])for(const floor of [4,5,6,7]){
  let r=group(n,true,floor);
  assert.equal(threePathBonus(r),3);
  r=pick(r,r.seats.map(s=>s.seat<2?s.seat:1));
  assert.equal(splitBonus(r),0);
  const third=act(r,2,{op:'pick',lane:2});
  assert.equal(splitBonus(third),3);
  assert.equal(splitBonus(act(third,2,{op:'pick',lane:1})),0);
  const map=pick(r,r.seats.map(s=>s.seat%3)),live=ready(map);
  for(const f of live.fronts){
   const team=f.seats.map(i=>map.seats[i]);
   for(const u of f.game?.units??[])if(u.seat>=0){
    const s=map.seats[u.seat];
    assert.equal(u.hp,baseHp(s,u.hero)+3);
    assert.equal(u.hp,entryHealth(map,s,u.hero,team).hp);
   }
  }
 }
});

test('Supply is fixed at departure. No late change to a previous lobby, smaller party, Free climb or final fork',()=>{
 for(const r of [group(8,true,6,true),group(6),group(5),group(8,false),group(7,true,8)]){
  assert.equal(threePathBonus(r),0);
 }
 const r=group(7);
 assert.equal(threePathBonus(act(r,6,{op:'leave'})),3);
 for(const s of r.seats)s.routes.fill(1);
 assert.equal(threePathBonus(r),3);
 r.floor=3;assert.equal(threePathBonus(r),2);
});

test('Holding or moving the eighth player leaves tiles, enemies, weapons and prizes identical on every fork',()=>{
 for(const seed of ['TIDE','RAIN','FIRE','FROST'])for(const linked of [true,false]){
  const r=group(8,linked);r.seed=seed;
  for(const floor of [4,5,6,7,8]){
   r.floor=floor;
   for(const s of r.seats)s.lane=s.seat%3;
   for(const d of doors(seed,floor,r.rules,true)){
    if(d.kind==='camp')continue;
    const team=r.seats.filter(s=>s.seat<7&&s.lane===d.lane);
    const take=()=>{
     const game=openingBattle(r,d,r.seats.filter(s=>s.lane===d.lane));
     return [game.tiles,game.units.filter(u=>u.seat<0),game.find,cache(seed,d),prizes(seed,d,team[0],true)];
    };
    r.seats[7].lane=(d.lane+1)%3;const fixed=take();
    r.seats[7].lane=d.lane;assert.deepEqual(take(),fixed);
   }
  }
 }
});

test('Free climb limits max HP loss without healing wounds or charging a tired champion hidden debt',()=>{
 for(const n of [6,7,8])for(const legacy of [false,true]){
  const r=group(n,false,6,legacy),s=r.seats[0],id=s.hero,limit=legacy?2:4;
  const b=openingBattle(r,doors(r.seed,6,2,true)[1],r.seats);
  const u=b.units.find(a=>a.seat===0)!;u.hp=0;
  for(let i=0;i<5;i++){
   const before=structuredClone(s),expected=departureHealth(r,s,b,3);
   assert.deepEqual(s,before);
   travel(s,b,3,true,true);assert.deepEqual(trailHealth(s,id),expected);
  }
  assert.equal(trailHealth(s,id).max,limit);
  assert.equal(trailHealth(s,id).hp,1);
  assert.equal(s.fatigue![id],baseHp(s,id)-limit);
  travel(s);assert.equal(trailHealth(s,id).hp,baseHp(s,id));
 }
 assert.equal(group(5,false).seats[0].travelMin,undefined);
});

test('A shared fatigue warning quotes only avoidable loss, even if a single teammate still has headroom',()=>{
 const r=group(8,false);
 const b=openingBattle(r,doors(r.seed,6,2,true)[1],r.seats);
 for(const s of r.seats)s.fatigue={[s.hero]:baseHp(s,s.hero)-4};
 assert.equal(departureCost(r,b,0,3),0);
 const last=r.seats[7];last.fatigue![last.hero]-=2;
 assert.equal(departureCost(r,b,0,3),2);
 assert.equal(departureCost(r,b,1,3),1);
 assert.equal(departureCost(r,b,2,3),0);
});

test('Shared path volunteers are distinct, reachable and visible to ready teammates. A stale search costs nothing',()=>{
 let r=group();
 r.seats[2].clues=0;r.seats[3].paths=[1,2];
 r=act(r,1,{op:'lock',lane:0});
 const plan=suggestions(r),before=structuredClone(r),jobs=routeAdvice(r,1,plan).scouts;
 assert.equal(new Set(jobs).size,3);
 for(const s of r.seats)assert.deepEqual(routeAdvice(r,s.seat,plan).scouts,jobs);
 for(const [lane,vol] of jobs.entries()){
  assert.ok(vol!==undefined&&r.seats[vol].clues&&!r.seats[vol].locked&&r.seats[vol].paths.includes(lane));
 }
 assert.deepEqual(r,before);
 const scouted=act(r,jobs[0]!,{op:'scout',lane:0,seen:0});
 assert.equal(routeAdvice(scouted,1).scouts[0],undefined); // TIDE camp
 assert.throws(()=>act(scouted,jobs[0]!,{op:'scout',lane:0,seen:0}),Invalid);
 assert.equal(scouted.seats[jobs[0]!].clues,1);
});

test('All seats name the same reinforcement only after the risk is known. Joining clears the warning',()=>{
 const blind=pick(group(),[1,0,2,1,0,2,1,0]);
 assert.equal(routeAdvice(blind,0).backup,undefined);
 const r=act(act(blind,0,{op:'scout',lane:0}),1,{op:'scout',lane:2});
 const id=routeAdvice(r,0).backup;
 assert.ok(id!==undefined);
 for(const s of r.seats)assert.equal(routeAdvice(r,s.seat).backup,id);
 assert.equal(routeAdvice(r,id).reinforce,2);
 const next=act(r,id,{op:'pick',lane:2});
 assert.equal(routeAdvice(next,id).backup,undefined);
 const live=ready(next);
 assert.equal(frontOf(live,id)?.seats.length,3);
});

test('Revealing the last ordinary fight can put a healer in the pair without displacing a committed player',()=>{
 let r=group(8,true,7);
 r.seed='GALE';
 for(const s of r.seats){
  const origin=s.seat===0?0:s.seat<=4?1:2;
  s.routes[5]=origin;
  s.paths=doors(r.seed,6,2,true)[origin].paths;
 }
 const report=(run:Run)=>run.seats.filter(s=>suggestions(run)![s.seat]===1);
 const heals=(s:Run['seats'][number])=>s.kit.some(k=>(spells[k].heal??0)>=2);
 r=act(act(r,1,{op:'scout',lane:0}),5,{op:'scout',lane:2});
 const prior=structuredClone(r);
 const seen=act(r,3,{op:'scout',lane:1});
 const duo=report(seen);
 assert.equal(duo.length,2);
 assert.equal(duo.filter(heals).length,1);
 assert.deepEqual(r,prior);
 assert.equal(seen.seats.some(s=>s.lane!==undefined),false);
 const committed=act(act(seen,3,{op:'lock',lane:1}),5,{op:'lock',lane:1});
 const final=suggestions(committed)!;
 assert.equal(final[3],1);assert.equal(final[5],1);
 assert.equal(new Set(final).size,3);
 assert.equal(final.filter(l=>l===2).length,3);
});
