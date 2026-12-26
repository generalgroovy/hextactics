import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {sharedControlledActorIds,createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {towerIntent} from '../lib/tower-intent.ts';

const room=(id='oh_tipi')=>T.chooseTowerRoom(T.createTowerRun('FIRE',T.towerHeroStart(id)),'floor-1-0');
const game=()=>{
 const state=A.createTowerBattle(T.towerBattleConfig(room()));
 Object.assign(state.units[0],{q:2,r:0,flux:0,cooldowns:{water_jet:1}});
 return state;
};
const strike={unitId:'hero',strike:'enemy-0'},reply={unitId:'enemy-0',strike:'hero'};
const attacks=[{orders:[strike]},{orders:[reply]}];

test('strike costs no Flux, works on cooldown, and simultaneous hits survive a replay',()=>{
 const state=game();
 assert.ok(!A.castAvailability(state,'hero','water_jet').available);
 assert.deepEqual(A.validateTowerDraft(state,{orders:[strike]}),attacks[0]);
 const result=A.resolveRound(state,attacks);
 assert.equal(state.units[0].hp,8);
 assert.deepEqual(result.units.map(u=>u.hp),[6,2]);
 assert.equal(result.units[0].flux,2);
 assert.deepEqual(result.units[0].cooldowns,{});
 assert.equal(result.lastResolution.filter(e=>e.kind==='strike').length,2);
 assert.ok(!result.lastResolution.some(e=>e.kind==='cast'||e.kind==='clash'));
 assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(result))),result);
 const both=game();
 for(const actor of both.units)actor.hp=1;
 assert.equal(A.resolveRound(both,attacks).winner,'draw');
});

test('Ward and Guard block melee, a retreat can dodge, and only valid enemy targets can be picked',()=>{
 const state=game(),[attacker,target]=state.units;
 const guard=A.resolveRound(state,[attacks[0],{orders:[]}]);
 assert.equal(guard.units[1].hp,3);
 target.statuses.ward={turns:1,power:1};
 const shield=A.resolveRound(state,[attacks[0],{orders:[]}]);
 assert.equal(shield.units[1].hp,4);
 assert.equal(shield.units[1].statuses.ward,undefined);
 const escape=A.legalMoves(state,target.id).find(p=>p.q>=5)!;
 assert.ok(escape);
 const miss=A.resolveRound(state,[attacks[0],{orders:[{unitId:target.id,move:{q:escape.q,r:escape.r},guard:true}]}]);
 assert.ok(miss.lastResolution.some(e=>e.kind==='fizzle'&&e.unitId===attacker.id));
 assert.ok(!miss.lastResolution.some(e=>e.kind==='strike'));
 for(const bad of [{guard:true},{spellId:'water_jet',cast:{q:3,r:0}},{strike:'hero'},{strike:'nobody'},{scroll:true}]){
  assert.throws(()=>A.validatePlan(state,0,{orders:[{...strike,...bad}]}));
 }
 attacker.q=0;
 assert.throws(()=>A.validatePlan(state,0,attacks[0]));
 assert.equal(A.validatePlan(state,0,{orders:[{...strike,move:{q:2,r:0}}]}).orders[0].strike,target.id);
});

test('melee orders obey seat ownership and show the target to a teammate',()=>{
 const both=createSharedTowerBattle([{seat:0,run:room()},{seat:1,run:room('steezo')}]);
 const id=sharedControlledActorIds(both,0)[0];
 Object.assign(both.units.find(u=>u.id===id)!,{q:2,r:0});
 const plan={orders:[{unitId:id,strike:'enemy-0'}]};
 assert.deepEqual(validateSharedTowerPlan(both,0,plan),plan);
 assert.throws(()=>validateSharedTowerPlan(both,1,plan));
 assert.match(towerIntent(both,plan).rows[0].action,/Strike/);
});

test('critical rolls are stable, close to five percent and excluded from previews',()=>{
 const state=game();
 const count=Array.from({length:20000},(_,i)=>A.criticalHit({mapId:'arena:2:TOWER-'+i,round:2},'hero','enemy-0')).filter(Boolean).length;
 assert.ok(count>=890&&count<=1110,String(count));
 for(let i=0;i<1000&&!A.criticalHit(state,'hero','enemy-0');i++)state.mapId='arena:2:TOWER-HIT'+i;
 assert.ok(A.criticalHit(state,'hero','enemy-0'));
 const actual=A.resolveRound(state,attacks),preview=A.resolveRound(state,attacks,{preview:true});
 assert.equal(actual.units[1].hp,preview.units[1].hp-1);
 assert.ok(actual.lastResolution.some(e=>e.kind==='damage'&&e.unitId==='enemy-0'&&e.critical));
 assert.deepEqual(A.resolveRound(state,attacks),actual);
});
