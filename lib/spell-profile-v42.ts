/** New battles opt into focused areas. Absence keeps saved encounters on their
 * original footprints and effect values, including reconstructed replays. */
import {PLAYABLE_SPELLS,type Spell,type StatusApplication,type StatusId} from './spells-v20.ts';
import type {Point} from './game.ts';
import {distance} from './game.ts';
export type SpellModel='focused'|'focused-v44'|'focused-v75';
export const CURRENT_SPELL_MODEL='focused-v75' as const;
export const hasCombatLedger=(model:unknown)=>model==='focused-v44'||model===CURRENT_SPELL_MODEL;
export const isFocusedSpellModel=(model:unknown):model is SpellModel=>model==='focused'||hasCombatLedger(model);
export type FocusedSpell=Spell&{focus?:true;forceFromCaster?:true;lingers?:true};
export type FocusZone='centre'|'inner'|'rim'|'precision';
/** Deliberate single-target tools: force direction and execution stay precise. */
export const PRECISION_SPELLS:ReadonlySet<string>=new Set(['gust','gale','vacuum','undertow','immolate','shatter','reap','signature_pah_ulusz']);
const authored=new Map(PLAYABLE_SPELLS.map(s=>[s.id,s]));
const controls:readonly StatusId[]=['rooted','chilled','concussed','blind'];
export function profileSpell<T extends Spell>(spell:T,model?:SpellModel):T&FocusedSpell {
 if(!isFocusedSpellModel(model))return spell;
 // Persisted focused battles keep their original role. New battles give Light
 // a protection-breaking burst without weakening neutral ground's Clarity.
 if(hasCombatLedger(model)&&spell.id==='sunburst')spell={...spell,pierce:true,harmful:undefined,description:'Piercing Light damages enemies through Ward and cover. Allies take no direct damage; the resulting field protects either side from control.'};
 // Lines end at the aim point. Sweeps fan out from it. Rings, walls and
 // single-target spells have no varying distance from their centre.
 const lingers=model===CURRENT_SPELL_MODEL?{lingers:true as const}:{};
 if(spell.shape==='line'||spell.shape==='sweep')return model===CURRENT_SPELL_MODEL?{...spell,...lingers}:spell;
 if((spell as FocusedSpell).focus)return spell;
 if(spell.range===0||PRECISION_SPELLS.has(spell.id)||!['hex','burst'].includes(spell.shape))return spell;
 const focused={...spell,...lingers,shape:'burst' as const,radius:Math.max(2,spell.radius),focus:true as const,...(spell.shape==='hex'&&spell.push?{forceFromCaster:true as const}:{})};
 return {...focused,...(spell.creatureId&&spell.counterplay?{counterplay:focusedCounterplay(focused)}:{})};
}
/** Geometry-sensitive counterplay follows the effective area, including saved
 * focused battles. Immutable catalogue prose continues to serve old hex kits. */
export function focusedCounterplay(spell:Spell):string{
 const options:string[]=[`Spread beyond the radius-${spell.radius} area.`];
 if(spell.push)options.push('Guard reduces force; Anchored blocks it.');
 else if(spell.harmful?.some(status=>controls.includes(status.id)))options.push('Clarity or Resolve blocks direct control.');
 else if(spell.harmful?.some(status=>status.id==='burn'))options.push('Wet prevents Burn.');
 else if(spell.steal)options.push('Spend Flux before theft.');
 else if(spell.pierce)options.push('Ward does not stop its piercing damage.');
 else if(spell.heal||spell.recharge||spell.friendly?.length)options.push(spell.selfDamage?'Pressure the caster: support costs its own health.':'Separate the group to limit shared support.');
 else if(spell.drain)options.push('Prevent spell damage to deny its healing.');
 else if(spell.bonus==='wet')options.push('Avoid being Wet before the exchange.');
 else if(spell.bonus==='wither')options.push('Cleanse Wither before the exchange.');
 else if(spell.cooldown)options.push(`Counterattack during its ${spell.cooldown}-round cooldown.`);
 return options.join(' ');
}
/** Broadening an aimed hex must preserve its original caster-relative force. */
export function forceOrigin(spell:Spell,caster:Point,target:Point):Point {
 return !(spell as FocusedSpell).forceFromCaster&&(spell.shape==='ring'||spell.shape==='burst')?target:caster;
}
export function focusZone(spell:Spell,target:Point,cell:Point):FocusZone {
 if(!(spell as FocusedSpell).focus)return 'precision';
 const radius=distance(target,cell);return radius===0?'centre':radius===1?'inner':'rim';
}
/** Remaining planning turns. The resolver also counts the impact exchange
 * for ground, while newly inflicted statuses skip that first countdown. */
