import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,issue,moves,cost,corners,targets,area,danger,path,dusk,reaction} from '../lib/forge/engine.ts';
import {choose} from '../lib/forge/ai.ts';
import {battle,doors} from '../lib/forge/world.ts';
import {heroes,spells} from '../lib/forge/content.ts';
import {elements,dist,same,type Battle,type Fighter,type Hex,type Order,type Tile} from '../lib/forge/model.ts';

const p=(q:number,r=0)=>({q,r});
const unit=(id:string,q:number,r=0,seat=0):Fighter=>({
 ...p(q,r),id,seat,hero:'oh_tipi',name:id,hp:12,maxHp:12,
 spells:Object.keys(spells),trait:'',charge:0,status:{},perks:[]
});
function scene(units=[unit('a',-2),unit('b',2,0,-1)]):Battle{
 const tiles:Tile[]=[];
 for(let q=-6;q<=6;q++)for(let r=-6;r<=6;r++)
  if(dist(p(q,r),p(0))<=6)tiles.push({q,r,height:0,ground:'grass'});
 return {tiles,units,round:1,floor:4,theme:'tide',title:'Sparring',seed:'TEST'};
}
const cell=(b:Battle,at:Hex)=>b.tiles.find(t=>same(t,at))!;
const cast=(unit:string,spell:string,aim:Hex,via?:Hex):Order=>({unit,action:'cast',spell,aim,via});
const actor=(b:Battle,id:string)=>b.units.find(u=>u.id===id)!;
function go(b:Battle,...orders:Order[]){
 for(const o of orders)assert.equal(issue(b,o),undefined,JSON.stringify(o));
 const before=JSON.stringify(b),plans=JSON.stringify(orders);
 const a=resolve(b,orders);
 assert.deepEqual(a,resolve(b,JSON.parse(plans).reverse()));
 assert.equal(JSON.stringify(b),before);assert.equal(JSON.stringify(orders),plans);
 return a;
}

test('midair meeting is continuous, cancels both target effects and leaves a seven-tile Steam screen',()=>{
 const b=scene(),shot=cast('a','jet',p(2)),answer=cast('b','ember',p(-2));
 const result=go(b,shot,answer),events=result.events;
 assert.deepEqual(result.battle.units.map(u=>u.hp),[12,12]);
 const hit=events.find(e=>e.kind==='clash')!;
 assert.deepEqual(hit.to,p(0));assert.equal(hit.time,.5);
 assert.equal(hit.text,'Steam');assert.equal(hit.area?.length,7);
 assert.deepEqual(cell(result.battle,p(0)).field,['fire','water']);
 assert.equal(cell(result.battle,p(0)).ttl,2);assert.equal(cell(result.battle,p(1)).ttl,1);
 assert.ok(!cell(result.battle,p(2)).field&&!cell(result.battle,p(-2)).field);
 assert.ok(events.filter(e=>e.kind==='cast').every(e=>e.time===.5&&!e.area?.length));
});

test('one simultaneous six-way interception paints one field and spends each projectile once',()=>{
 const b=scene([
  unit('a',-2),unit('b',2,0,-1),unit('c',0,-2,1),
  unit('d',0,2,-1),unit('e',2,-2,2),unit('f',-2,2,-1)
 ]);
 const volley=b.units.map((u,i)=>cast(u.id,['ember','jet','stone','gust','bolt','shade'][i],p(-u.q,-u.r)));
 const {events,battle}=go(b,...volley);
 const hits=events.filter(e=>e.kind==='clash');
 assert.equal(hits.length,1);
 assert.deepEqual(hits[0].elements,elements);
 assert.equal(hits[0].text,'Prismatic storm');
 assert.equal(events.filter(e=>e.kind==='cast'&&e.time===.5).length,6);
 assert.ok(battle.units.every(u=>u.charge===1&&u.hp===u.maxHp));
});

test('passing a line at different times never intercepts, opposing shots between hex centres still meet',()=>{
 let b=scene([unit('a',-2),unit('b',0,-1,-1)]);
 const late=go(b,cast('a','jet',p(2)),cast('b','ember',p(0,3)));
 assert.equal(late.events.some(e=>e.kind==='clash'),false);
 b=scene([unit('a',-2),unit('b',1,0,-1)]);
 const middle=go(b,cast('a','jet',p(1)),cast('b','ember',p(-2)));
 const launch=middle.events.find(e=>e.kind==='cast')!;
 assert.equal(launch.to.q,-.5);
 assert.ok(middle.events.some(e=>e.kind==='clash'));
});

