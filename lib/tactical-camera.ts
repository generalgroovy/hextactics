import {clampCamera,focusViewSize,TILE_STEP_X,FOCUS_HEX_PIXELS,ACTION_HEX_PIXELS,type BattlefieldBounds as Bounds,type ScreenPoint as Point,type ViewSize} from './battlefield-geometry.ts';

export type Lens={center:Point;scale:number};
export const CLOSE_SCALE=FOCUS_HEX_PIXELS/288;
const ACTION_SCALE=FOCUS_HEX_PIXELS/ACTION_HEX_PIXELS;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi));
export function wheelFactor(delta:number,mode:number,height:number){
 const pixels=delta*(mode===1?16:mode===2?height:1);
 return Math.exp(clamp(pixels,-185,185)*.0019);
}
export function wholeBoard(bounds:Bounds,viewport:ViewSize):Lens{
 const base=focusViewSize(viewport);
 return {center:{x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2},
  scale:Math.max((bounds.right-bounds.left)/base.width,(bounds.bottom-bounds.top)/base.height)};
}
/** Units per screen pixel decrease as we approach the board. Preserve the world point
 * under the cursor, except on axes where that would expose space outside the map. */
export function zoomAt(lens:Lens,factor:number,pointer:Point,viewport:ViewSize,bounds:Bounds,min=CLOSE_SCALE,max=wholeBoard(bounds,viewport).scale):Lens{
 const scale=clamp(lens.scale*factor,Math.min(min,max),max);
 const shift=(lens.scale-scale)*TILE_STEP_X/FOCUS_HEX_PIXELS;
 const center={x:lens.center.x+(pointer.x-viewport.width/2)*shift,y:lens.center.y+(pointer.y-viewport.height/2)*shift};
 return {center:clampCamera(center,bounds,focusViewSize(viewport,scale)),scale};
}
export function panBy(lens:Lens,dx:number,dy:number,viewport:ViewSize,bounds:Bounds):Lens{
 const ratio=lens.scale*TILE_STEP_X/FOCUS_HEX_PIXELS;
 return {...lens,center:clampCamera({x:lens.center.x-dx*ratio,y:lens.center.y-dy*ratio},bounds,focusViewSize(viewport,lens.scale))};
}

export type Subject=Point & {kind:'fighter'|'ground'|'result'};
type Scene={moves:Subject[];casts:Subject[];hits:Subject[];fallback:Subject[]};
function frame(subjects:Subject[],viewport:ViewSize,bounds:Bounds):Lens{
 const full=wholeBoard(bounds,viewport);
 if(!subjects.length)return full;
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,caption=false;
 for(const {x,y,kind} of subjects){
  const half=kind==='ground'?103:159;
  left=Math.min(left,x-half);right=Math.max(right,x+half);
  top=Math.min(top,y-(kind==='ground'?92:kind==='result'?291:268));
  bottom=Math.max(bottom,y+92);
  caption ||= kind==='result';
 }
 // Floating damage and status text has a minimum screen size at long distances.
 const padX=Math.min(viewport.width*.12,caption?41:14),padY=Math.min(viewport.height*.12,caption?25:10);
 const base=focusViewSize({width:viewport.width-padX*2,height:viewport.height-padY*2});
 const scale=Math.min(full.scale,Math.max(ACTION_SCALE,(right-left)/base.width,(bottom-top)/base.height));
 const center=clampCamera({x:(left+right)/2,y:(top+bottom)/2},bounds,focusViewSize(viewport,scale));
 return {center,scale};
}
/** Prefer a single steady composition whenever it costs little detail.
 * All simultaneous events in a phase share a shot, including remote allies. */
export function frameExchange({moves,casts,hits,fallback}:Scene,viewport:ViewSize,bounds:Bounds){
 const fit=(subjects:Subject[])=>frame(subjects,viewport,bounds);
 const action=[...casts,...hits],all=[...moves,...action];
 const wide=fit(all.length?all:fallback);
 const volley=action.length?fit(action):wide;
 const motion=moves.length?fit(moves):volley;
 const hit=hits.length?fit(hits):volley;
 const move=wide.scale<=motion.scale*1.14?wide:motion;
 const cast=wide.scale<=volley.scale*1.12?wide:volley;
 // The impact starts at the end of the projectile flight. Hold that frame through
 // contact, following only the people affected when results warrant a closer view.
 // Avoid a cut to an extreme close-up on a single damage label. At most
 // a third closer than the flight shot, with the new centre clamped at that size.
 const scale=Math.max(hit.scale,cast.scale*.76);
 const settle=cast.scale<=hit.scale*1.23||cast.scale<1.17?cast:
  {scale,center:clampCamera(hit.center,bounds,focusViewSize(viewport,scale))};
 return {move,cast,impact:cast,settle};
}

export type RouteView={zoom:number;x:number;y:number};
export const ROUTE_FIT:RouteView={zoom:1,x:0,y:0};
export function routeView(zoom:number,x:number,y:number):RouteView{
 return {zoom,x:clamp(x,1-zoom,0),y:clamp(y,1-zoom,0)};
}
/** Fractional chart coordinates keep the view stable on window resize. */
export function zoomRoute(view:RouteView,factor:number,pointer:Point):RouteView{
 const zoom=clamp(view.zoom/factor,1,3.25);
 const project=(at:number,offset:number)=>at-(at-offset)*zoom/view.zoom;
 return routeView(zoom,project(pointer.x,view.x),project(pointer.y,view.y));
}
