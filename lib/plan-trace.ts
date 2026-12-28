import {isAlive,resolveRound,type SimState,type Order,type Point} from './tactics-v22.ts';
import {crowdTip,crowded,usesFormation,healTip} from './tower-company.ts';
import {guardCover} from './tower-reactions.ts';
import {threatensAlly} from './combat-ai-v16.ts';
import {lifeChanges} from './field-reading.ts';
import {traceTurn,type TurnActor,type Contact} from './turn-trace.ts';
import {fieldNote} from './board-ink.ts';
import {formatTile} from './board-labels-v17.ts';
import type {IntentMark} from './tower-intent.ts';

const key=(p:Point)=>p.q+','+p.r;
const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;
export type PlanOptions={
 orders:readonly Order[]; revealed?:readonly Order[]; partial?:boolean; ready?:readonly number[];
 owned:readonly string[]; names?:Record<string,string>; trial?:string;
};
export type PlanCard={actor:TurnActor;ready:boolean;trial:boolean;action:string;destination?:string;warning?:string;help:string;cover:string[]};
export type PlanView=ReturnType<typeof projectPlan>;
export type PlanFocus=ReturnType<typeof focusPlan>;

/** Only public drafts and revealed orders enter the resolver. A ready seat
 * defaults to Guard even when its submitted plan omitted that actor. */
export function projectPlan(state:SimState,input:PlanOptions){
 const ready=(id:string)=>input.ready?.includes(state.tower.controllers?.[id]??-1)===true;
 const allies=state.units.filter(u=>u.owner===0&&isAlive(u));
 const enemies=state.units.filter(u=>u.owner===1&&isAlive(u));
 const orders=allies.flatMap(u=>{
  const order=input.orders.find(o=>o.unitId===u.id);
  if(ready(u.id)&&!order?.strike&&!order?.cast)return [{unitId:u.id,move:order?.move,guard:true}];
  return order?[order]:[];
 });
 const known=enemies.flatMap(u=>input.revealed?.find(o=>o.unitId===u.id)??[]);
 const after=resolveRound(state,[{orders},{orders:known}],{preview:'draft'});
 const trace=traceTurn(state,after,input.owned,input.names);
 const {actors,contacts}=trace;
 const life=lifeChanges(state.units,after.units,0);
 const positioned=actors.filter(a=>a.side!=='foe').map(a=>({...a.unit,...a.release}));
 const covered=state.tower.fixed?guardCover(positioned,new Set(orders.filter(o=>o.guard).map(o=>o.unitId))):new Map<string,(typeof positioned)[number]>();
 const tile=(p:Point)=>formatTile(p,state.boardRadius);
 const formation=usesFormation(state.tower);
 const pressed=new Set<string>();
 if(formation&&positioned.length>3){
  // Allies share one team. Test a hypothetical landing with the moving
  // fighter omitted below. The actual draft still resolves bounces first.
  for(const a of positioned)if(crowded(a,positioned))pressed.add(a.id);
 }
 const cards:PlanCard[]=actors.filter(a=>a.side!=='foe').map(a=>{
  const order=orders.find(o=>o.unitId===a.id);
  const cover=actors.filter(other=>covered.get(other.id)?.id===a.id).map(other=>other.label);
  const move=order?.move&&!same(order.move,a.origin)?tile(order.move):undefined;
  const action=a.kind==='wait'?move?'Move':'Planning':a.kind==='fizzle'?a.spell?.name??'Strike':a.action;
  const muted=actors.find(r=>r.effectsOnly?.includes(a.id)&&a.target&&same(r.release,a.target));
  const restored=a.target&&actors.find(r=>r.side!=='foe'&&same(r.release,a.target!));
  const otherHeal=formation&&a.spell?.heal&&a.kind==='cast'&&!a.meeting&&restored&&restored.amounts.some(x=>x.heal&&x.from&&x.from!==a.id&&actors.some(c=>c.id===x.from&&c.spell?.name===x.name))
   &&!restored.amounts.some(x=>x.heal&&x.from===a.id);
  const warning=move&&!same(order!.move!,a.release)?'Move blocked':a.kind==='fizzle'?a.spell?'Cast fails':'Out of reach':a.crowded?'Crowded':muted?'Effects only':otherHeal?'Heal covered':undefined;
  const help=[a.label!==a.name?a.name:undefined,move?'Move '+move:undefined,action+(a.destination?' · '+a.destination:''),
   a.crowded?crowdTip:otherHeal?healTip:muted?'Only the two strongest opposing spells damage '+muted.name+'. Other effects still apply.':warning,a.meeting?'Shots stop at contact':undefined,cover.length?'Protects '+cover.join(', '):undefined].filter(Boolean).join(' · ');
  return {actor:a,ready:ready(a.id),trial:a.id===input.trial,action,destination:a.destination??move,warning,help,cover};
 });
 const byCell=new Map(after.cells.map(c=>[key(c),c]));
 const marks=new Map<string,IntentMark>();
 const friends=new Map(positioned.map(u=>[key(u),u]));
 const add=(p:Point,actor:TurnActor)=>{
  const k=key(p),c=byCell.get(k),prev=marks.get(k),foe=actor.side==='foe';
  const hit=actor.spell?threatensAlly(actor.spell):actor.kind==='strike';
  const note=c?.ttl?fieldNote(c.ice&&c.terrain==='water'?'ice':c.terrain,!!state.tower.fixed):actor.field;
  const enemy=foe||prev?.rule==='Enemy aim';
  const danger=!!prev?.danger||hit&&(foe||friends.has(k));
  marks.set(k,{name:enemy?(foe?actor.action:prev!.name):note?.name??actor.action,
   rule:enemy?(danger?'Enemy aim':'Enemy support'):note?.rule??actor.action,
   center:!!prev?.center||!!actor.stop&&same(p,actor.stop),casters:[...(prev?.casters??[]),actor.id],
   danger,mix:false,meeting:false,color:enemy?danger?'#ec7251':'#ffc355':note?.color??'#7bcbe7'});
 };
 for(const a of actors){
  for(const p of a.area)add(p,a);
  if(a.kind==='strike'&&a.stop)add(a.stop,a);
 }
 // Interceptions remove both original footprints. A later interaction can
 // transform just part of the new field, including an expiring surface.
 for(const c of [...contacts].sort((a,b)=>Number(b.kind==='flight')-Number(a.kind==='flight'))){
  const note=fieldNote(c.id,!!state.tower.fixed);
  for(const p of c.cells){
   const k=key(p),old=marks.get(k),friend=friends.get(k);
   const lost=!!friend&&life[friend.id]?.delta<0;
   marks.set(k,{name:c.name,rule:c.rule,ingredients:c.elements,center:same(p,c.center),casters:c.people,
    danger:!!old?.danger||lost,mix:true,meeting:c.kind==='flight',color:note.color});
  }
 }
 const rays=actors.flatMap(a=>a.side==='foe'&&a.stop&&!same(a.stop,a.release)
   ?[{from:a.release,to:a.stop,aid:!!a.spell&&!threatensAlly(a.spell)}]:[]);
 const steps=actors.flatMap(a=>a.side==='foe'&&!same(a.origin,a.release)?[{from:a.origin,to:a.release}]:[]);
 const uncertain=!!input.partial||known.length!==enemies.length;
 return {after,trace,cards,pressed,orders,life,covered,positioned,marks,rays,steps,uncertain,trial:input.trial};
}

