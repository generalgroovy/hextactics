import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,step,openingBattle,surveyGain} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';
import {at,key,dist,same,type Form,type Order} from '../lib/forge/model.ts';
import {chambers,otherRing} from '../lib/forge/rings.ts';
import {issue,resolve} from '../lib/forge/engine.ts';
import {solid} from '../lib/forge/geometry.ts';
import {terrain} from '../lib/forge/reactions.ts';
import {choose} from '../lib/forge/ai.ts';
import {preview} from '../lib/forge/planning.ts';
import {guardLink} from '../lib/forge/replan.ts';
import {sentryOrders} from '../lib/forge/encounters.ts';
import {publicPreview} from '../app/forge/intent-preview.ts';
import {heroes} from '../lib/forge/content.ts';

const build=(hero:string)=>({name:'',hero,sign:'comet' as const});
function room(form:Form='garden'){
 const r=enroll(begin('FIRE',build('oh_tipi'),true),build('steezo'));r.floor=5;
 const d=doors(r.seed,5,2)[1];
 const b=openingBattle(r,{...d,form},r.seats);
 const [p,m]=b.units.filter(u=>u.seat>=0),e=b.units.find(u=>u.seat<0)!;
 b.tiles=[];delete b.find;
 for(let q=-5;q<=5;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=5)b.tiles.push({q,r,height:0,ground:'grass'});
 b.units=[p,m,e];
 const a={q:-1,r:0},z={q:2,r:0};
 b.rings=[a,z];
 Object.assign(p,{q:-3,r:0,spells:['jet','ember','stone','gust','tide','shade','wall']});
 Object.assign(m,{q:1,r:-1}); Object.assign(e,{q:4,r:0});
 for(const u of b.units){u.charge=0;u.trait='';delete u.sign}
 const shot:Order={unit:p.id,action:'cast',spell:'jet',aim:a};
 const guard:Order={unit:m.id,move:z,guard:true};
 return {b,a,z,p,m,e,shot,guard};
}

test('Both rings and all opening positions belong to the door for one through eight seats',()=>{
 const formations=new Set<string>(),forms=new Set<string>();
 for(const seed of ['FIRE','INK','MOSS','GLASS','LEAF','PEAR','TIDE','VALE','SALT','WIND']){
  let r=begin(seed,build('oh_tipi'),true);
  for(const hero of Object.keys(heroes).filter(s=>s!=='oh_tipi').slice(0,7))r=enroll(r,build(hero));
  for(let floor=1;floor<=9;floor++)for(const d of doors(seed,floor,2)){
   if(d.kind==='camp')continue;
   r.floor=floor;
   const one=openingBattle(r,d,[r.seats[0]]),full=openingBattle(r,d,r.seats);
   assert.deepEqual(one.rings,full.rings);assert.deepEqual(one.tiles,full.tiles);
   assert.deepEqual(one.units.filter(u=>u.seat<0),full.units.filter(u=>u.seat<0));
   assert.equal(new Set(full.units.map(key)).size,full.units.length);
   for(const u of full.units)assert.ok(full.tiles.some(t=>same(u,t)&&!solid(t)));
   if(floor<3||floor===9){assert.ok(!one.rings);continue}
   forms.add(d.form!);if(full.formation)formations.add(full.formation);
   const posts=full.units.filter(u=>u.seat<0);
   if(full.formation==='wings')assert.ok(dist(posts[0],posts[1])>=4);
   if(full.formation==='guard')assert.equal(dist(posts[0],posts[1]),1);
   const [a,z]=one.rings!;
   assert.deepEqual(otherRing(one,z),a);assert.ok(dist(a,z)>1);
   for(const h of [a,z])assert.ok(full.tiles.some(t=>same(t,h)&&t.rune));
   if(floor===3){
    const orders=sentryOrders(one);
    assert.deepEqual(orders,sentryOrders(full));assert.equal(orders.length,1);
    assert.ok(!issue(one,orders[0]));assert.ok(resolve(one,orders).events.some(v=>v.kind==='ring'));
   }
  }
 }
 assert.equal(forms.size,6);assert.equal(formations.size,3);
});

test('The teaching shot is shown in advance and uses the same legal order on the server',()=>{
 let r=begin('TIDE',build('steezo'));r.floor=3;
 r=step(r,0,{op:'lock',floor:3,lane:1});
 const f=r.fronts[0],forecast=publicPreview(f),order=forecast.exact[0];
 assert.equal(forecast.exact.length,1);assert.deepEqual(choose(f.game!,'foes').find(o=>o.unit===order.unit),order);
 const turn=step(r,0,{op:'ready',floor:3,round:1,orders:[]}).fronts[0];
 assert.deepEqual(turn.replay!.orders.find(o=>o.unit===order.unit),order);
 assert.equal(turn.reports.length,0);
 assert.ok(turn.replay!.events.some(v=>v.kind==='ring'));
});

