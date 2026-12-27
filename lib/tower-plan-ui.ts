import type {Order,TeamPlan} from './tactics-v22.ts';
import type {Point} from './game.ts';

export const hasAction=(order?:Order)=>!!(order?.cast||order?.strike||order?.guard);

/** Local aim is disposable. Editing a target only retracts this fighter's
 * action. Its destination, the rest of the party and the Link vote survive. */
export function reopenOrder(plan:TeamPlan,id:string,part:'move'|'action'):TeamPlan {
 const orders=plan.orders.flatMap((order):Order[]=>{
  if(order.unitId!==id)return [order];
  return part==='action'&&order.move?[{unitId:id,move:order.move}]:[];
 });
 return {...plan,orders};
}

export function shownAim(kind:'move'|'cast',spellId:string|undefined,scroll:boolean,order:Order|undefined,hover:Point|null,targets:readonly Point[],guided:boolean){
 if(kind!=='cast')return;
 const queued=order?.spellId===spellId&&!!order?.scroll===scroll?order?.cast:undefined;
 if(guided&&hasAction(order))return queued;
 if(hover&&targets.some(t=>t.q===hover.q&&t.r===hover.r))return hover;
 return queued;
}

/** A bulk Guard is an undoable draft edit. Never release a partial plan
 * while its forecast is still showing an unplaced shot. */
export function guardRemaining(plan:TeamPlan,owned:readonly string[]):TeamPlan{
 const orders=[...plan.orders];
 for(const unitId of owned){
  const i=orders.findIndex(o=>o.unitId===unitId);
  if(i>=0&&hasAction(orders[i]))continue;
  const move=i<0?undefined:orders[i].move;
  const next:Order={unitId,guard:true,...(move?{move}:{})};
  if(i<0)orders.push(next);else orders[i]=next;
 }
 return {...plan,orders};
}

export function waitingLabel(ready:number,total:number){
 const missing=total-ready;
 return missing===0?'':missing===total?'Guard all':missing===1?'1 will Guard':missing+' will Guard';
}
