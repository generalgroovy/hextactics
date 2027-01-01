import test from 'node:test';
import assert from 'node:assert/strict';
import {at,key,same,dirs,dist,elements,type Battle,type Fighter,type Hex,type Order,type Element} from '../lib/forge/model.ts';
import {terrainLoan,tileMap,traceWake,issue,danger,cost} from '../lib/forge/geometry.ts';
import {pair,terrain,reaction} from '../lib/forge/reactions.ts';
import {choose,consider} from '../lib/forge/ai.ts';
import {resolve} from '../lib/forge/resolve.ts';
import {preview,matchTargets} from '../lib/forge/planning.ts';
import {baseCast} from '../lib/forge/schools.ts';
import {begin,openingBattle} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';

const h=(q=0,r=0)=>({q,r}),centre=h();
const cast=(spell='ember',aim=centre,unit='p0'):Order=>({unit,aim,action:'cast',spell});
const bend={...cast(),via:h(-2)};
function fighter(id:string,seat:number,pos:Hex):Fighter{
 return {...pos,id,seat,hero:'red_baron',name:id,trait:'',status:{},hp:10,maxHp:10,
  spells:[...Object.values(baseCast),'tide','lance'],perks:[],charge:0,sign:'oak'};
}
function scene(){
 const b:Battle={seed:'POOL',currents:true,surges:true,rules:2,pairs:true,craft:true,round:4,theme:'cove',title:'Pool',floor:5,
  units:[fighter('p0',0,h(-4)),fighter('e',-1,h(4))],tiles:[]};
 for(let q=-7;q<=7;q++)for(let r=-7;r<=7;r++)if(dist(h(q,r),centre)<=7)b.tiles.push({q,r,ground:'grass',height:0});
 const tiles=tileMap(b),cell=(p=centre)=>tiles.get(key(p))!;
 const field=(p:Hex,...es:Element[])=>Object.assign(cell(p),{field:es,ttl:2,remaining:Object.fromEntries(es.map(e=>[e,2]))});
 return {b,tiles,cell,field};
}

test('Each member of all 15 pairs can steer a trail in six directions. A third school cannot',()=>{
 const {b,tiles,field}=scene();
 for(const a of elements)for(const z of elements){
  if(a===z)continue;
  const source=field(centre,z,a),mix=pair(a,z);
  assert.equal(terrainLoan(source,a),undefined);
  assert.equal(terrainLoan(source,a,true),z);
  for(const other of elements.filter(e=>!mix.includes(e))){
   assert.equal(terrainLoan(source,other,true),undefined);
   assert.ok(!traceWake(tiles,h(-1),source,other,true));
  }
  for(const d of dirs){
   const from=h(-4*d.q||0,-4*d.r||0);
   Object.assign(b.units[0],from);
   Object.assign(b.units[1],h(5,1));
   const expected=[1,2,3].map(n=>h(n*d.q||0,n*d.r||0)),o=cast(baseCast[a]);
   assert.equal(issue(b,o),undefined);
   assert.equal(cost(b,o),2);
   assert.equal(traceWake(tiles,from,source,a),undefined);
   assert.deepEqual(traceWake(tiles,from,source,a,true),{area:expected,elements:mix});
   const result=resolve(b,[o]);
   const trail=result.events.find(e=>e.kind==='wake')!;
   assert.equal(trail.text,reaction(mix).name);
   assert.deepEqual(trail.area,expected);
   assert.ok(!result.events.some(e=>e.kind==='surge'));
   assert.deepEqual(terrain(tileMap(result.battle).get(key(expected[0]))!),mix);
  }
 }
});

test('Bend borrows a pair’s missing half only after turning. Echoes and a guarding ally take priority',()=>{
 const {b,field}=scene();
 field(bend.via,'fire','water');
 const before=structuredClone(b);
 const landing=(orders:Order[])=>resolve(b,orders).events.find(e=>e.kind==='cast'&&e.actor==='p0')?.elements;
 assert.equal(cost(b,bend),3);
 assert.deepEqual(landing([bend]),['fire','water']);
 assert.deepEqual(landing([{...bend,spell:'jet'}]),['fire','water']);
 assert.deepEqual(landing([{...bend,spell:'gust'}]),['air']);
 assert.deepEqual(b,before);
 for(const [from,aim,expected] of [[h(-2,-1),h(-6,3),['fire']],[h(2,-3),h(-2,1),['fire','water']]] as const){
  Object.assign(b.units[1],from);
  const rival=cast('ember',aim,'e');
  assert.equal(issue(b,rival),undefined);
  const clash=resolve(b,[bend,rival]);
  assert.deepEqual(clash.events.find(e=>e.kind==='clash')?.elements,expected);
  assert.ok(!clash.events.some(e=>e.kind==='wake'));
 }
 b.units.push({...fighter('p1',1,bend.via),weapon:'maul'});
 const guard={unit:'p1',guard:true};
 assert.deepEqual(landing([bend,guard]),['fire','earth']);
 b.units[0].echo='light';
 const blended={...bend,echo:true};
 assert.deepEqual(landing([guard,blended]),['fire','light']);
 assert.ok(!resolve(b,[guard,blended]).events.some(e=>e.kind==='relay'));
 delete b.currents;
 assert.deepEqual(landing([bend]),['fire']);
});

