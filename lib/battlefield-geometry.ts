/** Shared screen geometry. Atlas artwork remains 192px; only its ground grows. */
export type HexPoint = {q:number;r:number};
export type ScreenPoint = {x:number;y:number};
export type ViewSize = {width:number;height:number};
export type BattlefieldBounds = {left:number;right:number;top:number;bottom:number};
// The art stays in atlas units. This is the physical pitch used by ground,
// elevation, wall faces, targeting, projectile intersections and unit spacing.
export const TILE_SCALE = 2.5;
export const TILE_HALF_WIDTH = 44*TILE_SCALE;
export const TILE_HALF_HEIGHT = 30*TILE_SCALE;
export const TILE_STEP_X = TILE_HALF_WIDTH*2;
export const TILE_STEP_Y = TILE_HALF_HEIGHT*1.5;
export const ELEVATION_STEP = 24*TILE_SCALE;
export const SPRITE_SIZE = 192;
export const SPRITE_FOOT = {x:64,y:104};
export const FOCUS_HEX_PIXELS = 120;
export const ACTION_HEX_PIXELS = 196;

// A combat frame includes transparent room for weapons and follow-through.
// At rest the painted silhouettes span about 2/3, 4/5 and one hex respectively.
// Apply crowding to the whole frame so the feet stay on the same baseline.
const MODEL_SIZE = {
  small:154, middle:186, large:218,
  lesser:136, standard:162, greater:190,
} as const;
export type ModelSize = keyof typeof MODEL_SIZE;
export function battlefieldModelSize(body:ModelSize,formationFactor=1,staggered=false):number {
  // No more than 1/8 compression. Even a surrounded heavy stays bigger
  // than an isolated middleweight, and the same holds for creature ranks.
  const scale=staggered ? .875 : Math.max(.875, .6+.4*formationFactor);
  return Math.round(MODEL_SIZE[body]*scale);
}

export function groundPoint(point:HexPoint):ScreenPoint {
  return {x:450+TILE_STEP_X*(point.q+point.r/2),y:318+TILE_STEP_Y*point.r};
}
export function surfacePoint(point:HexPoint,height=0):ScreenPoint {
  const at=groundPoint(point);
  return {x:at.x,y:at.y-height*ELEVATION_STEP};
}
export function battlefieldBounds(cells:(HexPoint&{height?:number})[]):BattlefieldBounds {
  const terrain=cells.length?cells:[{q:0,r:0}];
  const points=terrain.map(cell=>surfacePoint(cell,cell.height));
  // Include overhanging weapons, names and the plate below an outer-ring champion.
  return {left:Math.min(...points.map(at=>at.x))-TILE_HALF_WIDTH-78,right:Math.max(...points.map(at=>at.x))+TILE_HALF_WIDTH+78,top:Math.min(...points.map(at=>at.y))-305,bottom:Math.max(...terrain.map(cell=>groundPoint(cell).y))+TILE_HALF_HEIGHT+48};
}
/** Exact pointy hex target, with the same proportions as the stepped pixel edge. */
export function hexPolygon(x:number,y:number,inset=4):string {
  const width=TILE_HALF_WIDTH-inset,height=TILE_HALF_HEIGHT-inset;
  return `${x} ${y-height},${x+width} ${y-height/2},${x+width} ${y+height/2},${x} ${y+height},${x-width} ${y+height/2},${x-width} ${y-height/2}`;
}
export function focusViewSize(viewport:ViewSize,scale=1):ViewSize {
  const ratio=TILE_STEP_X/FOCUS_HEX_PIXELS*scale;
  return {width:Math.max(1,viewport.width)*ratio,height:Math.max(1,viewport.height)*ratio};
}
export function clampCamera(at:ScreenPoint,bounds:BattlefieldBounds,view:ViewSize):ScreenPoint {
  const clampAxis=(value:number,min:number,max:number,extent:number)=>{
    // Round the travel inward to a subpixel binary fraction. Opposite stops
    // then sum to the exact midpoint, even with fractional viewport zoom.
    const middle=(min+max)/2,travel=Math.floor((max-min-extent)*524288)/1048576;
    if(travel<=0)return middle;
    return middle+Math.max(-travel,Math.min(travel,value-middle));
  };
  return {x:clampAxis(at.x,bounds.left,bounds.right,view.width),y:clampAxis(at.y,bounds.top,bounds.bottom,view.height)};
}
/** Include complete tile edges and enough headroom for a champion in the effect. */
export function fitEffect(points:ScreenPoint[],viewport:ViewSize,maxHexPixels=FOCUS_HEX_PIXELS):{center:ScreenPoint;scale:number} {
  if(!points.length)return {center:groundPoint({q:0,r:0}),scale:1};
  const left=Math.min(...points.map(at=>at.x))-TILE_HALF_WIDTH-20,right=Math.max(...points.map(at=>at.x))+TILE_HALF_WIDTH+20;
  const top=Math.min(...points.map(at=>at.y))-130,bottom=Math.max(...points.map(at=>at.y))+TILE_HALF_HEIGHT+20;
  const base=focusViewSize(viewport);
  return {center:{x:(left+right)/2,y:(top+bottom)/2},scale:Math.max(FOCUS_HEX_PIXELS/maxHexPixels,(right-left)/base.width,(bottom-top)/base.height)};
}
