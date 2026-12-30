import {availableUnitSpellIds,battleSpell,castAvailability,collapseDamageAt,distance,fieldEffects,isAlive,
 castIssue,legalMoves,movementAP,plannedProjectileClashes,previewField,getCell,spellArea,terrainCover,
 type SimState,type TeamPlan,type Order,type Point,type Spell,type SimCell} from './tactics-v22.ts';
import {combinationFor,hazardHits} from './element-rules.ts';
import {towerRule} from './tower-elements.ts';
import {interceptionFieldArea,projectilePosition} from './projectile-interception-v20.ts';
import {bendPoints,bendTargets} from './tactics-v22.ts';
import {BEND_AP} from './tower-stamina.ts';
import {formatTile} from './board-labels-v17.ts';
import type {IntentMark} from './tower-intent.ts';

import {clueOnly,spellAP,staminaLeft} from './tower-stamina.ts';
import {projectPlan,type PlanView} from './plan-trace.ts';
import {towerEffects} from './tower-elements.ts';
import {threatensAlly} from './combat-ai-v16.ts';
import {crowded} from './tower-company.ts';
type Clue='move'|'spell'|'aim';
export type BattleScout={seat:number;order:Order;mode?:Clue;action?:'Strike'|'Guard'|'Wait';spellId?:string;target?:Point;assistSeat?:number;regroup?:true};
const key=({q,r}:Point)=>q+','+r;
const point=({q,r}:Point)=>({q,r});
const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;

// Whitelist the purchased facts. In particular a spell clue is never an
// executable cast, and a target never contains the victim or its footprint.
export function scoutReports(game:SimState,opposition:TeamPlan,soloSeat?:number):BattleScout[]{
 if(game.winner!==null)return [];
 const seat=(id:string)=>soloSeat??game.tower.controllers?.[id]??0;
 const payers=game.units.filter(u=>u.owner===0&&isAlive(u)&&u.scouted);
 const reports:BattleScout[]=[];
 for(const payer of payers){
  const unitId=payer.scouted!,mode=payer.scoutMode;
  if(mode==='assist'||!game.units.some(u=>u.owner===1&&isAlive(u)&&u.id===unitId))continue;
  const order=opposition.orders.find(o=>o.unitId===unitId);
  if(!order)continue;
  const helper=payers.find(u=>u.scoutMode==='assist'&&u.scouted===unitId);
  const base={seat:seat(payer.id),order:{unitId}};
  if(!clueOnly(mode)||helper)reports.push({...base,order,...(helper?{assistSeat:seat(helper.id)}:{})});
  else if(mode==='move')reports.push({...base,mode,order:{unitId,...(order.move?{move:point(order.move)}:{})}});
  else if(mode==='spell')reports.push({...base,mode,...(order.spellId?{spellId:order.spellId}:{action:order.strike?'Strike' as const:order.guard?'Guard' as const:'Wait' as const})});
  else{
   const at=order.cast??game.units.find(u=>u.id===order.strike);
   reports.push({...base,mode,...(at?{target:point(at)}:{})});
  }
 }
 return reports;
}

