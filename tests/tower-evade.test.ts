import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseTowerRoom,createTowerRun,towerBattleConfig,towerHeroStart} from '../lib/tower-v23.ts';
import {createTowerBattle,resolveRound,type Order} from '../lib/tactics-v22.ts';
import {evadedShot,inspectedPlay,traceTurn} from '../lib/turn-trace.ts';

const water={unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast:{q:3,r:0}};
const dodge={unitId:'enemy-0',move:{q:-1,r:2},guard:true};
function play(enemy:Order=dodge){
 const door=chooseTowerRoom(createTowerRun('FIRE',towerHeroStart('oh_tipi')),'floor-1-0');
 const before=createTowerBattle(towerBattleConfig(door));
 const after=resolveRound(before,[{orders:[water]},{orders:[enemy]}]);
 return traceTurn(before,after,['hero']);
}

test('review teaches a real dodge from the recorded movement without inventing a next-turn plan',()=>{
 const trace=play(),[hero,rival]=trace.actors;
 const frozen=JSON.stringify(trace);
 assert.equal(inspectedPlay(trace).contact,undefined);
 assert.deepEqual(rival.origin,water.cast);
 assert.deepEqual(rival.release,dodge.move);
 const first=evadedShot(trace,hero,'training')!;
 assert.equal(first.id,rival.id);
 assert.equal(first.label,'Steezo moved clear · Aim at the landing');
 assert.doesNotMatch(first.detail,/Scout|AP/);
 assert.match(evadedShot(trace,hero,'scout')!.detail,/Scout.*Move.*1 AP/);
 assert.equal(JSON.stringify(trace),frozen);
});

test('a later push out of the splash, a block and another rival taking the hit never teach a dodge',()=>{
 const trace=play({...dodge,move:{q:2,r:0}}),[hero,rival]=trace.actors;
 assert.ok(rival.blocked>0);
 assert.ok(rival.after<rival.before);
 assert.equal(evadedShot(trace,hero,'scout'),undefined);
 rival.push=rival.landing=dodge.move;
 assert.equal(evadedShot(trace,hero,'scout'),undefined);
 const miss=play();
 miss.actors.push({...rival,id:'other',origin:rival.release});
 assert.equal(evadedShot(miss,miss.actors[0],'scout'),undefined);
});

test('only an owned, surviving caster aiming directly at a surviving rival can receive the cue',()=>{
 const trace=play(),[hero,rival]=trace.actors;
 assert.equal(evadedShot(trace,hero),undefined,'no advice when locked, spectating or the room ended');
 assert.equal(evadedShot(trace,{...hero,side:'ally'},'scout'),undefined);
 assert.equal(evadedShot(trace,{...hero,kind:'fizzle'},'scout'),undefined);
 assert.equal(evadedShot(trace,{...hero,target:{q:2,r:0}},'scout'),undefined);
 assert.equal(evadedShot(trace,{...hero,after:0},'scout'),undefined);
 rival.after=0;
 assert.equal(evadedShot(trace,hero,'scout'),undefined);
 const stopped=play({unitId:rival.id,spellId:'ember',cast:water.move});
 assert.ok(stopped.actors[0].meeting);
 assert.equal(evadedShot(stopped,stopped.actors[0],'scout'),undefined);
});
