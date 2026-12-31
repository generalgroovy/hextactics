import assert from 'node:assert/strict';
import test from 'node:test';
import {battle,doors} from '../lib/forge/world.ts';
import {heroes} from '../lib/forge/content.ts';
import {resolve} from '../lib/forge/engine.ts';
import {key,type Beat,type Hex,type Tile} from '../lib/forge/model.ts';
import {cameraAt,flightPath,flightPoint,impulse,meeting,windup,flight,focus,frame,geometry,keyboardStep,panClamp,stride,timeline,viewToWorld,world,zoomAt} from '../app/forge/projection.ts';

const party=Object.values(heroes).slice(0,8).map((hero,seat)=>({seat,hero:hero.id,allies:[],kit:hero.kit,perks:[]}));
const v={w:1366,h:572};
const cell=(q:number,r:number):Hex=>({q,r});

test('All seats and elevated tiles on every battle floor are selectable on their visible surface',()=>{
 const themes=new Set();
 for(let n=1;n<=9;n++)for(const d of doors('FIRE',n)){
  if(d.kind==='camp')continue;
  const b=battle('FIRE',d,party);
  themes.add(b.theme);
  const g=geometry(b);
  const cam=frame(v,g.bounds);
  for(const t of b.tiles){
   const p=g.place(t),dx=(p.x-cam.x)*cam.scale,dy=(p.y-cam.y)*cam.scale;
   assert.ok(Math.abs(dx)+48*cam.scale<=v.w/2-140&&Math.abs(dy)+49*cam.scale<=v.h/2,'clipped '+key(t));
   const picked=g.hit(viewToWorld(cam,{x:v.w/2+dx,y:v.h/2+dy},v));
   assert.ok(picked&&key(picked)===key(t));
  }
  for(const u of b.units)assert.equal(key(g.hit(g.place(u))!),key(u));
 }
 assert.ok(themes.size>=7);
});
test('Zoom preserves the world position under the cursor. A runaway drag cannot lose the island.',()=>{
 const g=geometry(battle('FIRE',doors('FIRE',9)[0],party));
 const cam=frame(v,g.bounds),p={x:v.w*.6,y:v.h*.4};
 const before=viewToWorld(cam,p,v),after=viewToWorld(zoomAt(cam,p,v,cam.scale*2),p,v);
 assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<1e-8);
 const clamped=panClamp({x:1e6,y:-1e6,scale:2},g,v);
 assert.ok(clamped.x<g.bounds.right&&clamped.y>g.bounds.top);
});
test('Arrow keys step to the nearest visible neighbor in the chosen direction',()=>{
 const tiles:Tile[]=[cell(-1,0),cell(0,0),cell(1,0),cell(1,-1),cell(-1,1)].map(h=>({...h,height:0,ground:'grass'}));
 assert.equal(key(keyboardStep(tiles,cell(0,0),1,0)!),key(cell(1,0)));
 assert.equal(key(keyboardStep(tiles,cell(0,0),0,-1)!),key(cell(1,-1)));
 assert.equal(keyboardStep(tiles,cell(-1,0),-1,0),undefined);
});
test('Zoom keeps the pointer anchored on every intermediate frame, including a reverse wheel tick',()=>{
 const origin={x:171,y:94},a={x:18,y:-29,scale:.82},b=zoomAt(a,origin,v,1.94);
 const spot=viewToWorld(a,origin,v);
 for(const [from,to] of [[a,b],[cameraAt(a,b,.42,true),a]]){
  for(let i=0;i<=30;i++){
   const cam=cameraAt(from,to,i/30,true),p=viewToWorld(cam,origin,v);
   assert.ok(Math.hypot(p.x-spot.x,p.y-spot.y)<1e-8);
   assert.ok(cam.scale>=Math.min(from.scale,to.scale)&&cam.scale<=Math.max(from.scale,to.scale));
  }
 }
 assert.equal(cameraAt(b,a,1.1),a);
 assert.equal(cameraAt(a,b,0),a);
 assert.ok(cameraAt(a,b,.02).scale-a.scale<.002);
});
test('The walk stays inside the corner hex, rounds a change of elevation and plants both endpoints',()=>{
 const pts=[world(cell(-1,0)),world(cell(0,0),1),world(cell(0,1),2)];
 assert.deepEqual(stride(pts,0,0),pts[0]);
 assert.deepEqual(stride(pts,1,1),pts[2]);
 const center=stride(pts,0,1),approach=stride(pts,0,.999),exit=stride(pts,1,.001);
 assert.deepEqual(center,stride(pts,1,0));
 assert.ok(Math.hypot(center.x,center.y+13)<10);
 assert.ok(Math.hypot(2*center.x-approach.x-exit.x,2*center.y-approach.y-exit.y)<.001);
});
test('Animation clocks match a frontal Steam collision and retain the whole trajectory',()=>{
 const b=battle('FIRE',doors('FIRE',4)[1],party.slice(0,1));
 b.units=b.units.slice(0,2);
 Object.assign(b.units[0],{...cell(-2,0),spells:['jet']});
 Object.assign(b.units[1],{...cell(2,0),spells:['ember']});
 for(const t of b.tiles)if(Math.abs(t.r)<=1&&Math.abs(t.q)<=3)Object.assign(t,{ground:'grass',height:0});
 const g=geometry(b),{events}=resolve(b,[
  {unit:b.units[0].id,action:'cast',spell:'jet',aim:cell(2,0)},
  {unit:b.units[1].id,action:'cast',spell:'ember',aim:cell(-2,0)}
 ]);
 const collision=events.find(e=>e.kind==='clash')!;
 assert.equal(collision.text,'Steam');
 const bolts=events.filter(e=>e.kind==='cast');
 assert.equal(bolts.length,2);
 const t=collision.time!;
 assert.ok(t>0&&t<1);
 assert.deepEqual(flightPoint(g,bolts[0],t),flightPoint(g,bolts[1],t));
 const cam=focus(g,v,events);
 for(const bolt of bolts){
  const p=flightPoint(g,bolt,0);
  assert.ok(Math.abs(p.x-cam.x)*cam.scale<v.w/2-140);
 }
 assert.equal(timeline(events,0)?.phase,'cast');
 const touch=windup+t*flight;
 assert.equal(timeline(events,touch-.1)?.phase,'cast');
 assert.equal(timeline(events,touch)?.phase,'impact');
 assert.equal(timeline(events,touch)?.flight,t);
 assert.equal(timeline(events,touch+800)?.phase,'field');
 const mixed=[...events,{...bolts[0],time:1}];
 assert.equal(timeline(mixed,touch)?.phase,'cast');
 assert.equal(timeline(mixed,windup+flight)?.phase,'impact');
 assert.equal(timeline(events,4000),undefined);
});
test('A bent bolt intercepted before its corner never travels to that corner',()=>{
 const g=geometry(battle('FIRE',doors('FIRE',4)[1],party));
 const e:Beat={phase:'cast',kind:'cast',from:cell(-2,0),via:cell(2,0),to:cell(0,0),time:.25};
 for(const t of [0,.1,.2,.26,.5,.75,1])assert.ok(flightPoint(g,e,t).x<=0);
 const full={...e,to:cell(0,1),time:1};
 assert.equal(flightPoint(g,full,.5).x,world(full.via!).x);
});
test('The release hand, smooth relay corner and fractional interception stay on one path',()=>{
 const g=geometry(battle('FIRE',doors('FIRE',4)[1],party));
 const shot:Beat={phase:'cast',kind:'cast',actor:'a',from:cell(-3,0),via:cell(0,0),to:cell(0,2)};
 const path=flightPath(g,shot),start=g.place(shot.from!),h=path(0);
 assert.ok(h.x>start.x&&h.y<start.y);
 const a=path(.49999),b=path(.5),c=path(.50001);
 assert.ok(Math.hypot(a.x+c.x-2*b.x,a.y+c.y-2*b.y)<.00001);
 const first={...shot,to:cell(.17,.19),time:.61};
 const other={...shot,actor:'b',from:cell(2,0),to:cell(.12,.22),time:.61,via:undefined};
 const clash:Beat={phase:'impact',kind:'clash',actor:'a',target:'b',to:cell(0,0),time:.61};
 const contact=meeting(g,clash,[first,other,clash]);
 assert.deepEqual(flightPath(g,first,contact)(.61),flightPath(g,other,contact)(.61));
 assert.deepEqual(flightPath(g,first,contact)(1),{x:contact.x,y:contact.y-7});
 assert.deepEqual([-1,0,60,265,280].map(t=>impulse(t,60,265)),[0,0,1,0,0]);
});
test('Long paths animate before the spell launch, even with no casts',()=>{
 const e:Beat={phase:'move',kind:'move',from:cell(-2,0),to:cell(0,0),path:[cell(-1,0),cell(0,0)]};
 const t=timeline([e],0)!;
 assert.equal(t.phase,'move');
 assert.equal(timeline([e],t.duration)?.phase,'cast');
});
