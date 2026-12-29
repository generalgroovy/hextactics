import test from 'node:test';
import assert from 'node:assert/strict';
import {createTowerBattle,getCell,validatePlan} from '../lib/tactics-v22.ts';
import {projectPlan,type PlanOptions} from '../lib/plan-trace.ts';
import {towerChampion} from '../lib/tower-v23.ts';
import {secondLook} from '../lib/tower-second-look.ts';

function scene(allies=['oh_tipi'],foes=['steezo'],spots=[[-2,0],[2,0]]){
 const g=createTowerBattle({id:'volley',mapId:'RING',fixed:true,variation:1,formation:1,
   allies:allies.map((h,i)=>towerChampion(h,'a'+i)),enemies:foes.map((h,i)=>towerChampion(h,'b'+i)),learnedSpells:[]});
 g.cells=g.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 g.units.forEach((unit,i)=>{[unit.q,unit.r]=spots[i];unit.statuses={}});
 return g;
}
const own={unitId:'a0',cast:{q:2,r:-1},spellId:'water_jet'};
const shot={orders:[own],owned:['a0']};

test('centre the splash with the same move, cost and legal shot. Preview is private and reversible',()=>{
 const g=scene();
 g.units[0].q=-3;
 const input={...shot,orders:[{...own,move:{q:-2,r:0}}]};
 validatePlan(g,0,{orders:input.orders});
 const base=projectPlan(g,input),snapshot=JSON.stringify([g,input,base]);
 const alt=secondLook(g,input,base,'a0')!;
 assert.deepEqual([alt.kind,alt.who,alt.before,alt.after,alt.tile],['center','Steezo',5,4,'L10']);
 assert.equal(alt.view.trial,'a0');
 assert.deepEqual(alt.view.orders,[{...input.orders[0],cast:{q:2,r:0}}]);
 validatePlan(g,0,{orders:alt.view.orders});
 assert.equal(alt.view.after.units[0].stamina,base.after.units[0].stamina);
 assert.equal(alt.view.after.units[0].flux,base.after.units[0].flux);
 assert.equal(JSON.stringify([g,input,base]),snapshot);
});

test('lead a revealed move only. No implicit report or duplicate offer',()=>{
 const g=scene(),aim={...own,cast:{q:2,r:0}};
 const input={owned:shot.owned,orders:[aim]};
 const reveal={...input,partial:true,revealed:[{unitId:'b0',move:{q:2,r:1}}]};
 const view=projectPlan(g,reveal);
 const alt=secondLook(g,reveal,view,'a0')!;
 assert.deepEqual([alt.kind,alt.targetId,alt.before,alt.after,alt.at],['lead','b0',5,4,{q:2,r:1}]);
 assert.ok(alt.view.uncertain);
 assert.equal(secondLook(g,input,projectPlan(g,input),'a0'),undefined);
 const done={...reveal,orders:alt.view.orders};
 assert.equal(secondLook(g,done,projectPlan(g,done),'a0'),undefined);
});

test('a scouted three-hex move can turn a complete miss into a centred hit',()=>{
 const g=scene(['oh_tipi'],['steezo'],[[-2,0],[2,-3]]);
 const options={owned:['a0'],orders:[{...own,cast:{q:2,r:-3}}],revealed:[{unitId:'b0',move:{q:2,r:0}}]};
 validatePlan(g,0,{orders:options.orders});
 validatePlan(g,1,{orders:options.revealed});
 const alt=secondLook(g,options,projectPlan(g,options),'a0')!;
 assert.deepEqual([alt.kind,alt.before,alt.after,alt.at],['lead',8,4,{q:2,r:0}]);
});

test('two hits still defeat the first rival while the third caster switches to a free target',()=>{
 const g=scene(['steezo','steezo','steezo'],['oh_tipi','ha_rekt'],[[0,4],[-4,0],[4,-4],[0,0],[3,-1]]);
 const orders=g.units.slice(0,3).map(u=>({unitId:u.id,cast:{q:0,r:0},spellId:'ember'}));
 const input={orders,owned:['a2']},base=projectPlan(g,input);
 assert.equal(base.cards[0].warning,'Effects only');
 const alt=secondLook(g,input,base,'a2')!;
 assert.deepEqual([alt.kind,alt.before,alt.after,alt.targetId],['split',8,3,'b1']);
 assert.equal(base.life.b0.after,0);
 assert.equal(alt.view.life.b0.after,0);
 assert.deepEqual(alt.view.orders.slice(0,2),orders.slice(0,2));
 validatePlan(g,0,{orders:alt.view.orders});
});

test('a redundant heal rescues a separate ally without reducing the original heal',()=>{
 const g=scene(['oll_i','haara','steezo'],['oh_tipi'],[[-3,0],[-1,0],[1,0],[4,-1]]);
 g.units[2].hp=1;g.units[0].hp=1;
 const cast={q:1,r:0},input={orders:[{unitId:'a0',spellId:'mend',cast},{unitId:'a1',spellId:'radiant_bolt',cast}],owned:['a1']};
 const base=projectPlan(g,input),alt=secondLook(g,input,base,'a1')!;
 assert.deepEqual([alt.kind,alt.before,alt.after,alt.targetId],['heal',1,3,'a0']);
 assert.equal(alt.view.life.a2.after,base.life.a2.after);
 validatePlan(g,0,{orders:alt.view.orders});
});

test('skip shots which expose allies, lose an existing reaction, lose another hit or cannot reach the centre',()=>{
 const unsafe=scene(['oh_tipi','steezo'],['steezo'],[[-2,0],[2,2],[2,0]]);
 const field=scene();
 Object.assign(getCell(field,2,-3)!,{terrain:'fire',ttl:2,elements:['fire']});
 assert.ok(projectPlan(field,shot).trace.contacts.some(c=>c.id==='steam'));
 const others=scene(['oh_tipi'],['steezo','ha_rekt'],[[-2,0],[2,0],[2,-3]]);
 for(const g of [unsafe,field,others]){
  const base=projectPlan(g,shot);
  assert.equal(secondLook(g,shot,base,'a0'),undefined);
 }
 const far=scene(['oh_tipi'],['steezo'],[[-3,0],[3,0]]);
 assert.equal(secondLook(far,shot,projectPlan(far,shot),'a0'),undefined);
});

test('only an owned committed draft can be reconsidered. Never replace an interception',()=>{
 const g=scene(),base=projectPlan(g,shot);
 assert.equal(secondLook(g,{...shot,owned:[]},base,'a0'),undefined);
 assert.equal(secondLook(g,shot,{...base,trial:'a0'},'a0'),undefined);
 const locked={...base,cards:base.cards.map(c=>({...c,ready:true}))};
 assert.equal(secondLook(g,shot,locked,'a0'),undefined);
 const clash:PlanOptions={orders:[{...own,cast:{q:2,r:0}}],owned:['a0'],
  revealed:[{unitId:'b0',spellId:'ember',cast:{q:-2,r:0}}]};
 const contact=projectPlan(g,clash);
 assert.ok(contact.cards[0].actor.meeting);
 assert.equal(secondLook(g,clash,contact,'a0'),undefined);
});
