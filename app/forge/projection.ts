import {dist,key,same,type Battle,type Beat,type Hex,type Tile} from '../../lib/forge/model.ts';
export type Point={x:number;y:number};
export type Camera=Point&{scale:number};
export type Viewport={w:number;h:number};
export const width=96,height=98,lift=13;
export const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const ease=(t:number)=>t*t*(3-2*t);
export const lerp=(a:Point,b:Point,t:number)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
const offsets=[[0,-.5],[.5,-.25],[.5,.25],[0,.5],[-.5,.25],[-.5,-.25]];
export const corners=offsets.map(([x,y])=>({x:x*width,y:y*height}));
export function world(h:Hex,z=0):Point{return {x:width*(h.q+h.r/2),y:height*.75*h.r-z*lift}}
export function rectOf(points:Point[]){
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const left=Math.min(...xs)-width*.54,right=Math.max(...xs)+width*.54;
 const top=Math.min(...ys)-height*.64,bottom=Math.max(...ys)+height*.67;
 return {left,right,top,bottom,w:right-left,h:bottom-top,x:(left+right)/2,y:(top+bottom)/2};
}
export function geometry(b:Battle){
 const tiles=[...b.tiles].sort((a,b)=>a.r-b.r||a.q-b.q);
 const cells=new Map(tiles.map(t=>[key(t),t]));
 const place=(h:Hex)=>world(h,cells.get(key(h))?.height);
 const points=tiles.map(t=>({...place(t),tile:t}));
 const bounds=rectOf(points);
 // Draw and pick in the same order. Vertical faces are never valid targets.
 function hit(p:Point):Tile|undefined{
  for(let i=points.length-1;i>=0;i--){
   const {x,y,tile}=points[i],dx=Math.abs(x-p.x)/width,dy=Math.abs(y-p.y)/height;
   if(dx<=.5&&dy+.5*dx<=.5)return tile;
  }
 }
 return {cells,points,place,bounds,hit};
}
export type Geometry=ReturnType<typeof geometry>;
// A remote draft includes a fresh JSON copy of the same battle. Redrawing
// a route should not discard a half-finished terrain fade or restart loaders.
export function sameScene(a:Battle,b:Battle){
 if(a.seed!==b.seed||a.title!==b.title||a.floor!==b.floor||a.theme!==b.theme||a.round!==b.round||
    a.tiles.length!==b.tiles.length||a.units.length!==b.units.length)return false;
 return a.units.every((u,i)=>u.hero===b.units[i].hero&&u.creature===b.units[i].creature)&&
  a.tiles.every((t,i)=>{
   const v=b.tiles[i];
   return t===v||same(t,v)&&t.ground===v.ground&&t.height===v.height&&t.rune===v.rune&&
    t.ttl===v.ttl&&t.field?.join()===v.field?.join();
  });
}
export function frame(v:Viewport,bounds:ReturnType<typeof rectOf>,limit=1.6):Camera{
 const margin=Math.min(149,v.w*.15);
 return {x:bounds.x,y:bounds.y,scale:Math.min((v.w-2*margin)/bounds.w,v.h/bounds.h,limit)};
}
export function panClamp(cam:Camera,g:Geometry,v:Viewport){
 const x=Math.max(0,g.bounds.w/2-(v.w*.29)/cam.scale);
 const y=Math.max(0,g.bounds.h/2-(v.h*.38)/cam.scale);
 return {...cam,x:g.bounds.x+clamp(cam.x-g.bounds.x,-x,x),y:g.bounds.y+clamp(cam.y-g.bounds.y,-y,y)};
}
export function viewToWorld(cam:Camera,p:Point,v:Viewport){
 return {x:(p.x-v.w/2)/cam.scale+cam.x,y:(p.y-v.h/2)/cam.scale+cam.y};
}
export function zoomAt(camera:Camera,p:Point,v:Viewport,scale:number):Camera{
 const a=viewToWorld(camera,p,v);
 return {x:a.x-(p.x-v.w/2)/scale,y:a.y-(p.y-v.h/2)/scale,scale};
}
/** A point under the cursor depends on world units per pixel. Interpolate
 * that value so the same hex stays under the cursor throughout the zoom. */
export function cameraAt(from:Camera,to:Camera,fraction:number,wheel=false):Camera{
 if(fraction<=0)return from;
 if(fraction>=1)return to;
 const t=wheel?1-(1-fraction)**3:ease(fraction);
 return {...lerp(from,to,t),scale:1/mix(1/from.scale,1/to.scale,t)};
}

/** Round the turn inside the hex. The approach and exit are tangent to
 * the original route. Elevation is already included in the projected points. */