test('Recast carries a native pair beyond splash. Blockers, third ingredients and interceptions stop it',()=>{
 const {b,cell,field}=scene();
 cell().ground='water';field(centre,'fire');
 Object.assign(b.units[1],h(3));
 cell(h(3)).rune='ember';
 const o=cast('jet'),r=resolve(b,[o]);
 assert.equal(r.events.filter(e=>e.kind==='wake').length,1);
 assert.ok(r.events.some(e=>e.text==='Cooled'));
 assert.equal(r.battle.units[1].hp,10);
 assert.deepEqual(preview(b,[o],[],0,{},true).outcome,r);
 assert.deepEqual(matchTargets(b,0,o,[centre],[],[],{}),[]);
 assert.equal(resolve({...b,currents:undefined},[o]).battle.units[1].hp,8);
 for(const blocker of [{ground:'wall'},{ground:'tree'},{ground:'grass',height:1},{height:0,field:['dark']}]){
  Object.assign(cell(h(2)),blocker);
  assert.deepEqual(resolve(b,[o]).events.find(e=>e.kind==='wake')?.area,[h(1)]);
 }
 assert.ok(!resolve(b,[cast('gust')]).events.some(e=>e.kind==='wake'));
 b.units[0].echo='earth';
 assert.ok(!resolve(b,[{...o,echo:true}]).events.some(e=>e.kind==='wake'));
 assert.ok(!resolve(b,[o,cast('ember',centre,'e')]).events.some(e=>e.kind==='wake'));
 b.units[0].echo='fire';
 assert.ok(resolve(b,[{...o,echo:true}]).events.some(e=>e.kind==='wake'));
});

test('Only a pre-existing pair can travel. A compatible Bend can steer the same pair around a corner',()=>{
 const {b,field}=scene();
 Object.assign(b.units[0],h(-2,-1));
 b.units.push(fighter('p1',1,h(1,-2)));
 const bent={...cast(),via:h(0,-1)},jet=cast('jet',centre,'p1');
 const fresh=resolve(b,[bent,jet]);
 assert.ok(!fresh.events.some(e=>e.kind==='wake'));
 assert.equal(resolve(fresh.battle,[bent]).events.find(e=>e.kind==='wake')?.text,'Steam');
 field(centre,'fire','water');field(bent.via,'fire','water');
 const result=resolve(b,[bent,jet]);
 assert.deepEqual(result,resolve(b,[jet,bent]));
 assert.deepEqual(result.events.find(e=>e.kind==='wake'&&e.actor==='p0')?.to,h(0,3));
 assert.ok(result.battle.tiles.every(t=>terrain(t).length<=2));
 field(bent.via,'fire','dark');
 assert.ok(!resolve(b,[bent]).events.some(e=>e.kind==='wake'));
});

test('A remote rival can exploit Magma beyond direct reach. Public danger, AI and resolution agree',()=>{
 const {b,cell,field}=scene();
 field(centre,'earth','fire');
 const rival=b.units[1];
 Object.assign(rival,h(-5),{spells:['ember'],status:{root:1}});
 Object.assign(b.units[0],h(3));
 const threatened=()=>danger(b,rival.id).some(t=>same(t,b.units[0]));
 assert.equal(threatened(),true);
 const actions=choose(b,'foes'),sliced=consider(b,'foes','mixed',true);
 let step=sliced.next();
 while(!step.done)step=sliced.next();
 assert.deepEqual(actions,step.value);
 assert.deepEqual(actions[0].aim,at(centre));
 assert.equal(issue(b,actions[0]),undefined);
 assert.equal(resolve(b,actions).battle.units[0].hp,8);
 cell(h(2)).ground='tree';assert.equal(threatened(),false);
 cell(h(2)).ground='grass';
 rival.perks=['bottle'];rival.status.wet=1;
 assert.equal(threatened(),false);
 assert.equal(choose(b,'foes')[0].spell,undefined);
 rival.echo='earth';assert.equal(threatened(),true);
 assert.ok(choose(b,'foes')[0].echo);
 delete b.currents;
 assert.equal(threatened(),false);
});

test('Only new floor 4+ battles unlock redirecting pairs',()=>{
 const r=begin('FIRE',{name:'Test',hero:'oh_tipi',sign:'comet'});
 const open=(n:number)=>openingBattle(r,doors(r.seed,n,2,true).find(d=>d.kind!=='camp')!,r.seats);
 assert.ok(!open(3).currents);
 assert.ok(open(4).currents);
 delete r.currents;
 assert.ok(!open(4).currents);
});
