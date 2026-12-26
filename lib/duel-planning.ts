import {distance,legalCasts,getSpell,STATUS_DEFINITIONS,type Point,type SimState,type SimUnit,type Order} from './tactics-v18.ts';
import {formatTile} from './board-labels-v17.ts';
import type {EndgameForecast} from './endgame-v18.ts';
import {describeSpell, type Spell} from './spells-v16.ts';
import {spellProfileLabel,spellProfileSummary,type FocusedSpell} from './spell-profile-v42.ts';
import {spellEffectLabel} from './battle-guidance-v16.ts';

// Catalogue descriptions predate the battle's affinity and footprint rules.
// Both the camp and the command bar should describe the spell actually cast.
export function spellLine(spell:Spell){
  return [spellEffectLabel(spell),spellProfileLabel(spell)].filter(Boolean).join(' · ');
}

export function spellHint(spell:FocusedSpell){
  const reach=spell.range?spell.range+' reach':'self';
  const timing=spell.cooldown?' · '+spell.cooldown+' round'+(spell.cooldown===1?'':'s')+' to recharge':'';
  const description=describeSpell(spell);
  return [
    spell.cost+' Flux · '+reach+timing,
    spell.forceFromCaster?description.replace('the aim centre','the caster'):description,
    spellProfileSummary(spell),
  ].filter(Boolean).join('\n');
}

export function ringWarning(zone:EndgameForecast,radius:number){
  const spring=formatTile(zone.centre,radius);
  if(zone.phase==='last-stand')return 'Last stand · −'+zone.damage+' HP outside '+spring+' after spells.';
  const now=zone.damage?'Red edge · −'+zone.damage+' HP after spells.':'';
  if(zone.nextChangeRound!==zone.round+1)return now;
  const next=zone.nextSafeRadius===0?'Next round · only '+spring+' is safe.':'Amber edge · −'+zone.nextDamage+' HP next round.';
  return [now,next].filter(Boolean).join(' ');
}

const tile=({q,r}:Point)=>({q,r});

// Use the same change for a hovered and a clicked destination. A queued
// spell is kept only if the new firing position supports that exact aim.
export function planLanding(state:SimState,unit:SimUnit,to:Point,order?:Order):Order{
  const move=distance(unit,to)?tile(to):undefined;
  if(order?.spellId && order.cast && legalCasts(state,unit.id,move,order.spellId).some(p=>!distance(p,order.cast!)))
    return {...order,move};
  return {unitId:unit.id,move,...(order?.guard?{guard:true}:{})};
}

export function previewStep(state:SimState,result:SimState,order:Order,old:Order|undefined,cost:number){
  const before=state.units.find(u=>u.id===order.unitId)!;
  const after=result.units.find(u=>u.id===order.unitId)!;
  const actions=result.lastResolution.filter(e=>e.unitId===before.id);
  const landed=actions.find(e=>e.kind==='move')?.to??before;
  const blocked=!!order.move && distance(landed,order.move)>0;
  const aimLost=actions.some(e=>e.kind==='fizzle');
  const hp=after.hp-before.hp;
  const action=aimLost?'Cast fizzles':old?.spellId&&!order.spellId?'Drops '+getSpell(old.spellId).name:order.spellId?getSpell(order.spellId).name:'Guard';
  const position=blocked?'Blocked · stay at '+formatTile(before,state.boardRadius):cost+' move';
  const outcomes=[position,action,after.hp===0?'KO':hp?((hp>0?'+':'')+hp+' HP'):'No HP lost'];
  if(distance(landed,after)>0)outcomes.push('Ends at '+formatTile(after,state.boardRadius));
  return {text:outcomes.join(' · '),blocked,aimLost,landed:tile(landed)};
}

export function statusGains(before:SimUnit,after:SimUnit){
  return STATUS_DEFINITIONS.filter(({id})=>{
    const incoming=after.statuses[id],current=before.statuses[id];
    return !!incoming && (!current||incoming.power>current.power||incoming.turns>Math.max(0,current.turns-1));
  });
}

export type Edit={orders:Order[];hero:string;spell?:string;mode:'move'|'choose'};
export type Draft={key:string;orders:Order[];undo:Edit[];redo:Edit[]};
export function newDraft(key:string):Draft{return {key,orders:[],undo:[],redo:[]}}
export function editOrder(draft:Draft,previous:Edit,order:Order|null):Draft{
  const remaining=draft.orders.filter(o=>o.unitId!==previous.hero);
  const orders=order?[...remaining,order]:remaining;
  return {key:draft.key,orders,undo:[...draft.undo.slice(-23),previous],redo:[]};
}
export function restoreEdit(draft:Draft,now:Edit,way:'undo'|'redo'){
  const then=draft[way].at(-1);
  if(!then)return;
  const opposite=way==='undo'?'redo':'undo';
  return {restored:then,draft:{...draft,orders:then.orders,[way]:draft[way].slice(0,-1),[opposite]:[...draft[opposite],now]}};
}
