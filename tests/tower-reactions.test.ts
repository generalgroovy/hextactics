import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {sharedControlledActorIds,createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {towerIntent,jointAim,comboOffer} from '../lib/tower-intent.ts';
import {comboAt,guardCover} from '../lib/tower-reactions.ts';
import {towerMoment} from '../lib/tower-guidance.ts';
import {targetImpactPreview} from '../lib/target-impact-v41.ts';
import {towerPreviewRules} from '../lib/tower-preview-v45.ts';
import {ELEMENT_ORDER,combinationFor} from '../lib/combinations-v16.ts';

const room=(id='oh_tipi')=>T.chooseTowerRoom(T.createTowerRun('FIRE',T.towerHeroStart(id)),'floor-1-0');
const shared=(ids=['oh_tipi','steezo'])=>createSharedTowerBattle(ids.map((id,seat)=>({seat,run:room(id)})));
const at={q:3,r:0},idle={orders:[]};
const water={unitId:'seat-0:hero',move:{q:-2,r:0},spellId:'water_jet',cast:at};
const fire={unitId:'seat-1:hero',move:{q:-2,r:1},spellId:'ember',cast:at};
const volley={orders:[water,fire]};
const hit=(s:A.SimState,id='enemy-0')=>s.lastResolution.find(e=>e.kind==='damage'&&e.unitId===id);
const combos=(s:A.SimState,id?:string)=>hit(s,id)?.breakdown?.sources.filter(b=>b.kind==='combo')??[];

test('all 15 pairs reward direct aim once, regardless of ingredient order or squad count',()=>{
 const tile={q:0,r:0};
 for(const a of ELEMENT_ORDER)for(const b of ELEMENT_ORDER){
  const one={spell:{element:a,damage:2},target:tile},two={spell:{element:b,damage:1},target:tile};
  assert.equal(comboAt(tile,[one,two]),a!==b?'together':undefined);
  assert.equal(comboAt(tile,[two,one,one,two]),comboAt(tile,[one,two]));
  assert.equal(comboAt({...tile,ttl:1,elements:[a]},[two]),a!==b?'ground':undefined);
  assert.equal(comboAt({...tile,elements:[a]},[two]),undefined);
  assert.equal(comboAt({...tile,ttl:1,elements:[a,b]},[one]),undefined);
  assert.equal(comboAt(tile,[one,{...two,target:at}]),undefined);
  assert.equal(comboAt(tile,[one,{...two,spell:{...two.spell,damage:0}}]),undefined);
  assert.equal(combinationFor([a,b]),combinationFor([b,a]));
 }
});

test('first cooperative volley forecasts Steam, Guard and one earned point, with no vote or extra Flux',()=>{
 const g=shared(),copy=JSON.stringify(g),[a,b]=g.units;
 const draft={orders:[{unitId:a.id,move:water.move},fire]};
 const offer=comboOffer(g,draft,a.id,A.towerOpeningIntent(g).orders)!;
 assert.equal(offer.effect.combo,'together');
 assert.equal(offer.effect.name,'Steam');
 assert.equal(offer.partner,b.id);
 assert.deepEqual(offer.at,at);
 assert.deepEqual(sharedControlledActorIds(g,0),[a.id]);
 assert.throws(()=>validateSharedTowerPlan(g,0,volley));
 const marks=towerIntent(g,volley);
 assert.equal(marks.marks.get('3,0')?.combo,'together');
 assert.equal(marks.clashes.length,0);
 const preview=targetImpactPreview({...g,rulesVersion:20} as unknown as Parameters<typeof targetImpactPreview>[0],0,volley,a.id,water.spellId,at,{rules:towerPreviewRules(g)});
 const target=preview!.targets.find(t=>t.id==='enemy-0')!;
 assert.equal(target.combo,'together');
 assert.deepEqual(target.damage,{min:4,max:5});
 const next=A.resolveRound(g,[volley,idle]);
 assert.equal(next.winner,0);
 assert.equal(hit(next)?.amount,target.damage.min);
 assert.deepEqual(combos(next),[{kind:'combo',amount:1}]);
 assert.equal(hit(next)?.breakdown?.prevented,5);
 assert.equal(next.units[0].flux,6);
 assert.equal(next.units[1].flux,6);
 assert.match(towerMoment(next,[a.id])!.effect,/Combo \+1/);
 assert.equal(JSON.stringify(g),copy);
 assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(next))),next);
 assert.deepEqual(A.resolveRound(g,[{orders:[fire,water]},idle]),next);
});

