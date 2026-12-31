import {dist,same,type Element,type Fighter,type Hex,type Spell} from './model.ts';
import {hostile,lerp,nearest} from './geometry.ts';
import {ordered,pair as choosePair} from './reactions.ts';

export type Shot={source:Fighter;spell:Spell;aim:Hex;via?:Hex;borrowed?:Element;echo?:Element};
export type Contact={time:number;tile:Hex;shots:Shot[];elements:Element[]};
export function ingredients(s:Shot,t=1):Element[]{
 return ordered([s.spell.element,...(s.echo?[s.echo]:[]),...(s.borrowed&&t>.5?[s.borrowed]:[])]);
}
export function flying(s:Shot,t:number):Hex{
 return s.via?(t<=.5?lerp(s.source,s.via,2*t):lerp(s.via,s.aim,2*t-1)):lerp(s.source,s.aim,t);
}
const dot=(a:Hex,b:Hex)=>a.q*b.q+a.r*b.r+(a.q*b.r+a.r*b.q)/2;
const sub=(a:Hex,b:Hex)=>({q:a.q-b.q,r:a.r-b.r});

// Relative motion is linear on each half of a flight. Find the closest
// approach in axial coordinates, avoiding frame-rate and hex-step errors.
function crossing(a:Shot,b:Shot){
 for(const start of [0,.5]){
  const offset=sub(flying(a,start),flying(b,start));
  const end=sub(flying(a,start+.5),flying(b,start+.5));
  const delta=sub(end,offset);
  const fraction=Math.min(1,Math.max(0,-dot(offset,delta)/(dot(delta,delta)||1)));
  const time=start+fraction*.5;
  if(time<1e-6)continue;
  const left=flying(a,time),right=flying(b,time),gap=sub(left,right);
  if(dot(gap,gap)<=.24**2)return {time,tile:nearest(lerp(left,right,.5))};
 }
}
/** Allies may deliberately stack a target. Opposing moving shots that
 * coincide in space AND time vanish before their target effects resolve. */
export function contacts(shots:Shot[],twoOnly=false):Contact[]{
 const pairs:{a:Shot;b:Shot;time:number;tile:Hex}[]=[];
 const moving=shots.filter(s=>dist(s.source,s.aim)>0);
 for(let i=0;i<moving.length;i++)for(let j=i+1;j<moving.length;j++){
  const a=moving[i],b=moving[j];
  if(!hostile(a.source,b.source))continue;
  const hit=crossing(a,b);
  if(hit)pairs.push({a,b,...hit});
 }
 pairs.sort((a,b)=>a.time-b.time);
 const used=new Set<Shot>(),result:Contact[]=[];
 for(const pair of pairs){
  if(used.has(pair.a)||used.has(pair.b))continue;
  const group=new Set<Shot>([pair.a,pair.b]);
  for(const other of pairs){
   if(Math.abs(pair.time-other.time)>1e-6||!same(pair.tile,other.tile))continue;
   if(used.has(other.a)||used.has(other.b))continue;
   group.add(other.a);group.add(other.b);
  }
  for(const shot of group)used.add(shot);
  const members=[...group],all=ordered(members.flatMap(s=>ingredients(s,pair.time)));
  const elements=twoOnly?choosePair(...ordered(members.map(s=>s.spell.element)),...all):all;
  result.push({time:pair.time,tile:pair.tile,shots:members,elements});
 }
 return result;
}
