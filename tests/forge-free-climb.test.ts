import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,step,openingBattle,canAssist,Invalid,healingAid,rescueTarget,type Run,type Move} from '../lib/forge/run.ts';
import {choose,consider} from '../lib/forge/ai.ts';
import {heroes} from '../lib/forge/content.ts';
import {doors,battle} from '../lib/forge/world.ts';
import {resolve} from '../lib/forge/engine.ts';
import {suggestions,splitOptions} from '../lib/forge/crossing.ts';
import {departureStrain,entryHealth,travel,trailHealth} from '../lib/forge/journey.ts';
import {prepareOpening,publicPreview} from '../app/forge/intent-preview.ts';
import type {Beat} from '../lib/forge/model.ts';

const play=(r:Run,i:number,m:Move)=>step(r,i,{...m,floor:r.floor});
function setup(count=8,floor=5,linked=false,legacy=false){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin('FIRE',build('oh_tipi'),true);
 for(const id of Object.keys(heroes).filter(id=>id!=='oh_tipi').slice(0,count-1))r=enroll(r,build(id));
 if(legacy)delete r.relay;
 if(!linked)r=play(r,0,{op:'mode',linked:false});
 r=play(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats){
  s.routes=Array(floor-1).fill(1);s.clues=2;
 }
 return r;
}
function enter(run:Run,lanes:number[]){
 return lanes.reduce((r,lane,i)=>play(r,i,{op:'lock',lane}),run);
}

test('Slicing a crowded AI search never changes an order or the board it read',()=>{
 for(const floor of [1,3,5,7,9]){
  const r=setup(8,floor),d=doors(r.seed,floor,2).find(q=>q.kind==='elite')??doors(r.seed,floor,2)[0];
  const b=openingBattle(r,d,r.seats),saved=structuredClone(b);
  const job=consider(b,'foes','mixed',true);
  let progress=job.next(),pauses=0;
  while(!progress.done){pauses++;progress=job.next()}
  if(floor===5)assert.ok(pauses>3);
  assert.deepEqual(progress.value,choose(b,'foes'));
  assert.deepEqual(b,saved);
 }
});

test('New Free travel rules depend on the starting lobby, never attendance or departures',()=>{
 for(let n=2;n<=8;n++){
  let r=setup(n);
  assert.equal(!!r.relay,n>=4);assert.equal(!!r.fatigue,n>=6);
  assert.ok(!setup(n,5,true).relay&&!setup(n,5,false,true).relay);
  r=play(r,n-1,{op:'leave'});
  assert.equal(!!r.relay,n>=4);assert.equal(!!r.fatigue,n>=6);
 }
});

test('A single extra cast costs one, a repeated volley can cost three. Neither the foe nor the next floor can add a second tax',()=>{
 const r=setup(),b=enter(r,Array(8).fill(1)).fronts[0].game!;
 const extra=(actor:string):Beat=>({kind:'excess',phase:'impact',actor,to:{q:0,r:0}});
 assert.equal(departureStrain(r,0,b,[extra('p0'),extra('p0'),extra('e0')]),1);
 assert.equal(departureStrain(r,1,b,[extra('p1'),extra('p2'),extra('p3')]),3);
 assert.equal(departureStrain(r,3,b,[extra('p4')]),3);
 assert.equal(departureStrain(r,0,{...b,floor:9},[extra('p1')]),0);
 const s=r.seats[0];travel(s,b,3,true);
 assert.equal(trailHealth(s,s.hero).max,heroes[s.hero].hp-3);
});