export const mixKey=(c:Contact)=>JSON.stringify([c.kind,c.id,c.people,c.base,c.creature,key(c.center)]);
export function focusPlan(view:PlanView,selected:string|null,follow?:string,mix?:string,hover?:Point|null){
 const {actors,contacts}=view.trace;
 const byId=(id?:string|null)=>actors.find(a=>a.id===id);
 const direct=mix?contacts.find(c=>mixKey(c)===mix):undefined;
 const touched=hover&&!follow&&!direct?contacts.find(c=>c.cells.some(p=>same(p,hover))):undefined;
 const chosen=byId(follow)??byId(view.trial)??byId(selected);
 // A single cell of incidental ground at the rim is still inspectable.
 // Lead with the target result until the player points to that cell.
 const featured=contacts.filter(c=>c.kind!=='ground'||c.priority%100>=18||c.cells.length>1);
 const preferred=chosen&&featured.find(c=>c.people.includes(chosen.id));
 const contact=direct??touched??preferred??(!follow?featured[0]:undefined);
 const primary=contact&&!contact.people.includes(chosen?.id??'')?byId(contact.people[0]):chosen;
 const source=primary?.kind==='wait'&&primary.move==='Stay'&&!follow&&!contact
  ?view.cards.find(c=>c.actor.kind==='cast'||c.warning)?.actor??primary:primary;
 const members=actors.filter(a=>contact?contact.people.includes(a.id):a===source);
 const involved=new Set(members.map(a=>a.id));
 const impact=actors.filter(a=>a.after!==a.before||a.blocked||a.push||a.status.length||a.surface);
 const weight=(a:TurnActor)=>(a.side!=='foe'&&a.after<a.before?100:0)+(a.contributors.some(id=>involved.has(id))?40:0)+(a.after===0?10:0)+Math.abs(a.after-a.before);
 impact.sort((a,b)=>weight(b)-weight(a));
 const focus=source?.id;
 const card=view.cards.find(c=>c.actor===source);
 const warning=card?.warning?card:view.cards.find(c=>c.warning&&c.actor.side==='mine'&&c.warning!=='Effects only'&&c.warning!=='Heal covered'&&(!contact||c.warning!=='Crowded'));
 const cells=contact?.cells??source?.area??[];
 const points=[...members.flatMap(a=>[a.origin,a.release,...(a.target&&!a.meeting?[a.target]:[])]),...cells];
 const marks=new Map([...view.marks].filter(([k,m])=>{
  if(m.rule==='Enemy aim'||m.danger||m.rule==='Enemy support')return true;
  if(contact&&cells.some(p=>key(p)===k))return true;
  if(follow||direct)return m.casters.includes(focus??'');
  return m.center||m.casters.includes(focus??'')||m.mix;
 }));
 const crowdedTiles=new Set<string>();
 const moving=view.positioned.find(u=>u.id===selected);
 if(moving&&view.positioned.length>3&&usesFormation(view.after.tower)){
  for(const p of view.after.cells)if(crowded({...moving,q:p.q,r:p.r},view.positioned))crowdedTiles.add(key(p));
 }
 const combo=impact.some(a=>a.amounts.some(x=>x.name==='Combo')&&cells.some(p=>same(p,a.release)));
 return {contact,focus,card,crowdedTiles,actors:members,warning,impact,points,marks,combo,cells,
  index:contact?contacts.indexOf(contact):-1,count:contacts.length};
}
