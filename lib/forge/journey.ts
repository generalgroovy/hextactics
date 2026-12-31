import type {Battle,Beat,Element} from './model.ts';
import type {Run,Seat} from './run.ts';
import {heroes} from './content.ts';
import {rendezvous,splitBonus} from './crossing.ts';
import {doors} from './world.ts';
import {weapons,stockBonus} from './weapons.ts';

// One party rule, independent of the order in which the seats clicked ready.
// A returning partner lends their weapon school, otherwise their first element.
export function reunionGift(s:Seat,party:Seat[]):{from:Seat;element:Element}|undefined{
 const last=s.routes.at(-1);
 if(last===undefined)return;
 const from=party.filter(a=>a.routes.at(-1)!==undefined&&a.routes.at(-1)!==last)
  .sort((a,b)=>(a.seat-s.seat+8)%8-(b.seat-s.seat+8)%8)[0];
 if(!from)return;
 const w=from.hands?.[from.hero];
 return {from,element:w?weapons[w].element:heroes[from.hero].elements[0]};
}
// Excess direct hits exhaust the whole room on the trail, never in the
// current battle. One wide spell cannot charge the cost twice in one volley.
export const maxStrain=4;
export function strainAfter(current:number,game:Battle,events:Beat[]){
 if(game.floor<3||game.floor>=9)return current;
 const excess=new Set(events.filter(e=>e.kind==='excess'&&game.units.some(u=>u.id===e.actor&&u.seat>=0)).map(e=>e.actor));
 return Math.min(maxStrain,current+2*excess.size);
}
// In large Free climbs, overcommitting lowers the travelling HP ceiling.
// This is fixed when the lobby starts. A single split or disconnect can never
// change either the rules of the expedition or the occupants of a room.
export const strainFloor=2;
export const strainLimit=(r:Run)=>r.fatigue?2:maxStrain;
export function departureStrain(r:Run,current:number,b:Battle,events:Beat[]){
 return r.endurance?Math.min(strainLimit(r),strainAfter(current,b,events)):0;
}
export function travel(s:Seat,game?:Battle,strain=0,fatigue=false){
 // Only deployed champions carry injury forward. Camp and reserve rest both.
 const carried=s.fatigue;
 delete s.wounds;
 delete s.fatigue;
 if(!game||game.floor<3)return;
 for(const u of game.units)if(u.seat===s.seat){
  const lost=u.maxHp-u.hp+(fatigue?0:strain);
  if(lost>0)(s.wounds??={})[u.hero]=Math.min(lost,u.maxHp-1);
  if(fatigue){
   // Track a deficit, never a derived maximum. Trading a weapon or a perk
   // cannot heal the deficit or charge it twice.
   const load=(carried?.[u.hero]??0)+Math.min(strain,2);
   if(load>0)(s.fatigue??={})[u.hero]=load;
  }
 }
}
// A camper rests both of their fighters. Everyone gets back their missing
// health on reunion. Recovering a whole group's capacity takes two battles.
export function foughtApart(r:Run,team:Seat[]){
 if(!r.fatigue||r.floor<=3)return false;
 const origins=new Set(team.map(s=>s.routes.at(-1)));
 return doors(r.seed,r.floor-1,r.rules).filter(d=>origins.has(d.lane)&&d.kind!=='camp').length>=2;
}
export function trailHealth(s:Seat,id:string,joining=false,rested=joining,bonus=0){
 const base=heroes[id].hp+Number(s.perks.includes('satchel'))*2+(s.hands?.[id]?stockBonus(s):0);
 const max=Math.max(strainFloor,base-(rested?0:s.fatigue?.[id]??0))+bonus;
 return {max,hp:joining?max:Math.max(1,max-(s.wounds?.[id]??0)),missing:Math.max(0,base-max)};
}
// Use exactly the projected party in the preview and the actual locked party
// on arrival. Route bonuses never read the contents of a destination.
export function entryHealth(r:Run,s:Seat,id:string,team:Seat[],camp=false){
 return trailHealth(s,id,camp||rendezvous(team),camp||foughtApart(r,team),splitBonus(r));
}
export function arrive(r:Run,game:Battle,team:Seat[]){
 const join=rendezvous(team),rest=foughtApart(r,team),bonus=splitBonus(r);
 for(const seat of team)if(rest)delete seat.fatigue;
 for(const u of game.units){
  if(u.seat<0)continue;
  const seat=r.seats[u.seat];
  if(r.fatigue)u.maxHp=Math.max(strainFloor,u.maxHp-(seat.fatigue?.[u.hero]??0));
  u.maxHp+=bonus;
  u.hp=Math.max(1,u.maxHp-(r.endurance&&!join?seat.wounds?.[u.hero]??0:0));
  const gift=join&&game.floor>=3&&u.sign&&reunionGift(seat,team);
  if(gift)u.echo=gift.element;
 }
}
