import {hexFacing} from './turn-animation.ts';
import type {HexPoint} from './battlefield-geometry.ts';

export function screenFacing(from:HexPoint,to:HexPoint,fallback=0):number {
  return hexFacing(from,to,fallback);
}
/** Travel uses the real departure, then the character turns to release a spell. */
export function resolutionFacing(phase:'move'|'cast'|'impact'|'settle',from:HexPoint,route:readonly HexPoint[],cast:{from?:HexPoint;to?:HexPoint}|undefined,fallback=0):number {
  if(phase==='move'&&route.length)return screenFacing(from,route[0],fallback);
  const arrival=route.length?screenFacing(route.length>1?route[route.length-2]:from,route[route.length-1],fallback):fallback;
  if(phase==='move')return arrival;
  return cast?.to?screenFacing(cast.from||route.at(-1)||from,cast.to,arrival):arrival;
}

/** Surface the conditions that most change a decision before ordinary buffs. */
const STATUS_PRIORITY = ['rooted','concussed','blind','burn','wither','chilled','wet','anchored','ward','clarity','resolve','haste'];
export function visibleStatusStack(statuses:Readonly<Record<string,{turns:number}|undefined>>,limit=2) {
  const active=Object.entries(statuses).filter((entry):entry is [string,{turns:number}]=>!!entry[1]&&entry[1].turns>0)
    .sort(([left],[right])=>{
      const a=STATUS_PRIORITY.indexOf(left),b=STATUS_PRIORITY.indexOf(right);
      return (a<0?STATUS_PRIORITY.length:a)-(b<0?STATUS_PRIORITY.length:b)||left.localeCompare(right);
    });
  const count=Math.max(0,Math.floor(limit));
  return {visible:active.slice(0,count),hidden:Math.max(0,active.length-count)};
}
