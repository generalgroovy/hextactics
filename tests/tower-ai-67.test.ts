import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalBuild} from '../lib/character-creation-v17.ts';
import {availableUnitSpellIds,chooseAIPlan,createTowerBattle,orderAP,resolveRound,scoutEnemy,validatePlan,type SimState,type SimUnit} from '../lib/tactics-v22.ts';
import {towerOpposition} from '../lib/tower-squad-plan.ts';

const actor=(id:string,championId:string)=>{
 const {loadout,affinities}=canonicalBuild(championId);
 return {id,championId,hp:8,loadout,affinities};
};
function arena(allies:string[],foes:string[]){
 const state=createTowerBattle({id:'ai67',mapId:'AI67',fixed:true,variation:1,
  allies:allies.map((id,i)=>actor('friend'+i,id)),enemies:foes.map((id,i)=>actor('rival'+i,id)),learnedSpells:[]});
 state.cells=state.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 return state;
}
function place(state:SimState,unit:SimUnit,q:number,r:number,spell?:string,mobile=false){
 unit.q=q;unit.r=r;
 unit.statuses=mobile?{}:{rooted:{turns:1,power:1}};
 if(spell)unit.cooldowns=Object.fromEntries(availableUnitSpellIds(state,unit.id).filter(id=>id!==spell).map(id=>[id,1]));
}
// Hold opponents in their public positions and suppress rolls. The order
// itself is computed from the board only, before supplying a response.
function play(state:SimState){
 const plan=towerOpposition(state);
 assert.deepEqual(validatePlan(state,1,plan),plan);
 const after=resolveRound(state,[{orders:[]},plan],{preview:'draft'});
 return {orders:plan.orders,health:after.units.map(u=>u.hp)};
}

test('two casters finish a wounded opponent and attack a second target instead of overkilling',()=>{
 const s=arena(['oh_tipi','s_wayne'],['haara','steezo']),[a,b,c,d]=s.units;
 place(s,a,-2,0);a.hp=2;place(s,b,-2,3);
 place(s,c,2,0,'radiant_bolt');place(s,d,2,1,'radiant_bolt');
 const {health}=play(s);
 assert.equal(health[0],0);assert.ok(health[1]<b.hp);
});

test('a third caster redirects a redundant hit while an earlier ruleset can use it for a knockout',()=>{
 const s=arena(['oh_tipi','s_wayne'],['steezo','haara','steezo']),[a,b,c,d,e]=s.units;
 place(s,a,-2,0);place(s,b,-2,4);
 // Rooted fixes the targets for this focus-fire test. Wither cancels the
 // new Light recovery so the two-hit cap can be measured in isolation.
 for(const u of [a,b])u.statuses.wither={turns:1,power:1};
 s.cells.find(p=>p.q===b.q&&p.r===b.r)!.biome='forest';
 place(s,c,2,0,'radiant_bolt');place(s,d,2,1,'radiant_bolt');place(s,e,1,1,'radiant_bolt');
 assert.deepEqual(play(s).health.slice(0,2),[1,6]);
 delete s.tower.variation;
 assert.deepEqual(play(s).health.slice(0,2),[0,8]);
});

test('depleted rivals close for a Strike, accounting for protection before dividing melee attacks',()=>{
 const s=arena(['oh_tipi'],['steezo']),[a,b]=s.units;
 place(s,a,-1,0);place(s,b,2,0,undefined,true);b.flux=0;
 const {health,orders}=play(s);
 assert.ok(orders[0].move);assert.equal(orders[0].strike,a.id);assert.equal(health[0],6);
 const t=arena(['oh_tipi','s_wayne'],['steezo','oh_tipi']),[u,v,x,y]=t.units;
 place(t,u,0,0);place(t,v,1,0);place(t,x,0,1);place(t,y,1,-1);
 u.hp=1;x.flux=y.flux=0;
 assert.deepEqual(play(t).orders.map(o=>o.strike),[u.id,v.id]);
 u.statuses.ward={turns:1,power:1};
 assert.deepEqual(play(t).orders.map(o=>o.strike),[u.id,u.id]);
});

test('a three-AP attacker stops short and uses the edge of a blast to reach nine hexes',()=>{
 const s=arena(['oh_tipi'],['steezo']),[a,b]=s.units;
 place(s,a,-6,0);place(s,b,3,0,'ember',true);b.stamina=3;
 const {health,orders:[order]}=play(s);
 assert.ok(order.move);assert.equal(order.spellId,'ember');
 assert.equal(orderAP(s,b,order),3);assert.ok(health[0]<a.hp);
});

test('a wounded caster spends a step on real cover without losing its shot',()=>{
 const s=arena(['oh_tipi'],['steezo']),[a,b]=s.units;
 place(s,a,-3,0);place(s,b,0,0,'ember',true);b.hp=3;
 const cell=s.cells.find(c=>c.q===0&&c.r===-1)!;
 cell.biome='forest';
 const {orders:[order]}=play(s);
 assert.deepEqual(order.move,{q:0,r:-1});assert.equal(order.spellId,'ember');
 cell.biome='plain';assert.equal(play(s).orders[0].move,undefined);
});

test('a surrounded caster finds a safe two-target edge even when every crowded centre would hit itself',()=>{
 const s=arena(['oh_tipi','haara','s_wayne'],['steezo']),[a,b,c,d]=s.units;
 place(s,a,-1,0);place(s,b,1,0);place(s,c,0,1);place(s,d,0,0,'ember');
 const {health,orders}=play(s);
 assert.equal(orders[0].spellId,'ember');assert.equal(health[3],8);
 assert.equal(health.filter(hp=>hp<8).length,2);
});

test('scout prices, earlier Guard and unit enumeration cannot change a sealed plan',()=>{
 const s=arena(['oh_tipi','haara'],['steezo']),[a,,c]=s.units;
 const before=structuredClone(s),expected=chooseAIPlan(s,1);
 assert.deepEqual(s,before);
 for(const mode of ['move','aim','spell','full'] as const){
  const read=scoutEnemy(structuredClone(s),a.id,c.id,{orders:[]},mode);
  read.units.reverse();read.units.find(u=>u.id===a.id)!.guard=true;
  assert.deepEqual(towerOpposition(read),expected);
 }
});
