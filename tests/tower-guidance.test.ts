import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {createSharedTowerBattle,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {towerCue,counterShot,towerMoment,surfaceLine,incomingRay} from '../lib/tower-guidance.ts';
import {openingMarks} from '../lib/opening-feedback.ts';

function open(id:string,seed='FROG',count=1){
 const run=T.createTowerRun(seed,T.towerHeroStart(id),count);
 return T.chooseTowerRoom(run,T.towerRoomChoices(run)[0].id);
}
function marks(game:A.SimState){
 return openingMarks(A.towerOpeningIntent(game).orders,(u,s,t)=>A.spellArea(game,u,s,t));
}
const key=(p:A.Point)=>p.q+','+p.r;
const legal=(tiles:A.Point[],at:A.Point)=>tiles.some(t=>key(t)===key(at));
test('all starters can aim on turn one and clear five seeded openings in up to three rounds with legal cues',()=>{
 for(const seed of ['FROG','FIRE','SALT','WISP','MOSS'])
 for(const hero of PLAYABLE_CHAMPIONS){
  let b=T.createTowerSession(open(hero.id,seed)).battle!;
  for(let turn=0;turn<3&&b.winner===null;turn++){
   const [unit]=b.units,id=unit.loadout[0],danger=marks(b),before=JSON.stringify(b);
   const move=towerCue(b,unit,[],danger,'move',id);
   if(move){
    assert.ok(legal(A.legalMoves(b,unit.id),move.at));
    assert.ok(!danger.has(key(move.at)));
   }
   const order:A.Order={unitId:unit.id,move:move?.at};
   const aim=towerCue(b,unit,[order],danger,'cast',id);
   if(!turn)assert.ok(aim,hero.name);
   if(aim){
    assert.ok(legal(A.legalCasts(b,unit.id,order.move,id),aim.at));
    order.spellId=id;
    order.cast=aim.at;
   }else order.guard=true;
   assert.equal(towerCue(b,unit,[order],danger,'cast',id),undefined);
   assert.equal(JSON.stringify(b),before);
   b=A.resolveRound(b,[{orders:[order]},A.towerOpeningIntent(b)]);
  }
  assert.equal(b.winner,0,seed+' · '+hero.name);
 }
});

test('co-op cues respect earlier landings and produce orders each seat can submit',()=>{
 for(const count of [2,8]){
  const entries=PLAYABLE_CHAMPIONS.slice(0,count).map((hero,seat)=>({seat,run:open(hero.id,'JOIN',count)}));
  const game=createSharedTowerBattle(entries),orders:A.Order[]=[],danger=marks(game);
  for(const {seat} of entries){
   const unit=game.units.find(u=>u.id==='seat-'+seat+':hero')!,id=unit.loadout[0];
   const move=towerCue(game,unit,orders,danger,'move',id);
   assert.ok(move);
   assert.ok(!orders.some(o=>o.move&&key(move.at)===key(o.move)));
   const order:A.Order={unitId:unit.id,move:move.at};
   orders.push(order);
   const aim=towerCue(game,unit,orders,danger,'cast',id);
   if(aim){order.cast=aim.at;order.spellId=id}else order.guard=true;
   assert.equal(validateSharedTowerPlan(game,seat,{orders:[order]}).orders[0].unitId,unit.id);
  }
 }
});

test('a water counter against fire previews exactly the resulting steam field, while dodging remains possible',()=>{
 const game=T.createTowerSession(open('oh_tipi','FIRE')).battle!;
 game.round=2;
 game.units.forEach((unit,index)=>{unit.q=index?1:-1;unit.r=0});
 game.cells=game.cells.map(c=>({...c,biome:'plain',height:0}));
 const [unit,enemy]=game.units,rival=A.towerOpeningIntent(game),danger=marks(game);
 assert.ok(danger.has(key(unit)));
 const dodge=towerCue(game,unit,[],danger,'move',unit.loadout[0]);
 assert.ok(dodge&&!danger.has(key(dodge.at)));
 assert.equal(counterShot(game,unit,[{unitId:unit.id,move:dodge.at}],rival),undefined);
 const counter=counterShot(game,unit,[],rival);
 assert.ok(counter);
 assert.equal(counter.result,'Steam');
 assert.equal(key(counter.cue.at),key(enemy));
 const after=A.resolveRound(game,[{orders:[{unitId:unit.id,cast:counter.cue.at,spellId:counter.spellId}]},rival]);
 const moment=towerMoment(after,[unit.id]);
 assert.equal(moment?.title,counter.result);
 assert.deepEqual(moment?.elements,['fire','water']);
 assert.deepEqual(moment?.meeting,{q:0,r:0});
 assert.deepEqual(incomingRay(game,unit,rival,after)[0].to,moment?.meeting);
 assert.equal(surfaceLine(after.cells.find(c=>key(c)==='0,0')!)?.[0],'Steam');
 assert.deepEqual(after.units.map(u=>u.hp),game.units.map(u=>u.hp));
 delete game.tower.training;
 assert.equal(towerCue(game,unit,[],danger,'move',unit.loadout[0]),undefined);
 assert.equal(counterShot(game,unit,[],rival),undefined);
});
