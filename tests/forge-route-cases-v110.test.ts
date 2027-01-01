import assert from 'node:assert/strict';
import test from 'node:test';
import {begin,enroll,step,liveSeats,type Run} from '../lib/forge/run.ts';
import {suggestions,routeAdvice} from '../lib/forge/crossing.ts';
import {heroes} from '../lib/forge/content.ts';
import {doors} from '../lib/forge/world.ts';

function floorSix(seed:string,size:number){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin(seed,build('oh_tipi'),true);
 for(const id of Object.keys(heroes).slice(1,size))r=enroll(r,build(id));
 r=step(r,0,{op:'start',floor:1});
 r.floor=6;
 for(const s of r.seats){
  s.routes=[1,1,1,1,1];s.clues=2;
  s.allies=['haara'];s.reserves.haara=heroes.haara.kit;
 }
 return r;
}
function publicCues(r:Run){
 const plan=suggestions(r);
 return {plan,tips:r.seats.map(s=>routeAdvice(r,s.seat,plan))};
}

test('a centre-only scout leaves every side recommendation identical when camp and elite trade places',()=>{
 const seeds=['TIDE','CRAG','FIRE','INK','SALT','GALE'];
 const other=seeds.find(seed=>doors(seed,6,2)[0].kind!==doors('TIDE',6,2)[0].kind);
 assert.ok(other);
 for(let n=2;n<=8;n++){
  const reveal=(seed:string)=>step(floorSix(seed,n),0,{op:'scout',lane:1,seen:0,floor:6});
  const west=reveal('TIDE'),east=reveal(other);
  assert.deepEqual(publicCues(west),publicCues(east));
  assert.deepEqual(publicCues(step(west,1,{op:'scout',lane:1,seen:1,floor:6})),
   publicCues(step(east,1,{op:'scout',lane:1,seen:1,floor:6})));
 }
});

test('concurrent scouts converge on one volunteer and a spent or departed scout gets no further assignment',()=>{
 let r=floorSix('TIDE',8);
 for(const s of r.seats)r=step(r,s.seat,{op:'pick',floor:6,lane:[1,0,2][s.seat%3]});
 // A previously assigned camper goes offline before the side doors are scouted.
 r=step(r,1,{op:'leave',floor:6});
 r.seats[0].clues=0;
 const {tips}=publicCues(r);
 const west=tips.findIndex(t=>t.scout===0),east=tips.findIndex(t=>t.scout===2);
 assert.ok(west>=0&&east>=0&&west!==east);
 const scout=(state:Run,seat:number,lane:number)=>step(state,seat,{op:'scout',floor:6,lane,seen:0});
 const westFirst=scout(scout(r,west,0),east,2);
 const eastFirst=scout(scout(r,east,2),west,0);
 const final=publicCues(westFirst);
 assert.deepEqual(final,publicCues(eastFirst));
 assert.equal(final.tips.filter(t=>t.reinforce===2).length,1);
 for(const seat of [0,1]){
  assert.equal(final.tips[seat].scout,undefined);
  assert.equal(final.tips[seat].survey,undefined);
 }
 assert.equal(final.tips[1].reinforce,undefined);
 assert.equal(final.tips[1].here.reduce((a,b)=>a+b),liveSeats(westFirst).length);
});
