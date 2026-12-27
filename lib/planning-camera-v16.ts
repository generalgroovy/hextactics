import {FOCUS_HEX_PIXELS,TILE_HALF_WIDTH,TILE_HALF_HEIGHT,fitEffect,focusViewSize,surfacePoint,type HexPoint,type ScreenPoint,type ViewSize} from './battlefield-geometry.ts';

export type PlanningCameraInput={
  viewport:ViewSize;
  origin:HexPoint;
  landing?:HexPoint;
  legalTargets:readonly HexPoint[];
  cells:readonly (HexPoint&{height?:number})[];
  contextTargets?:readonly HexPoint[];
  frameEncounter?:boolean;
  close?:boolean;
};

/** Frame the decision around a character, without shrinking phone targets into dots.
 * Large spell areas can still use the separate, unrestricted Fit spell command. */
export function planningCamera({viewport,origin,landing,legalTargets,cells,contextTargets=[],frameEncounter=false,close=false}:PlanningCameraInput):{center:ScreenPoint;scale:number} {
  const heights=new Map(cells.map(cell=>[`${cell.q},${cell.r}`,cell.height??0]));
  const position=(point:HexPoint)=>surfacePoint(point,heights.get(`${point.q},${point.r}`)??0);
  const distance=(point:HexPoint)=>Math.max(Math.abs(point.q-origin.q),Math.abs(point.r-origin.r),Math.abs(point.q+point.r-origin.q-origin.r));
  // The camera introduces the local encounter, rather than fitting an entire
  // arena because a long-range spell happens to be selected. Fit spell and
  // Overview remain explicit ways to see the larger decision.
  const nearby=contextTargets.filter(point=>distance(point)<=(frameEncounter?9:6));
  const crowded=nearby.length>4;
  if(landing)nearby.push(landing);
  const at=position(origin),actors=[at,...nearby.map(position)];
  const points=[...actors,...legalTargets.filter(point=>distance(point)<=4).map(position)];
  const fitted=fitEffect(points,viewport);
  // In the Tower, keep the first exchange in frame. A crowded room still
  // has a lower bound on hex size so the nearest legal moves stay clickable.
  const span=Math.max(...actors.map(p=>p.x))-Math.min(...actors.map(p=>p.x));
  const front=Math.max(...actors.map(p=>p.y));
  // Tower sprites have a tight painted silhouette. Give their feet and
  // weapons a safe margin and spend the remaining space on playable hexes.
  const tight=close&&viewport.width>=650&&viewport.height>=320;
  const side=tight?(crowded?122:106):150;
  const head=tight?(crowded?182:210):286;
  // Only reserve extra space for the cue when it extends below the front row.
  const foot=tight?Math.max(52,landing?position(landing).y+72-front:0):96;
  const across=Math.max(5.6,Math.min(10.3,(span+310)/(TILE_HALF_WIDTH*2)));
  // Aim for a readable local range. The actual formation below takes
  // priority over this target on long lanes and multi-row deployments.
  const minimumHexWidth=tight
    ?Math.min(232,Math.max(72,Math.min(viewport.width/4.85,viewport.height/2.75)))
    :frameEncounter?Math.min(198,Math.max(46,Math.min(viewport.width/across,viewport.height/3.25))):(viewport.width<=600?64:96);
  // A full party can be deployed in several rows. Reserve the actual vertical
  // span of the formation, including the back row's headroom and the front HP bar.
  const heightSpan=front-Math.min(...actors.map(p=>p.y));
  const partyScale=frameEncounter&&viewport.width>=620&&viewport.height>=310
    ?Math.min(FOCUS_HEX_PIXELS/72,Math.max((heightSpan+head+foot)/focusViewSize(viewport).height,(span+2*side+4)/focusViewSize(viewport).width)):0;
  const scale=Math.max(partyScale,Math.min(fitted.scale,FOCUS_HEX_PIXELS/minimumHexWidth));
  const view=focusViewSize(viewport,scale);
  // When a broad or one-sided range exceeds the readable frame, retain the
  // selected character and its headroom instead of centering on distant aims.
  const retain=(value:number,min:number,max:number)=>min<=max?Math.max(min,Math.min(max,value)):(min+max)/2;
  const center={
    x:retain(fitted.center.x,at.x+TILE_HALF_WIDTH+20-view.width/2,at.x-TILE_HALF_WIDTH-20+view.width/2),
    y:retain(fitted.center.y,at.y+TILE_HALF_HEIGHT+20-view.height/2,at.y-130+view.height/2),
  };
  if(frameEncounter&&nearby.length){
    // Leave space for overhanging weapons, nameplates and the feet of each figure.
    // Recenter only on axes that can contain the encounter at a readable scale.
    const frameAxis=(value:number,points:number[],before:number,after:number,span:number)=>{
      const lo=Math.max(...points)+after-span/2,hi=Math.min(...points)-before+span/2;
      return lo<=hi+1e-6?retain(value,lo,hi):value;
    };
    center.x=frameAxis(center.x,actors.map(p=>p.x),side,side,view.width);
    center.y=frameAxis(center.y,actors.map(p=>p.y),head,foot,view.height);
  }
  return {center,scale};
}