// Build a forecast exclusively from revealed orders and the party's draft.
// A collision can still change if an unseen spell crosses the flight path.
export function readScouts(game:SimState,scouts:readonly BattleScout[],draft:readonly Order[],selected?:string|null){
 const marks=new Map<string,IntentMark>(),rays:{from:Point;to:Point;aid?:boolean}[]=[],steps:{from:Point;to:Point}[]=[];
 const live=game.winner===null?scouts.filter(s=>game.units.some(u=>u.owner===1&&isAlive(u)&&u.id===s.order.unitId)):[];
 const known=new Set(live.map(s=>s.order.unitId));
 const visible=[...draft,...live.map(s=>s.order)];
 const clashes=live.some(s=>s.order.cast)?plannedProjectileClashes(game,{orders:visible})
  .filter(c=>c.participants.some(id=>known.has(id))):[];
 const meeting=clashes.find(c=>!!selected&&c.participants.includes(selected));
 const tile=(p:Point)=>formatTile(p,game.boardRadius);
 const cards=live.map(({order,seat,mode,spellId,target,action,assistSeat,regroup})=>{
  const u=game.units.find(actor=>actor.id===order.unitId)!;
  const from=point(u),to=order.move??from,walking=!same(from,to);
  if(walking)steps.push({from,to});
  const spell=mode==='spell'&&spellId?battleSpell(game,u.id,spellId):order.cast&&order.spellId?battleSpell(game,u.id,order.spellId,order.scroll):undefined;
  const victim=order.strike?game.units.find(a=>a.id===order.strike):undefined;
  const at=order.cast??(victim?point(victim):undefined);
  const area=spell&&at?spellArea(game,u.id,spell.id,at,to,order.scroll):at?[at]:[];
  const label=mode==='aim'?(target?'Target':'No target'):mode==='move'?(walking?'Move':'Stays'):action??spell?.name??(order.strike?'Strike':order.guard?'Guard':walking?'Move':'Wait');
  if(mode==='aim'&&target)marks.set(key(target),{name:'Target',rule:'Scouted target · effect unknown',color:'#ffad4d',danger:true,center:true,casters:[u.id],mix:false,meeting:false});
  const clash=clashes.find(c=>c.participants.includes(u.id));
  const aid=!!spell&&!spell.damage&&!spell.harmful?.length&&!spell.push;
  const turn=(!clash||clash.flightFraction>.5)?order.via:undefined;
  if(turn)rays.push({from:to,to:turn,aid});
  if(at&&!same(at,to))rays.push({from:turn??to,to:clash?.meeting??at,aid});
  if(!clash)for(const p of area){
   const old=marks.get(key(p));
   if(aid&&old?.danger)continue;
   marks.set(key(p),{name:label,rule:aid?'Enemy support':'Enemy aim',center:same(p,at!)||!!old?.center,casters:[...(old?.casters??[]),u.id],
    danger:!aid,mix:false,meeting:false,color:aid?'#efc85a':'#e75235'});
  }
  return {seat,id:u.id,mode,assistSeat,regroup,label:order.via?label+' via '+tile(order.via):label,spell,destination:walking?tile(to):undefined,aim:target?tile(target):at?tile(at):undefined,
   focus:[from,to,...(turn?[turn]:[]),...area.map(point),...(target?[target]:[])],guard:!!order.guard||action==='Guard'};
 });
 let mixture=meeting&&combinationFor(meeting.elements);
 for(const clash of clashes){
  const freeze=visible.some(o=>o.spellId&&clash.participants.includes(o.unitId)&&battleSpell(game,o.unitId,o.spellId,o.scroll).freeze);
  for(const p of interceptionFieldArea(game.cells,clash)){
   const tile=getCell(game,p.q,p.r);
   if(!tile)continue;
   const field=previewField(tile,clash.elements,freeze),mix=combinationFor(field.elements??[]);
   if(!mix)continue;
   if(clash===meeting&&same(p,clash))mixture=mix;
   const danger=game.units.some(u=>u.owner===0&&isAlive(u)&&same(draft.find(o=>o.unitId===u.id)?.move??u,p)&&
    hazardHits(fieldEffects(field),u,p,mix.id!==tile.terrain,!!tile.ice));
   const ice=field.ice&&mix.id==='water';
   const rule=game.tower.fixed||ice?towerRule(ice?'ice':mix.id):mix.shortRule;
   marks.set(key(p),{name:ice?'Ice':mix.name,rule,color:'#ffd360',danger,center:same(p,clash),casters:clash.participants,mix:mix.elements.length>1,meeting:true});
  }
 }
 return {marks,rays,steps,cards,meeting,mixture};
}
export type ScoutCard=ReturnType<typeof readScouts>['cards'][number];

