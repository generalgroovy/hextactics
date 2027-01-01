import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,knownOrders,liveSeats,scoutSteps,surveyGain,step,Invalid,type Run,type Move} from '../lib/forge/run.ts';
import {canLock,routeOutlook,splitBonus,suggestions} from '../lib/forge/crossing.ts';
import {travel,entryHealth,departureStrain,foughtApart,trailHealth} from '../lib/forge/journey.ts';
import {doors,battle} from '../lib/forge/world.ts';
import {heroes} from '../lib/forge/content.ts';
import {choose} from '../lib/forge/ai.ts';
import {defaultSign} from '../lib/forge/schools.ts';
import type {Beat} from '../lib/forge/model.ts';

const act=(r:Run,seat:number,m:Move)=>step(r,seat,{...m,floor:r.floor});
function map(size:number,floor:number,free=false,seed='INK',old=false){
 const build=(hero:string)=>({hero,name:'',sign:defaultSign(hero)});
 let r=begin(seed,build('oh_tipi'),true);
 for(let i=1;i<size;i++)r=enroll(r,build(Object.keys(heroes)[i]));
 if(old)delete r.guided;
 if(free)r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats){
  s.routes=Array(floor-1).fill(1);s.clues=2;
  s.allies=['haara'];s.reserves.haara=heroes.haara.kit;
  if(floor===9)s.paths=[1];
 }
 return r;
}
const lock=(r:Run,lanes:number[])=>liveSeats(r).reduce((a,s)=>act(a,s.seat,{op:'lock',lane:lanes[s.seat]}),r);

test('First scout shares opponents, second shares layout and a verified extra order. Neither commits a path',()=>{
 let r=map(5,5);
 const d=doors(r.seed,5,2).find(d=>d.kind==='elite')!,lane=d.lane;
 assert.equal(scoutSteps(r,d),2);
 r=act(r,1,{op:'scout',lane});
 assert.deepEqual(r.scouts[lane],[1]);assert.equal(scoutSteps(r,d),1);
 assert.equal(r.seats[0].clues,2);assert.equal(r.seats[1].clues,1);
 const first=r;
 assert.ok(surveyGain(r,d));
 assert.throws(()=>act(r,0,{op:'scout',lane,seen:0}),/kept your scout/);
 assert.equal(r.seats[0].clues,2);
 r=act(r,0,{op:'scout',lane,seen:1});
 assert.deepEqual(r.scouts[lane],[1,0,2]);assert.equal(scoutSteps(r,d),0);
 assert.ok(r.seats.every(s=>s.lane===undefined&&!s.locked));
 assert.throws(()=>act(r,3,{op:'scout',lane}),Invalid);
 const plan=suggestions(r)!;assert.equal(plan.filter(l=>l===lane).length,3);
 const f=lock(r,plan).fronts.find(f=>f.door.lane===lane)!;
 assert.equal(knownOrders(f).length,1);
 assert.deepEqual(knownOrders(f),choose(f.game!,'foes').slice(0,1));
 const other=lock(first,plan).fronts.find(f=>f.door.lane===lane)!;
 assert.equal(knownOrders(other).length,0);
 assert.deepEqual(f.game,other.game);
 assert.deepEqual(first.scouts[lane],[1]);
});

test('Camp takes one click and never consumes a second scout. Before recruitment and in old saves clues remain independent',()=>{
 const r=map(6,6,true),camp=doors(r.seed,6,2).find(d=>d.kind==='camp')!;
 const scouted=act(r,0,{op:'scout',lane:camp.lane});
 assert.equal(scoutSteps(scouted,camp),0);
 assert.throws(()=>act(scouted,0,{op:'scout',lane:camp.lane}),Invalid);
 for(const prior of [map(6,2,true),map(6,5,true,'INK',true)]){
  let a=prior;
  for(let i=0;i<3;i++)a=act(a,i,{op:'scout',lane:1});
  assert.equal(a.scouts[1].length,3);
 }
});

