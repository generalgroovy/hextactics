import {battleSpell,castAvailability,isAlive,movementAP,type Order,type Point,type SimState,type SimUnit} from './tactics-v22.ts';
import {projectPlan,type PlanOptions} from './plan-trace.ts';
import {towerCue} from './tower-guidance.ts';
import {spellAP} from './tower-stamina.ts';

export type OpeningChoice=NonNullable<ReturnType<typeof openingChoice>>;
const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;

/** Compare the opening shots using the normal public draft resolver. Never
 * choose an enemy order here. A hover must not become a saved or shared order. */
export function openingChoice(game:SimState,actor:SimUnit,spellId:string,publicPlan:PlanOptions,
 marks:ReadonlyMap<string,unknown>,move?:Point){
 if(game.tower.training!==1||game.round!==1||game.winner!==null||!isAlive(actor)||actor.owner!==0)return;
 const foes=game.units.filter(u=>u.owner===1&&isAlive(u));
 if(foes.length!==1||!publicPlan.revealed?.some(o=>o.unitId===foes[0].id))return;
 if(publicPlan.orders.some(o=>o.unitId===actor.id&&(o.move||o.guard||o.cast||o.strike)))return;
 if(!castAvailability(game,actor.id,spellId,false,move).available)return;
 const others=publicPlan.orders.filter(o=>o.unitId!==actor.id);
 const draft:Order={unitId:actor.id,move};
 const cue=towerCue(game,actor,[...others,draft],marks,'cast',spellId);
 if(!cue||cue.kind!=='aim')return;
 const view=projectPlan(game,{...publicPlan,orders:[...others,{...draft,spellId,cast:cue.at}],trial:actor.id});
 const shot=view.trace.actors.find(a=>a.id===actor.id);
 const target=view.trace.actors.find(a=>a.id===foes[0].id);
 if(!target||shot?.kind!=='cast'||shot.meeting||!same(shot.release,move??actor))return;
 if(!shot.area.some(p=>same(p,target.release)))return;
 const spell=battleSpell(game,actor.id,spellId);
 const hit=same(cue.at,target.release)?'Centre':'Splash';
 const otherCast=others.some(o=>o.cast||o.strike);
 const damage=Math.max(0,target.before-target.after);
 const outcome=target.after===0?'Knockout':otherCast?'Foe at '+target.after+' HP':(hit==='Splash'?'Splash for ':'Hit for ')+damage;
 const risk=view.trace.actors.some(a=>a.side!=='foe'&&a.after<a.before);
 return {move,aim:cue.at,view,hit,spell:spell.name,spellId,target:target.label,after:target.after,risk,
   label:risk?'Allies at risk':move&&!otherCast?'Then '+outcome.toLowerCase():outcome,ap:movementAP(game,actor,move)+spellAP(spellId)};
}
