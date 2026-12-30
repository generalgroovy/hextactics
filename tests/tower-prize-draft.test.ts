import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import {quickSwap,spellJob} from '../lib/tower-prize-draft.ts';
import {prizePair} from '../lib/tower-prize-pair.ts';
import {towerRewardPreview} from '../lib/tower-reward-preview-v42.ts';
import {getSpell} from '../lib/spells-v20.ts';

// Enter the seeded first spell draft. The two opening battle outcomes are
// isolated so future changes to enemy tactics cannot invalidate a saved offer.
function tuition(hero:string, ally=0, legacy=false, players=1) {
 const initial=T.createTowerRun('FIRE',T.towerHeroStart(hero),players);
 if(legacy)delete initial.drafts;
 const first={...T.chooseTowerRoom(initial,'floor-1-0'),phase:'reward' as const};
 const fork=T.claimTowerReward(first,T.towerRewardChoices(first)[0].id);
 const second={...T.chooseTowerRoom(fork,'floor-2-0'),phase:'reward' as const};
 return T.chooseTowerRoom(T.claimTowerReward(second,T.towerRewardChoices(second)[ally].id),'floor-3-1');
}
const reload=(run:T.TowerRun)=>T.restoreTowerSession(JSON.parse(JSON.stringify(T.createTowerSession(run)))).run;
const ids=(run:T.TowerRun)=>T.towerRewardChoices(run).flatMap(r=>r.spellId?[r.spellId]:[]);

test('new spell offers teach distinct jobs while a pending double pull stays claimable',()=>{
 const previous=reload(tuition('sai_laas',0,true));
 assert.equal(previous.drafts,undefined);
 assert.deepEqual(ids(previous),['vacuum','undertow']);
 assert.ok(T.claimTowerReward(previous,'spell:undertow').learnedSpells.includes('undertow'));
 const fresh=reload(tuition('sai_laas'));
 assert.equal(fresh.drafts,1);
 assert.deepEqual(ids(fresh).map(id=>spellJob(getSpell(id))),['Pull','Disrupt']);
 assert.deepEqual(T.towerRewardChoices(fresh),T.towerRewardChoices(tuition('sai_laas',0,false,8)));
 assert.throws(()=>T.validateTowerRun({...fresh,drafts:2}),/drafts/);
 assert.throws(()=>T.validateTowerRun({...T.createTowerRun('FIRE','steam'),drafts:1}),/drafts/);
});

test('a recommended swap updates just its named slot and preserves available pairs and old book entries',()=>{
 const run=tuition('oh_tipi',1),before=structuredClone(run);
 const [hero]=run.party;
 assert.deepEqual(ids(run),['deep_freeze','cauterize']);
 const old=quickSwap(run,hero,'cauterize');
 assert.equal(old?.id,'cleansing_tide');
 assert.deepEqual(prizePair(run,hero.id,'cauterize',old.id)?.lost,[]);
 assert.equal(quickSwap(run,run.party[1],'cauterize'),undefined);
 assert.equal(quickSwap(run,hero,'quake'),undefined);
 assert.deepEqual(run,before);
 const active=reload(T.claimTowerReward(run,'spell:cauterize',undefined,hero.id,old.id));
 const shelved=reload(T.claimTowerReward(run,'spell:cauterize'));
 assert.deepEqual(active.party[0].loadout,hero.loadout.map(id=>id===old.id?'cauterize':id));
 assert.deepEqual(shelved.party,run.party);
 assert.deepEqual(active.learnedSpells,shelved.learnedSpells);
 assert.ok(active.learnedSpells.includes(old.id));
 assert.deepEqual(T.updateTowerLoadout(active,hero.id,hero.loadout),shelved);
});

test('draft profiles follow combat rules and training shows an immediate result',()=>{
 assert.equal(spellJob(getSpell('sunburst')),'Break guard');
 assert.equal(spellJob(getSpell('raise_cairn')),'Raise cover');
 assert.equal(spellJob(getSpell('tidal_surge')),'Push');
 for(const starter of ['oh_tipi','pah_ulusz','steezo','sai_laas']){
  const run=tuition(starter);
  const choices=T.towerRewardChoices(run);
  const preview=towerRewardPreview(run,choices.find(r=>r.kind==='train')!);
  assert.ok(preview?.kind==='train'&&(preview.spells.length||preview.unlocks.some(s=>s.signature)));
  const jobs=ids(run).map(id=>spellJob(getSpell(id)));
  assert.equal(new Set(jobs).size,2);
  for(const reward of choices.filter(r=>r.kind==='spell')){
   const actor=run.party.find(a=>a.id===reward.actorId)!;
   const old=quickSwap(run,actor,reward.spellId!);
   if(old)assert.deepEqual(prizePair(run,actor.id,reward.spellId!,old.id)?.lost,[]);
  }
 }
});
