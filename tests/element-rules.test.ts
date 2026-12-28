import {traceTurn} from '../lib/turn-trace.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import * as S from '../lib/tactics-v20.ts';
import * as D from '../lib/tactics-v18.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {targetImpactPreview} from '../lib/target-impact-v41.ts';
import {towerPreviewRules} from '../lib/tower-preview-v45.ts';
import {landingPreview} from '../lib/tower-decision.ts';
import {COMBINATIONS,combinationFor,fieldHealing,forceStrength,ingredients,hazardHits} from '../lib/element-rules.ts';
import {towerRule,fieldHint} from '../lib/tower-elements.ts';
import {groundNote} from '../lib/board-ink.ts';
import {fieldCue} from '../lib/field-cue.ts';
import {surfaceLine} from '../lib/tower-guidance.ts';
import {spellReadout} from '../lib/spell-readout.ts';

const idle:A.TeamPlan={orders:[]};
const point=(q:number,r=0)=>({q,r});
const status=()=>({power:1,turns:1});
function open(){
 const squad=['oh_tipi','steezo','wa_bidi','oll_i'].map((h,seat)=>({seat,run:T.chooseTowerRoom(T.createTowerRun('FIRE',T.towerHeroStart(h)),'floor-1-0')}));
 const g=createSharedTowerBattle(squad);
 delete g.tower.training;
 for(const c of g.cells){
  c.biome='plain';c.terrain='plain';c.height=0;c.well=false;
  delete c.ttl;delete c.elements;delete c.reactions;delete c.ice;delete c.barrier;
 }
 const hero=g.units[0],foe=g.units.at(-1)!;
 hero.hp=4;foe.hp=8;
 const tile=(q:number,r=0)=>A.getCell(g,q,r)!;
 const field=(q:number,...mix:A.Element[])=>Object.assign(tile(q),A.previewField(tile(q),mix));
 const play=(order?:Omit<A.Order,'unitId'>)=>A.resolveRound(g,[order?{orders:[{unitId:hero.id,...order}]}:idle,idle]);
 return {g,hero,foe,tile,field,play};
}

test('each of 63 fields gives every ingredient a role and keeps unique, compatible mechanics',()=>{
 const keys=new Set<string>();
 for(const f of COMBINATIONS){
  const parts=ingredients(f.id),m=f.mechanics;
  assert.deepEqual(parts.map(p=>p.element),f.elements);
  assert.ok(parts.every(p=>p.label));
  assert.equal(combinationFor([...f.elements].reverse().concat(f.elements)),f);
  const statuses=(m.statuses??[]).map(s=>s.id);
  if(m.cleanse||statuses.includes('clarity'))assert.ok(!statuses.some(s=>['rooted','concussed','chilled','blind'].includes(s)),f.id);
  if(statuses.includes('wet'))assert.ok(!statuses.includes('burn'),f.id);
  if(m.exposure)assert.notEqual(m.hazard,'always',f.id);
  const signature=JSON.stringify(Object.entries({...m,statuses:[...m.statuses??[]].sort((a,b)=>a.id.localeCompare(b.id))}).sort());
  assert.ok(!keys.has(signature),f.id);keys.add(signature);
  const plain={q:0,r:0,well:false,height:0,biome:'plain',terrain:'plain'} as A.SimCell;
  const cell=A.previewField(plain,f.elements);
  for(const mode of [D,S,A]){
   assert.deepEqual(mode.fieldEffects(cell),m);
   assert.equal(mode.fieldCombination(cell)?.id,f.id);
  }
  assert.ok(fieldHint(f.id).startsWith(towerRule(f.id)));
  if(m.exposure){
   const lines=[fieldCue(cell)?.rule,groundNote(cell).rule,surfaceLine(cell)?.[1]];
   for(const line of lines)assert.match(line!,m.exposure==='cold'?/ice −1 HP/i:/Withered/i);
  }
 }
 assert.equal(keys.size,63);
 assert.equal(ingredients('worldseed').length,6);
});

test('three ways to recover require a different decision, use old marks, and tax healing once',()=>{
 const {g,hero,field,play}=open();
 field(-3,'water');field(-2,'water');
 const move={move:point(-2)};
 assert.equal(play(move).units[0].hp,4,'arriving dry only grants Wet');
 hero.statuses.wet=status();
 assert.equal(play().units[0].hp,4,'sitting in water does not heal');
 const flow=play(move);
 assert.equal(flow.units[0].hp,5);
 assert.match(traceTurn(g,flow,[hero.id]).actors.find(a=>a.id===hero.id)!.detail,/Wet crossing/);
 assert.equal(flow.lastResolution.find(e=>e.kind==='heal'&&e.unitId===hero.id)?.breakdown?.sources.find(s=>s.kind==='field')?.amount,1);
 hero.statuses.wither=status();
 assert.equal(play(move).units[0].hp,4);
 const earth=open();
 earth.field(-3,'earth');earth.field(-2,'earth');
 assert.equal(earth.play().units[0].hp,5);
 assert.equal(earth.play(move).units[0].hp,4);
 const shoot={spellId:'water_jet',cast:point(1)};
 assert.equal(earth.play(shoot).units[0].hp,2,'a crowded cast pays recoil and earns no brace heal');
 Object.assign(earth.g.units[1],point(-6));
 assert.equal(earth.play(shoot).units[0].hp,4,'a spread caster also earns no brace heal');
 assert.equal(A.resolveRound(earth.g,[idle,idle],{preview:'draft'}).units[0].hp,4,'no free Guard while the player is still choosing');
 for(const mark of ['rooted','chilled','blind','concussed','burn','wither'] as const){
  const light=open();light.field(-3,'light');light.hero.statuses[mark]=status();
  assert.equal(light.play().units[0].hp,mark==='burn'?3:mark==='wither'?4:5,mark);
 }
 const wet={...point(-1),statuses:{wet:status()}};
 assert.equal(fieldHealing(A.fieldEffects(A.previewField(earth.tile(0),['water'],true)),wet,point(0)),0);
});

