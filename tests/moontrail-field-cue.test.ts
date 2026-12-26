import test from 'node:test';
import assert from 'node:assert/strict';
import {COMBINATIONS, ELEMENT_ORDER, combinationFor} from '../lib/combinations-v16.ts';
import {getSpell, type Element} from '../lib/tactics-v18.ts';
import {fieldCue,sharedField} from '../lib/field-cue.ts';
import {focusEffect} from '../lib/trail-guidance.ts';
import {practiceStart} from '../lib/moontrail-practice.ts';

test('spell mixer and board agree for every ordered pair across all seven ground choices',()=>{
  const {battle}=practiceStart(0).trail;
  const centre=battle.cells.find(c=>c.well)!;
  const terrain=['plain',...ELEMENT_ORDER] as const;
  const names=new Set<string>();
  for(const first of ELEMENT_ORDER)for(const second of ELEMENT_ORDER)for(const ground of terrain){
    const ingredients:Element[]=[first,second];
    if(ground!=='plain')ingredients.push(ground);
    const field=combinationFor(ingredients)!;
    const cue=sharedField({element:first},{element:second},ground);
    assert.equal(cue.name,field.name);
    names.add(cue.name);
    const updated={...centre,terrain:field.id,elements:[...field.elements],ttl:2,ice:field.mechanics.movement==='ice'?true as const:undefined};
    const board={...battle,cells:battle.cells.map(c=>c===centre?updated:c)};
    assert.equal(focusEffect(battle,board,centre),cue.name+' · '+cue.rule);
    assert.equal(focusEffect(board,board,centre),undefined);
  }
  assert.equal(names.size,41);
});
test('field cues preserve slide effects, cover and healing with no stale Wet on frozen water',()=>{
  const water=getSpell('water_jet'),fire=getSpell('ember');
  assert.match(sharedField(water,fire,'plain').rule,/Half spell damage/);
  const spring=sharedField(water,fire,'earth');
  assert.equal(spring.name,'Hot Spring');
  assert.match(spring.rule,/Block 1.*\+1 HP/);
  assert.match(sharedField(water,water,'plain').rule,/Wet/);
  const ice=sharedField({...water,freeze:true},water,'plain');
  assert.equal(ice.name,'Ice');
  assert.doesNotMatch(ice.rule+ice.detail,/Wet/);
  assert.match(sharedField(water,{element:'dark'},'plain').rule,/Slide.*Rooted/);
  for(const field of COMBINATIONS) {
    const cue=fieldCue({q:0,r:0,well:false,height:0,biome:'plain',terrain:field.id,ttl:1})!;
    assert.equal(cue.name,field.name);
    assert.ok(cue.rule&&cue.detail);
  }
});
