import {forceBonus} from './element-rules.ts';
import type {Spell} from './spells-v20.ts';
import {STATUS_DEFINITIONS} from './spells-v20.ts';
import {spellProfileBands} from './spell-profile-v42.ts';

/** Use the actual profiled, affinity-adjusted spell. Summary is the base
 * rim-to-centre envelope. Target predictions still own shields and bonuses. */
export function spellReadout(spell:Spell,crowded=false){
 const bands=spellProfileBands(spell);
 const range=(stat:'damage'|'heal')=>{
  if(crowded&&spell[stat])return '1';
  const low=bands?.rim[stat]??spell[stat],high=bands?.centre[stat]??spell[stat];
  return low===high?String(high):low+'–'+high;
 };
 const effects:string[]=[];
 if(spell.damage)effects.push(range('damage')+(spell.pierce?' pierce':' dmg'));
 if(spell.heal)effects.push('Heal '+range('heal'));
 if(spell.push)effects.push((spell.push<0?'Pull ':'Push ')+Math.abs(spell.push)+forceBonus(spell));
 if(spell.wall)effects.push('Wall');
 if(spell.dispel)effects.push('Dispel');
 if(spell.freeze)effects.push('Freeze');
 if(spell.cleanse)effects.push('Cleanse');
 if(spell.recharge)effects.push('+'+spell.recharge+' Flux');
 if(spell.steal)effects.push('Steal '+spell.steal+' Flux');
 if(spell.drain)effects.push('Drain '+spell.drain);
 if(spell.selfDamage)effects.push('Self −'+spell.selfDamage+' HP');
 for(const [list,self] of [[spell.harmful,false],[spell.friendly,false],[spell.self,true]] as const){
  for(const s of list??[]){
   const label=STATUS_DEFINITIONS.find(item=>item.id===s.id)?.name??s.id;
   const line=(self?'Self ':'')+label+(s.id==='ward'&&s.power?' '+s.power:'');
   if(!effects.includes(line))effects.push(line);
  }
 }
 if(spell.bonus&&spell.bonusDamage)effects.push('+'+spell.bonusDamage+' vs '+spell.bonus);
 if(effects.length<=1&&!spell.wall&&!spell.freeze&&!spell.dispel)
  effects.push(({water:'Flood',earth:'Rough',fire:'Embers',air:'Wind',dark:'Shadow',light:'Light'})[spell.element]);
 return effects.join(' · ');
}
