import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSE_SCALE,frameExchange,wholeBoard,zoomAt,wheelFactor,panBy,zoomRoute,ROUTE_FIT,routeView,type Lens,type Subject} from '../lib/tactical-camera.ts';
import {focusViewSize,TILE_STEP_X,FOCUS_HEX_PIXELS,surfacePoint} from '../lib/battlefield-geometry.ts';
import {planningCamera} from '../lib/planning-camera-v16.ts';

const viewport={width:1092,height:510};
const bounds={left:-1950,right:1950,top:-1310,bottom:1310};
const p={x:850,y:131};
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<.00001,a+' != '+b);
const world=(lens:Lens)=>({x:lens.center.x+(p.x-viewport.width/2)*lens.scale*TILE_STEP_X/FOCUS_HEX_PIXELS,y:lens.center.y+(p.y-viewport.height/2)*lens.scale*TILE_STEP_X/FOCUS_HEX_PIXELS});
test('pointer zoom keeps the same world location through a wheel notch and its inverse',()=>{
 const first={center:{x:12,y:-73},scale:1.6};
 const second=zoomAt(first,wheelFactor(-100,0,510),p,viewport,bounds);
 assert.ok(second.scale<first.scale);
 close(world(second).x,world(first).x);close(world(second).y,world(first).y);
 const out=zoomAt(second,wheelFactor(100,0,510),p,viewport,bounds);
 close(out.scale,first.scale);close(out.center.x,first.center.x);close(out.center.y,first.center.y);
 close(wheelFactor(3,1,510),wheelFactor(48,0,510));
 assert.ok(Number.isFinite(wheelFactor(1e6,2,510)));
});
test('overview fits a non-matching aspect ratio, dragging clamps and zoom is bounded',()=>{
 const full=wholeBoard(bounds,viewport);
 const near=zoomAt(full,.001,p,viewport,bounds);
 assert.equal(near.scale,CLOSE_SCALE);
 const size=focusViewSize(viewport,near.scale);
 const limit=panBy(near,99999,-99999,viewport,bounds);
 close(limit.center.x-size.width/2,bounds.left);close(limit.center.y+size.height/2,bounds.bottom);
 assert.deepEqual(zoomAt(limit,1000,p,viewport,bounds),full);
 assert.deepEqual(panBy(full,1000,1000,viewport,bounds),full);
});
const actor=(x:number,y:number,kind:Subject['kind']='fighter'):Subject=>({x,y,kind});
test('eight allies crossing the arena, simultaneous spells, knockback and labels all fit',()=>{
 const moves=Array.from({length:8},(_,i)=>actor((i-3.5)*435,(-1)**i*783));
 const casts=[actor(-740,441),actor(880,-240),actor(388,174,'ground'),actor(1180,-345,'ground')];
 const hits=[actor(722,-350,'result'),actor(920,266,'result')];
 for(const screen of [viewport,{width:785,height:380},{width:1840,height:874}]){
  const shot=frameExchange({moves,casts,hits,fallback:[]},screen,bounds);
  assert.equal(shot.cast,shot.impact);
  assert.ok(shot.move.scale>shot.cast.scale);
  for(const [lens,points] of [[shot.move,moves],[shot.cast,[...casts,...hits]],[shot.settle,hits]] as const){
   const {width,height}=focusViewSize(screen,lens.scale);
   for(const at of points){
    const y=at.y-lens.center.y,ground=at.kind==='ground';
    assert.ok(Math.abs(at.x-lens.center.x)+(ground?103:159)<=width/2+.001);
    assert.ok(y+92<=height/2+.001);
    assert.ok(y-(ground?92:at.kind==='result'?291:268)>=-height/2-.001);
   }
  }
 }
});
test('compact exchanges stay still, a guard-only turn shows the actors',()=>{
 const pair=[actor(5,50),actor(200,20)];
 const still=frameExchange({moves:pair,casts:pair,hits:[actor(200,20,'result')],fallback:[]},viewport,bounds);
 assert.equal(still.move,still.cast);assert.equal(still.impact,still.settle);
 const quiet=frameExchange({moves:[],casts:[],hits:[],fallback:pair},viewport,bounds);
 assert.deepEqual(quiet.move,quiet.settle);assert.ok(quiet.move.scale<1);
});
test('room paths scale about the cursor, never pan off the chart and return exactly to fit',()=>{
 const point={x:.77,y:.64};
 const next=zoomRoute(ROUTE_FIT,.48,point);
 close(point.x*next.zoom+next.x,point.x);close(point.y*next.zoom+next.y,point.y);
 const edge=routeView(2.5,12,-100);
 assert.deepEqual(edge,{x:0,y:-1.5,zoom:2.5});
 assert.deepEqual(zoomRoute(edge,50,point),ROUTE_FIT);
 assert.equal(zoomRoute(edge,.01,point).zoom,3.25);
});
test('laptop Tower opens with larger tiles while framing both fighters',()=>{
 const start={q:-3,r:0},end={q:3,r:0};
 const screen={width:880,height:471};
 const result=planningCamera({viewport:screen,origin:start,legalTargets:[{q:-6,r:0}],cells:[],contextTargets:[start,end],frameEncounter:true});
 assert.ok(FOCUS_HEX_PIXELS/result.scale>110);
});

test('the opening shot includes the back and front ranks of an eight-player party',()=>{
 const contextTargets=[[-3,0],[-3,1],[-2,-1],[-4,2],[-2,-2],[-4,3],[-1,-3],[-5,4],[3,0]].map(([q,r])=>({q,r}));
 const screen={width:880,height:471};
 const result=planningCamera({viewport:screen,origin:contextTargets[0],legalTargets:[],cells:[],contextTargets,frameEncounter:true});
 const size=focusViewSize(screen,result.scale);
 for(const {q,r} of contextTargets){
  const {x,y}=surfacePoint({q,r});
  assert.ok(Math.abs(x-result.center.x)+150<size.width/2);
  assert.ok(y-285>result.center.y-size.height/2&&y+93<result.center.y+size.height/2);
 }
});
