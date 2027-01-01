import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,liveSeats,step,type Move,type Run} from '../lib/forge/run.ts';
import {canLock,routeAdvice,suggestions} from '../lib/forge/crossing.ts';
import {heroes} from '../lib/forge/content.ts';
import {doors} from '../lib/forge/world.ts';

const move=(r:Run,seat:number,m:Move)=>step(r,seat,{...m,floor:r.floor});
function group(n=8,floor=6,free=false,seed='TIDE'){
 const build=(hero:string)=>({name:'',hero,sign:'comet' as const});
 let r=begin(seed,build('oh_tipi'),true);
 for(let i=1;i<n;i++)r=enroll(r,build(Object.keys(heroes)[i]));
 if(free)r=move(r,0,{op:'mode',linked:false});
 r=move(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats){
  s.routes=Array(floor-1).fill(1);s.clues=2;
  s.allies=['haara'];s.reserves.haara=heroes.haara.kit;
  if(floor===9)s.paths=[1];
 }
 return r;
}
const ready=(r:Run,picks:number[])=>liveSeats(r).filter(s=>!s.locked)
 .reduce((a,s)=>move(a,s.seat,{op:'lock',lane:picks[s.seat]}),r);
function tips(r:Run){
 const plan=suggestions(r);
 return r.seats.map(s=>routeAdvice(r,s.seat,plan));
}
function fork(free=false){
 let r=group(8,6,free);
 // Actual TIDE early split. The West wing can only reach camp and centre.
 for(const s of r.seats){
  if(s.seat%3===0){s.routes[4]=0;s.paths=[0,1]}
 }
 for(const s of r.seats)r=move(r,s.seat,{op:'pick',lane:[1,0,2][s.seat%3]});
 return r;
}

test('a late TIDE scout sends just one volunteer from camp, retaining picks, locked players and the original encounter',()=>{
 for(const free of [false,true]){
  let r=fork(free);
  r=move(r,1,{op:'lock',lane:0});
  const picked=r.seats.map(s=>s.lane!);
  assert.ok(tips(r).every(t=>t.reinforce===undefined));
  r=move(move(r,0,{op:'scout',lane:0}),2,{op:'scout',lane:2});
  const copy=structuredClone(r),advice=tips(r),plan=suggestions(r)!;
  assert.deepEqual(r,copy);
  assert.deepEqual(advice[0].here,[3,3,2]);
  assert.deepEqual(advice[0].counts,[2,3,3]);
  assert.equal(plan[1],0);
  const volunteer=advice.findIndex(t=>t.reinforce===2);
  assert.ok(volunteer>=0&&!r.seats[volunteer].locked);
  assert.equal(picked[volunteer],0);
  assert.equal(advice.filter(t=>t.reinforce!==undefined).length,1);
  assert.equal(plan.filter((l,i)=>l!==picked[i]).length,1);
  const next=move(r,volunteer,{op:'pick',lane:2});
  assert.ok(tips(next).every(t=>t.reinforce===undefined));
  assert.deepEqual(suggestions(next),plan);
  const old=frontOf(ready(r,picked),2),after=frontOf(ready(next,plan),2);
  assert.ok(old?.game&&after?.game,'Both drafts should enter the same elite encounter');
  assert.equal(old.seats.length,2);
  assert.equal(after.seats.length,3);
  assert.deepEqual(after.door,old.door);
  assert.deepEqual(after.game!.tiles,old.game!.tiles);
  assert.deepEqual(after.game!.units.filter(u=>u.seat<0),old.game!.units.filter(u=>u.seat<0));
 }
});

test('blind flanks are balanced independently of the seed and scouts cover distinct doors',()=>{
 const first=group(),blind=tips(first);
 assert.deepEqual(blind[0].counts,[3,2,3]);
 for(const seed of ['MOSS','CRAG','INK','TIDE','FIRE']){
  const r=group(8,6,false,seed);
  r.scouts={0:[2],2:[0]};
  assert.deepEqual(tips(r),blind);
  assert.deepEqual(suggestions(r),suggestions(first));
  assert.deepEqual(blind.flatMap(t=>t.scout===undefined?[]:[t.scout]).sort(),[0,1,2]);
 }
 const r=fork(),a=tips(r),west=a.findIndex(t=>t.scout===0);
 const scouted=move(r,west,{op:'scout',lane:0,seen:0});
 assert.equal(scouted.seats[west].clues,1);
 assert.ok(tips(scouted).every(t=>t.scout!==0&&t.survey!==0));
 const east=tips(scouted).findIndex(t=>t.scout===2);
 const revealed=move(scouted,east,{op:'scout',lane:2,seen:0});
 const survey=tips(revealed).findIndex(t=>t.survey===2);
 assert.ok(survey>=0);
 const complete=move(revealed,survey,{op:'scout',lane:2,seen:1});
 assert.ok(tips(complete).every(t=>t.survey!==2&&t.scout!==2));
});

test('two and three friends in optional forks only split into fully scouted ordinary fights with a recruit',()=>{
 for(const n of [2,3]){
  const r=group(n,5,true);
  const wing=doors(r.seed,5,2).find(d=>d.lane!==1&&d.kind==='battle')!;
  r.scouts={[wing.lane]:[1]};
  assert.equal(suggestions(r),undefined);
  r.scouts[1]=[1];
  const plan=suggestions(r)!;
  assert.deepEqual(new Set(plan),new Set([wing.lane,1]));
  const tipsNow=tips(r);
  assert.equal(tipsNow[0].projected[wing.lane],2);
  assert.equal(tipsNow[0].projected[1],2);
  const one=move(r,plan.indexOf(wing.lane),{op:'pick',lane:wing.lane});
  assert.equal(tips(one)[0].fighters[wing.lane],2);
  assert.equal(tips(one)[0].here[wing.lane],1);
  for(const f of ready(r,plan).fronts)assert.equal(f.game!.units.filter(u=>u.seat>=0).length,2);
  const noRecruit=structuredClone(r);noRecruit.seats[0].allies=[];
  assert.equal(suggestions(noRecruit),undefined);
  const together=group(n,6,true);together.seats[0].routes[4]=wing.lane;
  assert.deepEqual(suggestions(together),Array(n).fill(1));
 }
});

test('all party sizes can accept advice in arbitrary seat order, including missed scouts and retired players',()=>{
 for(let size=2;size<=8;size++)for(const free of [false,true]){
  let r=group(size,6,free);
  if(size>4)r=move(r,1,{op:'leave'});
  const first=liveSeats(r)[0];first.clues=0;
  const before=structuredClone(r);
  for(const [i,t] of tips(r).entries()){
   if(t.scout!==undefined){
    assert.ok(!r.seats[i].retired&&r.seats[i].clues&&r.seats[i].paths.includes(t.scout));
    r=move(r,i,{op:'scout',lane:t.scout,seen:0});
   }
  }
  assert.deepEqual(r.seats.map(s=>s.lane),before.seats.map(s=>s.lane));
  for(const s of liveSeats(r).reverse()){
   const chosen=suggestions(r)?.[s.seat]??1;
   assert.ok(canLock(r,s.seat,chosen));
   r=move(r,s.seat,{op:'lock',lane:chosen});
  }
  assert.equal(r.phase,'rooms');
  assert.ok(tips(r).every(a=>a.scout===undefined&&a.survey===undefined&&a.reinforce===undefined));
 }
});
