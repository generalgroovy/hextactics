import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../lib/tactics-v22.ts';
import {towerChampion,towerCreature} from '../lib/tower-v23.ts';
import {recruitCombo,towerRecruitLink} from '../lib/tower-recipes.ts';
import {validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {projectPlan} from '../lib/plan-trace.ts';
import {compareCast} from '../lib/tower-comparison.ts';

function fight(solo=false,old=false){
 const g=A.createTowerBattle({id:'volley',mapId:'RING',fixed:true,variation:1,formation:1,stage:4,
  ...(!old?{practice:1}:{}),mode:solo?'solo':'coop',controllers:{a:0,b:solo?0:1},
  allies:['a','b'].map(id=>towerChampion('oh_tipi',id)),enemies:[towerChampion('steezo','foe')],learnedSpells:[]});
 g.cells=g.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 const spots=[[-3,0],[3,0],[0,0]];
 g.units.forEach((unit,i)=>{[unit.q,unit.r]=spots[i];unit.statuses={}});
 return g;
}
const jet=(unitId:string)=>({unitId,cast:{q:0,r:0},spellId:'water_jet'});
const shield={unitId:'foe',guard:true};
const input={orders:[jet('a'),jet('b')],owned:['b'],revealed:[shield]};
const damage=(g:A.SimState)=>g.lastResolution.find(e=>e.kind==='damage'&&e.unitId==='foe')!;

test('a control recruit teaches a damaging follow-up without changing the offered recipe',()=>{
 const hero=towerChampion('oh_tipi','a'),ally=towerCreature('creature-air-vaneheron','b');
 const link=towerRecruitLink({party:[hero]},ally)!;
 assert.equal(link.partner.damage,0);
 assert.equal(recruitCombo(link,ally)?.id,'gust');
 assert.equal(recruitCombo(link,{...ally,loadout:[link.partner.id]}),undefined);
 assert.equal(link.partner.id,ally.loadout[0]);
});

test('a repeated school still lands, but only its best hit counts regardless of submission order',()=>{
 const g=fight();
 const base=projectPlan(g,input),after=A.resolveRound(g,[{orders:input.orders.slice().reverse()},{orders:[shield]}]);
 assert.deepEqual(damage(base.after).breakdown,damage(after).breakdown);
 assert.deepEqual(damage(after).breakdown?.effectsOnly,['b']);
 assert.equal(after.lastResolution.filter(e=>e.kind==='cast').length,2);
 assert.equal(damage(after).amount,damage(A.resolveRound(g,[{orders:[jet('a')]},{orders:[shield]}])).amount);
 assert.ok(after.cells.some(c=>c.terrain==='water'));
 assert.equal(base.cards.find(a=>a.actor.id==='b')!.warning,'Effects only');
 const legacy=projectPlan(fight(false,true),input);
 assert.ok(damage(legacy.after).amount!>damage(after).amount!);
});

test('one-click mix keeps the public draft private until accepted and matches the actual room',()=>{
 const g=fight(),base=projectPlan(g,input),saved=JSON.stringify([g,input,base]);
 const idea=compareCast(g,input,base,'b');
 assert.equal(idea?.kind,'mix');
 assert.equal(idea.patch.spellId,'ember');
 assert.deepEqual(idea.patch.cast,jet('b').cast);
 assert.equal(JSON.stringify([g,input,base]),saved);
 const orders=[jet('a'),...validateSharedTowerPlan(g,1,{orders:[{...jet('b'),...idea.patch}]}).orders];
 const after=A.resolveRound(g,[{orders},{orders:[shield]}]);
 assert.deepEqual(damage(idea.view.after).breakdown,damage(after).breakdown);
 assert.ok(damage(after).breakdown?.sources.some(s=>s.kind==='combo'));
 assert.ok(after.units.at(-1)!.hp<base.after.units.at(-1)!.hp);
 assert.equal(compareCast(g,{...input,owned:['a']},base,'b'),undefined);
 assert.equal(compareCast(g,{...input,ready:[1]},projectPlan(g,{...input,ready:[1]}),'b'),undefined);
 const solo={...input,orders:[jet('b')]};
 assert.equal(compareCast(g,solo,projectPlan(g,solo),'b'),undefined);
});

test('a single squad earns next-turn Ward on contact, never by firing wide or stacking it',()=>{
 const hit=(g:A.SimState,cast={q:0,r:0})=>A.resolveRound(g,[{orders:[{...jet('a'),cast}]},{orders:[shield]}]);
 const g=fight(true);
 assert.deepEqual(hit(g).units[0].statuses.ward,{turns:1,power:1});
 assert.equal(hit(g,{q:-4,r:1}).units[0].statuses.ward,undefined);
 assert.equal(hit(fight()).units[0].statuses.ward,undefined);
 assert.equal(hit(fight(true,true)).units[0].statuses.ward,undefined);
 g.units[0].statuses.ward={turns:3,power:2};
 assert.deepEqual(hit(g).units[0].statuses.ward,{turns:2,power:2});
 g.units[0].q=-1;delete g.units[0].statuses.ward;
 const melee=A.resolveRound(g,[{orders:[{unitId:'a',strike:'foe'}]},{orders:[shield]}]);
 assert.deepEqual(melee.units[0].statuses.ward,{turns:1,power:1});
 assert.equal(melee.units[1].statuses.ward,undefined);
});
