import assert from 'node:assert/strict';
import test from 'node:test';
import {spells} from '../lib/forge/content.ts';
import {cost,issue,moves,resolve,targets} from '../lib/forge/engine.ts';
import {dist,same,type Battle,type Fighter,type Order,type Sign,type Tile} from '../lib/forge/model.ts';

const p=(q:number,r=0)=>({q,r});
function fighter(id:string,q:number,seat=-1):Fighter{
 return {id,...p(q),seat,name:id,hero:'oh_tipi',hp:12,maxHp:12,trait:'',charge:0,status:{},perks:[],spells:Object.keys(spells)};
}
function scene(sign:Sign,q=-2,enemy=2):Battle{
 const tiles:Tile[]=[];
 for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++)if(dist(p(i,j),p(0))<=7)tiles.push({...p(i,j),height:0,ground:'grass'});
 return {rules:2,tiles,units:[{...fighter('me',q,0),sign},fighter('rival',enemy)],round:1,floor:4,title:'Signs',theme:'tide',seed:'SIGNS'};
}
const cast=(spell:string,q:number,unit='me'):Order=>({unit,spell,action:'cast',aim:p(q)});
function turn(b:Battle,...orders:Order[]){
 for(const o of orders)assert.equal(issue(b,o),undefined,JSON.stringify(o));
 const copy=structuredClone(b),result=resolve(b,orders);
 assert.deepEqual(b,copy);
 assert.deepEqual(result,resolve(copy,[...orders].reverse()));
 const signs=result.events.filter(e=>e.kind==='sign'&&e.actor==='me');
 const used=result.battle.units[0].signUsed&&!b.units[0].signUsed;
 assert.equal(signs.length,Number(!!used));
 if(used)assert.ok(signs[0].text?.toLowerCase().startsWith(b.units[0].sign!));
 return result.battle;
}

test('Hare previews two extra movement steps at both AP prices and waits for a successful move',()=>{
 const b=scene('hare',0,-2);
 assert.equal(cost(b,{unit:'me',move:p(4)}),1);
 assert.ok(moves(b,'me').some(m=>same(m,p(6))&&m.cost===2));
 const moved=turn(b,{unit:'me',move:p(6)});
 assert.equal(moved.units[0].signUsed,true);
 assert.ok(!moves(moved,'me').some(m=>same(m,p(0))));
 const bounced=turn(scene('hare',0),{unit:'me',move:p(1)},{unit:'rival',move:p(1)});
 assert.ok(!bounced.units[0].signUsed);
});

test('Lantern expands the same targets used by validation, once, and failed launches preserve it',()=>{
 const b=scene('lantern',0,7),order=cast('jet',7);
 assert.ok(targets(b,order).some(t=>same(t,p(7))));
 const short=turn(b,cast('jet',3));
 assert.ok(!short.units[0].signUsed);
 assert.ok(!issue(short,order));
 const hit=turn(b,order);
 assert.equal(hit.units[1].hp,9);
 assert.ok(issue(hit,order));
 assert.ok(!targets(hit,order).some(t=>same(t,p(7))));
 const crowded=scene('lantern',0);
 const failed=turn(crowded,cast('wall',1),{unit:'rival',move:p(1)});
 assert.ok(!failed.units[0].signUsed);
});

test('Ram waits through a fully guarded Strike, then adds two points of damage and a shove only once',()=>{
 const b=scene('ram',0,1),strike:Order={unit:'me',action:'strike',aim:p(1)};
 const block=turn(b,strike,{unit:'rival',guard:true});
 assert.ok(!block.units[0].signUsed);
 const pushed=turn(block,strike);
 assert.equal(pushed.units[1].hp,8);
 assert.equal(pushed.units[1].q,2);
 const again=turn(pushed,{...strike,aim:p(2),move:p(1)});
 assert.equal(again.units[1].q,2);
 assert.equal(again.units[1].hp,6);
});