test('Win a knockout on each front to exchange one rescue each. No self-targets, double spend, future orders or stale rounds',()=>{
 let r=enter(setup(),[1,2,1,2,1,2,1,2]);
 const a=frontOf(r,0)!,b=frontOf(r,1)!;
 assert.equal(canAssist(r,a),false);
 const target=b.game!.units.find(u=>u.seat===1)!;target.hp=2;
 const order={op:'aid' as const,round:1,door:b.door.id,target:target.id};
 assert.throws(()=>play(r,0,order),Invalid);
 a.game!.units.find(u=>u.seat<0)!.hp=0;
 assert.ok(healingAid(r)&&canAssist(r,a)&&!canAssist(r,b));
 assert.equal(rescueTarget(r,a)?.u.id,target.id);
 for(const bad of [{round:2},{door:a.door.id,target:'p0'},{target:'e0'}])
  assert.throws(()=>play(r,0,{...order,...bad}),Invalid);
 const before=structuredClone(r);
 r=play(r,0,order);assert.equal(before.seats[0].shields,undefined);
 assert.ok(!canAssist(r,frontOf(r,0)!));assert.equal(r.seats[0].shields,1);
 assert.throws(()=>play(r,2,{...order,target:'p3'}),Invalid);
 const other=frontOf(r,1)!;
 assert.equal(!!other.game!.aid?.[0].heal,true);
 const next=resolve(other.game!,[]);
 assert.equal(next.battle.units.find(u=>u.id===target.id)!.hp,4);
 assert.ok(!next.battle.aid);
 other.game!.units.find(u=>u.seat<0)!.hp=0;
 r=play(r,1,{...order,door:a.door.id,target:'p0'});
 assert.equal(frontOf(r,0)!.game!.aid?.[0].from,1);
});

test('A camp cannot unlock early rescue. Existing lobbies wait for room clearance',()=>{
 for(const old of [true,false]){
  const m=setup(6,6,false,old);
  const camp=doors(m.seed,m.floor,2).find(d=>d.kind==='camp')!.lane;
  const r=enter(m,[1,camp,1,1,1,1]);
  const a=frontOf(r,0)!;
  a.game!.units.find(u=>u.seat<0)!.hp=0;
  assert.ok(!canAssist(r,a)&&canAssist(r,frontOf(r,1)!)&&!healingAid(r));
  const two=enter(m,[1,2-camp,1,2-camp,1,2-camp]),c=frontOf(two,0)!;
  c.game!.units.find(u=>u.seat<0)!.hp=0;
  assert.equal(canAssist(two,c),!old);
  assert.equal(healingAid(two),!old);
 }
});

test('New parties can split proactively. Unknown paths stay hidden and no pair is advised into three rivals',()=>{
 for(const size of [4,5,6,7,8]){
  const r=setup(size),s=play(r,0,{op:'scout',lane:1});
  assert.equal(suggestions(s),undefined);
  const west=play(s,1,{op:'scout',lane:0});
  assert.equal(!!suggestions(west),size>=5);
  assert.throws(()=>play(west,2,{op:'propose',paths:3}),Invalid);
  const known=play(west,2,{op:'scout',lane:2});
  assert.equal(new Set(suggestions(known)).size,2);
  assert.equal(!!splitOptions(known),size>=7);
  if(size<7)assert.throws(()=>play(known,2,{op:'propose',paths:3}),Invalid);
  const t=size>=7?play(known,2,{op:'propose',paths:3}):known,layout=suggestions(t)!;
  assert.ok(layout.includes(1)&&layout.includes(2));
  assert.equal(layout.includes(0),size>=7);
  const room=enter(t,layout);
  assert.equal(room.fronts.length,size>=7?3:2);
  assert.equal(room.proposal,undefined);
  if(size>=7){
   assert.equal(room.fronts[0].seats.length,3);
   const one=play(t,2,{op:'lock',lane:layout[2]});
   assert.equal(suggestions(one)![2],layout[2]);
   const hurt=structuredClone(t),s=hurt.seats[0];s.wounds={[s.hero]:9};
   assert.equal(new Set(suggestions(hurt)).size,2);
  }
  assert.ok(room.fronts.every(f=>f.seats.length>=2));
  assert.equal(enter(t,Array(size).fill(1)).fronts.length,1);
 }
});

test('a guest can propose three routes at six travelling HP but not five, on either eligible FIRE fork',()=>{
 for(const floor of [5,7]){
  let r=setup(8,floor);
  for(const lane of [0,1,2])r=play(r,lane,{op:'scout',lane});
  const leader=r.seats[0],id=leader.hero;
  leader.fatigue={[id]:3};leader.wounds={[id]:heroes[id].hp-8};
  assert.equal(splitOptions(r),undefined);
  assert.throws(()=>play(r,2,{op:'propose',paths:3}),Invalid);
  assert.equal(new Set(suggestions(r)).size,2);
  leader.wounds[id]--;
  assert.ok(splitOptions(r));
  const offer=play(r,2,{op:'propose',paths:3});
  assert.equal(new Set(suggestions(offer)).size,3);
  assert.equal(offer.proposal?.seat,2);
 }
});

