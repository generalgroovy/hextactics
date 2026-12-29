import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {getSpell,spellElements} from '../lib/spells-v20.ts';
import {teamPerkEffects} from '../lib/campaign-creatures-v20.ts';
import {combinationFor} from '../lib/combinations-v16.ts';

const create=(seed='FIRE',champion='oh_tipi',seats=1)=>T.createTowerRun(seed,T.towerHeroStart(champion),seats);
const restore=(run:T.TowerRun)=>T.restoreTowerSession(JSON.parse(JSON.stringify(T.createTowerSession(run)))).run;
// Isolate the reward generator. Combat completion is covered by tower-steps.
const prizes=(run:T.TowerRun,id:string):T.TowerRun=>({...T.chooseTowerRoom(run,id),phase:'reward'});
function fork(run:T.TowerRun){
 const first=prizes(run,'floor-1-0');
 return T.claimTowerReward(first,T.towerRewardChoices(first)[0].id);
}
function offerings(run:T.TowerRun){
 return T.towerRoomChoices(run).flatMap(room=>T.towerRewardChoices(prizes(run,room.id)));
}

test('the run marker survives reload without upgrading old founders or changing floor one lessons',()=>{
 const fresh=create(),{formation,variation,encounters,...legacy}=fresh;
 assert.equal(formation,1);
 assert.equal(variation,1);
 assert.deepEqual(restore(fresh),fresh);
 assert.deepEqual(restore(legacy),legacy);
 assert.deepEqual(T.towerRewardChoices(prizes(fresh,'floor-1-0')),T.towerRewardChoices(prizes(legacy,'floor-1-0')));
 const starts:T.TowerRun[]=[fresh,legacy];
 for(const run of starts){
  const entered=T.chooseTowerRoom(run,'floor-1-0');
  assert.equal(T.towerBattleConfig(restore(entered)).variation,run.variation);
 }
 const old=fork(legacy);
 assert.equal(restore(old).variation,undefined);
 assert.deepEqual(offerings(old).map(o=>o.id),[
  'recruit:luuh_i_zeh','recruit:creature-earth-cairnback',
  'recruit:joh_haynes','recruit:creature-crystal_prism','recruit:luuh_i_zeh',
 ]);
 assert.throws(()=>T.validateTowerRun({...fresh,variation:2}),/variation/);
 const pair=T.createTowerRun('FIRE','steam');
 assert.equal(pair.variation,undefined);
 assert.throws(()=>T.validateTowerRun({...pair,variation:1}),/variation/);
});

test('both doors and the exact opening offers depend on seed and starter, never group size',()=>{
 const routes=new Set<string>();
 for(const seed of ['FIRE','TOWER8','DEEP','CARVER']){
  const solo=fork(create(seed));
  const picks=offerings(solo);
  assert.deepEqual(offerings(restore(solo)),picks);
  for(const seats of [2,4,6,8])assert.deepEqual(offerings(fork(create(seed,'oh_tipi',seats))),picks);
  routes.add(picks.map(r=>r.id).join('/'));
 }
 assert.equal(routes.size,4);
});

test('all founders see five distinct first-cast pairings, then a third school and an active creature bond',()=>{
 const catalog=new Set<string>();
 for(const hero of PLAYABLE_CHAMPIONS){
  const run=fork(create('FIRE',hero.id));
  const rooms=T.towerRoomChoices(run);
  assert.deepEqual(rooms.map(r=>r.kind),['combat','elite']);
  const offers=new Set<string>();
  for(const room of rooms){
   const reward=prizes(run,room.id);
   const options=T.towerRewardChoices(reward);
   assert.deepEqual(options.map(o=>!!o.actor?.creatureId),room.kind==='elite'?[false,true,false]:[false,true]);
   for(const option of options){
    const partner=option.actor!;
    const link=T.towerRecruitLink(run,partner)!;
    assert.equal(link.partner.id,partner.loadout[0]);
    const recipe=combinationFor([...spellElements(link.primary),...spellElements(link.partner)])!;
    assert.equal(recipe.id,link.result.id);
    assert.equal(recipe.elements.length,2);
    offers.add(recipe.id);
    catalog.add(recipe.id);
    const next=T.claimTowerReward(reward,option.id);
    const camp=T.towerRoomChoices(next).find(r=>r.kind==='camp')!;
    const third=T.towerRewardChoices(T.chooseTowerRoom(next,camp.id)).find(o=>o.kind==='recruit')!.actor!;
    const ingredient=getSpell(third.loadout[0]).element;
    assert.ok(!recipe.elements.includes(ingredient),hero.id+' '+option.id);
    if(partner.creatureId){
     const bond=teamPerkEffects([partner.creatureId,third.creatureId!]);
     assert.ok(bond.perkIds.length,hero.id+' '+option.id);
    }else assert.ok(third.loadout.some(id=>getSpell(id).damage>=2));
   }
  }
  assert.equal(offers.size,5,hero.id);
 }
 assert.equal(catalog.size,15);
});

test('choosing a partner steers the next legal draft and leaves a contrasting spell available',()=>{
 const second=prizes(fork(create()),'floor-2-0');
 const previews=T.towerRewardChoices(second);
 assert.deepEqual(previews.map(o=>T.towerRecruitLink(second,o.actor!)?.result.id),['quagmire','mirrorwater']);
 const choices=previews.map(option=>{
  const third=T.claimTowerReward(second,option.id);
  const event=T.chooseTowerRoom(third,'floor-3-1');
  const offers=T.towerRewardChoices(event);
  assert.deepEqual(offers,T.towerRewardChoices(restore(event)));
  assert.deepEqual(offers.map(o=>o.kind),['spell','train','spell']);
  for(const card of [offers[0],offers[2]]){
   const actor=event.party.find(a=>a.id===card.actorId)!;
   assert.ok(!third.learnedSpells.includes(card.spellId!));
   const fourth=T.claimTowerReward(event,card.id,undefined,actor.id,actor.loadout[1]);
   assert.equal(restore(fourth).party.find(a=>a.id===actor.id)!.loadout[1],card.spellId);
  }
  assert.notEqual(getSpell(offers[0].spellId!).heal>0,getSpell(offers[2].spellId!).heal>0);
  return offers[0].spellId;
 });
 assert.deepEqual(choices,['shatter','deep_freeze']);
});

test('investing in a school brings earned top-rank spells into the next fight reward',()=>{
 const second=prizes(fork(create()),'floor-2-0');
 const partner=T.towerRewardChoices(second).find(o=>o.actor?.creatureId)!;
 const event=T.chooseTowerRoom(T.claimTowerReward(second,partner.id),'floor-3-1');
 const training=T.towerRewardChoices(event).find(r=>r.kind==='train'&&r.element==='water')!;
 const fourth=T.claimTowerReward(event,training.id);
 assert.equal(fourth.party[0].affinities.water,6);
 // A healthy party sees a spell instead of recovery.
 const full={...fourth,party:fourth.party.map(a=>({...a,hp:a.maxHp!}))};
 for(const room of T.towerRoomChoices(full)){
  const reward=prizes(full,room.id);
  const card=T.towerRewardChoices(reward).find(r=>r.kind==='spell')!;
  const spell=getSpell(card.spellId!);
  assert.equal(spell.element,'water');
  assert.equal(spell.level,6);
  assert.ok(T.claimTowerReward(reward,card.id).learnedSpells.includes(spell.id));
 }
});
