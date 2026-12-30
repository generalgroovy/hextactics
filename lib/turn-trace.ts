/**
 * Read an already resolved Tower turn. No order inference or second combat
 * simulation. Reconstruct the same area geometry from the release positions.
 * A field may be consumed before the final board is sent to the client.
 */
import {battleSpell,cellElements,isAlive,spellArea,getChampion,getSpell,STATUS_DEFINITIONS,type Element,type Point,type SimState,type SimUnit,type Spell} from './tactics-v22.ts';
import {interceptionFieldArea} from './projectile-interception-v20.ts';
import {inhabitantPulses} from './inhabitants-v16.ts';
import {combinationFor,recoveryName} from './element-rules.ts';
import {fieldNote,sideOf,type Relation} from './board-ink.ts';
import {crowded,crowdTip,usesFormation} from './tower-company.ts';
import {activeField,fieldClock,surfaceResult} from './turn-counterplay.ts';
import {scoutCost} from './tower-stamina.ts';
import {formatTile} from './board-labels-v17.ts';

const key=(p:Point)=>p.q+','+p.r;
const at=(p:Point)=>({q:p.q,r:p.r});
const nameOf=(u:SimUnit)=>u.displayName??getChampion(u.championId).name;
export type TurnActor={
 id:string;name:string;label:string;side:Relation;owner?:string;unit:SimUnit;destination?:string;
 origin:Point;release:Point;landing:Point;move:string;action:string;spell?:Spell;
 kind:'cast'|'guard'|'fizzle'|'strike'|'wait';stop?:Point;target?:Point;meeting?:Point;
 via?:Point;flightFraction?:number;carried?:Element;relayId?:string;bendNote?:string;
 elements:Element[];area:Point[];note:string;status:string[];before:number;after:number;
 field?:ReturnType<typeof fieldNote>;amounts:{from?:string;name:string;amount:number;heal:boolean}[];blocked:number;effectsOnly?:string[];detail:string;contributors:string[];push?:Point;surface?:string;crowded?:boolean;
};
export type Contact={
 kind:'flight'|'overlap'|'ground'|'spell'|'pulse';id:string;name:string;rule:string;
 people:string[];elements:Element[];base?:string;creature?:string;cells:Point[];
 carriedBy?:string[];relayIds?:string[];
 center:Point;meeting?:Point;priority:number;time?:string;refresh?:boolean;
};
export type TurnTrace={actors:TurnActor[];contacts:Contact[]};
export type TraceFocus={actors:TurnActor[];contact?:Contact;focus?:string};
/** A Guard participates in the combination but is never a second caster. */
export const involvedIn=(contact:Contact,id:string)=>contact.people.includes(id)||!!contact.relayIds?.includes(id);

/** Explain an empty shot from the recorded turn alone. Release is the position
 * after walking and before pushes or slides caused by an impact. */
