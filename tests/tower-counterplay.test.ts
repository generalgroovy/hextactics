import test from 'node:test';
import assert from 'node:assert/strict';
import {COMBINATIONS} from '../lib/element-rules.ts';
import {reactionCue,fieldClock,surfaceResult,activeField} from '../lib/turn-counterplay.ts';
import {traceTurn} from '../lib/turn-trace.ts';
import {projectPlan,focusPlan} from '../lib/plan-trace.ts';
import {resolveRound,createTowerBattle,getCell,towerOpeningIntent,type SimEvent} from '../lib/tactics-v22.ts';
import {towerBattleConfig,chooseTowerRoom,createTowerRun,towerHeroStart} from '../lib/tower-v23.ts';

function duel(){
 return createTowerBattle(towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0')));
}
test('every formation has a short consequence and a response, including ice and spent recipes',()=>{
 for(const id of [...COMBINATIONS.map(x=>x.id),'ice']){
  const cue=reactionCue(id);
  assert.ok(cue?.answer&&cue.effect&&cue.detail,id);
  assert.ok(cue.answer.length<=36&&cue.effect.length<=42,id);
  if(cue.flash)assert.equal(reactionCue(id,true)?.effect,'Refreshed · no new hit');
 }
 assert.match(reactionCue('black_ice')!.answer,/Light/);
 assert.match(reactionCue('steam')!.answer,/Strike/);
 assert.match(reactionCue('worldseed')!.detail,/disperses on impact/i);
 assert.equal(reactionCue('missing'),undefined);
});
test('the preview, actual intercept and replay use the same source, timing and contact footprint',()=>{
 const game=duel();game.round=2;
 const order={unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast:{q:3,r:0}};
 const known=towerOpeningIntent(game).orders;
 const view=projectPlan(game,{orders:[order],owned:['hero'],revealed:known});
 const contact=focusPlan(view,'hero').contact!;
 const real=resolveRound(game,[{orders:[order]},{orders:known}]);
 assert.equal(contact.kind,'flight');
 assert.equal(contact.id,'steam');
 assert.deepEqual(traceTurn(game,real,['hero']).contacts,view.trace.contacts);
 assert.ok(contact.time);
 assert.ok(!contact.cells.some(c=>c.q===order.cast.q&&c.r===order.cast.r));
 assert.ok(!projectPlan(game,{orders:[order],owned:['hero']}).trace.contacts.some(c=>c.kind==='flight'));
});
test('an old ice hex is never described as liquid Water and a spent flash never inherits a new timer',()=>{
 const tile={q:1,r:0,terrain:'water',ice:true,ttl:3} as const,edge={...tile,q:0,ttl:1};
 const map=new Map([['1,0',tile],['0,0',edge]]);
 assert.equal(activeField(tile),'ice');
 assert.equal(fieldClock('ice',[tile,edge],map),'1–3 turns');
 assert.equal(fieldClock('water',[tile,edge],map),'Impact only');
 assert.equal(fieldClock('worldseed',[tile],map),'Impact only');
 assert.equal(activeField({...tile,ttl:undefined}),undefined);
});
test('final landing damage and denied pushes are legible separately from spell contributions',()=>{
 const event=(terrain:string,amount?:number):SimEvent=>({kind:'surface',unitId:'hero',text:'translated',terrain,amount});
 assert.equal(surfaceResult(event('quagmire')),'Force blocked');
 assert.equal(surfaceResult(event('sandblast')),'Ward bypassed');
 assert.equal(surfaceResult(event('earth',1)),'Wall −1 HP');
 assert.equal(surfaceResult(event('backdraft',1),true),'Movement −1 HP');
 const base=duel(),hero=base.units[0];
 Object.assign(getCell(base,hero.q,hero.r)!,{terrain:'water',ice:true,ttl:1,elements:['water']});
 const after=resolveRound(base,[{orders:[]},{orders:[]}]);
 const review=traceTurn(base,after,[hero.id]).actors[0];
 assert.equal(review.surface,'Frostbite −1 HP');
 assert.equal(review.before-review.after,1);
 assert.equal(review.amounts.length,0);
});
