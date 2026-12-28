import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {scoutFactsForRoom} from '../lib/tower-scouting-state.ts';
import {createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';

function open(run:T.TowerRun){
 return T.chooseTowerRoom(run,T.towerRoomChoices(run)[0].id);
}
function clear(entry:T.TowerRun){
 let b=A.createTowerBattle(T.towerBattleConfig(entry));
 for(let r=1;r<=16&&b.winner===null;r++){
  const orders=A.chooseAIPlan(b,1);
  assert.deepEqual(orders,A.towerOpeningIntent(b));
  const actor=b.units.find(u=>u.owner===1)!;
  const earlyBurst=b.tower.fixed&&b.tower.training===2&&A.battleSpell(b,actor.id,actor.loadout[0]).shape==='burst';
  if(r%2===(earlyBurst?0:1))assert.ok(orders.orders.every(o=>o.guard));
  for(const order of orders.orders.filter(o=>o.cast)){
   assert.ok(A.spellArea(b,order.unitId,order.spellId!,order.cast!).some(cell=>b.units.some(u=>!u.owner&&A.distance(u,cell)===0)));
  }
  b=A.resolveRound(b,[A.chooseAIPlan(b,0),orders]);
 }
 assert.equal(b.winner,0);
 return T.finishTowerBattle(entry,b);
}
test('every selectable champion begins alone with one usable spell, no equipment and one rival',()=>{
 for(const hero of PLAYABLE_CHAMPIONS){
  const entry=T.towerHeroStart(hero.id);
  const run=T.createTowerRun('SOLO',entry);
  assert.equal(run.party.length,1);
  assert.equal(run.party[0].championId,hero.id);
  assert.equal(T.towerStartingAffinity(run),5);
  assert.equal(T.towerRoomChoices(run).length,1);
  const b=T.createTowerSession(open(run)).battle!;
  assert.equal(b.units.length,2);
  assert.equal(b.tower.training,1);
  for(const u of b.units){
   assert.ok(!u.creatureId&&!u.charmId&&!u.scrollSpellId);
   assert.deepEqual(A.availableUnitSpellIds(b,u.id),[u.loadout[0]]);
   assert.ok(A.castAvailability(b,u.id,u.loadout[0]).available);
   assert.ok(!A.castAvailability(b,u.id,u.loadout[1]).available);
   assert.ok(A.battleSpell(b,u.id,u.loadout[0]).damage>0);
  }
  assert.throws(()=>T.validateTowerEntry({...entry,members:[{kind:'creature',creatureId:'creature-fire-cinder'}]} as unknown as T.TowerEntry));
  assert.throws(()=>T.validateTowerRun({...run,party:[...run.party,T.towerCreature('creature-fire-cinder','pet')]}));
 }
});
test('a saved move stays editable until the player aims or explicitly guards',()=>{
 const run=open(T.createTowerRun('FIRST0',T.towerHeroStart()));
 const b=T.createTowerSession(run).battle!;
 const {q,r}=A.legalMoves(b,'hero')[0];
 const moving={unitId:'hero',move:{q,r}};
 for(const order of [moving,{...moving,guard:true as const}]){
  const session=T.createTowerSession(run,b,{orders:[order]});
  assert.deepEqual(T.restoreTowerSession(JSON.parse(JSON.stringify(session))).plan.orders,[order]);
 }
 const shared=createSharedTowerBattle([{seat:0,run},{seat:1,run}]);
 const at=A.legalMoves(shared,'seat-0:hero')[0];
 const plan={orders:[{unitId:'seat-0:hero',move:{q:at.q,r:at.r}}]};
 assert.deepEqual(validateSharedTowerPlan(shared,0,plan).orders,plan.orders);
 assert.ok(A.validatePlan(b,0,{orders:[moving]}).orders[0].guard);
});

test('a spell, a fork, an ally, then equipment. Both recruit paths survive a save and reload',()=>{
 const first=clear(open(T.createTowerRun('FIRST0',T.towerHeroStart())));
 const boost=T.towerRewardChoices(first);
 assert.equal(boost.length,2);
 assert.ok(boost.every(a=>a.kind==='train'||a.kind==='heal'));
 const second=T.claimTowerReward(first,boost[0].id);
 assert.equal(second.party.length,1);
 assert.ok(T.towerRoomChoices(second).length>=2);
 assert.throws(()=>T.updateTowerLoadout(second,'hero',second.party[0].loadout));
 const entry=open(second),b=T.createTowerSession(entry).battle!;
 assert.ok(b.units.every(u=>A.availableUnitSpellIds(b,u.id).length===2));
 for(const fact of scoutFactsForRoom(second,entry.currentRoom!)){
  if(fact.spellId)assert.ok(A.availableUnitSpellIds(b,'enemy-0').includes(fact.spellId));
 }
 const won=clear(entry),options=T.towerRewardChoices(won);
 assert.deepEqual(options.map(x=>x.kind),['recruit','recruit']);
 assert.deepEqual(options.map(x=>!!x.actor?.creatureId),[false,true]);
 for(const choice of options){
  const next=T.claimTowerReward(won,choice.id);
  const camp=T.restoreTowerSession(JSON.parse(JSON.stringify(T.createTowerSession(next)))).run;
  assert.equal(camp.party.length,2);
  assert.deepEqual(camp.party[0].loadout,T.updateTowerLoadout(camp,'hero',camp.party[0].loadout).party[0].loadout);
  const service=open(camp);
  assert.equal(service.phase,'reward');
  const fourth=open(T.claimTowerReward(service,T.towerRewardChoices(service)[0].id));
  const game=T.createTowerSession(fourth).battle!;
  assert.equal(game.tower.training,undefined);
  assert.ok(A.availableUnitSpellIds(game,'hero').length>=4);
  assert.equal(T.towerSupplyReward({...fourth,phase:'reward'})?.kind,'charm');
 }
});
test('eight heroes share the first fight, one order per seat with no bonus scroll or early link',()=>{
 const entries=PLAYABLE_CHAMPIONS.slice(0,8).map((hero,seat)=>({seat,run:open(T.createTowerRun('JOIN',T.towerHeroStart(hero.id),8))}));
 const b=createSharedTowerBattle(entries);
 assert.equal(b.units.length,9);
 assert.equal(b.units.filter(u=>u.owner===1).length,1);
 assert.equal(b.tower.training,1);
 for(const {seat} of entries){
  const id='seat-'+seat+':hero';
  assert.equal(A.availableUnitSpellIds(b,id).length,1);
  assert.equal(validateSharedTowerPlan(b,seat,{orders:[{unitId:id,guard:true}]}).orders.length,1);
  assert.throws(()=>validateSharedTowerPlan(b,seat,{orders:[],link:true}));
 }
});
test('a previous two-member save stays playable, restarting from its founder leaves its pet behind',()=>{
 const old=T.createTowerRun('OLD','steam');
 assert.ok(old.party[1].creatureId);
 const restored=T.restoreTowerSession(JSON.parse(JSON.stringify(T.createTowerSession(old))));
 assert.deepEqual(restored.run.party,old.party);
 assert.equal(T.createTowerRun('NEW',T.founderFrom(restored.run.starts[0])).party.length,1);
});
