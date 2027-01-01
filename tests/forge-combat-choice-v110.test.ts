import test from 'node:test';
import assert from 'node:assert/strict';
import {countershot} from '../lib/forge/countershot.ts';
import {opportunity,sharedField} from '../app/forge/pairing.ts';
import {cost,issue,targets} from '../lib/forge/geometry.ts';
import {preview} from '../lib/forge/planning.ts';
import {begin,enroll,step} from '../lib/forge/run.ts';
import type {Battle,Fighter,Order,Tile} from '../lib/forge/model.ts';

const p=(q:number,r=0)=>({q,r});
const incoming:Order={unit:'foe',action:'cast',spell:'ember',aim:p(-2)};
const shot:Order={unit:'me',action:'cast',spell:'jet'};
const actor=(id:string,q:number,r:number,seat:number):Fighter=>({
 id,name:id,seat,q,r,hero:'oh_tipi',hp:8,maxHp:12,spells:['jet','ember','bolt','stone'],
 sign:'mirror',trait:'',charge:0,status:{},perks:[]
});
function room():Battle{
 const tiles:Tile[]=[];
 for(let q=-5;q<=5;q++)for(let r=-5;r<=5;r++)if(Math.abs(q+r)<=5)tiles.push({q,r,height:0,ground:'grass'});
 return {floor:5,seed:'TIDE',round:2,theme:'tide',title:'Tide',pairs:true,craft:true,tiles,
  units:[actor('me',-2,0,0),actor('pal',-2,1,1),actor('foe',2,0,-1)]};
}
function offer(b:Battle,cast=shot,team:Order[]=[],seen:Order[]=[incoming],spent={me:1}){
 const snapshot=structuredClone({b,cast,team,seen,spent});
 const c=countershot(b,0,cast,targets(b,cast),team,seen,spent);
 assert.deepEqual({b,cast,team,seen,spent},snapshot);
 if(c){
  assert.equal(issue(b,c.order,spent.me),undefined);
  assert.deepEqual(c.result,preview(b,[...team.filter(o=>o.unit!==cast.unit),c.order],seen,0,spent,true));
  assert.ok(c.after>c.before);
 }
 return c;
}

test('Scout lets a player catch Ember to save an ally in a real Expedition room',()=>{
 const build={hero:'oh_tipi',name:'',sign:'comet' as const};
 let r=enroll(begin('FIRE',build,true),{...build,hero:'steezo'});
 r=step(r,0,{op:'start',floor:1});r.floor=4;
 for(const seat of [0,1])r=step(r,seat,{op:'lock',floor:4,lane:1});
 const f=r.fronts[0],b=f.game!;
 const u=(id:string)=>b.units.find(v=>v.id===id)!;
 Object.assign(u('p0'),p(-2));
 Object.assign(u('p1'),p(-2,1),{hp:2});
 Object.assign(u('e0'),p(2),{spells:['ember'],trait:''});
 f.reports=[{...incoming,unit:'e0'}];f.spent.p0=1;
 const order={...shot,unit:'p0'};
 const c=countershot(b,0,order,targets(b,order),f.draft,f.reports,f.spent)!;
 assert.equal(c.defender,'p1');
 assert.deepEqual([c.before,c.after,c.mix,c.caught],[0,2,'Steam','fire']);
 assert.equal(c.result.outcome.events.find(e=>e.kind==='clash')?.time,.5);
 assert.equal(f.draft.length,0);
 r=step(r,0,{op:'plan',floor:4,round:1,orders:[c.order]});
 assert.deepEqual(r.fronts[0].draft,[c.order]);
 r=step(r,0,{op:'plan',floor:4,round:1,orders:[]});
 assert.deepEqual(r.fronts[0].draft,[]);
});

