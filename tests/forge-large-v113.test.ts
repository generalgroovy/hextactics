import assert from 'node:assert/strict';
import test from 'node:test';
import {canLock,crossing,routeOutlook,suggestions} from '../lib/forge/crossing.ts';
import {heroes} from '../lib/forge/content.ts';
import {begin,enroll,liveSeats,step,type Run} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';

function party(size:number,seed='TIDE'){
 const seat=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin(seed,seat('oh_tipi'),true);
 for(const id of Object.keys(heroes).slice(1,size))r=enroll(r,seat(id));
 r=step(r,0,{op:'start',floor:r.floor});
 r.floor=4;
 for(const s of r.seats){
  s.routes=[1,s.seat%3,1];s.clues=2;
  s.allies=['haara'];s.reserves.haara=heroes.haara.kit;
 }
 return r;
}

// Keep the actual map connections while skipping the intervening fights.
function advance(r:Run,layout:number[]){
 const exits=doors(r.seed,r.floor,r.rules,!!r.tides);
 for(const s of liveSeats(r)){
  const lane=layout[s.seat];
  assert.ok(s.paths.includes(lane)&&canLock(r,s.seat,lane));
  s.lane=lane;s.locked=true;
 }
 const leg=crossing(r)!;
 if(!leg.next)assert.equal(leg.remaining,0);
 for(const s of liveSeats(r)){
  s.routes.push(s.lane!);s.paths=exits.find(d=>d.lane===s.lane)!.paths;
  delete s.lane;s.locked=false;
 }
 r.scouts={};r.floor++;
}

test('one additional room across floors 4–5 buys a smaller split on 6–7, only on new Crossings',()=>{
 for(const n of [5,6,7,8]){
  const a=party(n),two=a.seats.map(s=>[1,0,1][s.seat%3]),three=a.seats.map(s=>[1,0,2][s.seat%3]);
  const base=n>=7?5:4;
  assert.equal(crossing(a)?.goal,base);
  if(n!==6)assert.match(routeOutlook(a)!,/1 fewer/);
  advance(a,n>=7?three:two);
  const b=structuredClone(a);
  for(const s of b.seats)s.lane=three[s.seat];
  if(n!==6){
   assert.match(routeOutlook(a)!,/3 paths here/);
   assert.match(routeOutlook(b)!,/Extra path/);
   assert.equal(new Set(suggestions(b)).size,3);
  }
  advance(a,two);advance(b,three);
  assert.equal(crossing(a)?.goal,n>=7?6:5);
  assert.equal(crossing(b)?.goal,n===5?4:5);
  if(n>=7)assert.match(routeOutlook(a)!,/all 3 paths on both/);
  const old=structuredClone(a);delete old.foresight;
  assert.equal(crossing(old)?.goal,n===5?4:5);
  assert.equal(crossing({...a,linked:false}),undefined);
  for(const r of [a,b]){
   for(let floor=6;floor<=7;floor++)advance(r,suggestions(r)!);
   assert.equal(crossing(r)?.goal,n>=6?3:undefined);
  }
 }
});

test('every five-seat approach to the late fork has a legal finish on both camp orientations',()=>{
 const orientations=new Set<number>();
 for(const seed of ['FIRE','MOSS']){
  const elite=doors(seed,6,2).find(d=>d.kind==='elite')!.lane;
  orientations.add(elite);
  for(let west=0;west<=5;west++)for(let east=0;east<=5-west;east++){
   const r=party(5,seed);
   const lanes=r.seats.map(s=>s.seat<west?0:s.seat>=5-east?2:1);
   // A previous spread of one, two or three doors is paired with
   // three, two or one respectively to finish the four-room minimum.
   const first=Array(5).fill(1);
   if(new Set(lanes).size<3)first[0]=lanes[0]===2?2:0;
   if(new Set(lanes).size===1){
    // A single outside door can't follow a three-way split.
    if(lanes[0]!==1)continue;
    first[1]=2;
   }
   advance(r,first);advance(r,lanes);
   assert.equal(crossing(r)?.goal,5);
   assert.deepEqual(suggestions(r),suggestions({...r,seed:seed==='FIRE'?'MOSS':'FIRE'}));
   r.scouts={0:[1],1:[1],2:[1]};
   const plan=suggestions(r)!;
   if(r.seats.filter(s=>s.paths.includes(elite)).length<3){
    assert.equal(new Set(plan).size,2);
    assert.ok(!plan.includes(elite));
   }
   advance(r,plan);
   r.scouts={0:[1],1:[1],2:[1]};
   advance(r,suggestions(r)!);
  }
 }
 assert.equal(orientations.size,2);
});

test('a retired wing cannot leave seven travellers owing an unreachable sixth room',()=>{
 const r=party(8);
 advance(r,r.seats.map(s=>s.seat===0?2:s.seat===1?0:1));
 advance(r,r.seats.map(s=>s.seat===0?1:0));
 assert.equal(crossing(r)?.goal,6);
 const left=step(r,0,{op:'leave',floor:r.floor});
 assert.equal(crossing(left)?.goal,5);
 advance(left,suggestions(left)!);advance(left,suggestions(left)!);
});
