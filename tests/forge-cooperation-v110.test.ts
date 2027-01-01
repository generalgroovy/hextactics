import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,knownOrders,step,surveyGain,type Move,type Run} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';
import {resolve} from '../lib/forge/resolve.ts';
import {choose} from '../lib/forge/ai.ts';
import {relayCredit} from '../lib/forge/planning.ts';
import {countershot} from '../lib/forge/countershot.ts';
import {targets} from '../lib/forge/geometry.ts';
import type {Order} from '../lib/forge/model.ts';

const act=(r:Run,seat:number,m:Move)=>step(r,seat,{...m,floor:r.floor});
function map(floor:number,legacy=false){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin('FIRE',build('oh_tipi'),true);
 for(const id of ['steezo','s_wayne'])r=enroll(r,build(id));
 if(legacy)delete r.teamwork;
 r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats)s.routes=Array(floor-1).fill(1);
 return r;
}
const lock=(r:Run,lanes:number[])=>lanes.reduce((r,lane,i)=>act(r,i,{op:'lock',lane}),r);
const ready=(r:Run)=>r.seats.reduce((r,s)=>act(r,s.seat,{op:'ready',round:r.fronts[0].game!.round,orders:[]}),r);

test('Aiming short can intercept Ember without splashing Magma on a teammate',()=>{
 const b=lock(map(4),[1,1,1]).fronts[0].game!;
 b.units=b.units.filter(u=>['p0','p1','e0'].includes(u.id));
 b.tiles=[];
 for(let q=-5;q<=5;q++)for(let r=-5;r<=5;r++)if(Math.abs(q+r)<=5)b.tiles.push({q,r,height:0,ground:'grass'});
 for(const u of b.units){
  Object.assign(u,{q:u.id==='p0'?-2:u.id==='p1'?1:3,r:Number(u.id==='p1'),charge:0,
   hp:8,maxHp:12,spells:['stone','ember'],trait:'',weapon:undefined,perks:[],status:{}});
 }
 const incoming:Order={unit:'e0',action:'cast',spell:'ember',aim:{q:-2,r:0}};
 const shot:Order={unit:'p0',action:'cast',spell:'stone'};
 const direct=resolve(b,[incoming,{...shot,aim:{q:3,r:0}}]);
 assert.ok(direct.battle.units.find(u=>u.id==='p1')!.hp<8);
 const safe=countershot(b,0,shot,targets(b,shot),[],[incoming],{p0:1})!;
 assert.deepEqual(safe.order.aim,{q:2,r:0});
 assert.equal(safe.mix,'Magma');
 assert.equal(safe.result.outcome.battle.units.find(u=>u.id==='p1')!.hp,8);
 assert.ok(safe.after>safe.before);
});

test('Only unused cross-room protection becomes Ward. A guarded hit uses personal cover first',()=>{
 for(const old of [true,false]){
  const r=map(3,old),camp=doors(r.seed,3,r.rules,!!r.tides).find(d=>d.kind==='camp')!;
  const started=lock(r,[1,camp.lane,1]),room=frontOf(started,0)!;
  const help=act(started,1,{op:'aid',door:room.door.id,target:'p0',round:1});
  const b=frontOf(help,0)!.game!;
  assert.equal(!!b.aid![0].reserve,!old);
  // A single, unmodified Strike tests the precise two-point boundary.
  b.units=b.units.filter(u=>['p0','e0'].includes(u.id));
  for(const u of b.units)Object.assign(u,{q:u.id==='p0'?0:1,r:0,perks:[],status:{},trait:'',weapon:undefined});
  for(const t of b.tiles){t.height=0;t.ground='grass';delete t.field}
  const hit:Order={unit:'e0',action:'strike',aim:{q:0,r:0}};
  for(const guard of [true,false]){
   const {battle,events}=resolve(b,[hit,{unit:'p0',guard}]);
   assert.equal(events.find(e=>e.kind==='blocked')?.amount,2);
   assert.equal(battle.units.find(u=>u.id==='p0')!.status.ward,!old&&guard?1:undefined);
   assert.equal(battle.aid,undefined);
   assert.equal(relayCredit(b,events,x=>x).filter(s=>s.includes('shields p0')).length,1);
   const next=resolve(battle,[hit]);
   assert.equal(next.events.find(e=>e.kind==='blocked')?.amount,!old&&guard?1:undefined);
   assert.equal(next.battle.units.find(u=>u.id==='p0')!.status.ward,undefined);
  }
  assert.equal(b.aid!.length,1);
 }
});

test('After covering three paths a redundant Survey shares one fresh order on turn two only',()=>{
 for(const old of [true,false])for(const covered of [true,false]){
  let r=map(4,old);
  if(covered)for(const s of r.seats)s.routes[2]=s.seat;
  const door=doors(r.seed,4,r.rules,!!r.tides)[1];
  assert.equal(door.enemies.length,2);
  r=act(r,0,{op:'scout',lane:1,seen:0});
  assert.equal(surveyGain(r,door),!covered);
  r=act(r,1,{op:'scout',lane:1,seen:1});
  r=lock(r,[1,1,1]);
  const first=r.fronts[0],opening=knownOrders(first);
  assert.equal(opening.length,covered?2:1);
  assert.equal(new Set(opening.map(o=>o.unit)).size,opening.length);
  assert.equal(first.surveyReport,!old&&!covered?opening[0].unit:undefined);
  assert.equal(!!first.followUp,!old&&covered);
  const second=ready(structuredClone(r)),f=second.fronts[0],b=f.game!;
  assert.equal(b.round,2);
  assert.equal(f.followUp,undefined);
  assert.equal(!!f.surveyReport,!old&&covered);
  assert.equal(new Set(f.reports.map(o=>o.unit)).size,f.reports.length);
  if(!old&&covered){
   const report=f.reports.find(o=>o.unit===f.surveyReport);
   assert.ok(report);
   assert.deepEqual(report,choose(b,'foes').find(o=>o.unit===report.unit));
  }
  assert.equal(ready(second).fronts[0].surveyReport,undefined);
 }
});