export function evadedShot(trace:TurnTrace,shot?:TurnActor,advise?:'training'|'scout'){
 if(!advise||shot?.side!=='mine'||shot.kind!=='cast'||shot.meeting||!shot.after||!shot.spell?.damage||!shot.target)return;
 const center=key(shot.target);
 const area=new Set(shot.area.map(key));
 if(!area.has(center))return;
 const rivals=trace.actors.filter(a=>a.side==='foe');
 const rival=rivals.find(a=>key(a.origin)===center);
 if(!rival?.after||key(rival.release)===center)return;
 // A splash, a fully blocked hit or another target taking the shot is not a miss.
 if(rivals.some(a=>area.has(key(a.release))||a.contributors.includes(shot.id)||a.effectsOnly?.includes(shot.id)))return;
 const hint=advise==='training'?'Look for the rival’s move before you aim.'
  :'Next round, open Scout and choose Move ('+scoutCost('move')+' AP) to see the planned landing.';
 return {id:rival.id,label:rival.label+' moved clear · Aim at the landing',
  detail:rival.label+' left the blast area before '+shot.spell.name+' landed. '+hint};
}
export function traceTurn(before:SimState,after:SimState,owned:readonly string[],friends:Record<string,string>={}):TurnTrace{
 const events=after.lastResolution,clashes=events.filter(e=>e.kind==='clash'&&e.meeting);
 const actors=before.units.filter(isAlive).map((u):TurnActor=>{
  const id=u.id,now=after.units.find(v=>v.id===id)??u,own=events.filter(e=>e.unitId===id);
  const move=own.find(e=>e.kind==='move'),block=own.find(e=>e.kind==='bounce');
  const push=own.find(e=>e.kind==='push');
  const action=own.find(e=>e.kind==='cast'||e.kind==='strike'||e.kind==='fizzle'||e.kind==='guard'&&!e.to);
  const spell=action?.spellId?battleSpell(before,id,action.spellId,!!action.scroll):undefined;
  const clash=clashes.find(e=>e.participants?.includes(id)),release=at(action?.from??move?.to??u);
  const kind=action?.kind==='cast'||action?.kind==='guard'||action?.kind==='strike'||action?.kind==='fizzle'?action.kind:'wait';
  const area=kind==='cast'&&spell&&action?.to&&!clash?spellArea(before,id,spell.id,action.to,release,!!action.scroll).map(at):[];
  const stop=clash?.meeting??(kind==='cast'||kind==='strike'?action?.to:undefined);
  const turned=kind==='cast'&&action?.via&&(clash?.flightFraction??1)>.5;
  const side=sideOf(u.owner===0,owned.includes(id)),name=nameOf(u),owner=side==='ally'?friends[id]:undefined;
  const label=owner&&owner!==name?owner:name;
  const amounts=own.filter(e=>e.kind==='damage'||e.kind==='heal');
  const contributors=[...new Set(amounts.flatMap(e=>e.breakdown?.sources.flatMap(s=>s.unitId?[s.unitId]:[])??[]))];
  const surface=own.map(e=>surfaceResult(e,key(u)!==key(now))).find(x=>x?.includes('HP'))??
    own.map(e=>surfaceResult(e)).find(Boolean);
  const detail=amounts.map(e=>{
   const b=e.breakdown;if(!b)return e.text;
   const sources=b.sources.map(s=>{
    const unit=s.unitId&&before.units.find(v=>v.id===s.unitId);
    return (unit?((unit.owner===0&&!owned.includes(unit.id)&&friends[unit.id])||nameOf(unit))+' · ':'')+(s.kind==='spell'&&s.spellId?getSpell(s.spellId).name:s.kind==='field'?recoveryName(e.terrain):s.kind)+' '+s.amount;
   });
   return sources.join(' + ')+(b.prevented?' − '+b.prevented+(e.kind==='heal'?' reduced':' blocked'):'')+' = '+b.total+(e.kind==='heal'?' healing':' damage')+
    (b.effectsOnly?.length?(before.tower.practice?'\nUp to two elements hit. Effects only from ':'\nTwo strongest spells hit. Effects only from ')+b.effectsOnly.map(id=>{
      const actor=before.units.find(u=>u.id===id);
      return friends[id]||(actor?nameOf(actor):id);
    }).join(', ')+'.':'');
  }).concat(own.filter(e=>e.kind==='surface'&&(e.amount||surfaceResult(e)||e.status==='ward')||e.kind==='push'||e.kind==='bounce').map(e=>e.text)).join('\n');
  const status=STATUS_DEFINITIONS.flatMap(s=>{
   const n=now.statuses[s.id],b=u.statuses[s.id];
   if(n&&(!b||n.turns>=b.turns||n.power!==b.power))return [s.name+' '+n.turns+'r'];
   if(!n&&b)return [s.name+' ended'];
   return [];
  });
  const tile=(p:Point)=>formatTile(p,before.boardRadius);
  const guarded=own.filter(e=>e.kind==='guard'&&e.to);
  const hit=own.find(e=>e.kind==='damage');
  const cell=stop&&!clash?after.cells.find(c=>key(c)===key(stop)):undefined;
  const field=cell?.ttl?fieldNote(cell.ice&&cell.terrain==='water'?'ice':cell.terrain,!!after.tower.fixed):undefined;
  const effects=amounts.flatMap(e=>e.breakdown?.sources.map(s=>({from:s.unitId,name:s.kind==='spell'&&s.spellId?getSpell(s.spellId).name:
    ({melee:'Strike',burn:'Burn',link:'Link',combo:'Combo',field:recoveryName(e.terrain),recoil:'Recoil',drain:'Drain',spell:'Spell'})[s.kind],amount:s.amount,heal:e.kind==='heal'}))??[]);
  return {id,name,label,side,owner,unit:u,field,kind,surface,amounts:effects,destination:action?.to?tile(action.to):undefined,spell,origin:at(u),release,landing:at(now),stop,target:action?.to,meeting:clash?.meeting,area,
   ...(turned?{via:action.via,carried:action.carried,relayId:action.relayId,flightFraction:clash?.flightFraction}:{}),
   move:move?.to?'Move '+tile(move.to):block&&/move/.test(block.text)?'Blocked':'Stay',
   action:kind==='fizzle'?(spell?'Cast failed':'Missed'):spell?.name??(kind==='guard'?'Guard':kind==='strike'?'Strike':'Wait'),
   note:[action?.text,clash?'Stopped in flight':action?.to?tile(action.to):'',...guarded.map(e=>e.text)].filter(Boolean).join(' · '),
   elements:action?.elements??[],before:u.hp,after:Math.max(0,now.hp),push:push?.to,
   blocked:hit?.breakdown?.prevented??0,...(hit?.breakdown?.effectsOnly?{effectsOnly:hit.breakdown.effectsOnly}:{}),contributors,detail,status};
 });
 if(usesFormation(before.tower)){
  const release=actors.map(a=>({...a.unit,...a.release}));
  for(const [i,actor] of actors.entries()){
   if(actor.kind!=='cast'||!crowded(release[i],release))continue;
   actor.crowded=true;
   const recoil=actor.amounts.find(x=>x.name==='Recoil');
   if(recoil)recoil.name=actor.spell?.selfDamage?'Crowded + recoil':'Crowded';
   actor.detail=[actor.detail,'Crowded · '+crowdTip].filter(Boolean).join('\n');
  }
 }
 const order=(a:TurnActor)=>a.side==='mine'?0:a.side==='ally'?1:2;
 actors.sort((a,b)=>order(a)-order(b));
 // Equal champion or player names must remain distinguishable in shared rooms.
 const labels=actors.map(a=>a.label);
 for(const [i,a] of actors.entries())if(labels.some((s,j)=>j!==i&&s===labels[i]&&actors[j].side===a.side)){
  const group=actors.filter((x,j)=>labels[j]===labels[i]&&x.side===a.side);
  const title=a.owner?a.owner+' · '+a.name:a.name;
  a.label=group.filter(x=>x.name===a.name).length>1?title+' '+(1+group.filter(x=>x.name===a.name).indexOf(a)):title;
 }
 // Wait until names are disambiguated. A Guard lends an element without
 // becoming a second caster or gaining a second area of effect.
 for(const a of actors){
  if(!a.via)continue;
  const relay=a.relayId?actors.find(r=>r.id===a.relayId):undefined;
  const tile=formatTile(a.via,before.boardRadius);
  const element=a.carried&&a.carried[0].toUpperCase()+a.carried.slice(1);
  const source=relay?relay.label+'’s Guard at '+tile:tile;
  a.bendNote=element?element+' from '+source+(a.meeting?' · collision':' · centre only'):'Bend at '+tile;
  if(relay&&element){
   relay.bendNote=[relay.bendNote,'Lends '+element+' to '+a.label].filter(Boolean).join(' · ');
  }
 }
 const contacts:Contact[]=[],index=new Map<string,Contact>();
 const ingredients=new Map<string,{players:Set<string>;pulses:string[];flights:number[]}>();
 function add(p:Point){
  let item=ingredients.get(key(p));
  if(!item){item={players:new Set<string>(),pulses:[],flights:[]};ingredients.set(key(p),item)}
  return item;
 }
 for(const a of actors)for(const p of a.area)add(p).players.add(a.id);
 const pulses=inhabitantPulses(before).filter(p=>events.some(e=>e.kind==='inhabitant'&&!e.interrupted&&e.speciesId===p.id));
 for(const pulse of pulses)for(const p of pulse.area)add(p).pulses.push(pulse.name);
 for(const [i,c] of clashes.entries()){
  const center={q:c.q!,r:c.r!},cells=interceptionFieldArea(before.cells,{...center,radius:c.radius??1}).map(at);
  for(const p of cells){const tile=add(p);tile.flights.push(i);for(const id of c.participants??[])tile.players.add(id)}
  const note=fieldNote(c.terrain!,!!after.tower.fixed);
  const carriedBy=actors.filter(a=>a.carried&&c.participants?.includes(a.id)).map(a=>a.id);
  contacts.push({kind:'flight',id:note.id,name:note.name,people:actors.filter(a=>c.participants?.includes(a.id)).map(a=>a.id),
   ...(carriedBy.length?{carriedBy}:{}),
   rule:note.rule,elements:c.elements??[],cells,center,meeting:c.meeting,priority:90});
 }
 const prior=new Map(before.cells.map(c=>[key(c),c]));
 const occupied=new Set(actors.map(a=>key(a.release)));
 const aims=new Set(actors.filter(a=>a.stop&&!a.meeting).map(a=>key(a.stop!)));
 // Only attribute a mix to the actual intersection, not every cast of that
 // element anywhere on the board. Distinguish residue from another player.
 for(const e of events){
  if(e.kind!=='reaction'||e.cause==='link'||!e.terrain||e.q===undefined||e.r===undefined)continue;
  const p={q:e.q,r:e.r},k=key(p),parts=ingredients.get(k),old=prior.get(k);
  if(!parts||!old)continue;
  const people=actors.filter(a=>parts.players.has(a.id));
  const carriers=people.filter(a=>a.carried&&(a.meeting||a.target&&key(a.target)===k));
  const carriedBy=carriers.map(a=>a.id);
  const arriving=people.flatMap(a=>a.elements).concat(carriers.map(a=>a.carried!),pulses.filter(b=>parts.pulses.includes(b.name)).flatMap(b=>b.elements));
  const adds=cellElements(old).some(el=>!arriving.includes(el));
  const base=adds?(old.ttl?fieldNote(activeField(old)??old.terrain,!!after.tower.fixed).name:combinationFor(cellElements(old))?.name):undefined;
  const creature=parts.pulses.join(' + ')||undefined;
  if(!adds&&!creature&&parts.flights.length===1&&people.every(a=>a.meeting))continue;
  const ids=people.map(a=>a.id),signature=JSON.stringify([e.terrain,ids,base,creature,carriedBy]);
  const priority=(occupied.has(k)?36:0)+(aims.has(k)?18:0)+(people.length>1?12:0)+(e.elements?.length??0);
  let group=index.get(signature);
  if(!group){
   const note=fieldNote(e.terrain,!!after.tower.fixed);
   group={kind:creature?'pulse':people.length>1?'overlap':base?'ground':'spell',id:note.id,name:note.name,rule:note.rule,
    ...(carriedBy.length?{carriedBy}:{}),
    people:ids,elements:e.elements??[],base,creature,cells:[],center:p,priority};
   index.set(signature,group);contacts.push(group);
  }
  if(priority>group.priority){group.priority=priority;group.center=p}
  group.cells.push(p);
 }
 const final=new Map(after.cells.map(c=>[key(c),c]));
 for(const group of contacts){
  if(group.carriedBy?.length){
   const sources=actors.filter(a=>group.carriedBy?.includes(a.id)).flatMap(a=>a.relayId?[a.relayId]:[]);
   if(sources.length)group.relayIds=[...new Set(sources)];
  }
  if(owned.some(id=>involvedIn(group,id)))group.priority+=100;
  group.time=fieldClock(group.id,group.cells,final);
  group.refresh=group.cells.every(p=>activeField(prior.get(key(p)))===group.id);
 }
 contacts.sort((a,b)=>b.priority-a.priority||b.cells.length-a.cells.length);
 return {actors,contacts};
}

