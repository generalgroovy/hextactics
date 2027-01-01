import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,step,openingBattle,frontOf,type Move,type Run} from '../lib/forge/run.ts';
import {at,type Order} from '../lib/forge/model.ts';
import {resolve,issue} from '../lib/forge/engine.ts';
import {preview} from '../lib/forge/planning.ts';
import {onTrail,partnerPlay,teamPlays,recordPlays,type TeamPlay} from '../lib/forge/team-plays.ts';
import {comparePath,entryHealth,departureHealth,departureCost,departureStrain,bankRally,trailHealth,travel} from '../lib/forge/journey.ts';
import {baseHp} from '../lib/forge/travel-health.ts';
import {splitBonus,threePathBonus} from '../lib/forge/crossing.ts';
import {cache,doors,prizes} from '../lib/forge/world.ts';

const act=(r:Run,i:number,m:Move)=>step(r,i,{...m,floor:r.floor});
function map(n=8,linked=false,floor=5,classic=false){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin('TIDE',build('oh_tipi'),true);
 for(const id of ['steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'].slice(0,n-1))r=enroll(r,build(id));
 if(classic)delete r.teamPlays;
 if(!linked)r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats)s.routes=Array(floor-1).fill(1);
 return r;
}
function room(){
 let r=map();
 for(const s of r.seats)r=act(r,s.seat,{op:'lock',lane:s.seat<3?1:0});
 const f=frontOf(r,0)!,b=f.game!;
 delete b.find;delete b.rings;delete b.form;
 b.tiles=[];
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=4)b.tiles.push({q,r,height:0,ground:'grass'});
 const [a,z,t]=b.units.filter(u=>u.seat>=0),e=b.units.find(u=>u.seat<0)!;
 b.units=[a,z,t,e];f.reports=[];
 for(const [i,u] of b.units.entries()){
  u.q=[-2,0,-1,1][i];u.r=i===2?2:0;u.hp=u.maxHp=10;u.spells=['jet'];u.trait='';u.perks=[];
  delete u.weapon;
 }
 const shot:Order={unit:a.id,action:'cast',spell:'jet',aim:at(e)};
 const strike:Order={unit:z.id,action:'strike',aim:at(e)};
 const protect:Order={unit:t.id,protect:z.id};
 const enemy:Order={unit:e.id,action:'cast',spell:'jet',aim:at(z)};
 const plays=(orders:Order[])=>{
  for(const order of orders)assert.equal(issue(b,order),undefined);
  return teamPlays(b,resolve(b,orders).events);
 };
 return {r,b,a,z,t,e,shot,strike,protect,enemy,plays};
}

test('Both modes set the rule once. Existing lobbies and teams of five keep their travel rules',()=>{
 for(const linked of [true,false])for(const n of [2,3,4,5,6,7,8]){
  const r=map(n,linked);
  assert.equal(!!r.teamPlays,n>=6);
  assert.equal(!!r.relay,!linked&&n>=4);
  assert.equal(!!r.endurance,n>=6||!linked&&n>=3);
  assert.equal(threePathBonus(r),linked&&n>=3?2:0);
  assert.equal(!!map(n,linked,5,true).teamPlays,false);
  for(const floor of [1,2,3,8,9])assert.equal(onTrail({...r,floor}),n>=6&&floor>=3&&floor<9);
 }
 assert.equal(threePathBonus(map(8,true,5,true)),3);
 assert.ok(!map(8,true,5,true).fatigue);
 assert.equal(threePathBonus(act(map(6,true),5,{op:'leave'})),2);
});

test('A real melee and spell impact must hit the same rival. A block, miss, or two spells cannot earn a Pincer',()=>{
 const {shot,strike,z,t,e,plays}=room();
 assert.deepEqual(plays([shot,strike]).map(p=>p.play),['Pincer']);
 assert.deepEqual(plays([shot,strike]),plays([strike,shot]));
 assert.deepEqual(plays([shot,{...shot,unit:t.id}]),[]);
 assert.deepEqual(plays([{...shot,aim:{q:-2,r:1}},strike]),[]);
 e.status.ward=1;
 assert.deepEqual(plays([shot,strike,{unit:e.id,guard:true}]),[]);
 delete e.status.ward;
 z.seat=0;
 assert.equal(plays([shot,strike])[0].play,'Pincer','A recruit and lead can coordinate');
});

