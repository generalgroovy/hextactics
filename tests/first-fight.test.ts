import test from 'node:test';
import assert from 'node:assert/strict';
import {openingBoard,openingForecast,openingScene,openingChoices,changeOpening,openFight} from '../lib/first-fight.ts';
import {firstSpells,playStep,changeSummary} from '../lib/trail-steps.ts';
import {DUEL_STARTERS} from '../lib/quick-duel.ts';
import {startTrail} from '../lib/moontrail.ts';
import {distance} from '../lib/game.ts';

test('all 16 lesson paths use legal shots, the correct field, and a real victory',()=>{
  let count=0;
  const s=openingBoard();
  assert.deepEqual(s.units.slice(0,2).map(u=>u.championId),DUEL_STARTERS);
  for(const a of [0,1])for(const b of [0,1]){
    const {orders,danger,after}=openingForecast(s,[a,b]);
    assert.ok(s.units.slice(0,2).every(u=>danger.some(at=>!distance(at,u))));
    assert.ok(orders.every(o=>o.move&&!danger.some(at=>!distance(at,o.move!))));
    assert.deepEqual(after.units.map(u=>u.hp),[8,8,5,3]);
    const strike=openingForecast(after,[0,0]).after;
    assert.deepEqual(strike.units.map(u=>u.hp),[8,8,2,0]);
    assert.equal(2,strike.lastResolution.filter(e=>e.kind==='defeat'||e.kind==='damage'&&e.unitId===s.units[2].id).length);
    for(const x of [0,1])for(const y of [0,1]){
      const {previous,board}=openingScene([[a,b],[0,0],[x,y]]);
      assert.deepEqual(previous,strike);
      assert.equal(board.winner,0);
      assert.ok(board.units.slice(0,2).every(u=>u.hp>0));
      assert.equal(board.lastResolution.find(e=>e.kind==='clash')?.terrain,x===0?'steam':'fire');
      assert.equal(board.lastResolution.find(e=>e.kind==='damage'&&e.unitId===s.units[2].id)?.amount,y===0?2:3);
      if(!x)assert.equal(board.units[0].hp,8);
      assert.equal(board.lastResolution.filter(e=>e.kind==='fizzle'||e.kind==='bounce').length,0);
      count++;
    }
  }
  assert.equal(count,16);
});
test('a player may change, retry and skip without spending the other player’s turn',()=>{
  const start=openFight();
  assert.throws(()=>changeOpening(start,0,{kind:'lock'}));
  const choice=changeOpening(start,1,{kind:'pick',pick:0})!;
  const ready=changeOpening(choice,1,{kind:'lock'})!;
  const vote=changeOpening(ready,0,{kind:'skip'})!;
  assert.deepEqual(vote.ready,[false,true]);assert.deepEqual(start,openFight());
  assert.equal(changeOpening(vote,1,{kind:'skip'}),undefined);
  assert.deepEqual(changeOpening(vote,0,{kind:'stay'}),ready);
  assert.equal(openingChoices(openingBoard(),0).length,2);
});
test('guided planning exposes the whole kit on demand and keeps a chosen spell visible',()=>{
 const state=startTrail('FIRE1',[...DUEL_STARTERS]).battle,hero=state.units[0],kit=hero.loadout;
 const before=structuredClone(state);
 assert.equal(firstSpells(state,hero,kit,null,0,false).length,1);
 assert.equal(firstSpells(state,hero,kit,null,1,false).length,2);
 assert.deepEqual(firstSpells(state,hero,kit,null,2,false),kit);
 assert.deepEqual(firstSpells(state,hero,kit,null,0,true),kit);
 assert.ok(firstSpells(state,hero,kit,kit[3],0,false).includes(kit[3]));
 assert.equal(playStep(true,null),'move');
 assert.equal(playStep(false,null,{unitId:hero.id}),'cast');
 assert.equal(playStep(false,kit[0]),'aim');
 assert.equal(playStep(false,null,{unitId:hero.id,guard:true}),'ready');
 assert.deepEqual(state,before);
 assert.equal(changeSummary(state,state),'Everyone keeps their health.');
});
