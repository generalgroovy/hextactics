import test from 'node:test';
import assert from 'node:assert/strict';
import {counterplay} from '../lib/forge/counterplay.ts';
import {issue,targets,tileMap} from '../lib/forge/geometry.ts';
import {preview} from '../lib/forge/planning.ts';
import {key,same,type Battle,type Fighter,type Hex,type Order} from '../lib/forge/model.ts';

const point=(q:number,r=0)=>({q,r});
const cast=(unit:string,spell:string,aim?:Hex):Order=>({unit,action:'cast',spell,aim});
const jet=cast('me','jet');
const centre=point(0);
function fixture(){
 const unit=(id:string,q:number,seat:number):Fighter=>({id,q,r:0,hp:8,maxHp:8,charge:0,name:id,hero:'oh_tipi',
  status:{},perks:[],seat,trait:'',spells:['jet','ember','bolt','stone','gust','tide','lance']});
 const me=unit('me',-3,0),friend=unit('friend',0,1),enemy=unit('enemy',4,-1);
 const b:Battle={title:'Test',theme:'garden',floor:5,seed:'TIDE',round:2,tiles:[],rules:2,pairs:true,craft:true,currents:true,
  surges:true,units:[me,friend,enemy]};
 for(let q=-6;q<=6;q++)for(let r=-4;r<=4;r++)b.tiles.push({q,r,height:0,ground:'grass'});
 const cell=(h:Hex)=>tileMap(b).get(key(h))!;
 const plan=(shot=jet,team:Order[]=[],seen:Order[]=[],ap=0,aims=targets(b,shot))=>counterplay(b,0,shot,aims,team,seen,{me:ap});
 return {b,me,friend,enemy,cell,plan};
}

test('A visible Burn can be put out with a damage spell, without changing anyone’s draft',()=>{
 const {b,plan,friend}=fixture();
 friend.status.burn=2;friend.hp=1;
 const team=[{unit:friend.id,guard:true}];
 const snapshot=structuredClone({b,team,jet});
 const cue=plan(jet,team,[],2)!;
 assert.equal(cue.label,'Put out Burn');
 assert.deepEqual([cue.defender,cue.before,cue.after],['friend',0,1]);
 assert.equal(issue(b,cue.order,2),undefined);
 assert.deepEqual(cue.result,preview(b,[...team,cue.order],[],0,{me:2},true));
 assert.deepEqual({b,team,jet},snapshot);
 assert.equal(plan(jet,team,[],3),undefined);
 assert.equal(plan(jet,[cast('me','bolt',centre)]),undefined);
 assert.equal(plan(jet,team,[],0,[point(6)]),undefined);
 b.floor=1;assert.equal(plan(),undefined);
});

test('Water cools a vent at a planned destination, even with only the edge in range',()=>{
 const {b,plan,friend,cell}=fixture();
 const arrival=point(1);
 cell(arrival).rune='ember';
 assert.equal(plan(),undefined);
 const team=[{unit:friend.id,move:arrival}];
 const cue=plan(jet,team,[],0,[centre])!;
 assert.equal(cue.label,'Cool vent');assert.equal(cue.before,6);assert.equal(cue.after,8);
 assert.ok(same(cue.order.aim!,centre));
 assert.ok(cue.result.outcome.events.some(e=>e.kind==='rune'&&e.target===friend.id&&same(e.to,arrival)));
 assert.equal(cell(arrival).rune,'ember');
 cell(arrival).ground='water';assert.equal(plan(jet,team),undefined);
 delete b.pairs;cell(arrival).ground='grass';assert.equal(plan(jet,team),undefined);
});

