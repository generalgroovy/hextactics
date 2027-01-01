import test from 'node:test';
import assert from 'node:assert/strict';
import {type Battle,type Element,type Fighter,type Hex,type Order,at,same,key,dirs,elements,dist} from '../lib/forge/model.ts';
import {spells} from '../lib/forge/content.ts';
import {baseCast} from '../lib/forge/schools.ts';
import {matchArea,matches} from '../lib/forge/matches.ts';
import {matchTargets,preview,compareEcho} from '../lib/forge/planning.ts';
import {cost,issue,danger,path,resolve} from '../lib/forge/engine.ts';
import {tileMap,sight} from '../lib/forge/geometry.ts';
import {terrain} from '../lib/forge/reactions.ts';
import {tickFields} from '../lib/forge/terrain.ts';
import {begin,openingBattle} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';

const h=(q=0,r=0)=>({q,r}),centre=h();
function fighter(id:string,seat:number,pos:Hex):Fighter{
 return {...pos,id,seat,hero:'oh_tipi',name:id,trait:'',status:{},hp:10,maxHp:10,spells:[...Object.values(baseCast),'freeze','current'],perks:[],charge:0,sign:'comet'};
}
function scene(el:Element){
 const b:Battle={seed:'POOL',surges:true,rules:2,pairs:true,craft:true,round:2,theme:'cove',title:'Pool',floor:5,
  units:[fighter('p',0,h(-4)),fighter('e',-1,h(4))],tiles:[]};
 for(let q=-7;q<=7;q++)for(let r=-6;r<=6;r++)if(dist(h(q,r),centre)<=7)b.tiles.push({q,r,ground:'grass',height:0});
 Object.assign(tileMap(b).get('0,0')!,{field:[el],ttl:2,remaining:{[el]:2}});
 return b;
}
const plan=(e:Element,aim=centre,unit='p'):Order=>({unit,aim,action:'cast',spell:baseCast[e]});
const surface=(b:Battle,pos=centre)=>tileMap(b).get(key(pos))!;
const extra=(r:ReturnType<typeof resolve>)=>r.events.find(e=>e.kind==='surge'&&e.actor==='p');

test('All 36 matching aims are legal, cost the same, and use one exact footprint in prediction and playback',()=>{
 for(const element of elements)for(const d of dirs){
  const b=scene(element);
  Object.assign(b.units[0],h(-4*d.q,-4*d.r));
  Object.assign(b.units[1],h(5,1));
  const o=plan(element),before=structuredClone(b);
  assert.equal(issue(b,o),undefined);
  assert.equal(cost(b,o),2);
  assert.deepEqual(matchTargets(b,0,o,[centre,h(0,1)],[],[],{}),[centre]);
  const result=resolve(b,[o]);
  assert.deepEqual(b,before);
  assert.deepEqual(result,preview(b,[o],[],0,{},true).outcome);
  assert.equal(extra(result)?.text,matches[element].name);
  assert.deepEqual(extra(result)?.area,matchArea(b,tileMap(b),spells[o.spell!],b.units[0],surface(b)));
  assert.equal(result.events.filter(e=>e.kind==='cast').length,1);
 }
});

test('No bonus for a splash, a mixed tile, a different technique, or a fresh field painted this turn',()=>{
 const b=scene('water'),o=plan('water');
 assert.equal(extra(resolve(b,[plan('water',h(0,1))])),undefined);
 assert.equal(extra(resolve(b,[{...o,spell:'freeze'}])),undefined);
 surface(b).field=['water','earth'];
 assert.equal(extra(resolve(b,[o])),undefined);
 surface(b).field=undefined;surface(b).remaining=undefined;
 b.units.push(fighter('mate',1,h(-3,1)));
 const actions=[o,plan('water',centre,'mate')];
 const one=resolve(b,actions);
 assert.deepEqual(one,resolve(b,actions.reverse()));
 assert.equal(one.events.some(t=>t.kind==='surge'),false);
 assert.equal(extra(resolve(one.battle,[o]))?.text,'Ice Run');
});

test('A matching star respects known interceptions, echoes, borrowed corners and automatic imprints',()=>{
 const b=scene('water'),o=plan('water'),enemy=plan('fire',centre,'e');
 assert.deepEqual(matchTargets(b,0,o,[centre],[],[enemy],{}),[]);
 assert.ok(resolve(b,[o,enemy]).events.some(e=>e.kind==='clash'));
 b.units[0].echo='earth';
 assert.equal(extra(resolve(b,[{...o,echo:true}])),undefined);
 const choice=compareEcho(b,[o],resolve(b,[o]),'p');
 assert.match(choice!.detail,/Ice Run|position|landing/);
 b.units.push(fighter('mate',1,h(-2,1)));
 b.units[2].weapon='saber';
 assert.equal(extra(resolve(b,[{...o,via:h(-2,1)},{unit:'mate',guard:true}])),undefined);
 b.units[0].perks=['quill'];surface(b,b.units[0]).height=1;
 assert.equal(extra(resolve(b,[o])),undefined);
});

test('Ice Run makes a temporary three-step slide. Fire cuts it in the same volley',()=>{
 const b=scene('water'),o=plan('water');
 const plain=resolve(b,[o]);
 assert.deepEqual(extra(plain)?.area,[centre,h(1),h(2)]);
 const crossing=plain.battle;
 Object.assign(crossing.units[0],h(-1));
 assert.deepEqual(path(crossing,{unit:'p',move:h(2)}),[centre,h(1),h(2)]);
 assert.equal(surface(crossing,h(2)).surfaceTurns,1);
 tickFields(crossing);
 assert.equal(surface(crossing,h(2)).ground,'grass');
 tickFields(crossing);
 assert.equal(surface(crossing).ground,'grass');
 b.units.push(fighter('mate',1,h(2,-3)));
 const flames=plan('fire',h(2),'mate'),melt=resolve(b,[o,flames]);
 assert.deepEqual(extra(melt)?.area,[centre]);
 assert.deepEqual(melt,resolve(b,[flames,o]));
 const steam=melt.events.find(t=>t.kind==='field'&&t.text==='Steam');
 assert.ok(steam?.area?.some(p=>same(p,h(2))));
 assert.notEqual(surface(melt.battle,h(2)).ground,'ice');
});

