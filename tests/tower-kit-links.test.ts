import assert from 'node:assert/strict';
import test from 'node:test';
import {getSpell,spellElements} from '../lib/spells-v20.ts';
import {combinationMask} from '../lib/combinations-v16.ts';
import {towerKitLinks} from '../lib/tower-kit-links.ts';
import {TOWER_SOLO_STARTERS,validateTowerStarter,type TowerMemberInput} from '../lib/tower-v23.ts';
import {getCreature} from '../lib/campaign-creatures-v20.ts';

const kit=(member:TowerMemberInput)=>member.kind==='champion'?member.build.loadout:getCreature(member.creatureId).loadout;
test('Water Jet and a Fire companion teach Steam once, even with two matching spells',()=>{
 const [,partner]=validateTowerStarter('steam').members;
 const links=towerKitLinks(getSpell('water_jet'),kit(partner));
 assert.equal(links.length,1);
 assert.equal(links[0].result.id,'steam');
 assert.equal(links[0].result.mechanics.damageScale,'half');
 assert.deepEqual(towerKitLinks(getSpell('ember'),kit(partner)),[]);
});
test('all seven starter duos demonstrate an actual mix, from the other member’s current kit',()=>{
 for(const team of TOWER_SOLO_STARTERS){
  const [a,b]=validateTowerStarter(team.id).members.map(kit);
  assert.ok(a.some(id=>towerKitLinks(getSpell(id),b).length>0));
  for(const [ours,theirs] of [[a,b],[b,a]])for(const id of ours){
   const spell=getSpell(id);
   const links=towerKitLinks(spell,theirs);
   assert.equal(new Set(links.map(l=>l.result.mask)).size,links.length);
   for(const {partner,result} of links){
    assert.ok(theirs.includes(partner.id));
    assert.equal(result.mask,combinationMask([...spellElements(spell),...spellElements(partner)]));
   }
  }
 }
});