test('Protect must absorb damage and Relay must deliver the borrowed element. Neither can award preview credit',()=>{
 const {r,b,a,z,t,enemy,shot,protect,plays}=room();
 assert.deepEqual(plays([protect]),[]);
 assert.deepEqual(plays([protect,enemy]),[{a:t.id,b:z.id,round:1,play:'Protect'}]);
 const seen=preview(b,[protect],[enemy],t.seat,{},true).outcome;
 assert.equal(teamPlays(b,seen.events)[0].play,'Protect');
 assert.equal(teamPlays(b,preview(b,[protect],[],t.seat,{},true).outcome.events).length,0);
 assert.deepEqual(frontOf(r,0)!.plays,[]);
 const bend={...shot,via:at(z)},guard={unit:z.id,guard:true};
 assert.deepEqual(plays([bend,guard]),[{a:a.id,b:z.id,round:1,play:'Relay'}]);
 assert.deepEqual(plays([bend]),[]);
 z.hero=a.hero;
 assert.deepEqual(plays([bend,guard]),[]);
});

test('Only distinct participants receive the waiver. Multiple partners and repeated turns cannot accumulate credit',()=>{
 const {r,b,a,z,t,shot,strike,protect,enemy,plays}=room();
 const f=frontOf(r,0)!,earned=f.plays!;
 recordPlays(earned,plays([strike,shot]));
 recordPlays(earned,plays([strike,shot]));
 assert.equal(earned.length,1);
 for(const [i,u] of [a,z,t].entries()){
  const s=r.seats[i],before=structuredClone(s),expected=departureHealth(r,s,b);
  assert.deepEqual(s,before);
  assert.equal(expected.max,baseHp(s,u.hero)-(i===2?2:0));
  const clone=structuredClone(s);
  travel(clone,b,0,true,true,earned);
  assert.deepEqual(trailHealth(clone,u.hero),expected);
 }
 recordPlays(earned,plays([protect,enemy]));
 assert.equal(earned.length,2);
 assert.equal(partnerPlay(earned,t.id)?.play,'Protect');
 assert.equal(partnerPlay(earned,z.id)?.play,'Pincer');
 const loaded=JSON.parse(JSON.stringify(r));
 assert.deepEqual(frontOf(loaded,0)!.plays,earned);
 assert.deepEqual(frontOf(loaded,3)!.plays,[]);
});

test('The travel cost respects the floor, carries fractional wounds once and never creates hidden debt',()=>{
 const {r,b,a,shot,strike,plays}=room(),s=r.seats[0];
 const base=baseHp(s,a.hero);
 a.hp=7.6;
 const noRest:TeamPlay[]=[];
 travel(s,b,0,true,true,noRest);
 assert.deepEqual(trailHealth(s,a.hero),{hp:base-4.4,max:base-2,missing:2});
 for(const u of b.units)if(u.seat>=0){
  const member=r.seats[u.seat];
  member.fatigue={[u.hero]:baseHp(member,u.hero)-6};
 }
 assert.equal(departureCost(r,b,0,2,[]),0);
 const beat=resolve(b,[shot,strike]).events;
 assert.equal(departureCost(r,b,0,3,beat),2);
 assert.equal(departureStrain({...r,linked:true},0,b,[{kind:'excess',actor:a.id,to:at(a),phase:'impact'}]),0);
 travel(s,b,3,true,true,noRest);travel(s,b,3,true,true,noRest);
 assert.equal(s.fatigue![a.hero],base-4);
 travel(s,b,0,true,true,plays([strike,shot]));
 assert.equal(s.fatigue![a.hero],base-4);
 travel(s);
 assert.equal(trailHealth(s,a.hero).hp,base);
});

