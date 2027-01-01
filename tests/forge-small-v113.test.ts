import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,openingBattle,step,type Run} from '../lib/forge/run.ts';
import {entryHealth,finalSupport,reserveBonus} from '../lib/forge/journey.ts';
import {doors} from '../lib/forge/world.ts';

function climb(routes:number[],floor=8){
 const build=(hero:string)=>({name:'',hero,sign:'comet' as const});
 let r=begin('TIDE',build('oh_tipi'),routes.length>1);
 for(let i=1;i<routes.length;i++)r=enroll(r,build('steezo'));
 if(routes.length>2)r=step(r,0,{op:'mode',linked:false,floor:1});
 if(routes.length>1)r=step(r,0,{op:'start',floor:1});
 r.floor=floor;
 for(const s of r.seats){
  s.routes=Array(floor-1).fill(1);
  s.routes[6]=routes[s.seat];
  s.weapons=['trident','bow','maul'];
  s.hands={[s.hero]:'trident'};
 }
 return r;
}
function preview(r:Run){
 const door=doors(r.seed,r.floor,r.rules,!!r.tides).find(d=>d.lane===1)!;
 return openingBattle(r,door,r.seats);
}
test('armed solo heroes keep the supply bonus through the summit with or without a recruit',()=>{
 for(const floor of [8,9]){
  const r=climb([1],floor),s=r.seats[0];
  assert.equal(finalSupport(r,s),2);
  s.allies=['haara'];
  assert.equal(finalSupport(r,s,'haara'),0);
  s.hands!.haara='bow';
  const before=structuredClone(r),live=preview(r),old=preview({...r,foresight:undefined});
  assert.deepEqual(r,before);
  assert.deepEqual(live.tiles,old.tiles);
  assert.deepEqual(live.find,old.find);
  assert.deepEqual(live.units.filter(u=>u.seat<0),old.units.filter(u=>u.seat<0));
  for(const u of live.units.filter(u=>u.seat===0)){
   const base=old.units.find(a=>a.id===u.id)!;
   assert.equal(u.hp,base.hp+2);
   assert.equal(u.maxHp,base.maxHp+2);
   assert.equal(entryHealth(r,s,u.hero,[s]).hp,u.hp);
   assert.equal(entryHealth(r,s,u.hero,[s],true).hp,base.hp);
  }
  assert.deepEqual(step(r,0,{op:'lock',floor,lane:1}).fronts[0].game,live);
 }
});
test('a duo gets one bonus on reunion, then keeps it against the boss',()=>{
 const r=climb([0,1]);
 for(const s of r.seats)s.reserveReady=true;
 for(const s of r.seats){
  assert.equal(reserveBonus(r,s,r.seats),2);
  assert.equal(finalSupport(r,s),2);
 }
 assert.deepEqual(preview(r).units,preview({...r,foresight:undefined}).units);
 const summit=climb([0,1],9);
 const live=preview(summit),old=preview({...summit,foresight:undefined});
 for(const s of summit.seats){
  assert.equal(reserveBonus(summit,s,summit.seats),0);
  const u=live.units.find(a=>a.seat===s.seat)!;
  assert.equal(u.hp,old.units.find(a=>a.id===u.id)!.hp+2);
  assert.equal(u.hp,entryHealth(summit,s,s.hero,summit.seats).hp);
 }
});
test('the path is historical, the weapons are current, and later departures cannot create a bonus',()=>{
 const r=climb([0,1,1,1,1,1,2,2],9);
 const [s]=r.seats;
 assert.deepEqual(r.seats.map(a=>finalSupport(r,a)),[2,0,0,0,0,0,0,0]);
 r.seats[7].retired=true;
 assert.equal(finalSupport(r,r.seats[6]),0);
 assert.equal(finalSupport({...r,foresight:undefined},s),0);
 assert.equal(finalSupport({...r,floor:7},s),0);
 assert.equal(finalSupport(r,{...s,routes:[]}),0);
 assert.equal(finalSupport(r,{...s,weapons:['trident','bow']}),0);
 assert.equal(finalSupport(r,{...s,weapons:['staff','bow','maul']}),0);
 assert.equal(finalSupport(r,{...s,hands:{}}),0);
 s.fatigue={[s.hero]:2};s.wounds={[s.hero]:3};
 const active=r.seats.filter(a=>!a.retired);
 const board=openingBattle(r,doors(r.seed,9,r.rules,true)[0],active);
 const u=board.units.find(a=>a.seat===s.seat)!;
 const health=entryHealth(r,s,s.hero,active);
 assert.equal(u.hp,health.hp);
 assert.equal(u.maxHp,health.max);
 assert.equal(u.maxHp-u.hp,3);
});
