import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test,{type TestContext} from 'node:test';
import type {RoomDatabase} from '../lib/rooms.ts';
import {heroes} from '../lib/forge/content.ts';
import {choose} from '../lib/forge/ai.ts';
import {cover,grace,waiting} from '../lib/forge/recovery.ts';
import {inspectRoom,writeRoom,type RequestData} from '../lib/forge/rooms.ts';
import {begin,enroll,frontOf,Invalid,rewards,savedReward,step,type Build} from '../lib/forge/run.ts';

const build=(hero:string,legacy=false):Build=>legacy?{hero,name:hero,kit:heroes[hero].kit}:{hero,name:hero,sign:'oak'};
async function party(t:TestContext,legacy=false){
 const sql=new DatabaseSync(':memory:');
 t.after(()=>sql.close());
 sql.exec(readFileSync(new URL('../drizzle/0005_melodic_the_initiative.sql',import.meta.url),'utf8'));
 const db={prepare(text:string){
  const q=sql.prepare(text);
  return {bind(...args:(string|number)[]){
   return {async first(){return q.get(...args)},async run(){return {meta:q.run(...args)}}};
  }};
 }} as unknown as RoomDatabase;
 let now=Date.now();
 t.mock.method(Date,'now',()=>now);
 const keys=Array.from({length:3},()=>randomBytes(32).toString('hex'));
 const first:RequestData={op:'create',build:build('oh_tipi',legacy),code:'',seed:'FIRE',nonce:randomUUID(),command:{op:'start',floor:1}};
 const {code}=await writeRoom(db,first,keys[0]);
 const join=()=>writeRoom(db,{...first,op:'join',code,build:build('steezo',legacy)},keys[1]);
 const send=(i:number,command:RequestData['command'],nonce=randomUUID())=>writeRoom(db,{...first,op:'apply',code,command,nonce},keys[i]);
 const see=(i:number,v=-1)=>inspectRoom(db,code,keys[i],v);
 await join();
 await send(0,{op:'start',floor:1});
 const ping=()=>send(0,{op:'ping',target:1,floor:1});
 const assist=(revision:number,lane?:number)=>send(0,{op:'cover',target:1,floor:1,revision,lane});
 return {send,see,join,ping,assist,wait:(ms=grace)=>{now+=ms}};
}

test('only unanswered checks permit cover, authenticated polls and invite rejoins revoke it, including on legacy climbs',async t=>{
 const {send,see,join,ping,assist,wait}=await party(t,true);
 await assert.rejects(send(0,{op:'ping',target:0,floor:1}),Invalid);
 await assert.rejects(send(0,{op:'ping',target:1,floor:2}),Invalid);
 await assert.rejects(assist(3,1),Invalid);
 const checked=await ping();
 assert.equal(checked.recovery?.checks[1],Date.now()+grace);
 await assert.rejects(see(2),/invite/);
 await assert.rejects(ping(),Invalid);
 wait(grace-1);
 await assert.rejects(assist(checked.version,1),Invalid);
 const back=await see(1,checked.version);
 assert.ok(back&&!back.recovery);
 assert.deepEqual(back.run,checked.run);
 assert.equal(await see(1,back.version),null);
 wait();
 await assert.rejects(assist(back.version,1),Invalid);
 const next=await ping();
 wait();
 await assert.rejects(assist(checked.version,1),Invalid);
 await assert.rejects(assist(next.version,8),Invalid);
 const path=await assist(next.version,1);
 assert.ok(path.run.seats[1].locked);
 const joined=await join();
 assert.equal(joined.seat,1);
 assert.equal(joined.run.seats[1].lane,1);
 assert.equal(joined.run.seats[1].locked,false);
 assert.ok(!joined.recovery);
 await assert.rejects(assist(joined.version,1),Invalid);
});

