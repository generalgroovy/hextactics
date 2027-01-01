import assert from 'node:assert/strict';
import test from 'node:test';
import {heroes} from '../lib/forge/content.ts';
import {moves} from '../lib/forge/engine.ts';
import {at,dist,same,type Order,type Sign} from '../lib/forge/model.ts';
import {compareEcho,preview,relayCredit} from '../lib/forge/planning.ts';
import {begin,enroll,frontOf,knownOrders,step,type Run} from '../lib/forge/run.ts';
import {defaultSign,repertoire} from '../lib/forge/schools.ts';

const build=(hero='oh_tipi',sign:Sign=defaultSign(hero))=>({name:'',hero,sign});
const open=(hero='oh_tipi',seed='FIRE',lane=1)=>step(begin(seed,build(hero)),0,{op:'lock',floor:1,lane});
const jet:Order={unit:'p0',action:'cast',spell:'jet',aim:{q:2,r:0}};

// Compare the client prediction with a real Ready packet. The server sees
// only this seat's unmodified input and must obtain its own enemy orders.
function commit(r:Run,orders:Order[],seat=0){
 const f=frontOf(r,seat)!,b=f.game!,seen=knownOrders(f);
 const team=f.draft.filter(o=>b.units.some(u=>u.id===o.unit&&u.seat!==seat));
 const {submitted,outcome}=preview(b,[...team,...orders],seen,seat,f.spent,true);
 const next=step(r,seat,{op:'ready',floor:r.floor,round:b.round,orders});
 const after=frontOf(next,seat)!;
 assert.equal(after.replay?.before.round,b.round);
 assert.deepEqual(after.replay!.orders.filter(o=>b.units.some(u=>u.id===o.unit&&u.seat>=0)),submitted);
 assert.deepEqual(after.replay!.events,outcome.events);
 assert.deepEqual(after.game,outcome.battle);
 return {next,outcome,submitted,visible:[...submitted,...seen]};
}

test('all 630 idle openings match the authoritative Ready result, including automatic Guard',()=>{
 let count=0;
 for(const hero of Object.keys(heroes))for(const seed of ['FIRE','MOSS','DEW','EGG','INK','SALT'])for(const lane of [0,1,2]){
  const {submitted}=commit(open(hero,seed,lane),[]);
  assert.deepEqual(submitted,[{unit:'p0',guard:true}]);
  count++;
 }
 assert.equal(count,39*6*3);
});

test('movement, automatic Guard, lethal aftermath and expiring fields use the real turn boundary',()=>{
 const r=open(),b=r.fronts[0].game!;
 const move=at(moves(b,'p0')[0]);
 const {outcome}=commit(r,[{unit:'p0',move}]);
 assert.ok(outcome.events.some(e=>e.kind==='move'&&e.actor==='p0'&&same(e.to,move)));
 assert.ok(outcome.events.some(e=>e.kind==='guard'&&e.actor==='p0'));
 const expiring=b.tiles.find(t=>!t.field&&!t.surfaceTurns&&dist(t,b.units[0])>2)!;
 Object.assign(expiring,{field:['air'],ttl:1,remaining:{air:1}});
 b.units[0].hp=1;
 const lethal=commit(r,[]);
 assert.equal(lethal.next.phase,'lost');
 assert.ok(lethal.outcome.events.some(e=>e.kind==='defeat'&&e.target==='p0'));
 assert.equal(lethal.outcome.battle.tiles.find(t=>same(t,expiring))!.field,undefined);
 assert.deepEqual(expiring.field,['air']);
});

test('a teammate’s unfinished move stays provisional until their own Ready, including a contested landing',()=>{
 let r=enroll(begin('FIRE',build(),true),build('steezo'));
 r=step(r,0,{op:'start',floor:1});
 for(const seat of [0,1])r=step(r,seat,{op:'lock',floor:1,lane:1});
 const b=r.fronts[0].game!;
 const other=moves(b,'p1'),move=at(moves(b,'p0').find(z=>other.some(t=>same(t,z)))!);
 const mine={unit:'p0',move},ally={unit:'p1',move};
 r=step(r,1,{op:'plan',round:1,floor:1,orders:[ally]});
 const f=r.fronts[0];
 const provisional=preview(b,[...f.draft,mine],knownOrders(f),0,f.spent,true);
 assert.deepEqual(provisional.submitted,[{...mine,guard:true},ally]);
 assert.deepEqual(f.draft,[ally]);
 r=step(r,0,{op:'ready',round:1,floor:1,orders:[mine]});
 const locked=r.fronts[0];
 assert.deepEqual(locked.draft,provisional.submitted);
 assert.deepEqual(preview(b,locked.draft,knownOrders(locked),0,locked.spent,false),provisional);
 const {outcome,submitted}=commit(r,[ally],1);
 assert.equal(outcome.events.filter(e=>e.kind==='bounce').length,2);
 assert.ok(submitted.every(o=>o.guard));
});

