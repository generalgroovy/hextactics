import test from 'node:test';
import assert from 'node:assert/strict';
import {alive,begin,enroll,facts,frontOf,intents,Invalid,knownOrders,liveSeats,playableKit,rewards,step,type Build,type Move} from '../lib/forge/run.ts';
import {choose} from '../lib/forge/ai.ts';
import {corners,cost,resolve,targets} from '../lib/forge/engine.ts';
import {doors} from '../lib/forge/world.ts';
import {heroes} from '../lib/forge/content.ts';
import type {Order} from '../lib/forge/model.ts';

const ids=['oh_tipi','steezo','s_wayne','treevor_mason','ha_rekt','oll_i','wa_bidi','red_baron'];
const build=(n=0):Build=>({hero:ids[n],kit:[...heroes[ids[n]].kit],name:'  Player '+n+'  '});
function session(size=2,founder=build()){
 let state=begin('FIRE',founder,size>1);
 for(let i=1;i<size;i++)state=enroll(state,build(i));
 function act(seat:number,m:Move){
  const before=JSON.stringify(state);
  const next=step(state,seat,{...m,floor:state.floor});
  assert.equal(JSON.stringify(state),before);
  state=next;
 }
 function reject(seat:number,m:Move){
  const before=structuredClone(state);
  assert.throws(()=>act(seat,m),Invalid);
  assert.deepEqual(state,before);
 }
 const room=(seat=0)=>frontOf(state,seat)!;
 const lock=(...lanes:number[])=>lanes.forEach((lane,i)=>act(i,{op:'lock',lane}));
 function complete(seat=0){
  let f=room(seat),turns=0;
  while(f.game&&!f.game.winner){
   assert.ok(++turns<=20,'Stalled encounter');
   const plans=choose(f.game,'party');
   for(const player of f.seats){
    const fighters=alive(f.game,player);
    if(fighters.length)act(player,{op:'ready',round:f.game.round,orders:plans.filter(o=>fighters.some(u=>u.id===o.unit))});
   }
   f=room(seat);
  }
  if(f.game)assert.equal(f.game.winner,'party');
 }
 function claim(seat:number,slot=0){
  const p=rewards(state,state.seats[seat])[slot];
  act(seat,{op:'prize',id:p.id,slot:3});
  return p;
 }
 if(size>1)act(0,{op:'start'});
 return {get run(){return state},act,reject,room,lock,complete,claim};
}
function trained(size=2,founder=build()){
 const v=session(size,founder);
 for(let i=1;i<=2;i++){
  v.lock(...Array<number>(size).fill(1));
  assert.equal(alive(v.room().game!,0)[0].spells.length,i);
  v.complete();
  for(let seat=0;seat<size;seat++)assert.equal(v.claim(seat).kind,i===1?'perk':'hero');
 }
 return v;
}

test('build, lobby ownership and eight places are enforced before map entry',()=>{
 assert.throws(()=>begin('bad seed',build()),Invalid);
 assert.equal(playableKit('oh_tipi',['tide','jet','current','freeze']),false);
 assert.equal(playableKit('oh_tipi',['jet','jet','current','freeze']),false);
 assert.throws(()=>begin('FIRE',{...build(),name:'<>'}),Invalid);
 let r=begin('FIRE',build(),true);
 assert.equal(r.seats[0].name,'Player 0');
 assert.throws(()=>step(r,0,{op:'start',floor:1}),Invalid);
 for(let i=1;i<8;i++)r=enroll(r,build(i));
 assert.throws(()=>enroll(r,build(0)),Invalid);
 assert.throws(()=>step(r,1,{op:'start',floor:1}),Invalid);
 r=step(r,0,{op:'leave',floor:1});
 assert.deepEqual(liveSeats(r).map(s=>s.seat),[1,2,3,4,5,6,7]);
 r=enroll(r,build(0));assert.equal(liveSeats(r).length,8);
 assert.throws(()=>step(r,0,{op:'start',floor:1}),Invalid);
 r=step(r,1,{op:'start',floor:1});
 assert.equal(r.phase,'map');
 assert.throws(()=>enroll(r,build()),Invalid);
});