test('Gloom gives one turn to leave, then hurts a marked arrival, even on the last Wither turn',()=>{
 const {g,hero,field,play}=open();
 field(-3,'dark');field(-2,'dark');
 const first=play();
 assert.equal(first.units[0].hp,4);
 assert.ok(first.units[0].statuses.wither);
 assert.equal(A.resolveRound(first,[idle,idle]).units[0].hp,3);
 hero.statuses.wither=status();
 const second=play({move:point(-2)});
 assert.equal(second.units[0].hp,3);
 assert.ok(second.lastResolution.some(e=>e.kind==='surface'&&e.amount===1&&/Wither/.test(e.text)));
 assert.equal(play({move:point(-4)}).units[0].hp,4);
 const fx=A.fieldEffects(A.getCell(g,-2,0)!);
 assert.equal(hazardHits(fx,hero,point(-2),false,false,true),false);
 assert.ok(A.fieldValue(A.getCell(g,-3,0)!,hero)<A.fieldValue(A.getCell(g,-4,0)!,hero));
});

test('ice hurts a stationary fighter, never its first landing. Slide, thaw or step off to evade it',()=>{
 const {g,hero,tile,play}=open();
 for(const q of [-3,-2,-1])Object.assign(tile(q),A.previewField(tile(q),['water'],true),{ttl:3});
 assert.equal(play().units[0].hp,3);
 assert.equal(play({move:point(-4)}).units[0].hp,4);
 const slide=play({move:point(-1)});
 assert.equal(slide.units[0].q,-1);assert.equal(slide.units[0].hp,4);
 const shown=landingPreview(g,hero,point(-1),point(-1),slide);
 assert.equal(shown.danger,true);assert.match(shown.effect!,/next turn/i);
 const stay=A.resolveRound(slide,[idle,idle]);
 assert.equal(stay.units[0].hp,3);
 assert.ok(stay.lastResolution.some(e=>e.unitId===hero.id&&e.amount===1&&/Frostbite/.test(e.text)));
 assert.equal(stay.units[0].statuses.wet,undefined);
 assert.ok(!fieldHint('ice').includes('Wet'));
 const thaw=A.previewField(tile(-3),['fire']);
 assert.equal(thaw.ice,undefined);assert.equal(thaw.terrain,'steam');
 assert.equal(hazardHits(A.fieldEffects(thaw),hero,hero,true,true),false);
 const firstIce=A.previewField(tile(2),['water','air']);
 assert.equal(hazardHits(A.fieldEffects(firstIce),hero,hero,true,false),false);
 assert.equal(hazardHits(A.fieldEffects(firstIce),hero,hero,true,true),true);
});

test('Water force uses prior Wet and Earth force uses prior Concussion. Guard predictions match final landings',()=>{
 const marks={...point(0),statuses:{wet:status(),concussed:status()}};
 for(const push of [-1,1]){
  for(const element of ['water','earth','air'] as const)assert.equal(forceStrength({element,push},marks),push*(element==='air'?1:2));
  assert.equal(forceStrength({element:'water',push:2*push},marks),2*push);
 }
 for(const wet of [false,true])for(const guard of [false,true]){
  const {g,hero,foe}=open();Object.assign(foe,point(1));
  if(wet)foe.statuses.wet=status();
  const cast=point(1),spellId='undertow',plan={orders:[{unitId:hero.id,cast,spellId}]};
  const incoming=guard?idle:{orders:[{unitId:foe.id,spellId:'ember',cast:point(5)}]};
  const preview=targetImpactPreview({...g,rulesVersion:20} as unknown as S.SimState,0,plan,hero.id,spellId,cast,{rules:towerPreviewRules(g)});
  const force=preview!.targets.find(t=>t.id===foe.id)!.displacement!;
  const after=A.resolveRound(g,[plan,incoming]),end=after.units.at(-1)!;
  assert.equal(end.q,Number(guard)-Number(wet));
  assert.equal(end.q,(guard?force.withGuard:force.withoutGuard).landing.q);
  assert.match(spellReadout(A.battleSpell(g,hero.id,spellId)),/2 vs Wet/);
 }
});

test('Worldseed carries six traits through one exchange, vanishes, and leaves no hidden pair effects',()=>{
 const {hero,field,play}=open();hero.statuses.burn=status();hero.flux=0;
 field(-3,'fire','water','earth','air','light','dark');
 const after=play(),u=after.units[0];
 assert.equal(u.hp,4);assert.ok(!u.statuses.burn);
 assert.equal(u.flux,4);assert.ok(u.statuses.haste);
 assert.equal(A.getCell(after,-3,0)?.ttl,undefined);
});
