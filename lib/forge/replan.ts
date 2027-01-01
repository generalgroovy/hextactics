import {at,dist,same,type Battle,type Order,type Outcome} from './model.ts';
import {cost,issue,moves} from './geometry.ts';
import {spells} from './content.ts';
import {preview} from './planning.ts';

type Forecast={submitted:Order[];outcome:Outcome};
type Edit={order:Order;result:Forecast;reason:'collision'|'lead'|'spread'|'guardLink';name:string;gain:number};

// An invitation for an uncommitted fighter. Verify the destination after
// movement, a live ally's actual cast and both charge gains. A dangerous
// receiving end or a leaked enemy decision must never drive this shortcut.
export function guardLink(b:Battle,current:Forecast,seen:Order[],seat:number,spent:Record<string,number>,draft:Order):Edit|undefined{
 if(!b.rings||draft.move||draft.action||draft.guard)return;
 const u=b.units.find(v=>v.seat===seat&&v.id===draft.unit&&v.hp);
 if(!u||u.charge>=3)return;
 for(const wave of current.outcome.events){
  if(wave.kind!=='ring'||same(u,wave.to))continue;
  const mate=b.units.find(v=>v.seat>=0&&v.id!==u.id&&wave.actors?.includes(v.id)&&v.charge<3);
  if(!mate)continue;
  const order={unit:u.id,move:at(wave.to),guard:true};
  if(issue(b,order,spent[u.id]??0))continue;
  const others=current.submitted.filter(o=>o.unit!==u.id);
  if(others.some(o=>o.move&&same(o.move,wave.to)))continue;
  const result=preview(b,[...others,order],seen,seat,spent,true);
  const next=result.outcome;
  const linked=(id:string)=>next.events.some(e=>e.kind==='ringCharge'&&e.target===id);
  if(!linked(mate.id)||!linked(u.id))continue;
  if(!current.outcome.battle.units.every(v=>v.seat<0||next.battle.units.find(a=>a.id===v.id)!.hp>=v.hp))continue;
  return {order,reason:'guardLink',name:mate.name,result,gain:0};
 }
}

// A small public counterfactual, never an AI turn. Preserve the chosen action,
// AP budget and allies' plans. The input order is the draft, before Auto Guard.
export function replan(b:Battle,current:Forecast,seen:Order[],seat:number,spent:Record<string,number>,draft:Order):Edit|undefined{
 const {outcome,submitted}=current,{events}=outcome;
 const id=draft.unit,actor=b.units.find(u=>u.id===id&&u.hp&&u.seat===seat);
 if(!actor||!draft.move&&!draft.aim||b.winner)return;
 const mine=events.filter(e=>e.actor===id);
 const blocked=mine.some(e=>e.kind==='bounce');
 const extra=mine.some(e=>e.kind==='excess');
 const shot=mine.find(e=>e.kind==='cast');
 if(!blocked&&!extra&&(!shot||mine.some(e=>e.kind==='hit')))return;
 // Never redirect a deliberate intercept, relay, or blended shot.
 if(draft.echo||events.some(e=>e.kind==='ring'&&e.actors?.includes(id))||shot&&!shot.area?.length||events.some(e=>(e.kind==='clash'||e.kind==='relay')&&(e.actor===id||e.target===id)))return;
 const changes:{order:Order;reason:Edit['reason'];target:string}[]=[];
 const budget=cost(b,draft);
 if(blocked&&draft.move){
  const rival=events.find(e=>e.kind==='bounce'&&e.actor!==id&&same(e.to,draft.move!));
  if(!rival?.actor)return;
  // Friends inspecting the same clash prefer opposite ends of the ring.
  // Stable coordinates keep the tie-break independent of submission order.
  const side=id<rival.actor?1:-1;
  const nearby=moves(b,id,budget).filter(h=>dist(h,draft.move!)===1);
  nearby.sort((a,z)=>a.cost-z.cost||side*(a.q-z.q||a.r-z.r));
  for(const h of nearby){
   if([...submitted,...seen].some(o=>o.unit!==id&&o.move&&same(o.move,h)))continue;
   changes.push({order:{...draft,move:at(h)},reason:'collision',target:rival.actor});
  }
 }else if(draft.aim&&(draft.action==='strike'||draft.spell&&spells[draft.spell]?.damage)){
  for(const u of b.units){
   if(!u.hp||u.seat>=0)continue;
   const move=events.find(e=>e.kind==='move'&&e.actor===u.id);
   if(!extra&&(!move||!same(u,draft.aim)))continue;
   const aim=at(move?.to??u);
   if(!same(aim,draft.aim))changes.push({order:{...draft,aim},reason:extra?'spread':'lead',target:u.id});
  }
 }
 if(!changes.length)return;
 const excess=(o:Outcome)=>o.events.filter(e=>e.kind==='excess'&&submitted.some(p=>p.unit===e.actor)).length;
 const original=excess(outcome);
 let best:Edit|undefined;
 for(const {order,reason,target} of changes.slice(0,6)){
  if(issue(b,order,spent[id]??0)||cost(b,order)>budget)continue;
  const result=preview(b,submitted.map(o=>o.unit===id?order:o),seen,seat,spent,true);
  const next=result.outcome;
  if(next.events.some(e=>(e.kind==='miss'||e.kind==='bounce'||e.kind==='excess')&&e.actor===id))continue;
  if(excess(next)>original-Number(extra))continue;
  if(reason!=='collision'&&!next.events.some(e=>e.kind==='hit'&&e.actor===id&&e.target===target))continue;
  // Do not exchange a teammate's HP or a confirmed hit for a prettier line.
  let gain=0;
  const safe=outcome.battle.units.every(u=>{
   const hp=next.battle.units.find(v=>v.id===u.id)!.hp;
   if(u.seat>=0)return hp>=u.hp;
   gain+=u.hp-hp;
   return hp<=u.hp;
  });
  if(!safe||!gain&&reason!=='collision')continue;
  if(!best||gain>best.gain)best={order,result,reason,name:b.units.find(u=>u.id===target)!.name,gain};
 }
 return best;
}
