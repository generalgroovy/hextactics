import test from 'node:test';
import assert from 'node:assert/strict';
import {at,dist,same,type Battle,type Fighter,type Order,type Tile} from '../lib/forge/model.ts';
import {issue} from '../lib/forge/engine.ts';
import {damageRoll,resolve} from '../lib/forge/resolve.ts';
import {preview} from '../lib/forge/planning.ts';
import {points,tenths} from '../lib/forge/points.ts';
import {begin,openingBattle} from '../lib/forge/run.ts';
import {doors} from '../lib/forge/world.ts';

function fighter(id:string,q:number,seat=-1):Fighter{
 return {q,r:0,id,seat,hero:'oh_tipi',name:id,hp:12,maxHp:12,
  spells:['ember','jet','mend','lance'],trait:'',charge:0,status:{},perks:[]};
}
function board(seed='CHECK-11'):Battle{
 const tiles:Tile[]=[];
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){
  if(dist({q,r},{q:0,r:0})<=4)tiles.push({q,r,height:0,ground:'grass'});
 }
 return {tiles,units:[fighter('p0',-1,0),fighter('e0',0)],round:1,floor:4,theme:'tide',title:'Sparring',rolls:true,seed};
}
const cast:Order={unit:'p0',action:'cast',spell:'ember',aim:{q:0,r:0}};
const strike:Order={unit:'p0',action:'strike',aim:cast.aim};
function play(b:Battle,...orders:Order[]){
 for(const o of orders)assert.equal(issue(b,o),undefined);
 return resolve(b,orders);
}
test('one caster roll per round has a narrow, symmetric spread independent of critical hits',()=>{
 const n=20_000,spread=[0,0,0],critical=[0,0,0];
 const b=board();
 for(let i=0;i<n;i++){
  b.seed='CHECK-'+i;
  const {offset,crit}=damageRoll(b,'p0');
  assert.ok([-1,0,1].includes(offset));
  spread[offset+1]++;
  if(crit)critical[offset+1]++;
 }
 for(const [i,target] of [.25,.5,.25].entries()){
  assert.ok(Math.abs(spread[i]/n-target)<.015);
  assert.ok(Math.abs(critical[i]/spread[i]-.05)<.01);
 }
 assert.equal(points(3.1),31);
 assert.equal(tenths(.3-.1),.2);
});
test('re-aiming, changing spells or targets and re-ordering units do not reroll a critical cast',()=>{
 const b=board();
 b.units.push(fighter('e1',1));
 assert.deepEqual(damageRoll(b,'p0'),{crit:true,offset:1});
 const {outcome,submitted}=preview(b,[cast],[],0,{},true);
 assert.deepEqual(outcome,play(b,...submitted));
 const hit=outcome.events.filter(e=>e.kind==='hit'&&e.actor==='p0');
 assert.deepEqual(hit.map(e=>[e.target,e.amount,e.crit,e.text]),[
  ['e0',3.9,true,'Crit −39'],['e1',2.6,true,'Crit −26']
 ]);
 b.units.reverse();
 const changed=play(b,{...cast,spell:'jet',aim:{q:1,r:0}});
 assert.deepEqual(changed.events.filter(e=>e.kind==='hit'&&e.actor==='p0').map(e=>[e.target,e.amount,e.crit]),[
  ['e0',2.6,true],['e1',3.9,true]
 ]);
 assert.deepEqual(play(b,cast).events,outcome.events);
 assert.notDeepEqual(damageRoll(outcome.battle,'p0'),damageRoll(b,'p0'));
 assert.notDeepEqual(damageRoll(b,'e0'),damageRoll(b,'p0'));
});
test('strike and spells roll after Guard, Ward and Protect, never through a full block',()=>{
 const b=board(),guard:Order={unit:'e0',action:'guard'};
 assert.equal(play(b,strike).events.find(e=>e.kind==='hit')?.text,'Crit −26');
 const partial=play(b,cast,guard);
 assert.equal(partial.events.find(e=>e.kind==='blocked')?.text,'Blocked 20');
 assert.equal(partial.events.find(e=>e.kind==='hit'&&e.actor)?.text,'Crit −14');
 assert.equal(partial.events.find(e=>e.kind==='hit'&&!e.actor)?.text,'Fire −10');
 b.units[0].sign='ram';
 const blocked=play(b,strike,guard);
 assert.ok(!blocked.events.some(e=>e.crit||e.kind==='hit'||e.kind==='sign'));
 assert.equal(blocked.battle.units[1].hp,12);
 b.units[1].status.ward=1;
 b.units[0].sign='sun';
 assert.ok(!play(b,cast,guard).events.some(e=>e.crit||e.kind==='sign'));
 b.protect=true;
 b.units[1].status={};
 b.units[0].seat=-1;
 b.units[1].seat=0;
 b.units.push(fighter('p1',1,1));
 const shielded=play(b,cast,{unit:'p1',protect:'e0'});
 assert.equal(shielded.events.find(e=>e.kind==='protect')?.amount,3);
 assert.ok(!shielded.events.some(e=>e.crit&&e.target==='e0'));
});
test('a sign adds damage before the critical hit and simultaneous healing stops exactly at full HP',()=>{
 const b=board();
 const mend:Order={unit:'e0',action:'cast',spell:'mend',aim:at(b.units[1])};
 const healed=play(b,strike,mend);
 assert.equal(healed.battle.units[1].hp,12);
 const beat=healed.events.find(e=>e.kind==='heal')!;
 assert.deepEqual([beat.amount,beat.text,beat.crit],[2.6,'+26',undefined]);
 assert.deepEqual(play(b,mend,strike),healed);
 b.units[0].sign='ram';
 const ram=play(b,strike);
 assert.equal(ram.events.find(e=>e.kind==='sign')?.text,'Ram · +20 damage, push 1');
 assert.equal(ram.events.find(e=>e.kind==='hit')?.text,'Crit −51');
 b.units[0].sign='sun';
 const sun=play(b,cast);
 assert.equal(sun.events.find(e=>e.kind==='sign')?.text,'Sun · +10 centre damage');
 assert.equal(sun.events.find(e=>e.kind==='hit')?.text,'Crit −51');
});
test('burn, collision, vents, healing and Dusk stay exact even when HP is fractional',()=>{
 const b=board();
 const [ally,foe]=b.units;
 ally.hp=11.9;
 const mend=play(b,{...cast,spell:'mend',aim:at(ally)});
 assert.equal(mend.events.find(e=>e.kind==='heal')?.text,'+1');
 assert.equal(mend.battle.units[0].hp,12);
 assert.ok(!mend.events.some(e=>e.crit));
 foe.hp=10.1;
 foe.status.burn=1;
 const cell=b.tiles.find(t=>same(t,foe))!;
 cell.rune='ember';
 b.round=9;
 const late=play(b);
 assert.equal(late.battle.units[1].hp,6.1);
 assert.deepEqual(late.events.filter(e=>e.kind==='hit').map(e=>e.text),['Burn −10','Vent −20','Dusk −10','Dusk −10']);
 assert.ok(!late.events.some(e=>e.crit));
 b.round=1;
 delete cell.rune;
 foe.status={};
 b.tiles.find(t=>t.q===1&&t.r===0)!.ground='wall';
 ally.weapon='maul';
 const crash=play(b,strike);
 assert.equal(crash.battle.units[1].hp,5.5);
 assert.deepEqual(crash.events.filter(e=>e.kind==='hit').map(e=>e.text),['Crit −26','Impact −20']);
});
test('prior climbs retain fixed damage, while both battle formats use whole display points',()=>{
 const r=begin('TIDE',{hero:'oh_tipi',sign:'comet',name:''});
 const door=doors(r.seed,1,r.rules)[1];
 assert.ok(openingBattle(r,door,r.seats).rolls);
 assert.equal(openingBattle({...r,foresight:undefined},door,r.seats).rolls,undefined);
 const b=board();
 delete b.rolls;
 assert.deepEqual(damageRoll(b,'p0'),{crit:false,offset:0});
 const result=play(b,cast);
 assert.equal(result.battle.units[1].hp,8);
 assert.ok(!result.events.some(e=>e.crit));
 assert.deepEqual(result.events.filter(e=>e.kind==='hit'&&e.target==='e0').map(e=>e.text),['−30','Fire −10']);
});
