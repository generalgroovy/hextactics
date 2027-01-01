import {dist,key,same,type Beat,type Element,type Hex} from '../../lib/forge/model.ts';
import {flight,type Time} from './projection.ts';
import {fieldRules} from '../../lib/forge/reactions.ts';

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
   for(const e of events)if(e.kind==='wake'||e.kind==='ring'||e.kind==='cast'){
    e.area?.forEach((h,i)=>{
     const k=key(h);
     delays.set(k,Math.min(delays.get(k)??Infinity,e.kind==='wake'?(i+1)*95:0));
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
