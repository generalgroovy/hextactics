import {hazardHits} from './element-rules.ts';
import {towerRule,towerEffects} from './tower-elements.ts';
import {comboAt,guardCover} from './tower-reactions.ts';
import {availableUnitSpellIds,legalCasts,castAvailability,battleSpell,previewField,cellElements,fieldEffects,type Element,type Point,type SimState,type Order,type TeamPlan} from './tactics-v22.ts';

import {projectedVolley} from './planned-volley-v20.ts';
import {towerPreviewRules} from './tower-preview-v45.ts';
import {interceptionFieldArea} from './projectile-interception-v20.ts';
import {fieldCue} from './field-cue.ts';
import {formatTile} from './board-labels-v17.ts';
import {threatensAlly} from './combat-ai-v16.ts';
import {getChampion} from './roster-v13.ts';
import {projectPlan,type PlanView} from './plan-trace.ts';

const key=(p:Point)=>p.q+','+p.r;
export type IntentMark={combo?:'together'|'ground';ingredients?:readonly Element[];name:string;rule:string;color:string;mix:boolean;danger:boolean;center:boolean;meeting:boolean;casters:string[]};

// A projection of the public ally orders. Rival positions can change on release.
// The same collision model and spell profiles drive the replay and hover preview.
export function towerIntent(state:SimState,plan:TeamPlan){
 const review={...state,rulesVersion:20} as unknown as Parameters<typeof projectedVolley>[0];
 const volley=projectedVolley(review,0,plan,false,{rules:towerPreviewRules(state)});
 const incoming=new Map<string,{elements:Set<Element>;freeze:boolean}>();
 for(const field of volley.fields)for(const p of field.area){
  const k=key(p),entry=incoming.get(k)??{elements:new Set<Element>(),freeze:false};
  entry.elements.add(field.element);entry.freeze ||= !!field.freeze;
  incoming.set(k,entry);
 }
 const allies=new Set([...volley.positions.values()].map(key));
 const rivals=new Set(state.units.filter(u=>u.owner===1&&u.hp>0).map(key));
 const guards=new Set(plan.orders.filter(o=>o.guard).map(o=>o.unitId));
 const positioned=state.units.filter(u=>u.owner===0&&u.hp>0).map(u=>({...u,...volley.positions.get(u.id)}));
 const covered=state.tower.fixed?guardCover(positioned,guards):new Map<string,typeof positioned[number]>();
 const marks=new Map<string,IntentMark>(),routes=new Map<string,string[]>(),danger=new Set<string>();
 const centers=new Set<string>(),meetings=new Set<string>(),mixes=new Map<string,number>();
 const point=(p:Point)=>formatTile(p,state.boardRadius);
 const add=(p:Point,ids:string[])=>routes.set(key(p),[...(routes.get(key(p))??[]),...ids]);
 for(const cast of volley.activeCasts){
  centers.add(key(cast.target));
  for(const p of cast.area){
   add(p,[cast.unitId]);
   if(allies.has(key(p))&&threatensAlly(cast.spell))danger.add(key(p));
  }
 }
 for(const clash of volley.clashes){
  meetings.add(key(clash));
  for(const p of interceptionFieldArea(state.cells,clash))add(p,clash.participants);
 }
 for(const cell of state.cells){
  const k=key(cell),inflow=incoming.get(k);
  if(!inflow)continue;
  const result=previewField(cell,[...inflow.elements],inflow.freeze),cue=fieldCue(result);
  if(!cue)continue;
  const mix=cellElements(result).length>1,meeting=meetings.has(k);
  const combo=state.tower.fixed&&centers.has(k)&&rivals.has(k)
   ?comboAt(cell,volley.activeCasts.filter(c=>c.area.some(p=>key(p)===k))):undefined;
  if(mix&&state.tower.fixed)cue.rule=towerRule(result.terrain);
  const fx=towerEffects(result,fieldEffects(result),!!state.tower.fixed);
  if(allies.has(k)&&positioned.some(u=>key(u)===k&&hazardHits(fx,state.units.find(v=>v.id===u.id)!,result,
    cell.terrain!==result.terrain,!!cell.ice,!!fx.cleanse||volley.activeCasts.some(c=>c.spell.cleanse&&c.area.some(p=>key(p)===k)))))danger.add(k);
  marks.set(k,{...cue,ingredients:cellElements(result),combo,mix,meeting,center:centers.has(k)||meeting,danger:danger.has(k),casters:routes.get(k)??[]});
  if(mix)mixes.set(cue.name,(mixes.get(cue.name)??0)+1);
 }
 const rows=plan.orders.flatMap(order=>{
  const id=order.unitId,unit=state.units.find(u=>u.owner===0&&u.id===id&&u.hp>0);
  if(!unit)return [];
  const cast=volley.casts.find(c=>c.unitId===id),move=volley.movements.get(id),meeting=volley.clashes.find(c=>c.participants.includes(id));
  const footprint=[...marks.values()].filter(mark=>mark.casters.includes(id));
  const effect=footprint.find(m=>m.meeting)??footprint.find(m=>m.combo)??footprint.find(m=>m.mix)??footprint.find(m=>m.center)??footprint[0];
  const risk=!!move?.blocked?'Blocked move':order.cast&&!cast?'Cast out of reach':footprint.some(m=>m.danger)?'Friendly fire':null;
  const victim=order.strike&&state.units.find(u=>u.id===order.strike);
  const shields=[...covered].filter(([,ally])=>ally.id===id).map(([who])=>positioned.find(p=>p.id===who)!);
  const guardText=shields.length?'Guard · cover '+shields.map(u=>u.displayName??getChampion(u.championId).name).join(', '):'Guard';
  const action=[order.move?'Move '+point(order.move):'',cast?cast.spell.name+(order.scroll?' scroll':'')+' → '+point(cast.target):victim?'Strike → '+(victim.displayName??getChampion(victim.championId).name):order.guard?guardText:'',
   meeting?'Intercept '+point(meeting):'',footprint.length?footprint.length+' hexes':''].filter(Boolean).join(' · ');
  const trace:Point[]=[{q:unit.q,r:unit.r},...(order.move?[order.move]:[]),
   ...(victim?[{q:victim.q,r:victim.r}]:[]),...(meeting?interceptionFieldArea(state.cells,meeting):cast?.area??[])];
  const brief=cast?cast.spell.name+' · '+point(cast.target):order.guard?guardText:action;
  return [{id,trace,brief,name:unit.displayName??getChampion(unit.championId).name,action,effect,risk}];
 });
 const burst=[...marks.values()].find(m=>m.combo);
 const firstRisk=rows.find(row=>row.risk),combo=[...mixes].sort((a,b)=>b[1]-a[1])[0];
 const first=rows.find(row=>row.effect?.meeting)??rows.find(row=>row.effect?.name===combo?.[0])??rows.find(row=>row.effect);
 const headline=firstRisk?firstRisk.name+' · '+firstRisk.risk:burst?burst.name+' · Combo +1':combo?
  (volley.clashes.length?'Intercept · ':'')+combo[0]+' · '+combo[1]+' hexes':
  first?first.name+' · '+first.action:rows.length?rows.at(-1)!.name+' · '+rows.at(-1)!.action:'Choose a move or spell to share it';
 return {marks,rows,headline,clashes:volley.clashes,warning:!!firstRisk,covered,positioned};
}