test('Scouts stack with prior split intel, without duplicating sentry plans at the summit',()=>{
 let r=map(8,9,true);
 r.seats[1].routes[7]=2;r.seats[2].routes[7]=0;
 for(let seat=0;seat<2;seat++)r=act(r,seat,{op:'scout',lane:1});
 assert.equal(surveyGain(r,doors(r.seed,9,2)[0]),false);
 const f=lock(r,Array(8).fill(1)).fronts[0],known=knownOrders(f);
 assert.equal(new Set(known.map(o=>o.unit)).size,known.length);
 assert.equal(known.length,4);
 for(const o of known)assert.deepEqual(o,choose(f.game!,'foes').find(p=>p.unit===o.unit));
});

test('A group can change course before a forced three-way split. Only a genuine one-to-three crossing grants 2 HP',()=>{
 let r=map(5,4);
 for(const s of r.seats)r=act(r,s.seat,{op:'pick',lane:1});
 assert.match(routeOutlook(r)!,/all 3 paths next floor/);
 const alternative=suggestions(r)!;
 assert.equal(new Set(alternative).size,2);
 r=act(r,0,{op:'pick',lane:0});assert.equal(routeOutlook(r),undefined);
 const lanes=[1,0,2,1,0];
 for(const type of ['together','apart','free','old']){
  let s=map(5,5,type==='free','INK',type==='old');
  if(type==='apart')s.seats[1].routes[3]=0;
  if(type==='together')assert.match(routeOutlook(s)!,/20 HP/);
  for(const seat of s.seats)s=act(s,seat.seat,{op:'pick',lane:lanes[seat.seat]});
  const bonus=type==='together'?2:0;
  assert.equal(splitBonus(s),bonus);
  const started=lock(s,lanes);
  for(const f of started.fronts){
   const team=f.seats.map(i=>s.seats[i]);
   const original=battle(s.seed,f.door,team);
   assert.deepEqual(f.game!.tiles,original.tiles);
   assert.deepEqual(f.game!.units.filter(u=>u.seat===-1),original.units.filter(u=>u.seat===-1));
   for(const u of f.game!.units.filter(u=>u.seat>=0)){
    const plan=entryHealth(s,s.seats[u.seat],u.hero,team);
    assert.equal(u.hp,plan.hp);assert.equal(u.maxHp,plan.max);
    assert.equal(u.maxHp,heroes[u.hero].hp+bonus);
   }
  }
 }
});

test('A ready player stays put. Scouting a late elite moves the suggestion off tentative choices, never the choices themselves',()=>{
 for(const seed of ['FIRE','TIDE','INK','LOAM']){
  let r=map(5,5,false,seed);
  const wing=doors(seed,5,2).find(d=>d.kind==='elite')!.lane;
  r=act(r,0,{op:'lock',lane:1});
  for(const seat of [1,2,3,4])r=act(r,seat,{op:'pick',lane:[1,0,1,2,2][seat]});
  const next=act(r,1,{op:'scout',lane:wing}),before=structuredClone(next);
  const plan=suggestions(next)!;
  assert.equal(plan[0],1);assert.equal(plan.filter(a=>a===wing).length,3);
  assert.deepEqual(next,before);assert.ok(plan.every((l,i)=>canLock(next,i,l)));
 }
});

test('Pre-relay climbs retain their old strain limits and a single splash never counts twice',()=>{
 for(const [size,old] of [[5,false],[6,false],[8,false],[8,true]] as const){
  const r=map(size,4,true,'FIRE',old),large=size>=6&&!old;
  delete r.relay; // saved before Free climb rescues
  const g=lock(r,Array(size).fill(1)).fronts[0].game!;
  const hit=(actor:string):Beat=>({kind:'excess',actor,phase:'impact',to:{q:0,r:0}});
  assert.equal(departureStrain(r,0,g,[hit('e0')]),0);
  assert.equal(departureStrain(r,0,g,[hit('p1'),hit('p1')]),2);
  assert.equal(departureStrain(r,2,g,[hit('p3')]),large?2:4);
  for(const floor of [1,2,9])assert.equal(departureStrain(r,0,{...g,floor},[hit('p1')]),0);
  const s=r.seats[0];g.units[0].hp-=2;
  travel(s,g,2,r.fatigue);const a=trailHealth(s,s.hero);
  assert.equal(a.max,large?9:11);assert.equal(a.hp,7);
  assert.equal(!!r.fatigue,large);
 }
});

