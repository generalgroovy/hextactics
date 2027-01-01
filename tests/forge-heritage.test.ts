import assert from 'node:assert/strict';
import test from 'node:test';
import {heroes} from '../lib/forge/content.ts';
import {heritage} from '../lib/forge/heritage.ts';
import {healingBonus,attackBonus,guardBonus,pushBonus,reachBonus,stepBonus} from '../lib/forge/traits.ts';
import {issue,moves,targets} from '../lib/forge/geometry.ts';
import {resolve} from '../lib/forge/resolve.ts';
import {at,type Battle,type Fighter,type Tile,type Order} from '../lib/forge/model.ts';

function lane(id:string){
  const fighter=(hero:string,q:number,seat:number):Fighter=>({
    id:String(seat),hero,trait:hero,seat,q,r:0,hp:10,maxHp:10,status:{},charge:0,
    spells:['jet','shade','gust'],perks:[],name:heroes[hero].name
  });
  const u=fighter(id,0,0),friend=fighter('s_wayne',-1,1),foe=fighter('s_wayne',4,-1);
  u.sign='comet';
  const tiles=Array.from({length:10},(_,i):Tile=>({q:i-2,r:0,ground:'sand',height:0}));
  const b:Battle={seed:'KIN',title:'Lane',theme:'tide',floor:5,round:2,tiles,units:[u,friend,foe]};
  return {u,friend,foe,t:tiles[2],b};
}

type Lane=ReturnType<typeof lane>;
const tests:Record<string,[string,(row:Lane)=>void]>={
  Angel:['guard',({t})=>{t.height=1}],
  Demon:['move',({t})=>{t.field=['fire','water']}],
  Dwarf:['cast',({t})=>{t.ground='stone'}],
  Elf:['cast',({t})=>{t.ground='bridge'}],
  Frogfolk:['move',({u})=>{u.status.wet=1}],
  Gnome:['move',({t})=>{t.rune='spark'}],
  Goblin:['move',({t})=>{t.field=['fire']}],
  Hobbit:['guard',({b})=>{b.tiles[3].ground='tree'}],
  Human:['cast',({u})=>{u.charge=3}],
  Minotaur:['guard',({friend,foe})=>{friend.seat=-1;foe.q=1}],
  Nymph:['guard',({t})=>{t.ground='water'}],
  Orc:['move',({u})=>{u.hp=5}],
  Merfolk:['shove',({u})=>{u.status.wet=1}],
  Seakin:['cast',({u})=>{u.status.wet=1}],
  Spiderkin:['guard',({foe})=>{foe.q=1;foe.status.root=1}],
  Stoneborn:['move',({t})=>{t.field=['earth']}],
  Sylph:['cast',({t})=>{t.field=['air']}],
  Treefolk:['move',({t})=>{t.ground='crystal'}],
  Troll:['shove',({foe})=>{foe.q=1}],
  Undead:['cast',({u})=>{u.status.burn=1}],
  Vampire:['cast',({t})=>{t.field=['dark']}],
  Werewolf:['guard',({friend})=>{friend.hp--}],
  Wyrmborn:['shove',({u})=>{u.status.haste=1}],
};

function values({b,u,t,foe}:Lane){
  return {move:stepBonus(u,t),cast:reachBonus(u,t),guard:guardBonus(u,b),
    shove:pushBonus(u,foe,b),damage:attackBonus(u,foe,b,undefined)};
}

test('all champions share their ancestry’s situational rule, worth one point only on its own action',()=>{
  assert.deepEqual(new Set(Object.values(heroes).map(h=>h.race)),new Set(Object.keys(tests)));
  const names=new Map<string,string>();
  for(const hero of Object.values(heroes)){
    const row=lane(hero.id),[stat,activate]=tests[hero.race],perk=heritage(hero.id);
    assert.ok(perk.name&&perk.detail,hero.id);
    assert.equal(names.get(hero.race)??perk.name,perk.name);
    names.set(hero.race,perk.name);
    const delta=()=>{
      const signed=values(row);
      delete row.u.sign;
      const legacy=values(row);
      row.u.sign='comet';
      return Object.fromEntries(Object.keys(signed).map(k=>{
        const key=k as keyof typeof signed;
        return [k,signed[key]-legacy[key]];
      }).filter(([,n])=>n));
    };
    assert.deepEqual(delta(),{},hero.id+' inactive');
    activate(row);
    assert.deepEqual(delta(),{[stat]:1},hero.id+' active');
    row.u.seat=-1;
    assert.deepEqual(delta(),{},hero.id+' enemy');
    row.u.seat=0;row.u.creature='creature-air';
    assert.deepEqual(delta(),{},hero.id+' creature');
  }
  assert.equal(new Set(names.values()).size,names.size);
  for(const id of ['missing','__proto__','constructor'])assert.deepEqual(heritage(id),{name:'',detail:''});
});

