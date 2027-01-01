import {test} from 'node:test';
import assert from 'node:assert/strict';
import {heroes,spells} from '../lib/forge/content.ts';
import {repertoire,baseCast} from '../lib/forge/schools.ts';
import {arm,keepsake,weaponIds,weapons} from '../lib/forge/weapons.ts';
import {battle,doors} from '../lib/forge/world.ts';
import {resolve} from '../lib/forge/engine.ts';
import {at,type Fighter,type Squad} from '../lib/forge/model.ts';

const roster=Object.values(heroes);
const room=doors('MOSS',3)[1];

test('every keepsake teaches a fresh technique of a native school, with all six weapon types represented',()=>{
 const taught=new Set<string>(),gear=new Set<string>();
 for(const h of roster){
  const {weapon,spell}=keepsake(h.id);
  const move=spells[spell],school=weapons[weapon].element;
  assert.ok(h.elements.includes(school),h.name);
  assert.equal(move.element,school,h.name);
  assert.ok(!move.signature&&baseCast[school]!==spell,h.name);
  assert.ok(!repertoire(h.id).includes(spell),h.name);
  taught.add(spell);gear.add(weapon);
 }
 assert.deepEqual(gear,new Set(weaponIds));
 assert.equal(taught.size,18);
});

test('all champion and weapon pairings preserve learned spells, append just the correct loan and keep the signature last',()=>{
 for(const h of roster)for(const w of weaponIds){
  const kit=repertoire(h.id),bond=keepsake(h.id),gear=weapons[w];
  const squad:Squad={seat:0,hero:h.id,kit:[...kit],perks:[],allies:[],weapons:[w],hands:{[h.id]:w},sign:'oak'};
  const u=battle('MOSS',room,[squad]).units[0];
  const expected=[...kit];
  if(!h.elements.includes(gear.element))expected.push(gear.spell);
  if(bond.weapon===w)expected.push(bond.spell);
  expected.push(h.signature);
  assert.deepEqual(u.spells,expected,h.name+' / '+w);
  arm(u,w);
  assert.deepEqual(u.spells,expected,'duplicate loan');
  assert.deepEqual(squad.kit,kit,'borrowed spells cannot persist');
 }
});

test('a trade or change of wielder changes the loan, a permanently learned technique never duplicates',()=>{
 assert.deepEqual(keepsake('oh_tipi'),{weapon:'trident',spell:'current'});
 const squad:Squad={seat:0,sign:'comet',hero:'oh_tipi',kit:repertoire('oh_tipi'),perks:[],allies:['juul_i_yaina'],
  weapons:['trident'],hands:{oh_tipi:'trident'}};
 const first=battle('MOSS',room,[squad]);
 assert.ok(first.units[0].spells.includes('current'));
 assert.ok(!first.units[1].spells.includes('freeze'));
 squad.hands={juul_i_yaina:'trident'};
 const second=battle('MOSS',room,[squad]);
 assert.ok(!second.units[0].spells.includes('current'));
 assert.ok(second.units[0].spells.includes('freeze'));
 assert.ok(second.units[1].spells.includes('freeze'));
 squad.kit.push('current');
 squad.hands={oh_tipi:'trident'};
 assert.equal(battle('MOSS',room,[squad]).units[0].spells.filter(k=>k==='current').length,1);
});

test('a field pickup unlocks the technique next turn and leaves the previous frame intact',()=>{
 const b=battle('MOSS',doors('MOSS',2)[1],[{seat:0,hero:'oh_tipi',kit:repertoire('oh_tipi'),allies:[],perks:[],sign:'owl'}]);
 const fighter=b.units[0];
 assert.equal(b.find?.weapon,'trident');
 const next=resolve(b,[{unit:fighter.id,move:at(b.find!)}]);
 assert.ok(next.events.some(e=>e.kind==='pickup'));
 assert.ok(next.battle.units[0].spells.includes('current'));
 assert.ok(!fighter.spells.includes('current'));
});

test('legacy champions and opponents use the ordinary weapon rule without keepsake techniques',()=>{
 for(const h of roster)for(const w of weaponIds){
  for(const seat of [-1,0]){
   const base=[...h.kit,h.signature],equipment=weapons[w];
   const u:Fighter={q:0,r:0,hp:h.hp,maxHp:h.hp,hero:h.id,name:h.name,id:'old',trait:h.trait,seat,
    spells:[...base],status:{},perks:[],charge:0,...(seat<0?{sign:'oak' as const}:{})};
   if(!h.kit.some(k=>spells[k].element===equipment.element))base.splice(-1,0,equipment.spell);
   arm(u,w);
   assert.deepEqual(u.spells,base,h.name+' / '+w);
  }
 }
});
