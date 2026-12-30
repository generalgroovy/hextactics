import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {towerDecision} from '../lib/tower-decision.ts';
import {groundPlay,groundResult} from '../lib/tower-ground-play.ts';
import {practiceTicket,learnTurn,readPractice} from '../lib/tower-practice.ts';
import {projectPlan,type PlanOptions} from '../lib/plan-trace.ts';
import {traceTurn} from '../lib/turn-trace.ts';

function scene(id='oh_tipi',friend=false){
 const g=A.createTowerBattle({id:'slope',mapId:'RING',fixed:true,variation:1,formation:1,stage:7,
  mode:friend?'coop':'solo',allies:[T.towerChampion(id,'a'),...(friend?[T.towerChampion('steezo','c')]:[])],
  enemies:[T.towerChampion('steezo','b')],learnedSpells:[],controllers:friend?{a:0,c:1}:{a:0}});
 g.cells=g.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 for(const u of g.units){
  u.q=u.id==='a'?-2:u.id==='c'?-1:1;
  u.r=u.id==='c'?1:0;
  u.hp-=3;
 }
 return g;
}
const plan:PlanOptions={orders:[],owned:['a']};
function paint(g:A.SimState,q:number,element:A.Element){
 const c=A.getCell(g,q,0)!;
 Object.assign(c,A.previewField(c,[element]));
}
function play(g:A.SimState,spell?:string,options=plan){
 const me=g.units.find(a=>a.id==='a')!;
 const {targets}=towerDecision(g,me,options.orders.find(o=>o.unitId==='a'),spell?'cast':'move',spell,false,true);
 return groundPlay(g,'a',options,targets,spell);
}
test('Earth is free even at zero AP, never promised through Wither or at full health',()=>{
 const g=scene(),me=g.units[0];
 paint(g,-2,'earth');me.stamina=0;
 const frozen=structuredClone(g);
 const offer=play(g)!;
 assert.equal(offer.kind,'brace');
 assert.equal(offer.ap,0);
 assert.deepEqual(offer.order,{unitId:'a',guard:true});
 assert.deepEqual(g,frozen);
 me.statuses.wither={turns:1,power:1};
 assert.equal(play(g),undefined);
 delete me.statuses.wither;me.hp=me.maxHp;
 assert.equal(play(g),undefined);
});
test('Water and Light require the right condition, a real landing and room for the teammate',()=>{
 for(const [element,status,skill] of [['water','wet','flow'],['light','chilled','relief']] as const){
  const g=scene('oh_tipi',true);
  paint(g,-1,element);
  assert.equal(play(g),undefined);
  g.units[0].statuses[status]={turns:1,power:1};
  const offer=play(g)!;
  assert.equal(offer.kind,skill);assert.deepEqual(offer.order,{unitId:'a',move:{q:-1,r:0}});
  assert.equal(offer.ap,A.movementAP(g,g.units[0],offer.order.move));
  assert.equal(play(g,undefined,{...plan,orders:[{unitId:'c',move:offer.order.move}]}),undefined);
  assert.equal(play(g,undefined,{...plan,ready:[0]}),undefined);
  assert.equal(play(g,undefined,{...plan,owned:['c']}),undefined);
  assert.equal(play(g,undefined,{...plan,orders:[{unitId:'a',guard:true}]}),undefined);
  assert.equal(play(g,undefined,{...plan,revealed:[{unitId:'b',guard:true}]}),undefined);
 }
});
test('Push and Pull suggest only actual impacts. Guard can counter them',()=>{
 for(const [id,spell,wall] of [['wa_bidi','gust',true],['oh_tipi','undertow',false]] as const){
  const g=scene(id);
  assert.equal(play(g,spell),undefined);
  if(wall)A.getCell(g,2,0)!.biome='ruins';else paint(g,0,'fire');
  const offer=play(g,spell)!;
  assert.equal(offer.kind,'shove');assert.match(offer.label,wall?/Push.*Wall/:/Pull.*Embers/);
  const forecast=projectPlan(g,{...plan,orders:[offer.order]});
  assert.equal(groundResult(forecast.after,forecast.trace,forecast.trace.actors.find(a=>a.id==='a')!)?.kind,'shove');
  const after=A.resolveRound(g,[{orders:[offer.order]},{orders:[{unitId:'b',guard:true}]}]);
  const trace=traceTurn(g,after,['a']);
  assert.equal(groundResult(after,trace,trace.actors.find(a=>a.id==='a')!),undefined);
  paint(g,1,'fire');
  assert.equal(play(g,spell),undefined,'a hazard they already take is not extra damage');
  g.units[0].stamina=0;
  assert.equal(play(g,spell),undefined);
 }
});
test('hint fades after the owner gets the field benefit and then repeats it independently',()=>{
 const g=scene();
 paint(g,-2,'earth');
 const order=play(g)!.order;
 const after=A.resolveRound(g,[{orders:[order]},{orders:[{unitId:'b',guard:true}]}]);
 const trace=traceTurn(g,after,['a']);
 const ticket=practiceTicket(g,['a'],new Set());
 const first=learnTurn(readPractice(),ticket,g,after,trace);
 assert.equal(first.scores.brace,1);
 assert.equal(learnTurn(first,practiceTicket(g,[],new Set()),g,after,trace),first);
 assert.equal(learnTurn(first,practiceTicket(g,['a'],new Set(['brace'])),g,after,trace),first);
 assert.equal(learnTurn(first,ticket,g,after,trace).scores.brace,2);
 delete g.tower.stage;g.tower.training=2;
 assert.equal(play(g),undefined);
});
