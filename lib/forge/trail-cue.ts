import {at,key,dist,same,type Battle,type Order,type Hex} from './model.ts';
import {spells} from './content.ts';
import {issue,tileMap,traceWake} from './geometry.ts';
import {fieldRules,terrain} from './reactions.ts';
import {preview} from './planning.ts';

// Offer one way to reach beyond the damage circle. Run at spell selection,
// never on each pointer move. Look only at visible orders and real fields.
export function trailCue(b:Battle,seat:number,shot:Order,options:Hex[],team:Order[],seen:Order[],spent:Record<string,number>){
 if(!b.craft||b.floor<4||b.winner||!shot.spell||shot.echo)return;
 const u=b.units.find(v=>v.hp&&v.id===shot.unit&&v.seat===seat);
 const s=spells[shot.spell];
 if(!u||!s||s.effect?.includes('wall'))return;
 const tiles=tileMap(b),start=shot.via??shot.move??u;
 const others=team.filter(o=>o.unit!==u.id);
 const destinations=new Map([...seen,...team,shot].map(o=>[o.unit,o.move]));
 const candidates=options.flatMap(h=>{
  const t=tiles.get(key(h))!;
  const trail=traceWake(tiles,start,t,s.element);
  if(!trail||trail.area.length<=s.radius)return [];
  const f=fieldRules(trail.elements);
  const helps=!!(f.heal||f.cover||f.cleanse||f.ward||f.haste);
  const hurts=!!(f.harm||f.drain||f.blind||f.vortex);
  let score=trail.area.length-s.radius;
  for(const a of b.units){
   if(!a.hp)continue;
   const dest=destinations.get(a.id)??a;
   if(!trail.area.some(p=>same(p,dest))||dist(t,dest)<=s.radius)continue;
   if(a.seat>=0?hurts:helps&&!hurts)return [];
   if(a.seat>=0?helps:hurts)score+=4;
  }
  return [{score,t,source:terrain(t)[0]}];
 }).sort((a,z)=>z.score-a.score);
 for(const {t,source} of candidates.slice(0,2)){
  const order={...shot,aim:at(t)};
  if(issue(b,order,spent[u.id]??0))continue;
  const result=preview(b,[...others,order],seen,seat,spent,true);
  const {events,battle}=result.outcome;
  const trail=events.find(e=>e.kind==='wake'&&e.actor===u.id);
  if(!trail?.area||!trail.elements||!trail.text||trail.area.length<=s.radius)continue;
  if(events.some(e=>e.kind==='excess'||e.kind==='bounce'&&e.actor===u.id))continue;
  if(battle.units.some(a=>a.seat>=0&&a.hp<b.units.find(v=>v.id===a.id)!.hp))continue;
  if(!trail.area.every(h=>events.some(e=>e.kind==='field'&&e.text===trail.text&&e.area?.some(p=>same(p,h)))))continue;
  return {order,result,source,text:trail.text,elements:trail.elements};
 }
}
