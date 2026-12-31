import type {Battle,Beat,Element} from './model.ts';
import type {Run,Seat} from './run.ts';
import {heroes} from './content.ts';
import {rendezvous} from './crossing.ts';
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
export function travel(s:Seat,game?:Battle,strain=0){
 // A fighter who sat this fight out rests. Camp restores both.
 delete s.wounds;
 if(!game||game.floor<3)return;
 for(const u of game.units)if(u.seat===s.seat){
  const lost=u.maxHp-u.hp+strain;
  if(lost>0)(s.wounds??={})[u.hero]=Math.min(lost,u.maxHp-1);
 }
}
export function trailHealth(s:Seat,id:string,joining=false){
 const max=heroes[id].hp+Number(s.perks.includes('satchel'))*2+(s.hands?.[id]?stockBonus(s):0);
 return {max,hp:joining?max:Math.max(1,max-(s.wounds?.[id]??0))};
}
export function arrive(r:Run,game:Battle,team:Seat[]){
 const join=rendezvous(team);
 for(const u of game.units){
  if(u.seat<0)continue;
  const seat=r.seats[u.seat];
  if(r.endurance&&!join)u.hp=Math.max(1,u.maxHp-(seat.wounds?.[u.hero]??0));
  const gift=join&&game.floor>=3&&u.sign&&reunionGift(seat,team);
  if(gift)u.echo=gift.element;
 }
}
