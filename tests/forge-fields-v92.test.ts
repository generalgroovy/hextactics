import test from 'node:test';
import assert from 'node:assert/strict';
import {type Battle,type Tile,elements,type Element} from '../lib/forge/model.ts';
import {ground,nextField,paint,tickFields} from '../lib/forge/terrain.ts';
import {reaction,terrain} from '../lib/forge/reactions.ts';
import {begin,enroll} from '../lib/forge/run.ts';
import {defaultSign,signIds} from '../lib/forge/schools.ts';
import {heroes} from '../lib/forge/content.ts';
import {pushBonus,attackBonus} from '../lib/forge/traits.ts';
import {battle,doors} from '../lib/forge/world.ts';

function board(ground:Tile['ground']='grass'){
 const tile:Tile={q:0,r:0,height:0,ground};
 const b:Battle={seed:'LAYER',floor:5,round:2,tiles:[tile],units:[],rules:2,title:'',theme:'tide'};
 return {b,tile,cast:(e:Element,q=0)=>paint(b,[{centre:{q,r:0},elements:[e],radius:2}],[])};
}

test('the edge of Earth makes Mud, then uncovers the original Flood for one turn',()=>{
 const {b,tile:t,cast}=board();
 cast('water');tickFields(b);assert.equal(t.ttl,2);
 cast('earth',2);const copy=structuredClone(t);
 assert.equal(reaction(terrain(t)).name,'Mud');
 assert.equal(nextField(t),'Flood');assert.deepEqual(t,copy);
 assert.equal(t.ttl,1);tickFields(b);
 assert.deepEqual(t.field,['water']);assert.equal(t.ttl,1);
 tickFields(b);assert.deepEqual(t,{q:0,r:0,height:0,ground:'grass'});
});

test('simultaneous imprints keep their own rings in either order and refresh only the matching colour',()=>{
 const signatures=[];
 for(const reverse of [false,true]){
  const {b,tile:t,cast}=board();
  const prints=elements.slice(0,3).map((e,q)=>({centre:{q,r:0},elements:[e],radius:2}));
  paint(b,reverse?prints.reverse():prints,[]);
  assert.deepEqual(t.remaining,{fire:3,water:2,earth:1});
  tickFields(b);assert.equal(reaction(terrain(t)).name,'Steam');
  cast('water');tickFields(b);
  signatures.push({...t});assert.deepEqual(t.remaining,{fire:1,water:2});
 }
 assert.deepEqual(signatures[0],signatures[1]);
});

test('a later spell cannot prolong a wall, erase a spring or make its natural water temporary',()=>{
 const {b,tile:t,cast}=board('water');
 paint(b,[{centre:t,elements:['earth'],radius:0,wall:true}],[]);
 tickFields(b);tickFields(b);cast('air');tickFields(b);
 assert.equal(t.ground,'water');assert.equal(t.restore,undefined);
 assert.deepEqual(terrain(t),['water','air']);assert.equal(t.ttl,2);
 tickFields(b);tickFields(b);
 assert.deepEqual(terrain(t),['water']);assert.equal(t.field,undefined);
});

test('net ground text reflects the statuses actually left after Cleanse, across every recipe',()=>{
 const r=begin('MIX',{name:'',hero:'der_scheer',sign:'lantern'});
 for(let mask=1;mask<64;mask++){
  const es=elements.filter((_,k)=>mask&(1<<k)),b=battle('MIX',doors('MIX',1,2)[1],r.seats),u=b.units[0];
  const t=b.tiles.find(t=>t.q===u.q&&t.r===u.r)!;
  t.ground='grass';t.field=es;u.status={};
  ground(b,u,false,[]);
  const text=reaction(es).detail;
  assert.equal(!!u.status.burn,text.includes('Burn for'),text);
  assert.equal(!!u.status.blind,text.includes('Blind for'),text);
  assert.equal(!!u.status.ward,text.includes('Gain Ward'),text);
 }
});

test('every suggested sign is used, both new champions express their affinities, pre-update parties keep their rules',()=>{
 assert.equal(signIds.length,12);
 assert.deepEqual(new Set(Object.keys(heroes).map(defaultSign)),new Set(signIds));
 const k=heroes.kirtap_reburg,d=heroes.der_scheer;
 assert.equal(k.race,'Hobbit');assert.deepEqual(k.elements,['dark','water']);
 assert.equal(d.race,'Angel');assert.deepEqual(d.elements,['fire','air']);
 const host=begin('MIX',{name:'',hero:k.id,sign:'moth'},true);
 const build={name:'',hero:d.id,sign:'lantern'} as const;
 const group=enroll(host,build);
 const b=battle('MIX',doors('MIX',3,2)[1],group.seats);
 const [first,second]=[k,d].map(h=>b.units.find(u=>u.hero===h.id&&u.seat>=0)!);
 const one=b.tiles.find(t=>t.q===first.q&&t.r===first.r)!;
 const two=b.tiles.find(t=>t.q===second.q&&t.r===second.r)!;
 one.height=two.height+1;one.field=['air'];
 assert.equal(pushBonus(first,second,b),1);assert.equal(attackBonus(second,first,b,undefined),1);
 delete host.rules;delete host.seats[0].rules;
 assert.equal(enroll(host,build).seats[1].rules,undefined);
});
