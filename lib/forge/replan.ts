import {at,dist,same,type Battle,type Order,type Outcome} from './model.ts';
import {cost,issue,moves} from './geometry.ts';
import {spells} from './content.ts';
import {preview} from './planning.ts';
import {departureCost,departureStrain} from './journey.ts';
import type {Run} from './run.ts';

type Forecast={submitted:Order[];outcome:Outcome};
type Edit={order:Order;result:Forecast;reason:'collision'|'lead'|'spread'|'guardLink'|'protect'|'rest';name:string;gain:number};

// If the last attacker is beyond the two-hit limit and can't retarget,
// compare one explicit Guard. Never discard an intercept, pickup, echo,
// a teammate's setup, or a shot that predicts any extra direct damage.
export function holdFire(r:Run,strain:number,b:Battle,current:Forecast,seen:Order[],seat:number,spent:Record<string,number>,draft:Order):Edit|undefined{
 if(!r.partners||!r.fatigue||b.winner||draft.echo||draft.protect||draft.via||!draft.aim)return;
 const {unit:id}=draft,{outcome,submitted}=current;
 const u=b.units.find(a=>a.id===id&&a.hp&&a.seat===seat);
 if(!u||!outcome.events.some(e=>e.kind==='excess'&&e.actor===id))return;
 const before=departureStrain(r,strain,b,outcome.events);
 if(before<=strain)return;
 for(const e of outcome.events){
  if(e.actor===id&&['hit','heal','wake','pickup','sign'].includes(e.kind))return;
  if((e.actor===id||e.target===id||e.actors?.includes(id))&&['clash','relay','ring','ringCharge'].includes(e.kind))return;
 }
 const order:Order={unit:id,...(draft.move?{move:draft.move}:{}),guard:true};
 if(issue(b,order,spent[id]??0))return;
 const result=preview(b,submitted.map(o=>o.unit===id?order:o),seen,seat,spent,true);
 const gain=departureCost(r,b,departureStrain(r,strain,b,result.outcome.events),before,result.outcome.events);
 if(gain<=0)return;
 for(const v of outcome.battle.units){
  const next=result.outcome.battle.units.find(a=>a.id===v.id)!;
  if(!same(v,next)||(v.seat<0?next.hp>v.hp:next.hp<v.hp||v.id!==id&&next.charge<v.charge))return;
 }
 return {order,reason:'rest',name:draft.spell?spells[draft.spell].name:'Strike',result,gain};
}

// Suggest insurance only for a visible hit. Forecast the entire change,
// including the loss of self-Guard, a stopped push and a borrowed element.
// An unscouted enemy order cannot affect the prompt.
export function protectFriend(b:Battle,current:Forecast,seen:Order[],seat:number,spent:Record<string,number>,draft:Order):Edit|undefined{
 if(!b.protect||b.winner||draft.protect||!seen.length)return;
 const {submitted,outcome}=current;
 const me=b.units.find(u=>u.id===draft.unit&&u.hp&&u.seat===seat);
 if(!me||outcome.events.some(e=>(e.kind==='ringCharge'||e.kind==='relay')&&e.target===me.id))return;
 const allies=outcome.battle.units.filter(u=>u.seat>=0&&u.id!==me.id&&u.hp*2<=u.maxHp&&
  !submitted.some(o=>o.protect===u.id)&&outcome.events.some(e=>e.kind==='hit'&&e.phase==='impact'&&e.actor&&e.target===u.id))
  .sort((a,z)=>a.hp-z.hp||a.id.localeCompare(z.id));
 for(const ally of allies){
  const order={...draft,protect:ally.id};
  delete order.guard;
  if(order.action==='guard')delete order.action;
  if(issue(b,order,spent[me.id]??0))continue;
  const result=preview(b,[...submitted.filter(o=>o.unit!==me.id),order],seen,seat,spent,true);
  const next=result.outcome.battle.units;
  const gain=next.find(u=>u.id===ally.id)!.hp-ally.hp;
  if(gain<(ally.hp?2:1)||!result.outcome.events.some(e=>e.kind==='protect'&&e.actor===me.id&&e.amount))continue;
  if(!outcome.battle.units.every(v=>{
   const after=next.find(a=>a.id===v.id)!;
   return v.seat<0?after.hp<=v.hp:after.hp>=v.hp&&(v===ally||same(v,after));
  }))continue;
  return {order,reason:'protect',name:ally.name,result,gain};
 }
}

// An invitation for an uncommitted fighter. Verify the destination after
// movement, a live ally's actual cast and both charge gains. A dangerous
// receiving end or a leaked enemy decision must never drive this shortcut.
export function guardLink(b:Battle,current:Forecast,seen:Order[],seat:number,spent:Record<string,number>,draft:Order):Edit|undefined{
 if(!b.rings||draft.move||draft.action||draft.guard||draft.protect)return;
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
 if(draft.echo||events.some(e=>e.kind==='ring'&&e.actors?.includes(id)||e.kind==='wake'&&e.actor===id)||shot&&!shot.area?.length||events.some(e=>(e.kind==='clash'||e.kind==='relay')&&(e.actor===id||e.target===id)))return;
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