test('Only public enemy casts can suggest new cover. A collision, a piercing spell and ordinary healing do not count',()=>{
 const {plan,friend}=fixture();
 const incoming=cast('enemy','ember',centre);
 assert.equal(plan(),undefined);
 assert.equal(plan(jet,[],[incoming],0,[centre]),undefined);
 const cue=plan(jet,[],[incoming])!;
 assert.equal(cue.label,'Make Steam');assert.equal(cue.mix,'Steam');
 assert.deepEqual(cue.elements,['fire','water']);
 assert.deepEqual([cue.before,cue.after],[4,6]);
 assert.equal(plan(cast('me','stone'),[],[cast('enemy','lance',centre)]),undefined);
 const cover=plan(cast('me','stone'),[],[cast('enemy','jet',centre)])!;
 assert.equal(cover.label,'Raise cover');assert.equal(cover.after-cover.before,1);
 friend.hp=4;assert.equal(plan(cast('me','tide')),undefined);
});

test('The actual field resolves before expiry. A teammate already stopping Fire needs no second suggestion',()=>{
 const {plan,friend,cell,me}=fixture();
 const t=cell(centre);
 t.field=['fire'];t.remaining={fire:1};t.ttl=1;
 const cue=plan()!;
 assert.equal(cue.mix,'Steam');
 assert.equal(cue.before,7);assert.equal(cue.after,8);
 assert.equal(tileMap(cue.result.outcome.battle).get(key(centre))!.field?.includes('fire'),false);
 assert.equal(plan(jet,[cast(friend.id,'jet',centre)]),undefined);
 me.hp=4;cell(me).ground='crystal';friend.hp=1;
 assert.equal(plan()?.defender,'friend');
});

test('Spring and Current require extra healing at the actual landing, not just a matching colour',()=>{
 const {plan,friend,cell}=fixture();
 cell(centre).ground='crystal';
 assert.equal(plan(),undefined);
 friend.hp=5;
 const spring=plan()!;
 assert.equal(spring.mix,'Spring');assert.equal(spring.before,6);assert.equal(spring.after,7);
 friend.hp=7;assert.equal(plan(),undefined);
 friend.hp=4;cell(centre).ground='water';
 const wind=cast('me','gust');
 assert.equal(plan(wind),undefined);
 friend.q=1;
 const current=plan(wind,[{unit:friend.id,move:centre}])!;
 assert.equal(current.mix,'Current');assert.equal(current.after-current.before,1);
});

test('A lower HP bystander cannot hide a valid save and sacrificing automatic Guard does not count as one',()=>{
 const {plan,me,friend,enemy,cell}=fixture();
 me.hp=1;cell(me).ground='water';
 friend.hp=5;friend.status.burn=2;
 assert.equal(plan()?.defender,'friend');
 me.q=-1;enemy.q=1;
 const seen:Order[]=[{unit:enemy.id,action:'strike',aim:centre}];
 assert.equal(plan(jet,[],seen),undefined);
 assert.equal(plan({...jet,guard:true},[],seen)?.defender,'friend');
});

test('Never recommend Steam over an enemy a teammate is hitting when the same rescue is possible at the edge',()=>{
 const {plan,friend,enemy}=fixture();
 enemy.q=1;
 const team=[cast(friend.id,'ember',point(1))];
 const tide=cast('me','tide');
 assert.equal(plan(tide,team,[],0,[centre]),undefined);
 const safe=plan(tide,team)!;
 assert.equal(safe.mix,'Steam');assert.ok(same(safe.order.aim!,point(-1)));
 assert.equal(safe.after-safe.before,1);
});

test('A solo rescue keeps the planned move and prices it together with scouting and the spell',()=>{
 const {plan,me,b,cell}=fixture();
 b.units=b.units.filter(v=>v.seat!==1);
 const move=point(-2),shot={...jet,move};
 cell(move).rune='ember';me.hp=2;
 assert.equal(plan(),undefined);
 assert.equal(plan(shot,[],[],2),undefined);
 const cue=plan(shot,[],[],1)!;
 assert.deepEqual(cue.order.move,move);
 assert.equal(issue(b,cue.order,1),undefined);
 assert.deepEqual([cue.defender,cue.before,cue.after],[me.id,0,2]);
});
