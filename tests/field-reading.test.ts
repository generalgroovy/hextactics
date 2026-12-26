import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {towerHeroStart,createTowerRun,towerBattleConfig,chooseTowerRoom} from '../lib/tower-v23.ts';
import {battleSpell,createTowerBattle,spellArea} from '../lib/tactics-v22.ts';
import {firstTechnique,proposedAim,lifeChanges,trailSteps} from '../lib/field-reading.ts';

test('every starter diagram matches its starting battle spell and footprint',()=>{
 for(const h of PLAYABLE_CHAMPIONS){
  const start=towerHeroStart(h.id),preview=firstTechnique(start.members[0].build);
  const g=createTowerBattle(towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',start),'floor-1-0')));
  const u=g.units[0],s=battleSpell(g,u.id,u.loadout[0]);
  assert.equal(preview.spell.id,s.id,h.id);
  assert.equal(preview.spell.range,s.range,h.id);
  assert.equal(preview.spell.cost,s.cost,h.id);
  assert.equal(preview.area.length,spellArea(g,u.id,s.id,{q:0,r:0}).length,h.id);
  assert.ok(preview.area.every(cell=>cell.power<=preview.area.find(c=>c.distance===0)!.power));
 }
});
test('a suggestion never replaces a queued order or an invalid hover',()=>{
 const at={q:1,r:-1},hint={kind:'aim' as const,at},other={q:0,r:-1};
 assert.deepEqual(proposedAim('cast',hint,[at],null,false),at);
 assert.deepEqual(proposedAim('cast',hint,[at,other],other,false),other);
 assert.equal(proposedAim('cast',hint,[at],other,false),undefined);
 assert.equal(proposedAim('cast',hint,[at],null,true),undefined);
 assert.equal(proposedAim('move',hint,[at],null,false),undefined);
});
test('life changes follow unit ids and account for healing, damage and defeat',()=>{
 const a={id:'a',hp:4,maxHp:8,owner:0},b={...a,id:'b',owner:1},c={...a,id:'c'};
 const result=lifeChanges([a,b,c],[{...b,hp:0},c,{...a,hp:7}],0);
 assert.equal(result.a.delta,3);assert.equal(result.a.friendly,true);
 assert.equal(result.b.delta,-4);assert.equal(result.b.friendly,false);assert.equal(result.c,undefined);
});
test('trail marks turn with the route and skip zero-length edges',()=>{
 const p={x:0,y:0};
 assert.deepEqual(trailSteps([p,p,{x:20,y:0},{x:20,y:20}]).map(s=>s.angle),[0,0,90,90]);
});
