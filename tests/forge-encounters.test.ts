import test from 'node:test';
import assert from 'node:assert/strict';
import {choose} from '../lib/forge/ai.ts';
import {batteries,sentryOrders} from '../lib/forge/encounters.ts';
import {issue,resolve} from '../lib/forge/engine.ts';
import {key,at,same,dirs,type Order,type Squad} from '../lib/forge/model.ts';
import {add,flooded,solid,tileMap} from '../lib/forge/geometry.ts';
import {begin,step,knownOrders} from '../lib/forge/run.ts';
import {repertoire} from '../lib/forge/schools.ts';
import {battle,doors,prizes} from '../lib/forge/world.ts';

const roster=['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
const crew:Squad[]=roster.map((hero,seat)=>({hero,seat,kit:repertoire(hero),allies:[],perks:[],rules:2,sign:'comet'}));
const crown=()=>battle('FIRE',doors('FIRE',9,2)[0],crew.slice(0,2));

test('new routes shuffle all six midgame forms and leave old seeded runs intact',()=>{
 const legacy=doors('FIRE',9)[0];
 assert.deepEqual(legacy.enemies,['treevor_mason','jan_wicked','creature-water-brookling']);
 assert.deepEqual(sentryOrders(battle('FIRE',legacy,crew)),[]);
 const original={...crew[0],rules:undefined};
 assert.deepEqual(prizes('FIRE',doors('FIRE',2)[1],original).map(p=>p.value),['luuh_i_zeh','sai_laas','nico_lai']);
 const routes=new Set<string>(),rivals=new Set<string>();
 for(let i=0;i<64;i++){
  const route=[];
  for(let n=3;n<=8;n++){
   const seed='ROUTE'+i;
   const row=doors(seed,n,2);
   assert.deepEqual(row,doors(seed,n,2));
   const forms=row.flatMap(d=>d.form?[d.form]:[]);
   assert.equal(new Set(forms).size,forms.length);
   route.push(row[1].form);
   for(const d of row)for(const e of d.enemies)rivals.add(e);
  }
  assert.equal(new Set(route).size,6);
  routes.add(route.join());
 }
 assert.ok(routes.size>40);
 for(const id of ['kirtap_reburg','der_scheer'])assert.ok(rivals.has(id));
});

test('rotating deployment leaves the same reachable board, prize and opposition for one and eight',()=>{
 const starts=new Set<string>();
 for(const seed of ['FIRE','GALE','MOSS','CRAG','INK','TIDE']){
  for(let n=3;n<=9;n++)for(const d of doors(seed,n,2)){
   if(d.kind==='camp')continue;
   const one=battle(seed,d,crew.slice(0,1)),eight=battle(seed,d,crew);
   assert.deepEqual(one.tiles,eight.tiles);
   assert.deepEqual(one.units.slice(1),eight.units.slice(8));
   assert.deepEqual(one.find,eight.find);
   assert.equal(new Set(eight.units.map(key)).size,eight.units.length);
   const tiles=tileMap(eight),q=[tiles.get(key(eight.units[0]))!],seen=new Set(q.map(key));
   for(const from of q)for(const dir of dirs){
    const t=tiles.get(key(add(from,dir)));
    if(!t||solid(t)||t.height>from.height+1||seen.has(key(t)))continue;
    seen.add(key(t));q.push(t);
   }
   assert.ok(eight.units.every(u=>seen.has(key(u))));
   starts.add(key(eight.units[0]));
   if(n===9)for(const round of [1,2]){
    const b={...eight,round};
    const salvos=sentryOrders(b);
    assert.equal(salvos.length,2);
    assert.ok(salvos.every(o=>o.spell==='flare'&&!issue(b,o)));
    assert.deepEqual(salvos,sentryOrders({...one,round}));
   }
  }
 }
 assert.equal(starts.size,7);
});

test('high gates leave two wet side crossings and a dry shielded centre',()=>{
 for(const [seed,floor] of [['GALE',7],['FIRE',8]] as const){
  const door=doors(seed,floor,2)[1];
  assert.equal(door.form,'gate');
  const grid=tileMap(battle(seed,door,crew));
  assert.equal(grid.get('0,0')?.ground,'bridge');
  for(const s of [-1,1]){
   const outer=grid.get(key({q:-s,r:2*s}))!;
   assert.ok(flooded(outer)&&!solid(outer));
   assert.ok(solid(grid.get(key({q:s<0?1:0,r:s}))!));
   assert.equal(grid.get(key({q:s,r:0}))?.rune,'shield');
  }
 }
});

test('both sentries advertise exactly their legal orders without spending a scout each turn',()=>{
 let r=begin('FIRE',{name:'Pilot',hero:'oh_tipi',sign:'comet'});
 r.floor=9;
 r=step(r,0,{op:'lock',floor:9,lane:1});
 const f=r.fronts[0],salvos=knownOrders(f);
 assert.deepEqual(salvos.map(o=>o.aim),batteries.map(p=>p.wing));
 assert.deepEqual(salvos,choose(f.game!,'foes').filter(o=>['e2','e3'].includes(o.unit)));
 assert.throws(()=>step(r,0,{op:'read',floor:9,round:1,target:'e2',unit:'p0'}));
 r=step(r,0,{op:'ready',floor:9,round:1,orders:[{unit:'p0',action:'guard'}]});
 const next=r.fronts[0];
 // A low-health warning may also reveal the champion who hit us.
 const announced=sentryOrders(next.game!);
 assert.deepEqual(knownOrders(next).filter(o=>['e2','e3'].includes(o.unit)),announced);
 assert.deepEqual(announced.map(o=>o.aim),[{q:0,r:0},{q:0,r:0}]);
 assert.deepEqual(knownOrders(next).slice(2).map(o=>o.unit),next.warning?[next.warning.rival]:[]);
});

test('water shuts one vent for its actual lifetime and the other keeps firing',()=>{
 const b=crown(),jet:Order={unit:'p0',action:'cast',spell:'jet',aim:at(batteries[0].vent)};
 assert.equal(issue(b,jet),undefined);
 let current=resolve(b,[jet,...sentryOrders(b)]).battle;
 for(let i=0;i<2;i++){
  assert.deepEqual(sentryOrders(current).map(o=>o.spell),[undefined,'flare']);
  current=resolve(current,[]).battle;
 }
 assert.deepEqual(sentryOrders(current).map(o=>o.spell),['flare','flare']);
});

test('the volley can be intercepted, sidestepped, blocked by cover, or delayed by a shove',()=>{
 const b=crown(),[top]=batteries;
 const block:Order={unit:'p0',action:'cast',spell:'jet',aim:at(top.post)};
 Object.assign(b.units[0],top.wing);
 assert.equal(issue(b,block),undefined);
 const intercept=resolve(b,[block,...sentryOrders(b)]);
 assert.ok(intercept.events.some(e=>e.kind==='clash'&&e.actor==='e2'&&e.text==='Steam'));
 assert.ok(!intercept.events.some(e=>e.kind==='hit'&&e.actor==='e2'));
 const retreat=crown(),move:Order={unit:'p0',move:{q:-4,r:0}};
 assert.equal(issue(retreat,move),undefined);
 const clear=resolve(retreat,[move,...sentryOrders(retreat)]);
 assert.equal(clear.battle.units[0].hp,retreat.units[0].hp);
 const covered=crown(),wall:Order={unit:'p0',action:'cast',spell:'wall',aim:{q:1,r:-1}};
 covered.units[0].spells=['wall'];
 assert.equal(issue(covered,wall),undefined);
 const after=resolve(covered,[wall,...sentryOrders(covered)]).battle;
 assert.deepEqual(sentryOrders(after).map(o=>o.spell),[undefined,'flare']);
 const shove=crown(),gust:Order={unit:'p0',action:'cast',spell:'gust',aim:at(top.vent)};
 shove.units[0].spells=['gust'];
 assert.equal(issue(shove,gust),undefined);
 const shifted=resolve(shove,[gust,...sentryOrders(shove)]);
 assert.ok(shifted.events.some(e=>e.kind==='push'&&e.target==='e2'));
 const reset=sentryOrders(shifted.battle)[0];
 assert.ok(!reset.action&&reset.move&&same(reset.move,top.post));
 assert.equal(issue(shifted.battle,reset),undefined);
});

test('a rival can screen a wounded partner with a legal wall when a lane is exposed',()=>{
 const b=crown(),[p,q,u,a]=b.units;
 Object.assign(u,{spells:['wall','stone'],brain:'support',q:1,r:-2});
 Object.assign(a,{q:1,r:0,hp:3});
 Object.assign(q,{q:-2,r:-1});
 for(const t of b.tiles){t.height=0;t.ground='stone';delete t.rune}
 b.form='gate';b.units=[p,q,u,a];
 const wall=choose(b,'foes')[0];
 assert.equal(wall.spell,'wall');
 assert.equal(issue(b,wall),undefined);
 assert.ok(wall.aim&&same(wall.aim,{q:0,r:0}));
});
