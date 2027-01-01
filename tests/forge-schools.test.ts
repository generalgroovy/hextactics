import {test} from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,Invalid,rewards,step,canRetune,type Build,type Run} from '../lib/forge/run.ts';
import {heroes,imprints,perks,spells} from '../lib/forge/content.ts';
import {chapters,learned,repertoire,scoutPrice,signIds} from '../lib/forge/schools.ts';
import {bendPrice,cost,issue,resolve,targets} from '../lib/forge/engine.ts';
import {doors} from '../lib/forge/world.ts';
import {at,dist,same,type Battle,type Fighter,type Hex,type Order,type Sign,type Tile} from '../lib/forge/model.ts';
const build=(sign:Sign='comet',hero='oh_tipi'):Build=>({hero,sign,name:''});
const legacy={hero:'oh_tipi',kit:heroes.oh_tipi.kit,name:''};
const saved=<T>(a:T):T=>JSON.parse(JSON.stringify(a));
const make=(floor:number,sign:Sign='comet',hero='oh_tipi')=>{
 const r=begin('FIRE',build(sign,hero));r.floor=floor;
 return step(r,0,{op:'lock',floor,lane:1});
};
const p=(q:number,r=0)=>({q,r});
const cast=(unit:string,spell:string,aim:Hex):Order=>({unit,action:'cast',spell,aim:at(aim)});
function scene(sign:Sign='comet'):Battle{
 const tiles:Tile[]=[];
 for(let q=-5;q<=5;q++)for(let r=-5;r<=5;r++)if(dist(p(0),p(q,r))<=5)tiles.push({...p(q,r),height:0,ground:'grass'});
 const unit=(id:string,q:number,seat:number):Fighter=>({...p(q),id,seat,hero:'oh_tipi',name:id,hp:20,maxHp:20,
  spells:['jet','ember','gust','stone','tide','wall'],trait:'',charge:0,status:{},perks:[],...(seat<0?{}:{sign})});
 return {tiles,units:[unit('me',-2,0),unit('rival',2,-1)],seed:'FIRE',theme:'tide',title:'Test',floor:4,round:1};
}
function turn(b:Battle,...orders:Order[]){
 const snapshot=saved(b);
 for(const o of orders)assert.equal(issue(b,o),undefined,JSON.stringify(o));
 const result=resolve(b,orders);
 assert.deepEqual(result,resolve(saved(b),[...orders].reverse()));
 assert.deepEqual(b,snapshot);
 return result;
}

test('the server builds a variable repertoire for all champions, preserving a simple opening',()=>{
 const sizes=new Set<number>();
 for(const h of Object.values(heroes))for(const sign of signIds){
  const r=begin('FIRE',build(sign,h.id)),s=r.seats[0],book=s.kit;
  assert.equal(s.sign,sign);
  assert.deepEqual(book,repertoire(h.id));
  assert.equal(new Set(book).size,book.length);
  assert.equal(learned(book,1).length,1);assert.ok(spells[book[0]].damage);
  assert.equal(chapters(learned(book,2)).length,Math.min(2,h.elements.length));
  assert.deepEqual(new Set(chapters(book).map(c=>c.element)),new Set(h.elements));
  assert.ok(book.every(k=>!spells[k].signature));
  sizes.add(book.length);
 }
 assert.deepEqual(sizes,new Set([3,4]));
 assert.deepEqual(make(1).fronts[0].game!.units[0].spells,['jet']);
 assert.deepEqual(make(2).fronts[0].game!.units[0].spells,['jet','tide','freeze']);
 for(const bad of [{...build(),kit:legacy.kit},{...build(),sign:'constructor'},{...build(),hero:'toString'}])
  assert.throws(()=>begin('FIRE',bad as Build),Invalid);
});

test('all three affinity counts get equal representation, health and opening choices',()=>{
 const roster=Object.values(heroes);
 const elements=[...new Set(roster.flatMap(h=>h.elements))];
 assert.equal(elements.length,6);
 assert.equal(roster.length,39);
 for(const e of elements){
  assert.equal(roster.filter(h=>h.elements.includes(e)).length,13,e);
  assert.ok([6,7].includes(roster.filter(h=>h.elements[0]===e).length),e);
 }
 for(const n of [1,2,3]){
  const group=roster.filter(h=>h.elements.length===n);
  assert.equal(group.length,13);
  assert.equal(group.reduce((sum,h)=>sum+h.hp,0),141);
  assert.equal(new Set(group.map(h=>[...h.elements].sort().join('/'))).size,n===1?6:13);
  const counts=elements.map(e=>group.filter(h=>h.elements.includes(e)).length);
  assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
  for(const h of group){
   assert.equal(new Set(h.elements).size,n);
   const book=repertoire(h.id);
   assert.equal(spells[book[0]].element,h.elements[0],h.id);
   assert.equal(spells[h.signature].element,h.elements[0],h.id);
   assert.equal(learned(book,2).length,3,h.id);
   assert.deepEqual(chapters(book).map(c=>c.forms.length).sort(),[[3],[2,2],[1,1,2]][n-1],h.id);
  }
 }
});

