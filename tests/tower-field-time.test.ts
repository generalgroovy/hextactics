import test from 'node:test';
import assert from 'node:assert/strict';
import {landingPreview} from '../lib/tower-decision.ts';
import {getSpell} from '../lib/spells-v20.ts';
import {chooseTowerRoom,createTowerRun,towerBattleConfig,towerHeroStart,victoryHp} from '../lib/tower-v23.ts';
import {chooseAIPlan,createTowerBattle,previewField,restoreSimState,towerHealingTax,resolveRound} from '../lib/tactics-v22.ts';
import {hazardHits,stayingValue,followThrough} from '../lib/tower-field-time.ts';
import {combinationById} from '../lib/combinations-v16.ts';
function fixture(){
 const run=chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0');
 const {training,...config}=towerBattleConfig(run);
 const state=createTowerBattle(config);
 const enemy=state.units.find(u=>u.owner===1)!;
 const hero=state.units[0];
 for(const c of state.cells){
  c.biome='plain';c.terrain='plain';c.height=0;c.well=false;
  delete c.ttl;delete c.elements;delete c.reactions;delete c.ice;delete c.barrier;
 }
 for(const u of state.units)if(u!==hero&&u!==enemy)u.hp=0;
 Object.assign(hero,{q:3,r:0});
 Object.assign(enemy,{q:0,r:0,hp:3,flux:0,loadout:[],cooldowns:{}});
 const cell=(q:number,r:number)=>state.cells.find(c=>c.q===q&&c.r===r)!;
 return {state,enemy,hero,cell};
}
function crossroad(first:number,second:number){
 const {state,enemy,cell}=fixture();
 const a=cell(1,-1),b=cell(0,1),start=cell(0,0);
 for(const c of state.cells)if(![a,b,start,cell(3,0)].includes(c)){c.terrain='ruins';c.biome='ruins';}
 Object.assign(start,previewField(start,['fire']),{ttl:2});
 Object.assign(a,previewField(a,['water','fire']),{ttl:first});
 Object.assign(b,previewField(b,['water','fire']),{ttl:second});
 return chooseAIPlan(state,1).orders.find(o=>o.unitId===enemy.id)?.move;
}

test('the enemy switches between symmetric cover when only the Steam timers swap',()=>{
 assert.deepEqual(crossroad(1,3),{q:0,r:1});
 assert.deepEqual(crossroad(3,1),{q:1,r:-1});
});

test('formation, movement and continuous hazards use separate triggers',()=>{
 const a={q:1,r:-1},b={q:0,r:0};
 assert.equal(hazardHits({hazard:'always'},a,a),true);
 assert.equal(hazardHits({hazard:'formed'},a,b),false);
 assert.equal(hazardHits({hazard:'formed'},a,a,true),true);
 assert.equal(hazardHits({hazard:'moved'},a,a,true),false);
 assert.equal(hazardHits({hazard:'moved'},a,b),true);
});

test('enemy plans leave lethal fire and price later hits only while the field lasts',()=>{
 const {state,enemy,cell}=fixture();
 const start=cell(0,0),fx=combinationById('fire')!.mechanics;
 Object.assign(start,previewField(start,['fire']),{ttl:3});
 enemy.hp=1;
 const order=chooseAIPlan(state,1).orders.find(o=>o.unitId===enemy.id);
 assert.ok(order?.move&&(order.move.q!==0||order.move.r!==0));
 assert.ok(stayingValue(start,fx,enemy)<0);
 assert.equal(stayingValue({...start,ttl:1},fx,enemy),0);
 assert.equal(stayingValue(start,{hazard:'formed'},enemy),0);
 assert.equal(stayingValue(start,{heal:1},enemy,1),0);
 assert.ok(stayingValue(start,{heal:1},enemy)>0);
});

test('a wet, cleansed or already burning rival gives no extra credit for duplicate Burn turns',()=>{
 const {hero}=fixture();
 const spell={...getSpell(hero.loadout[0]),harmful:[{id:'burn' as const,power:1,turns:3}]};
 assert.ok(followThrough(hero,spell,{},[])>0);
 assert.equal(followThrough(hero,spell,{cleanse:true},[]),0);
 assert.equal(followThrough(hero,spell,{},[spell]),0);
 hero.statuses.wet={turns:1,power:1};
 assert.equal(followThrough(hero,spell,{},[]),0);
});

test('a public draft quotes actual landing damage and the clock after cleanup, with no side effects',()=>{
 const {state,hero,cell}=fixture(),to={q:2,r:0};
 for(const ttl of [1,2,3]){
  const fire=cell(2,0);
  Object.assign(fire,previewField(fire,['fire']),{ttl});
  const original=structuredClone(state);
  const draft=resolveRound(state,[{orders:[{unitId:hero.id,move:to}]},{orders:[]}],{preview:'draft'});
  const p=landingPreview(state,hero,to,to,draft);
  assert.equal(p.price,1);assert.equal(p.hp,hero.hp-1);
  assert.equal(p.danger,true);assert.equal(p.rounds,ttl-1);
  assert.equal(p.field?.terrain,'fire');
  assert.equal(landingPreview(state,hero,to,hero,state).effect,'Move blocked');
  assert.deepEqual(state,original);
 }
});

test('overtime stays with its fight through save and restore and leaves opening duels unchanged',()=>{
 const run=chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0');
 const {training,...config}=towerBattleConfig(run);
 const game=createTowerBattle(config);
 assert.equal(restoreSimState(game).pace,1);
 const tax=(pace?:1)=>[4,5,6,7,9,10].map(round=>towerHealingTax({round,pace}));
 assert.deepEqual(tax(game.pace),[0,1,1,2,2,3]);
 const original=structuredClone(game);delete original.pace;
 assert.deepEqual(tax(restoreSimState(original).pace),[0,0,1,1,2,2]);
 const intro=createTowerBattle({...config,training});
 assert.equal(intro.pace,undefined);
 assert.throws(()=>restoreSimState({...intro,pace:1}),/overtime/);
 assert.throws(()=>restoreSimState({...game,pace:2}),/overtime/);
});

test('the same recovery floor protects hurt and knocked out fighters without overhealing',()=>{
 assert.equal(victoryHp({floor:1,fixedRooms:1},0),1);
 assert.equal(victoryHp({floor:5},0),1);
 assert.deepEqual([0,1,2,5,7,8].map(hp=>victoryHp({floor:5,fixedRooms:1},hp)),[3,3,4,7,8,8]);
 assert.equal(victoryHp({floor:5,fixedRooms:1},0,2),2);
});
