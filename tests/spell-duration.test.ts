import test from 'node:test';
import assert from 'node:assert/strict';
import {towerChampion} from '../lib/tower-v23.ts';
import * as tower from '../lib/tactics-v22.ts';
import * as story from '../lib/tactics-v20.ts';
import * as arena from '../lib/tactics-v18.ts';
import {getSpell,effectiveSpell} from '../lib/spells-v20.ts';
import {CURRENT_SPELL_MODEL,profileSpell,spellProfileBands,timedField,castTurns,effectOpacity,spellAtCell} from '../lib/spell-profile-v42.ts';
import {planningForecast} from '../lib/planning-forecast-v20.ts';

function fixture(championId='red_baron',loadout?:string[]){
 const caster=towerChampion(championId,'caster');if(loadout)caster.loadout=loadout;
 const state=tower.createTowerBattle({id:'focused',mapId:'FOCUSED-42',allies:[caster,towerChampion('oh_tipi','friend')],enemies:[towerChampion('treevor_mason','centre'),towerChampion('oll_i','inner'),towerChampion('jan_wicked','rim')],learnedSpells:[]});
 for(const cell of state.cells){Object.assign(cell,{terrain:'plain',biome:'plain',height:0,well:false});delete cell.ttl;delete cell.elements;delete cell.reactions;delete cell.ice;delete cell.barrier;}
 for(const [id,point] of Object.entries({caster:{q:-3,r:0},friend:{q:-3,r:2},centre:{q:0,r:0},inner:{q:1,r:0},rim:{q:2,r:0}}))Object.assign(state.units.find(unit=>unit.id===id)!,point);
 return state;
}
const view=(state:tower.SimState)=>({...state,rulesVersion:20}) as unknown as story.SimState;
const target={q:0,r:0},idle={orders:[]};
const shoot={orders:[{unitId:'caster',spellId:'ember',cast:target}]};
const times=(g:{cells:{q:number;r:number;ttl?:number}[]})=>[0,1,2].map(q=>g.cells.find(c=>c.q===q&&!c.r)?.ttl??0);
const burn=(g:{units:{id:string;statuses:tower.SimState['units'][number]['statuses']}[]})=>['centre','inner','rim'].map(id=>g.units.find(u=>u.id===id)?.statuses.burn?.turns??0);

test('one clock for the preview, Tower, Story and Arena including Burn from damaging hits',()=>{
 const game=fixture(),arenaState={...game,rulesVersion:18} as unknown as arena.SimState;
 const forecast=planningForecast(view(game),0,shoot,'caster')!;
 assert.deepEqual(times({cells:forecast.cells.map(c=>({...c,ttl:c.rounds}))}),[3,2,1]);
 assert.equal(forecast.cells.length,19);
 for(const result of [tower.resolveRound(game,[shoot,idle]),story.resolveRound(view(game),[shoot,idle]),arena.resolveRound(arenaState,[shoot,idle])]){
  assert.deepEqual(times(result),[3,2,1]);
  assert.deepEqual(burn(result),[3,2,1]);
  for(const c of forecast.cells)assert.equal(result.cells.find(x=>x.q===c.q&&x.r===c.r)?.ttl,c.rounds);
 }
 assert.deepEqual(times(game),[0,0,0]);
});

test('fields contract after each exchange and fade monotonically as they expire',()=>{
 let game=tower.resolveRound(fixture(),[shoot,idle]);
 for(const expected of [[2,1,0],[1,0,0],[0,0,0]]){
  game=tower.resolveRound(game,[idle,idle]);
  assert.deepEqual(times(game),expected);
 }
 assert.ok(effectOpacity(3)===1&&effectOpacity(3)>effectOpacity(2)&&effectOpacity(2)>effectOpacity(1)&&effectOpacity(1)>.35);
});

