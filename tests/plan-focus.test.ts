import test from 'node:test';
import assert from 'node:assert/strict';
import {createTowerBattle,getCell,legalMoveCosts,legalMoves,movementAP,validatePlan,type TowerController} from '../lib/tactics-v22.ts';
import {projectPlan,focusPlan,mixKey} from '../lib/plan-trace.ts';
import {towerChampion} from '../lib/tower-v23.ts';
import {openCastingLane} from '../lib/tower-alternative.ts';

// A solo Water Jet in one corner. Four distant allies make Steam and
// each take two HP of recoil. Both shots and all five orders are legal.
function scene(){
 const g=createTowerBattle({id:'spread',mapId:'RING',fixed:true,variation:1,formation:1,mode:'coop',
   allies:Array.from({length:5},(_,i)=>towerChampion(i===2?'steezo':'oh_tipi','a'+i)),
   enemies:[towerChampion('steezo','b0'),towerChampion('wa_bidi','b1')],learnedSpells:[],
   controllers:Object.fromEntries(Array.from({length:5},(_,i)=>['a'+i,i as TowerController]))});
 g.cells=g.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 const spots=[[-2,4],[-2,-4],[-2,-3],[-1,-4],[-1,-3],[2,4],[2,-4]];
 g.units.forEach((unit,i)=>{[unit.q,unit.r]=spots[i]});
 return g;
}
const own={unitId:'a0',cast:{q:2,r:4},spellId:'water_jet'};
const orders=[own,...['water_jet','ember','water_jet','water_jet'].map((spellId,i)=>({unitId:'a'+(i+1),cast:{q:2,r:-4},spellId}))];

test('a remote combo cannot replace my aim, clock, damage or forecast area',()=>{
 const g=scene();
 validatePlan(g,0,{orders});
 const view=projectPlan(g,{orders,owned:['a0']});
 const mine=focusPlan(view,'a0');
 assert.equal(mine.focus,'a0');
 assert.equal(mine.contact,undefined);
 assert.equal(mine.combo,false);
 assert.equal(mine.time,'1–3 turns');
 assert.equal(mine.card?.actor.field?.id,'water');
 assert.equal(mine.impact[0].id,'b0');
 assert.equal(mine.impact[0].after,4);
 assert.equal(mine.impact.filter(a=>a.side==='ally'&&a.before>a.after).length,4);
 assert.ok(mine.cells.every(p=>p.r>0));
 const team=focusPlan(view,'a0','a1');
 assert.equal(team.contact?.id,'steam');
 assert.ok(team.combo);
 assert.equal(team.impact[0].id,'b1');
 assert.equal(focusPlan(view,'a0',undefined,mixKey(team.contact!)).contact,team.contact);
 assert.equal(focusPlan(view,'a0',undefined,undefined,orders[1].cast).contact,team.contact);
 const trial=projectPlan(g,{orders,owned:['a0'],trial:'a0'});
 assert.equal(focusPlan(trial,'a0',undefined,undefined,orders[1].cast).focus,'a0');
 const waiting=projectPlan(g,{orders:orders.slice(1),owned:['a0']});
 assert.equal(focusPlan(waiting,'a0').contact?.id,'steam');
});

test('visible crowd warnings match the full board without evaluating unrelated cells',()=>{
 const g=scene(),view=projectPlan(g,{orders,owned:['a1']});
 const all=focusPlan(view,'a1').crowdedTiles;
 const targets=legalMoves(g,'a1');
 assert.ok(all.size);
 const subset=focusPlan(view,'a1',undefined,undefined,null,targets);
 const visible=targets.map(p=>p.q+','+p.r).filter(k=>all.has(k));
 assert.ok(visible.length);
 assert.deepEqual([...subset.crowdedTiles],visible);
 assert.equal(focusPlan(view,'a1',undefined,undefined,null,[]).crowdedTiles.size,0);
});

test('one movement search returns the same price as an individual path over ice, water and a ledge',()=>{
 const g=scene(),actor=g.units[0];
 for(const q of [-1,0,1])Object.assign(getCell(g,q,4)!,{terrain:'water',ttl:2,elements:['water'],ice:true});
 getCell(g,-2,3)!.height=1;
 Object.assign(getCell(g,-3,4)!,{terrain:'water',ttl:2,elements:['water']});
 const moves=legalMoveCosts(g,actor.id);
 assert.deepEqual(moves.map(m=>m.cell),legalMoves(g,actor.id));
 assert.equal(moves.find(m=>m.cell.q===1&&m.cell.r===4)?.ap,1);
 assert.ok(moves.some(m=>m.cell.height===1));
 assert.ok(moves.some(m=>m.cell.terrain==='water'&&!m.cell.ice));
 for(const {cell,ap} of moves)assert.equal(ap,movementAP(g,actor,cell));
 actor.stamina=1;
 assert.deepEqual(legalMoveCosts(g,actor.id),moves.filter(m=>m.ap<=1));
 actor.stamina=0;
 assert.deepEqual(legalMoveCosts(g,actor.id),[]);
 actor.stamina=4;
 actor.statuses.rooted={turns:1,power:1};
 assert.deepEqual(legalMoveCosts(g,actor.id),[]);
});

test('the first open lane keeps the same target and respects the action budget',()=>{
 const g=scene(),input={orders,owned:['a1']};
 const lane=openCastingLane(g,input,projectPlan(g,input),'a1');
 assert.deepEqual(lane?.move,{q:-3,r:-4});
 assert.equal(lane?.ap,1);
 g.units[1].stamina=2;
 assert.equal(openCastingLane(g,input,projectPlan(g,input),'a1'),undefined);
});
