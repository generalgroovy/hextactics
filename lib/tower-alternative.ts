import {distance,legalCasts,legalMoves,movementAP,castIssue,type SimState} from './tactics-v22.ts';
import {projectPlan,type PlanOptions,type PlanView} from './plan-trace.ts';
import {crowded} from './tower-company.ts';
import {formatTile} from './board-labels-v17.ts';

/**
 * Offer one adjacent aim when a drafted splash actually hurts our side.
 * Compare final HP including movement, other casts, terrain, wards and caps.
 * Use the same public reports as the original forecast. No AI or new scout.
 */
export function spareAlly(state:SimState,input:PlanOptions,base:PlanView,id:string){
 const order=input.orders.find(o=>o.unitId===id);
 if(base.trial||!input.owned.includes(id)||!order?.cast||!order.spellId)return;
 const actors=base.trace.actors,card=base.cards.find(c=>c.actor.id===id);
 if(!card||card.ready||card.warning||card.actor.meeting||card.actor.kind!=='cast'||card.actor.spell?.shape!=='burst')return;
 const injured=actors.filter(a=>a.side!=='foe'&&a.after<a.before&&a.amounts.some(x=>x.from===id&&!x.heal&&x.amount>0));
 const hit=actors.filter(a=>a.side==='foe'&&a.after<a.before&&a.amounts.some(x=>x.from===id&&!x.heal&&x.amount>0));
 if(!injured.length||!hit.length)return;
 const center=order.cast;
 const near=legalCasts(state,id,order.move,order.spellId,!!order.scroll)
  .filter(p=>distance(center,p)===1)
  .sort((a,b)=>a.r-b.r||a.q-b.q);
 let best:{score:number;at:{q:number;r:number};tile:string;ally:string;saved:number;cost:number;detail:string}|undefined;
 for(const {q,r} of near){
  const at={q,r},orders=input.orders.map(o=>o.unitId===id?{...o,cast:at}:o);
  const next=projectPlan(state,{...input,orders,trial:id});
  const byId=new Map(next.trace.actors.map(actor=>[actor.id,actor]));
  const shot=byId.get(id)!;
  if(shot.kind!=='cast'||shot.meeting)continue;
  const delta=(actor:typeof shot)=>byId.get(actor.id)!.after-actor.after;
  // Do not hand danger to a friend, undo a knockout or lose the original hits.
  if(actors.some(a=>a.side!=='foe'?delta(a)<0:a.after===0&&delta(a)>0))continue;
  if(hit.some(a=>byId.get(a.id)!.after>=a.before||!byId.get(a.id)!.amounts.some(x=>x.from===id&&!x.heal&&x.amount>0)))continue;
  const better=injured.filter(a=>delta(a)>0);
  if(!better.length)continue;
  const saved=better.reduce((sum,a)=>sum+delta(a),0);
  const cost=actors.filter(a=>a.side==='foe').reduce((sum,a)=>sum+delta(a),0);
  const score=better.filter(a=>a.after===0).length*100+saved*4-cost;
  if(best&&score<=best.score)continue;
  const detail=actors.filter(a=>delta(a)).map(a=>a.label+' · '+a.after+' → '+byId.get(a.id)!.after+' HP').join('\n');
  best={score,at,tile:formatTile(at,state.boardRadius),ally:better.length===1?better[0].label:'Team',saved,cost,detail};
 }
 return best;
}

/** A formation correction must be a real legal move, not just a free-looking
 * tile. Re-resolve the same aim with the same revealed reports. Never commit
 * a teammate's change or trade a friendly life for better damage. */
export function openCastingLane(state:SimState,input:PlanOptions,base:PlanView,id:string){
 const order=input.orders.find(o=>o.unitId===id);
 const card=base.cards.find(c=>c.actor.id===id);
 if(base.trial||!card?.actor.crowded||card.ready||card.actor.meeting||!input.owned.includes(id)||!order?.cast||!order.spellId)return;
 const actor=card.actor,at=actor.release,start=actor.unit;
 const spots=[start,...legalMoves(state,id)].filter(p=>distance(p,at)&&
  !base.positioned.some(u=>u.id!==id&&!distance(u,p))&&
  !crowded({...start,q:p.q,r:p.r},base.positioned)&&!castIssue(state,start,order.spellId!,!!order.scroll,p,order.cast!))
  .map(p=>({p,ap:movementAP(state,start,p)}))
  .sort((a,b)=>a.ap-b.ap||distance(a.p,at)-distance(b.p,at)||a.p.q-b.p.q||a.p.r-b.p.r);
 for(const {p,ap} of spots.slice(0,5)){
  const move=distance(start,p)?{q:p.q,r:p.r}:undefined;
  const orders=input.orders.map(o=>o.unitId===id?{...o,move}:o);
  const next=projectPlan(state,{...input,orders,trial:id});
  const byId=new Map(next.trace.actors.map(a=>[a.id,a]));
  const shot=byId.get(id)!;
  if(shot.kind!=='cast'||shot.crowded||shot.meeting||!shot.after||distance(shot.release,p))continue;
  const worse=base.trace.actors.some(a=>{
   const b=byId.get(a.id)!;
   if(a.side==='foe')return b.after>a.after;
   return b.after<a.after||(!a.crowded&&b.crowded)||a.id!==id&&(
    distance(a.release,b.release)>0||!!a.meeting!==!!b.meeting||b.kind!==a.kind);
  });
  if(worse)continue;
  return {move,tile:formatTile(p,state.boardRadius),ap,saved:shot.after-actor.after};
 }
}