test('legacy lobbies and saves keep original spells, signed lobbies require current clients',()=>{
 const old=begin('FIRE',legacy,true);
 const joined=enroll(saved(old),build('owl','steezo'));
 assert.equal(joined.seats[1].sign,undefined);
 assert.deepEqual(joined.seats[1].kit,heroes.steezo.kit);
 const modern=begin('FIRE',build(),true);
 assert.throws(()=>enroll(modern,legacy),Invalid);
 assert.equal(enroll(modern,build('oak','steezo')).seats[1].sign,'oak');
});

test('forms accumulate beyond four with no replacement and follow that champion through a swap',()=>{
 let r=make(3,'owl','leaf_hidden');
 const seat=r.seats[0];seat.allies=['s_wayne'];seat.reserves.s_wayne=repertoire('s_wayne');
 const earned=seat.kit.slice();
 for(let i=3;i<=5;i++){
  if(i>3)r=step(r,0,{op:'lock',lane:1,floor:i});
  r.fronts[0].game!.winner='party';
  const p=rewards(r,r.seats[0]).find(p=>p.kind==='spell')!;
  assert.ok(p&&!earned.includes(p.value));
  assert.throws(()=>step(r,0,{op:'prize',floor:i,id:p.id,slot:0}),Invalid);
  r=step(saved(r),0,{op:'prize',floor:i,id:p.id});
  earned.push(p.value);assert.deepEqual(r.seats[0].kit,earned);
 }
 r=step(r,0,{op:'switch',floor:6});assert.deepEqual(r.seats[0].reserves.leaf_hidden,earned);
 r=step(r,0,{op:'switch',floor:6});assert.deepEqual(r.seats[0].kit,earned);
 r=step(r,0,{op:'lock',floor:6,lane:1});
 assert.deepEqual(r.fronts[0].game!.units[0].spells.slice(0,earned.length),earned);
});

test('a specialist with every useful traded perk can leave without duplicating a spell or perk',()=>{
 const r=make(6),s=r.seats[0];
 r.fronts[0].game!.winner='party';
 // A Water specialist with a single imprint still has one native form to learn.
 s.perks=Object.keys(perks).filter(k=>k!=='brookling'&&(!imprints.includes(k)||k==='coal'));
 const offers=rewards(r,s);
 assert.deepEqual(offers.map(p=>p.value),['current']);
 assert.throws(()=>step(r,0,{op:'prize',floor:6,id:'pass'}),Invalid);
 s.kit.push('current');
 const [last]=rewards(r,s);
 assert.equal(last.kind,'pass');
 const next=step(saved(r),0,{op:'prize',floor:6,id:last.id});
 assert.equal(next.floor,7);
 assert.deepEqual([next.seats[0].kit,next.seats[0].perks],[s.kit,s.perks]);
 assert.throws(()=>step(next,0,{op:'prize',floor:6,id:last.id}),Invalid);
});

test('only players who just rested can change their own sign on the map',()=>{
 let r=begin('MOSS',build());
 assert.throws(()=>step(r,0,{op:'sign',sign:'oak',floor:1}),Invalid);
 r.floor=3;r.seats[0].routes=[1,1];
 const lane=doors(r.seed,3).find(d=>d.kind==='camp')!.lane;
 r=step(r,0,{op:'lock',floor:3,lane});
 r=step(r,0,{op:'prize',floor:3,id:rewards(r,r.seats[0])[0].id});
 assert.ok(canRetune(r,r.seats[0]));
 assert.throws(()=>step(r,0,{op:'sign',sign:'fake' as Sign,floor:4}),Invalid);
 r=step(r,0,{op:'sign',sign:'oak',floor:4});
 assert.equal(r.seats[0].sign,'oak');
 r=step(r,0,{op:'lock',floor:4,lane:1});
 assert.equal(r.fronts[0].game!.units[0].sign,'oak');
 assert.throws(()=>step(r,0,{op:'sign',sign:'owl',floor:4}),Invalid);
});

