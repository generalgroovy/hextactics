import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,liveSeats,step,Invalid,knownOrders,type Run,type Move} from '../lib/forge/run.ts';
import {battle,doors,prizes} from '../lib/forge/world.ts';
import {canLock,crossing,suggestions} from '../lib/forge/crossing.ts';
import {arrive,reunionGift,travel,trailHealth,strainAfter} from '../lib/forge/journey.ts';
import {cover} from '../lib/forge/recovery.ts';
import {heroes} from '../lib/forge/content.ts';
import {defaultSign} from '../lib/forge/schools.ts';
import {weapons} from '../lib/forge/weapons.ts';
import {paint,tickFields} from '../lib/forge/terrain.ts';
import {icy,flooded} from '../lib/forge/geometry.ts';
import {corners,targets,resolve} from '../lib/forge/engine.ts';
import type {Beat} from '../lib/forge/model.ts';

const act=(r:Run,i:number,m:Move)=>step(r,i,{...m,floor:r.floor});
function ready(n:number,floor=4,free=false,seed='FIRE'){
 const build=(hero:string)=>({name:'',hero,sign:defaultSign(hero)});
 let r=begin(seed,build('oh_tipi'),true);
 for(let i=1;i<n;i++)r=enroll(r,build(Object.keys(heroes)[i]));
 if(free)r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats)s.routes=Array(floor-1).fill(1);
 return r;
}
const lock=(r:Run,lanes:number[])=>liveSeats(r).reduce((a,s)=>act(a,s.seat,{op:'lock',lane:lanes[s.seat]}),r);

test('the middle crossing for four friends asks for four doors only in new runs',()=>{
 const r=ready(4);
 assert.equal(crossing(r)?.goal,4);
 assert.equal(crossing(ready(4,6))?.goal,3);
 assert.equal(crossing(ready(4,3))?.goal,3);
 assert.equal(crossing(ready(5,2))?.goal,4);
 assert.equal(crossing(ready(7))?.goal,5);
 assert.equal(crossing({...r,trail:undefined})?.goal,3);
 assert.equal(crossing(ready(4,4,true)),undefined);
 assert.ok(!ready(2,4,true).endurance);
 const a=act(act(act(r,0,{op:'lock',lane:0}),1,{op:'lock',lane:0}),2,{op:'lock',lane:0});
 assert.ok(!canLock(a,3,0));assert.throws(()=>cover(a,a.seats[3],0),Invalid);
 assert.equal(cover(a,a.seats[3],1).fronts.length,2);
 assert.ok(canLock(act(a,0,{op:'unlock'}),3,0));
 const departed=act(a,3,{op:'leave'});
 assert.equal(departed.fronts.length,1);
});

test('the group suggestion is legal in either half of all crossings, including a disappearing seat',()=>{
 for(let n=3;n<=8;n++)for(const start of [2,4,6]){
  const a=ready(n,start),plan=suggestions(a)!;
  assert.ok(plan);
  const split=lock(a,plan);
  const second=ready(n,start+1);
  for(const s of second.seats){
   s.routes[start-1]=plan[s.seat];s.paths=frontOf(split,s.seat)!.door.paths;
  }
  for(const b of [second,act(second,1,{op:'leave'})]){
   if(!crossing(b))continue;
   const advised=suggestions(b)!;
   assert.equal(lock(b,advised).phase,'rooms');
   const [first]=liveSeats(b);
   const one=act(b,first.seat,{op:'lock',lane:advised[first.seat]});
   assert.equal(suggestions(one)![first.seat],advised[first.seat]);
  }
 }
});

test('hidden opponents cannot affect group suggestions. A revealed elite gets the spare player',()=>{
 const seeds=['INK','TIDE','CRAG','GALE','FIRE','MOSS'];
 for(const seed of seeds){
  const r=ready(5,5,false,seed);
  assert.deepEqual(suggestions(r),suggestions(ready(5,5)));
  const elite=doors(seed,5,r.rules).find(d=>d.kind==='elite')!.lane;
  const before=structuredClone(r);
  r.scouts[elite]=[0,2];
  assert.deepEqual(suggestions(r),suggestions(before));
  r.scouts[elite].push(1);
  const plan=suggestions(r)!;
  assert.equal(plan.filter(l=>l===elite).length,3);
  assert.deepEqual(lock(r,plan).fronts.map(f=>f.seats.length).sort(),[1,1,3]);
 }
 const paired=ready(5);
 const two=suggestions(paired)!;
 assert.deepEqual(lock(paired,two).fronts.map(f=>f.seats.length).sort(),[2,3]);
});

test('reunion gifts come from another route, ignore ready order and never expose the other room',()=>{
 const r=ready(4,8);
 r.seats[1].routes[6]=0;r.seats[1].weapons=['staff'];r.seats[1].hands={[r.seats[1].hero]:'staff'};
 const shots=r.seats.map(s=>reunionGift(s,r.seats)?.element);
 assert.equal(shots[0],weapons.staff.element);
 assert.deepEqual(shots,r.seats.map(s=>reunionGift(s,r.seats.slice().reverse())?.element));
 const round=lock(r,[1,1,1,1]),g=round.fronts[0].game!;
 assert.ok(g.reunion);
 assert.equal(knownOrders(round.fronts[0]).length,1);
 assert.deepEqual(g.units.filter(u=>u.seat>=0).map(u=>u.echo),shots);
 assert.ok(round.seats.every(s=>s.reunions===1));
 assert.ok(!lock({...r,trail:undefined},[1,1,1,1]).fronts[0].game!.units.some(u=>u.echo));
 assert.ok(!lock(ready(4,8),[1,1,1,1]).fronts[0].game!.units.some(u=>u.echo));
 const early=ready(2,2);early.seats[0].routes=[0];
 assert.ok(!lock(early,[1,1]).fronts[0].game!.units.some(u=>u.echo));
});