test('scout costs limit Guard per fighter, Owl discounts one report and a reserve has a separate AP budget',()=>{
 for(const sign of ['comet','owl'] as const){
  let r=begin('MOSS',build('oh_tipi',sign));
  r.floor=4;
  r.seats[0].allies=['steezo'];
  r.seats[0].reserves={steezo:repertoire('steezo')};
  r=step(r,0,{op:'lock',floor:4,lane:1});
  const initial=r.fronts[0],unseen=knownOrders(initial);
  assert.equal(unseen.length,0);
  const hidden=preview(initial.game!,[],unseen,0,{},true);
  const rivals=initial.game!.units.filter(u=>u.seat<0);
  assert.equal(rivals.length,2);
  assert.ok(!hidden.outcome.events.some(e=>rivals.some(u=>u.id===e.actor)));
  for(const rival of rivals)r=step(r,0,{op:'read',floor:4,round:1,unit:'p0',target:rival.id});
  const f=r.fronts[0],b=f.game!;
  assert.equal(f.spent.p0,sign==='owl'?1:2);
  assert.equal(knownOrders(f).length,rivals.length);
  const move=at(moves(b,'p0').find(m=>m.cost===2)!);
  const {submitted}=commit(r,[{unit:'p0',move}]);
  assert.equal(!!submitted.find(o=>o.unit==='p0')?.guard,sign==='owl');
  assert.ok(submitted.find(o=>o.unit==='a0')?.guard);
 }
});

test('FIRE teaches a real interception and an optional blend whose extra cover can save Cinder',()=>{
 const start=open(),first=commit(start,[jet]);
 const initial=start.fronts[0].game!;
 assert.equal(compareEcho(initial,first.visible,first.outcome,'p0'),undefined);
 const clash=first.outcome.events.find(e=>e.kind==='clash')!;
 assert.equal(clash.text,'Steam');
 assert.equal(clash.time,.5);
 assert.match(relayCredit(initial,first.outcome.events,id=>id)[0],/Steam/);
 const r=first.next,b=r.fronts[0].game!;
 assert.equal(b.units[0].echo,'fire');
 for(const health of [4,3]){
  b.units[1].hp=health;
  const plain=commit(r,[jet]),blend=commit(r,[{...jet,echo:true}]);
  const diff=compareEcho(b,plain.visible,plain.outcome,'p0')!;
  assert.deepEqual(diff,compareEcho(b,blend.visible,blend.outcome,'p0'));
  assert.equal(diff.name,'Steam');
  assert.equal(diff.target,b.units[1].name);
  assert.equal(diff.score,-1);
  const healthText=(hp:number)=>hp?Math.round(10*hp)+' HP':'KO';
  assert.equal(diff.plain,healthText(plain.next.fronts[0].game!.units[1].hp));
  assert.equal(diff.blend,healthText(blend.next.fronts[0].game!.units[1].hp));
  if(health===3)assert.equal(diff.plain,'KO');
 }
});

for(const legacy of [false,true])test('mixed interception previews the actual '+(legacy?'legacy':'two-element')+' reaction',()=>{
 const r=open(),b=r.fronts[0].game!;
 if(legacy){delete r.pairs;delete b.pairs}
 b.units[0].echo='earth';
 const plain=commit(r,[jet]),mixed=commit(r,[{...jet,echo:true}]);
 const diff=compareEcho(b,plain.visible,plain.outcome,'p0')!;
 const clash=mixed.outcome.events.find(e=>e.kind==='clash')!;
 assert.deepEqual(clash.elements,legacy?['fire','water','earth']:['fire','water']);
 assert.equal(diff.name,clash.text);
});

test('a blend can immediately recover the same echo by intercepting an enemy spell',()=>{
 const r=open(),b=r.fronts[0].game!;
 b.units[0].echo='fire';
 const mixed=commit(r,[{...jet,echo:true}]);
 const diff=compareEcho(b,mixed.visible,mixed.outcome,'p0')!;
 assert.equal(mixed.next.fronts[0].game!.units[0].echo,'fire');
 assert.match(diff.blend,/catch fire/i);
});
