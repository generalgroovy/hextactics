import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {spareAlly} from '../lib/tower-alternative.ts';
import {projectPlan} from '../lib/plan-trace.ts';
import {towerRewardPreview} from '../lib/tower-reward-preview-v42.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {openingChoice,openingTrade} from '../lib/opening-choice.ts';
import {towerCue} from '../lib/tower-guidance.ts';

const start=(hero='oh_tipi')=>T.createTowerRun('FIRE',T.towerHeroStart(hero));
const enter=(run:T.TowerRun)=>T.chooseTowerRoom(run,'floor-1-0');

test('compare a step plus Water Jet against staying while preserving the original orders',()=>{
 const game=A.createTowerBattle(T.towerBattleConfig(enter(start())));
 const [u]=game.units;
 const plans={orders:[],owned:[u.id],revealed:A.towerOpeningIntent(game).orders};
 const before=JSON.stringify({game,plans});
 const cue=towerCue(game,u,[],new Map(),'move','water_jet')!;
 const stay=openingChoice(game,u,'water_jet',plans,new Map());
 const step=openingChoice(game,u,'water_jet',plans,new Map(),cue.at);
 assert.deepEqual(openingTrade(step,stay),{extra:1,damage:1});
 assert.equal(openingTrade({...step!,risk:true},stay),undefined);
 assert.equal(openingTrade(step,{...stay!,after:step!.after}),undefined);
 const allied={...step!,view:{...step!.view,orders:[...step!.view.orders,{unitId:'friend',cast:cue.at}]}};
 assert.equal(openingTrade(allied,stay),undefined);
 assert.deepEqual([stay?.ap,stay?.after,step?.ap,step?.after],[2,2,3,1]);
 assert.equal(JSON.stringify({game,plans}),before);
});

test('each default founder gets an immediate floor-two improvement, including wounded founders',()=>{
 for(const hero of PLAYABLE_CHAMPIONS){
  const run=enter(start(hero.id));
  for(const missing of [0,1]){
   const prize:T.TowerRun={...run,phase:'reward',party:[{...run.party[0],hp:run.party[0].hp-missing}]};
   const options=T.towerRewardChoices(prize),first=options[0];
   assert.equal(options.length,2);
   if(missing)assert.equal(options[1].kind,'heal');
   const p=towerRewardPreview(prize,first);
   assert.ok(p?.kind==='train'&&p.spells.some(s=>prize.party[0].loadout.slice(0,2).includes(s.id)),hero.name);
   assert.equal(T.claimTowerReward(prize,first.id).floor,2);
  }
 }
});

test('a second duel telegraphs an area shot, or keeps the approach turn for short-range rivals',()=>{
 for(const seed of ['FIRE','MOSS']){
  const first=enter(T.createTowerRun(seed,T.towerHeroStart()));
  const prize:T.TowerRun={...first,phase:'reward'};
  const route=T.claimTowerReward(prize,T.towerRewardChoices(prize)[0].id);
  const game=A.createTowerBattle(T.towerBattleConfig(T.chooseTowerRoom(route,'floor-2-0')));
  const enemy=A.towerOpeningIntent(game),[u]=game.units;
  assert.deepEqual(A.chooseAIPlan(game,1),enemy);
  A.validatePlan(game,1,enemy);
  const shot=enemy.orders[0];
  if(seed==='MOSS')assert.ok(shot.guard);
  else{
   assert.ok(shot.cast&&shot.spellId);
   assert.ok(A.spellArea(game,shot.unitId,shot.spellId,shot.cast).some(p=>A.distance(p,u)===0));
   assert.ok(A.towerOpeningIntent({...game,round:2}).orders[0].guard);
  }
 }
});

test('shifting a splash conserves a move, saves HP and respects ownership, trial and reversibility',()=>{
 const scene=A.createTowerBattle({...T.towerBattleConfig(enter(start())),training:2});
 delete scene.tower.training;
 const at=(q:number,r:number)=>scene.cells.find(c=>c.q===q&&c.r===r)!;
 for(const [q,r] of [[-1,0],[-1,1],[0,1],[1,0],[2,0],[3,-2]])
  Object.assign(at(q,r),{biome:'earth',height:1,terrain:'earth',well:false});
 const id=scene.units[0].id,old={unitId:id,move:{q:-1,r:0},cast:{q:1,r:0},spellId:'water_jet'};
 const options={orders:[old],owned:[id]},before=JSON.stringify({scene,options});
 const view=projectPlan(scene,options),advice=spareAlly(scene,options,view,id);
 assert.ok(advice);
 assert.deepEqual([advice.tile,advice.saved,advice.cost],['L10',1,-2]);
 const changed={...options,orders:[{...old,cast:advice.at}]};
 A.validatePlan(scene,0,{orders:changed.orders});
 const result=projectPlan(scene,changed);
 assert.deepEqual(result.trace.actors.map(a=>a.after),[8,1]);
 assert.equal(advice.view.trial,id);
 assert.deepEqual(advice.view.orders,changed.orders);
 assert.deepEqual(advice.view.after,result.after);
 assert.equal(spareAlly(scene,changed,result,id),undefined);
 assert.equal(spareAlly(scene,options,{...view,trial:id},id),undefined);
 assert.equal(spareAlly(scene,{...options,owned:[]},view,id),undefined);
 assert.equal(JSON.stringify({scene,options}),before);
});

test('a replacement inherits only remaining supplies, never the protected founder slot',()=>{
 for(const spent of [false,true]){
  const base=start(),second=start('steezo'),third=start('s_wayne');
  const party=[base.party[0],{...second.party[0],id:'second',charmId:'river-stone' as const,...(spent?{}:{scrollSpellId:'mend'})},{...third.party[0],id:'third'}];
  const route={...base,party,learnedSpells:[...new Set([base,second,third].flatMap(b=>b.learnedSpells))].sort(),
   floor:6,history:[1,2,3,4,5].map(floor=>T.towerFloorRooms({...base,floor})[0])};
  const prize=T.chooseTowerRoom(route,'floor-6-1'),reward=T.towerRewardChoices(prize)[0];
  assert.equal(reward.kind,'recruit');
  assert.throws(()=>T.claimTowerReward(prize,reward.id,'hero'));
  const next=T.claimTowerReward(prize,reward.id,'second');
  assert.deepEqual(next.party.map(a=>a.charmId),[undefined,undefined,'river-stone']);
  assert.equal(next.party.at(-1)?.scrollSpellId,spent?undefined:'mend');
  assert.deepEqual(T.restoreTowerSession(T.createTowerSession(next)).run.party,next.party);
  assert.equal(prize.party[1].id,'second');
 }
});