test('Guard relays borrow at the corner, never before. Impact-only items never join interceptions',()=>{
 for(const t of [.25,.5,.75]){
  const q=-3+4*t;
  const b=scene([unit('a',-3),unit('relay',-1,0,1),unit('foe',q,-4*t,-1)]);
  actor(b,'a').perks=['coal'];actor(b,'relay').hero='treevor_mason';
  const shot=cast('a','jet',p(1),p(-1)),answer=cast('foe','shade',p(q,4*(1-t)));
  const resolved=go(b,shot,{unit:'relay',guard:true},answer);
  assert.equal(!!actor(resolved.battle,'relay').status.ward,t>.5);
  assert.equal(resolved.events.some(e=>e.kind==='relay'),t>.5);
  const hit=resolved.events.find(e=>e.kind==='clash')!;
  assert.equal(hit.time,t);
  assert.deepEqual(hit.elements,t>.5?['water','earth','dark']:['water','dark']);
 }
 const b=scene([unit('a',-3),unit('relay',-1,0,1),unit('foe',1,0,-1)]);
 actor(b,'a').perks=['coal'];actor(b,'relay').hero='treevor_mason';
 const result=go(b,cast('a','jet',p(1),p(-1)),{unit:'relay',guard:true});
 assert.deepEqual(cell(result.battle,p(1)).field,['fire','water','earth']);
});

test('both legs need sight, AP is shared with scout, and high ground changes range',()=>{
 const b=scene(),shot=cast('a','jet',p(2)),via=p(0,1);
 cell(b,p(0)).ground='wall';
 assert.ok(issue(b,shot));assert.ok(!targets(b,shot).some(t=>same(t,p(2))));
 assert.ok(corners(b,shot).some(h=>same(h,via)));
 const lob={...shot,via,guard:true};
 assert.equal(cost(b,lob),4);assert.equal(issue(b,lob),undefined);
 assert.ok(issue(b,lob,1));assert.equal(issue(b,{...lob,guard:false},1),undefined);
 assert.ok(danger(b,'a').length>0);
 const route=go(b,lob);assert.equal(actor(route.battle,'b').hp,9);
 assert.equal(area(b,lob).length,7);
 cell(b,p(0)).ground='grass';cell(b,p(0)).height=1;
 assert.ok(issue(b,shot));cell(b,p(0)).height=0;
 const far=cast('a','jet',p(4));assert.ok(issue(b,far));
 cell(b,p(-2)).height=1;assert.equal(issue(b,far),undefined);
});

test('hover danger matches the union of legal direct shots and routes around a barrier',()=>{
 const b=scene();
 const u=actor(b,'a');
 u.status.root=1;u.spells=['lance','jet'];
 cell(b,p(0)).ground='wall';
 const expected=new Set<string>();
 const direct=new Set<string>();
 const id=(h:Hex)=>h.q+','+h.r;
 for(const t of b.tiles)if(dist(t,u)===1)expected.add(id(t));
 for(const spell of u.spells){
  const shot:Order={unit:'a',action:'cast',spell};
  for(const via of [undefined,...corners(b,shot)]){
   for(const aim of targets(b,{...shot,via}))for(const z of area(b,{...shot,aim,via})){
    expected.add(id(z));
    if(!via)direct.add(id(z));
   }
  }
 }
 assert.ok(expected.has('4,0')&&!direct.has('4,0'));
 assert.deepEqual(new Set(danger(b,u.id).map(id)),expected);
});

test('effort follows water, contiguous ice slides to the bank, walls and occupied endpoints stop movement',()=>{
 const b=scene([unit('a',-3),unit('b',4,0,-1)]);
 cell(b,p(-2)).ground='water';
 assert.equal(cost(b,{unit:'a',move:p(-1)}),2);
 for(let q=-2;q<=2;q++)cell(b,p(q)).ground='ice';
 const skid={unit:'a',move:p(2)};
 assert.equal(cost(b,skid),1);
 assert.deepEqual(path(b,skid),[-2,-1,0,1,2].map(n=>p(n)));
 assert.ok(moves(b,'a',1).some(t=>same(t,p(2))));
 cell(b,p(1)).ground='wall';
 assert.equal(cost(b,{unit:'a',move:p(0)}),1);
 assert.ok(issue(b,{unit:'a',move:p(1)}));
 assert.ok(issue(b,{unit:'a',move:p(4)}));
});

