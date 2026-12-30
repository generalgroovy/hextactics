import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {projectPlan} from '../lib/plan-trace.ts';
import {createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {readScouts,scoutPlay,scoutReports,type BattleScout} from '../lib/tower-battle-scout.ts';
import {staminaLeft,type ScoutMode} from '../lib/tower-stamina.ts';
import {crowded} from '../lib/tower-company.ts';

// Reuse a known clear lane. Disable the opening lesson to exercise paid reports.
const setup=(mode:ScoutMode,size=1)=>{
 const entries=Array.from({length:size},(_,seat)=>({
  seat,run:T.chooseTowerRoom(T.createTowerRun('FIRE',T.towerHeroStart(['oh_tipi','steezo','s_wayne'][seat%3])),'floor-1-0')
 }));
 const fresh=size>1?createSharedTowerBattle(entries):A.createTowerBattle(T.towerBattleConfig(entries[0].run));
 delete fresh.tower.training;
 const actor=fresh.units[0],id=actor.id,unitId=fresh.units.at(-1)!.id;
 const move={q:2,r:0},cast={q:actor.q,r:actor.r};
 const enemy=A.validatePlan(fresh,1,{orders:[{unitId,move,spellId:'ember',cast}]});
 const game=A.scoutEnemy(fresh,id,unitId,{orders:[]},mode);
 const reports=scoutReports(game,enemy);
 return {game,id,enemy,move,cast,reports};
};

test('a Move clue aims at the known landing and never uses a hidden attack',()=>{
 const {game,id,enemy,move,reports}=setup('move');
 const before=structuredClone(game);
 const play=scoutPlay(game,id,[],reports)!;
 assert.equal(play.kind,'aim');assert.deepEqual(play.order.cast,move);
 assert.equal(play.order.spellId,'water_jet');
 const guard=scoutReports(game,{orders:[{unitId:enemy.orders[0].unitId,move,guard:true}]});
 assert.deepEqual(scoutPlay(game,id,[],guard),play);
 assert.deepEqual(A.validateTowerDraft(game,{orders:[play.order]}).orders,[play.order]);
 assert.deepEqual(game,before);
 const plan={unitId:id,move:{q:-2,r:0}};
 assert.deepEqual(scoutPlay(game,id,[plan],reports)?.order.move,plan.move);
});

test('a Target clue only leaves the marked hex, avoids allied landings, and keeps uncertainty explicit',()=>{
 const {game,id,cast,reports,enemy}=setup('aim',2);
 const play=scoutPlay(game,id,[],reports)!;
 assert.equal(play.kind,'step');assert.ok(play.order.move);
 assert.notDeepEqual(play.order.move,cast);assert.match(play.tip,/unknown/);
 assert.equal(JSON.stringify(play).includes('Ember'),false);
 const alternative=scoutReports(game,{orders:[{unitId:enemy.orders[0].unitId,spellId:'flare',cast}]});
 assert.deepEqual(scoutPlay(game,id,[],alternative),play);
 const ally=game.units[1].id;
 const step=A.legalMoves(game,ally).find(p=>A.distance(play.order.move!,p)===0);
 assert.ok(step);
 const reserved=scoutPlay(game,id,[{unitId:ally,move:play.order.move}],reports)!;
 assert.notDeepEqual(reserved.order.move,play.order.move);
});

test('a Spell clue suggests spacing only if it reduces nearby allies, with no guessed destination',()=>{
 const {game,id,reports}=setup('spell',8);
 const play=scoutPlay(game,id,[],reports)!;
 assert.equal(play.kind,'spread');assert.match(play.tip,/Target unknown/);
 const nearby=(at:A.Point)=>game.units.filter(u=>u.owner===0&&u.id!==id&&A.distance(u,at)<=2).length;
 assert.ok(nearby(play.order.move!)<nearby(game.units[0]));
 validateSharedTowerPlan(game,0,{orders:[play.order]});
 const solo=setup('spell');
 assert.equal(scoutPlay(solo.game,solo.id,[],solo.reports),undefined);
});

test('a solo Full plan offers an affordable dodge, or a confirmed intercept while aiming',()=>{
 const {game,id,reports,enemy}=setup('full');
 const dodge=scoutPlay(game,id,[],reports)!;
 assert.equal(dodge.kind,'dodge');assert.equal(dodge.ap,1);assert.equal(dodge.flux,0);
 assert.ok(dodge.order.move);
 const area=A.spellArea(game,enemy.orders[0].unitId,'ember',enemy.orders[0].cast!,enemy.orders[0].move);
 assert.ok(area.every(c=>A.distance(c,dodge.order.move!)>0));
 const next=A.resolveRound(game,[{orders:[dodge.order]},enemy]);
 assert.equal(next.units[0].hp,game.units[0].hp);
 const intercept=scoutPlay(game,id,[],reports,'water_jet')!;
 assert.equal(intercept.kind,'intercept');assert.match(intercept.label,/Steam/);
 assert.equal(intercept.order.spellId,'water_jet');
 assert.equal(intercept.ap,A.orderAP(game,game.units[0],intercept.order));
});

test('two and eight players can stop a shared blast with one shot from a regroup plan',()=>{
 for(const size of [2,8]){
  const {game,id,enemy}=setup('full',size);
  const scout=game.units[0];
  scout.stamina=staminaLeft(scout)+2;delete scout.scouted;delete scout.scoutMode;
  const reports:BattleScout[]=[{seat:1,regroup:true,order:enemy.orders[0]}];
  assert.equal(readScouts(game,reports,[]).cards[0].regroup,true);
  const before=structuredClone(game);
  const play=scoutPlay(game,id,[],reports)!;
  assert.equal(play.kind,'intercept');
  const orders=validateSharedTowerPlan(game,0,{orders:[play.order]}).orders;
  const preview=projectPlan(game,{orders,owned:[id],revealed:[reports[0].order]});
  const result=A.resolveRound(game,[{orders},enemy]);
  assert.equal(play.ap,A.orderAP(game,scout,play.order));
  assert.equal(preview.pressed.has(id),false);
  if(size===8){
   assert.ok(play.order.move);
   assert.match(play.label,/Move/);
   assert.match(play.tip,/Crowded/);
  }else assert.equal(play.order.move,undefined);
  assert.ok(result.lastResolution.some(e=>e.kind==='clash'&&e.terrain==='steam'&&e.participants?.includes(id)));
  assert.equal(preview.trace.contacts[0].id,'steam');
  for(const u of game.units.filter(u=>u.owner===0))assert.equal(result.units.find(a=>a.id===u.id)!.hp,u.hp);
  assert.deepEqual(game,before);
 }
});

test('a crowded counter never replaces a planned landing or spends unavailable move AP',()=>{
 const {game,id,reports}=setup('full',8);
 const scout=game.units[0];
 const response=scoutPlay(game,id,[],reports,'water_jet');
 assert.equal(response?.kind,'intercept');
 assert.ok(response?.order.move);
 const pinned=A.legalMoves(game,id).find(move=>!game.units.some(u=>!A.distance(u,move))&&
  crowded({...scout,q:move.q,r:move.r},game.units));
 assert.ok(pinned);
 const draft={unitId:id,move:{q:pinned.q,r:pinned.r}};
 assert.equal(scoutPlay(game,id,[draft],reports,'water_jet'),undefined);
 scout.stamina=2;
 assert.equal(scoutPlay(game,id,[],reports,'water_jet'),undefined);
});

test('counter previews respect the draft, AP, Flux, occupants, hazards and free opening lessons',()=>{
 const {game,id,reports}=setup('move',2);
 const unit=game.units[0];
 assert.equal(scoutPlay(game,id,[{unitId:id,guard:true}],reports),undefined);
 assert.equal(scoutPlay(game,id,[],[],undefined),undefined);
 assert.equal(scoutPlay(game,id,[],reports,'mend'),undefined);
 const stamina=unit.stamina;unit.stamina=1;
 assert.equal(scoutPlay(game,id,[],reports,'water_jet'),undefined);
 unit.stamina=stamina;unit.flux=0;
 assert.equal(scoutPlay(game,id,[],reports,'water_jet'),undefined);
 unit.flux=unit.maxFlux;
 game.units[1].q=1;game.units[1].r=0;
 assert.equal(scoutPlay(game,id,[],reports,'water_jet'),undefined);
 const solo=setup('full');
 solo.game.tower.training=1;
 assert.equal(scoutPlay(solo.game,solo.id,[],solo.reports),undefined);
 delete solo.game.tower.training;
 const first=scoutPlay(solo.game,solo.id,[],solo.reports)!.order.move!;
 const cell=solo.game.cells.find(c=>A.distance(first,c)===0)!;
 Object.assign(cell,A.previewField(cell,['fire']));
 assert.notDeepEqual(scoutPlay(solo.game,solo.id,[],solo.reports)?.order.move,first);
});
