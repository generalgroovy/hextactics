import assert from 'node:assert/strict';
import test from 'node:test';
import {surfaceLine} from '../lib/tower-guidance.ts';
import {REACTIONS} from '../lib/combinations-v16.ts';
import {previewField,type SimCell} from '../lib/tactics-v16.ts';
import {towerRule} from '../lib/tower-elements.ts';
import {groundNote,fieldMarks,sideOf,SIDES,intentSource} from '../lib/board-ink.ts';
import {fieldRegions} from '../lib/element-clarity-v22.ts';
import {surfacePoint} from '../lib/battlefield-geometry.ts';

const meadow=(q=0,r=0):SimCell=>({q,r,biome:'plain',terrain:'plain',well:false,height:0});
test('ownership uses both shape and colour and never grants control to a viewer',()=>{
 assert.equal(sideOf(false,true),'foe');
 assert.equal(sideOf(false,false),'foe');
 assert.equal(sideOf(true,true),'mine');
 assert.equal(sideOf(true,false),'ally');
 for(const k of ['ink','shape','color'] as const)assert.equal(new Set(Object.values(SIDES).map(v=>v[k])).size,3);
});
test('scouted danger, support, intercepts and friendly fire have different sources',()=>{
 assert.equal(intentSource({rule:'Enemy aim',danger:true}),'Incoming');
 assert.equal(intentSource({rule:'Incoming spell',danger:true}),'Incoming');
 assert.equal(intentSource({rule:'Enemy support',danger:false}),'Enemy support');
 assert.equal(intentSource({rule:'Slow',danger:true}),'Friendly fire');
 assert.equal(intentSource({rule:'Slow',danger:false}),'Team plan');
 assert.equal(intentSource({rule:'Slow',danger:false,meeting:true}),'Collision');
});
test('every field label keeps its recipe and the actual Tower rule behind the symbol',()=>{
 for(const r of REACTIONS){
  const cell=previewField(meadow(),r.elements);
  const note=groundNote(cell);
  assert.equal(note.name,r.name);
  assert.equal(surfaceLine(cell)?.[0],r.name);
  assert.equal(note.rounds,cell.ttl);
  assert.equal(note.rule,towerRule(r.id));
  assert.equal(fieldRegions([cell])[0].material,r.id);
 }
});
test('different slides keep different borders, same recipe shares an edge',()=>{
 const cells=[previewField(meadow(),['water'],true),previewField(meadow(1),['water','dark']),previewField(meadow(2),['water','dark','air']),previewField(meadow(3),['air','water','dark'])];
 assert.deepEqual(fieldRegions(cells).map(r=>[r.material,r.cells.length]),[['ice',1],['black_ice',1],['rimeveil',2]]);
 assert.match(groundNote(cells[1]).rule,/Rooted/);
 assert.match(groundNote(cells[2]).rule,/Blind/);
});
test('natural water and spent fields do not claim a flood. Barriers and high ground show their real effect',()=>{
 const flood=previewField(meadow(),['water']);
 assert.match(groundNote(flood).name,/Flood/);
 assert.equal(groundNote({...meadow(),biome:'water',terrain:'water'}).name,'Shallows');
 assert.equal(groundNote({...flood,ttl:0}).rounds,undefined);
 assert.equal(groundNote({...flood,barrier:2}).name,'Wall');
 assert.match(groundNote({...meadow(),height:1,biome:'earth'}).rule,/downhill/);
});
test('one mark chooses open ground, avoids springs and gives no shared countdown for unequal timers',()=>{
 const cells=[0,1,2].map(q=>previewField(meadow(q),['fire']));
 cells[0].ttl=1;cells[2].well=true;
 const at=cells.map(c=>surfacePoint(c,c.height)),view={...at[1],width:900,height:400};
 const marks=fieldMarks(fieldRegions(cells),[at[0]],view,1,false,true);
 assert.equal(marks.length,1);assert.deepEqual(marks[0].at,at[1]);assert.equal(marks[0].note.rounds,undefined);
 assert.equal(fieldMarks(fieldRegions(cells),at,view,1,false,true).length,0);
 assert.equal(fieldMarks(fieldRegions(cells),at,view,1,true,true).length,1);
 assert.equal(fieldMarks(fieldRegions(cells),at,{...view,x:2000},1,true,true).length,0);
});