test('scouts reveal different shared clues and a full room costs no further clues',()=>{
 const v=session(8);
 assert.deepEqual(v.run.scouts,{});
 v.act(0,{op:'scout',lane:1});
 v.reject(0,{op:'scout',lane:0});
 for(const seat of [1,2])v.act(seat,{op:'scout',lane:1});
 assert.deepEqual(v.run.scouts[1].slice().sort(),[0,1,2]);
 assert.equal(facts(doors('FIRE',1)[1]).length,3);
 v.reject(3,{op:'scout',lane:1});
 assert.equal(v.run.seats[3].clues,1);
 v.act(3,{op:'scout',lane:0});
 v.act(0,{op:'pick',lane:2});
 v.act(1,{op:'lock',lane:1});
 v.reject(1,{op:'pick',lane:0});
 v.act(1,{op:'unlock'});
 v.lock(0,1,1,2,1,2,2);
 assert.equal(v.run.phase,'map');
 assert.equal(v.run.fronts.length,0);
 v.act(7,{op:'lock',lane:0});
 assert.deepEqual(v.run.fronts.map(f=>f.seats),[[0,7],[1,2,4],[3,5,6]]);
 assert.equal(v.room(1),v.room(4));
 assert.notEqual(v.room(0),v.room(1));
});

test('a split gives the reunited party an opening report without consuming AP',()=>{
 const v=trained();
 const camp=doors(v.run.seed,v.run.floor).find(d=>d.kind==='camp')!;
 v.lock(1,camp.lane);
 v.complete(0);v.claim(0);v.claim(1);
 v.lock(1,1);
 const f=v.room();
 assert.equal(f.reports.length,1);
 assert.deepEqual(f.reports[0],choose(f.game!,'foes')[0]);
 assert.deepEqual(f.spent,{});
});

test('different rooms finish independently and claims wait for the other room',()=>{
 const v=session();
 v.lock(0,2);
 const other=structuredClone(v.room(1));
 v.reject(0,{op:'plan',round:1,orders:[{unit:alive(other.game!,1)[0].id,guard:true}]});
 v.complete(0);
 assert.deepEqual(v.room(1),other);
 v.reject(0,{op:'prize',id:'invented'});
 const pick=v.claim(0);
 assert.ok(v.run.seats[0].perks.includes(pick.value));
 assert.equal(v.run.phase,'rooms');
 assert.equal(v.run.floor,1);
 v.reject(0,{op:'prize',id:pick.id});
 v.reject(1,{op:'prize',id:pick.id});
 v.complete(1);v.claim(1);
 assert.equal(v.run.floor,2);
 assert.equal(v.run.phase,'map');
 assert.deepEqual(v.run.seats.map(s=>s.routes),[[0],[2]]);
 assert.deepEqual(v.run.seats.map(s=>s.paths),[[0,1],[1,2]]);
 assert.deepEqual(v.run.fronts,[]);
 assert.deepEqual(v.run.scouts,{});
 assert.throws(()=>step(v.run,0,{op:'lock',floor:1,lane:1}),Invalid);
 v.reject(0,{op:'lock',lane:2});
 v.lock(1,1);
 assert.equal(v.room(1),v.room(0));
});

test('shared plans belong to their author. Ready waits, undo and stale packets cannot replay',()=>{
 const v=session();v.lock(1,1);
 const b=v.room().game!,unit=alive(b,0)[0].id,other=alive(b,1)[0].id;
 const plan=(orders:Order[])=>({op:'plan',round:1,orders} as const);
 v.reject(0,plan([{unit:other}]));
 v.reject(0,plan([{unit:b.units.find(u=>u.seat<0)!.id}]));
 v.reject(0,plan([{unit},{unit}]));
 v.reject(0,plan([{unit,move:{q:3.5,r:0}}]));
 v.act(0,plan([{unit,guard:true}]));
 v.act(1,plan([{unit:other,guard:true}]));
 assert.equal(v.room().draft.length,2);
 v.act(0,plan([]));
 assert.deepEqual(v.room().draft,[{unit:other,guard:true}]);
 const ready:Move={op:'ready',round:1,orders:[]};
 v.act(0,ready);
 assert.deepEqual(v.room().ready,[0]);
 assert.equal(v.room().game!.round,1);
 v.reject(0,plan([]));
 v.reject(0,{op:'unlock'});
 v.act(0,{op:'unlock',round:1});
 assert.deepEqual(v.room().ready,[]);
 v.act(1,ready);
 v.act(0,ready);
 assert.equal(v.room().game!.round,2);
 const replay=v.room().replay!;
 assert.deepEqual(replay.before,b);
 assert.deepEqual(replay.events,resolve(replay.before,replay.orders).events);
 assert.equal(replay.orders.filter(o=>o.guard).length,2);
 assert.deepEqual(v.room().ready,[]);
 v.reject(0,plan([]));
});

test('an accepted trade moves one item. Split players must reconnect before offering',()=>{
 const v=session();
 v.lock(0,2);v.complete(0);v.complete(1);
 const p=v.claim(0);
 const index=rewards(v.run,v.run.seats[1]).findIndex(x=>x.value!==p.value);
 v.claim(1,index);
 const offer:Move={op:'offer',to:1,perk:p.value},take:Move={op:'take',from:0,perk:p.value};
 v.reject(0,offer);
 v.act(0,{op:'pick',lane:1});v.act(1,{op:'pick',lane:1});v.act(0,offer);
 v.act(0,{op:'cancel'});v.reject(1,take);
 v.act(0,offer);v.act(1,{op:'pick',lane:2});v.reject(1,take);
 v.act(1,{op:'pick',lane:1});v.act(0,offer);
 v.reject(0,take);v.act(1,take);v.reject(1,take);
 assert.ok(!v.run.seats[0].perks.includes(p.value));
 assert.ok(v.run.seats[1].perks.includes(p.value));
});

