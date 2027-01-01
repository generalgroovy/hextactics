import {elements,type Battle,type Beat,type Element} from './model.ts';
import {partnerPlay,teamPlays,teamRecovery,travelCost,type TeamPlay} from './team-plays.ts';
import {tenths} from './points.ts';
import type {Run,Seat} from './run.ts';
import {heroes} from './content.ts';
import {rendezvous,splitBonus} from './crossing.ts';
import {doors} from './world.ts';
import {carrying,stockBonus,weapons} from './weapons.ts';
import {baseHp,strainFloor,trailHealth} from './travel-health.ts';
export {strainFloor,trailHealth} from './travel-health.ts';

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
export const strainLimit=(r:Run)=>r.fatigue?(r.relay?3:2):maxStrain;
export function departureStrain(r:Run,current:number,b:Battle,events:Beat[]){
 return r.endurance&&!r.linked?Math.min(strainLimit(r),strainAfter(current,b,events,r.relay&&r.fatigue?1:2)):0;
}
// A tired fighter at the floor cannot lose another point of maximum HP.
// Quote the largest actual loss across the group, including deployed recruits.
// Keep the real strain counter independent of this presentation calculation.
export function departureCost(r:Run,b:Battle,before:number,after:number,forecast?:Beat[]){
 if(after<=before)return 0;
 if(!r.fatigue)return after-before;
 const plays=forecast&&r.teamPlays?r.fronts.find(f=>f.game===b)?.plays:undefined;
 const covered=plays&&forecast?[...plays,...teamPlays(b,forecast)]:undefined;
 let room=0;
 for(const u of b.units){
  if(u.seat<0)continue;
  const s=r.seats[u.seat];
  if(!s?.travelMin)return after-before;
  const spare=baseHp(s,u.hero)-(s.fatigue?.[u.hero]??0)-s.travelMin;
  const cost=covered&&!partnerPlay(covered,u.id)?travelCost:0;
  room=Math.max(room,spare-before-cost);
 }
 return Math.min(room,after-before);
}
export function travel(s:Seat,game?:Battle,strain=0,fatigue=false,partners=false,plays?:TeamPlay[]){
 // Only deployed champions carry injury forward. Camp and reserve rest both.
 const carried=s.fatigue;
 delete s.wounds;
 delete s.fatigue;
 if(!game||game.floor<3)return;
 for(const u of game.units)if(u.seat===s.seat){
  const lost=tenths(u.maxHp-u.hp+(fatigue?0:strain));
  if(lost>0)(s.wounds??={})[u.hero]=Math.min(lost,u.maxHp-1);
  if(fatigue){
   // Track a deficit, never a derived maximum. Trading a weapon or a perk
   // cannot heal the deficit or charge it twice.
   const cost=plays&&!partnerPlay(plays,u.id)?travelCost:0;
   const load=(carried?.[u.hero]??0)+Math.min(strain,3)+cost;
   // Beyond the visible floor there is no hidden debt to pay off later.
   const debt=partners?Math.min(load,baseHp(s,u.hero)-(s.travelMin??strainFloor)):load;
   if(debt>0)(s.fatigue??={})[u.hero]=debt;
  }
 }
}
// A camp rests its own visitors. In new 4+ Free climbs, returning campers
// patch 2 HP on the other route. Returning fighters heal their wounds.
export const campAid=2;
// Count only battles whose players are actually meeting. If only two
// of last floor's three groups reunite, they earn the two-group recovery.
export const recovery=2;
function meeting(r:Run,team:Seat[]){
 if(!(r.fatigue||r.relay)||r.floor<=3)return;
 const origins=new Set(team.map(s=>s.routes.at(-1)));
 if(origins.size<2)return;
 const fights=doors(r.seed,r.floor-1,r.rules,!!r.tides).filter(d=>origins.has(d.lane)&&d.kind!=='camp').length;
 if(fights<2)return;
 return r.partners&&r.fatigue&&fights===2?'partial':'full';
}
type Meeting=ReturnType<typeof meeting>;
export const foughtApart=(r:Run,team:Seat[])=>!!meeting(r,team);
export const partialRally=(r:Run,team:Seat[])=>meeting(r,team)==='partial';
function afterRally(r:Run,s:Seat,id:string,rest:Meeting){
 const debt=s.fatigue?.[id]??0;
 return !rest?debt:rest==='partial'?Math.max(0,debt-(r.teamPlays?teamRecovery:recovery)):0;
}
// Only champions meeting from two completed battles bring a Rally. A
// camp counts for the crossing, but never substitutes for a second win.
// Never look at the new room here. Before scouting, its contents are private.
export function bringsRally(r:Run,team:Seat[]){
 if(!r.rescues||r.floor<4||team.length<2)return false;
 const origins=new Set(team.flatMap(s=>s.retired?[]:s.routes.slice(r.floor-2,r.floor-1)));
 return origins.size>=2&&doors(r.seed,r.floor-1,r.rules,!!r.tides)
  .filter(d=>d.kind!=='camp'&&origins.has(d.lane)).length>=2;
}
// Called exactly once after projecting the board. The next departure
// accumulates new fatigue from this reduced balance, never from the preview.
export function bankRally(r:Run,team:Seat[]){
 if(!r.fatigue)return;
 const rest=meeting(r,team);
 if(!rest)return;
 for(const s of team){
  if(!s.fatigue)continue;
  for(const id of Object.keys(s.fatigue)){
   const remaining=afterRally(r,s,id,rest);
   if(remaining)s.fatigue[id]=remaining;
   else delete s.fatigue[id];
  }
  if(!Object.keys(s.fatigue).length)delete s.fatigue;
 }
}
// Display what leaves the room before the next team has chosen a route.
export function departureHealth(r:Run,s:Seat,game:Battle,strain=0){
 const copy={...s};
 const front=r.fronts.find(f=>f.seats.includes(s.seat));
 travel(copy,game,strain,r.fatigue,r.partners,front?.plays);
 return trailHealth(copy,copy.hero);
}
// Floor seven has three battles and no camp. Count everyone who took the
// path then, even if they later left the climb. Only armed heroes benefit.
export function ownPath(r:Run,s:Seat){
 const lane=s.routes[6];
 return !!r.foresight&&r.floor>=8&&r.floor<=9&&!s.retired&&lane!==undefined&&
  !r.seats.some(a=>a.seat!==s.seat&&a.routes[6]===lane);
}
export function finalSupport(r:Run,s:Seat,id=s.hero){
 const weapon=s.hands?.[id];
 return weapon&&ownPath(r,s)&&carrying(s,weapon)?stockBonus(s):0;
}
function arrivalBonus(r:Run,s:Seat,id:string,team:Seat[]){
 return Math.max(splitBonus(r),reserveBonus(r,s,team),finalSupport(r,s,id));
}
// Use exactly the projected party in the preview and the actual locked party
// on arrival. Route bonuses never read the contents of a destination.
export function entryHealth(r:Run,s:Seat,id:string,team:Seat[],camp=false){
 const bonus=camp?0:arrivalBonus(r,s,id,team);
 return projectedHealth(r,s,id,rendezvous(team),meeting(r,team),bonus,camp);
}
// Recompute the entire three-path bonus for the proposed move. This preview
// may read a visited room, never the contents of a destination under fog.
export function comparePath(r:Run,s:Seat,lane:number,camp=false){
 const me={...s,lane};
 const seats=r.seats.map(v=>v.seat===me.seat?me:v);
 const team=seats.filter(v=>!v.retired&&v.lane===lane);
 const preview={...r,seats};
 const view=entryHealth(preview,me,me.hero,team,camp);
 const fighters=team.length+Number(team.length===1&&!!s.allies.length);
 return {...view,fighters,rally:!camp&&bringsRally(preview,team)};
}
function projectedHealth(r:Run,s:Seat,id:string,joined:boolean,rest:Meeting,bonus:number,camp=false){
 const patch=joined&&r.floor>3&&!camp&&(r.teamPlays?rest!=='full':!!r.relay&&!rest);
 const view=trailHealth(s,id,camp||joined&&!patch,camp,bonus,afterRally(r,s,id,rest));
 if(patch)view.hp=Math.min(view.max,tenths(view.hp+campAid));
 return view;
}
// Two returning recruits cover their leads as they step off the board.
// Only those who deployed a recruit benefit, even in a larger reunion.
export function reserveBonus(r:Run,s:Seat,team:Seat[]){
 const origin=s.routes.at(-1);
 if(!r.currents||!s.reserveReady||s.retired||origin===undefined)return 0;
 return team.some(a=>a.seat!==s.seat&&!a.retired&&a.reserveReady&&a.routes.at(-1)!==origin)?2:0;
}
export function arrive(r:Run,game:Battle,team:Seat[]){
 const join=rendezvous(team),rest=meeting(r,team);
 if(bringsRally(r,team))game.rally={from:'reunion'};
 for(const u of game.units){
  if(u.seat<0)continue;
  const seat=r.seats[u.seat];
  const bonus=arrivalBonus(r,seat,u.hero,team);
  if(r.endurance){
   const view=projectedHealth(r,seat,u.hero,join,rest,bonus);
   u.maxHp=view.max;u.hp=view.hp;
  }else if(bonus){
   u.maxHp+=bonus;u.hp=u.maxHp;
  }
  const gift=join&&game.floor>=3&&u.sign&&chosenEcho(r,seat,team);
  if(gift)u.echo=gift.element;
 }
}
