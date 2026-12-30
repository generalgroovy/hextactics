import {battleSpell,castAvailability,distance,getCell,isAlive,orderAP,previewDisplacement,
 type Order,type Point,type SimState} from './tactics-v22.ts';
import {forceOrigin} from './spell-profile-v42.ts';
import {forceStrength} from './element-rules.ts';
import {fieldNote} from './board-ink.ts';
import {formatTile} from './board-labels-v17.ts';
import {projectPlan,type PlanOptions,type PlanView} from './plan-trace.ts';
import type {TurnActor,TurnTrace} from './turn-trace.ts';
import type {ScoutPlay} from './tower-battle-scout.ts';

const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;
const point=({q,r}:Point)=>({q,r});
const remedies={
 brace:{source:'Earth',tip:'Guard without moving on Earth to heal.'},
 flow:{source:'Wet + Water',tip:'Start Wet and move into Water to heal. Your action stays open.'},
 relief:{source:'Light',tip:'Move into Light while Blind, Chilled or Concussed to heal. Your action stays open.'}
};
export type GroundPlay=Omit<ScoutPlay,'kind'>&{kind:keyof typeof remedies|'shove'};

/** The same ledger proves a preview and a learned play. A capped heal,
 * a projectile collision or an ally's spell is not evidence of mastery. */
export function groundResult(after:SimState,trace:TurnTrace,me:TurnActor){
 if(me.after>me.before){
  const heal=after.lastResolution.find(e=>e.unitId===me.id&&e.kind==='heal'&&e.amount&&
   e.breakdown?.sources.length&&e.breakdown.sources.every(s=>s.kind==='field'));
  if(heal){
   if(heal.terrain==='earth'&&me.kind==='guard'&&same(me.origin,me.release))return {kind:'brace'} as const;
   if(!same(me.origin,me.release)){
    if(heal.terrain==='water')return {kind:'flow'} as const;
    if(heal.terrain==='light')return {kind:'relief'} as const;
   }
  }
 }
 if(me.kind!=='cast'||!me.spell?.push||me.meeting)return;
 for(const foe of trace.actors){
  if(foe.side!=='foe'||!me.area.some(c=>same(c,foe.release)))continue;
  if(trace.actors.some(a=>a.id!==me.id&&a.spell?.push&&a.area.some(c=>same(c,foe.release))))continue;
  const hit=after.lastResolution.find(e=>e.kind==='surface'&&e.amount&&e.unitId===foe.id);
  if(!hit?.terrain||hit.terrain!=='earth'&&!foe.push)continue;
  const ground=hit.terrain==='earth'?'Wall':fieldNote(hit.terrain).name;
  return {kind:'shove',foe,ground,verb:me.spell.push>0?'Push':'Pull'} as const;
 }
}

/** A single action in the existing hint slot. Only consider currently
 * highlighted hexes. Geometry narrows the search, then the real resolver
 * checks at most two drafts against the team's unchanged public plan. */
export function groundPlay(game:SimState,id:string,plan:PlanOptions,targets:readonly Point[],spellId?:string):GroundPlay|undefined{
 const me=game.units.find(u=>u.id===id&&u.owner===0&&isAlive(u));
 const draft=plan.orders.find(o=>o.unitId===id);
 if(!me||!plan.owned.includes(id)||game.winner!==null||game.tower.training||!game.tower.fixed||(game.tower.stage??0)<4||
   plan.revealed?.length||plan.ready?.includes(game.tower.controllers?.[id]??-1)||draft?.guard||draft?.cast||draft?.strike)return;
 const options:Order[]=[];
 let flux=0;
 if(!spellId){
  if(draft?.move||me.hp===me.maxHp)return;
  if(getCell(game,me.q,me.r)?.terrain==='earth')options.push({unitId:id,guard:true});
  const s=me.statuses;
  if(s.wet||s.blind||s.rooted||s.chilled||s.concussed){
   const steps=targets.filter(t=>{
    const tile=getCell(game,t.q,t.r);
    return (s.wet&&tile?.terrain==='water'&&!tile.ice||tile?.terrain==='light'&&(s.blind||s.rooted||s.chilled||s.concussed))
     &&!game.units.some(u=>isAlive(u)&&same(t,u));
   }).sort((a,b)=>distance(a,me)-distance(b,me));
   for(const t of steps.slice(0,2))options.push({unitId:id,move:point(t)});
  }
 }else{
  const cost=castAvailability(game,id,spellId,false,draft?.move);
  if(!cost.available)return;
  const spell=battleSpell(game,id,spellId);
  if(!spell.push)return;
  flux=cost.cost;
  const start=draft?.move??me;
  for(const foe of game.units.filter(u=>u.owner===1&&isAlive(u)&&!u.statuses.anchored)){
   const near=targets.filter(t=>distance(t,foe)<=1).sort((a,b)=>distance(a,foe)-distance(b,foe));
   for(const t of near){
    const origin=forceOrigin(spell,start,t);
    const scale=forceStrength(spell,foe)/(distance(foe,origin)||1);
    const push=previewDisplacement(game,foe.id,{q:(foe.q-origin.q)*scale,r:(foe.r-origin.r)*scale});
    if(!push.impact&&(!push.path.length||getCell(game,push.landing.q,push.landing.r)?.terrain==='plain'))continue;
    options.push({unitId:id,...(draft?.move?{move:draft.move}:{}),spellId,cast:point(t)});
    break;
   }
   if(options.length===2)break;
  }
 }
 if(!options.length)return;
 const base=projectPlan(game,plan);
 const allyRisk=(view:PlanView)=>view.cards.some(c=>{
  const prev=base.cards.find(a=>a.actor.id===c.actor.id);
  return !prev||c.actor.after<prev.actor.after||c.warning&&c.warning!==prev.warning||
   c.actor.id!==id&&(!same(c.actor.landing,prev.actor.landing)||c.actor.meeting&&!prev.actor.meeting);
 });
 for(const order of options.slice(0,2)){
  const view=projectPlan(game,{...plan,orders:[...plan.orders.filter(o=>o.unitId!==id),order]});
  const actor=view.trace.actors.find(a=>a.id===id);
  if(!actor||view.pressed.has(id)||allyRisk(view))continue;
  const result=groundResult(view.after,view.trace,actor);
  if(!result)continue;
  const costs={ap:orderAP(game,me,order),flux};
  if(result.kind==='shove'&&order.cast){
   const {foe,ground,verb}=result;
   if(!base.trace.actors.some(a=>a.id===foe.id&&a.after>foe.after)||
     base.after.lastResolution.some(e=>e.unitId===foe.id&&e.kind==='surface'&&e.amount))continue;
   const tile=formatTile(order.cast,game.boardRadius);
   return {kind:'shove',order,source:foe.label,label:verb+' → '+ground+' · +1 DMG',...costs,
    tip:'Aim '+actor.action+' at '+tile+'. If '+foe.name+' stays, the impact costs 1 extra HP. Guard resists the shove.'};
  }
  if(result.kind==='shove'||order.cast||!base.cards.some(c=>c.actor.id===id&&c.actor.after<actor.after))continue;
  const step=order.move?'Move '+formatTile(order.move,game.boardRadius):'Guard';
  return {kind:result.kind,order,...remedies[result.kind],label:step+' · +1 HP',...costs};
 }
}
