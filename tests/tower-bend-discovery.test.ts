import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../lib/tactics-v22.ts';
import {towerChampion} from '../lib/tower-v23.ts';
import {bendExample} from '../lib/tower-bend.ts';
import {orderAfterMove} from '../lib/tower-decision.ts';
import {scoutPlay,readScouts,scoutReports} from '../lib/tower-battle-scout.ts';
import {learnTurn,practiceTicket,readPractice} from '../lib/tower-practice.ts';
import {traceTurn} from '../lib/turn-trace.ts';
const p=(q:number,r:number)=>({q,r});
function scene(){
 const b=A.createTowerBattle({id:'Bend',mapId:'RING',fixed:true,variation:1,formation:1,stage:7,routes:1,mode:'coop',
  allies:[towerChampion('oh_tipi','a'),towerChampion('steezo','b')],enemies:[towerChampion('steezo','c')],
  learnedSpells:[],controllers:{a:0,b:1}});
 const [a,g,e]=b.units;
 Object.assign(a,p(0,2));Object.assign(g,p(-2,0));Object.assign(e,p(2,0));
 return b;
}

test('a teammate off the line can bend to save another player, only on a real read',()=>{
 const b=scene(),cast={unitId:'c',spellId:'ember',cast:p(-2,0)};
 const play=scoutPlay(b,'a',[],[{seat:1,order:cast}],'water_jet')!;
 assert.equal(play.kind,'intercept');assert.equal(play.ap,3);
 assert.deepEqual(play.order.via,p(0,0));
 const direct=A.resolveRound(b,[{orders:[]},{orders:[cast]}]);
 const stopped=A.resolveRound(b,[{orders:[play.order]},{orders:[cast]}]);
 assert.ok(stopped.units[1].hp>direct.units[1].hp);
 assert.ok(stopped.lastResolution.some(e=>e.kind==='clash'));
 assert.ok(!scoutPlay(b,'a',[],[{seat:1,mode:'aim',target:cast.cast,order:{unitId:'c'}}],'water_jet'));
});

test('only full reports reveal a hostile turn and both legs',()=>{
 const b=scene(),plan={orders:[{unitId:'c',spellId:'ember',cast:p(-2,0),via:p(0,1)}]};
 A.validatePlan(b,1,plan);
 for(const mode of ['spell','aim','move','full'] as const){
  const s=A.scoutEnemy(b,'a','c',{orders:[]},mode);
  const reports=scoutReports(s,plan);
  const read=readScouts(s,reports,[]);
  assert.equal(!!reports[0].order.via,mode==='full');
  assert.equal(read.rays.length,mode==='full'?2:0);
  if(mode==='full')assert.deepEqual(read.rays[0].to,plan.orders[0].via);
 }
});

test('lesson is ephemeral, updates on Guard withdrawal and belongs to the caster',()=>{
 const b=scene(),a=b.units[0];
 Object.assign(a,p(-3,0));Object.assign(b.units[1],p(-1,1));
 const guard={unitId:'b',guard:true};
 const corners=A.bendPoints(b,a.id,undefined,'water_jet');
 const hint=(orders:A.Order[])=>bendExample(b,a,undefined,'water_jet',corners,orders);
 assert.equal(hint([]),undefined);
 const example=hint([guard])!;
 assert.equal(example.relayId,'b');assert.equal(example.field.id,'steam');
 const plan={unitId:'a',spellId:'water_jet',cast:p(2,0),via:example.via};
 assert.deepEqual(orderAfterMove(b,a,plan),plan);
 assert.equal(orderAfterMove(b,a,plan,p(-4,0)).cast,undefined);
 const after=A.resolveRound(b,[{orders:[plan,guard]},{orders:[]}]);
 const observed=(id:string)=>learnTurn(readPractice(),practiceTicket(b,[id],new Set()),b,after,traceTurn(b,after,[id]));
 assert.equal(observed('a').scores.bend,1);
 assert.equal(observed('b').scores.bend,undefined);
});