test('disputed landing interrupts an out-of-range order but both parties have the same forecast',()=>{
 const b=scene(),launch=cast('a','ember',p(4));
 const result=go(b,{...launch,move:p(0)},{unit:'b',move:p(0)});
 assert.equal(result.events.filter(e=>e.kind==='bounce').length,2);
 assert.equal(result.events.find(e=>e.kind==='miss')?.actor,'a');
 assert.ok(!result.events.some(e=>e.kind==='cast'));
 assert.deepEqual(result.battle.units.map(u=>u.q),[-2,2]);
});

test('a focused volley crosses protection once. A lethal attack does not erase the other shot',()=>{
 const b=scene([unit('a',-2),unit('c',0,2,1),unit('b',0,0,-1)]);
 const result=go(b,cast('a','jet',p(0)),cast('c','jet',p(0)),{unit:'b',guard:true});
 assert.equal(actor(result.battle,'b').hp,8);
 assert.equal(result.events.filter(e=>e.kind==='blocked').length,1);
 actor(b,'b').hp=1;
 const counter=go(b,cast('a','jet',p(0)),cast('b','lance',p(0,2)));
 assert.equal(actor(counter.battle,'c').hp,7);
 assert.ok(counter.events.some(e=>e.kind==='hit'&&e.target==='c'&&e.phase==='field'&&e.amount===1));
 assert.equal(counter.battle.winner,'party');
 assert.ok(counter.events.some(e=>e.kind==='defeat'&&e.target==='b'));
});

test('force, collision damage, Guard anchoring and persistent hazards use the final landing',()=>{
 const b=scene([unit('a',-2),unit('b',0,0,-1)]);
 const gust=cast('a','gust',p(0));
 cell(b,p(2)).ground='wall';cell(b,p(1)).field=['fire'];cell(b,p(1)).ttl=2;
 const pushed=go(b,gust);
 assert.equal(actor(pushed.battle,'b').q,1);
 assert.ok(pushed.events.some(e=>e.text==='Impact −20'));
 assert.ok(pushed.events.some(e=>e.phase==='field'&&e.kind==='hit'&&e.target==='b'));
 const stayed=go(b,gust,{unit:'b',guard:true});
 assert.equal(actor(stayed.battle,'b').q,0);
 assert.equal(actor(stayed.battle,'b').hp,12);
});

test('all 63 mixtures are stable in any order, and temporary walls preserve the base terrain',()=>{
 const names=new Set<string>();
 for(let mask=1;mask<64;mask++){
  const es=elements.filter((_,i)=>mask&(1<<i));
  const result=reaction(es);
  assert.deepEqual(result,reaction([...es,...es].reverse()));
  assert.ok(result.name&&result.detail);
  names.add(result.name);
 }
 assert.equal(names.size,63);
 const b=scene();
 cell(b,p(0)).ground='bridge';
 let next=go(b,cast('a','wall',p(0))).battle;
 assert.equal(cell(next,p(0)).ground,'wall');
 next=go(next).battle;
 assert.equal(cell(next,p(0)).ground,'wall');
 next=go(next).battle;
 assert.equal(cell(next,p(0)).ground,'bridge');
});

test('Snare drains charge and stops walking. A rooted caster can still cleanse and heal',()=>{
 const b=scene();
 actor(b,'b').charge=3;
 const trapped=go(b,cast('a','snare',p(2))).battle;
 const target=actor(trapped,'b');
 assert.equal(target.charge,2);
 assert.equal(target.hp,10);
 assert.equal(target.status.root,1);
 assert.deepEqual(moves(trapped,target.id),[]);
 target.status.burn=2;
 const saved=go(trapped,cast('b','mend',p(2)));
 const restored=actor(saved.battle,'b');
 assert.equal(restored.hp,12);
 assert.ok(!restored.status.burn&&!restored.status.root);
 assert.equal(restored.charge,1); // gain a charge for healing, then lose two to Eclipse
 assert.ok(moves(saved.battle,target.id).length>0);
});

