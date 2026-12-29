import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {guardPair} from '../lib/tower-practice.ts';
import {publicGuard} from '../lib/tower-encounters.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {projectPlan} from '../lib/plan-trace.ts';

function door(floor=4,seed='FIRE',hero='oh_tipi',lane=0):T.TowerRun{
 const run={...T.createTowerRun(seed,T.towerHeroStart(hero)),floor};
 run.party.push(T.towerChampion(hero==='steezo'?'oh_tipi':'steezo','ally'));
 return {...run,phase:'battle',currentRoom:T.towerFloorRooms(run)[lane]};
}
const enter=(run:T.TowerRun)=>A.createTowerBattle(T.towerBattleConfig(run));
test('A guarded target has a real two-caster answer. The other rival is still private and can be scouted.',()=>{
 const b=enter(door()),first=publicGuard(b)!;
 assert.deepEqual(first,{unitId:'enemy-0',guard:true});
 const enemy=A.chooseAIPlan(b,1);
 assert.deepEqual(enemy.orders.find(o=>o.unitId===first.unitId),first);
 assert.throws(()=>A.scoutEnemy(b,'hero',first.unitId,{orders:[]},'move'),/already visible/);
 const read=A.scoutEnemy(b,'ally','enemy-1',{orders:[]},'move');
 assert.deepEqual(A.chooseAIPlan(read,1),enemy);
 assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(read))),read);
 const cast={q:3,r:0},orders=[
  {unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast},
  {unitId:'ally',move:{q:-2,r:1},spellId:'ember',cast}];
 const preview=projectPlan(b,{orders,owned:['hero','ally'],revealed:[first]});
 const end=A.resolveRound(b,[{orders},enemy]);
 for(const final of [preview.after,end]){
  const hit:A.SimState['lastResolution'][number]=final.lastResolution.find(e=>e.kind==='damage'&&e.unitId===first.unitId)!;
  assert.equal(hit.amount,4);
  assert.equal(hit.breakdown?.sources.filter(s=>s.kind==='combo').length,1);
  assert.equal(A.getCell(final,3,0)?.terrain,'steam');
 }
 assert.ok(!publicGuard(end));
 assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(end))),end);
});
test('Three provinces and eight leads can reach the demonstration with two different attacks',()=>{
 let checked=0;
 for(const seed of ['FIRE','MOSS','PEARL'])for(const id of ['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt']){
  for(let lane=0;lane<3;lane++){
   const b=enter(door(4,seed,id,lane));
   assert.ok(guardPair(b,b.units.find(u=>u.id===publicGuard(b)?.unitId)!),seed+' '+id+' '+lane);
   checked++;
  }
 }
 assert.equal(checked,72);
});
test('Practice gives way to separated flanks. Scouted doors, enemy stats and terrain are independent of seats.',()=>{
 for(const floor of [4,5,7,8,9]){
  const run=door(floor),solo=enter(run);
  const enemies=solo.units.filter(u=>u.owner===1);
  assert.equal(solo.tower.stage,floor);
  assert.equal(!!publicGuard(solo),floor===4);
  assert.equal(A.distance(enemies[0],enemies[1])===1,floor===4);
  for(const seats of [2,8]){
   const b=createSharedTowerBattle(Array.from({length:seats},(_,seat)=>({seat,run})));
   assert.deepEqual(b.units.filter(u=>u.owner===1),enemies);
   assert.deepEqual(b.cells,solo.cells);
   assert.deepEqual(publicGuard(solo),publicGuard(b));
   assert.deepEqual(A.restoreSimState(b),b);
  }
  const {encounters,...previous}=run,old=enter(previous);
  assert.equal(old.tower.stage,undefined);
  assert.equal(publicGuard(old),undefined);
  assert.deepEqual(A.restoreSimState(old),old);
  assert.throws(()=>createSharedTowerBattle([{seat:0,run},{seat:1,run:previous}]));
 }
 const run=T.createTowerRun('FIRE',T.towerHeroStart());
 assert.equal(T.validateTowerRun(run).encounters,1);
 assert.throws(()=>T.validateTowerRun({...run,encounters:2}),/encounters/);
 assert.throws(()=>A.validateTowerBattleConfig({...enter(door()).tower,stage:3}),/stage/);
});
function scene(ids:string[]){
 const b=A.createTowerBattle({id:'lab',mapId:'RING',fixed:true,variation:1,formation:1,mode:ids.length>1?'coop':'solo',stage:7,
  allies:ids.map((id,i)=>T.towerChampion(id,'a'+i)),enemies:[T.towerChampion('steezo','b')],learnedSpells:[],
  controllers:Object.fromEntries(ids.map((_,i)=>['a'+i,i as A.TowerController]))});
 b.cells=b.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 const spots=[[-2,0],[-3,1],[-3,0],[-2,-1],[-3,1]];
 b.units.forEach((unit,i)=>{[unit.q,unit.r]=unit.owner?[2,0]:spots[i]});
 return b;
}
test('Guard absorbs chip damage before Ward. Ordinary hits spend points, the timer still ends and old saves keep the one-volley rule',()=>{
 const b=scene(['oh_tipi']);
 const hit=(q:number)=>A.resolveRound(b,[{orders:[]},{orders:[{unitId:'b',spellId:'ember',cast:{q,r:0}}]}]);
 assert.deepEqual(hit(0).units[0].statuses.ward,{turns:2,power:3});
 const reduced=hit(-1);
 assert.deepEqual(reduced.units[0].statuses.ward,{turns:2,power:1});
 const quiet=(s:A.SimState)=>A.resolveRound(s,[{orders:[]},{orders:[]}]);
 assert.equal(quiet(quiet(reduced)).units[0].statuses.ward,undefined);
 delete b.tower.stage;
 assert.equal(hit(0).units[0].statuses.ward,undefined);
});
test('Casting in a crowd caps recovery, spreading out or guarding permits a full rescue',()=>{
 const b=scene(['oh_tipi','oll_i','steezo','s_wayne','haara']);
 b.units[0].hp=4;
 const caster={unitId:'a0',cast:{q:2,r:0},spellId:'water_jet'};
 const heal={unitId:'a1',spellId:'mend',cast:{q:-2,r:0}};
 b.units[1].q=-5;b.units[1].r=0;
 const check=(orders:A.Order[])=>{
  const preview=projectPlan(b,{orders,owned:['a0','a1']});
  const end=A.resolveRound(b,[{orders},{orders:[]}]);
  assert.equal(preview.after.units[0].hp,end.units[0].hp);
  return end.units[0].hp;
 };
 assert.equal(check([caster,heal]),3);
 assert.ok(check([{unitId:'a0',guard:true},heal])>=6);
 assert.ok(check([caster,heal,{unitId:'a2',move:{q:-5,r:1}}])>=6);
 delete b.tower.stage;
 assert.ok(check([caster,heal])>3);
});
