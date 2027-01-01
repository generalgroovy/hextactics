import {elements,type Battle,type Beat,type Element} from './model.ts';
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
// Pick one school from a friend arriving by another route. A three-battle
// sweep also lets friends lend their innate schools. Never infer the contents
// of the next door or award the sweep for a camp.
export function swept(r:Run){
 if(!r.bonds||r.floor<4)return false;
 const visited=new Set(r.seats.map(s=>s.routes.at(-1)));
 return doors(r.seed,r.floor-1,r.rules).filter(d=>visited.has(d.lane)&&d.kind!=='camp').length===3;
}
export const cleanSweep=(r:Run)=>!!r.craft&&r.cleanFloors?.at(-1)===r.floor-1&&swept(r);
export function echoChoices(r:Run,s:Seat,party:Seat[]){
 const options:{element:Element;from:Seat;wild?:true}[]=[];
 const last=s.routes.at(-1);
 if(!r.bonds||r.floor<3||last===undefined)return options;
 const others=party.filter(a=>!a.retired&&a.routes.at(-1)!==undefined&&a.routes.at(-1)!==last)
  .sort((a,b)=>(a.seat-s.seat+8)%8-(b.seat-s.seat+8)%8);
 const add=(from:Seat,element:Element)=>{
  if(!options.some(o=>o.element===element))options.push({from,element});
 };
 for(const a of others){
  const w=a.hands?.[a.hero];
  add(a,w?weapons[w].element:heroes[a.hero].elements[0]);
 }
 if(others.length&&swept(r))for(const a of others)for(const e of heroes[a.hero].elements)add(a,e);
 if(others.length&&cleanSweep(r))for(const element of elements){
  if(!options.some(o=>o.element===element))options.push({from:others[0],element,wild:true});
 }
 return options;
}
export function chosenEcho(r:Run,s:Seat,party:Seat[]){
 const pick=s.borrow&&echoChoices(r,s,party).find(o=>o.element===s.borrow);
 return pick||reunionGift(s,party);
}

// Excess direct hits exhaust the whole room on the trail, never in the
// current battle. One wide spell cannot charge the cost twice in one volley.
export const maxStrain=4;
export function strainAfter(current:number,game:Battle,events:Beat[],cost=2){
 if(game.floor<3||game.floor>=9)return current;
 const excess=new Set(events.filter(e=>e.kind==='excess'&&game.units.some(u=>u.id===e.actor&&u.seat>=0)).map(e=>e.actor));
 return Math.min(maxStrain,current+cost*excess.size);
}
// In large Free climbs, overcommitting lowers the travelling HP ceiling.
// This is fixed when the lobby starts. A single split or disconnect can never
// change either the rules of the expedition or the occupants of a room.
export const strainFloor=2;
export const strainLimit=(r:Run)=>r.fatigue?(r.relay?3:2):maxStrain;
export function departureStrain(r:Run,current:number,b:Battle,events:Beat[]){
 return r.endurance?Math.min(strainLimit(r),strainAfter(current,b,events,r.relay&&r.fatigue?1:2)):0;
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
   const load=(carried?.[u.hero]??0)+Math.min(strain,3);
   if(load>0)(s.fatigue??={})[u.hero]=load;
  }
 }
}
// A camp rests its own visitors. In new 4+ Free climbs, returning campers
// patch 2 HP on the other route. Rallying two combat paths restores everyone.
export const campAid=2;
export function foughtApart(r:Run,team:Seat[]){
 if(!(r.fatigue||r.relay)||r.floor<=3)return false;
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
 const joined=rendezvous(team),rest=foughtApart(r,team);
 const patch=!!r.relay&&joined&&!rest&&r.floor>3&&!camp;
 const view=trailHealth(s,id,camp||joined&&!patch,camp||rest,splitBonus(r));
 if(patch)view.hp=Math.min(view.max,view.hp+campAid);
 return view;
}
export function arrive(r:Run,game:Battle,team:Seat[]){
 const join=rendezvous(team);
 for(const u of game.units){
  if(u.seat<0)continue;
  const seat=r.seats[u.seat];
  if(r.endurance){
   const view=entryHealth(r,seat,u.hero,team);
   u.maxHp=view.max;u.hp=view.hp;
  }else if(splitBonus(r)){
   u.maxHp+=splitBonus(r);u.hp=u.maxHp;
  }
  const gift=join&&game.floor>=3&&u.sign&&chosenEcho(r,seat,team);
  if(gift)u.echo=gift.element;
 }
}
