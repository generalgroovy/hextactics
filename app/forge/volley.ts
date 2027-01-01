import {dist,key,same,type Beat,type Element,type Fighter,type Hex} from '../../lib/forge/model.ts';
import {tenths} from '../../lib/forge/points.ts';
import {flight,type Time} from './projection.ts';
import {fieldRules} from '../../lib/forge/reactions.ts';

// Show the same interim HP on the portrait and the board. The field ticks
// later, while healing, direct hits and collision damage land together.
export function impactHealth(u:Fighter,events:Beat[]){
 let hp=u.hp;
 for(const e of events){
  if(e.target!==u.id||e.phase!=='impact'||!e.amount)continue;
  if(e.kind==='hit')hp-=e.amount;
  if(e.kind==='heal')hp+=e.amount;
 }
 // A champion who rallies never plays a defeat or flashes KO on the rail.
 if(hp<=0){
  const save=events.find(e=>e.target===u.id&&e.kind==='rally');
  if(save?.amount)return save.amount;
 }
 return Math.min(u.maxHp,Math.max(0,tenths(hp)));
}

// The resolver already knows which ingredients reached each hex, including
// pools, previous fields and allied fire. Preview and replay share its answer.
export type Wave={event:Beat;tiles:Hex[];casts:Beat[];centres:Hex[];mix:Element[]};
const prepared=new WeakMap<Beat[],Wave[]>();
export function waves(events:Beat[]){
 const cached=prepared.get(events);
 if(cached)return cached;
 const shots=events.filter(e=>(e.kind==='cast'||e.kind==='ring')&&e.area?.length);
 const reached=new Map<string,Beat[]>();
 for(const shot of shots)for(const h of shot.area!){
  const k=key(h);
  if(!reached.has(k))reached.set(k,[]);
  reached.get(k)!.push(shot);
 }
 const result:Wave[]=[];
 for(const event of events){
  if(event.kind!=='field'||!event.elements?.length)continue;
  const casts=new Set<Beat>(),tiles:Hex[]=[],centres:Hex[]=[];
  for(const h of event.area??[event.to]){
   const at=reached.get(key(h));
   if(!at)continue; // a stopped volley has its own timed collision
   tiles.push(h);
   for(const s of at)casts.add(s);
   if(at.some(s=>same(h,s.to)))centres.push(h);
  }
  if(tiles.length)result.push({event,tiles,casts:[...casts],centres,mix:event.elements});
 }
 prepared.set(events,result);return result;
}
export function primaryMix(wave:Wave,actor:string,hover?:Hex){
 const shot=wave.casts.find(e=>e.actor===actor);
 if(hover&&wave.tiles.some(h=>same(h,hover)))return hover;
 if(!shot)return;
 return wave.tiles.reduce((best,p)=>dist(p,shot.to)<dist(best,shot.to)?p:best);
}
// Distances, not the resolver's iteration order, set the arrival time.
// Wind sweeps up the line toward the target. Gravity closes from outside.
export function surgeDelay(e:Beat,h:Hex){
 const distance=dist(e.to,h);
 switch(e.elements?.[0]){
  case 'air':return Math.max(0,225-distance*48);
  case 'dark':return Math.max(0,2-distance)*85;
  default:return Math.min(225,distance*87);
 }
}
// Once a volley has landed, no pre-existing flame should keep flickering
// through the steam. Keep a contact visible while other shots are airborne.
export function arrivingFields(events:Beat[],time:Time){
 const patches=new Map<string,{mix:Element[];ms:number}>();
 if(time.phase==='cast'||time.phase==='impact'){
  for(const e of events)if(e.kind==='clash'&&e.elements?.length){
   const ms=(time.flight-(e.time??1))*flight+(time.phase==='impact'?time.offset:0);
   if(ms>=0)for(const h of e.area??[e.to])patches.set(key(h),{mix:e.elements,ms});
  }
  if(time.phase==='impact'){
   // Landed spells are immediate. Ground beyond the splash arrives
   // along the line. In a crossing, show the earliest visible arrival.
   const delays=new Map<string,number>();
   for(const e of events)if(e.kind==='wake'||e.kind==='ring'||e.kind==='cast'||e.kind==='surge'){
    e.area?.forEach((h,i)=>{
     const k=key(h);
     const delay=e.kind==='wake'?(i+1)*95:e.kind==='surge'?surgeDelay(e,h):0;
     delays.set(k,Math.min(delays.get(k)??Infinity,delay));
    });
   }
   for(const e of events)if(e.kind==='field'&&e.elements?.length){
    for(const h of e.area??[e.to]){
     const k=key(h);
     const ms=patches.get(k)?.ms??time.offset-(delays.get(k)??0);
     if(ms>=0)patches.set(k,{mix:e.elements,ms});
    }
   }
  }
 }
 return patches;
}
export function tint(es:Element[],fallback:string){
 const f=fieldRules(es);
 return f.steam?'#c3edf6':f.ice?'#aabaff':f.mud?'#e1ac6d':f.vortex?'#ce91ff':
  f.harm?'#ff633b':f.heal?'#ffe481':f.wet?'#49bcff':fallback;
}
// Rime and Ice Run change the physical surface. Ice over a crystal still
// has a healing Light field, and must read as a slide even while it heals.
export function fieldPalette(es:Element[],fallback:string,frozen:boolean){
 const f=fieldRules(es),ice=f.ice||frozen&&!f.steam;
 const color=ice&&!f.ice?'#c0f7ff':tint(es,fallback);
 const shade=f.steam?'#53869c':f.ice?'#303a7a':ice?'#91dcff':f.harm?'#ff341a':f.wet&&!f.mud?'#0054bd':color;
 return {ice,color,shade};
}
