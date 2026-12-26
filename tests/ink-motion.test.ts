import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';
import {ACTOR_COLUMNS,RELEASE_COLUMN,actorClock} from '../lib/actor-clock.ts';
import {CAST_ANTICIPATION_MS} from '../lib/feedback-v16.ts';

const atlas=(id:string)=>readFileSync(new URL('../public/pixel/pocket/'+id+'.png',import.meta.url));
test('every actor uses the live 16-frame format, including Tower portraits',()=>{
 assert.equal(ACTOR_COLUMNS,16);
 for(const [actors,rows] of [[PLAYABLE_CHAMPIONS,11],[CREATURES,5]] as const){
  for(const {id} of actors){
   const png=atlas(id);
   assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[100*ACTOR_COLUMNS,100*rows],id);
  }
 }
 for(const name of ['tower-field','handheld','champion-frames']){
  const css=readFileSync(new URL('../app/components/'+name+'.css',import.meta.url),'utf8');
  assert.doesNotMatch(css,/\b600%\s+(?:1100|500)%/,name);
 }
 const fx=atlas('sorcery');
 assert.deepEqual([fx.readUInt32BE(16),fx.readUInt32BE(20)],[80*ACTOR_COLUMNS,80*26]);
});

test('each champion silhouette is distinct even without colour and each has a different casting sequence',async()=>{
 const idle=new Set<string>(),casts=new Set<string>();
 for(const {id} of PLAYABLE_CHAMPIONS){
  const mask=await sharp(atlas(id)).ensureAlpha().extractChannel(3).raw().toBuffer();
  const stride=ACTOR_COLUMNS*100;
  const front=Buffer.concat(Array.from({length:100},(_,y)=>mask.subarray(y*stride,y*stride+100))).toString('base64');
  const cast=mask.subarray(300*stride,400*stride).toString('base64');
  assert.ok(!idle.has(front)&&!casts.has(cast),id);
  idle.add(front);
  casts.add(cast);
 }
});

test('16 beats play in order and cast release follows combat speed',()=>{
 for(const {id} of PLAYABLE_CHAMPIONS){
  for(const action of ['walk','hit','defeat','idle','cast'] as const){
   for(const release of [CAST_ANTICIPATION_MS,400]){
    const {frames,duration}=actorClock(id,action,release);
    assert.equal(frames.length,ACTOR_COLUMNS);
    assert.equal(frames[0].at,0);
    assert.equal(frames[ACTOR_COLUMNS-1].position,100);
    assert.ok(frames.every(({at},i)=>at<duration&&(!i||at>frames[i-1].at)),id+' '+action);
    if(action==='cast')assert.equal(frames[RELEASE_COLUMN].at,release,id);
   }
  }
 }
});
