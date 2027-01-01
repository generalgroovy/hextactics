import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,step,warnOfRival,type Run,type Move,Invalid} from '../lib/forge/run.ts';
import {dist,at,type Order} from '../lib/forge/model.ts';
import {resolve,cost,issue,danger} from '../lib/forge/engine.ts';
import {protectFriend} from '../lib/forge/replan.ts';
import {preview,readyOrders} from '../lib/forge/planning.ts';
import {echoChoices,chosenEcho,swept} from '../lib/forge/journey.ts';
import {choose} from '../lib/forge/ai.ts';

const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
const play=(r:Run,s:number,m:Move)=>step(r,s,{...m,floor:r.floor});
function map(floor=5){
 let r=enroll(enroll(begin('FIRE',build('oh_tipi'),true),build('steezo')),build('s_wayne'));
 r=play(r,0,{op:'mode',linked:false});r=play(r,0,{op:'start'});r.floor=floor;
 return r;
}
function arena(){
 let r=map();
 for(const seat of [0,1,2])r=play(r,seat,{op:'lock',lane:1});
 const f=r.fronts[0],b=f.game!;
 const [a,z,t]=b.units.filter(u=>u.seat>=0),e=b.units.find(u=>u.seat<0)!;
 b.tiles=[];delete b.find;delete b.rings;delete b.form;
 for(let q=-5;q<=5;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=5)b.tiles.push({q,r,height:0,ground:'grass'});
 b.units=[a,z,t,e];f.reports=[];
 Object.assign(a,{q:-4,r:0}); Object.assign(z,{q:1,r:0});Object.assign(t,{q:-4,r:2});Object.assign(e,{q:4,r:0});
 for(const u of b.units){
  u.hp=u.maxHp=10;u.charge=0;u.trait='';u.perks=[];delete u.sign;delete u.weapon;
  u.spells=['jet','lance'];
 }
 const shot:Order={unit:e.id,action:'cast',spell:'jet',aim:at(z)};
 const protect:Order={unit:a.id,protect:z.id};
 return {r,f,b,a,z,t,e,shot,protect};
}

test('A reachable gold ring adds its exit to enemy threat, without extending splash into a new wave',()=>{
 const {b,a,e}=arena();
 e.spells=['jet'];
 b.rings=[{q:3,r:0},at(a)];
 const reach=()=>danger(b,e.id).some(t=>!dist(t,a));
 const home=b.tiles.find(t=>!dist(t,e))!;
 e.status.root=1;home.height=0;
 assert.ok(reach());
 delete b.rings;assert.ok(!reach());
 b.rings=[{q:3,r:0},at(a)];
 b.tiles.find(t=>t.q===3&&t.r===0)!.ground='wall';
 assert.ok(!reach());
});

test('Protect travels with a moving ally, consumes 1 AP and never adds Auto Guard or charge',()=>{
 const {b,a,z,shot,protect}=arena();
 const move={unit:z.id,move:{q:1,r:-1}};
 assert.equal(cost(b,protect),1);
 assert.deepEqual(readyOrders(b,a.seat,[protect],{}),[protect]);
 assert.equal(issue(b,protect,3),undefined);
 assert.ok(issue(b,protect,4));
 assert.ok(issue(b,{...protect,guard:true}));
 assert.ok(issue(b,{...protect,protect:a.id}));
 assert.ok(issue(b,{...protect,protect:shot.unit}));
 assert.ok(issue(b,{...protect,unit:shot.unit}));
 assert.ok(issue({...b,protect:undefined},protect));
 const cast={...shot,aim:move.move};
 const next=resolve(b,[move,protect,cast]);
 assert.deepEqual(next,resolve(b,[cast,protect,move]));
 const event=next.events.find(e=>e.kind==='protect')!;
 assert.deepEqual(event.to,move.move);assert.equal(event.amount,3);
 assert.equal(next.battle.units.find(u=>u.id===z.id)?.hp,10);
 assert.equal(next.battle.units.find(u=>u.id===a.id)?.charge,0);
 assert.ok(!next.events.some(e=>e.kind==='guard'));
 assert.equal(next.battle.units.find(u=>u.id===z.id)?.status.wet,1);
});

test('Protect uses one 30 HP budget across two hits before the roll. Pierce and ground damage pass through',()=>{
 const {b,z,e,shot,protect}=arena();
 const foe={...e,id:'foe2',q:1,r:1};b.units.push(foe);
 const second:Order={unit:foe.id,action:'strike',aim:at(z)};
 const run=(o:Order[])=>resolve(b,[protect,...o]).battle.units.find(u=>u.id===z.id)!.hp;
 assert.equal(run([shot,second]),7.9); // FIRE rolls +1 on the remaining 20 points.
 assert.equal(resolve({...b,rolls:undefined},[protect,shot,second]).battle.units.find(u=>u.id===z.id)!.hp,8);
 const lance={...shot,spell:'lance'};
 const through=resolve(b,[lance]).battle.units.find(u=>u.id===z.id)!.hp;
 assert.equal(run([lance]),through);
 assert.equal(through,4.9); // 41 piercing and 10 from the newly burning ground.
 const tile=b.tiles.find(t=>!dist(t,z))!;tile.rune='ember';
 assert.equal(run([]),8);
});