export function stride(points:Point[],edge:number,fraction:number):Point{
 const radius=.19;
 const i=fraction<radius?edge:edge+1;
 const d=edge+fraction-i;
 if(i===0||i>=points.length-1||Math.abs(d)>=radius)return lerp(points[edge],points[edge+1],fraction);
 const a=points[i],t=(d+radius)/(2*radius);
 const entry=lerp(a,points[i-1],radius),exit=lerp(a,points[i+1],radius);
 return lerp(lerp(entry,a,t),lerp(a,exit,t),t);
}
export const windup=330,flight=1040;
export type Time={phase:Beat['phase'];offset:number;duration:number;flight:number};
export function timeline(events:Beat[],ms:number):Time|undefined {
 const maxStep=Math.max(0,...events.filter(e=>e.phase==='move').map(e=>e.path?.length??1));
 // Intercepted shots are over at their actual contact time. Do not
 // freeze all the casters until an imaginary bolt reaches the far edge.
 const shots=events.filter(e=>e.kind==='cast');
 const last=shots.length?Math.max(.16,...shots.map(e=>e.time??1)):0;
 const durations:[Beat['phase'],number][]=[
  ['move',maxStep?Math.min(980,360+maxStep*118):0],['cast',last?windup+last*flight:420],
  ['impact',events.some(e=>e.kind==='defeat')?960:775],['field',events.some(e=>e.kind==='rally')?800:events.some(e=>e.phase==='field'&&e.kind!=='field')?465:210]];
 for(const [phase,duration] of durations){
  if(ms<duration)return {phase,offset:ms,duration,flight:phase==='cast'?clamp((ms-windup)/flight):phase==='move'?0:phase==='impact'?last:1};
  ms-=duration;
 }
}
export function focus(g:Geometry,v:Viewport,events:Beat[]){
 const fit=frame(v,g.bounds);
 const points=events.flatMap(e=>e.phase==='field'?[]:[e.from,e.to,e.via,...(e.path??[]),...(e.area??[])])
 .filter((p):p is Hex=>!!p).map(g.place);
 if(!points.length)return fit;
 const target=frame(v,rectOf(points),fit.scale*1.35);
 if(target.scale<=fit.scale)return fit;
 return target;
}
// Both the wind-up and bolt use the same hand position. The original
// path and resolver times still determine the turn and the meeting point.
export function flightPath(g:Geometry,e:Beat,contact?:Point){
 const at=Math.max(.001,e.time??1),from=g.place(e.from??e.to);
 const dest=contact??g.place(e.to),via=e.via&&at>.5?g.place(e.via):undefined;
 const aim=via??dest,dx=aim.x-from.x,dy=aim.y-from.y;
 const span=Math.hypot(dx,dy),reach=Math.min(21,span*.24);
 const hand={x:from.x+(span?dx/span*reach:0),y:from.y-10+(span?dy/span*reach*.51:0)};
 const rise=Math.min(36,dist(e.from??e.to,e.to)*7);
 const start={x:hand.x,y:hand.y+7};
 // Round the bend over a short window, retaining the exact relay point.
 // The tangent is shared on both sides, including unequal leg lengths.
 const width=via?Math.min(.075,(at-.5)*.4):0;
 const incoming=via?{x:(via.x-start.x)*2,y:(via.y-start.y)*2}:undefined;
 const outgoing=via?{x:(dest.x-via.x)/(at-.5),y:(dest.y-via.y)/(at-.5)}:undefined;
 return (t:number)=>{
  const p=clamp(t,0,at);
  if(!p)return hand;
  if(p>=at)return {x:dest.x,y:dest.y-7};
  const dst=via?p<.5?lerp(start,via,p*2):lerp(via,dest,(p-.5)/(at-.5)):lerp(start,dest,p/at);
  const d=Math.abs(p-.5);
  if(incoming&&outgoing&&d<width){
   const f=.5*d*(1-d/width)**2;
   dst.x+=f*(incoming.x-outgoing.x);
   dst.y+=f*(incoming.y-outgoing.y);
  }
  dst.y-=7+Math.sin(Math.PI*p/at)*rise;
  return dst;
 };
}
export function flightPoint(g:Geometry,e:Beat,t:number):Point{return flightPath(g,e)(t)}

/** A collision between hex centres has two valid positions. The flashes meet
 * in the air where the bolts cross, then settle on the affected tile. */
export function meeting(g:Geometry,clash:Beat,events:Beat[]){
 const a=events.find(e=>e.kind==='cast'&&e.actor===clash.actor);
 const b=events.find(e=>e.kind==='cast'&&e.actor===clash.target);
 if(!a||!b)return g.place(clash.to);
 return world(lerpHex(a.to,b.to),g.cells.get(key(clash.to))?.height);
}
function lerpHex(a:Hex,b:Hex){return {q:(a.q+b.q)/2,r:(a.r+b.r)/2}}

/** Breathing space for an actor's anticipation and recoil. A displacement
 * of the pose never moves the feet marker, life bar or targeting point. */
export function impulse(t:number,attack:number,settle:number){
 if(t<=0||t>=settle)return 0;
 return t<attack?ease(t/attack):1-ease((t-attack)/(settle-attack));
}
export function keyboardStep(points:Tile[],origin:Hex,dx:number,dy:number){
 const a=world(origin);
 return points.filter(p=>!same(p,origin)).map(p=>{
  const q=world(p),x=q.x-a.x,y=q.y-a.y,along=dx*x+dy*y;
  return {p,score:along>0?Math.hypot(x,y)+Math.abs(dy*x-dx*y):Infinity};
 }).filter(t=>Number.isFinite(t.score)).sort((a,b)=>a.score-b.score)[0]?.p;
}