test('cover respects an existing draft, a rejoin unlocks it, and two cover attempts cannot consume two turns',async t=>{
 const {send,see,ping,assist,wait}=await party(t);
 await send(0,{op:'lock',floor:1,lane:1});
 await send(1,{op:'lock',floor:1,lane:1});
 const orders=[{unit:'p1',guard:true}];
 await send(1,{op:'plan',floor:1,round:1,orders});
 const checked=await ping();
 wait();
 const ready=await assist(checked.version);
 assert.deepEqual(ready.run.fronts[0].ready,[1]);
 assert.deepEqual(ready.run.fronts[0].draft,orders);
 const back=await see(1);
 assert.deepEqual(back?.run.fronts[0].ready,[]);
 assert.deepEqual(back?.run.fronts[0].draft,orders);
 await send(0,{op:'ready',floor:1,round:1,orders:[]});
 const again=await ping();
 wait();
 const pair=await Promise.allSettled([assist(again.version),assist(again.version)]);
 assert.equal(pair.filter(v=>v.status==='fulfilled').length,1);
 const finished=await see(1);
 assert.equal(finished?.run.rounds,1);
 assert.ok(!finished?.recovery);
 assert.deepEqual(finished?.run.fronts[0].replay?.orders.find(o=>o.unit==='p1'),orders[0]);
});

test('two actual fights save the absent owner’s rewards and equipment until the owner returns',async t=>{
 const {send,see,ping,wait}=await party(t);
 let view=await ping();
 wait();
 for(let floor=1;floor<=2;floor++){
  const standIn=(lane?:number)=>send(0,{op:'cover',target:1,revision:view.version,floor,lane});
  view=await send(0,{op:'lock',lane:1,floor});
  view=await standIn(1);
  for(let turn=1;turn<=20;turn++){
   const f=view.run.fronts[0],b=f.game!;
   if(b.winner)break;
   if(waiting(view.run,view.run.seats[0])==='turn'){
    const orders=choose(b,'party').filter(o=>b.units.find(u=>u.id===o.unit)?.seat===0);
    view=await send(0,{op:'ready',orders,round:b.round,floor});
   }
   if(waiting(view.run,view.run.seats[1])==='turn')view=await standIn();
  }
  assert.equal(view.run.fronts[0].game?.winner,'party');
  const pick=rewards(view.run,view.run.seats[0])[0];
  view=await send(0,{op:'prize',floor,id:pick.id});
  const gear=view.run.seats[1].weapons;
  view=await standIn();
  assert.deepEqual(view.run.seats[1].weapons,gear);
  assert.equal(view.run.floor,floor+1);
 }
 const back=(await see(1))!;
 assert.deepEqual(back.run.seats[1].saved,[{floor:1,lane:1},{floor:2,lane:1}]);
 assert.equal(back.run.seats[1].perks.length,0);
 assert.equal(back.run.seats[1].allies.length,0);
 const perk=rewards(back.run,back.run.seats[1])[0];
 await assert.rejects(send(1,{op:'lock',floor:3,lane:1}),Invalid);
 await assert.rejects(send(0,{op:'prize',floor:3,saved:1,id:perk.id}),Invalid);
 view=await send(1,{op:'prize',floor:3,saved:1,id:perk.id});
 assert.equal(savedReward(view.run,view.run.seats[1])?.floor,2);
 await assert.rejects(send(1,{op:'prize',floor:3,saved:1,id:perk.id}),Invalid);
 const companion=rewards(view.run,view.run.seats[1])[2];
 view=await send(1,{op:'prize',floor:3,saved:2,id:companion.id});
 const returned=view.run.seats[1];
 assert.deepEqual(returned.perks,[perk.value]);
 assert.deepEqual(returned.allies,[companion.value]);
 assert.equal(returned.clues,2);
 assert.ok(!returned.saved&&!returned.claimed);
 assert.equal(view.run.phase,'map');
});

test('cover cancels outstanding deals without transferring gear, and never overspends AP in a split fight',()=>{
 let r=enroll(begin('FIRE',build('oh_tipi'),true),build('steezo'));
 r=step(r,0,{op:'start',floor:1});
 r.seats[1].weapons=['trident'];
 r.seats[1].hands={steezo:'trident'};
 for(const seat of [0,1])r=step(r,seat,{op:'pick',floor:1,lane:1});
 r=step(r,1,{op:'deal',to:0,weapon:'trident',floor:1});
 r=cover(r,r.seats[1],1);
 assert.deepEqual(r.deals,[]);
 assert.deepEqual(r.seats[1].hands,{steezo:'trident'});
 assert.ok(!r.seats[0].weapons);
 r=step(r,0,{op:'lock',floor:1,lane:0});
 const mine=frontOf(r,0)!;
 frontOf(r,1)!.spent.p1=4;
 r=cover(r,r.seats[1]);
 assert.deepEqual(frontOf(r,0),mine);
 assert.deepEqual(frontOf(r,1)?.replay?.orders.find(o=>o.unit==='p1'),{unit:'p1'});
});
