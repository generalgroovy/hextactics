'use client';
import {spellReadout} from '../../lib/spell-readout';
import type {Spell} from '../../lib/spells-v20';
import {towerRule} from '../../lib/tower-elements';
import {towerKitLinks} from '../../lib/tower-kit-links';
import {getCreaturePerk,CREATURE_BOND_RADIUS} from '../../lib/campaign-creatures-v20';
import ElementIcon from './ElementIcon';
import SpellFootprint,{SHAPE_NAME} from './SpellFootprint';
import {CURRENT_SPELL_MODEL,profileSpell,spellProfileLabel,type SpellModel} from '../../lib/spell-profile-v42';
import {profiledEffectLabel,profiledSpellDescription} from '../../lib/spell-profile-label-v42';
import SpellProfile from './SpellProfileV42';

/** The decision summary uses the same effective spell as combat, including affinity scaling. */
export function TowerSpellPreview({spell:base,note,spellModel=CURRENT_SPELL_MODEL,partnerIds=[]}:{spell:Spell;note?:string;spellModel?:SpellModel|null;partnerIds?:readonly string[]}){
 const spell=profileSpell(base,spellModel??undefined);
 const links=towerKitLinks(base,partnerIds).slice(0,2);
 return <details className="tp23-spell" data-spell-id={spell.id} data-element={spell.element}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}
  onKeyDown={e=>{if(e.key==='Escape'&&e.currentTarget.open){e.preventDefault();e.stopPropagation();e.currentTarget.open=false}}}>
  <summary><ElementIcon spell={spell} size={22}/><span className="tp23-spell-name"><strong>{spell.name}</strong><span className="tp23-spell-stats">{spell.cost} Flux · {spell.range?`reach ${spell.range}`:'self'} · {spellProfileLabel(spell)||SHAPE_NAME[spell.shape]}</span></span><span aria-hidden="true" className="td-cost">{spell.cost}<svg viewBox="0 0 10 12" fill="currentColor"><path d="M4 0h4L5 5h4L2 12l1-5H0Z"/></svg></span><span className="tp23-spell-expand" aria-hidden="true">⌄</span><span className="tp23-spell-effect">{spellReadout(spell)}</span>{note&&<span className="tp23-spell-note" data-tip={note.startsWith('Signature')?'The creator needs 2 less affinity and 2 less Flux.':undefined}>{note}</span>}<span className="td-spell-tip"><b>{spell.name}</b><span>{spell.cost} Flux · {spell.range?'Range '+spell.range:'Self'} · {spellProfileLabel(spell)||SHAPE_NAME[spell.shape]}</span><span>{profiledEffectLabel(spell)}</span>
   {links.map(({partner,result})=><span className="td-pairing" key={result.id}>
    <span><ElementIcon element={partner.element} size={16}/> + {partner.name} → <strong>{result.name}</strong></span>
    <span>{towerRule(result.id)}</span>
   </span>)}
  </span></summary>
  <div className="tp23-spell-rules"><SpellProfile spell={spell}/><span><SpellFootprint shape={spell.shape}/>{SHAPE_NAME[spell.shape]}</span><p>{profiledSpellDescription(spell)}</p></div>
 </details>;
}

export function TowerBondPreview({perkId}:{perkId:string}){
 const perk=getCreaturePerk(perkId),effects=[perk.mechanics.heal?'+1 HP':'',perk.mechanics.flux?'+1 Flux':'',perk.mechanics.ward?'Ward 1':'',perk.mechanics.haste?'Haste':'',perk.mechanics.clarity?'Clarity':''].filter(Boolean).join(' + '),partners=perk.partnerElements.map(element=>element[0].toUpperCase()+element.slice(1)).join(' / ');
 return <details className="tp23-bond"><summary data-tip={perk.description}><strong>{perk.name}<span>Bond</span></strong><span>{effects} · needs another {partners} creature</span><small>Allies within {CREATURE_BOND_RADIUS} hexes of both · after effects</small></summary><p>{perk.description}</p></details>;
}