// A moved friend can be hit at release, or pushed onto the new field later.
// Check both positions without blaming the pair for an unrelated enemy hit.
function safePair(view:PlanView,id:string,partner?:string){
 const shots=view.cards.filter(c=>c.actor.id===id||c.actor.id===partner);
 if(shots.length!==(partner?2:1)||shots.some(c=>c.warning||c.actor.kind!=='cast'||c.actor.meeting))return false;
 const friends=new Set(view.positioned.map(key));
 if(shots.some(({actor:a})=>a.spell&&threatensAlly(a.spell)&&a.area.some(p=>friends.has(key(p)))))return false;
 return !view.after.lastResolution.some(e=>e.kind==='surface'&&e.amount&&e.unitId&&
  view.positioned.some(u=>u.id===e.unitId)&&shots.some(c=>c.actor.area.some(p=>p.q===e.q&&p.r===e.r)));
}

const expectedAt=(u:{id:string}&Point,known:readonly Order[])=>known.find(o=>o.unitId===u.id)?.move??u;

/** A pin restricts the choice of partner, never the other actors in the
 * forecast. Only the current team draft and public scout reports are used. */
export function jointAim(state:SimState,plan:TeamPlan,id:string,spellId:string,legal:readonly Point[],scroll=false,known:readonly Order[]=[],preferredPartner?:string){
 const self=plan.orders.find(o=>o.unitId===id);
 if(!legal.length||self?.strike||self?.cast||self?.guard)return;
 const availability=castAvailability(state,id,spellId,scroll,self?.move);
 if(!availability.available)return;
 const allies=plan.orders.filter(o=>o.unitId!==id);
 const spell=battleSpell(state,id,spellId,scroll);
 const rivals=state.units.filter(u=>u.owner===1&&u.hp>0);
 const points=new Map<string,{at:Point;partner?:string}>();
 const canAim=new Set(legal.map(key));
 for(const other of allies){
  if(preferredPartner&&other.unitId!==preferredPartner)continue;
  if(!other.cast||!other.spellId||!canAim.has(key(other.cast)))continue;
  if(!state.units.some(u=>u.id===other.unitId&&u.owner===0&&u.hp>0))continue;
  if(battleSpell(state,other.unitId,other.spellId,!!other.scroll).element===spell.element)continue;
  points.set(key(other.cast),{at:other.cast,partner:other.unitId});
 }
 if(!preferredPartner&&state.tower.fixed&&spell.damage>0)for(const rival of rivals){
  const at=expectedAt(rival,known),k=key(at);
  if(!canAim.has(k)||points.has(k))continue;
  const tile=state.cells.find(c=>key(c)===k);
  if(tile&&comboAt(tile,[{target:at,spell}]))points.set(k,{at});
 }
 const enemyAt=(p:Point)=>rivals.find(u=>key(expectedAt(u,known))===key(p));
 for(const {at,partner} of [...points.values()].sort((a,b)=>Number(!!enemyAt(b.at))-Number(!!enemyAt(a.at))).slice(0,4)){
  const {q,r}=at;
  const trial={unitId:id,move:self?.move,cast:{q,r},spellId,...(scroll?{scroll:true as const}:{})};
  const orders=[...allies,trial];
  const view=projectPlan(state,{orders,revealed:known,owned:[id]});
  if(!safePair(view,id,partner))continue;
  const tiles=[...view.marks.values()].filter(m=>m.mix&&!m.meeting&&m.casters.includes(id)&&(!partner||m.casters.includes(partner)));
  const mark=view.marks.get(key(at));
  if(!mark||!tiles.includes(mark))continue;
  const rival=view.trace.actors.find(a=>a.side==='foe'&&key(a.release)===key(at));
  if(rival?.effectsOnly?.includes(id))continue;
  const victim=rival?.unit;
  const hits=view.cards.flatMap(({actor:a})=>a.spell&&a.target&&!a.meeting&&a.kind==='cast'&&mark.casters.includes(a.id)
   ?[{id:a.id,target:a.target,spell:a.spell}]:[]);
  const tile=state.cells.find(c=>key(c)===key(at))!;
  const bonus=victim&&view.after.lastResolution.some(e=>e.kind==='damage'&&e.unitId===victim.id&&
   e.breakdown?.sources.some(x=>x.kind==='combo'&&x.amount>0));
  const combo=bonus?comboAt(tile,hits):undefined;
  const effect={...mark,combo};
  if(!combo&&(!partner||victim&&state.tower.fixed))continue;
  if(!victim&&(!partner||spell.damage===0&&spell.heal>0))continue;
  const counts=new Map<string,number>();
  for(const tile of tiles)counts.set(tile.name,(counts.get(tile.name)??0)+1);
  const otherFields=[...counts].filter(([name])=>name!==effect.name).map(([name,n])=>n+' '+name);
  const partnerSpell=hits.find(h=>h.id===partner)?.spell.name;
  const alreadyLinked=!!combo&&!!comboAt(tile,hits.filter(h=>h.id!==id));
  const contact=view.trace.contacts.find(c=>c.people.includes(id)&&c.cells.some(p=>key(p)===key(at)));
  const extraSources=[contact?.base,contact?.creature,...view.trace.actors.filter(a=>a.id!==id&&a.id!==partner&&
   mark.casters.includes(a.id)).map(a=>a.spell?.name)].filter((s):s is string=>!!s);
  return {at:{q,r},tile:formatTile(at,state.boardRadius),partner,partnerSpell,victim,spellId,scroll,flux:availability.cost,
   effect,alreadyLinked,extraSources,field:contact?.id,base:contact?.base,refresh:contact?.refresh,area:counts.get(effect.name)!,otherFields};
 }
}

