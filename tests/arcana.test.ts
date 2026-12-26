import {test} from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {MATERIALS,magicRow,fieldAccents} from '../lib/magic-art.ts';
import {actorClock,RELEASE_COLUMN} from '../lib/actor-clock.ts';
import {CAST_ANTICIPATION_MS} from '../lib/feedback-v16.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';

test('magic cells have transparent gutters and distinct, animated flight silhouettes',async()=>{
 const {data,info}=await sharp('public/art/arcana.png').ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
 assert.deepEqual([info.width,info.height],[16*80,MATERIALS.length*3*80]);
 const silhouettes=new Map<string,string>();
 for(const kind of MATERIALS){
  const frames=new Set<string>();
  for(const bank of ['flight','burst','field'] as const){
   const row=magicRow(kind,bank);
   for(let frame=0;frame<16;frame++){
    let ink=0;
    const mask=[];
    for(let y=0;y<80;y++)for(let x=0;x<80;x++){
     const alpha=data[(row*80+y)*info.width+frame*80+x];
     if(x===0||x===79||y===0||y===79)assert.equal(alpha,0,kind+' touches a neighbouring cell');
     if(alpha>128){ink++;mask.push(y*80+x)}
    }
    if(bank==='flight'){
     assert.ok(ink>30,kind);frames.add(mask.join('.'));
     if(frame===0){
      const shape=mask.join('.');
      assert.ok(!silhouettes.has(shape),kind+' shares a silhouette with '+silhouettes.get(shape));
      silhouettes.set(shape,kind);
     }
    }
    if(bank!=='flight'&&frame===6)assert.ok(ink>5,kind+' '+bank);
   }
  }
  assert.ok(frames.size>=4,kind+' flight has no movement');
 }
 assert.equal(silhouettes.size,MATERIALS.length);
 assert.equal(magicRow('bogus','field'),-1);
});

test('one material accent per small patch, and large fields do not tile the same icon',()=>{
 const cells=Array.from({length:25},(_,i)=>({q:i%5,r:Math.floor(i/5)}));
 const small=fieldAccents([{cells:cells.slice(0,4)}]);
 assert.equal(small.size,1);
 const broad=fieldAccents([{cells}]);
 assert.equal(broad.size,5);
 assert.ok(broad.has('2,2'));
 assert.deepEqual(broad,fieldAccents([{cells:[...cells].reverse()}]));
 assert.equal(fieldAccents([]).size,0);
});
test('all five actions use ordered cels with a common projectile release',()=>{
 for(const {id} of PLAYABLE_CHAMPIONS){
  for(const action of ['idle','walk','cast','hit','defeat'] as const){
   const {frames,duration}=actorClock(id,action,CAST_ANTICIPATION_MS);
   assert.equal(frames[0].at,0);
   assert.ok(frames.every(({at},i)=>at<duration&&(!i||at>frames[i-1].at)),id+' '+action);
   if(action==='cast')assert.equal(frames[RELEASE_COLUMN].at,CAST_ANTICIPATION_MS);
  }
 }
});