export function inspectedPlay(trace:TurnTrace,chosen?:string,contactIndex?:number):TraceFocus{
 const contact=contactIndex!==undefined?trace.contacts[contactIndex]:trace.contacts.find(c=>(!chosen||involvedIn(c,chosen))&&(c.kind!=='ground'||c.priority%100>=18));
 const focus=chosen??contact?.people[0]??trace.actors.find(a=>a.kind==='cast'||a.kind==='strike')?.id??trace.actors[0]?.id;
 return {actors:trace.actors.filter(a=>contact?involvedIn(contact,a.id):a.id===focus),focus,contact};
}

/** Keep the release and the effect a player is following together when a
 * late party is too large to show all of its orders at reading size. */
export function actionPages(trace:TurnTrace,play:TraceFocus){
 if(trace.actors.length<=12)return [trace.actors];
 const involved=new Set(play.actors.map(x=>x.id));
 const rank=(a:TurnActor)=>a.id===play.focus?0:involved.has(a.id)?1:a.side==='mine'?2:a.side==='foe'?3:a.kind==='cast'?4:5;
 const actors=[...trace.actors].sort((a,b)=>rank(a)-rank(b));
 return Array.from({length:Math.ceil(actors.length/12)},(_,i)=>actors.slice(i*12,(i+1)*12));
}

