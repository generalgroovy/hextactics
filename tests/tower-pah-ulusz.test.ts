import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {staminaProfile,spellAP} from '../lib/tower-stamina.ts';
import {canonicalBuild,validateCharacterBuild} from '../lib/character-creation-v17.ts';
import {createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {challengePair,challengePath,restoreTrail,startTrail,trailChoices} from '../lib/moontrail.ts';
import {createSoloDuel} from '../lib/quick-duel.ts';
import {updateCampaignHero,newCampaignJourney,createCampaignGame,CAMPAIGN_ENCOUNTERS} from '../lib/story-v20.ts';
import {campaignSpellLibrary,equipCampaignSpell} from '../lib/campaign-workshop-v20.ts';
import {projectPlan} from '../lib/plan-trace.ts';
import {publicGuard} from '../lib/tower-encounters.ts';

const id='pah_ulusz',spellId='signature_pah_ulusz';
const open=(run:T.TowerRun)=>T.chooseTowerRoom(run,T.towerRoomChoices(run)[0].id);
const restore=(run:T.TowerRun)=>T.restoreTowerSession(JSON.stringify(T.createTowerSession(run))).run;

test('Pah Ulusz has a legal five-point kit and a discounted, precise signature',()=>{
 const hero=A.getChampion(id),build=canonicalBuild(id);
 assert.deepEqual([hero.name,hero.race,hero.body,hero.element],['Pah Ulusz','werewolf','large','dark']);
 assert.deepEqual(build.affinities,{dark:3,earth:2});
 assert.deepEqual(build.loadout,['wither_bolt','stone','siphon','stoneheart']);
 assert.deepEqual(validateCharacterBuild(build),build);
 assert.deepEqual(staminaProfile(build),{max:7,refresh:3,stride:2});
 const spell=A.effectiveSpell(id,spellId);
 assert.deepEqual([spell.name,spell.element,spell.shape,spell.range,spell.damage],['Moon Snare','dark','hex',4,2]);
 assert.deepEqual([spellAP(spellId),spell.cost,spell.cooldown,A.spellAccess(id,spellId).requiredAffinity],[3,3,3,3]);
 assert.equal(A.spellAccess(id,spellId,{dark:2,earth:2,air:1}).unlocked,false);
 assert.equal(A.spellAccess('s_wayne',spellId,{dark:6}).unlocked,false);
 assert.throws(()=>A.validateLoadout(id,[spellId,...build.loadout.slice(1)]),/fixed fifth/);
});

test('Start alone, win the duels, recruit, save a Moon Snare draft and resolve it in solo or shared combat',()=>{
 let run=T.createTowerRun('FIRE',T.towerHeroStart(id));
 for(let floor=1;floor<=3;floor++){
  run=open(restore(run));
  if(floor<=2){
   let battle=A.createTowerBattle(T.towerBattleConfig(run));
   assert.deepEqual(A.availableUnitSpellIds(battle,'hero'),['wither_bolt','stone'].slice(0,floor));
   while(battle.winner===null&&battle.round<=12)battle=A.resolveRound(battle,[A.chooseAIPlan(battle,0),A.towerOpeningIntent(battle)]);
   assert.equal(battle.winner,0);
   run=T.finishTowerBattle(run,battle);
  }
  const prize=T.towerRewardChoices(run)[0];
  if(floor===2)assert.equal(prize.kind,'recruit');
  run=T.claimTowerReward(run,prize.id);
 }
 run=open(restore(run));
 assert.equal(run.floor,4);
 assert.equal(run.party[0].championId,id);
 assert.ok(run.learnedSpells.includes(spellId));
 const battle=A.createTowerBattle(T.towerBattleConfig(run));
 const shot={unitId:'hero',move:{q:-1,r:0},spellId,cast:{q:3,r:0}};
 const draft={orders:[shot]};
 assert.equal(A.spellArea(battle,'hero',spellId,shot.cast).length,1);
 const saved=T.restoreTowerSession(JSON.stringify(T.createTowerSession(run,battle,draft)));
 assert.deepEqual(saved.plan,draft);
 const forecast=projectPlan(battle,{...draft,owned:['hero'],revealed:[publicGuard(battle)!]});
 const result=A.resolveRound(battle,[draft,{orders:[]}]);
 for(const state of [forecast.after,result]){
  const foe=state.units.find(u=>u.id==='enemy-0')!;
  assert.equal(foe.hp,foe.maxHp-1); // Guard absorbed one.
  assert.equal(foe.statuses.rooted?.turns,1);
  assert.ok(foe.statuses.resolve);
  assert.equal(A.legalMoves(state,foe.id).length,0);
  assert.ok(state.units[0].statuses.haste);
  assert.equal(state.units[0].cooldowns[spellId],3);
  assert.ok(!state.units.find(u=>u.id==='enemy-1')!.statuses.rooted);
 }
 const protectedBattle=structuredClone(battle);
 protectedBattle.units.find(u=>u.id==='enemy-0')!.statuses.clarity={power:1,turns:1};
 assert.ok(!A.resolveRound(protectedBattle,[draft,{orders:[]}]).units.find(u=>u.id==='enemy-0')!.statuses.rooted);

 const shared=createSharedTowerBattle([{seat:0,run},{seat:1,run}]);
 const mine={orders:[{...shot,unitId:'seat-0:hero'}]};
 assert.deepEqual(validateSharedTowerPlan(shared,0,mine).orders,mine.orders);
 assert.throws(()=>validateSharedTowerPlan(shared,1,mine),/own fighters/);
 const end=A.resolveRound(shared,[mine,{orders:[]}]);
 assert.ok(end.units.find(u=>u.id==='seat-0:hero')!.statuses.haste);
 assert.ok(!end.units.find(u=>u.id==='seat-1:hero')!.statuses.haste);
});

test('Story, Duel and Moontrail can select the wolf without adding a Story teacher',()=>{
 const profile=updateCampaignHero(newCampaignJourney(),canonicalBuild(id));
 const game=createCampaignGame(profile,CAMPAIGN_ENCOUNTERS[0].id);
 assert.equal(game.units[0].championId,id);
 const catalog=campaignSpellLibrary(profile,profile.hero,{query:'Moon Snare'});
 assert.equal(catalog.length,1);
 assert.ok(catalog[0].fixed&&catalog[0].ready&&!catalog[0].origin);
 assert.throws(()=>equipCampaignSpell(profile,profile.hero,0,spellId),/fixed fifth/);
 assert.equal(campaignSpellLibrary(profile,canonicalBuild('s_wayne'),{query:'Moon Snare'}).length,0);
 const pair=[id,'crokeh_taas'];
 assert.equal(createSoloDuel(pair).units[0].championId,id);
 const trail=startTrail('HUNT',pair);
 assert.deepEqual(restoreTrail(JSON.parse(JSON.stringify(trail))).pair,pair);
 assert.deepEqual(challengePair(challengePath(trail).split('pair=')[1]),pair);
});

test('Established seeds keep rival pairs and pending first recruits across a roster expansion',()=>{
 const oldPair=['oh_tipi','steezo'];
 assert.deepEqual(trailChoices('MOON',oldPair,1,1).map(road=>road.enemies),[['faab_i_yaina','ba_djoh'],['luuh_i_zeh','leaf_hidden']]);
 for(const version of [2,3] as const)assert.deepEqual(trailChoices('MOON',oldPair,1,version).map(road=>road.enemies),[['luuh_i_zeh','red_baron'],['jan_wicked','ba_djoh']]);
 const run={...T.createTowerRun('FIRE',T.towerHeroStart('oh_tipi')),floor:2};
 const prizes=T.towerFloorRooms(run).map(currentRoom=>T.towerRewardChoices({...run,currentRoom,phase:'reward'}).map(prize=>prize.id));
 assert.deepEqual(prizes,[
  ['recruit:hesus_christo','recruit:creature-light-dawnkeeper'],
  ['recruit:s_wayne','recruit:creature-air-vaneheron','recruit:djonah_thaan'],
  ['recruit:treevor_mason','recruit:creature-light-dawnkeeper']
 ]);
});
