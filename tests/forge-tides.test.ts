import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import {heroes,spells,summitGifts} from '../lib/forge/content.ts';
import {stature,pronouns} from '../lib/forge/appearance.ts';
import {repertoire} from '../lib/forge/schools.ts';
import {doors,prizes} from '../lib/forge/world.ts';
import {begin,enroll,rewards,step} from '../lib/forge/run.ts';
import {exchange} from '../lib/forge/transport.ts';

const build={name:'',hero:'oh_tipi',sign:'comet' as const};
test('each of the new starters opens in the right school, appears in its region and can join from the second floor',()=>{
 const seeds=Array.from({length:64},(_,i)=>'COAST'+i);
 const old=new Set<string>(),regional=new Set<string>(),allies=new Set<string>();
 const seat=begin('FIRE',build).seats[0];
 const other=begin('FIRE',{...build,hero:'s_wayne'}).seats[0];
 for(const seed of seeds){
  for(const s of [seat,other])for(const p of prizes(seed,doors(seed,2,2)[1],s))if(p.kind==='hero')allies.add(p.value);
  for(let n=3;n<9;n++){
   const before=doors(seed,n,2,false),after=doors(seed,n,2);
   for(const a of before)for(const e of a.enemies)old.add(e);
   for(const [i,a] of after.entries()){
    if(a.kind==='camp')continue;
    for(const e of a.enemies)regional.add(e);
    assert.deepEqual([a.title,a.form,a.kind,a.theme],[before[i].title,before[i].form,before[i].kind,before[i].theme]);
   }
  }
 }
 for(const [id,race,scale,pronoun,first,second] of [
  ['dash_kins','Seakin','Small','she/her','water','earth'],['ler_ahh','Seakin','Small','she/her','water','fire'],
  ['maar_ihk','Werewolf','Large','he/him','earth','fire'],['din_ihs','Frogfolk','Medium','he/him','water','light']
 ]){
  assert.deepEqual([heroes[id].race,stature(id).label,pronouns[id]],[race,scale,pronoun]);
  assert.deepEqual(heroes[id].elements,[first,second]);
  assert.deepEqual(repertoire(id).slice(0,2).map(k=>spells[k].element),[first,second]);
  assert.ok(allies.has(id)&&regional.has(id)&&!old.has(id),id);
 }
 assert.deepEqual(heroes.oh_tipi.elements,['water']);
 assert.deepEqual(repertoire('oh_tipi'),['jet','tide','freeze']);
 assert.deepEqual(heroes.leaf_hidden.elements,['water','air']);
 assert.deepEqual(repertoire('leaf_hidden'),['jet','gust','current','slipstream']);
});

test('one gift per player survives a champion change and reserves a real option without increasing starting power',()=>{
 for(const gift of summitGifts){
  let r=enroll(begin('FIRE',{...build,gift},true),{...build,hero:'din_ihs',gift:'net'});
  r=step(r,0,{op:'champion',hero:'ler_ahh',sign:'mirror',floor:1});
  r=step(r,0,{op:'start',floor:1});
  for(const seat of [0,1])r=step(r,seat,{op:'lock',floor:1,lane:1});
  for(const [i,s] of r.seats.entries()){
   assert.deepEqual(s.perks,[]);
   const picks=rewards(r,s);
   assert.equal(new Set(picks.map(p=>p.id)).size,3);
   assert.ok(picks.some(p=>p.kind==='perk'&&p.value===(i?'net':gift)));
   const second=doors('FIRE',2,2)[1];
   assert.deepEqual(prizes('FIRE',second,s),prizes('FIRE',second,{...s,gift:undefined}));
  }
 }
 assert.equal(begin('FIRE',{...build,gift:'quill' as 'net'}).seats[0].gift,undefined);
});

test('all three spirit strips contain sixteen visible frames and independent silhouettes',async()=>{
 const {data,info}=await sharp('public/pixel/field/sages.webp').ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
 const size=200;
 assert.deepEqual([info.width,info.height],[size*16,size*3]);
 const masks=new Set<string>();
 for(let row=0;row<3;row++){
  const poses=new Set<string>();
  for(let f=0;f<16;f++){
   const cel=Buffer.concat(Array.from({length:size},(_,y)=>{const a=(row*size+y)*info.width+f*size;return data.subarray(a,a+size)}));
   assert.ok(cel.filter(n=>!!n).length>4800);
   poses.add(cel.toString('base64'));
   if(!f)masks.add(cel.toString('base64'));
  }
  assert.ok(poses.size>=6);
 }
 assert.equal(masks.size,3);
 // The bottom strip must be the blonde spirit.
 const rgba=await sharp('public/pixel/field/sages.webp').ensureAlpha().raw().toBuffer();
 let gold=0;
 for(let y=420;y<500;y++)for(let x=44;x<156;x++){
  const a=(info.width*y+x)*4;
  if(rgba[a]>210&&rgba[a+1]>150&&rgba[a+2]<150)gold++;
 }
 assert.ok(gold>480,'Mah Mah needs her gold hair and crown');
});

test('recover dropped and truncated replies only for repeatable operations and stop on departure',async()=>{
 const nop=async()=>{};
 for(const op of ['join','apply']){
  let n=0;
  const result=await exchange(async()=>{
   n++;if(n===1)throw Error('offline');return new Response(n===2?'{':'{"version":4}');
  },{op,nonce:'stable'},undefined,nop);
  assert.equal(n,3);assert.deepEqual(result,{version:4});
 }
 for(const op of ['create','apply',undefined]){
  let n=0;
  await assert.rejects(exchange(async()=>{n++;throw Error('offline')},{op},undefined,nop));
  assert.equal(n,1);
 }
 let n=0;
 await assert.rejects(exchange(async()=>{n++;return new Response('{"error":"Move changed"}',{status:409})},{op:'join'},undefined,nop),/Move changed/);
 assert.equal(n,1);
 let live=true;
 await exchange(async()=>{n++;return new Response('',{status:503})},{op:'apply',nonce:'valid'},()=>live,async()=>{live=false});
 assert.equal(n,2);
});
