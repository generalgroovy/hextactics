import type {ScoutCard,ScoutPlay} from '../../lib/tower-battle-scout';
import type {GroundPlay} from '../../lib/tower-ground-play';
import {getSpell} from '../../lib/spells-v20';
import type {Order} from '../../lib/tactics-v22';
import './scout-play.css';
import {ink} from './CombatText';
import {scoutCost,type ScoutMode} from '../../lib/tower-stamina';

function Eye(){
 return <svg viewBox="0 0 24 16" width="21" height="14" aria-hidden="true" fill="currentColor">
  <path d="M0 6h2V4h3V2h3V0h8v2h3v2h3v2h2v4h-2v2h-3v2h-3v2H8v-2H5v-2H2v-2H0z"/>
  <path fill="#132632" d="M4 6h3V4h10v2h3v4h-3v2H7v-2H4z"/>
  <path d="M10 4h4v2h2v4h-2v2h-4v-2H8V6h2z"/><path fill="#fff5c3" d="M13 4h3v3h-3z"/>
 </svg>;
}

const choices=[
 ['move','Move','See the landing hex. Aim ahead of a moving rival.'],
 ['spell','Spell','Identify the spell, Strike or Guard. Spread out against wide attacks.'],
 ['aim','Target','Mark the target hex. Range and effect stay hidden.'],
 ['full','Full plan','See the landing and attack area. Look for a dodge or a shot that intercepts it.'],
 ['assist','Complete','Finish your ally’s report. Everyone in this room sees the full plan.']
] as const;
export function ScoutChoices({name,spare,assist,onScout}:{name:string;spare:number;assist:boolean;onScout:(mode:ScoutMode)=>void}){
 return <div className="scout-menu" role="group" aria-label={'Scout '+name}>
  {choices.filter(([mode])=>assist===(mode==='assist')).map(([mode,label,hint])=>{
   const cost=scoutCost(mode),blocked=spare<cost;
   return <button key={mode} type="button" className="scout-option" data-mode={mode}
    data-tip={(blocked?'Free '+(cost-spare)+' AP first. ':'')+hint+' One scout per player each round.'}
    aria-label={label+' · '+cost+' AP'} aria-disabled={blocked} onClick={()=>{if(!blocked)onScout(mode)}}>
     <b>{label}</b><span>{cost} AP</span></button>
  })}
 </div>;
}

export function ScoutPlayButton({play,onChoose,onPreview}:{
 play:ScoutPlay|GroundPlay;onChoose:()=>void;onPreview?:(order?:Order)=>void;
}){
 const counter=play.kind==='intercept'&&play.order.spellId?getSpell(play.order.spellId).name:undefined;
 const call=counter?counter+' + '+play.source:play.source;
 const result=counter?play.label.replace(/^Intercept · /,'→ '):play.label;
 const cost=play.ap+' AP'+(play.flux?' · '+play.flux+' Flux':'');
 const preview=()=>onPreview?.(play.order),clear=()=>onPreview?.();
 return <button type="button" className="scout-play" data-response={play.kind}
   data-tip={play.tip+'\nDraft only · other orders can change.'}
   aria-label={[call,play.label,cost,play.tip,'Add to plan'].join(' · ')}
   onPointerEnter={preview} onPointerLeave={clear} onFocus={preview} onBlur={clear}
   onClick={()=>{clear();onChoose()}}>
   <span>{!['brace','flow','relief','shove'].includes(play.kind)&&<Eye/>}{ink(call)}</span>
   <strong>{ink(result)}</strong>
   <small>{cost}</small>
 </button>;
}

type Props={revealed?:boolean;name:string;enabled:boolean;ready:boolean;afford:boolean;open:boolean;card?:ScoutCard;ally?:boolean;onOpen:()=>void;onFocus:(card:ScoutCard)=>void};
export function ScoutButton({revealed,name,enabled,ready,afford,open,card,ally,onOpen,onFocus}:Props){
 if(card){
  const route=[card.destination&&'Move to '+card.destination,card.mode==='move'&&card.destination?'':card.label+(card.aim?' at '+card.aim:'')].filter(Boolean).join(' → ');
  const prefix=card.regroup?'Regrouped · free plan · ':revealed?'Revealed plan · ':card.assistSeat!==undefined?'Team scouted ':ally?'Ally scouted ':'Scouted ';
  const hint=prefix+name+' · '+route+(card.guard?' · Blocks 1 damage and restores Flux':card.spell?' · '+card.spell.description:'')+(card.mode==='aim'&&card.aim?' · Only the target is known':'')+' · Click to frame this plan';
  return <button type="button" className="fs-intel" data-scout="known" data-regroup={card.regroup} data-revealed={revealed} aria-label={hint} data-tip={hint} onClick={()=>onFocus(card)}>
    <span><Eye/>{ink(card.label)}</span>
    {card.guard&&!card.destination&&<small>Block 1</small>}
    {card.mode==='spell'&&card.spell&&<small>{card.spell.shape==='burst'?'Radius '+card.spell.radius:card.spell.shape}</small>}
    {(card.destination||card.aim)&&<small>{[card.destination&&'↝ '+card.destination,card.aim&&'◎ '+card.aim].filter(Boolean).join('  ')}</small>}
  </button>;
 }
 if(!ready)return null;
 return <button type="button" className="fs-intel" data-scout="ready" onClick={onOpen} disabled={!enabled} aria-expanded={open}
  aria-label={'Scout '+name} data-tip={afford?'Choose a clue for 1 AP or the full plan for 2. Everyone in the fight sees it.':'Free 1 AP on the selected fighter. Shorten the move or change the action.'}>
  <span><Eye/>Scout</span><small>1–2 AP</small>
 </button>;
}