test('Bend steers the ice, higher ground and walls stop it, a natural pool returns after thaw',()=>{
 const b=scene('water'),o={...plan('water'),via:h(0,-1)};
 Object.assign(b.units[0],h(-2,-1));
 surface(b).ground='water';
 const a=resolve(b,[o]);
 assert.ok(extra(a));
 assert.deepEqual(extra(a)?.area,[centre,h(0,1),h(0,2)]);
 Object.assign(b.units[0],h(-4));
 for(const blocker of [{ground:'wall'},{height:1}]){
  Object.assign(surface(b,h(1)),{height:0,ground:'grass'},blocker);
  assert.deepEqual(extra(resolve(b,[plan('water')]))?.area,[centre]);
 }
 tickFields(a.battle);tickFields(a.battle);
 assert.equal(surface(a.battle).ground,'water');
});

test('Forkfire lights separate forks past the splash. Water quenches one fork, no extra direct hit',()=>{
 const b=scene('fire');
 surface(b,h(0,2)).ground='water';
 Object.assign(b.units[1],h(2,-2));
 const result=resolve(b,[plan('fire')]);
 assert.equal(extra(result)?.area?.length,4);
 assert.equal(result.battle.units[1].hp,9);
 assert.equal(result.events.some(e=>e.phase==='impact'&&e.kind==='hit'),false);
 assert.ok(result.events.some(e=>e.kind==='field'&&e.text==='Steam'&&e.area?.some(p=>same(p,h(0,2)))));
});

test('Stone Gate leaves a gap, protects rings, people and pickups, and restores sight after two turns',()=>{
 const b=scene('earth'),o=plan('earth');
 const r=resolve(b,[o]);
 assert.deepEqual(extra(r)?.area?.map(key).sort(),['0,1','1,-1']);
 const line=(m:Battle)=>sight(tileMap(m),surface(m,h(-1,1)),surface(m,h(1,1)));
 assert.ok(!line(r.battle));
 assert.equal(surface(r.battle).ground,'grass');
 tickFields(r.battle);tickFields(r.battle);assert.ok(line(r.battle));
 b.find={...h(0,1),weapon:'trident',ineligible:[]};
 b.rings=[h(1,-1),h(2,1)];
 assert.equal(extra(resolve(b,[o])),undefined);
 delete b.rings;
 b.units.push(fighter('mate',1,h(1,-1)));
 assert.equal(extra(resolve(b,[o])),undefined);
});

test('Wind Tunnel carries a rival between the caster and splash, Guard holds them in place',()=>{
 const b=scene('air');Object.assign(b.units[1],h(-2));
 const o=plan('air'),r=resolve(b,[o]);
 assert.deepEqual(at(r.battle.units[1]),centre);
 assert.equal(r.battle.units[1].hp,10);
 assert.deepEqual(at(resolve(b,[o,{unit:'e',guard:true}]).battle.units[1]),h(-2));
});
test('Halo lifts a mark and heals a friend outside the damage splash',()=>{
 const b=scene('light');
 b.units.push({...fighter('mate',1,h(2)),hp:5,status:{burn:2,root:2,blind:2}});
 Object.assign(b.units[1],h(0,2));
 const out=resolve(b,[plan('light')]).battle;
 assert.equal(out.units[1].hp,10);
 assert.equal(out.units[2].hp,6);
 assert.deepEqual(out.units[2].status,{});
});
test('Gravity Well catches only the outer ring. Knockback, guard and walls use the usual rules',()=>{
 const b=scene('dark');Object.assign(b.units[1],h(2,-1));
 const o=plan('dark'),r=resolve(b,[o]);
 assert.deepEqual(at(r.battle.units[1]),h(1,-1));
 assert.equal(r.battle.units[1].hp,10);
 assert.deepEqual(at(resolve(b,[o,{unit:'e',guard:true}]).battle.units[1]),h(2,-1));
 surface(b,h(1,-1)).ground='wall';
 assert.deepEqual(at(resolve(b,[o]).battle.units[1]),h(2,-1));
});
test('Threat overlay includes remote fire on a matching field, with no free reach through a blocking flank',()=>{
 const b=scene('fire');b.units[0].spells=['ember'];b.units[0].status.root=1;
 Object.assign(b.units[0],h(-6));b.units[0].sign='oak';
 const far=h(2,-2);
 assert.ok(danger(b,'p').some(p=>same(p,far)));
 surface(b,h(1,-1)).ground='wall';
 assert.ok(!danger(b,'p').some(p=>same(p,far)));
 surface(b,h(1,-1)).ground='grass';
 delete b.surges;
 assert.ok(!danger(b,'p').some(p=>same(p,far)));
});
test('New climbs teach matching at floor 2. A previous expedition keeps its existing rules',()=>{
 const r=begin('FIRE',{name:'Test',hero:'oh_tipi',sign:'comet'});
 const open=(n:number)=>openingBattle(r,doors(r.seed,n,2,true).find(d=>d.kind!=='camp')!,r.seats);
 assert.ok(!open(1).surges);
 assert.ok(open(2).surges);
 delete r.surges;
 assert.ok(!open(2).surges);
 assert.deepEqual(terrain(surface(scene('water'))),['water']);
});
