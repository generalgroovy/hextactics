import {surfacePoint,type HexPoint,type ScreenPoint} from './battlefield-geometry.ts';
import type {SimState,StatusId} from './tactics-v16.ts';

/** Keep the same clearance above the local surface on both sides of a ledge. */
export function flightPoint(point:HexPoint,height=0):ScreenPoint {
 const at=surfacePoint(point,height);return {x:at.x,y:at.y-44};
}

type Ridge=HexPoint&{height:number};
const epsilon=1e-8;
// In axial coordinates the three pairs of parallel hex edges lie at ±1.
const edges=(q:number,r:number)=>[2*q+r,q+2*r,q-r];
const lerp=(a:ScreenPoint,b:ScreenPoint,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const pathFor=(points:ScreenPoint[])=>'M'+points.map(p=>p.x+' '+p.y).join('L');

/** Project each leg of the resolver's route onto the screen. A shot climbs to
 * the first ridge and clears the last before descending. Clip against the
 * actual hex sides, including grazes and fractional interception points.
 * The board has only two ground levels. No changes to range, LOS or time. */
export function flightProjection(cells:readonly Ridge[]){
 const ridges=cells.filter(c=>c.height>0);
 const point=(p:HexPoint)=>flightPoint(p,ridges.some(c=>
  edges(p.q-c.q,p.r-c.r).every(d=>Math.abs(d)<=1+epsilon))?1:0);
 function leg(start:HexPoint,end:HexPoint){
  const delta=edges(end.q-start.q,end.r-start.r);
  let first=1,last=0;
  for(const c of ridges){
   const offset=edges(start.q-c.q,start.r-c.r);
   let enter=0,exit=1;
   for(let i=0;i<3;i++){
    const d=delta[i],x=offset[i];
    if(Math.abs(d)<epsilon){
     if(Math.abs(x)>1+epsilon){enter=2;break}
    }else{
     const a=(-1-x)/d,b=(1-x)/d;
     enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
    }
   }
   if(enter<=exit+epsilon){first=Math.min(first,enter);last=Math.max(last,exit)}
  }
  const from=point(start),to=point(end);
  const stops=[{at:0,p:from}];
  if(first<=last+epsilon)for(const at of [first,last]){
   if(at<=stops[stops.length-1].at+epsilon||at>=1-epsilon)continue;
   stops.push({at,p:flightPoint({q:start.q+(end.q-start.q)*at,r:start.r+(end.r-start.r)*at},1)});
  }
  stops.push({at:1,p:to});
  return stops;
 }
 // The midpoint is a time, not a distance. An intercepted second leg ends
 // early, so shift the corner's fraction of the *visible* animation too.
 function route(start:HexPoint,end:HexPoint,via?:HexPoint,flightFraction=1){
  const turn=via&&flightFraction>.5?{...point(via),at:.5/flightFraction}:undefined;
  const stops=via&&turn?[
   ...leg(start,via).map(s=>({...s,at:s.at*turn.at})),
   ...leg(via,end).slice(1).map(s=>({...s,at:turn.at+s.at*(1-turn.at)})),
  ]:leg(start,end);
  const points=stops.map(s=>s.p);
  const from=points[0],to=points[points.length-1];
  const lengths=[0];
  for(let i=1;i<points.length;i++){
   lengths.push(lengths[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
  }
  const length=lengths[lengths.length-1];
  // CSS offset-distance uses projected path length. Compensate for the ramps
  // so every head and both trails still follow the axial volley clock.
  const pace=points.length>2&&length?'linear('+stops.map((s,i)=>lengths[i]/length+' '+s.at*100+'%').join(',')+')':undefined;
  function at(t:number){
   const i=stops.findIndex((s,j)=>j>0&&s.at>=t);
   if(i<0)return to;
   const a=stops[i-1],b=stops[i];
   return lerp(a.p,b.p,(t-a.at)/(b.at-a.at));
  }
  const path=(gap=0)=>gap?pathFor([at(gap),...stops.filter(s=>s.at>gap&&s.at<1-gap).map(s=>s.p),at(1-gap)]):pathFor(points);
  return {from,to,points,turn,at,path,pace,length};
 }
 return {point,route};
}
export type FlightRoute=ReturnType<ReturnType<typeof flightProjection>['route']>;

/** Large areas keep their complete footprint, but only a few distributed
 * material accents. Sampling never decides which cells receive an effect. */
export function effectAccentCells(cells:readonly HexPoint[],center:HexPoint,limit=5):Set<string>{
 const key=(point:HexPoint)=>`${point.q},${point.r}`;
 const distance=(a:HexPoint,b:HexPoint)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
 const candidates=[...cells].filter(cell=>key(cell)!==key(center)).sort((a,b)=>a.q-b.q||a.r-b.r);
 const selected:HexPoint[]=[center],result=new Set<string>();
 while(candidates.length&&result.size<Math.max(0,limit)){
  let best=0,furthest=-1;
  candidates.forEach((cell,index)=>{const separation=Math.min(...selected.map(point=>distance(point,cell)));if(separation>furthest){furthest=separation;best=index;}});
  const [cell]=candidates.splice(best,1);selected.push(cell);result.add(key(cell));
 }
 return result;
}

/** Individual HP divisions become noise on a 60px bar at high affinity.
 * Preserve exact fill and expose only a few consistent five-HP landmarks. */
export function healthBarTicks(maxHp:number):number[]{
 if(!Number.isFinite(maxHp)||maxHp<=1)return [];
 const step=maxHp<=10?1:Math.max(5,Math.ceil(maxHp/50)*5),ticks:number[]=[];
 for(let hp=step;hp<maxHp;hp+=step)ticks.push(hp/maxHp);
 return ticks;
}

export type ConditionChange={id:StatusId;added:boolean};
/** One consequential changed condition per fighter keeps the board readable.
 * Full status durations remain in inspection and the unabridged round report. */
export function conditionChanges(previous:SimState|undefined,next:SimState):Map<string,ConditionChange>{
 const result=new Map<string,ConditionChange>();
 if(!previous||previous.mapId!==next.mapId||previous.version+1!==next.version)return result;
 const priority:StatusId[]=['rooted','concussed','blind','burn','chilled','wither','wet','ward','haste','clarity','anchored','resolve'];
 for(const unit of next.units){
  const old=previous.units.find(entry=>entry.id===unit.id);if(!old||old.hp<=0||unit.hp<=0||unit.respawn!==undefined)continue;
  const added=priority.find(id=>unit.statuses[id]?.turns&&!old.statuses[id]?.turns);
  const removed=priority.find(id=>old.statuses[id]?.turns&&!unit.statuses[id]?.turns);
  if(added||removed)result.set(unit.id,{id:(added??removed)!,added:!!added});
 }
 return result;
}
