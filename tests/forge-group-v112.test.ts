import assert from 'node:assert/strict';
import test from 'node:test';
import {begin,enroll,frontOf,Invalid,liveSeats,step,type Run,type Move} from '../lib/forge/run.ts';
import {canLock,crossing,routeAdvice,routeOutlook,suggestions} from '../lib/forge/crossing.ts';
import {doors} from '../lib/forge/world.ts';
import {heroes} from '../lib/forge/content.ts';

const act=(r:Run,seat:number,m:Move)=>step(r,seat,{...m,floor:r.floor});
function fork(size:number,seed='TIDE',free=false){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin(seed,build('oh_tipi'),true);
 for(const hero of Object.keys(heroes).slice(1,size))r=enroll(r,build(hero));
 if(free)r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=8;
 for(const s of r.seats){
  s.routes=Array(7).fill(1);s.clues=2;
  s.allies=['haara'];s.reserves.haara=heroes.haara.kit;
 }
 return r;
}
const ready=(r:Run,layout:number[])=>liveSeats(r).filter(s=>!s.locked)
 .reduce((state,s)=>act(state,s.seat,{op:'lock',lane:layout[s.seat]}),r);

test('only new large Crossings cover the final fork, and the summit is a reunion',()=>{
 const old=fork(8);delete old.currents;
 for(const r of [old,fork(5),fork(8,'FIRE',true)]){
  assert.equal(crossing(r),undefined);
  assert.equal(ready(r,r.seats.map(()=>1)).fronts.length,1);
 }
 for(const n of [6,7,8]){
  const r=fork(n);
  assert.deepEqual(crossing(r),{start:8,next:false,goal:3,earned:0,planned:0,remaining:3});
  assert.throws(()=>ready(r,r.seats.map(s=>s.seat%2)),Invalid);
  const plan=suggestions(r)!;
  assert.equal(ready(r,plan).fronts.length,3);
  for(const s of r.seats){s.routes.push(plan[s.seat]);s.paths=[1]}
  r.floor=9;
  assert.equal(crossing(r),undefined);
  const summit=ready(r,r.seats.map(()=>1));
  assert.equal(summit.fronts.length,1);
  assert.ok(summit.fronts[0].game?.reunion);
 }
});

test('the last fork respects hidden doors and scouts. The spare seat can change wings without scaling the fight',()=>{
 const blind=fork(8);
 const mirror=['FIRE','GALE','CRAG','MOSS','INK'].find(s=>doors(s,8,2)[0].kind!==doors(blind.seed,8,2)[0].kind);
 assert.ok(mirror);
 const other=fork(8,mirror);
 assert.deepEqual(suggestions(blind),suggestions(other));
 assert.equal(routeOutlook(blind),routeOutlook(other));
 for(const r of [blind,other]){
  const seen=act(act(r,0,{op:'scout',lane:0}),1,{op:'scout',lane:2});
  const elite=doors(r.seed,8,2).find(d=>d.kind==='elite')!.lane;
  const plan=suggestions(seen)!;
  const {counts}=routeAdvice(seen,0,plan);
  assert.equal(counts[2-elite],1);
  assert.ok(counts[elite]>=3&&counts[1]>=3);
  const from=counts[1]===4?1:elite,to=from===1?elite:1;
  const seat=plan.indexOf(from),moved=plan.slice();
  moved[seat]=to;
  const a=frontOf(ready(seen,plan),seat)!;
  const b=ready(seen,moved).fronts.find(f=>f.door.lane===from)!;
  assert.equal(a.seats.length,b.seats.length+1);
  assert.deepEqual(a.door,b.door);
  assert.deepEqual(a.game!.tiles,b.game!.tiles);
  assert.deepEqual(a.game!.units.filter(u=>u.seat<0),b.game!.units.filter(u=>u.seat<0));
 }
});

test('a scouted camp rotates its volunteer on a tie, while picks and commitments take priority',()=>{
 const r=fork(7);
 const camp=doors(r.seed,8,2).find(d=>d.kind==='camp')!.lane;
 const seen=act(r,0,{op:'scout',lane:camp});
 const prior=suggestions(seen)!.indexOf(camp);
 assert.ok(prior>=0);
 const old=doors(r.seed,6,2).find(d=>d.kind==='camp')!.lane;
 seen.seats[prior].routes[5]=old;
 assert.notEqual(suggestions(seen)![prior],camp);
 const blind=structuredClone(r);
 blind.seats[prior].routes[5]=old;
 assert.deepEqual(suggestions(blind),suggestions(r));
 for(const op of ['pick','lock'] as const){
  const chosen=act(seen,prior,{op,lane:camp});
  assert.equal(suggestions(chosen)![prior],camp);
 }
});

test('a scouted two-person fight gets a healer plus a different role without overriding a request',()=>{
 const r=fork(6);
 for(const s of r.seats)s.kit=s.seat<2?['jet','tide']:['gust','stone'];
 const seen=act(act(act(r,0,{op:'scout',lane:0}),1,{op:'scout',lane:1}),2,{op:'scout',lane:2});
 const mix=suggestions(seen)!;
 const centre=seen.seats.filter(s=>mix[s.seat]===1);
 assert.equal(centre.length,2);
 assert.equal(centre.filter(s=>s.kit.includes('tide')).length,1);
 const party=act(act(seen,0,{op:'pick',lane:1}),1,{op:'pick',lane:1});
 assert.deepEqual(suggestions(party)!.slice(0,2),[1,1]);
});

test('a late departure cannot strand a party or count a departed player as a covered door',()=>{
 let r=fork(8);
 for(const s of r.seats.slice(1)){s.routes[6]=0;s.paths=[0,1]}
 // Only seat zero can reach the east. Leaving removes that path from the goal.
 assert.equal(canLock(r,0,0),false);
 r=act(r,0,{op:'lock',lane:2});
 r=act(r,1,{op:'lock',lane:0});
 r=act(r,0,{op:'leave'});
 assert.deepEqual(crossing(r),{start:8,next:false,goal:2,earned:0,planned:1,remaining:1});
 assert.equal(suggestions(r)![1],0);
 assert.deepEqual(ready(r,suggestions(r)!).fronts.map(f=>f.door.lane),[0,1]);

 // A different departure leaves all three doors in reach but a prior
 // lock now needs to move. The party keeps picks and can reassign them.
 let late=fork(7);
 for(let i=0;i<5;i++)late=act(late,i,{op:'lock',lane:1});
 late=act(late,5,{op:'leave'});
 assert.ok(liveSeats(late).every(s=>!s.locked));
 assert.equal(late.seats[0].lane,1);
 assert.equal(ready(late,suggestions(late)!).fronts.length,3);
});