test('The preview includes a tentative third route, only actual picks, and the same healing as the locked room',()=>{
 const r=map(8,true,6),s=r.seats[0],base=baseHp(s,s.hero);
 s.wounds={[s.hero]:4};s.fatigue={[s.hero]:3};
 for(const a of r.seats){
  a.routes=[1,1,1,a.seat%3,a.seat%2];a.lane=a.seat<3?1:0;
 }
 r.seats[1].lane=2;
 assert.equal(splitBonus(r),2);
 r.seats[1].lane=1;
 assert.equal(splitBonus(r),0);
 const before=structuredClone(r),pred=comparePath(r,s,2);
 assert.equal(pred.max,base-1);
 assert.deepEqual(r,before);
 r.seats[1].lane=2;
 const group=[s,r.seats[1]],destination=comparePath(r,s,2);
 assert.equal(destination.rally,true);
 assert.equal(destination.max,base);
 assert.equal(destination.hp,base-2);
 s.lane=2;
 const d=doors(r.seed,6,2,true).find(d=>d.lane===2)!;
 const real=openingBattle(r,d,group).units.find(u=>u.seat===0)!;
 assert.equal(destination.hp,real.hp);
 assert.equal(destination.max,real.maxHp);
 r.seats[2].routes[4]=2;
 assert.equal(entryHealth(r,s,s.hero,r.seats).hp,base+2);
 bankRally(r,group);assert.equal(s.fatigue![s.hero],2);
});

test('A room keeps the same terrain, opponents, weapon and reward tables regardless of the expedition or attendance',()=>{
 for(const seed of ['TIDE','FIRE','INK'])for(const floor of [3,5,6,7,8,9]){
  const r=map(8,true,floor);r.seed=seed;
  for(const d of doors(seed,floor,2,true)){
   if(d.kind==='camp')continue;
   function sample(run:Run,n:number){
    const game=openingBattle(run,d,run.seats.slice(0,n));
    return [game.tiles,game.units.filter(u=>u.seat<0),game.find,cache(seed,d),prizes(seed,d,run.seats[0],true)];
   }
   const first=sample(r,1);
   for(const count of [2,4,6,8])assert.deepEqual(sample(r,count),first);
   assert.deepEqual(sample({...r,linked:false},8),first);
  }
 }
});

test('A request for one friend is public, optional and resolved atomically. The second answer never moves anyone',()=>{
 for(const linked of [true,false]){
  let r=map(8,linked,4);
  const lane=1;
  r=act(r,0,{op:'pick',lane});
  assert.throws(()=>act(r,0,{op:'call',open:true,lane}));
  r=act(r,2,{op:'scout',lane});
  r=act(r,0,{op:'call',open:true,lane});
  const before=structuredClone(r),ask={op:'pick' as const,lane,answer:0};
  assert.ok(r.seats[0].calling);
  assert.throws(()=>act(r,3,{...ask,lane:2}));
  const next=act(r,1,ask);
  assert.equal(next.seats[0].calling,undefined);
  assert.equal(next.seats[1].lane,lane);
  assert.ok(next.seats.every(s=>!s.locked));
  assert.throws(()=>act(next,2,ask));
  assert.equal(next.seats[2].lane,undefined);
  assert.equal(act(r,0,{op:'call',open:false,lane}).seats[0].calling,undefined);
  assert.equal(act(r,0,{op:'pick',lane:0}).seats[0].calling,undefined);
  assert.equal(act(r,0,{op:'leave'}).seats[0].calling,undefined);
  assert.deepEqual(r,before);
 }
});

test('Camp and unrevealed paths never accept a request. Unreachable friends cannot answer one',()=>{
 let r=map(7,false,6);
 const camp=doors(r.seed,6,2,true).find(d=>d.kind==='camp')!.lane;
 r=act(r,0,{op:'pick',lane:camp});
 r=act(r,4,{op:'scout',lane:camp});
 assert.throws(()=>act(r,0,{op:'call',lane:camp,open:true}));
 const lane=2-camp;
 r=act(r,0,{op:'pick',lane});
 r=act(r,5,{op:'scout',lane});
 r=act(r,0,{op:'call',lane,open:true});
 r.seats[2].paths=[1];
 assert.throws(()=>act(r,2,{op:'pick',lane,answer:0}));
 r=act(r,1,{op:'lock',lane});
 assert.equal(r.seats[0].calling,undefined);
});
