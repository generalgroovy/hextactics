import type {Battle,Beat} from './model.ts';
import type {Run} from './run.ts';

// An undefined ledger means classic travel. An empty one means the party
// has not earned a rest yet. Only the server records settled turns in it.
export type TeamPlay={round:number;a:string;b:string;play:'Protect'|'Relay'|'Pincer'};
export const travelCost=2;
export const teamRecovery=1;
export const onTrail=(r:Run)=>!!r.teamPlays&&r.floor>=3&&r.floor<9;
export const partnerPlay=(plays:TeamPlay[]|undefined,id:string)=>plays?.find(p=>p.a===id||p.b===id);

// Public previews and real turns use exactly the same evidence. A missed
// shot, an unused shield, a blocked blow or a third hit earns nothing.
// A deployed companion can participate, including on an isolated path.
export function teamPlays(b:Battle,events:Beat[]){
 const pairs:TeamPlay[]=[];
 const allies=new Set(b.units.filter(u=>u.seat>=0&&u.hp>0).map(u=>u.id));
 function add(a:string|undefined,c:string|undefined,play:TeamPlay['play']){
  if(!a||!c||a===c||!allies.has(a)||!allies.has(c))return;
  pairs.push({round:b.round,a,b:c,play});
 }
 const hits=events.filter(e=>e.kind==='hit'&&e.actor&&e.target&&allies.has(e.actor)&&
  b.units.some(u=>u.id===e.target&&u.seat<0)&&(e.amount??0)>0);
 const spells=new Set(events.filter(e=>e.kind==='cast').map(e=>e.actor));
 for(const e of events){
  if(e.kind==='protect'&&(e.amount??0)>0)add(e.actor,e.target,'Protect');
  if(e.kind==='relay'&&hits.some(h=>h.actor===e.actor&&h.elements?.length===2))add(e.actor,e.target,'Relay');
  if(e.kind==='strike'&&hits.some(h=>h.actor===e.actor&&h.target===e.target)){
   for(const hit of hits)if(hit.target===e.target&&spells.has(hit.actor))add(e.actor,hit.actor,'Pincer');
  }
 }
 return pairs;
}

// A fresh partner can still earn their rest with an already credited ally.
// Bound the ledger by the size of the squad, even in a long fight.
export function recordPlays(earned:TeamPlay[],plays:TeamPlay[]){
 for(const p of plays)if(!partnerPlay(earned,p.a)||!partnerPlay(earned,p.b))earned.push(p);
}
