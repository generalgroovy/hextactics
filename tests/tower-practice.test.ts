import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {traceTurn} from '../lib/turn-trace.ts';
import {guardPair,hintLevel,learnTurn,practiceTicket,readPractice,type Practice,type Skill} from '../lib/tower-practice.ts';

const start=(id:string)=>T.chooseTowerRoom(T.createTowerRun('FIRE',T.towerHeroStart(id)),'floor-1-0');
const opening=()=>T.createTowerSession(start('oh_tipi')).battle!;
const shared=(second='steezo')=>createSharedTowerBattle([{seat:0,run:start('oh_tipi')},{seat:1,run:start(second)}]);
const water={unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast:{q:3,r:0}};
const enemy={unitId:'enemy-0',guard:true};
function turn(before:A.SimState,mine:A.Order[],rivals=[enemy] as A.Order[],ids=['hero']){
 const after=A.resolveRound(before,[{orders:mine},{orders:rivals}]);
 const trace=traceTurn(before,after,ids);
 return (profile:Practice=readPractice(),asked:Skill[]=[],owned=ids)=>
  learnTurn(profile,practiceTicket(before,owned,new Set(asked)),before,after,trace);
}
test('only small known device preferences survive malformed or stale input',()=>{
 for(const raw of [null,'','false','null','[','{"mode":"never","scores":{"center":10,"seat":1,"dodge":"2"}}']){
  assert.deepEqual(readPractice(raw),{mode:'auto',scores:{}});
 }
 const p=readPractice('{"mode":"request","scores":{"center":1,"intercept":2,"name":1}}');
 assert.deepEqual(p,{mode:'request',scores:{center:1,intercept:2}});
 assert.equal(hintLevel(p,'approach'),2);
 assert.equal(hintLevel({...p,mode:'always'},'intercept'),0);
 assert.equal(hintLevel({...p,mode:'auto'},'center'),1);
});
test('an example becomes a clue, then an independent hit earns on-request help. A new skill starts fresh',()=>{
 const play=turn(opening(),[water]);
 const clue=play();
 assert.deepEqual(clue.scores,{approach:1,center:1});
 const more=play(clue,['center']);
 assert.deepEqual(more.scores,{approach:2,center:1});
 const quiet=play(more);
 assert.equal(hintLevel(quiet,'center'),2);
 assert.equal(hintLevel(quiet,'lead'),0);
 assert.equal(play(quiet),quiet);
 assert.equal(hintLevel(clue,'approach'),1,'no mutation');
 assert.deepEqual(turn(opening(),[{...water,cast:{q:2,r:0}}])().scores,{},'splash is not a centre hit');
});
test('no credit for another seat, spectators, old replays or resumed saves',()=>{
 const g=opening(),after=A.resolveRound(g,[{orders:[water]},{orders:[enemy]}]);
 const p=readPractice(),trace=traceTurn(g,after,['hero']);
 for(const ticket of [practiceTicket(g,[],new Set()),practiceTicket({...g,version:g.version+1},['hero'],new Set()),
  practiceTicket({...g,tower:{...g.tower,id:'another'}},['hero'],new Set())]){
  assert.equal(learnTurn(p,ticket,g,after,trace),p);
 }
 assert.equal(learnTurn(p,practiceTicket(g,['hero'],new Set()),g,g,trace),p);
 assert.equal(learnTurn(p,practiceTicket(g,['hero'],new Set()),g,after,traceTurn(g,after,[])),p);
});
test('a direct hit on a moving rival teaches leading. An actual dodge restores the clue',()=>{
 const g=opening(),walk={...enemy,move:{q:2,r:0}};
 const hit=turn(g,[{...water,cast:walk.move}],[walk]);
 const p=hit(hit());
 assert.equal(p.scores.lead,2);
 const miss=turn(g,[water],[{...enemy,move:{q:-1,r:2}}]);
 assert.deepEqual(miss(p).scores,{lead:1,center:2,approach:2});
 assert.equal(miss(miss(p)).scores.lead,undefined);
 assert.equal(turn(g,[water],[walk])(p),p,'a splash does not count as a miss');
});
test('moving out of danger and stopping a projectile are learned separately',()=>{
 const game=opening();
 game.round=2;
 game.units.forEach((unit,i)=>{unit.q=i?1:-1;unit.r=0});
 game.cells=game.cells.map(c=>({...c,biome:'plain',height:0}));
 const shot={unitId:'enemy-0',cast:{q:-1,r:0},spellId:'ember'};
 const stop=turn(game,[{unitId:'hero',cast:{q:1,r:0},spellId:'water_jet'}],[shot]);
 assert.deepEqual(stop().scores,{intercept:1});
 const unsafe=A.spellArea(game,shot.unitId,shot.spellId,shot.cast);
 const step=A.legalMoves(game,'hero').find(c=>!unsafe.some(t=>t.q===c.q&&t.r===c.r))!;
 const evade=turn(game,[{unitId:'hero',move:{q:step.q,r:step.r},guard:true}],[shot]);
 assert.deepEqual(evade(stop()).scores,{intercept:1,dodge:1});
});
test('a Guard prompt needs two distinct casters and different attacks. Combo credit requires contributing',()=>{
 const g=shared(),[a,b,foe]=g.units;
 assert.ok(guardPair(g,foe));
 assert.ok(!guardPair(opening(),foe));
 assert.ok(!guardPair(shared('oh_tipi'),foe));
 const mine=[{...water,unitId:a.id},{unitId:b.id,spellId:'ember',cast:water.cast,move:{q:-2,r:1}}];
 const play=turn(g,mine,[],[a.id,b.id]);
 assert.deepEqual(play().scores,{approach:1,center:1,pair:1},'one credit per skill per turn');
 assert.deepEqual(play(readPractice(),[],[a.id]).scores,{approach:1,center:1,pair:1});
 assert.deepEqual(play(readPractice(),[],['observer']).scores,{});
 b.flux=0;b.stamina=0;
 assert.ok(!guardPair(g,foe));
});
test('a crowded caster regains a clue. Leaving the cluster to cast earns it back',()=>{
 const ids=['oh_tipi','steezo','oh_tipi','steezo'];
 const g=A.createTowerBattle({id:'spread',mapId:'RING',fixed:true,variation:1,formation:1,mode:'coop',
  allies:ids.map((id,i)=>T.towerChampion(id,'a'+i)),enemies:[T.towerChampion('steezo','b')],learnedSpells:[],
  controllers:{a0:0,a1:1,a2:2,a3:3}});
 g.cells=g.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 const spots=[[-2,0],[-3,1],[-3,0],[-2,-1],[2,0]];
 g.units.forEach((u,i)=>{[u.q,u.r]=spots[i]});
 const shot={unitId:'a0',cast:{q:2,r:0},spellId:'water_jet'},right=[{unitId:'b',guard:true}];
 const pressed=turn(g,[shot],right,['a0']);
 const p=pressed({mode:'auto',scores:{lane:2}});
 assert.equal(p.scores.lane,1);
 const clear=turn(g,[{...shot,move:{q:-1,r:1}}],right,['a0']);
 assert.equal(clear(p).scores.lane,2);
});