test('Mirror grants Ward and a second charge on one interception, independently of a stored echo',()=>{
 const b=scene('mirror'),volley=[cast('jet',2),cast('ember',-2,'rival')];
 b.units[0].echo='air';
 const clash=turn(b,...volley);
 assert.equal(clash.units[0].status.ward,1);
 assert.equal(clash.units[0].charge,2);
 assert.equal(clash.units[0].echo,'air');
 clash.units[0].charge=0;
 const again=turn(clash,...volley);
 assert.equal(again.units[0].charge,1);
 assert.equal(again.units[0].status.ward,undefined);
 const signature=scene('mirror');
 signature.units[0].charge=3;
 assert.equal(turn(signature,cast('art_oh_tipi',2),volley[1]).units[0].charge,1);
});

test('Sun skips interceptions and splash, then boosts only the centre and only once',()=>{
 const b=scene('sun'),shot=cast('jet',2);
 const blocked=turn(b,shot,cast('ember',-2,'rival'));
 assert.ok(!blocked.units[0].signUsed);
 const edge=turn(b,cast('jet',1));
 assert.ok(!edge.units[0].signUsed);
 b.units.push({...fighter('next',2),r:1});
 const hit=turn(b,shot);
 assert.deepEqual(hit.units.map(u=>u.hp),[12,8,10]);
 assert.deepEqual(turn(hit,shot).units.map(u=>u.hp),[12,5,8]);
});

test('Spring checks health after terrain and dusk, halves recovery in dusk and cannot revive',()=>{
 const b=scene('spring');
 b.units[0].hp=6;
 const heal=turn(b);
 assert.equal(heal.units[0].hp,8);
 heal.units[0].hp=6;
 assert.equal(turn(heal).units[0].hp,6);
 b.round=9;b.units[0].hp=7;
 const late=turn(b);
 assert.equal(late.units[0].hp,7);
 assert.ok(late.units[0].signUsed);
 b.units[0].hp=1;
 const ko=turn(b);
 assert.equal(ko.units[0].hp,0);
 assert.ok(!ko.units[0].signUsed);
});

test('Anchor ignores a net unguarded force once, even if a pull, and waits through cancelling forces',()=>{
 const b=scene('anchor',0),gust=cast('gust',0,'rival');
 const guarded=turn(b,{unit:'me',guard:true},gust);
 assert.ok(!guarded.units[0].signUsed);
 const held=turn(guarded,cast('vacuum',0,'rival'));
 assert.equal(held.units[0].q,0);
 assert.equal(held.units[0].status.ward,1);
 assert.equal(turn(held,gust).units[0].q,-2);
 b.units.push(fighter('other',-2));
 assert.ok(!turn(b,gust,cast('gust',0,'other')).units[0].signUsed);
});

test('Wolf needs a previously wounded rival, heals only once per volley and follows dusk rules',()=>{
 const b=scene('wolf'),shot=cast('jet',2);
 const full=scene('wolf');
 full.units[1].hp--;
 assert.ok(!turn(full,shot).units[0].signUsed);
 const clash=turn(full,shot,cast('ember',-2,'rival'));
 assert.ok(!clash.units[0].signUsed);
 const adjacent=scene('wolf',0,1);adjacent.units[1].hp--;
 const simultaneous=turn(adjacent,cast('jet',1),{unit:'rival',action:'strike',aim:p(0)});
 assert.equal(simultaneous.units[0].hp,12);
 assert.ok(simultaneous.units[0].signUsed);
 b.units[0].hp=6;
 assert.ok(!turn(b,shot).units[0].signUsed);
 b.units[1].hp=11;
 b.units.push({...fighter('other',2),r:1,hp:10});
 const hit=turn(b,shot);
 assert.equal(hit.units[0].hp,8);
 assert.equal(turn(hit,shot).units[0].hp,8);
 b.round=9;
 assert.equal(turn(b,shot).units[0].hp,6);
});

test('Moth keeps a blended echo once, then spends it without generating a replacement on a direct hit',()=>{
 const b=scene('moth'),shot={...cast('jet',2),echo:true};
 b.units[0].echo='fire';
 const blended=turn(b,shot);
 assert.equal(blended.units[0].echo,'fire');
 assert.equal(blended.units[0].charge,2); // 1 for the hit and 1 from Moth
 blended.units[0].charge=0;
 assert.equal(turn(blended,shot).units[0].charge,1);
 assert.deepEqual(blended.tiles.find(t=>same(t,p(2)))?.field,['fire','water']);
 assert.equal(turn(blended,shot).units[0].echo,undefined);
});