test('solo can prepare ground then add a second element before it fades, even across a reload',()=>{
 const g=A.createTowerBattle({...T.towerBattleConfig(room()),training:2});
 g.units[1].hp=8;
 const wet=A.restoreSimState(A.resolveRound(g,[{orders:[{...water,unitId:'hero'}]},idle]));
 const offer=comboOffer(wet,idle,'hero',[])!;
 assert.equal(offer.spellId,'ember');
 assert.equal(offer.effect.combo,'ground');
 assert.equal(offer.partner,undefined);
 const plan={orders:[{unitId:'hero',spellId:'ember',cast:at}]};
 const result=A.resolveRound(wet,[plan,idle]);
 assert.equal(combos(result).length,1);
 assert.ok(!comboOffer(result,idle,'hero',[]));
 let faded=wet;
 const duration=A.getCell(wet,at.q,at.r)!.ttl!;
 assert.equal(duration,3,'centre ground survives for three planning turns');
 for(let i=0;i<duration;i++)faded=A.resolveRound(faded,[idle,idle]);
 assert.equal(A.getCell(faded,at.q,at.r)?.ttl,undefined);
 assert.equal(combos(A.resolveRound(faded,[plan,idle])).length,0);
 const splash=A.resolveRound(wet,[{orders:[{...plan.orders[0],cast:{q:2,r:0}}]},idle]);
 assert.equal(A.getCell(splash,3,0)?.terrain,'steam');
 assert.equal(combos(splash).length,0);
});

test('crossing shots make a field instead of a hit, and a moving target can escape a combo',()=>{
 const g=shared();
 const counter={unitId:'enemy-0',spellId:'ember',cast:water.move};
 const crossing=A.resolveRound(g,[{orders:[water]},{orders:[counter]}]);
 assert.ok(crossing.lastResolution.some(e=>e.kind==='clash'&&e.terrain==='steam'));
 assert.ok(!hit(crossing));
 assert.equal(jointAim(g,{orders:[{unitId:water.unitId,move:water.move},fire]},water.unitId,'water_jet',[at],false,[counter]),undefined);
 const sidestep=A.resolveRound(g,[volley,{orders:[{unitId:'enemy-0',move:{q:2,r:0}}]}]);
 assert.equal(combos(sidestep).length,0);
 assert.equal(A.getCell(sidestep,at.q,at.r)?.terrain,'steam');
});

test('two Guards cannot stack, relay through an ally or grant a personal recovery bonus',()=>{
 const g=shared(['oh_tipi','steezo','oh_tipi']);
 const [a,b,c,enemy]=g.units;
 Object.assign(a,{q:2,r:0,flux:1});Object.assign(b,{q:1,r:0});Object.assign(c,{q:2,r:-1});
 const rival={orders:[{unitId:enemy.id,spellId:'ember',cast:{q:2,r:0}}]};
 const orders=[{unitId:a.id,strike:enemy.id},{unitId:b.id,guard:true},{unitId:c.id,guard:true}];
 const preview=towerIntent(g,{orders});
 assert.equal(preview.covered.get(a.id)?.id,b.id);
 const next=A.resolveRound(g,[{orders},rival]);
 assert.equal(hit(next,a.id)?.amount,3);
 assert.equal(next.units[0].flux,3);
 assert.equal(next.lastResolution.filter(e=>e.kind==='guard'&&e.amount).length,1);
 assert.deepEqual(A.restoreSimState(next),next);
 const self=A.resolveRound(g,[idle,rival]);
 assert.equal(hit(self,a.id)?.amount,3);
 const uncovered=structuredClone(g);
 Object.assign(uncovered.units[1],{q:-3,r:0});Object.assign(uncovered.units[2],{q:-3,r:1});
 assert.equal(hit(A.resolveRound(uncovered,[{orders},rival]),a.id)?.amount,4);
 const chain=guardCover([a,b,{...c,q:0,r:0},enemy],new Set([a.id]));
 assert.ok(chain.has(b.id)&&!chain.has(c.id)&&!chain.has(enemy.id));
});

test('a late Guard can reach an ally after moving, and friendly fire cannot earn a combo',()=>{
 const g=shared(),[a,b,e]=g.units;
 Object.assign(a,{q:2,r:0});Object.assign(b,{q:0,r:0});
 const orders=[{unitId:a.id,strike:e.id},{unitId:b.id,move:{q:1,r:0},guard:true}];
 const intent=towerIntent(g,{orders});
 assert.equal(intent.covered.get(a.id)?.id,b.id);
 const next=A.resolveRound(g,[{orders},{orders:[{unitId:e.id,spellId:'ember',cast:{q:2,r:0}}]}]);
 assert.equal(hit(next,a.id)?.amount,3);
 const together=A.resolveRound(g,[{orders:[{unitId:a.id,spellId:'water_jet',cast:{q:2,r:0}},{unitId:b.id,spellId:'ember',cast:{q:2,r:0}}]},idle]);
 assert.equal(combos(together,a.id).length,0);
});

test('spell damage now agrees with its preview even on a melee critical seed',()=>{
 const g=shared();
 for(let i=0;i<1000&&!A.criticalHit(g,water.unitId,'enemy-0');i++)g.mapId='arena:2:TOWER-CRIT'+i;
 assert.ok(A.criticalHit(g,water.unitId,'enemy-0'));
 const actual=A.resolveRound(g,[{orders:[water]},idle]),expected=A.resolveRound(g,[{orders:[water]},idle],{preview:true});
 assert.equal(hit(actual)?.amount,hit(expected)?.amount);
 assert.equal(hit(actual)?.critical,undefined);
});
