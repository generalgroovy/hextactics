import assert from 'node:assert/strict';
import test from 'node:test';
import {annotate,description,spellTip,wordTip} from '../app/forge/terms.ts';
import {loans,previewEquip,previewTrade} from '../app/forge/loadout.ts';
import {heroes,spells} from '../lib/forge/content.ts';
import {statusTips} from '../lib/forge/reactions.ts';
import {elements,type Fighter} from '../lib/forge/model.ts';
import {defaultSign,learned,repertoire} from '../lib/forge/schools.ts';
import {arm,weaponIds} from '../lib/forge/weapons.ts';
import {begin,enroll} from '../lib/forge/run.ts';

test('Guide explains status, element and spell tags without repeating emphasis or changing prose',()=>{
 for(const name of [...elements,...Object.keys(statusTips),'AP','HP','Echo','Keepsake','Relay','Dusk']){
  assert.ok(wordTip(name),name);
 }
 for(const s of Object.values(spells)){
  for(const name of s.effect?.split(' ')??[])assert.ok(wordTip(name),name);
  const tip=spellTip(s);
  assert.ok(tip.includes(s.name)&&tip.includes(description(s))&&!tip.includes('undefined'));
 }
 const text='Guard against Burn. Guard again if burning. A guardian is safe.';
 const parts=annotate(text);
 assert.equal(parts.map(p=>p.value).join(''),text);
 assert.deepEqual(parts.filter(p=>p.detail).map(p=>p.value),['Guard','Burn']);
});

test('Roster and pack show exactly the temporary spells that the engine grants',()=>{
 for(const hero of Object.keys(heroes))for(const floor of [1,2,3])for(const w of weaponIds){
  const spellbook=learned(repertoire(hero),floor);
  const unit={hero,spells:[...spellbook],seat:0,sign:defaultSign(hero)} as Fighter;
  arm(unit,w);
  assert.deepEqual(loans(hero,spellbook,w),unit.spells.slice(spellbook.length),hero+' · '+w);
 }
});

test('A swap previews both wielders, preserves learned forms and leaves the map untouched',()=>{
 const r=begin('FIRE',{hero:'oh_tipi',sign:'comet',name:''});
 const s=r.seats[0];
 r.floor=4;
 s.allies=['treevor_mason'];s.reserves.treevor_mason=repertoire('treevor_mason');
 s.weapons=['trident','maul','staff'];s.hands={oh_tipi:'trident',treevor_mason:'maul'};
 s.kit.push('current');
 const before=structuredClone(r);
 const [leader,partner]=previewEquip(r,s,s.hero,'maul');
 assert.equal(leader.before,'trident');
 assert.equal(leader.after,'maul');
 assert.equal(leader.hp,0);
 assert.deepEqual(leader.lose,[]);
 assert.equal(partner.after,'trident');
 assert.ok(partner.lose.includes('roots'));
 assert.deepEqual(r,before);
});

test('Giving away a third weapon previews the lost HP and the receiving champion’s loan',()=>{
 const build=(hero:string)=>({hero,name:'',sign:defaultSign(hero)});
 const r=enroll(begin('FIRE',build('treevor_mason'),true),build('oh_tipi'));
 r.floor=4;r.phase='map';
 for(const s of r.seats)s.lane=1;
 r.seats[0].weapons=['trident','maul','saber'];
 r.seats[0].hands={treevor_mason:'maul'};
 const before=structuredClone(r);
 const [sender,recipient]=previewTrade(r,{from:0,to:1,weapon:'trident'});
 assert.equal(sender.changes[0].hp,-2);
 assert.equal(recipient.changes[0].after,'trident');
 assert.deepEqual(recipient.changes[0].learn,['current']);
 assert.deepEqual(r,before);
});