/** Short, mechanical purposes are derived from the effective spell, never its title. */
export function spellPurpose(s:Spell):string{
 const tags:Record<string,string>={resolve:'Resist',burn:'Burn',wet:'Soak',blind:'Blind',chilled:'Chill',rooted:'Root',concussed:'Concuss',haste:'Haste',
  ward:'Shield',clarity:'Clarity',anchored:'Anchor',wither:'Wither'};
 if(s.wall)return 'Raise wall';
 if(s.push)return s.push>0?'Push '+s.push:'Pull '+(-s.push);
 if(s.drain)return 'Drain HP';
 if(s.steal)return 'Steal Flux';
 if(s.freeze)return 'Freeze';
 if(s.dispel)return 'Dispel';
 if(s.cleanse)return s.heal?'Heal + cure':'Cleanse';
 if(s.pierce)return 'Pierce';
 if(s.damage&&s.heal)return 'Hit + heal';
 if(s.recharge)return 'Give Flux';
 const good=s.friendly?.at(-1),bad=s.harmful?.[0];
 if(s.heal)return good?'Heal + '+(tags[good.id]??'buff'):'Heal';
 if(bad)return tags[bad.id]??'Weaken';
 if(good)return tags[good.id]??'Buff';
 if(s.bonus)return 'Bonus hit';
 if(s.selfDamage)return 'Hit + recoil';
 return s.damage?'Damage':'Field';
}
