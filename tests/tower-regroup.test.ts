import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {projectPlan} from '../lib/plan-trace.ts';
import {canRegroup,splitLastFloor,secondClue} from '../lib/tower-regroup.ts';
import {scoutFactsForRoom} from '../lib/tower-scouting-state.ts';
import {canonicalBuild} from '../lib/character-creation-v17.ts';

function cleared(...ids:number[]){
 const run=T.createTowerRun('FIRE',T.towerHeroStart());
 for(const i of ids){
  const room=T.towerFloorRooms(run)[i];
  run.history.push(room);run.floor++;
 }
 return run;
}
test('only completed separate doors count. Passing through a shared service retains the opening read',()=>{
 const a=cleared(0,0),b=cleared(0,1);
 assert.ok(splitLastFloor(a,b));assert.ok(canRegroup(a,b));
 assert.ok(!canRegroup(a,a)&&!canRegroup(a,{...b,seed:'TWO'})&&!canRegroup(a,{...b,variation:undefined}));
 const c=cleared(0,0,1),d=cleared(0,1,1);
 assert.ok(!splitLastFloor(c,d)&&canRegroup(c,d));
 assert.ok(!canRegroup(cleared(0,0,1,1),cleared(0,1,1,1)));
 assert.ok(!canRegroup(a,c));assert.ok(!canRegroup(cleared(0),cleared(0)));
 assert.ok(canRegroup(cleared(0,0,0),cleared(0,0,1)));
});
test('second clue is another public fact from exactly that room. Services stay single',()=>{
 const run=cleared(0,0,0);
 for(const room of T.towerRoomChoices(run)){
  const facts=scoutFactsForRoom(run,room);
  for(const first of facts){
   const extra=secondClue(run,first)!;
   assert.ok(extra&&extra.id!==first.id&&extra.roomId===first.roomId&&facts.some(f=>f.id===extra.id));
   assert.ok(!secondClue(run,{...first,id:'unknown'}));
  }
 }
 const service=cleared(0,0),first=scoutFactsForRoom(service,T.towerRoomChoices(service)[0])[0];
 assert.equal(secondClue(service,first),undefined);
});

function ring(){
 const actor=(id:string,championId:string)=>{
  const {affinities,loadout}=canonicalBuild(championId);
  return {id,championId,affinities,loadout,hp:8};
 };
 const b=A.createTowerBattle({id:'volley',mapId:'RING',fixed:true,variation:1,
  allies:[actor('a','steezo'),actor('b','steezo'),actor('c','steezo')],enemies:[actor('foe','oh_tipi')],learnedSpells:[]});
 b.cells=b.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 const origins=[[0,4],[-4,0],[4,-4],[0,0]];
 b.units.forEach((unit,i)=>Object.assign(unit,{q:origins[i][0],r:origins[i][1]}));
 const orders=b.units.slice(0,3).map(u=>({unitId:u.id,cast:{q:0,r:0},spellId:'ember'}));
 return {b,orders};
}
test('only the two strongest opposing hits count per fighter and all fields still land, independent of order',()=>{
 const {b,orders}=ring();
 const victim=(s:A.SimState)=>s.lastResolution.find(e=>e.unitId==='foe'&&e.kind==='damage')!;
 const after=A.resolveRound(b,[A.validatePlan(b,0,{orders}),{orders:[]}]);
 const event=victim(after);
 assert.deepEqual(event.breakdown!.effectsOnly,['c']);
 assert.equal(event.breakdown!.sources.filter(s=>s.kind==='spell').length,2);
 assert.equal(event.amount,victim(A.resolveRound(b,[{orders:orders.slice(0,2)},{orders:[]}])).amount);
 assert.equal(after.lastResolution.filter(e=>e.kind==='cast').length,3);
 assert.ok(after.cells.some(c=>c.terrain==='fire'));
 const view=projectPlan(b,{orders:[...orders].reverse(),owned:['a','b','c'],revealed:[{unitId:'foe',guard:true}]});
 assert.deepEqual(victim(view.after).breakdown,event.breakdown);
 assert.equal(view.cards.find(c=>c.actor.id==='c')!.warning,'Effects only');
 assert.equal(view.cards.filter(c=>c.warning).length,1);
 const legacy=structuredClone(b);delete legacy.tower.variation;
 const original=victim(A.resolveRound(legacy,[{orders},{orders:[]}]));
 assert.ok(original.amount!>event.amount!&&!original.breakdown?.effectsOnly);
});
test('a weaker off-centre shot keeps its element and cannot suppress a stronger later hit',()=>{
 const {b,orders}=ring();orders[0].cast={q:0,r:1};
 const heavy=A.resolveRound(b,[{orders},{orders:[]}]);
 assert.deepEqual(heavy.lastResolution.find(e=>e.unitId==='foe'&&e.kind==='damage')?.breakdown?.effectsOnly,['a']);
 assert.ok(heavy.cells.some(c=>c.q===0&&c.r===3&&c.terrain==='fire'));
});
