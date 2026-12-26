import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {towerCue} from '../lib/tower-guidance.ts';
import {openingMarks} from '../lib/opening-feedback.ts';
import {openingChoice} from '../lib/opening-choice.ts';
import {openingPairs} from '../lib/tower-pairing.ts';
import {towerRewardPreview} from '../lib/tower-reward-preview-v42.ts';
import {effectiveSpell} from '../lib/spells-v20.ts';

function battle(id:string,seed='FIRE'){
 const run=T.createTowerRun(seed,T.towerHeroStart(id));
 return T.createTowerSession(T.chooseTowerRoom(run,T.towerRoomChoices(run)[0].id)).battle!;
}
function compare(g:A.SimState){
 const actor=g.units[0],spell=actor.loadout[0],enemy=A.towerOpeningIntent(g);
 const marks=openingMarks(enemy.orders,(a,s,p)=>A.spellArea(g,a,s,p));
 const order={orders:[],owned:[actor.id],revealed:enemy.orders};
 const move=towerCue(g,actor,[],marks,'move',spell,enemy);
 const read=(to?:A.Point)=>openingChoice(g,actor,spell,order,marks,to);
 assert.ok(move);
 return {advance:read(move.at),stay:read(),order,marks,move};
}
test('first decision shows a centre hit versus a splash after Guard and distinguishes a miss',()=>{
 const tip=compare(battle('oh_tipi'));
 assert.equal(tip.advance?.after,1);
 assert.equal(tip.stay?.after,2);
 assert.equal(tip.advance?.hit,'Centre');
 assert.equal(tip.stay?.hit,'Splash');
 assert.equal(tip.stay?.ap,2);
 assert.equal(tip.advance?.ap,3);
 const gust=compare(battle('fluup'));
 assert.ok(gust.advance);
 assert.equal(gust.stay,undefined);
});
test('all champion openers match the actual two-sided resolution and spend no AP while comparing',()=>{
 for(const seed of ['FIRE','SALT','MOSS'])for(const champ of PLAYABLE_CHAMPIONS){
  const g=battle(champ.id,seed),before=JSON.stringify(g),[a]=g.units;
  const {advance,stay,order}=compare(g);
  assert.ok(advance,champ.name+' '+seed);
  for(const opt of [advance,stay]){
   if(!opt)continue;
   const ours={orders:[{unitId:a.id,move:opt.move,cast:opt.aim,spellId:opt.spellId}]};
   const actual=A.resolveRound(g,[ours,{orders:order.revealed}]);
   assert.equal(actual.units.find(u=>u.owner===1)?.hp,opt.after,champ.name);
   assert.equal(A.orderAP(g,a,ours.orders[0]),opt.ap);
  }
  assert.equal(JSON.stringify(g),before);
  assert.deepEqual(order.orders,[]);
 }
});
test('no opening offer leaks hidden intent or overwrites a committed plan',()=>{
 const g=battle('oh_tipi'),{order,move,marks}=compare(g),[a]=g.units;
 const read=(plan:typeof order|{orders:A.Order[];owned:string[];revealed?:A.Order[]})=>openingChoice(g,a,a.loadout[0],plan,marks,move.at);
 assert.equal(read({...order,revealed:undefined}),undefined);
 assert.equal(read({...order,orders:[{unitId:a.id,guard:true}]}),undefined);
 g.tower.training=undefined;
 assert.equal(read(order),undefined);
});
test('only available opening spells count and lobby previews are private, including eight seats',()=>{
 const people=['oh_tipi','steezo','oh_tipi','treevor_mason','fluup','oll_i','red_baron','s_wayne'].map((id,seat)=>({seat,start:T.towerHeroStart(id),name:'P'+seat,ready:seat===1}));
 const before=JSON.stringify(people);
 const party=openingPairs(people,0);
 assert.equal(party[1].pair?.field,'Steam');
 assert.match(party[1].pair!.rule,/Half spell damage/);
 assert.equal(party[2].pair,undefined);
 assert.equal(party[0].pair,undefined);
 assert.equal(party[0].spell?.id,'water_jet');
 assert.equal(openingPairs(people,1)[0].pair?.field,'Steam');
 assert.equal(openingPairs(people,0,T.towerHeroStart('steezo'))[1].pair,undefined);
 assert.equal(openingPairs(people,0,T.towerHeroStart('steezo'))[2].pair?.field,'Steam');
 assert.equal(JSON.stringify(people),before);
});
test('spell reward stats can differ across eligible heroes even in the same party',()=>{
 const run=T.createTowerRun('FIRE',T.towerHeroStart());
 run.party.push({...T.createTowerRun('MOSS',T.towerHeroStart('oll_i')).party[0],id:'second'});
 const spellId='cauterize';
 const prize=towerRewardPreview(run,{kind:'spell',spellId,name:'Cauterize',description:'',id:'prize',actorId:'hero'});
 assert.ok(prize?.kind==='spell');
 assert.deepEqual(prize.recipients.filter(p=>p.eligible).map(p=>p.cost),[2,3]);
 assert.deepEqual(run.party.map(p=>effectiveSpell(p.championId,spellId,p.affinities).range),[5,4]);
});