test('a recruit unlocks a second scout, switching preserves both kits, a solo room deploys both',()=>{
 const v=trained(1),start=structuredClone(v.run.seats[0]);
 assert.equal(start.clues,2);
 assert.equal(start.allies.length,1);
 v.act(0,{op:'switch'});
 assert.equal(v.run.seats[0].hero,start.allies[0]);
 assert.deepEqual(v.run.seats[0].kit,start.reserves[start.allies[0]]);
 v.act(0,{op:'switch'});
 assert.deepEqual(v.run.seats[0],start);
 v.lock(1);
 const pair=alive(v.room().game!,0);
 assert.equal(pair.length,2);
 for(const fighter of pair)assert.ok(fighter.spells.includes(heroes[fighter.hero].signature));
});

test('scouting pays once, reveals exactly the fired order to teammates and resets each round',()=>{
 const v=trained();
 v.lock(1,1);
 const b=v.room().game!,u=alive(b,0)[0],other=alive(b,1)[0],foes=choose(b,'foes');
 assert.equal(alive(b,0).length,1);
 assert.deepEqual(knownOrders(v.room()),[]);
 assert.ok(intents(b).every(i=>!('aim' in i)&&!('spell' in i)));
 const spell:Order={unit:u.id,action:'cast',spell:u.spells[0],guard:true};
 spell.via=corners(b,spell)[0];spell.aim=targets(b,spell)[0];
 assert.equal(cost(b,spell),4);
 const read:Move={op:'read',round:1,unit:u.id,target:foes[0].unit};
 v.act(0,{op:'plan',round:1,orders:[spell]});
 v.reject(0,read);
 v.act(0,{op:'plan',round:1,orders:[]});
 v.reject(1,read);v.act(0,read);
 assert.deepEqual(knownOrders(v.room(1)),[foes[0]]);
 assert.equal(v.room().spent[u.id],1);
 v.reject(1,{...read,unit:other.id});
 v.reject(0,{op:'ready',round:1,orders:[spell]});
 v.act(0,{op:'ready',round:1,orders:[{...spell,guard:false}]});
 v.act(1,{op:'ready',round:1,orders:[]});
 assert.deepEqual(v.room().replay!.orders.find(o=>o.unit===foes[0].unit),foes[0]);
 assert.deepEqual(v.room().spent,{});
 assert.deepEqual(v.room().reports,[]);
 v.reject(0,read);
});

test('a spell reward replaces exactly the chosen slot and follows the right hero through switches',()=>{
 const v=trained(2,{name:'Leaf',hero:'leaf_hidden',kit:heroes.leaf_hidden.kit});v.lock(1,1);v.complete();
 const before=[...v.run.seats[0].kit];
 const spell=rewards(v.run,v.run.seats[0]).find(p=>p.kind==='spell')!;
 v.reject(0,{op:'prize',id:spell.id});
 v.reject(0,{op:'prize',id:spell.id,slot:4});
 v.act(0,{op:'prize',id:spell.id,slot:2});
 v.claim(1);
 const expected=[...before];expected[2]=spell.value;
 assert.deepEqual(v.run.seats[0].kit,expected);
 v.act(0,{op:'switch'});v.act(0,{op:'switch'});
 assert.deepEqual(v.run.seats[0].kit,expected);
});

test('camp can claim immediately while its friends still have a battle',()=>{
 const v=trained();
 const rest=doors(v.run.seed,v.run.floor).find(d=>d.kind==='camp')!;
 v.lock(rest.lane,1);
 assert.equal(v.room().game,undefined);
 assert.ok(v.room(1).game);
 v.claim(0);
 assert.equal(v.run.phase,'rooms');
 v.act(1,{op:'leave'});
 assert.equal(v.run.phase,'map');
 assert.equal(v.run.floor,4);
 assert.equal(liveSeats(v.run).length,1);
 v.reject(0,{op:'leave'});
});

test('leaving after a teammate falls never strands a room without a controllable character',()=>{
 const v=trained();v.lock(1,1);
 // Start from a saved downed seat and a living partner, then disconnect
 // that partner. No remaining human can submit a ready order.
 alive(v.room().game!,0)[0].hp=0;
 v.act(1,{op:'leave'});
 assert.ok(v.room().game!.winner);
});
