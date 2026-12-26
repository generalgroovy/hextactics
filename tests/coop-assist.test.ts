import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {comboOffer,jointAim} from '../lib/tower-intent.ts';
import {formatTile} from '../lib/board-labels-v17.ts';
import {projectPlan} from '../lib/plan-trace.ts';

const battle=(size=3)=>createSharedTowerBattle(Array.from({length:size},(_,seat)=>{
 const start=T.towerHeroStart(['oh_tipi','steezo','s_wayne'][seat%3]);
 return {seat,run:T.chooseTowerRoom(T.createTowerRun('FIRE',start),'floor-1-0')};
}));
const me={unitId:'seat-0:hero',move:{q:-2,r:0}};
const fire={unitId:'seat-1:hero',move:{q:-2,r:1},spellId:'ember',cast:{q:3,r:0}};
const shade={unitId:'seat-2:hero',spellId:'wither_bolt',cast:{q:2,r:-2}};

test('pick a teammate to shape empty ground, or leave the best enemy focus unpinned',()=>{
 const game=battle(),plan={orders:[me,shade,fire]};
 const before=structuredClone({game,plan});
 const normal=comboOffer(game,plan,me.unitId,[])!;
 assert.equal(normal.partner,fire.unitId);
 assert.equal(normal.effect.name,'Steam');
 assert.equal(normal.alreadyLinked,false);
 assert.equal(normal.victim?.id,'enemy-0');
 const partner=comboOffer(game,plan,me.unitId,[],shade.unitId)!;
 assert.equal(partner.partner,shade.unitId);
 assert.equal(partner.partnerSpell,'Wither Bolt');
 assert.equal(partner.effect.name,'Black Ice');
 assert.equal(partner.effect.combo,undefined);
 assert.equal(partner.victim,undefined);
 assert.deepEqual(partner.at,shade.cast);
 assert.equal(partner.tile,formatTile(shade.cast,game.boardRadius));
 assert.equal(partner.flux,A.castAvailability(game,me.unitId,partner.spellId,false,me.move).cost);
 const trial={...me,cast:partner.at,spellId:partner.spellId};
 validateSharedTowerPlan(game,0,{orders:[trial]});
 const view=projectPlan(game,{orders:[trial,fire,shade],owned:[me.unitId]});
 assert.equal(view.marks.get('2,-2')?.rule,partner.effect.rule);
 assert.equal(partner.area,[...view.marks.values()].filter(m=>m.name===partner.effect.name&&
  m.casters.includes(me.unitId)&&m.casters.includes(shade.unitId)).length);
 assert.deepEqual({game,plan},before);
});

test('a pinned ally stays selected at a shared centre and all the drafts still count',()=>{
 const game=battle(8),third={...shade,move:{q:-1,r:-1},cast:fire.cast};
 for(const ally of [fire,third]){
  for(const orders of [[me,third,fire],[fire,third,me]]){
   const offer=comboOffer(game,{orders},me.unitId,[],ally.unitId)!;
   assert.equal(offer.partner,ally.unitId);
   assert.equal(offer.effect.name,'Scaldshade');
   assert.deepEqual(new Set(offer.effect.casters),new Set(orders.map(o=>o.unitId)));
   assert.equal(offer.effect.combo,'together');
   assert.equal(offer.alreadyLinked,true);
   assert.ok(offer.extraSources.includes(ally===third?'Ember':'Wither Bolt'));
  }
 }
});

test('withdrawn or unavailable partners never silently switch the proposal to another teammate',()=>{
 const game=battle(),plan={orders:[me,fire,{unitId:shade.unitId,guard:true}]};
 assert.equal(comboOffer(game,plan,me.unitId,[],shade.unitId),undefined);
 assert.equal(comboOffer(game,plan,me.unitId,[],'no-such-actor'),undefined);
 assert.equal(jointAim(game,plan,me.unitId,'water_jet',[fire.cast],false,[],shade.unitId),undefined);
 assert.equal(comboOffer(game,plan,me.unitId,[],fire.unitId)?.partner,fire.unitId);
 const caster=game.units[0];
 for(const more of [{stamina:1},{stamina:6,flux:0},{flux:6,cooldowns:{water_jet:1}}]){
  Object.assign(caster,more);
  assert.equal(comboOffer(game,plan,me.unitId,[],fire.unitId),undefined);
  assert.equal(jointAim(game,plan,me.unitId,'water_jet',[fire.cast],false,[],fire.unitId),undefined);
 }
});

test('a purchased move changes the centre prediction and a revealed interception cancels the offer',()=>{
 const game=battle(),plan={orders:[me,fire]},foe={unitId:'enemy-0'};
 const pick=(known:A.Order[])=>comboOffer(game,plan,me.unitId,known,fire.unitId);
 assert.equal(pick([foe])?.effect.combo,'together');
 const step={...foe,move:{q:2,r:0}};
 const field=pick([step])!;
 assert.equal(field.victim,undefined);
 assert.equal(field.effect.combo,undefined);
 assert.equal(comboOffer(game,plan,me.unitId,[step]),undefined);
 const follow=comboOffer(game,{orders:[me,{...fire,cast:step.move}]},me.unitId,[step],fire.unitId)!;
 assert.equal(follow.victim?.id,foe.unitId);
 assert.equal(follow.effect.combo,'together');
 assert.equal(pick([{...foe,spellId:'ember',cast:me.move}]),undefined);
});

test('avoid area damage to a friend, including one walking into the field',()=>{
 const game=battle(),friend=game.units[2];
 const atRisk={q:3,r:1};
 Object.assign(friend,atRisk);
 const pick=(extra:A.Order[]=[])=>comboOffer(game,{orders:[me,fire,...extra]},me.unitId,[],fire.unitId);
 assert.equal(pick(),undefined);
 Object.assign(friend,{q:3,r:3});
 assert.ok(pick());
 assert.equal(pick([{unitId:friend.id,move:atRisk}]),undefined);
});
