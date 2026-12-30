import type {Point} from './game.ts';
import {hazardHits} from './tower-field-time.ts';
import {towerEffects} from './tower-elements.ts';
import {fieldEffects,availableUnitSpellIds,castAvailability,castIssue,getCell,isAlive,isCellSolid,legalCasts,legalMoves,movementAP,movementBudget,strikeChoices,type Order,type SimCell,type SimState,type SimUnit} from './tactics-v22.ts';
import {staminaLeft} from './tower-stamina.ts';
import {hasAction} from './tower-plan-ui.ts';

const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;
export type DecisionStep='wait'|'review'|'move'|'act'|'aim';
export type TowerDecision={
 step:DecisionStep;targets:SimCell[];reason?:string;
};

/** A queued action is stable until the player explicitly edits it. Move and
 * spell previews are different from an order, including after a reconnect. */
export function towerDecision(state:SimState,unit:SimUnit|undefined,order:Order|undefined,kind:'move'|'cast',spell:string|undefined,scroll:boolean,enabled:boolean):TowerDecision{
 if(!enabled||!unit||!isAlive(unit)||state.winner!==null)return {step:'wait',targets:[]};
 if(hasAction(order))return {step:'review',targets:[]};
 if(kind==='cast'){
  if(spell){
   const check=castAvailability(state,unit.id,spell,scroll,order?.move);
   if(check.available){
    const targets=legalCasts(state,unit.id,order?.move,spell,scroll);
    if(targets.length)return {step:'aim',targets};
    return {step:'act',targets:[],reason:'No line of sight. Choose another spell or Guard.'};
   }
   if(check.reason)return {step:'act',targets:[],reason:check.reason};
  }
  return {step:'act',targets:[],reason:'Choose an action or Guard.'};
 }
 // A fighter click selects an ally or inspects a rival. Only advertise
 // landings the board can actually choose. Occupants can still be passed.
 const occupied=new Set(state.units.filter(isAlive).map(u=>u.q+','+u.r));
 const targets=legalMoves(state,unit.id).filter(c=>!occupied.has(c.q+','+c.r));
 if(targets.length)return {step:'move',targets};
 const why=unit.statuses.rooted?'Rooted':!staminaLeft(unit)?'No AP left':'No open route';
 return {step:'act',targets:[],reason:why+' · '+(!staminaLeft(unit)?'Guard costs 0 AP':'Choose an action or Guard')};
}

/** The same proposed move goes to the local forecast and the click handler.
 * Keep a compatible action, including a scroll or strike, only if still legal. */
export function orderAfterMove(game:SimState,unit:SimUnit,order:Order|undefined,destination?:Point):Order{
 const move=destination?{q:destination.q,r:destination.r}:undefined;
 const next:Order={unitId:unit.id,...(move?{move}:{})};
 if(order?.guard)return {...next,guard:true};
 if(order?.strike&&strikeChoices(game,unit.id,move).some(u=>u.id===order.strike))return {...next,strike:order.strike};
 if(order?.cast&&order.spellId&&!castIssue(game,unit,order.spellId,!!order.scroll,move,order.cast,order.via))
  return {...next,spellId:order.spellId,cast:order.cast,...(order.via?{via:order.via}:{}),...(order.scroll?{scroll:true}:{})};
 return next;
}

export function nextAim(game:SimState,unit:SimUnit,preferred:string,scroll:boolean,move?:Point){
 if(scroll&&unit.scrollSpellId===preferred&&castAvailability(game,unit.id,preferred,true,move).available)return {spell:preferred,scroll:true};
 const ids=availableUnitSpellIds(game,unit.id);
 const spell=[...new Set([preferred,...ids])].find(id=>ids.includes(id)&&castAvailability(game,unit.id,id,false,move).available);
 return {spell:spell??ids[0]??unit.loadout[0],scroll:false};
}

/** Only failed decisions need an explanation. No path search per rendered hex. */
export function explainTile(game:SimState,unit:SimUnit,order:Order|undefined,decision:TowerDecision,spell:string,scroll:boolean,tile:Point){
 if(decision.step==='wait')return;
 if(decision.step==='review')return 'Plan set · edit your action to change it.';
 if(decision.step==='act')return decision.reason;
 if(decision.targets.some(t=>same(t,tile)))return;
 if(decision.step==='aim')return castIssue(game,unit,spell,scroll,order?.move,tile);
 const at=getCell(game,tile.q,tile.r);
 if(!at||isCellSolid(at))return 'Blocked by terrain.';
 if(same(tile,unit))return 'Choose a spell to stay here.';
 const price=movementAP(game,unit,at);
 if(Number.isFinite(price)&&price>staminaLeft(unit))return 'Move costs '+price+' AP · '+staminaLeft(unit)+' left.';
 if(!movementBudget(unit,game))return 'Rooted · choose an action or Guard.';
 return 'Beyond this turn’s movement. Choose a marked tile.';
}

/** Use the exact public draft, including team spells, displacement and the
 * closing edge. The player's unpicked action and hidden orders stay empty. */
export function landingPreview(game:SimState,unit:SimUnit,to:Point,release:Point|undefined,after:SimState|undefined){
 const price=movementAP(game,unit,to),left=staminaLeft(unit)-price;
 const start=getCell(game,to.q,to.r);
 const blocked=!!release&&!same(release,to);
 const end=after?.units.find(u=>u.id===unit.id);
 const cell=end&&after?getCell(after,end.q,end.r):start;
 const shifted=!!end&&!same(end,to)&&!blocked;
 const hp=end?.hp??unit.hp;
 const harmful=!!cell?.ttl&&hazardHits(towerEffects(cell,fieldEffects(cell)),end??unit,cell);
 const expires=!!start?.ttl&&!!end&&!shifted&&!blocked&&!cell?.ttl;
 const field=cell?.ttl?cell:expires?start:undefined;
 const wet=!!end?.statuses.wet&&!unit.statuses.wet;
 const burn=!!end?.statuses.burn&&!unit.statuses.burn;
 const effect=blocked?'Move blocked':!hp?'KO':hp!==unit.hp?unit.hp+' → '+hp+' HP':
  shifted?'Pushed':burn?'Burn':wet&&unit.statuses.burn?'Burn cleared':wet?'Wet':
  harmful?'Danger next turn':undefined;
 const danger=blocked||!hp||hp<unit.hp||burn||harmful;
 const rounds=cell?.ttl??0;
 return {price,left,effect,danger,field,rounds,blocked,shifted,hp};
}
