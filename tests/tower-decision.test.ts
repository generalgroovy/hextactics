import test from 'node:test';
import assert from 'node:assert/strict';
import {towerDecision,orderAfterMove,explainTile,nextAim} from '../lib/tower-decision.ts';
import {guardRemaining,reopenOrder,shownAim} from '../lib/tower-plan-ui.ts';
import {towerHeroStart,createTowerRun,towerBattleConfig,chooseTowerRoom} from '../lib/tower-v23.ts';
import {getCell,legalCasts,validatePlan,castIssue,createTowerBattle,availableUnitSpellIds,type Order,type TeamPlan} from '../lib/tactics-v22.ts';

function battle(){
 const run=chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0');
 const game=createTowerBattle({...towerBattleConfig(run),training:2});
 delete game.tower.training;
 return game;
}

test('the targets advertised to the player agree with aim feedback and the resolver across both elevations',()=>{
 const game=battle(),actor=game.units[0];
 const landing={q:-2,r:0};
 for(const height of [0,1] as const){
  getCell(game,landing.q,landing.r)!.height=height;
  for(const spell of availableUnitSpellIds(game,actor.id)){
   const draft={unitId:actor.id,move:landing};
   const choice=towerDecision(game,actor,draft,'cast',spell,false,true);
   const legal=new Set(legalCasts(game,actor.id,landing,spell));
   for(const at of game.cells){
    assert.equal(choice.targets.includes(at),legal.has(at));
    const problem=castIssue(game,actor,spell,false,landing,at);
    assert.equal(!problem,legal.has(at),spell+' at '+at.q+','+at.r);
   }
   for(const tile of choice.targets.slice(0,2)){
    const cast={q:tile.q,r:tile.r};
    assert.doesNotThrow(()=>validatePlan(game,0,{orders:[{...draft,spellId:spell,cast}]}));
   }
  }
 }
});

test('an intervening hill or steam blocks aim, and a high release sees over the hill',()=>{
 const game=battle(),actor=game.units[0],at={q:0,r:0};
 const mid=getCell(game,-2,0)!;
 const feedback=()=>castIssue(game,actor,'water_jet',false,undefined,at);
 assert.equal(feedback(),undefined);
 mid.height=1;
 assert.match(feedback()!,/Sight blocked/);
 getCell(game,actor.q,actor.r)!.height=1;
 assert.equal(feedback(),undefined);
 mid.height=0;mid.terrain='steam';mid.ttl=1;
 assert.match(feedback()!,/Sight blocked/);
 assert.match(castIssue(game,actor,'water_jet',false,undefined,{q:7,r:0})!,/Out of reach/);
});

test('an order stays still on hover and unlocks only the requested step on edit',()=>{
 const game=battle(),actor=game.units[0];
 const move={q:-2,r:0},cast={q:0,r:0};
 const draft:Order={unitId:actor.id,move,cast,spellId:'water_jet'};
 const decision=towerDecision(game,actor,draft,'cast','water_jet',false,true);
 assert.equal(decision.step,'review');assert.deepEqual(decision.targets,[]);
 assert.deepEqual(shownAim('cast','water_jet',false,draft,{q:1,r:0},decision.targets,true),cast);
 assert.ok(explainTile(game,actor,draft,decision,'water_jet',false,cast)?.includes('edit'));
 const editing=reopenOrder({orders:[draft]},actor.id,'action').orders[0];
 assert.deepEqual(editing,{unitId:actor.id,move});
 assert.equal(towerDecision(game,actor,editing,'cast','water_jet',false,true).step,'aim');
 assert.equal(towerDecision(game,actor,undefined,'move','water_jet',false,false).step,'wait');
 assert.equal(towerDecision(game,actor,{unitId:actor.id,guard:true},'move','water_jet',false,true).targets.length,0);
});

test('stamina, cooldown, rooting and a cancelled move do not leave impossible targets',()=>{
 const game=battle(),actor=game.units[0];
 const choice=()=>towerDecision(game,actor,undefined,'move','water_jet',false,true);
 assert.equal(choice().step,'move');
 actor.statuses.rooted={turns:1,power:1};assert.equal(choice().step,'act');
 assert.equal(towerDecision(game,actor,undefined,'cast','water_jet',false,true).step,'aim');
 delete actor.statuses.rooted;
 const saved={unitId:actor.id,spellId:'water_jet',move:{q:-2,r:0},cast:{q:0,r:0}};
 assert.deepEqual(orderAfterMove(game,actor,saved),{unitId:actor.id,spellId:'water_jet',cast:saved.cast});
 actor.cooldowns.water_jet=1;
 assert.notEqual(nextAim(game,actor,'water_jet',false).spell,'water_jet');
 assert.deepEqual(orderAfterMove(game,actor,saved),{unitId:actor.id});
 actor.stamina=0;
 assert.equal(choice().step,'act');
 assert.deepEqual(towerDecision(game,actor,undefined,'cast','ember',false,true).targets,[]);
});

test('bulk Guard is a separate reversible plan edit, scoped to this party and preserving the move',()=>{
 const plan:TeamPlan={orders:[{unitId:'A',move:{q:1,r:2}},{unitId:'B',strike:'E'},{unitId:'ally',cast:{q:0,r:0},spellId:'ember'}],link:true};
 const before=structuredClone(plan);
 const checked=guardRemaining(plan,['A','B','C']);
 assert.deepEqual(checked.orders,[{...plan.orders[0],guard:true},plan.orders[1],plan.orders[2],{unitId:'C',guard:true}]);
 assert.equal(checked.link,true);assert.deepEqual(plan,before);assert.deepEqual(guardRemaining(checked,['A','B','C']),checked);
});