test('Any unlocked friend can propose a route without choosing a door or altering a commitment',()=>{
 let r=setup();
 for(const lane of [0,1,2])r=play(r,lane,{op:'scout',lane});
 r=play(r,0,{op:'lock',lane:1});
 r=play(r,5,{op:'pick',lane:2});
 const wide=play(r,3,{op:'propose',paths:3});
 assert.deepEqual(wide.seats,r.seats);
 assert.deepEqual(wide.proposal,{seat:3,paths:3});
 assert.equal(suggestions(wide)![0],1);
 assert.throws(()=>play(wide,0,{op:'propose',paths:2}),Invalid);
 assert.throws(()=>play(wide,2,{op:'propose',paths:4 as 3}),Invalid);
 assert.throws(()=>step(wide,2,{op:'propose',paths:2,floor:3}),Invalid);
 assert.equal(play(wide,3,{op:'leave'}).proposal,undefined);
 const back=play(wide,1,{op:'propose',paths:2});
 assert.deepEqual(suggestions(back),suggestions(r));
 assert.deepEqual(back.seats,r.seats);
});

test('A visible lethal blow outranks lower HP. A shield must actually prevent it',()=>{
 const r=enter(setup(),[1,2,1,2,1,2,1,2]);
 const from=frontOf(r,0)!,f=frontOf(r,1)!,b=f.game!;
 from.game!.units.find(u=>u.seat<0)!.hp=0;
 const hurt=b.units.find(u=>u.seat===1)!,victim=b.units.find(u=>u.seat===3)!,enemy=b.units.find(u=>u.seat<0)!;
 hurt.hp=1; victim.hp=2;
 Object.assign(enemy,{q:0,r:0}); Object.assign(victim,{q:1,r:0});
 for(const t of b.tiles){t.height=0;t.ground='grass';delete t.field}
 f.reports=[];
 assert.equal(rescueTarget(r,from)?.u.id,hurt.id);
 f.reports=[{unit:enemy.id,action:'strike',aim:{q:1,r:0}}];
 const before=structuredClone(r),help=rescueTarget(r,from)!;
 assert.equal(help.u.id,victim.id);assert.equal(help.projected,0);assert.ok(help.saved>0);
 assert.deepEqual(r,before);
 const sent=play(r,0,{op:'aid',round:b.round,door:f.door.id,target:victim.id});
 const after=resolve(frontOf(sent,1)!.game!,f.reports);
 assert.equal(after.battle.units.find(u=>u.id===victim.id)!.hp,help.saved);
});

test('Prewarming a late reunion is read-only, matches launch exactly and never gives out unscouted orders',()=>{
 const r=setup(8,7);
 const last=doors(r.seed,6,2),camp=last.find(d=>d.kind==='camp')!.lane;
 const d=doors(r.seed,7,2)[1];
 for(const origin of [1,camp,2-camp]){
  const s=r.seats[0];
  s.perks=['satchel'];s.fatigue={[s.hero]:4};s.wounds={[s.hero]:5};
  r.seats[1].routes[5]=origin;
  const prior=structuredClone(r),preview=openingBattle(r,d,r.seats);
  prepareOpening(preview);
  assert.deepEqual(r,prior);
  const arrived=enter(r,Array(8).fill(1)),front=arrived.fronts[0],g=front.game!;
  const expected=entryHealth(r,s,s.hero,r.seats),u=g.units[0];
  assert.deepEqual([u.hp,u.maxHp],[expected.hp,expected.max]);
  assert.equal(u.hp,origin===1?4:origin===camp?6:7);
  assert.deepEqual(g,preview);assert.deepEqual(publicPreview(front).exact,front.reports);
  const plain=battle(r.seed,d,r.seats);
  assert.deepEqual(g.tiles,plain.tiles);
  assert.deepEqual(g.units.filter(u=>u.seat<0),plain.units.filter(u=>u.seat<0));
  assert.deepEqual(g.find,plain.find);
  assert.equal(arrived.seats[0].fatigue?.[s.hero],origin===2-camp?3:4);
  const old=structuredClone(r);delete old.partners;delete old.teamPlays;
  const legacy=enter(old,Array(8).fill(1));
  assert.equal(legacy.fronts[0].game!.units[0].hp,origin===1?4:origin===camp?6:13);
  assert.equal(!!legacy.seats[0].fatigue,origin!==2-camp);
 }
});
