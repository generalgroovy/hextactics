import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,step,Invalid,knownOrders,type Run,type Move} from '../lib/forge/run.ts';
import {heroes} from '../lib/forge/content.ts';
import {battle,doors,prizes} from '../lib/forge/world.ts';
import {resolve} from '../lib/forge/engine.ts';
import {add,solid,tileMap} from '../lib/forge/geometry.ts';
import {canLock,crossing} from '../lib/forge/crossing.ts';
import {forms} from '../lib/forge/forms.ts';
import {dirs,key,type Hex} from '../lib/forge/model.ts';

const build=(id='oh_tipi')=>({name:'',hero:id,kit:heroes[id].kit});
const act=(r:Run,i:number,m:Move)=>step(r,i,{...m,floor:r.floor});
function ready(n:number,floor=2){
 let r=begin('FIRE',build(),true);
 for(let i=1;i<n;i++)r=enroll(r,build(Object.keys(heroes)[i]));
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats)s.routes=Array(floor-1).fill(1);
 return r;
}
const lock=(r:Run,lanes:number[])=>lanes.reduce((v,lane,i)=>act(v,i,{op:'lock',lane}),r);

test('the host can turn off crossings and old, solo and duo saves never acquire a quota',()=>{
 let r=begin('FIRE',build(),true);
 r=enroll(enroll(r,build()),build());
 assert.throws(()=>act(r,1,{op:'mode',linked:false}),Invalid);
 r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=3;
 assert.equal(lock(r,[1,1,1]).phase,'rooms');
 assert.throws(()=>act(r,0,{op:'mode',linked:true}),Invalid);
 const old=ready(8,3);delete old.linked;
 for(const x of [old,ready(2),ready(3,1),ready(8,8),ready(8,9)])assert.equal(crossing(x),undefined);
});

test('3–8 seats can cover each crossing in either order. The largest middle crossing needs two wings then three or vice versa',()=>{
 for(let n=3;n<=8;n++)for(const f of [2,4,6]){
  const a=ready(n,f),goal=n>=7&&f===4?5:n>=5?4:3;
  assert.equal(crossing(a)?.goal,goal);
  const together=Array(n).fill(1),apart=together.map((_,i)=>[1,0,2][i%(goal-1)]);
  if(goal===5){
   const two=together.map((_,i)=>[1,0][i%2]),three=together.map((_,i)=>[1,0,2][i%3]);
   assert.throws(()=>lock(a,together),Invalid);
   for(const [first,last] of [[two,three],[three,two]]){
    assert.equal(lock(a,first).fronts.length,new Set(first).size);
    const b=ready(n,f+1);
    for(const s of b.seats)s.routes[f-1]=first[s.seat];
    assert.throws(()=>lock(b,together),Invalid);
    assert.equal(lock(b,last).fronts.length,new Set(last).size);
   }
   continue;
  }
  assert.equal(lock(a,together).fronts.length,1);
  assert.equal(lock(a,apart).fronts.length,goal-1);
  const b=ready(n,f+1);
  assert.throws(()=>lock(b,together),Invalid);
  assert.equal(lock(b,apart).fronts.length,goal-1);
  for(const s of b.seats){
   s.routes[f-1]=apart[s.seat];s.paths=doors(b.seed,f)[apart[s.seat]].paths;
  }
  const reunion=lock(b,together).fronts[0];
  assert.ok(reunion.game?.reunion);
  assert.equal(knownOrders(reunion).length,Math.min(goal-2,reunion.door.enemies.length));
 }
});

test('commit checks include the next floor, undo and a departing pathfinder',()=>{
 const r=ready(6,4);
 const west=lock(r,[0,0,0,0,0]);
 assert.equal(canLock(west,5,0),false);
 assert.equal(canLock(west,5,1),true);
 assert.equal(canLock(west,5,2),true);
 assert.throws(()=>act(west,5,{op:'lock',lane:0}),Invalid);
 const changed=act(west,0,{op:'unlock'});
 assert.ok(canLock(changed,5,0));
 const survivors=act(west,5,{op:'leave'});
 assert.equal(survivors.phase,'map');
 assert.equal(survivors.seats[0].lane,0);
 assert.ok(survivors.seats.slice(0,5).every(s=>!s.locked));
 assert.equal(lock(survivors,[0,0,0,0,1]).phase,'rooms');
 const trapped=ready(5,5);
 for(const s of trapped.seats){s.routes[3]=0;s.paths=[0,1]}
 assert.equal(lock(trapped,[0,0,1,1,1]).phase,'rooms');
});

test('a cleared door sends one shield, including after claiming. Race retries cannot stack it',()=>{
 const a=ready(4,3);
 const camp=doors(a.seed,3).find(d=>d.kind==='camp')!.lane;
 let r=lock(a,[camp,1,camp,1]);
 const g=frontOf(r,1)!,b=g.game!;
 const m:Move={op:'aid',round:1,door:g.door.id,target:'p1'};
 assert.throws(()=>act(r,1,m),Invalid);
 assert.throws(()=>act(r,0,{...m,target:'e0'}),Invalid);
 assert.throws(()=>act(r,0,{...m,round:2}),Invalid);
 r=act(r,0,{op:'prize',id:prizes(a.seed,frontOf(r,0)!.door,r.seats[0])[0].id});
 r=act(r,0,m);
 assert.throws(()=>act(r,2,{...m,target:'p3'}),Invalid);
 assert.deepEqual(frontOf(r,1)!.game!.aid,[{unit:'p1',from:0}]);
 assert.ok(!b.aid);
 const shielded=resolve(frontOf(r,1)!.game!,[]);
 assert.equal(shielded.battle.aid,undefined);
 assert.ok(shielded.events.some(e=>e.kind==='aid'&&e.target==='p1'));
});

test('room terrain, enemy statistics, initial posts and prize lists are fixed per door',()=>{
 const party=ready(8).seats;
 for(let f=1;f<=9;f++)for(const d of doors('MOSS',f)){
  const offered=prizes('MOSS',d,party[0]);
  if(d.kind==='camp')continue;
  const alone=battle('MOSS',d,[party[0]]);
  for(let n=2;n<=8;n++){
   const group=battle('MOSS',d,party.slice(0,n));
   assert.deepEqual(group.tiles,alone.tiles);
   assert.deepEqual(group.units.filter(u=>u.seat<0),alone.units.filter(u=>u.seat<0));
   assert.deepEqual(prizes('MOSS',d,party[0]),offered);
  }
 }
});

test('every formation keeps all starts and tactical landmarks connected across 64 seeds',()=>{
 const party=ready(8).seats,found=new Set();
 for(let n=0;n<64;n++)for(let f=3;f<=9;f++){
  const seed='LAND-'+n;
  const set=doors(seed,f).filter(d=>d.kind!=='camp');
  assert.equal(new Set(set.map(d=>d.form)).size,set.length);
  for(const d of set){
   const b=battle(seed,d,party),tiles=tileMap(b),q:Hex[]=[b.units[0]];
   const seen=new Set(q.map(key));found.add(d.form);
   for(const p of q)for(const dir of dirs){
    const t=tiles.get(key(add(p,dir)));
    if(t&&!seen.has(key(t))&&!solid(t)){q.push(t);seen.add(key(t))}
   }
   const marks=b.tiles.filter(t=>t.rune);
   assert.ok(marks.some(t=>t.rune===forms[d.form!].rune),seed+d.id+' missing '+d.form);
   for(const t of [...marks,...b.units])assert.ok(seen.has(key(t)),seed+d.id+' '+d.form+' unreachable '+key(t));
  }
 }
 assert.equal(found.size,7);
});