export const castTurns=(aim:Point,cell:Point)=>Math.max(1,3-distance(aim,cell));
type Ground=Point&{terrain:string;ice?:boolean;ttl?:number};
export function timedField<T extends Ground>(before:Ground,result:T,centres:readonly Point[]):T {
 if(!centres.length||!result.ttl||result.ttl===1)return result; // single-use reactions
 const same=before.terrain===result.terrain&&!!before.ice===!!result.ice;
 const turns=centres.reduce((best,p)=>Math.max(best,castTurns(p,result)),0);
 // A new hit cannot shorten the same field. Its old clock still ticks this turn.
 return {...result,ttl:Math.max(turns+1,same?before.ttl??0:0)};
}
export function castCentres(arrivals:readonly {spell:FocusedSpell;target:Point}[],clashes:readonly Point[]):Point[] {
 return [...arrivals.filter(c=>c.spell.lingers).map(c=>c.target),...clashes];
}
export const effectOpacity=(turns:number)=>turns>=3?1:turns===2?.7:turns===1?.4:.18;
export const statusTurnLimit=(model:unknown,id:StatusId)=>{
 if(controls.includes(id))return 1;
 if(id==='resolve')return 2;
 return model===CURRENT_SPELL_MODEL?4:['burn','ward'].includes(id)?2:3;
};
export const durationGuide='Deeper colour lasts longer. Ground lasts 3 turns at the centre, 2 in the next ring and 1 at the edge. Trained statuses can last an extra turn. Control lasts 1 turn. Single-use reactions disperse on impact.';
const half=(value:number)=>value>0?Math.max(1,Math.floor(value/2)):0;
/** Actor-local direct effects. Terrain ingredients always cover the full area. */
export function spellAtCell<T extends Spell>(spell:T,target:Point,cell:Point):T {
 const zone=focusZone(spell,target,cell);
 if((spell as FocusedSpell).lingers&&zone!=='rim'){
  const turns=castTurns(target,cell);
  // Keep the rank-four duration improvement on full-strength hits. Compare
  // with the actual base effect so a naturally two-turn spell gets no bonus.
  const base=authored.get(spell.id);
  const timed=(kind:'harmful'|'friendly')=>spell[kind]?.map(status=>{
   if(controls.includes(status.id)||status.id==='resolve')return status;
   const original=base?.[kind]?.find(effect=>effect.id===status.id);
   const trained=turns>1&&original&&status.turns>original.turns;
   return {...status,turns:turns+(trained?1:0)};
  });
  spell={...spell,harmful:timed('harmful'),friendly:timed('friendly')};
 }
 if(zone==='precision'||zone==='inner')return spell;
 if(zone==='centre'){
  const longer=(values:readonly StatusApplication[]|undefined)=>values?.map(status=>({...status,turns:Math.min(controls.includes(status.id)?1:['ward','burn'].includes(status.id)?2:3,status.turns+1)}));
  return {...spell,damage:spell.damage>0?spell.damage+1:0,heal:spell.heal>0?spell.heal+1:0,...(!(spell as FocusedSpell).lingers&&!spell.damage&&!spell.heal?{harmful:longer(spell.harmful),friendly:longer(spell.friendly)}:{})};
 }
 const rimStatuses=(values:readonly StatusApplication[]|undefined)=>values?.filter(status=>!controls.includes(status.id)).map(status=>({...status,turns:1,...(status.power?{power:half(status.power)}:{})}));
 return {...spell,damage:half(spell.damage),heal:half(spell.heal),bonusDamage:half(spell.damage+(spell.bonusDamage??0))-half(spell.damage),harmful:rimStatuses(spell.harmful),friendly:rimStatuses(spell.friendly)};
}
export function hasCentreBonus(spell:Spell):boolean {
 if(!(spell as FocusedSpell).focus)return false;
 const centre=spellAtCell(spell,{q:0,r:0},{q:0,r:0});
 return centre.damage>spell.damage||centre.heal>spell.heal||(['harmful','friendly'] as const).some(kind=>(centre[kind]??[]).some((status,index)=>status.turns>(spell[kind]?.[index]?.turns??0)));
}
export function spellProfileSummary(spell:Spell):string {
 if((spell as FocusedSpell).lingers){
  if(!(spell as FocusedSpell).focus)return 'Fields and ongoing effects last 3 turns at the target, 2 alongside it and 1 farther away. Control lasts 1 turn.';
  return [spell.damage?'+1 centre damage.':'',spell.heal?'+1 centre healing.':'','Full strength in the next ring. Half damage and healing at the edge, with no direct control.',durationGuide].filter(Boolean).join(' ');
 }
 if(!(spell as FocusedSpell).focus)return '';
 const centre=hasCentreBonus(spell)?`Centre bonus · ${spell.damage||spell.heal?[spell.damage?'+1 damage':'',spell.heal?'+1 healing':''].filter(Boolean).join(' and '):'statuses last +1 round within normal caps'}. Inner ring: full effect.`:'Centre and inner ring: full effect.';
 return `${centre} Rim: half damage/healing, one-round statuses at half power, no direct control. Terrain covers the area.`;
}
export function spellProfileLabel(spell:Spell):string {
 return (spell as FocusedSpell).focus?`Radius ${spell.radius}${hasCentreBonus(spell)?' · centre bonus':''}`:'';
}
export function spellProfileBands(spell:Spell):{centre:Spell;inner:Spell;rim:Spell}|null {
 return (spell as FocusedSpell).focus?{centre:spellAtCell(spell,{q:0,r:0},{q:0,r:0}),inner:spellAtCell(spell,{q:0,r:0},{q:1,r:0}),rim:spellAtCell(spell,{q:0,r:0},{q:2,r:0})}:null;
}

/** Firefly Flash dazzles before its own neutral Light settles. Prior Light,
 * friendly illumination, Cleanse and Resolve keep their normal protection.
 * Rim actors never take direct control and still receive the field effect. */
export function arrivalStatuses(statuses:readonly StatusApplication[]|undefined,terrain:string,
    before:string,spells:readonly {spell:Spell}[],friendly:readonly {spell:Spell}[]){
  if(terrain!=='light'||before==='light'||friendly.some(c=>c.spell.element==='light'))return statuses??[];
  const flash=spells.some(c=>c.spell.id==='signature_crokeh_taas'&&c.spell.harmful?.some(s=>s.id==='blind'));
  return flash ? (statuses??[]).filter(s=>s.id!=='clarity') : statuses??[];
}
