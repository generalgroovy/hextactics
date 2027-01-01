import {dist,key,same,type Battle,type Beat,type Element,type Hex,type Order} from '../../lib/forge/model.ts';
import {spells} from '../../lib/forge/content.ts';
import {fieldRules} from '../../lib/forge/reactions.ts';
import {cost,issue,targets} from '../../lib/forge/geometry.ts';
import {preview} from '../../lib/forge/planning.ts';

export type Link={order:Order;mate:number;other:string;mix:Element[];tiles:Hex[]};
function friends(b:Battle,orders:Order[],seat:number){
 return orders.flatMap(o=>{
  if(o.action!=='cast'||!o.spell||!o.aim)return [];
  const u=b.units.find(a=>a.id===o.unit);
  if(!u?.hp||u.seat<0||u.seat===seat)return [];
  return [{mate:u.seat,id:o.unit,aim:o.aim,spell:spells[o.spell]}];
 });
}

/** A grouped field event can include unrelated patches elsewhere. Only count
 * cells within both actual landing areas, after misses and interceptions. */
export function sharedField(b:Battle,orders:Order[],events:Beat[],seat:number,order:Order,partner?:string):Link|undefined{
 if(!order.spell||!order.aim)return;
 const shot=events.find(e=>e.kind==='cast'&&e.actor===order.unit);
 if(!shot?.area?.length)return;
 const you=spells[order.spell].element;
 const cells=new Set(shot.area.map(key));
 let best:Link|undefined,score=-1;
 for(const {mate,id,spell} of friends(b,orders,seat)){
  if(spell.element===you||partner&&id!==partner)continue;
  const other=events.find(e=>e.kind==='cast'&&e.actor===id);
  if(!other?.area?.length)continue;
  const reach=new Set(other.area.map(key));
  const field=events.find(e=>e.kind==='field'&&e.elements?.length===2&&e.elements.includes(you)&&e.elements.includes(spell.element));
  if(!field)continue;
  const tiles=(field.area??[field.to]).filter(h=>cells.has(key(h))&&reach.has(key(h)));
  if(!tiles.length)continue;
  const value=tiles.length+(tiles.some(t=>same(t,order.aim!))?1000:0);
  if(value>score){
   score=value;
   best={order,mate,other:spell.id,mix:[you,spell.element],tiles};
  }
 }
 return best;
}

/** One editable suggestion from public drafts only. Rank legal overlaps cheaply,
 * then verify at most three finalists with the normal Ready preview. */
export function opportunity(b:Battle,orders:Order[],seen:Order[],seat:number,spent:Record<string,number>,base:Order,partner?:string){
 const u=b.units.find(v=>v.id===base.unit&&v.seat===seat&&v.hp>0);
 const mates=friends(b,orders,seat).filter(m=>!partner||m.id===partner);
 if(!u||!mates.length||b.winner)return;
 const plans=orders.filter(o=>o.unit!==u.id);
 const casts=base.spell?[base.spell]:u.spells;
 const budget=4-(spent[u.id]??0)-cost(b,{unit:u.id,move:base.move,guard:base.guard,protect:base.protect});
 const options:{order:Order;value:number}[]=[];
 const positions=b.units.filter(v=>v.hp).map(v=>({actor:v,at:v===u?base.move??v:[...plans,...seen].find(o=>o.unit===v.id)?.move??v}));
 for(const id of casts){
  const s=spells[id];
  if(!s||s.ap>budget||s.signature&&u.charge<3||!mates.some(m=>m.spell.element!==s.element))continue;
  const cast:Order={...base,action:'cast',spell:id};
  for(const aim of targets(b,cast)){
   let value=-Infinity;
   for(const mate of mates){
    if(mate.spell.element===s.element)continue;
    const d=dist(aim,mate.aim);
    if(d>s.radius+mate.spell.radius)continue;
    const rule=fieldRules([mate.spell.element,s.element]);
    let rank=5-d;
    for(const {actor,at} of positions){
     const ring=dist(at,aim);
     if(ring>s.radius)continue;
     const ally=actor.seat>=0;
     if(!ally&&s.damage)rank+=Math.max(1,s.damage-ring)*2;
     if(ally&&s.heal&&actor.hp<actor.maxHp)rank+=Math.max(1,s.heal-ring)*2;
     if(dist(at,mate.aim)>mate.spell.radius)continue;
     const harm=rule.harm+Number(rule.burn>0)+Number(rule.blind);
     const help=(actor.hp<actor.maxHp?rule.heal:0)+rule.cover+Number(rule.ward);
     rank+=(ally?1:-1)*(help*2-harm*4);
    }
    value=Math.max(value,rank);
   }
   if(value<=0)continue;
   if(options.length===3&&value<=options[2].value)continue;
   options.push({order:{...cast,aim},value});
   options.sort((a,b)=>b.value-a.value);
   if(options.length>3)options.pop();
  }
 }
 let waiting:Battle|undefined;
 for(const {order} of options){
  if(issue(b,order,spent[u.id]))continue;
  const {submitted,outcome}=preview(b,[...plans,order],seen,seat,spent,true);
  const link=sharedField(b,submitted,outcome.events,seat,order,partner);
  if(!link)continue;
  const rule=fieldRules(link.mix);
  if((rule.harm||rule.burn||rule.blind)&&positions.some(v=>v.actor.seat>=0&&link.tiles.some(t=>same(t,v.at))))continue;
  // Compare with keeping the move and letting Ready fill in Guard.
  // A harmless-looking field can expose the caster to a revealed Strike
  // or push a friend into danger. Leave those trades to manual aiming.
  waiting??=preview(b,[...plans,{unit:base.unit,move:base.move,guard:base.guard,protect:base.protect}],seen,seat,spent,true).outcome.battle;
  if(waiting.units.some(v=>v.seat>=0&&outcome.battle.units.find(a=>a.id===v.id)!.hp<v.hp))continue;
  return link;
 }
}
