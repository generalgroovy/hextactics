import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../lib/tactics-v22.ts';
import {towerChampion} from '../lib/tower-v23.ts';
import {validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {projectedVolley} from '../lib/planned-volley-v20.ts';
import {towerPreviewRules} from '../lib/tower-preview-v45.ts';
import {findProjectileClashes,projectilePosition,type Projectile} from '../lib/projectile-interception-v20.ts';
import {actionAP} from '../lib/tower-stamina.ts';

const p=(q:number,r:number)=>({q,r});
const via=p(0,0),cast=p(3,0);
const shot={unitId:'a',spellId:'water_jet',cast,via};
const guard={unitId:'b',guard:true};
const empty={orders:[]};
function battle(){
 const b=A.createTowerBattle({id:'lab',mapId:'RING',fixed:true,variation:1,formation:1,mode:'coop',stage:7,
  allies:[towerChampion('oh_tipi','a'),towerChampion('steezo','b')],enemies:[towerChampion('s_wayne','c')],
  learnedSpells:[],controllers:{a:0,b:1}});
 Object.assign(b.units[0],p(-3,0));
 Object.assign(b.units[1],p(-1,0));
 Object.assign(b.units[2],p(3,0));
 return b;
}
const preview=(b:A.SimState,plan:A.TeamPlan)=>projectedVolley({...b,rulesVersion:20} as unknown as Parameters<typeof projectedVolley>[0],0,plan,false,{rules:towerPreviewRules(b)});
const launch=(b:A.SimState)=>b.lastResolution.find(e=>e.kind==='cast'&&e.unitId==='a')!;
const restore=(b:A.SimState)=>A.restoreSimState(JSON.parse(JSON.stringify(b)));
const dark=(b:A.SimState)=>Object.assign(A.getCell(b,0,0)!,{ttl:2,terrain:'dark',elements:['dark'],reactions:[]});

test('Bend offers reachable corners only, charges one extra AP and reserves it against scouting',()=>{
 const b=battle(),a=b.units[0];
 assert.ok(A.castIssue(b,a,shot.spellId,false,undefined,cast),'Straight shot cannot reach six hexes');
 const corners=A.bendPoints(b,a.id,undefined,shot.spellId);
 assert.ok(corners.some(c=>!c.q&&!c.r));
 for(const c of corners){
  assert.ok(A.distance(a,c)>0&&A.distance(a,c)<=3);
  const targets=A.bendTargets(b,a.id,undefined,shot.spellId,c);
  assert.ok(targets.length);
  assert.equal(A.castIssue(b,a,shot.spellId,false,undefined,targets[0],c),undefined);
 }
 assert.equal(actionAP(shot),actionAP({spellId:shot.spellId})+1);
 assert.equal(A.orderAP(b,a,shot),3);
 a.stamina=3;
 assert.deepEqual(validateSharedTowerPlan(b,0,{orders:[shot]}),{orders:[shot]});
 assert.throws(()=>validateSharedTowerPlan(b,1,{orders:[shot]}),/own fighters/);
 assert.throws(()=>A.scoutEnemy(b,'a','c',{orders:[shot]},'move'),/AP/);
 a.stamina--;
 assert.throws(()=>A.validatePlan(b,0,{orders:[shot]}),/AP/);
 assert.deepEqual(A.bendPoints(b,'a',undefined,shot.spellId),[]);
});

test('Both legs need sight, terrain cannot be a shortcut, and hidden or forged order fields are rejected',()=>{
 const b=battle(),valid=(o:unknown)=>A.validatePlan(b,0,{orders:[o]});
 assert.doesNotThrow(()=>valid(shot));
 for(const malformed of [
  {unitId:'a',guard:true,via},{...shot,scroll:true},{...shot,spellId:'cleansing_tide'},
  {...shot,via:p(-3,0)},{...shot,via:p(1,0)},{...shot,cast:via},{...shot,cast:p(-3,0)},
  {...shot,cast:p(4,0)},{...shot,via:{...via,speed:2}},{...shot,via:p(.5,0)},
  {...shot,carried:'fire'},{...shot,relayId:'b'}
 ])assert.throws(()=>valid(malformed));
 for(const column of [-1,0,1]){
  const cell=A.getCell(b,column,0)!;
  cell.barrier=1;
  assert.throws(()=>valid(shot),/corner|sight/);
  delete cell.barrier;
 }
 // A real corner bypasses an obstruction in the straight line.
 const blocker=A.getCell(b,-1,0)!;
 blocker.barrier=1;
 const detour={...shot,via:p(-2,1),cast:p(2,0)};
 assert.ok(A.castIssue(b,b.units[0],shot.spellId,false,undefined,detour.cast));
 assert.doesNotThrow(()=>valid(detour));
 delete b.tower.stage;
 assert.throws(()=>valid(detour));
 assert.deepEqual(A.bendPoints(b,'a',undefined,shot.spellId),[]);
});

test('A guarding ally relays their element ahead of the live field, only at the centre, without a bonus hit',()=>{
 const b=battle(),field=dark(b),ally={...guard,move:via};
 const plan={orders:[shot,ally]},solo={orders:[shot]};
 assert.deepEqual(A.bendSource(b,'a',via,solo.orders),{carried:'dark'});
 assert.deepEqual(A.bendSource(b,'a',via,plan.orders),{carried:'fire',relayId:'b'});
 assert.deepEqual(A.bendSource(b,'a',via,[{unitId:'b',move:via}]),{carried:'dark'});
 assert.equal(preview(b,solo).casts[0].carried,'dark');
 const projected=preview(b,plan);
 assert.equal(projected.casts[0].relayId,'b');
 assert.deepEqual(projected.fields.filter(f=>f.element==='fire').map(f=>f.area),[[cast]]);
 const result=A.resolveRound(b,[plan,empty]);
 assert.deepEqual(launch(result).elements,['water']);
 assert.deepEqual(launch(result).via,via);
 assert.equal(launch(result).carried,'fire');
 assert.equal(launch(result).relayId,'b');
 assert.equal(A.getCell(result,3,0)!.terrain,'steam');
 assert.equal(A.getCell(result,2,0)!.terrain,'water');
 assert.equal(A.getCell(result,0,0)!.ttl,field.ttl!-1);
 assert.ok(!result.lastResolution.some(e=>e.breakdown?.sources.some(s=>s.kind==='combo')));
 assert.deepEqual(restore(result),result);
 for(const patch of [{via:p(4,0)},{carried:'dark'},{relayId:'c'},{relayId:undefined},{via:undefined}]){
  const forged=structuredClone(result);
  Object.assign(launch(forged),patch);
  assert.throws(()=>restore(forged));
 }
 Object.assign(field,{terrain:'steam',elements:['fire','water'],reactions:['steam']});
 assert.deepEqual(A.bendSource(b,'a',via,[]),{});
});

test('A blocked Guard falls back to the field. A blocked caster must still reach the corner or fizzle',()=>{
 const b=battle();
 dark(b);
 Object.assign(b.units[2],p(1,0));
 const plan={orders:[shot,{...guard,move:via}]},enemy={orders:[{unitId:'c',move:via,guard:true}]};
 const result=A.resolveRound(b,[plan,enemy]);
 assert.equal(launch(result).carried,'dark');
 assert.equal(launch(result).relayId,undefined);
 assert.equal(A.getCell(result,3,0)!.terrain,'black_ice');
 assert.deepEqual(restore(result),result);
 const forged=structuredClone(result);
 launch(forged).carried='air';
 assert.throws(()=>restore(forged),/mixture/);
 const move=p(-2,0),blocked={orders:[{...shot,move,via:p(1,0)},{...guard,move}]};
 assert.equal(preview(b,blocked).casts.length,0);
 assert.ok(A.previewPlan(b,0,blocked).some(s=>s.includes('fizzles')));
 const after=A.resolveRound(b,[blocked,empty]);
 assert.equal(launch(after),undefined);
 assert.ok(after.lastResolution.some(e=>e.kind==='fizzle'&&e.unitId==='a'));
 assert.equal(after.units[0].stamina,5);
 assert.equal(after.units[0].flux,b.units[0].flux);
 assert.deepEqual(after.units[0].cooldowns,{});
});

test('Early, corner and late interceptions agree in drafts, live play and replay. Only a late contact carries the field',()=>{
 for(const [from,to,time] of [[p(-1,1),p(-1,-2),1/3],[p(0,1),p(0,-1),.5],[p(-2,1),p(1,1),2/3]] as const){
  const b=battle();
  dark(b);
  Object.assign(b.units[1],from);
  const plan={orders:[{...shot,cast:p(0,3)},{unitId:'b',spellId:'ember',cast:to}]};
  const expected=time>.5?['fire','water','dark']:['fire','water'];
  const volley=preview(b,plan);
  assert.equal(volley.activeCasts.length,0);
  assert.deepEqual(volley.clashes[0].elements,expected);
  assert.equal(volley.casts[0].carried,time>.5?'dark':undefined);
  assert.equal(A.plannedProjectileClashes(b,plan)[0].flightFraction,time);
  const after=A.resolveRound(b,[plan,empty]),contact=after.lastResolution.find(e=>e.kind==='clash')!;
  assert.deepEqual(contact.elements,expected);
  assert.equal(contact.flightFraction,time);
  assert.deepEqual(contact.meeting,volley.clashes[0].meeting);
  assert.deepEqual(contact.meeting,p(contact.q!,contact.r!));
  assert.deepEqual(launch(after).via,via);
  assert.equal(launch(after).carried,time>.5?'dark':undefined);
  assert.deepEqual(A.getCell(after,0,3),A.getCell(b,0,3));
  assert.deepEqual(restore(after),after);
  const forged=structuredClone(after);
  launch(forged).carried=time>.5?'air':'dark';
  assert.throws(()=>restore(forged));
 }
});

test('A guarded corner cannot relay through an early interception. An opposing shot after the corner inherits the relay',()=>{
 for(const [from,to,time] of [[p(-1,1),p(-1,-2),1/3],[p(0,1),p(0,-1),.5],[p(-2,1),p(1,1),2/3]] as const){
  const b=battle();
  Object.assign(b.units[1],via);
  Object.assign(b.units[2],from);
  const own={orders:[{...shot,cast:p(0,3)},guard]};
  const rival={orders:[{unitId:'c',spellId:'wither_bolt',cast:to}]};
  const [predicted]=A.plannedProjectileClashes(b,{orders:[...own.orders,...rival.orders]});
  const after=A.resolveRound(b,[own,rival]);
  const meeting=after.lastResolution.find(e=>e.kind==='clash')!;
  assert.equal(meeting.flightFraction,time);
  assert.deepEqual(meeting.elements,predicted.elements);
  assert.equal(meeting.elements?.includes('fire'),time>.5);
  assert.equal(launch(after).relayId,time>.5?'b':undefined);
  assert.deepEqual(restore(after),after);
 }
});

test('A turned projectile never hits its old straight line. Three converging paths fuse once, with stable order',()=>{
 const b=battle();
 const a:Projectile={unitId:'a',element:'fire',from:p(-2,0),via,to:p(0,2),carried:'dark'};
 const second:Projectile={unitId:'b',element:'water',from:p(0,-2),via,to:p(2,0)};
 const third:Projectile={unitId:'c',element:'light',from:p(1,-1),to:p(-1,1)};
 assert.deepEqual(projectilePosition(a,.25),p(-1,0));
 assert.deepEqual(projectilePosition(a,.5),via);
 assert.deepEqual(projectilePosition(a,.75),p(0,1));
 const all=findProjectileClashes([a,second,third],b.cells);
 assert.equal(all.length,1);
 assert.equal(all[0].flightFraction,.5);
 assert.equal(all[0].radius,2);
 assert.deepEqual(all[0].elements,['fire','water','light']);
 assert.deepEqual(findProjectileClashes([third,second,a],b.cells),all);
 assert.deepEqual(findProjectileClashes([a,{...second,to:a.to}],b.cells),[]);
 // Forward grazes the second leg exactly at the core radius. Reversing
 // the same line clears both legs, but still intersects a straight shot.
 const graze={...third,from:p(-2,1),to:p(0,1)};
 assert.equal(findProjectileClashes([a,graze],b.cells)[0].flightFraction,.75);
 const bypass={...third,from:graze.to,to:graze.from};
 assert.equal(findProjectileClashes([{...a,via:undefined},bypass],b.cells).length,1);
 assert.deepEqual(findProjectileClashes([a,bypass],b.cells),[]);
});