test('Comet only spends on a launched Bend, following a free reunion it is still available',()=>{
 const b=scene(),o={...cast('me','jet',p(2)),via:p(0,1)};
 assert.equal(cost(b,o),2);
 assert.equal(turn(b,{unit:'me',guard:true}).battle.units[0].signUsed,undefined);
 b.reunion=true;
 const second=turn(b,o).battle;
 assert.equal(bendPrice(second,second.units[0]),0);
 const next=turn(second,o).battle;
 assert.equal(bendPrice(next,next.units[0]),1);
 assert.equal(cost(next,o),3);
});

test('Oak checks adjacency after movement and offers one next-turn shield per combat',()=>{
 const b=scene('oak');
 b.units.push({...b.units[0],...p(-2,2),seat:1,id:'friend',sign:'owl'});
 const first=turn(b,{unit:'me',guard:true},{unit:'friend',move:p(-2,1)}).battle;
 assert.deepEqual(first.units.map(u=>u.status.ward),[1,undefined,1]);
 assert.equal(first.units[0].signUsed,true);
 assert.equal(turn(first,{unit:'me',guard:true}).battle.units[2].status.ward,undefined);
});

test('Owl reveals once at zero AP, then charges, even after reconnect and across turns',()=>{
 const r=make(5,'owl'),g=r.fronts[0].game!,reader=g.units[0];
 const enemies=g.units.filter(u=>u.seat<0);assert.ok(enemies.length>=2);
 const read=(state:Run,n:number)=>step(state,0,{op:'read',floor:5,round:1,unit:reader.id,target:enemies[n].id});
 const first=read(r,0),f=frontOf(first,0)!;
 assert.equal(f.spent[reader.id],0);assert.equal(scoutPrice(f.game!.units[0]),1);
 assert.throws(()=>read(first,0),Invalid);
 assert.equal(read(saved(first),1).fronts[0].spent[reader.id],1);
 assert.equal(scoutPrice(reader),0);
 const next=step(first,0,{op:'ready',floor:5,orders:[],round:1});
 assert.equal(scoutPrice(next.fronts[0].game!.units[0]),1);
});

test('intercept, bank, and choose a later element. Blend is optional, costs no AP and is consumed once',()=>{
 const b=scene(),jet=cast('me','jet',p(2)),ember=cast('rival','ember',p(-2));
 const clash=turn(b,jet,ember);
 assert.equal(clash.events.find(e=>e.kind==='clash')?.text,'Steam');
 assert.equal(clash.battle.units[0].echo,'fire');assert.equal(clash.battle.units[1].echo,undefined);
 const held=turn(clash.battle,cast('me','stone',p(-3))).battle;
 assert.equal(held.units[0].echo,'fire');
 const blend={...cast('me','stone',p(2)),echo:true};
 assert.equal(cost(held,blend),2);assert.ok(targets(held,blend).some(h=>same(h,p(2))));
 const result=turn(held,blend);
 assert.deepEqual(result.events.find(e=>e.kind==='cast')!.elements,['fire','earth']);
 assert.equal(result.battle.units[0].echo,undefined);
 assert.ok(issue(result.battle,blend));
 assert.ok(issue(held,{...cast('me','ember',p(2)),echo:true}));
 assert.ok(issue(held,{unit:'me',guard:true,echo:true}));
});

test('no allied farming or lost echo on blocked cast. A new interception can recharge the spent echo',()=>{
 const b=scene();b.units[0].echo='air';
 b.units.push(saved({...b.units[0],...p(1,1),id:'friend',seat:1,echo:undefined}));
 const wall={...cast('me','wall',p(1)),echo:true};
 const failed=turn(b,wall,{unit:'friend',move:p(1)});
 assert.equal(failed.battle.units[0].echo,'air');
 const crossed=turn(b,cast('me','jet',p(1,1)),cast('friend','ember',p(-2)));
 assert.equal(crossed.events.filter(e=>e.kind==='echo').length,0);
 const clash=turn(b,{...cast('me','jet',p(2)),echo:true},cast('rival','ember',p(-2)));
 assert.deepEqual(clash.events.find(e=>e.kind==='clash')?.elements,['fire','water','air']);
 assert.equal(clash.battle.units[0].echo,'fire');
});

test('submitted echoes use only the authenticated fighter’s stored ingredient',()=>{
 const r=make(3),f=r.fronts[0],u=f.game!.units[0],shot=cast(u.id,'jet',u);
 const send=(o:Order)=>step(r,0,{op:'plan',floor:3,round:1,orders:[o]});
 assert.throws(()=>send({...shot,echo:true}),Invalid);
 u.echo='air';
 assert.throws(()=>send({...shot,echo:'fire' as unknown as boolean}),Invalid);
 const draft=send({...shot,echo:true}).fronts[0].draft;
 assert.deepEqual(draft,[{...shot,echo:true}]);
 assert.equal(u.echo,'air');
});
