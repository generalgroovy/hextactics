import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,openingBattle,rewards,saveReward,step,type Run} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';
import {entryHealth,reserveBonus} from '../lib/forge/journey.ts';
import {suggestions} from '../lib/forge/crossing.ts';

function players(n=2,floor=7){
 const build=(hero:string)=>({name:'',hero,sign:'comet' as const});
 let r=begin('TIDE',build('oh_tipi'),true);
 for(let i=1;i<n;i++)r=enroll(r,build('steezo'));
 if(n>2)r=step(r,0,{op:'mode',linked:false,floor:1});
 r=step(r,0,{op:'start',floor:1});
 r.floor=floor;
 for(const s of r.seats){
  s.routes=Array(floor-1).fill(1);
  if(floor>2)s.allies=['haara'];
 }
 return r;
}
const enter=(r:Run,lanes:number[])=>lanes.reduce((run,lane,seat)=>
 step(run,seat,{op:'lock',floor:r.floor,lane}),r);
// Score the hand-off through real room launches and reward transitions.
function clear(r:Run,save=false){
 for(const f of r.fronts)if(f.game)f.game.winner='party';
 for(const {seat} of r.seats){
  const id=rewards(r,r.seats[seat])[0].id;
  r=save?saveReward(r,seat):step(r,seat,{op:'prize',id,floor:r.floor});
 }
 return r;
}
test('two recruits returning from separate fights lend 2 HP for the next fight only',()=>{
 const r=clear(enter(players(),[1,2]));
 assert.equal(r.floor,8);
 const d=doors(r.seed,r.floor,r.rules)[1];
 const base=openingBattle({...r,currents:undefined},d,r.seats);
 const preview=openingBattle(r,d,r.seats);
 const live=enter(r,[1,1]).fronts[0].game!;
 assert.deepEqual(preview,live);
 assert.deepEqual(live.tiles,base.tiles);
 assert.deepEqual(live.units.filter(u=>u.seat<0),base.units.filter(u=>u.seat<0));
 for(const s of r.seats){
  assert.equal(reserveBonus(r,s,r.seats),2);
  assert.equal(reserveBonus(r,s,[s]),0);
  assert.equal(reserveBonus({...r,currents:undefined},s,r.seats),0);
  const u=live.units.find(u=>u.seat===s.seat)!;
  assert.equal(u.maxHp,base.units.find(v=>v.id===u.id)!.maxHp+2);
  assert.equal(entryHealth(r,s,s.hero,r.seats).hp,u.hp);
  assert.equal(entryHealth(r,s,s.hero,r.seats,true).hp,u.hp-2);
 }
 const next=clear(enter(r,[1,1]));
 assert.ok(next.seats.every(s=>!s.reserveReady));
});
test('a newly recruited champion, a deferred reward or a camp cannot supply a missing fighter',()=>{
 const first=clear(enter(players(2,2),[0,1]));
 assert.ok(first.seats.every(s=>s.allies.length&&!s.reserveReady));
 const r=players(2,6);
 const camp=doors(r.seed,r.floor,r.rules).find(d=>d.kind==='camp')!;
 const mixed=clear(enter(r,[1,camp.lane]));
 assert.ok(mixed.seats[0].reserveReady&&!mixed.seats[1].reserveReady);
 assert.equal(reserveBonus(mixed,mixed.seats[0],mixed.seats),0);
 const late=clear(enter(players(2,2),[0,1]),true);
 assert.ok(late.seats.every(s=>s.saved?.length&&!s.reserveReady));
 const old=clear(enter({...players(),currents:undefined},[1,2]));
 assert.ok(old.seats.every(s=>!s.reserveReady));
});
test('eight regrouping players only reward the two returning recruits and show accurate Free climb HP',()=>{
 const r=clear(enter(players(8),[0,2,1,1,1,1,1,1]));
 assert.deepEqual(r.seats.map(s=>reserveBonus(r,s,r.seats)),[2,2,0,0,0,0,0,0]);
 assert.equal(reserveBonus(r,r.seats[0],[r.seats[0],{...r.seats[1],retired:true}]),0);
 r.seats[0].wounds={[r.seats[0].hero]:3};
 r.seats[0].fatigue={[r.seats[0].hero]:3};
 const live=frontOf(enter(r,Array(8).fill(1)),0)!.game!;
 for(const s of r.seats){
  const view=entryHealth(r,s,s.hero,r.seats),u=live.units.find(v=>v.seat===s.seat)!;
  assert.equal(view.hp,u.hp);assert.equal(view.max,u.maxHp);
 }
});
test('a duo avoids doubles only after scouting both ordinary fights, and a player pick comes first',()=>{
 const r=players(2,4);
 const fights=doors(r.seed,4,r.rules).filter(d=>d.kind==='battle');
 const side=fights.find(d=>d.lane!==1)!,centre=fights.find(d=>d.lane===1)!;
 r.seats[1].allies=[centre.enemies[0]];
 r.scouts={[side.lane]:[1]};
 assert.equal(suggestions(r),undefined);
 r.scouts[1]=[1];
 assert.deepEqual(suggestions({...r,currents:undefined}),[side.lane,1]);
 assert.deepEqual(suggestions(r),[1,side.lane]);
 const picked=step(r,1,{floor:4,op:'pick',lane:1});
 assert.deepEqual(suggestions(picked),[side.lane,1]);
});
