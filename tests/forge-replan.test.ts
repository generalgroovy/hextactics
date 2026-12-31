import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,step} from '../lib/forge/run.ts';
import {at,dist,same,type Battle,type Order} from '../lib/forge/model.ts';
import {issue,cost} from '../lib/forge/geometry.ts';
import {preview} from '../lib/forge/planning.ts';
import {replan} from '../lib/forge/replan.ts';

function encounter(){
 const build={name:'',hero:'oh_tipi',sign:'comet' as const};
 let r=enroll(begin('FIRE',build,true),{...build,hero:'red_baron'});
 r=step(r,0,{op:'start',floor:1});r.floor=5;
 for(const i of [0,1])r=step(r,i,{op:'lock',floor:5,lane:1});
 const b=r.fronts[0].game!;
 b.tiles=[];
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=4)b.tiles.push({q,r,height:0,ground:'grass'});
 const [you,mate]=[0,1].map(n=>b.units.find(u=>u.seat===n)!);
 const foe=b.units.find(u=>u.seat<0)!;
 Object.assign(you,{q:-2,r:0}); Object.assign(mate,{q:-1,r:1});
 Object.assign(foe,{q:1,r:0,hp:12,maxHp:12});
 const other={...structuredClone(foe),id:'foe2',name:'Distant foe',r:-3,q:1};
 b.units=[you,mate,foe,other];
 const cast:Order={unit:you.id,action:'cast',spell:'jet',aim:at(foe)};
 return {b,you,mate,foe,other,cast};
}
function suggest(b:Battle,o:Order,team:Order[],seen:Order[]){
 const original=structuredClone({b,o,team,seen});
 const result=preview(b,[o,...team],seen,0,{},true);
 const edit=replan(b,result,seen,0,{},o);
 assert.deepEqual({b,o,team,seen},original);
 if(edit){
  assert.ok(!issue(b,edit.order)&&cost(b,edit.order)<=cost(b,o));
  assert.deepEqual(edit.result,preview(b,[edit.order,...team],seen,0,{},true));
 }
 return edit;
}

test('A sidestep unblocks both allies and retains the selected cast and explicit guard',()=>{
 const {b,cast,mate}=encounter(),move={q:-1,r:0};
 const o={...cast,guard:true,move},team=[{unit:mate.id,move}];
 const edit=suggest(b,o,team,[])!;
 assert.equal(edit.reason,'collision');assert.equal(edit.name,mate.name);
 assert.equal(dist(edit.order.move!,move),1);
 assert.deepEqual({...edit.order,move},o);
 assert.equal(edit.result.outcome.events.filter(e=>e.kind==='move').length,2);
 assert.ok(!edit.result.outcome.events.some(e=>e.kind==='bounce'));
});
test('Two friends fixing the same clash independently favour different open landings',()=>{
 const {b,you,mate}=encounter(),move={q:-1,r:0};
 const first={unit:you.id,move},second={unit:mate.id,move};
 const a=suggest(b,first,[second],[])!;
 const other=preview(b,[second,first],[],1,{},true);
 const z=replan(b,other,[],1,{},second)!;
 assert.notDeepEqual(a.order.move,z.order.move);
 const together=preview(b,[a.order,z.order],[],0,{},true);
 assert.equal(together.outcome.events.filter(e=>e.kind==='move').length,2);
});

test('Do not spend more AP or send a blocked player to an unreachable hex',()=>{
 const {b,you,mate}=encounter(),move={q:-1,r:0};
 for(const t of b.tiles)if(dist(t,move)===1&&!b.units.some(u=>same(u,t)))t.ground='wall';
 assert.equal(suggest(b,{unit:you.id,move},[{unit:mate.id,move}],[]),undefined);
});
test('Lead only a disclosed movement that actually evades the original damaging spell',()=>{
 const {b,cast,foe}=encounter(),move={q:1,r:2};
 assert.equal(suggest(b,cast,[],[]),undefined);
 assert.equal(suggest(b,cast,[],[{unit:foe.id,move:{q:1,r:1}}]),undefined);
 const edit=suggest(b,cast,[],[{unit:foe.id,move}])!;
 assert.equal(edit.reason,'lead');assert.deepEqual(edit.order.aim,move);assert.ok(edit.gain>0);
 assert.equal(suggest(b,{...cast,aim:{q:0,r:0}},[],[{unit:foe.id,move}]),undefined);
});
test('Spread a third direct hit while keeping the first two hits intact',()=>{
 const {b,you,mate,foe,other}=encounter();
 Object.assign(you,{id:'p9',q:0,r:0});Object.assign(other,{q:-1,r:0});Object.assign(mate,{id:'p0',q:1,r:1});
 const third={...structuredClone(mate),id:'p1',q:2,r:0,seat:2};b.units.push(third);
 const hit=(unit:string):Order=>({unit,action:'strike',aim:at(foe)});
 const team=[hit(mate.id),hit(third.id)];
 const edit=suggest(b,hit(you.id),team,[])!;
 assert.equal(edit.reason,'spread');assert.deepEqual(edit.order.aim,at(other));
 assert.ok(!edit.result.outcome.events.some(e=>e.kind==='excess'));
 other.r=-3;
 assert.equal(suggest(b,hit(you.id),team,[]),undefined);
});
