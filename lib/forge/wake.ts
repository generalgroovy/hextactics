import {at,key,type Beat,type Element,type Tile} from './model.ts';
import {traceWake} from './geometry.ts';

// Only a spell that actually landed on the source can carry it forward.
// The pair at the origin must be possible, even for infused spells.
export function wake(tiles:Map<string,Tile>,shot:Beat,base:Element,carry?:boolean):Beat|undefined{
 if(shot.kind!=='cast'||!shot.area?.length||!shot.from)return;
 const source=tiles.get(key(shot.to));
 if(!source)return;
 const trace=traceWake(tiles,shot.via??shot.from,source,base,carry);
 if(!trace||shot.elements?.some(e=>!trace.elements.includes(e)))return;
 return {phase:'impact',kind:'wake',from:at(source),to:trace.area.at(-1)!,actor:shot.actor,...trace};
}