test('Demon movement costs agree with the planner and resolver only for a mixed starting field',()=>{
  const {b,u,t}=lane('spai_si');
  const move={q:3,r:0},order:Order={unit:u.id,move};
  t.field=['water'];
  assert.ok(issue(b,order,3));
  t.field.push('air');
  assert.equal(moves(b,u.id,1).find(p=>p.q===3)?.cost,1);
  assert.equal(issue(b,order,3),undefined);
  assert.deepEqual(at(resolve(b,[order]).battle.units[0]),move);
});

test('the coast champions reward specific terrain or Wet, and lose the benefit without it',()=>{
 const dash=lane('dash_kins');
 assert.equal(guardBonus(dash.u,dash.b),0);
 dash.b.tiles[3].field=['water'];
 assert.equal(guardBonus(dash.u,dash.b),1);
 dash.b.tiles[3].field=[];dash.b.tiles[4].ground='water';
 assert.equal(guardBonus(dash.u,dash.b),0);
 const ler=lane('ler_ahh');
 ler.t.field=['fire'];
 assert.equal(reachBonus(ler.u,ler.t),0);
 ler.t.field.push('water');
 assert.equal(reachBonus(ler.u,ler.t),1);
 const maar=lane('maar_ihk');
 maar.b.tiles[3].ground='wall';
 assert.equal(attackBonus(maar.u,maar.foe,maar.b,undefined),0);
 maar.b.tiles[7].ground='tree';
 assert.equal(attackBonus(maar.u,maar.foe,maar.b,undefined),1);
 const din=lane('din_ihs');
 const {u,b,friend}=din;
 friend.hp=2;u.spells=['tide'];
 const cast:Order={unit:u.id,action:'cast',spell:'tide',aim:at(friend)};
 const dry=resolve(b,[cast]).battle.units[1].hp;
 friend.status.wet=2;
 assert.equal(healingBonus(u,friend),1);
 assert.equal(resolve(b,[cast]).battle.units[1].hp,dry+1);
});

test('Wet gives a Seakin a real sixth cast hex, even after moving off Water',()=>{
  const {u,b,foe,t}=lane('oh_tipi');
  foe.q=7;t.ground='water';
  const order:Order={unit:u.id,action:'cast',spell:'jet',move:{q:1,r:0},aim:at(foe)};
  assert.ok(issue(b,order));
  u.status.wet=1;
  assert.ok(targets(b,order).some(p=>p.q===7));
  assert.equal(issue(b,order),undefined);
  assert.ok(resolve(b,[order]).events.some(e=>e.kind==='hit'&&e.target===foe.id));
});

test('Pack bond checks the adjacent living ally after movement and only blocks once',()=>{
  const {u,b,friend,foe}=lane('pah_ulusz');
  friend.hp--;
  const orders:Order[]=[{unit:u.id,guard:true},{unit:foe.id,action:'cast',spell:'shade',aim:at(u)}];
  assert.equal(resolve(b,orders).battle.units[0].hp,10);
  assert.equal(resolve(b,[...orders,{unit:friend.id,move:{q:-2,r:0}}]).battle.units[0].hp,9);
  friend.hp=0;
  assert.equal(resolve(b,orders).battle.units[0].hp,9);
  friend.hp=1;
  b.units.push({...friend,id:'second',q:1,seat:2});
  assert.equal(guardBonus(u,b),1);
});

test('Wyrmborn Haste lengthens an actual Gust, while Guard can still stop it',()=>{
  const {u,b,foe}=lane('ha_rekt');
  const order:Order={unit:u.id,action:'cast',spell:'gust',aim:at(foe)};
  assert.equal(resolve(b,[order]).battle.units[2].q,6);
  u.status.haste=1;
  assert.equal(resolve(b,[order]).battle.units[2].q,7);
  assert.equal(resolve(b,[order,{unit:foe.id,guard:true}]).battle.units[2].q,4);
});
