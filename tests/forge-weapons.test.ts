import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arm,affinity,weaponIds,weapons,storeWeapon,relaySchool,stockBonus} from '../lib/forge/weapons.ts';
import {resolve,issue,targets,danger,cost} from '../lib/forge/engine.ts';
import {battle,doors,cache} from '../lib/forge/world.ts';
import {walks} from '../lib/forge/geometry.ts';
import {begin,enroll,step,Invalid,frontOf,type Move,type Run} from '../lib/forge/run.ts';
import {heroes,spells} from '../lib/forge/content.ts';
import {at,key,dist,same,type Fighter,type Battle,type Order,type Tile,type WeaponId} from '../lib/forge/model.ts';

const build=(hero='oh_tipi')=>({name:'',hero,kit:heroes[hero].kit});
const act=(r:Run,s:number,m:Move)=>step(r,s,{...m,floor:r.floor});
function pair(){
 let r=act(enroll(begin('FIRE',build(),true),build('steezo')),0,{op:'start'});
 r.floor=4;
 const [a,b]=r.seats;
 a.routes=b.routes=[1,1,1];
 a.allies=['s_wayne'];a.reserves={s_wayne:[...heroes.s_wayne.kit]};
 storeWeapon(a,'trident',a.hero);storeWeapon(a,'saber','s_wayne');storeWeapon(b,'bow',b.hero);
 return r;
}
const p=(q:number,r=0)=>({q,r});
function fighter(id:string,q:number,seat=-1,r=0):Fighter{
 return {id,q,r,seat,name:id,hero:'oh_tipi',hp:10,maxHp:10,spells:['jet','ember'],charge:0,status:{},perks:[],trait:''};
}
function arena(w?:WeaponId,gap=1){
 const tiles:Tile[]=[];
 for(let q=-7;q<=7;q++)for(let r=-7;r<=7;r++)if(dist(p(q,r),p(0))<=7)tiles.push({q,r,height:0,ground:'grass'});
 const a=fighter('a',0,0),b=fighter('b',gap);
 if(w)arm(a,w);
 const battle:Battle={seed:'FIRE',round:1,floor:5,theme:'tide',title:'Quay',tiles,units:[a,b]};
 const strike:Order={unit:a.id,action:'strike',aim:at(b)};
 const hit=(...orders:Order[])=>resolve(battle,[strike,...orders]);
 return {battle,a,b,strike,hit};
}
test('all six schools attune, add only a missing spell and extend exactly one range',()=>{
 for(const id of weaponIds){
  const {battle,a}=arena(id),w=weapons[id];
  assert.equal(affinity(a,w.element),1);
  assert.equal(relaySchool(a),w.element);
  assert.equal(a.spells.filter(k=>spells[k].element===w.element).length,1);
  assert.equal(a.spells.length,['saber','trident'].includes(id)?2:3);
  assert.equal(issue(battle,{unit:'a',spell:w.spell,action:'cast',aim:p(spells[w.spell].range+1)}),undefined);
  assert.ok(issue(battle,{unit:'a',spell:id==='saber'?'jet':'ember',action:'cast',aim:p(6)}));
 }
 const {battle,a}=arena('staff',4);
 const caster=fighter('c',-1,1);battle.units.push(caster);
 const events=resolve(battle,[{unit:a.id,guard:true},{unit:'c',action:'cast',spell:'jet',aim:p(4),via:p(0)}]).events;
 assert.ok(events.some(e=>e.kind==='relay'&&e.elements?.[0]==='light'));
});
test('strike reach, cover, height, blindness, and moving targets agree with the forecast',()=>{
 const {battle,a,b,strike,hit}=arena('bow',3);
 assert.equal(cost(battle,strike),1);assert.equal(hit().battle.units[1].hp,8);
 assert.deepEqual(targets(battle,strike),[p(3)]);
 assert.ok(danger(battle,'a').some(x=>same(x,b)));
 a.status.blind=1;assert.ok(issue(battle,strike));delete a.status.blind;
 const middle=battle.tiles.find(t=>same(t,p(1)))!;
 middle.ground='tree';assert.ok(issue(battle,strike));middle.ground='grass';
 const end=battle.tiles.find(t=>same(t,p(3)))!;
 end.height=2;assert.ok(issue(battle,strike));end.height=0;
 const miss=hit({unit:b.id,move:p(4)});
 assert.equal(miss.battle.units[1].hp,10);assert.ok(miss.events.some(e=>e.kind==='miss'));
});
test('weapon effects use landed blows and shared protection. Wet extinguishes sabre burn',()=>{
 const {hit}=arena('saber');
 const burned=hit().battle;
 assert.equal(burned.units[1].status.burn,2);
 assert.equal(resolve(resolve(burned,[]).battle,[]).battle.units[1].hp,6);
 assert.ok(!hit({unit:'b',guard:true}).battle.units[1].status.burn);
 const {battle,b}=arena('saber');
 battle.units.push(fighter('c',1,1,1));arm(battle.units[2],'trident');
 const both=resolve(battle,['c','a'].map(unit=>({unit,action:'strike',aim:at(b)})));
 assert.equal(both.battle.units[1].status.wet,1);assert.equal(both.battle.units[1].status.burn,undefined);
 const hook=arena('trident',2).hit().battle.units[1];
 assert.equal(hook.q,1);assert.equal(hook.status.wet,1);
 assert.equal(arena('maul').hit().battle.units[1].q,3);
 const crash=arena('maul');crash.battle.tiles.find(t=>same(t,p(2)))!.ground='wall';
 assert.equal(crash.hit().battle.units[1].hp,6);
});
test('staff targets the largest missing HP total and sickles cannot steal the same charge twice',()=>{
 const left=arena('staff');
 const hurt=fighter('0',-1,1);hurt.hp=4;left.battle.units.push(hurt);left.a.hp=9;
 assert.equal(left.hit().battle.units[2].hp,6);
 const {battle,b,strike}=arena('sickle');
 b.charge=1;
 const c=fighter('c',1,1,1);arm(c,'sickle');battle.units.push(c);
 const orders:Order[]=[{unit:'b',guard:true},strike,{unit:'c',action:'strike',aim:at(b)}];
 const outcome=resolve(battle,orders);
 assert.deepEqual(resolve(battle,orders.reverse()),outcome);
 assert.equal(outcome.events.filter(e=>e.kind==='steal').length,1);
 assert.equal(outcome.battle.units[1].charge,1);assert.equal(outcome.battle.units[1].hp,6);
});
test('the third direct hit grants one ward and charge and never triggers a weapon',()=>{
 const {battle,b}=arena();
 for(const [id,q,r] of [['c',1,1],['d',1,-1],['e',2,0]] as const){
  const f=fighter(id,q,1,r);battle.units.push(f);
  if(id!=='c')arm(f,'maul');
 }
 const orders:Order[]=['a','c','d','e'].map(unit=>({unit,action:'strike',aim:at(b)}));
 const {battle:after,events}=resolve(battle,orders);
 assert.equal(events.filter(e=>e.kind==='excess').length,2);
 assert.deepEqual([after.units[1].hp,after.units[1].q,after.units[1].charge,after.units[1].status.ward],[6,1,1,1]);
});
test('a pickup uses the final tile. Bounces do not collect and an occupied hand keeps its weapon',()=>{
 const {battle}=arena(undefined,3);
 battle.find={...p(1),weapon:'bow',ineligible:[]};
 const take:Order={unit:'a',move:p(1)};
 const {battle:after,events}=resolve(battle,[take]);
 assert.equal(after.find,undefined);assert.equal(after.units[0].weapon,'bow');
 assert.equal(events.filter(e=>e.kind==='pickup').length,1);
 assert.equal(resolve(after,[]).events.filter(e=>e.kind==='pickup').length,0);
 assert.ok(resolve(battle,[take,{unit:'b',move:p(1)}]).battle.find);
 arm(battle.units[0],'staff');
 assert.equal(resolve(battle,[take]).battle.units[0].weapon,'staff');
 battle.find.ineligible.push(0);assert.ok(resolve(battle,[take]).battle.find);
 battle.find.ineligible=[];battle.units[0].hp=1;battle.round=10;
 assert.ok(resolve(battle,[take]).battle.find);
});
test('seeded drops are accessible, avoid all spawn posts and stay fixed with 1 or 8 players',()=>{
 for(const seed of ['FIRE','MOSS','STONE','INK','TIDE','ECHO']){
  const pool=Array.from({length:8},(_,seat)=>({...build(),seat,perks:[],allies:[]}));
  assert.equal(new Set(Array.from({length:6},(_,f)=>cache(seed,doors(seed,f+2)[1]))).size,6);
  for(let floor=2;floor<=9;floor++)for(const d of doors(seed,floor)){
   if(d.kind==='camp')continue;
   const one=battle(seed,d,pool.slice(0,1)),many=battle(seed,d,pool);
   assert.ok(one.find);assert.deepEqual(one.find,many.find);
   assert.equal(many.units.some(u=>same(u,one.find!)),false);
   assert.ok(walks(one,one.units[0]).has(key(one.find)));
   assert.deepEqual(one.units.slice(1),many.units.slice(8));
  }
 }
});
test('collecting during combat persists through save / resume, without issuing a second find',()=>{
 let r=begin('MOSS',build());r.floor=2;
 r=act(r,0,{op:'lock',lane:1});
 const b=r.fronts[0].game!,drop=b.find!;
 assert.ok(drop);
 const orders=[{unit:'p0',move:at(drop),guard:true}];
 r=act(r,0,{op:'plan',round:1,orders});assert.equal(r.seats[0].weapons,undefined);
 r=act(r,0,{op:'ready',round:1,orders});
 const saved:Run=JSON.parse(JSON.stringify(r));
 assert.deepEqual(saved.seats[0].weapons,[drop.weapon]);
 assert.equal(saved.seats[0].hands?.oh_tipi,drop.weapon);assert.equal(saved.fronts[0].found?.field,true);
 assert.equal(saved.fronts[0].game?.find,undefined);
});
test('switches preserve each hand and kit. Equipping the other champion’s weapon swaps hands',()=>{
 let r=pair();const start=r.seats[0].kit.slice();
 r=act(r,0,{op:'equip',weapon:'saber',hero:'oh_tipi'});
 assert.deepEqual(r.seats[0].hands,{oh_tipi:'saber',s_wayne:'trident'});
 r=act(r,0,{op:'switch'});assert.equal(r.seats[0].hands?.s_wayne,'trident');
 r=act(r,0,{op:'equip',hero:'s_wayne',weapon:null});
 assert.deepEqual(r.seats[0].reserves.oh_tipi,start);
 assert.throws(()=>act(r,0,{op:'equip',hero:'steezo',weapon:'saber'}),Invalid);
 assert.throws(()=>act(r,0,{op:'equip',hero:'s_wayne',weapon:'staff'}),Invalid);
 assert.throws(()=>act(r,0,{op:'equip',hero:'s_wayne',weapon:'constructor' as WeaponId}),Invalid);
 storeWeapon(r.seats[0],'staff','s_wayne');
 assert.equal(stockBonus(r.seats[0]),2);
 const one=battle(r.seed,doors(r.seed,4)[1],[r.seats[0]]);
 assert.equal(one.units[0].maxHp,heroes.s_wayne.hp+2);assert.equal(one.units[1].maxHp,heroes.oh_tipi.hp+2);
 assert.equal(one.units[0].spells.length,5);
});
test('two-party trades require exact acceptance, survive reconnect, and cannot be duplicated or forged',()=>{
 const offer={op:'deal',to:1,weapon:'trident',want:'bow'} as const;
 const take={op:'accept',from:0,weapon:'trident',want:'bow'} as const;
 let r=pair();
 r=act(r,0,offer);
 assert.throws(()=>act(r,1,{...take,want:undefined}),Invalid);
 assert.throws(()=>act(r,0,take),Invalid);
 assert.throws(()=>act(r,0,{op:'lock',lane:1}),Invalid);
 assert.throws(()=>act(r,1,{op:'deal',to:0,weapon:'bow'}),Invalid);
 const after=act(JSON.parse(JSON.stringify(r)),1,take);
 assert.deepEqual(after.seats[0].hands,{oh_tipi:'bow',s_wayne:'saber'});
 assert.deepEqual(after.seats[1].hands,{steezo:'trident'});
 assert.equal(after.deals?.length,0);assert.throws(()=>act(after,1,take),Invalid);
 for(const changed of [act(r,0,{op:'withdraw'}),act(r,1,{...take,op:'pass'}),act(r,0,{op:'pick',lane:2})]){
  assert.throws(()=>act(changed,1,take),Invalid);
  assert.deepEqual(changed.seats[1].weapons,['bow']);
 }
 const gift=act(act(after,1,{op:'deal',to:0,weapon:'trident'}),0,{op:'accept',from:1,weapon:'trident'});
 assert.equal(stockBonus(gift.seats[0]),2);assert.equal(gift.seats[1].hands?.steezo,undefined);
 const separate=pair();separate.seats[1].routes=[1,1,2];
 assert.throws(()=>act(separate,0,offer),Invalid);
});
test('camp salvages one shared find for a less equipped player regardless of lock order',()=>{
 let r=pair();r.floor=3;r.seats[1].weapons=[];r.seats[1].hands={};
 const lane=doors(r.seed,3).find(d=>d.kind==='camp')!.lane;
 for(const i of [1,0])r=act(r,i,{op:'lock',lane});
 const f=frontOf(r,0)!;
 assert.equal(f.found?.seat,1);assert.equal(f.found?.field,false);
 assert.equal(r.seats[0].weapons?.length,2);
 assert.equal(r.seats[1].weapons?.length,1);
});