test('signature requires three charges, resets on firing and can be recharged. Dusk ends a standoff',()=>{
 let b=scene();
 const sig=cast('a',heroes.oh_tipi.signature,p(1));
 for(let i=0;i<3;i++){
  assert.ok(issue(b,sig));
  b=go(b,{unit:'a',action:'guard'}).battle;
 }
 assert.equal(actor(b,'a').charge,3);
 b=go(b,sig).battle;assert.equal(actor(b,'a').charge,0);
 assert.equal(dusk(8),0);assert.equal(dusk(9),1);
 while(!b.winner&&b.round<=14)b=go(b).battle;
 assert.ok(b.winner);assert.ok(b.units.some(u=>u.hp===0));
});

test('the opening shot, public AI styles and 1–8 seat decisions are legal and reproducible',()=>{
 const crew=Object.values(heroes).slice(0,8).map((h,seat)=>({hero:h.id,seat,kit:h.kit,perks:[],allies:[]}));
 for(const n of [1,2,4,8]){
  const b=battle('FIRE',doors('FIRE',4)[1],crew.slice(0,n));
  for(const style of ['attack','control','defend','mixed'] as const){
   const orders=choose(b,'party',style);
   assert.equal(orders.length,n);
   assert.deepEqual(orders,choose(b,'party',style));
   for(const o of orders)assert.equal(issue(b,o),undefined);
  }
  go(b,...choose(b,'party'),...choose(b,'foes'));
 }
 const first=battle('FIRE',doors('FIRE',1)[1],crew.slice(0,1));
 const foe=first.units.find(v=>v.seat<0)!;
 const response=cast(first.units[0].id,'jet',atPoint(foe));
 function atPoint(v:Hex){return p(v.q,v.r)}
 const preview=go(first,response,...choose(first,'foes'));
 assert.ok(preview.events.some(e=>e.kind==='clash'&&e.text==='Steam'));
});

test('a reunion only waives friendly opening corners, leaving an AP for scouting or guarding',()=>{
 const b=scene(),o={...cast('a','jet',p(2),p(0)),guard:true};
 assert.equal(issue(b,o,1),'Not enough AP');
 b.reunion=true;
 assert.equal(issue(b,o,1),undefined);
 assert.equal(cost(b,o),3);
 assert.equal(cost(b,{...o,unit:'b',aim:p(-2)}),4);
 assert.equal(cost(go(b,o).battle,o),4);
});

test('extra attacks still apply terrain. Direct damage uses two hits, independent of order',()=>{
 const b=scene([unit('a',-1),unit('b',1,0,1),unit('c',0,-1,2),unit('d',0,1,3),unit('target',0,0,-1)]);
 const orders:Order[]=['a','b','c','d'].map(unit=>({unit,action:'strike',aim:p(0)}));
 const result=go(b,...orders);
 assert.equal(actor(result.battle,'target').hp,8);
 assert.equal(result.events.filter(e=>e.kind==='excess').length,2);
 const mixed=go(b,...orders.slice(0,3),cast('d','ember',p(0)));
 assert.ok(mixed.events.some(e=>e.kind==='hit'&&e.actor==='d'));
 assert.ok(cell(mixed.battle,p(0)).field?.includes('fire'));
});

test('a shield absorbs two once and does not extinguish vents, Water does',()=>{
 const b=scene([unit('a',0),unit('b',1,0,-1)]);
 const o:Order={unit:'b',action:'strike',aim:p(0)};
 b.aid=[{unit:'a',from:2}];cell(b,p(0)).rune='ember';
 const x=go(b,o);
 assert.equal(actor(x.battle,'a').hp,10);
 assert.equal(x.events.find(e=>e.kind==='blocked')?.amount,2);
 assert.equal(actor(go(x.battle,o).battle,'a').hp,6);
 Object.assign(cell(b,p(0)),{field:['water'],ttl:3});
 assert.equal(actor(go(b).battle,'a').hp,12);
});

test('runes resolve where fighters finish the turn',()=>{
 for(const kind of ['stride','spark','shield','spring'] as const){
  const b=scene(),u=actor(b,'a');u.hp=7;
  cell(b,p(-1)).rune=kind;
  const v=actor(go(b,{unit:'a',move:p(-1)}).battle,'a');
  if(kind==='stride')assert.equal(v.status.haste,1);
  if(kind==='shield')assert.equal(v.status.ward,1);
  if(kind==='spark')assert.equal(v.charge,1);
  if(kind==='spring')assert.equal(v.hp,9);
 }
});
