import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {projectPlan,focusPlan} from '../lib/plan-trace.ts';
import {traceTurn} from '../lib/turn-trace.ts';
import {openCastingLane} from '../lib/tower-alternative.ts';
import {compareCast} from '../lib/tower-comparison.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {crowded} from '../lib/tower-company.ts';

const hero=(id:string)=>T.createTowerRun('FIRE',T.towerHeroStart(id));
function enter(floor:number){
 const base={...hero('oh_tipi'),floor};
 const currentRoom=T.towerFloorRooms(base).find(r=>r.enemies.length)!;
 return {...base,phase:'battle' as const,currentRoom,party:floor<=2?base.party:[...base.party,T.towerChampion('steezo','ally-1')]};
}
test('a lone squad opens with protection after training, never a stronger room or a different prize',()=>{
 for(const floor of [1,2,4,7,9]){
  const run=enter(floor),solo=A.createTowerBattle(T.towerBattleConfig(run)),shared=createSharedTowerBattle([{seat:2,run},{seat:5,run}]);
  assert.deepEqual(shared.cells,solo.cells);
  assert.deepEqual(shared.units.filter(u=>u.owner),solo.units.filter(u=>u.owner));
  for(const u of solo.units.filter(u=>!u.owner))assert.deepEqual(u.statuses.ward,floor<=2?undefined:{turns:3,power:3});
  assert.equal(shared.units.some(u=>u.statuses.ward),false);
  assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(solo))),solo);
  assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(shared))),shared);
 }
});
test('River stone adds its own two points. Old runs retain their opening and cannot mix versions',()=>{
 const run=enter(7);run.party[0].charmId='river-stone';
 const current=A.createTowerBattle(T.towerBattleConfig(run));
 assert.deepEqual(current.units[0].statuses.ward,{turns:3,power:5});
 const {formation,encounters,...earlier}=run;
 const old=A.createTowerBattle(T.towerBattleConfig(earlier));
 assert.deepEqual(old.units[0].statuses.ward,{turns:2,power:2});
 assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(old))),old);
 assert.throws(()=>createSharedTowerBattle([{seat:1,run},{seat:4,run:earlier}]));
 const {formation:f,encounters:e,...previous}=hero('steezo');
 assert.deepEqual(T.validateTowerRun(previous),previous);
 assert.throws(()=>T.validateTowerRun({...previous,formation:2}),/formation/);
 assert.throws(()=>A.validateTowerBattleConfig({...current.tower,formation:2}),/formation/);
});
function scene(ids=['oh_tipi','steezo','oh_tipi','steezo']){
 const b=A.createTowerBattle({id:'spread',mapId:'RING',fixed:true,variation:1,formation:1,mode:'coop',
   allies:ids.map((id,i)=>T.towerChampion(id,'a'+i)),enemies:[T.towerChampion('steezo','b')],learnedSpells:[],
   controllers:Object.fromEntries(ids.map((_,i)=>['a'+i,i as A.TowerController]))});
 b.cells=b.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 const spots=[[-2,0],[-3,1],[-3,0],[-2,-1]];
 b.units.forEach((unit,i)=>{[unit.q,unit.r]=unit.owner?[2,0]:spots[i]});
 return b;
}
const shot={unitId:'a0',cast:{q:2,r:0},spellId:'water_jet'};
const right={orders:[{unitId:'b',guard:true}]};
test('spreading out with Bend checks every new origin against the corner and keeps it on apply',()=>{
 const g=scene();g.tower.stage=7;
 // Some free tiles can see the target but cannot see or reach the pivot.
 // Test every legal pivot so candidate ordering cannot hide that case.
 const pivots=A.bendPoints(g,'a0',undefined,shot.spellId).filter(via=>
   !A.castIssue(g,g.units[0],shot.spellId,false,undefined,shot.cast,via));
 let offered=0;
 for(const via of pivots){
  const order={...shot,via},input={orders:[order],owned:['a0']},base=projectPlan(g,input);
  const idea=compareCast(g,input,base,'a0');
  if(!idea)continue;
  assert.equal(idea.kind,'lane');
  const revised={...order,...idea.patch};
  assert.deepEqual(idea.patch.via,via);
  assert.deepEqual(projectPlan(g,{...input,orders:[revised]}).after,idea.view.after);
  assert.deepEqual(idea.view.trace.actors.find(a=>a.id==='a0')?.via,via);
  offered++;
 }
 assert.ok(pivots.length>3&&offered>0);
});
test('crowding checks living allies within two hexes, before force, on either team',()=>{
 const state=scene(),[caster,other]=state.units;
 assert.ok(crowded(caster,state.units));
 other.q=-4;assert.ok(crowded(caster,state.units));
 other.q=-5;assert.ok(!crowded(caster,state.units));
 other.q=-3;other.hp=0;assert.ok(!crowded(caster,state.units));
 other.hp=1;other.owner=1;assert.ok(!crowded(caster,state.units));
});
test('crowded spells cost HP once and leave full fields. Spreading restores power without changing the aim or a teammate',()=>{
 const game=scene(),input={orders:[shot],owned:['a0'],revealed:right.orders};
 const base=projectPlan(game,input),card=base.cards[0];
 assert.equal(card.warning,'Crowded');
 assert.equal(card.actor.after,6);
 assert.ok(focusPlan(base,'a0').crowdedTiles.has('-2,0'));
 const actual=A.resolveRound(game,[{orders:[shot]},right]);
 const reviewed=traceTurn(game,actual,input.owned);
 assert.ok(reviewed.actors[0].crowded);
 assert.ok(reviewed.actors[0].amounts.some(x=>x.name==='Crowded'&&x.amount===2));
 assert.equal(actual.units[0].hp,card.actor.after);
 assert.deepEqual(actual.cells.filter(c=>c.ttl),base.after.cells.filter(c=>c.ttl));
 assert.equal(A.getCell(actual,2,0)?.ttl,3);
 const hit=actual.lastResolution.find(e=>e.kind==='damage'&&e.unitId==='b');
 assert.equal(hit?.breakdown?.sources[0].amount,1);
 assert.equal(hit?.amount,0);
 const fix=openCastingLane(game,input,base,'a0')!;
 assert.ok(fix?.move);
 const better=projectPlan(game,{...input,orders:[{...shot,move:fix.move}]});
 assert.equal(fix.view.trial,'a0');
 assert.deepEqual(fix.view.after,better.after);
 assert.equal(better.cards[0].actor.crowded,undefined);
 assert.equal(better.cards[0].actor.after,8);
 assert.ok(better.after.units.at(-1)!.hp<actual.units.at(-1)!.hp);
 assert.deepEqual(input.orders,[shot]);
 assert.equal(openCastingLane(game,{...input,owned:[]},base,'a0'),undefined);
 assert.equal(openCastingLane(game,input,{...base,trial:'a0'},'a0'),undefined);
 assert.equal(game.units[0].hp,8);
 assert.equal(A.resolveRound(game,[{orders:[]},right]).units[0].hp,8);
});
test('a bounced move cannot dodge crowding. A teammate leaving clears it in live planning',()=>{
 const b=scene(),move={q:-1,r:0};
 const collide=projectPlan(b,{orders:[{...shot,move},{unitId:'a1',move}],owned:['a0']});
 assert.equal(collide.cards[0].warning,'Move blocked');
 assert.equal(collide.cards[0].actor.crowded,true);
 const vacate=projectPlan(b,{orders:[shot,{unitId:'a1',move:{q:-5,r:1}}],owned:['a0']});
 assert.equal(vacate.cards[0].warning,undefined);
 assert.equal(vacate.cards[0].actor.after,8);
});
test('healing spells compete per recipient, keep the strongest and permit separate ground recovery',()=>{
 const b=scene(['oll_i','haara','steezo']);
 const patient=b.units[2];patient.hp=1;
 const cast={q:patient.q,r:patient.r};
 const mend={unitId:'a0',spellId:'mend',cast},light={unitId:'a1',spellId:'radiant_bolt',cast};
 for(const orders of [[mend,light],[light,mend]]){
  const view=projectPlan(b,{orders,owned:['a0','a1']});
  const sources=view.after.lastResolution.find(e=>e.kind==='heal'&&e.unitId===patient.id)?.breakdown?.sources;
  assert.deepEqual(sources?.filter(s=>s.kind==='spell').map(s=>s.spellId),['mend']);
  assert.equal(view.cards.find(c=>c.actor.id==='a1')?.warning,'Heal covered');
 }
 const ground=A.getCell(b,cast.q,cast.r)!;
 Object.assign(ground,{terrain:'water',ttl:2,elements:['water']});
 const together=projectPlan(b,{orders:[mend,light],owned:['a0','a1']});
 const sources=together.after.lastResolution.find(e=>e.kind==='heal'&&e.unitId===patient.id)?.breakdown?.sources;
 assert.deepEqual(sources?.map(s=>s.kind),['spell','field']);
});
