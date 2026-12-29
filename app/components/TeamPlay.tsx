import {reactionCue} from '../../lib/turn-counterplay';
import {getSpell} from '../../lib/spells-v20';
import type {jointAim} from '../../lib/tower-intent';
import type {Point} from '../../lib/game';
import {spellAP} from '../../lib/tower-stamina';
import ElementIcon from './ElementIcon';
import {ink} from './CombatText';
import './team-play.css';

type Offer=NonNullable<ReturnType<typeof jointAim>>;
export function TeamPlay({offer,target,partner,onPreview,onChoose}:{
 offer:Offer;target?:string;partner?:string;onPreview:(point:Point|null)=>void;onChoose:()=>void;
}){
 const {effect,area,at,spellId,scroll,tile,partnerSpell,flux,alreadyLinked}=offer;
 const spell=getSpell(spellId);
 const sourceGround=!partner&&offer.base;
 const cue=offer.field&&reactionCue(offer.field,offer.refresh);
 const use=cue&&cue.effect;
 const cost=spellAP(spellId,scroll)+' AP'+(flux>0?' · '+flux+' Flux':'');
 const aim='Aim '+spell.name+(scroll?' scroll':'');
 const where=target?target+' · '+tile:tile;
 const source=partnerSpell;
 const recipe=[source,spell.name,...new Set(offer.extraSources)].filter(Boolean).join(' + ');
 const reach=effect.name+' · '+area+(area===1?' hex':' hexes');
 const bonus=alreadyLinked?'Already included · one +1 per rival':effect.combo?'Combo +1 after protection, once per rival':'';
 const hint=[recipe+' → '+reach, effect.rule,alreadyLinked?'Combo already counted':'',...offer.otherFields.slice(0,1)].filter(Boolean).join('\n');
 const label=[aim,partner?'with '+partner:sourceGround?'on '+sourceGround:'',where,reach,bonus,cost,use,effect.rule].filter(Boolean).join(' · ');
 return <button type="button" className="hx-team-play" data-tip={hint} aria-label={label} data-partner={offer.partner}
  onPointerEnter={()=>onPreview(at)} onPointerLeave={()=>onPreview(null)}
  onFocus={()=>onPreview(at)} onBlur={()=>onPreview(null)} onClick={()=>{onPreview(null);onChoose()}}>
  {partner?<span className="hx-partner">With {partner}</span>:sourceGround?<span className="hx-partner">On {ink(sourceGround)}</span>:null}
  <span className="hx-pair-icons" aria-hidden="true">{effect.ingredients?.map(e=><ElementIcon key={e} element={e} size={20}/>)}</span>
  <b className="hx-mix-name">{ink(effect.name)}</b>
  {effect.combo&&!alreadyLinked&&<strong className="hx-bonus">+1</strong>}
  <span className="hx-cell">→ {tile}</span>
  {target&&<span className="hx-victim">{target}</span>}
  {use&&<span className="hx-mix-use">{ink(use)}</span>}
  <span className="hx-send"><b>{aim}</b><span>{cost}</span></span>
 </button>;
}
