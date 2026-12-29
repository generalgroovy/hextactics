import {combinationFor} from './element-rules.ts';
import {spellPresentation,type SpellVisualIdentity} from './element-presentation.ts';
import type {Point,SimEvent} from './tactics-v16.ts';

// Pixel Forge exports one named clip per strip. The editable source and the
// game image are checked against these rows and holds in element-impact.test.
export const IMPACT_ROWS=['fire','water','air','earth','light','dark'] as const;
export const IMPACT_HOLDS=[60,60,70,80,80,70,60,60] as const;
const key=(at:Point)=>at.q+','+at.r;
type Cast={event:SimEvent;spell:SpellVisualIdentity & {freeze?:unknown}};
type Region={id:string;cells:readonly Point[]};

/** Give each landing a single silhouette. Keep every ray and footprint.
 * The resolver's reaction wins over the individual ingredients on its hex,
 * and advanced art wins over an ordinary cast of the same family. */
export function impactArt(casts:readonly Cast[],events:readonly SimEvent[],units:readonly Point[],regions?:readonly Region[]){
 const centers=new Map<string,SimEvent>(),advanced=new Set<string>();
 for(const {event,spell} of casts){
  if(!event.to)continue;
  const tile=key(event.to),branch=spell.freeze||spellPresentation(spell).advanced;
  if(!centers.has(tile)||branch&&!advanced.has(tile))centers.set(tile,event);
  if(branch)advanced.add(tile);
 }
 const accents=new Map<string,SimEvent>();
 if(regions&&events.some(e=>e.kind==='reaction')){
  // The field outline already groups touching tiles. Two distant pools of
  // Steam each get a result, even if one of them came from an interception.
  const field=new Map<string,string>();
  for(const region of regions)for(const cell of region.cells)field.set(key(cell),region.id);
  const group=(e:SimEvent)=>e.terrain+':'+(field.get(e.q+','+e.r)??'instant');
  const occupied=new Set(units.map(key));
  const interceptions=new Set(events.filter(e=>e.kind==='clash'&&e.meeting).map(group));
  const score=(tile:string)=>Number(centers.has(tile))*2+Number(occupied.has(tile));
  const marks=new Map<string,SimEvent>();
  for(const e of events){
   if(e.kind!=='reaction'||!e.terrain||e.q===undefined||e.r===undefined||interceptions.has(group(e))||
     !e.elements||e.elements.length<2||!combinationFor(e.elements))continue;
   const id=group(e),previous=marks.get(id);
   if(!previous||score(e.q+','+e.r)>score(previous.q+','+previous.r))marks.set(id,e);
  }
  for(const e of marks.values()){
   const tile=e.q+','+e.r;
   centers.delete(tile);
   accents.set(tile,e);
  }
 }
 return {centers,accents};
}
