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
export function frame(v:Viewport,bounds:ReturnType<typeof rectOf>,limit=1.6):Camera{
 const margin=v.w<730?0:Math.min(149,v.w*.15);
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
 const cast=events.some(e=>e.kind==='cast');
 const durations:[Beat['phase'],number][]=[
  ['move',maxStep?Math.min(980,360+maxStep*118):0],['cast',cast?windup+flight:420],
  ['impact',events.some(e=>e.kind==='defeat')?960:775],['field',events.some(e=>e.phase==='field'&&e.kind!=='field')?465:210]];
 for(const [phase,duration] of durations){
  if(ms<duration)return {phase,offset:ms,duration,flight:phase==='cast'?clamp((ms-windup)/flight):phase==='move'?0:1};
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
// Both legs use the same normalized clock as the resolver. A bolt stopped
// before its corner cannot travel through the corner during playback.
export function flightPoint(g:Geometry,e:Beat,t:number):Point{
 const at=Math.max(.001,e.time??1),p=clamp(t,0,at),from=g.place(e.from??e.to);
 const dest=g.place(e.to),via=e.via&&g.place(e.via);
 const dst=via&&at>.5?p<.5?lerp(from,via,p*2):lerp(via,dest,(p-.5)/(at-.5)):lerp(from,dest,p/at);
 // Fly clear of elevated tiles, even when the shooter starts down a ledge.
 const rise=Math.min(36,dist(e.from??e.to,e.to)*7);
 return {x:dst.x,y:dst.y-7-Math.sin(Math.PI*p/at)*rise};
}
export function keyboardStep(points:Tile[],origin:Hex,dx:number,dy:number){
 const a=world(origin);
 return points.filter(p=>!same(p,origin)).map(p=>{
  const q=world(p),x=q.x-a.x,y=q.y-a.y,along=dx*x+dy*y;
  return {p,score:along>0?Math.hypot(x,y)+Math.abs(dy*x-dx*y):Infinity};
 }).filter(t=>Number.isFinite(t.score)).sort((a,b)=>a.score-b.score)[0]?.p;
}
