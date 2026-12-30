import type {SimState} from './tactics-v22.ts';
import type {PlanView,PlanOptions} from './plan-trace.ts';
import {spareAlly,openCastingLane} from './tower-alternative.ts';
import {anotherElement,secondLook} from './tower-second-look.ts';

/** Only offer one edit. Safety takes priority over an extra hit. Keep the
 * exact projection we compared so highlighting it never runs the search again. */
export function compareCast(state:SimState,input:PlanOptions,base:PlanView,id:string){
 const card=base.cards.find(c=>c.actor.id===id);
 if(base.trial||!card||card.ready||card.actor.kind!=='cast'||card.actor.meeting||
  !input.owned.includes(id)||state.tower.training||state.winner!==null)return;
 const route=card.actor.via?{via:card.actor.via}:{};
 if(card.actor.crowded){
  const lane=openCastingLane(state,input,base,id);
  if(!lane)return;
  return {kind:'lane' as const,view:lane.view,patch:{move:lane.move,...route},cost:lane.ap,
   title:(lane.move?'Move to '+lane.tile:'Stay here')+' · '+lane.ap+' AP',
   effect:'Full power'+(lane.saved>0?' · Save '+lane.saved+' HP':''),
   reason:'Spread out to avoid recoil. Keep the same aim.'};
 }
 const save=spareAlly(state,input,base,id);
 if(save){
  const damage=save.cost===0?'Same damage':(save.cost>0?'−':'+')+Math.abs(save.cost)+' damage';
  return {kind:'save' as const,view:save.view,patch:{cast:save.at,...route},
   title:'Aim '+save.tile+' · Save '+save.saved+' HP',effect:save.cost===0?'Same enemy damage':damage+' to rivals',
   reason:'Shift one hex to protect '+(save.ally==='Team'?'your team':save.ally)+'.\n'+save.detail};
 }
 const mix=anotherElement(state,input,base,id);
 if(mix)return mix;
 const aim=secondLook(state,input,base,id);
 if(!aim)return;
 const [name,reason]={
  split:['Split fire','Your hit only adds effects here. Try another rival.'],
  center:['Centre hit','Aim at the centre for a stronger hit.'],
  lead:['Lead the shot','They move first. Aim at their landing.'],
  heal:['Share healing','Direct heals don’t stack. Try another ally.'],
 }[aim.kind];
 return {kind:aim.kind,view:aim.view,patch:{cast:aim.at,...route},title:name+' · '+aim.tile,
  effect:aim.who+' · '+aim.before+' → '+(aim.after===0?'KO':aim.after+' HP'),reason};
}
export type CastComparison=NonNullable<ReturnType<typeof compareCast>>;