test('Recovery is per fighter. Camp and rest remove fatigue. Meeting after two fights restores two lost max HP',()=>{
 const r=map(8,7,true);
 delete r.teamPlays; // Previously saved Free climb.
 const s=r.seats[0],base=heroes[s.hero].hp;
 s.fatigue={[s.hero]:6};s.wounds={[s.hero]:4};
 const last=doors(r.seed,6,2),camp=last.find(d=>d.kind==='camp')!.lane;
 for(const lane of [1,camp,2-camp]){
  const team=r.seats;team[1].routes[5]=lane;
  const game=lock(r,Array(8).fill(1)).fronts[0].game!;
  const view=entryHealth(r,s,s.hero,team);
  assert.deepEqual([game.units[0].hp,game.units[0].maxHp],[view.hp,view.max]);
  assert.equal(view.max,lane===2-camp?base-4:base-6);
  assert.equal(view.hp,lane===1?base-10:lane===camp?view.max-2:view.max);
  assert.equal(foughtApart(r,team),lane===2-camp);
 }
 r.seats[1].routes[5]=1;
 const swapped=act(r,0,{op:'switch'});
 const f=frontOf(lock(swapped,Array(8).fill(1)),0)!;
 travel(swapped.seats[0],f.game,0,true);
 assert.equal(trailHealth(swapped.seats[0],s.hero).hp,base);
 s.fatigue[s.hero]=60;assert.equal(trailHealth(s,s.hero).max,4);
 delete s.travelMin;assert.equal(trailHealth(s,s.hero).max,2);
 travel(s);assert.equal(trailHealth(s,s.hero).max,base);
});

test('With six travellers even a revealed elite leaves three players to protect the other wing',()=>{
 const r=map(6,5,true);
 const elite=doors(r.seed,5,2).find(d=>d.kind==='elite')!.lane;
 r.seats[0].fatigue={oh_tipi:2};
 const scouted=act(act(r,0,{op:'scout',lane:1}),1,{op:'scout',lane:elite});
 const plan=suggestions(scouted)!;
 assert.equal(plan.filter(l=>l===elite).length,3);
 assert.equal(plan.filter(l=>l===1).length,3);
 assert.deepEqual(lock(scouted,plan).fronts.map(f=>f.seats.length),[3,3]);
});

test('Large Free climb only suggests discovered fights and always allows a single party. Ready, absent and disconnected seats stay safe',()=>{
 let r=map(8,5,true);
 r.seats[0].fatigue={oh_tipi:2};
 assert.equal(suggestions(r),undefined);
 r=act(r,0,{op:'scout',lane:1});assert.equal(suggestions(r),undefined);
 r=act(r,0,{op:'scout',lane:0});
 r=act(r,4,{op:'leave'});r=act(r,1,{op:'lock',lane:1});
 const plan=suggestions(r)!;
 assert.equal(plan[1],1);assert.equal(plan[4],undefined);
 assert.ok(plan.every(l=>l===0||l===1));assert.equal(new Set(plan.filter(Number.isInteger)).size,2);
 const together=liveSeats(r).filter(s=>!s.locked).reduce((r,s)=>act(r,s.seat,{op:'lock',lane:1}),r);
 assert.equal(together.fronts.length,1);assert.ok(together.fatigue);
 const next=map(8,6,true);next.seats[1].routes[4]=0;
 assert.ok(suggestions(next)!.every(l=>l===1));
});