test('intercepted projectiles use the actual meeting hex instead of either aim point',()=>{
 const game=fixture();
 const plan={orders:[{unitId:'caster',spellId:'ember',cast:{q:0,r:2}},{unitId:'friend',spellId:'water_jet',cast:target}]};
 const forecast=planningForecast(view(game),0,plan,'caster')!,result=tower.resolveRound(game,[plan,idle]);
 const clash=forecast.clashes[0];
 assert.equal(clash.terrain,'steam');
 assert.equal(clash.q,-2);
 assert.equal(forecast.cells.length,7);
 for(const c of forecast.cells){
  const cell=tower.getCell(result,c.q,c.r)!;
  assert.equal(cell.terrain,'steam');
  assert.equal(cell.ttl,castTurns(clash,c));
  assert.equal(c.rounds,cell.ttl);
 }
 assert.equal(tower.getCell(result,0,0)?.ttl,undefined);
});

test('overlapping effects use the longest duration, preserving single-use and existing field rules',()=>{
 const base={...target,terrain:'fire',ttl:3},arrival={...base,ttl:2},edge={q:-2,r:0};
 assert.equal(timedField(base,arrival,[edge]).ttl,3);
 assert.equal(timedField(base,arrival,[target,edge,target]).ttl,4);
 assert.equal(timedField(base,arrival,[edge,target]).ttl,4);
 assert.equal(timedField(base,{...arrival,terrain:'steam'},[edge]).ttl,2);
 assert.equal(timedField(base,{...arrival,ttl:1},[target]).ttl,1);
 assert.equal(timedField(base,arrival,[]).ttl,2);
});

test('direct boons scale like ailments while disabled turns and precision tools stay bounded',()=>{
 const aid=profileSpell({...getSpell('mend'),friendly:[{id:'ward' as const,turns:1,power:4}]},CURRENT_SPELL_MODEL);
 const bands=spellProfileBands(aid)!;
 assert.deepEqual([bands.centre,bands.inner,bands.rim].map(s=>s.friendly?.[0]?.turns),[3,2,1]);
 const trained=spellProfileBands(profileSpell(effectiveSpell('oh_tipi','water_jet',{water:4}),CURRENT_SPELL_MODEL))!;
 assert.deepEqual([trained.centre,trained.inner,trained.rim].map(s=>s.harmful?.[0]?.turns),[4,3,1]);
 const control=spellProfileBands(profileSpell(getSpell('grasping_roots'),CURRENT_SPELL_MODEL))!;
 assert.deepEqual([control.centre,control.inner,control.rim].map(s=>s.harmful?.find(x=>x.id==='rooted')?.turns),[1,1,undefined]);
 assert.ok(!profileSpell(getSpell('gust'),CURRENT_SPELL_MODEL).lingers);
 const line=profileSpell({...getSpell('fire_lance'),harmful:[{id:'burn' as const,turns:1}]},CURRENT_SPELL_MODEL);
 assert.deepEqual([0,1,2,3].map(q=>spellAtCell(line,target,{q,r:0}).harmful?.[0].turns),[3,2,1,1]);
});

test('new and old combat saves round trip without silently changing old timers',()=>{
 const config={id:'save-test',mapId:'SAVE-42',allies:[towerChampion('red_baron','fire'),towerChampion('oh_tipi','water')],enemies:[towerChampion('treevor_mason','foe')],learnedSpells:[]};
 for(const model of [CURRENT_SPELL_MODEL,'focused-v44'] as const){
  const state=tower.createTowerBattle(config);state.spellModel=model;
  const unit=state.units[0],cast=tower.legalCasts(state,unit.id,undefined,'ember').find(c=>tower.getCell(state,c.q,c.r)?.biome==='plain'&&c.q!==unit.q)!;
  const plan={orders:[{unitId:unit.id,spellId:'ember',cast:{q:cast.q,r:cast.r}}]};
  const result=tower.resolveRound(state,[plan,idle]);
  assert.equal(tower.getCell(result,cast.q,cast.r)!.ttl,model===CURRENT_SPELL_MODEL?3:1);
  assert.deepEqual(tower.restoreSimState(JSON.parse(JSON.stringify(result))),result);
  tower.getCell(result,cast.q,cast.r)!.ttl=4;
  assert.throws(()=>tower.restoreSimState(result));
 }
 const game=fixture();game.spellModel='focused-v44';
 assert.deepEqual(times(tower.resolveRound(game,[shoot,idle])),[1,1,1]);
});
