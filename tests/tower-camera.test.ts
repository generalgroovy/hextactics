import assert from 'node:assert/strict';
import test from 'node:test';
import {planningCamera} from '../lib/planning-camera-v16.ts';
import {TILE_STEP_X,focusViewSize,surfacePoint} from '../lib/battlefield-geometry.ts';

test('compact Tower planning keeps both parties on screen without fitting the whole arena',()=>{
 const origin={q:0,r:0},foe={q:7,r:0},viewport={width:532,height:294};
 const contextTargets=[origin,foe,{q:1,r:1},{q:6,r:-1}];
 const input={viewport,origin,legalTargets:[{q:-2,r:0},{q:1,r:1}],cells:contextTargets,contextTargets};
 const frame=planningCamera({...input,frameEncounter:true});
 const size=focusViewSize(viewport,frame.scale);
 for(const point of contextTargets){
  const at=surfacePoint(point);
  assert.ok(Math.abs(frame.center.x-at.x)<size.width/2);
  assert.ok(Math.abs(frame.center.y-at.y)<size.height/2);
 }
 assert.ok(TILE_STEP_X*viewport.width/size.width>=42);
 const offscreen={q:13,r:0};
 assert.deepEqual(planningCamera({...input,frameEncounter:true,contextTargets:[...contextTargets,offscreen]}),frame);
 assert.deepEqual(planningCamera({...input,frameEncounter:false}),planningCamera(input));
});

test('a lopsided movement range leaves the opponent fully visible on a laptop',()=>{
 const viewport={width:760,height:574},origin={q:-3,r:0},foe={q:3,r:0};
 const frame=planningCamera({viewport,origin,legalTargets:[{q:-7,r:0}],cells:[],contextTargets:[origin,foe],frameEncounter:true});
 const size=focusViewSize(viewport,frame.scale);
 assert.ok(TILE_STEP_X*viewport.width/size.width>=94);
 for(const actor of [origin,foe])assert.ok(Math.abs(frame.center.x-surfacePoint(actor).x)+150<=size.width/2);
});
