import test from 'node:test';
import assert from 'node:assert/strict';
import {spellReadout} from '../lib/spell-readout.ts';
import {CURRENT_SPELL_MODEL,profileSpell,spellProfileBands} from '../lib/spell-profile-v42.ts';
import {getSpell,PLAYABLE_SPELLS} from '../lib/spells-v20.ts';
import {firstTechnique} from '../lib/field-reading.ts';
import {towerHeroStart} from '../lib/tower-v23.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';

const row=(id:string)=>spellReadout(profileSpell(getSpell(id),CURRENT_SPELL_MODEL));
test('the first line describes the source spell and its actual cast profile',()=>{
 assert.equal(row('ember'),'1–3 dmg · Burn');
 assert.equal(row('water_jet'),'1–3 dmg · Wet');
 assert.match(row('sunburst'),/pierce/);
 assert.doesNotMatch(row('sunburst'),/Blind/);
 assert.match(row('undertow'),/Pull 1/);
 assert.match(row('vacuum'),/Pull 2/);
 assert.match(row('gust'),/Push 1/);
 assert.match(row('raise_cairn'),/Wall/);
});
test('all authored spells have a direct summary with the same power bands as the resolver',()=>{
 for(const spell of PLAYABLE_SPELLS){
  const resolved=profileSpell(spell,CURRENT_SPELL_MODEL);
  const label=spellReadout(resolved);
  assert.ok(label.length>0&&label.length<70,spell.id);
  assert.doesNotMatch(label,/undefined|NaN|^ · | · $/);
  const bands=spellProfileBands(resolved);
  for(const stat of ['damage','heal'] as const)if(resolved[stat]){
   const min=bands?.rim[stat]??resolved[stat],max=bands?.centre[stat]??resolved[stat];
   assert.ok(label.includes(min===max?String(min):min+'–'+max),spell.id);
  }
  if(spell.selfDamage)assert.match(label,/Self −/);
 }
});
test('the selection preview uses each champion’s own affinity and centre hit',()=>{
 for(const {id} of PLAYABLE_CHAMPIONS){
  const {spell,area}=firstTechnique(towerHeroStart(id).members[0].build);
  const centre=area.find(p=>p.distance===0)!;
  const text=spellReadout(spell);
  if(centre.power)assert.ok(text.includes(String(centre.power)),id);
  if(centre.heal)assert.ok(text.includes(String(centre.heal)),id);
 }
});
