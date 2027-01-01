import {at,dist,same,type Battle,type Beat,type Element,type Form,type Hex} from './model.ts';
import {pair} from './reactions.ts';
import {solid} from './geometry.ts';

// A ring carries only the native school and the spell's base element.
// It is a ground effect, never another projectile or another direct attack.
type RingRoom=Exclude<Form,'crown'>;
export const chambers:Record<RingRoom,{element:Element;action:string}>={
 ford:{element:'air',action:'Push away from the far bridge'},
 roost:{element:'dark',action:'Drain charge on the far peak'},
 forge:{element:'fire',action:'Ignite the far vent or cool it with Water'},
 garden:{element:'light',action:'Heal at the far spring or drain it with Dark'},
 gate:{element:'earth',action:'Raise cover across the gate'},
 mirror:{element:'water',action:'Flood the far end of the ice'}
};
export function chamber(form?:Form){return form&&form!=='crown'?chambers[form]:undefined}

// Ice Run has several pairs. Only one complete lane lights up. Never
// fabricate a mark where map generation reserved a spawn instead.
export function ringPair(b:Battle):[Hex,Hex]|undefined{
 if(!chamber(b.form)||b.floor<3||b.floor>8)return;
 const marked=b.tiles.filter(t=>t.rune).sort((a,z)=>a.r-z.r||a.q-z.q);
 if(b.form!=='mirror')return marked.length===2?[at(marked[0]),at(marked[1])]:undefined;
 const rows=[-2,0,2].map(r=>marked.filter(t=>t.r===r)).filter(row=>row.length===2);
 let pick=b.floor;
 for(const c of b.seed)pick=(pick*31+c.charCodeAt(0))>>>0;
 const row=rows[pick%rows.length];
 return row?[at(row[0]),at(row[1])]:undefined;
}
export function otherRing(b:Battle,h?:Hex){
 const ends=b.rings;
 if(!ends||!h)return;
 return same(h,ends[0])?ends[1]:same(h,ends[1])?ends[0]:undefined;
}
export function ringArea(b:Battle,to:Hex){
 return b.tiles.filter(t=>dist(t,to)<=1&&!solid(t));
}
export function pulseElements(b:Battle,e:Element){
 return pair(chamber(b.form)?.element,e);
}

// Both ends can fire in one volley. On each end, merge coincident casts
// into the usual two-element terrain deposits. Emit just one visual wave.
export function ringWaves(b:Battle,casts:Beat[]){
 const waves:Beat[]=[];
 if(!b.rings)return waves;
 for(const end of b.rings){
  const landed=casts.filter(e=>e.kind==='cast'&&e.area?.length&&same(e.to,end));
  if(!landed.length)continue;
  const to=otherRing(b,end)!;
  const area=ringArea(b,to).map(at);
  if(!area.some(h=>same(h,to)))continue;
  const actors=landed.map(e=>e.actor!);
  waves.push({kind:'ring',phase:'impact',actor:actors[0],actors,from:at(end),to:at(to),area});
 }
 return waves;
}