test('Private rooms reject duplicate reservations, never lose an attack, and permit Undo and new donors',()=>{
 const {r,a,t,z,protect}=arena();
 const shield:Order={...protect,action:'cast',spell:'jet',aim:{q:-2,r:0}};
 const plan=(r:Run,seat:number,orders:Order[])=>play(r,seat,{op:'plan',orders,round:1});
 const after=plan(r,0,[shield]);
 assert.equal(after.fronts[0].draft[0].spell,'jet');
 assert.equal(after.fronts[0].draft[0].protect,z.id);
 assert.equal(r.fronts[0].draft.length,0);
 const other={unit:t.id,protect:z.id};
 assert.throws(()=>plan(after,2,[other]),Invalid);
 assert.throws(()=>plan(after,2,[{unit:a.id,protect:z.id}]),Invalid);
 const done=plan(plan(after,0,[]),2,[other]);assert.deepEqual(done.fronts[0].draft,[other]);
});

test('A rescue suggestion needs a revealed hit, sufficient AP and a safe donor',()=>{
 const {b,z,a,shot,e}=arena();
 z.hp=3;
 const draft={unit:a.id};
 const hint=(orders:Order[],spent=0)=>{
  const budget={[a.id]:spent};
  return protectFriend(b,preview(b,[draft],orders,a.seat,budget,true),orders,a.seat,budget,draft);
 };
 assert.equal(hint([]),undefined);
 assert.equal(hint([shot],4),undefined);
 const rescue=hint([shot])!;
 assert.equal(rescue.order.protect,z.id);assert.equal(rescue.gain,3);
 assert.equal(hint([{...shot,spell:'lance'}]),undefined);
 const ambush={...e,id:'second',q:-2,r:0};b.units.push(ambush);
 assert.equal(hint([shot,{...shot,unit:ambush.id,aim:at(a)}]),undefined);
});

test('A wound shows only the surviving attacker’s next legal order, once per room',()=>{
 const {b,f,z,e,shot}=arena();
 z.hp=7;
 const next=resolve(b,[shot]);f.replay={before:b,events:next.events,orders:[shot]};f.game=next.battle;
 const terrain=structuredClone(f);
 terrain.replay!.events.forEach(x=>delete x.actor);
 warnOfRival(terrain);assert.equal(terrain.warning,undefined);
 warnOfRival(f);assert.deepEqual(f.warning,{fighter:z.id,rival:e.id,round:2});
 assert.deepEqual(f.reports,choose(f.game,'foes'));
 f.reports=[];warnOfRival(f);assert.deepEqual(f.reports,[]);
});

function returning(floor:number,origins:number[]){
 let r=map(floor);
 for(const s of r.seats){
  s.routes=[...Array(floor-2).fill(1),origins[s.seat]];
  s.paths=floor===9?[1]:[0,1,2];s.clues=2;
 }
 for(const s of r.seats)r=play(r,s.seat,{op:'pick',lane:1});
 return r;
}
test('A three-fight sweep lends innate schools, while a camp and two fights do not',()=>{
 const r=returning(6,[1,0,2]),camp=returning(7,[1,0,2]),two=returning(6,[1,0,0]);
 assert.ok(swept(r));assert.ok(!swept(camp)&&!swept(two));
 const opts=(r:Run)=>echoChoices(r,r.seats[0],r.seats);
 assert.ok(opts(r).length>opts(two).length);assert.equal(opts(camp).length,2);
 assert.equal(new Set(opts(r).map(x=>x.element)).size,opts(r).length);
 const extra=opts(r).find(a=>!opts(two).some(v=>v.element===a.element))!;
 const m:Move={op:'borrow',element:extra.element,lane:1};
 assert.throws(()=>play(two,0,m),Invalid);
 let next=play(r,0,m);
 assert.equal(chosenEcho(next,next.seats[0],next.seats)?.element,extra.element);
 for(const seat of [2,0,1])next=play(next,seat,{op:'lock',lane:1});
 assert.equal(next.fronts[0].game!.units.find(u=>u.id==='p0')?.echo,extra.element);
 assert.deepEqual(next.scouts,{});
});
test('Echo choice follows the actual party, survives lock order, and cannot be forged across paths',()=>{
 let r=returning(6,[1,0,0]);
 const options=echoChoices(r,r.seats[0],r.seats);
 const m:Move={op:'borrow',element:options[1].element,lane:1};
 assert.throws(()=>play(r,0,{...m,lane:2}),Invalid);
 r=play(r,0,m);
 r=play(r,0,{op:'lock',lane:1});
 assert.throws(()=>play(r,0,m),Invalid);
 r=play(r,options[1].from.seat,{op:'lock',lane:2});
 r=play(r,options[0].from.seat,{op:'lock',lane:1});
 assert.equal(r.fronts.find(f=>f.seats.includes(0))?.game?.units.find(u=>u.id==='p0')?.echo,options[0].element);
 const old=returning(6,[1,0,2]);delete old.bonds;
 assert.throws(()=>play(old,0,m),Invalid);assert.deepEqual(echoChoices(old,old.seats[0],old.seats),[]);
});