export type ScoutPlay={
 kind:'dodge'|'spread'|'step'|'intercept'|'aim';
 order:Order;source:string;label:string;tip:string;ap:number;flux:number;
};
const hostile=(spell:Spell)=>!!(spell.damage||spell.harmful?.length||spell.push);
function avoidField(cell:SimCell){
 const effect=towerEffects(cell,fieldEffects(cell));
 return !!effect.hazard||effect.flux===-1||effect.statuses?.some(s=>
  ['burn','wither','rooted','concussed','chilled','blind'].includes(s.id));
}
function danger(view:PlanView){
 const cells=new Set<string>();
 for(const a of view.trace.actors){
  if(a.kind==='cast'&&a.spell&&(a.side==='foe'?hostile(a.spell):threatensAlly(a.spell)))
   for(const p of a.area)cells.add(key(p));
  if(a.side==='foe'&&a.kind==='strike'&&a.stop)cells.add(key(a.stop));
 }
 return cells;
}

/**
 * One editable answer to public intel. Compare the same visible drafts with
 * and without the response. A partial read must never complete an enemy's
 * order, even to score a candidate. Keep the search independent of hover.
 */
export function scoutPlay(game:SimState,id:string,draft:readonly Order[],reports:readonly BattleScout[],
 selectedSpell?:string,ready?:readonly number[]):ScoutPlay|undefined {
 if(game.tower.training||game.winner!==null||!reports.length)return;
 const actor=game.units.find(u=>u.id===id&&u.owner===0&&isAlive(u));
 const self=draft.find(o=>o.unitId===id);
 if(!actor||self?.guard||self?.cast||self?.strike||!staminaLeft(actor))return;
 const live=reports.filter(r=>game.units.some(u=>u.owner===1&&u.id===r.order.unitId&&isAlive(u)));
 if(!live.length)return;
 const revealed=live.flatMap(r=>!r.mode?[r.order]:r.mode==='move'?[{unitId:r.order.unitId,move:r.order.move}]:[]);
 const rest=draft.filter(o=>o.unitId!==id);
 const forecast=(order?:Order)=>projectPlan(game,{orders:order?[...rest,order]:rest,
  revealed,ready,owned:[id],partial:live.some(r=>!!r.mode)});
 const base=forecast(self);
 const here=base.trace.actors.find(a=>a.id===id)!.release;
 const friends=base.trace.actors.filter(a=>a.side!=='foe');
 const rivals=base.trace.actors.filter(a=>a.side==='foe');
 const shots=rivals.filter(a=>a.spell&&hostile(a.spell)&&a.area.some(c=>friends.some(f=>same(c,f.release))));
 const hit=shots.find(a=>a.area.some(c=>same(c,here)))??
  rivals.find(a=>a.kind==='strike'&&a.stop&&same(a.stop,here));
 const targets=live.flatMap(r=>r.mode==='aim'&&r.target?[r.target]:[]);
 const marked=targets.some(t=>same(t,here));
 const blast=live.flatMap(r=>r.mode==='spell'&&r.spellId?[battleSpell(game,r.order.unitId,r.spellId)]:[])
  .find(s=>s.shape==='burst'&&s.radius>0&&hostile(s));
 const tile=(p:Point)=>formatTile(p,game.boardRadius);
 const keepsAllies=(next:PlanView)=>friends.every(f=>{
  const ally=next.trace.actors.find(a=>a.id===f.id)!;
  return ally.after>=f.after&&(f.id===id||same(ally.release,f.release));
 });
 const occupied=new Set([...game.units.filter(isAlive),...base.trace.actors.map(a=>a.release),
   ...draft.flatMap(o=>o.move?[o.move]:[]),...targets].map(key));
 // Do not change a chosen spell or replace an existing movement order.
 // A spell-only clue justifies spacing. It gives no target information.
 let fallback:ScoutPlay|undefined;
 if(!self?.move&&!selectedSpell&&(hit||marked||blast)){
  const unsafe=danger(base);
  const spread=!hit&&!marked;
  const neighbours=(p:Point)=>friends.filter(a=>a.id!==id&&distance(a.release,p)<=(blast?.radius??0)).length;
  const crowded=neighbours(here);
  const steps=legalMoves(game,id).filter(p=>!unsafe.has(key(p))&&!occupied.has(key(p))&&!avoidField(p)&&
    !collapseDamageAt(game,p)&&(!spread||neighbours(p)<crowded));
  const rank=(p:SimCell)=>distance(here,p)*2-terrainCover(p)-Number(p.well)
   + (spread?neighbours(p)*5:0) - (marked?Math.min(distance(here,p),3)*3:0);
  steps.sort((a,b)=>rank(a)-rank(b)||a.q-b.q||a.r-b.r);
  const shortlist=steps.slice(0,6).map(p=>({p,ap:movementAP(game,actor,p)})).sort((a,b)=>a.ap-b.ap);
  for(const {p,ap} of shortlist.slice(0,3)){
   const order={unitId:id,move:point(p)},next=forecast(order);
   const me=next.trace.actors.find(a=>a.id===id)!;
   if(!same(me.release,p)||!same(me.landing,p)||!me.after||danger(next).has(key(p))||!keepsAllies(next))continue;
   const saved=me.after-friends.find(f=>f.id===id)!.after;
   const name=hit?.action??(marked?'Target '+tile(here):blast!.name);
   const tip=hit?'Outside '+name+(saved?' · '+saved+' HP saved':''):marked?
    'Leave the marked hex. The effect and radius are unknown.':
    'Put fewer allies inside the same blast radius. Target unknown.';
   fallback={kind:hit?'dodge':marked?'step':'spread',order,source:name,ap,flux:0,
    label:(hit?'Dodge':marked?'Step to':'Spread to')+' '+tile(p),tip};
   break;
  }
 }
 // Keep a cheap sidestep unless the same shot also threatens a teammate.
 // In that case prefer a verified interception that saves both fighters.
 if(fallback&&!shots.some(s=>s.area.some(p=>friends.some(f=>f.id!==id&&same(f.release,p)))))return fallback;
 // Use only known landings and spells. A legal shot at a moving rival can
 // stop a projectile instead, so verify the result through the real resolver.
 const seen=rivals.filter(a=>revealed.some(o=>o.unitId===a.id)&&a.after>0);
 if(!seen.length||marked&&!hit)return fallback;
 // A partner out of the firing line can still stop a revealed projectile.
 // Look near its half-time position, then verify the entire volley. Only
 // suggest spending the extra AP if a teammate will actually keep more HP.
 const needsSpace=base.pressed.has(id);
 if(!needsSpace&&selectedSpell&&game.tower.stage&&shots.length){
  const corners=bendPoints(game,id,self?.move,selectedSpell);
  const access=castAvailability(game,id,selectedSpell,false,self?.move);
  for(const shot of shots.slice(0,2)){
   if(!shot.target||!shot.spell||!corners.length||
      !shot.area.some(p=>friends.some(f=>f.id!==id&&same(f.release,p))))continue;
   const middle=projectilePosition({from:shot.release,to:shot.target,via:shot.via},.5);
   const reachable=corners.filter(p=>distance(p,middle)<=1)
    .sort((a,b)=>distance(a,middle)-distance(b,middle));
   for(const via of reachable.slice(0,2)){
    const exits=bendTargets(game,id,self?.move,selectedSpell,via);
    const cast=exits.sort((a,b)=>distance(a,shot.release)-distance(b,shot.release))[0];
    if(!cast)continue;
    const order:Order={unitId:id,...(self?.move?{move:self.move}:{}),spellId:selectedSpell,cast,via};
    const next=forecast(order);
    const contact=next.trace.contacts.find(c=>c.kind==='flight'&&c.people.includes(id)&&c.people.includes(shot.id));
    if(!contact||!keepsAllies(next))continue;
    const me=next.trace.actors.find(a=>a.id===id)!;
    if(!me.after||me.crowded||me.kind!=='cast'||!same(me.release,here))continue;
    const saved=friends.reduce((n,f)=>n+(f.id===id?0:next.trace.actors.find(a=>a.id===f.id)!.after-f.after),0);
    if(saved>0)return {kind:'intercept',source:shot.action,label:'Bend via '+tile(via)+' · '+contact.name,
     tip:'Stop '+shot.action+' before it lands. Allies keep '+saved+' more HP.',order,
     ap:spellAP(selectedSpell)+BEND_AP,flux:access.cost};
   }
  }
 }
 const options=selectedSpell?[selectedSpell]:availableUnitSpellIds(game,id);
 // Stopping a shot does not cancel Crowded recoil. Check nearby clear
 // release points against the actual simultaneous volley. A player-chosen
 // landing is never replaced, and a clue alone cannot justify a blind shot.
 let starts:(Point|undefined)[]=[self?.move];
 if(needsSpace){
  if(self?.move||!shots.length)return fallback;
  starts=legalMoves(game,id).filter(p=>!occupied.has(key(p))&&!avoidField(p)&&!collapseDamageAt(game,p)&&
    !crowded({...actor,...point(p)},base.positioned))
   .sort((a,b)=>distance(here,a)-distance(here,b)||a.q-b.q||a.r-b.r).slice(0,4)
   .map(p=>({p:point(p),ap:movementAP(game,actor,p)})).sort((a,b)=>a.ap-b.ap).map(x=>x.p);
 }
 let tries=0;
 for(const spellId of options)for(const start of starts){
  const access=castAvailability(game,id,spellId,false,start);
  if(!access.available)continue;
  const spell=battleSpell(game,id,spellId);
  if(!spell.damage)continue;
  for(const foe of [...seen].sort((a,b)=>Number(b===hit)-Number(a===hit)||Number(shots.includes(b))-Number(shots.includes(a)))){
   if(needsSpace&&!shots.includes(foe))continue;
   if(castIssue(game,actor,spellId,false,start,foe.release))continue;
   if(++tries>4)return fallback;
   const order={unitId:id,...(start?{move:start}:{}),spellId,cast:point(foe.release)};
   const next=forecast(order),me=next.trace.actors.find(a=>a.id===id)!;
   if(me.kind!=='cast'||!me.after||me.crowded||!keepsAllies(next)||!same(me.release,start??here))continue;
   if(needsSpace&&[...next.pressed].some(uid=>!base.pressed.has(uid)))continue;
   const step=needsSpace&&start?'Move '+tile(start)+' · ':'';
   const cost={ap:spellAP(spellId)+(step?movementAP(game,actor,start):0),flux:access.cost};
   const intercept=next.trace.contacts.find(c=>c.kind==='flight'&&c.people.includes(id)&&c.people.includes(foe.id));
   if(intercept&&shots.includes(foe)){
    const saved=friends.reduce((n,f)=>n+next.trace.actors.find(a=>a.id===f.id)!.after-f.after,0);
    const mine=me.after-friends.find(f=>f.id===id)!.after;
    if(saved>0&&(!fallback||mine>0&&saved>mine))
     return {kind:'intercept',source:foe.action,label:step?step+intercept.name:'Intercept · '+intercept.name,
      tip:(step?step+'avoid Crowded recoil. ':'')+spell.name+' meets '+foe.action+' · '+saved+' HP saved for the team.',order,...cost};
   }
   if(needsSpace||me.meeting||hit||fallback||threatensAlly(spell)&&me.area.some(c=>friends.some(f=>same(c,f.release))))continue;
   const target=next.trace.actors.find(a=>a.id===foe.id)!;
   if(target.after>=foe.after||!same(foe.release,target.release))continue;
   return {kind:'aim',source:foe.label,label:spell.name+' · '+tile(foe.release),order,...cost,
    tip:'Aim at '+foe.label+'’s '+(same(foe.origin,foe.release)?'position':'landing')+' · '+(foe.after-target.after)+' more damage.'};
  }
 }
 return fallback;
}