test('Free climb preserves a route of choice. Only the party carries wounds and healing into the same room',()=>{
 const r=ready(5,5,true),s=r.seats[0],id=s.hero;
 const d=doors(r.seed,5,r.rules)[1];
 s.wounds={[id]:6};
 const open=lock(r,Array(5).fill(1)),board=open.fronts[0].game!;
 assert.equal(board.units[0].hp,trailHealth(s,id).hp);
 const clean=battle(r.seed,d,r.seats);
 assert.deepEqual(board.units.filter(u=>u.seat<0),clean.units.filter(u=>u.seat<0));
 assert.deepEqual(board.tiles,clean.tiles);
 r.seats[2].routes[3]=0;
 const healed=lock(r,Array(5).fill(1)).fronts[0].game!;
 assert.equal(healed.units[0].hp,board.units[0].hp+6);
 assert.equal(trailHealth(s,id,true).hp,healed.units[0].hp);
 assert.equal(lock(r,[1,1,0,1,1]).fronts.find(f=>f.door.lane===1)!.game!.units[0].hp,board.units[0].hp);
 const bench=r.seats[2].hero;
 s.allies=[bench];s.wounds![bench]=3;
 travel(s,board,2);
 assert.equal(s.wounds![bench],undefined);
 assert.equal(s.wounds![id],8);
 board.units[0].hp=0;travel(s,board,4);
 assert.equal(trailHealth(s,id).hp,1);
 travel(s);
 assert.equal(s.wounds,undefined);
 const fight=battle(r.seed,d,[s]);
 arrive(r,fight,[s]);
 assert.equal(fight.units[1].hp,fight.units[1].maxHp);
});

test('three friendly hits tax departure once per extra caster without counting rival overhits or changing combat',()=>{
 const b=lock(ready(4,4,true),Array(4).fill(1)).fronts[0].game!;
 const hit=(actor:string):Beat=>({phase:'impact',kind:'excess',actor,target:'e1',to:{q:0,r:0}});
 const clone=structuredClone(b);
 assert.equal(strainAfter(0,b,[hit('p1'),hit('p1'),hit('e1')]),2);
 assert.equal(strainAfter(2,b,[hit('p2'),hit('p3')]),4);
 assert.equal(strainAfter(0,{...b,floor:2},[hit('p1')]),0);
 assert.equal(strainAfter(0,{...b,floor:9},[hit('p1')]),0);
 assert.deepEqual(b,clone);
});

test('new expedition rules still give one immutable battlefield and one prize draft per seat, for 1–8 players',()=>{
 const seed='PLAIN',party=ready(8).seats;
 for(let floor=1;floor<=9;floor++)for(const d of doors(seed,floor,2)){
  if(d.kind==='camp')continue;
  const first=battle(seed,d,party.slice(0,1)),offers=prizes(seed,d,party[0]);
  for(let size=2;size<=8;size++){
   const other=battle(seed,d,party.slice(0,size));
   assert.deepEqual(first.tiles,other.tiles);
   assert.deepEqual(first.units.filter(u=>u.seat<0),other.units.filter(u=>u.seat<0));
   assert.deepEqual(first.find,other.find);
   assert.deepEqual(offers,prizes(seed,d,party[0]));
  }
 }
});

test('the first battle blocks a premature Bend at the command boundary',()=>{
 const r=lock(ready(2,1),[1,1]),g=r.fronts[0].game!;
 const cast={unit:'p0',action:'cast' as const,spell:'jet'};
 const via=corners(g,cast)[0],aim=targets(g,{...cast,via})[0];
 assert.ok(via&&aim);
 assert.throws(()=>act(r,0,{op:'plan',round:1,orders:[{...cast,aim,via}]}),/floor two/);
});

test('a third path turns rescue into a heal as well as a shield, with normal dusk limits',()=>{
 const party=ready(5,3),camp=doors('FIRE',3,2).find(d=>d.kind==='camp')!.lane;
 party.seats[0].routes[1]=camp; // two rooms were cleared on floor two
 for(const three of [false,true])for(const round of [1,9]){
  const r=lock(party,[camp,1,three?2-camp:1,1,1]),room=frontOf(r,1)!;
  const g=room.game!,u=g.units.find(x=>x.id==='p1')!;
  u.hp-=4;g.round=round;
  const m={op:'aid' as const,round,door:room.door.id,target:u.id};
  const assisted=act(r,0,m);
  const a=frontOf(assisted,1)!.game!;
  assert.equal(!!a.aid![0].heal,three);
  const events=resolve(a,[]).events;
  const heal=events.find(e=>e.kind==='heal'&&e.target===u.id);
  assert.equal(heal?.amount??0,three?(round===9?1:2):0);
  assert.ok(events.some(e=>e.kind==='aid'&&e.target===u.id));
  assert.equal(assisted.seats[0].shields,1);
  assert.throws(()=>act(assisted,0,m),Invalid);
 }
});

test('native water contributes to Black Ice for movement until the Dark timer ends',()=>{
 const b=lock(ready(2,4),[1,1]).fronts[0].game!,tile=b.tiles[0];
 Object.assign(tile,{ground:'water',field:undefined,ttl:undefined,remaining:undefined});
 paint(b,[{centre:tile,elements:['dark'],radius:0}],[]);
 assert.deepEqual(tile.remaining,{dark:3});
 assert.ok(icy(tile)&&!flooded(tile));
 for(let step=0;step<3;step++)tickFields(b);
 assert.ok(flooded(tile)&&!icy(tile));
});