test('Countershots use real movement, bends and public reports, never a hidden or already stopped attack',()=>{
 const b=room();
 assert.equal(offer(b,shot,[],[]),undefined);
 assert.equal(offer(b,shot,[],[{...incoming,aim:p(2)}]),undefined);
 assert.equal(offer({...b,floor:2}),undefined);
 assert.equal(offer({...b,pairs:undefined}),undefined);
 assert.equal(offer(b,shot,[],[incoming],{me:3}),undefined);
 assert.equal(offer(b,shot,[{...shot,aim:p(1,1)}]),undefined);
 assert.equal(countershot(b,1,shot,targets(b,shot),[],[incoming],{}),undefined);
 assert.equal(countershot(b,0,shot,[p(2,1)],[],[incoming],{}),undefined);
 assert.deepEqual(offer(b,shot,[],[{...incoming,move:p(1,1)}])?.order.aim,p(1,1));
 const moved=offer(b,{...shot,move:p(-1)},[{unit:'me',move:p(-1)}])!;
 assert.deepEqual(moved.order.move,p(-1));
 assert.equal(cost(b,moved.order),3);
 const corner=offer(b,{...shot,via:p(-1,-1)})!;
 assert.deepEqual(corner.order.via,p(-1,-1));
 assert.notDeepEqual(corner.order.aim,p(2));
 assert.equal(corner.mix,'Steam');
 assert.equal(offer(b,shot,[{unit:'pal',move:p(-1),action:'cast',spell:'jet',aim:p(2)}]),undefined);
 assert.equal(offer(b,{...shot,move:p(-1)},[{unit:'me',move:p(-1)},{unit:'pal',move:p(-1)}]),undefined);
});

test('The baseline includes Auto Guard and vetoes a Magma trade against an ally',()=>{
 const b=room();
 b.units.splice(1,1);
 const solo=offer(b)!;
 assert.deepEqual([solo.defender,solo.before,solo.after],['me',6,8]);
 assert.ok(solo.result.outcome.events.some(e=>e.kind==='sign'&&e.actor==='me'&&e.text?.includes('Mirror')));
 b.units.push(actor('pal',0,1,1));
 const stone={...shot,spell:'stone'};
 const manual=preview(b,[{...stone,aim:p(2)}],[incoming],0,{me:1},true);
 assert.ok(manual.outcome.events.some(e=>e.kind==='clash'&&e.text==='Magma'));
 assert.equal(manual.outcome.battle.units.find(v=>v.id==='pal')!.hp,6);
 assert.equal(offer(b,stone),undefined);
 assert.equal(offer(b)?.mix,'Steam');
});

test('A changing eight-player draft preserves allied hits and a newly secured interception',()=>{
 const b=room();
 for(let seat=2;seat<8;seat++)b.units.push(actor('p'+seat,seat-7,4,seat));
 const support:Order={unit:'pal',action:'cast',spell:'jet',aim:p(2,1)};
 const team:Order[]=[support,...b.units.slice(3).map(u=>({unit:u.id,guard:true}))];
 const c=offer(b,shot,team)!;
 assert.ok(c.result.outcome.events.some(e=>e.kind==='hit'&&e.actor==='pal'&&e.target==='foe'));
 assert.deepEqual(offer(b,shot,[...team].reverse()),c);
 assert.equal(offer(b,shot,[...team.slice(1),{...support,aim:p(2),move:p(-1)}]),undefined);
});

test('A meeting of friendly fields never recommends dropping the only Guard that prevents defeat',()=>{
 const b=room();
 Object.assign(b.units[2],p(-1));b.units[0].hp=2;
 const team:Order[]=[{unit:'pal',spell:'ember',action:'cast',aim:p(0)}];
 const strike:Order[]=[{unit:'foe',action:'strike',aim:p(-2)}];
 const spent={me:1};
 const proposed=opportunity(b,team,[],0,spent,shot)!;
 assert.ok(proposed);
 const manual=preview(b,[...team,proposed.order],strike,0,spent,true);
 assert.ok(sharedField(b,manual.submitted,manual.outcome.events,0,proposed.order));
 assert.equal(manual.outcome.battle.units[0].hp,0);
 assert.equal(opportunity(b,team,strike,0,spent,shot),undefined);
 const guarded=opportunity(b,team,strike,0,spent,{...shot,guard:true})!;
 assert.equal(guarded.order.guard,true);
 assert.equal(preview(b,[...team,guarded.order],strike,0,spent,true).outcome.battle.units[0].hp,2);
});
