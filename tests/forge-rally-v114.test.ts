import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,frontOf,step,openingBattle,canAssist,Invalid,healingAid,rescueTarget,type Run,type Move} from '../lib/forge/run.ts';
import {key,type Order,type Tile,type Battle,type Fighter} from '../lib/forge/model.ts';
import {doors} from '../lib/forge/world.ts';
import {bringsRally} from '../lib/forge/journey.ts';
import {preview,relayCredit} from '../lib/forge/planning.ts';
import {resolve} from '../lib/forge/engine.ts';
import {displace} from '../lib/forge/terrain.ts';
import {impactHealth} from '../app/forge/volley.ts';

const act=(r:Run,i:number,m:Move)=>step(r,i,{...m,floor:r.floor});
function start(n=5,floor=5,linked=true){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin('TIDE',build('oh_tipi'),true);
 for(const id of ['steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'].slice(0,n-1))r=enroll(r,build(id));
 if(!linked)r=act(r,0,{op:'mode',linked:false});
 r=act(r,0,{op:'start'});r.floor=floor;
 for(const s of r.seats)s.routes=Array(floor-1).fill(1);
 return r;
}
const open=(r:Run,lanes:number[])=>lanes.reduce((r,lane,i)=>act(r,i,{op:'lock',lane}),r);
const split=[1,0,2,1,0];
function dropRival(r:Run,seat:number){
 const f=frontOf(r,seat)!;
 f.game!.units.find(u=>u.seat<0)!.hp=0;
 return f;
}
test('A rival down unlocks one early assist per path. Two donors cannot stack or replenish a Rally',()=>{
 let r=open(start(),split);
 const send:Move={op:'aid',round:1,target:'p0',door:frontOf(r,0)!.door.id};
 assert.throws(()=>act(r,1,send),Invalid);
 assert.ok(canAssist(r,dropRival(r,1))&&healingAid(r));
 const first=act(r,1,send);
 assert.equal(frontOf(r,0)!.game!.rally,undefined);
 assert.throws(()=>act(first,4,send),Invalid);
 assert.equal(first.seats[1].shields,1);
 const b=frontOf(first,0)!.game!;
 assert.equal(b.rally?.from,1);
 assert.ok(!b.rally?.spent);
 assert.equal(b.aid![0].heal,true);
 dropRival(first,2);
 assert.throws(()=>act(first,2,{...send,round:2}),Invalid);
 assert.throws(()=>act(first,2,send),Invalid);
 b.rally!.spent=true;
 r=act(first,2,{...send,target:'p3'});
 const after=frontOf(r,0)!.game!;
 assert.deepEqual(after.rally,{from:1,spent:true});
 assert.equal(after.aid!.length,2);
});
test('Only two winning battle paths actually meeting earn the next Rally. A camp can still send an ordinary shield',()=>{
 for(const linked of [true,false]){
  const r=start(5,7,linked),[a,b,c]=r.seats;
  const camp=doors(r.seed,6,r.rules,!!r.tides).find(d=>d.kind==='camp')!.lane;
  a.routes[5]=camp;c.routes[5]=2-camp;
  assert.ok(!bringsRally(r,[a,b])&&bringsRally(r,[b,c]));
  const door=doors(r.seed,7,r.rules,!!r.tides).find(d=>d.lane===1)!;
  assert.deepEqual(openingBattle(r,door,[b,c]).rally,{from:'reunion'});
  assert.equal(openingBattle(r,door,[a,b]).rally,undefined);
  const together=openingBattle(r,door,r.seats);
  const solo=openingBattle(r,door,[b]);
  assert.deepEqual(together.tiles,solo.tiles);
  assert.deepEqual(together.units.filter(u=>u.seat<0),solo.units.filter(u=>u.seat<0));
  assert.deepEqual(together.find?.weapon,solo.find?.weapon);
  c.retired=true;assert.ok(!bringsRally(r,[b,c]));
  const resting=open(start(5,6,linked),[camp,1,1,1,1]);
  const target=frontOf(resting,1)!;
  const sent=act(resting,0,{op:'aid',door:target.door.id,target:'p1',round:1});
  assert.equal(frontOf(sent,1)!.game!.rally,undefined);
  assert.ok(frontOf(sent,1)!.game!.aid);
 }
});
test('Older climbs and smaller lobbies keep their original help rules',()=>{
 for(const [n,floor,legacy] of [[3,5,false],[5,3,false],[5,5,true]] as const){
  const map=start(n,floor);
  if(legacy)delete map.rescues;
  const r=open(map,split.slice(0,n));
  const source=dropRival(r,1);
  assert.ok(!canAssist(r,source));
  source.game!.winner='party';
  const sent=act(r,1,{op:'aid',door:frontOf(r,0)!.door.id,target:'p0',round:1});
  assert.equal(frontOf(sent,0)!.game!.rally,undefined);
 }
});
function fight():Battle{
 const tiles:Tile[]=Array.from({length:7},(_,i)=>({q:i-3,r:0,height:0,ground:'grass'}));
 const fighter=(id:string,q:number,seat:number):Fighter=>({q,r:0,id,seat,hero:'steezo',name:id,hp:1,maxHp:12,
  spells:['jet'],charge:0,status:{},trait:'',perks:[]});
 return {seed:'TEST',floor:5,round:3,title:'Test',theme:'tide',tiles,rally:{from:0},
  units:[fighter('p1',1,1),fighter('p2',-1,2),fighter('e0',0,-1),fighter('e1',-2,-1)]};
}
const strikes:Order[]=[{unit:'e0',action:'strike',aim:{q:1,r:0}},{unit:'e1',action:'strike',aim:{q:-1,r:0}}];
test('Two lethal hits spend one shared charge. Planning, playback and server agree even after reordering and a save round-trip',()=>{
 const b=fight(),before=structuredClone(b);
 const estimate=preview(b,[],strikes,1,{},false).outcome;
 const {battle,events}=resolve(b,strikes);
 assert.deepEqual(estimate,{battle,events});
 assert.deepEqual(b,before);
 assert.equal(impactHealth(b.units[0],events),3);
 assert.equal(battle.units[0].hp,3);assert.equal(battle.units[1].hp,0);
 assert.equal(events.filter(e=>e.kind==='defeat').length,1);
 assert.equal(events.filter(e=>e.kind==='rally').length,1);
 assert.ok(battle.rally?.spent);
 assert.equal(relayCredit(b,events,x=>x,seat=>'Friend '+seat)[0],'Friend 0 saves p1 · 30 HP');
 const again=resolve({...b,units:b.units.slice().reverse()},strikes.slice().reverse());
 assert.equal(again.events.find(e=>e.kind==='rally')?.target,'p1');
 const next=JSON.parse(JSON.stringify(battle)) as Battle;
 next.units[0].hp=1;
 assert.equal(resolve(next,strikes).battle.winner,'foes');
});
test('Rally catches ground damage, respects max HP and never saves an enemy or a previously downed ally',()=>{
 const b=fight();
 b.units[0].hp=0;
 b.units[1].maxHp=2;
 b.units[1].status.burn=1;b.units[2].status.burn=1;
 const {battle,events}=resolve(b,[]);
 assert.equal(battle.units[0].hp,0);
 assert.equal(battle.units[1].hp,2);
 assert.equal(battle.units[2].hp,0);
 assert.equal(events.find(e=>e.kind==='rally')?.target,'p2');
});
test('A body cannot be pushed onto the tile of the fighter being saved',()=>{
 const b=fight(),[rescued,,enemy]=b.units;
 rescued.hp=0;enemy.hp=5;
 displace(b,new Map([[enemy.id,{dir:{q:1,r:0},actor:'p2'}]]),new Set(),[],rescued);
 assert.notEqual(key(enemy),key(rescued));
});
test('The recommended rescue includes the new room charge in its public estimate',()=>{
 const r=open(start(),split),donor=dropRival(r,1),front=frontOf(r,0)!;
 const b=front.game!;
 b.round=11;front.draft=[];front.reports=[];
 const ally=b.units.find(u=>u.id==='p0')!;
 ally.hp=1;ally.status.burn=1;ally.sign='comet';
 const help=rescueTarget(r,donor)!;
 assert.equal(help.u.id,ally.id);
 assert.equal(help.projected,0);assert.equal(help.saved,3);
 assert.ok(help.rally&&!b.rally);
 const aided=act(r,1,{op:'aid',door:front.door.id,target:ally.id,round:b.round});
 const outcome=resolve(frontOf(aided,0)!.game!,[]);
 assert.equal(outcome.battle.units.find(u=>u.id===ally.id)!.hp,help.saved);
 assert.ok(outcome.battle.rally?.spent);
});

test('A shield that can preserve Rally takes precedence over topping up a healthy room',()=>{
 const r=open(start(),split),donor=dropRival(r,1),front=frontOf(r,0)!;
 const b=front.game!;
 b.rally={from:'reunion'};front.reports=[];
 const ally=b.units.find(u=>u.id==='p0')!;
 Object.assign(ally,{hp:1,status:{burn:1},perks:[],sign:'comet'});
 Object.assign(b.tiles.find(t=>key(t)===key(ally))!,{ground:'grass',field:undefined,rune:undefined});
 const help=rescueTarget(r,donor)!;
 assert.equal(help.u.id,ally.id);
 assert.ok(help.keep&&!help.rally);
 const after=act(r,1,{op:'aid',door:front.door.id,target:help.u.id,round:b.round});
 const result=resolve(frontOf(after,0)!.game!,[]);
 assert.equal(result.battle.rally?.spent,undefined);
 assert.ok(result.battle.units.find(u=>u.id===ally.id)!.hp>0);
});
