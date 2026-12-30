import {battleSpell,castAvailability,castIssue,distance,type Point,type SimState,type SimUnit,type StatusId} from './tactics-v22.ts';
import {projectPlan,mixKey,type PlanOptions,type PlanView} from './plan-trace.ts';
import type {TurnActor} from './turn-trace.ts';
import {formatTile} from './board-labels-v17.ts';

export type SecondLook={
 kind:'split'|'center'|'lead'|'heal';
 at:Point;tile:string;view:PlanView;who:string;targetId:string;
 /** Target HP at the end of each draft, including protection and fields. */
 before:number;after:number;
};

const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;
const penalties:StatusId[]=['blind','burn','chilled','concussed','rooted','wither'];
const benefits:StatusId[]=['anchored','clarity','haste','ward','resolve'];
function weakens(a:SimUnit,b:SimUnit,ids:StatusId[]){
 return ids.some(id=>(b.statuses[id]?.turns??0)<(a.statuses[id]?.turns??0)
   ||(b.statuses[id]?.power??0)<(a.statuses[id]?.power??0));
}

/** A numbers improvement must not undo the team's other plans. Preserve
 * existing reaction footprints, including shots stopped before arrival. */
function preservesTeam(base:PlanView,next:PlanView,repriced?:string){
 for(const old of base.trace.contacts){
  const kept=next.trace.contacts.find(c=>mixKey(c)===mixKey(old));
  if(!kept||old.cells.some(p=>!kept.cells.some(q=>same(q,p))))return false;
 }
 for(const a of base.trace.actors){
  const b=next.trace.actors.find(x=>x.id===a.id)!;
  const foe=a.side==='foe';
  if(!same(a.landing,b.landing)||(foe?b.after>a.after:b.after<a.after))return false;
  if(!b.after)continue;
  const old=base.after.units.find(u=>u.id===a.id)!;
  const now=next.after.units.find(u=>u.id===a.id)!;
  // Do not sacrifice a friendly buff, spend extra Flux or free a rival
  // from control for a stronger hit elsewhere.
  const [from,to]=foe?[now,old]:[old,now];
  if((a.id!==repriced&&to.flux<from.flux)||weakens(from,to,benefits)||weakens(to,from,penalties))return false;
  if(foe&&a.amounts.some(x=>x.name==='Combo')&&!b.amounts.some(x=>x.name==='Combo'))return false;
 }
 return true;
}

/** When the same element already landed, compare another equipped
 * spell at that exact aim. A new school alone is not evidence that
 * switching will help. Re-run the flight, falloff, cover and fields. */
export function anotherElement(game:SimState,input:PlanOptions,base:PlanView,id:string){
 if(!game.tower.practice||base.trial||input.trial||game.winner!==null||!input.owned.includes(id))return;
 const order=input.orders.find(o=>o.unitId===id);
 const card=base.cards.find(c=>c.actor.id===id);
 if(!order?.cast||order.scroll||!card||card.ready||card.warning!=='Effects only'||!card.actor.spell)return;
 const victim=base.trace.actors.find(a=>a.side==='foe'&&a.after&&a.effectsOnly?.includes(id)&&same(a.release,order.cast!));
 if(!victim)return;
 const unit=card.actor.unit;
 const choices=unit.loadout.filter(s=>s!==order.spellId).flatMap(spellId=>{
  if(castIssue(game,unit,spellId,false,order.move,order.cast!,order.via))return [];
  const spell=battleSpell(game,id,spellId);
  if(!spell.damage||spell.element===card.actor.spell!.element)return [];
  return [{spellId,spell,cost:castAvailability(game,id,spellId,false,order.move).cost}];
 }).sort((a,b)=>a.cost-b.cost);
 for(const {spellId,spell,cost} of choices){
  const orders=input.orders.map(o=>o.unitId===id?{...o,spellId}:o);
  const view=projectPlan(game,{...input,orders,trial:id});
  const cast=view.cards.find(c=>c.actor.id===id);
  const target=view.trace.actors.find(a=>a.id===victim.id)!;
  if(!cast||cast.warning||cast.actor.kind!=='cast'||cast.actor.meeting||target.after>=victim.after||
    !target.amounts.some(x=>x.from===id&&!x.heal&&x.amount>0)||!preservesTeam(base,view,id))continue;
  return {kind:'mix' as const,view,patch:{spellId,cast:order.cast,...(order.via?{via:order.via}:{})},
   title:spell.name+' · '+cost+' Flux',effect:victim.label+' · '+victim.after+' → '+(target.after===0?'KO':target.after+' HP'),
   reason:'Change element to add a hit. Keep the same aim.'};
 }
}