/** From the movement step, find an equipped follow-up without taking the
 * player through a spell picker. Never choose a consumable on their behalf. */
export function comboOffer(game:SimState,plan:TeamPlan,id:string,known:readonly Order[],preferredPartner?:string){
 const own=plan.orders.find(o=>o.unitId===id);
 if(!game.tower.fixed||own?.cast||own?.guard||own?.strike)return;
 // Only an explicit pin can suggest opening a field on unoccupied ground.
 const aims=preferredPartner?plan.orders.flatMap(o=>o.unitId===preferredPartner&&o.cast?[o.cast]:[])
  :game.units.filter(u=>u.owner===1&&u.hp>0).map(u=>expectedAt(u,known));
 const canJoin=new Set(aims.map(key));
 if(!aims.length||!plan.orders.some(o=>o.cast&&canJoin.has(key(o.cast)))&&!game.cells.some(c=>c.ttl&&canJoin.has(key(c))))return;
 for(const spellId of availableUnitSpellIds(game,id)){
  if(!castAvailability(game,id,spellId,false,own?.move).available||!battleSpell(game,id,spellId).damage)continue;
  const targets=legalCasts(game,id,own?.move,spellId).filter(p=>canJoin.has(key(p)));
  const offer=jointAim(game,plan,id,spellId,targets,false,known,preferredPartner);
  if(offer&&(offer.effect.combo||preferredPartner))return offer;
 }
}