test('Earlier runs keep their original positions and scouting. New surveys do not promise a duplicate',()=>{
 const r=begin('FIRE',build('oh_tipi'),true);r.floor=3;r.scouts={1:[1]};
 r.seats[0].routes=[1,1];
 const d=doors(r.seed,3,2)[1];assert.equal(surveyGain(r,d),true);
 const joined=enroll(r,build('steezo'));joined.seats[1].routes=[1,0];
 assert.equal(surveyGain(joined,d),false);
 const old=structuredClone(joined);delete old.rings;
 assert.equal(surveyGain(old,d),true);
 const saved=openingBattle(old,d,old.seats);
 assert.ok(!saved.rings&&!saved.formation);assert.deepEqual(sentryOrders(saved),[]);
});

test('A direct spell transmits one matching field. Splash and opposite fields cannot start loops',()=>{
 for(const form of Object.keys(chambers) as (keyof typeof chambers)[]){
  const {b,shot,a,z}=room(form),input=structuredClone(b);
  const x=resolve(b,[shot]);
  const waves=x.events.filter(v=>v.kind==='ring');
  assert.equal(waves.length,1);
  assert.deepEqual(waves[0].from,a);assert.deepEqual(waves[0].to,z);
  assert.ok(waves[0].elements!.includes(chambers[form].element));
  assert.ok(waves[0].elements!.includes('water'));
  assert.ok(x.battle.tiles.every(t=>terrain(t).length<=2));
  assert.equal(x.battle.tiles.find(t=>same(t,z))!.ttl,2);
  assert.equal(x.battle.tiles.find(t=>t.q===3&&t.r===0)!.ttl,1);
  assert.equal(resolve(b,[{...shot,aim:{q:-1,r:1}}]).events.some(v=>v.kind==='ring'),false);
  assert.deepEqual(b,input);
 }
});

test('Intercepting the shot cancels the distant reaction and a blocked outlet stays silent',()=>{
 const {b,p,e,shot,z}=room('forge');
 Object.assign(e,{q:0,r:0,spells:['ember']});
 const counter:Order={unit:e.id,action:'cast',spell:'ember',aim:at(p)};
 const duel=resolve(b,[counter,shot]);
 assert.ok(duel.events.some(v=>v.kind==='clash'));
 assert.ok(!duel.events.some(v=>v.kind==='ring'));
 b.tiles.find(t=>same(t,z))!.ground='wall';
 assert.ok(!resolve(b,[shot]).events.some(v=>v.kind==='ring'));
});

test('Water cools the far vent. An unguarded bridge occupant is pushed and a guarding one stays',()=>{
 const {b,z,shot,m}=room('forge');
 b.tiles.find(t=>same(t,z))!.rune='ember';Object.assign(m,z);
 const wet=resolve(b,[shot]);assert.equal(wet.battle.units[1].hp,m.hp);
 const hot=resolve(b,[{...shot,spell:'stone'}]);assert.equal(hot.battle.units[1].hp,m.hp-4);
 b.form='ford';Object.assign(m,{q:2,r:-1});
 const moved=resolve(b,[shot]).battle.units[1];
 assert.equal(moved.r,-2);
 assert.ok(same(resolve(b,[shot,{unit:m.id,guard:true}]).battle.units[1],m));
 delete b.tiles.find(t=>same(t,z))!.rune;
 const inward=resolve(b,[{...shot,spell:'shade'}]);
 assert.equal(inward.events.find(e=>e.kind==='ring')?.text,'Vortex');
 assert.ok(same(inward.battle.units[1],z));
});

test('A move and Guard link can be previewed, shared, and undone. A hazardous or unaffordable catch stays hidden',()=>{
 const {b,shot,guard,m,p}=room(),mine={unit:m.id};
 const initial=preview(b,[shot],[],1,{},true);
 const hint=guardLink(b,initial,[],1,{},mine)!;
 assert.equal(hint.name,p.name);assert.deepEqual(hint.order,guard);
 const result=resolve(b,[guard,shot]);
 assert.deepEqual(hint.result.outcome,result);
 assert.equal(result.events.filter(e=>e.kind==='ringCharge').length,2);
 assert.ok(result.battle.units.filter(u=>u.seat>=0).every(u=>u.charge>0));
 assert.ok(!guardLink(b,initial,[],1,{[m.id]:4},mine));
 assert.ok(!guardLink(b,preview(b,[],[],1,{},true),[],1,{},mine));
 b.form='forge';const hot={...shot,spell:'stone'};
 assert.ok(!guardLink(b,preview(b,[hot],[],1,{},true),[],1,{},mine));
 m.charge=3;assert.ok(!guardLink(b,initial,[],1,{},mine));
});
test('A ring works in either direction and never passes charge to a rival',()=>{
 const {b,a,z,shot,e}=room('gate');
 Object.assign(e,z);
 const theirs={unit:e.id,action:'cast' as const,spell:'ember',aim:z,guard:true};
 e.spells=['ember'];
 const result=resolve(b,[theirs,shot]);
 assert.deepEqual(result,resolve(b,[shot,theirs]));
 assert.equal(result.events.filter(v=>v.kind==='ring').length,2);
 assert.ok(!result.events.some(v=>v.kind==='ringCharge'));
 assert.ok(terrain(result.battle.tiles.find(t=>same(t,a))!).length<=2);
});
