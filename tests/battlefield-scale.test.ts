import test from 'node:test';
import assert from 'node:assert/strict';
import {battlefieldModelSize,FOCUS_HEX_PIXELS,fitEffect,ACTION_HEX_PIXELS,focusViewSize,surfacePoint,TILE_STEP_X} from '../lib/battlefield-geometry.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {planningCamera} from '../lib/planning-camera-v16.ts';
import {CLOSE_SCALE,frameExchange} from '../lib/tactical-camera.ts';

test('body classes stay distinct in open ground, side by side and in a packed formation',()=>{
  for(const hero of PLAYABLE_CHAMPIONS)assert.ok(battlefieldModelSize(hero.body)>0,hero.name);
  for(const factor of [1,.87,.83,.754,.69]){
    for(const staggered of [true,false]){
      for(const row of [['small','middle','large'],['lesser','standard','greater']] as const){
        const [small,middle,large]=row.map(key=>battlefieldModelSize(key,factor,staggered));
        assert.ok(middle>=small*1.14 && large>=middle*1.14);
        assert.ok(small>=(row[0]==='small'?120:106),'crowded actors must stay readable');
        if(staggered)assert.ok(large*.83<TILE_STEP_X-16,'space for a neighbouring silhouette');
      }
    }
  }
  for(const [a,b,c] of [['small','middle','large'],['lesser','standard','greater']] as const){
    assert.ok(battlefieldModelSize(c,.69,true)>battlefieldModelSize(b));
    assert.ok(battlefieldModelSize(b,.69,true)>battlefieldModelSize(a));
  }
});

test('desktop planning enlarges local hexes but still frames a full lane and staggered party',()=>{
  const viewport={width:1128,height:660},origin={q:-3,r:0};
  for(const [name,positions] of [
    ['near',[[0,0]]],
    ['lane',[[3,0]]],
    ['party',[[3,0],[-3,1],[-2,-1],[-4,2],[-2,-2],[-4,3],[-1,-3],[-5,4]]],
  ] as const){
    const units=[origin,...positions.map(([q,r])=>({q,r}))];
    const cells=units.map(p=>({...p,height:p.r===-3?1:0}));
    const frame=planningCamera({viewport,origin,legalTargets:[{q:-6,r:0}],cells,contextTargets:units,frameEncounter:true,close:true});
    const view=focusViewSize(viewport,frame.scale);
    const pixels=TILE_STEP_X*viewport.width/view.width;
    assert.ok(pixels>=(name==='near'?220:name==='lane'?155:120),name+' hex width '+pixels);
    if(name==='party'){
      const guided=planningCamera({viewport,origin,landing:{q:-1,r:0},legalTargets:[{q:-6,r:0}],cells,contextTargets:units,frameEncounter:true,close:true});
      assert.equal(guided.scale,frame.scale,'a central arrow should not shrink the entire party');
    }
    for(const p of cells){
      const at=surfacePoint(p,p.height);
      assert.ok(Math.abs(frame.center.x-at.x)+104<=view.width/2);
      assert.ok(at.y-180>=frame.center.y-view.height/2 && at.y+50<=frame.center.y+view.height/2);
    }
  }
});

test('a recommended landing near the edge stays on screen without counting it as another fighter',()=>{
  const viewport={width:1128,height:660},origin={q:-1,r:0},landing={q:-2,r:0};
  const contextTargets=[origin,{q:-2,r:1},{q:0,r:-1},{q:2,r:0}];
  const frame=planningCamera({viewport,origin,landing,legalTargets:[landing],cells:[],contextTargets,frameEncounter:true,close:true});
  const view=focusViewSize(viewport,frame.scale);
  assert.ok(FOCUS_HEX_PIXELS/frame.scale>210);
  assert.ok(surfacePoint(landing).x-100>=frame.center.x-view.width/2);
});

test('compact exchanges keep large hexes, with room for a closer manual zoom',()=>{
  const pair=[{x:0,y:0,kind:'fighter'},{x:2*TILE_STEP_X,y:0,kind:'fighter'}] as const;
  const shot=frameExchange({moves:[...pair],casts:[...pair],hits:[],fallback:[]},
    {width:1128,height:660},{left:-1700,right:1700,top:-900,bottom:900});
  assert.ok(FOCUS_HEX_PIXELS/shot.cast.scale>=190);
  assert.ok(FOCUS_HEX_PIXELS/CLOSE_SCALE>=275);
  const aim=fitEffect([...pair],{width:1128,height:660},ACTION_HEX_PIXELS);
  assert.equal(aim.scale,shot.cast.scale);
});