/** One optional comparison of a committed public draft. Keep the route,
 * spell, scroll choice and teammates unchanged. No search over hidden orders. */
export function secondLook(game:SimState,input:PlanOptions,base:PlanView,id:string):SecondLook|undefined{
 if(game.tower.training||game.winner!==null||base.trial||input.trial||!input.owned.includes(id))return;
 const order=input.orders.find(o=>o.unitId===id);
 const card=base.cards.find(c=>c.actor.id===id);
 if(!order?.cast||!order.spellId||!card||card.ready||card.actor.kind!=='cast'||card.actor.meeting||card.actor.crowded)return;
 const shot=card.actor,aim=order.cast;
 if(!!base.orders.find(o=>o.unitId===id)?.scroll!==!!order.scroll)return;
 if(!shot.target||!same(shot.target,aim)||!shot.spell||shot.spell.id!==order.spellId||!same(shot.release,order.move??shot.origin))return;
 const heal=card.warning==='Heal covered',split=card.warning==='Effects only';
 if(card.warning&&!heal&&!split)return;
 if(!heal&&!shot.spell.damage)return;
 // A shot aimed at an occupied hex has a purpose. Only suggest centring
 // an edge hit when the intended centre is empty.
 const occupied=base.trace.actors.some(a=>same(a.release,aim));
 const contributes=(a:TurnActor)=>a.amounts.some(x=>x.from===id&&x.heal===heal&&x.name===shot.action&&x.amount>0);
 const candidates:{actor:TurnActor;kind:SecondLook['kind']}[]=[];
 for(const a of base.trace.actors){
  if(!a.after||same(a.release,aim))continue;
  if(heal){
   if(a.side!=='foe'&&a.after<a.unit.maxHp)candidates.push({actor:a,kind:'heal'});
  }else if(a.side==='foe'){
   if(split)candidates.push({actor:a,kind:'split'});
   else if(same(a.origin,aim)&&input.revealed?.some(o=>o.unitId===a.id&&o.move&&same(o.move,a.release)))
    candidates.push({actor:a,kind:'lead'});
   else if(!occupied&&shot.spell.shape==='burst'&&contributes(a))candidates.push({actor:a,kind:'center'});
  }
 }
 // Bound synchronous planning work even with eight full squads. Give a
 // revealed move precedence over incidental splash and prefer low HP.
 candidates.sort((a,b)=>Number(b.kind==='lead')-Number(a.kind==='lead')||a.actor.after-b.actor.after
  ||distance(aim,a.actor.release)-distance(aim,b.actor.release));
 for(const {actor,kind} of candidates.slice(0,3)){
  const {q,r}=actor.release,at={q,r};
  if(castIssue(game,shot.unit,order.spellId,!!order.scroll,order.move,at,order.via))continue;
  const orders=input.orders.map(o=>o.unitId===id?{...o,cast:at}:o);
  const view=projectPlan(game,{...input,orders,trial:id});
  const cast=view.cards.find(c=>c.actor.id===id);
  if(!cast||cast.warning||cast.actor.kind!=='cast'||cast.actor.meeting)continue;
  const target=view.trace.actors.find(a=>a.id===actor.id)!;
  if(!contributes(target)||(heal?target.after<=actor.after:target.after>=actor.after))continue;
  if(!preservesTeam(base,view))continue;
  return {kind,at,tile:formatTile(at,game.boardRadius),view,who:actor.label,targetId:actor.id,before:actor.after,after:target.after};
 }
}
