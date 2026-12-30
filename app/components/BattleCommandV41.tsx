"use client";
import {spellReadout} from '../../lib/spell-readout';
import {ink} from './CombatText';
import {definitions} from './GameHints';
import {elementGuide} from '../../lib/trail-guidance';
import type {CSSProperties,ReactNode} from 'react';
import type {Element,Point} from '../../lib/game';
import type {Spell,StatusId,Status} from '../../lib/spells-v20';
import type {TargetImpactPreview} from '../../lib/target-impact-v41';
import {orderReadout,displacementReadouts,compactImpactReadout} from '../../lib/battle-command-v41';
import {spellEffectLabel} from '../../lib/battle-guidance-v16';
import {ELEMENT_STYLE} from '../../lib/presentation';
import {BattleInsight,CombatVitals,StatusChips} from './BattleInsightV24';
import ElementIcon from './ElementIcon';
import SpellFootprint,{SHAPE_NAME} from './SpellFootprint';
import {profileSpell,spellProfileLabel,type SpellModel} from '../../lib/spell-profile-v42';
import {profiledEffectLabel,profiledSpellDescription} from '../../lib/spell-profile-label-v42';
import SpellProfile from './SpellProfileV42';
import './round-explanation-v44.css';

export type BattleCommandSpell={ap?:number;spell:Spell;cost:number;available:boolean;reason?:string;recovery?:number};
export type BattleCommandProps={
 lesson?:{danger:boolean;result:string;floor:1|2};
 name:string;identity:string;portrait:ReactNode;unit:{hp:number;maxHp:number;flux:number;maxFlux:number;statuses:Partial<Record<StatusId,Status>>;affinities:Partial<Record<Element,number>>};
 spells:BattleCommandSpell[];selectedSpellId?:string;kind:'move'|'cast';movement:number;disabled:boolean;locked?:boolean;
 crowded?:boolean;guardDetail?:string;stamina?:ReactNode;melee?:ReactNode;strikeName?:string;
 bend?:ReactNode;bendStep?:'corner'|'target';via?:Point;
 order?:{strike?:string;move?:Point;cast?:Point;spellId?:string;guard?:boolean};formatPoint:(point:Point)=>string;spellName:(id:string)=>string;
 decision?:import('../../lib/tower-decision').TowerDecision;onEditAction?:()=>void;
 onInspect:()=>void;onMove:()=>void;onGuard:()=>void;onSpell:(id:string)=>void;onCancelMove:()=>void;onClear:()=>void;onNext:()=>void;
 onUndo:()=>void;onRedo?:()=>void;canUndo:boolean;canRedo?:boolean;canNext:boolean;nextActor?:string;onCommit:()=>void;commitDisabled?:boolean;commitLabel:string;commitNote:string;
 aim?:Point;areaCount?:number;friendlyNames?:string[];outcome?:ReactNode;compactEffect?:string;impact?:TargetImpactPreview|null;forecast?:ReactNode;extra?:ReactNode;spellModel?:SpellModel;
};

function FieldForecast({changes}:{changes:NonNullable<TargetImpactPreview['fieldChanges']>}){
 if(!changes.length)return null;
 const visible=changes.slice(0,2);
 return <section className="bc44-field-forecast" aria-label="Projected terrain changes">
  <header><strong>Terrain change</strong><small>Forecast · rivals can alter it</small></header>
  <ul>{visible.map(change=><li key={`${change.before}:${change.after}:${change.duration??0}`}>
   <div><strong>{change.before} <span aria-hidden="true">→</span> {change.after}</strong><small>{change.count} hex{change.count===1?'':'es'}{change.duration?` · ${change.duration} exchanges`:''}</small></div>
   <p>{ink(change.rule)}</p>
  </li>)}</ul>
  {changes.length>visible.length&&<small className="bc44-field-more">+{changes.length-visible.length} more terrain changes · open details below</small>}
 </section>;
}

export function TargetReadout({preview,formatPoint=(point:Point)=>`${point.q}, ${point.r}`}:{preview:TargetImpactPreview;formatPoint?:(point:Point)=>string}){
 return <div className="bc41-impact" aria-label="Known volley effects">
  <details className="bc44-preview-assumptions"><summary className="bc41-conditional">If targets stay</summary><p>Uses your current orders and shared allied drafts. Enemy movement and spells can change the result.</p><p>Damage ranges include possible enemy Guard. Recovery is before the health cap. Burn, recoil, drain and closing ground are shown after resolution.</p><p>Displacement assumes the target survives. A blocked landing can change a cast&apos;s reach.</p></details>
  {preview.blocked?<strong className="bc41-warning">Blocked landing · spell may fail</strong>:<>
   {preview.cancelled&&<strong className="bc41-collision">{preview.collisionName??'Elemental collision'} · projectiles meet</strong>}
   {preview.targets.length?<ul>{preview.targets.map(target=><li key={target.id} data-ally={target.ally}>
    <strong>{target.name}{target.ally?' · ally':''}</strong><span>
     {target.damage.max>0&&<b className="bc41-damage">{target.damage.min===target.damage.max?target.damage.max:`${target.damage.min}–${target.damage.max}`} spell dmg{target.combo?' · includes Combo +1':''}</b>}
     {target.healing>0&&<b className="bc41-heal">+{target.healing} recovery</b>}
     {target.statuses.length>0&&<span>{target.statuses.join(' · ')}</span>}
     {!target.damage.max&&!target.healing&&!target.statuses.length&&!target.displacement&&<span>No spell damage</span>}
     {target.displacement&&<span className="bc42-force" aria-label={`${target.name} displacement if still standing`}><small>If still standing</small>{displacementReadouts(target.displacement,formatPoint).map(branch=><span key={branch.label}><b>{branch.label}</b> {branch.text}</span>)}</span>}
    </span>
   </li>)}</ul>:<span>No fighters in this area</span>}
   {!!preview.fieldChanges?.length&&<FieldForecast changes={preview.fieldChanges}/>}
   {!!preview.fieldChanges?.length&&<details className="bc44-field-changes"><summary>Terrain · {preview.fieldChanges[0].before} → {preview.fieldChanges[0].after}{preview.fieldChanges.length>1?` · +${preview.fieldChanges.length-1} changes`:''}</summary><ul>{preview.fieldChanges.map((field,index)=><li key={index}><strong>{field.before} → {field.after} · {field.count} hex{field.count===1?'':'es'}</strong><span>{ink(field.rule)}</span>{field.before!=='Ground'&&<small>Replaces: {field.previousRule}</small>}{field.duration&&<small>{field.duration} exchanges · either team</small>}</li>)}</ul></details>}
  </>}
 </div>;
}

export default function BattleCommandV41(props:BattleCommandProps){
 const choices=props.spells.map(choice=>({...choice,spell:profileSpell(choice.spell,props.spellModel)}));
 const selected=choices.find(choice=>choice.spell.id===props.selectedSpellId),spell=selected?.spell;
 const regular=orderReadout(props.order,props.spellName,props.formatPoint),readout=props.strikeName?{...regular,queued:true,action:'Strike → '+props.strikeName}:regular,hasOrder=!!(props.order?.strike||props.order?.move||props.order?.cast||props.order?.guard);
 const settled=props.decision?.step==='review'||!!(props.locked&&props.decision&&hasOrder);
 const moveLabel=props.order?.move?props.formatPoint(props.order.move):'Stay';
 const cannotMove=props.movement===0||props.decision?.step==='act'&&props.kind==='move';
 const choosing=props.decision?.step==='act';
 const stopReason=props.unit.statuses.rooted?'Rooted prevents movement this round.':'No movement available this round.';
 const compactTitle=props.strikeName?readout.action:props.locked?'Orders locked':props.kind==='move'?cannotMove?'Cannot move this round':`Move · ${props.movement} effort`:spell?.name??'Choose a spell';
 const compactDetail=props.compactEffect??(props.strikeName?'2 damage · stay adjacent':props.locked?readout.action:props.kind==='move'?cannotMove?'Choose a spell or Guard.':hasOrder?`${readout.movement} · ${readout.action}`:'Choose a teal landing, then aim a spell':!selected?.available?selected?.reason??'Unavailable this turn':props.friendlyNames?.length&&!props.impact?.cancelled?`Friendly fire · ${props.friendlyNames.join(', ')}`:compactImpactReadout(props.impact)??(spell?profiledEffectLabel(spell):'Choose a spell'));
 if(props.lesson){
  const done=!!(props.order?.guard||props.order?.cast),moving=props.kind==='move'&&!done;
  const first=choices.find(c=>c.available)??choices[0];
  const reset=()=>{props.onClear();props.onMove()};
  const note=props.locked?'Your friend can still see your plan.':done?props.order?.guard?'Guard reduces damage and restores Flux.':
    props.order?.spellId?props.spellName(props.order.spellId)+' → '+props.formatPoint(props.order.cast!):'':
    moving?cannotMove?'Stay here to cast a spell.':'Pick a teal tile or stay here. Everyone moves first.':
    !selected?.available?'Guard to recover Flux for spells.':'Aim at a rival in reach. Both sides cast together.';
  return <section className="bc41-command th-orders" aria-label={props.name+' orders'}>
   <div className="bc41-fighter"><button className="bc41-identity" onClick={props.onInspect} aria-label={'Inspect '+props.name}>
    <span className="bc41-portrait">{props.portrait}</span><span><strong>{props.name}</strong><CombatVitals unit={props.unit}/></span>
   </button></div>
   <StatusChips statuses={props.unit.statuses} label={props.name+' conditions'}/>
   <div className="th-order-title"><b>{props.locked?'Waiting for friends':done?'Plan ready':moving?'1 · Move':'2 · Aim'}</b>
    <p>{note}</p>
   </div>
   {!done&&<small data-danger={props.lesson.danger} className="th-rival">{props.lesson.danger?cannotMove?'Red tiles will be hit. Guard to take less damage.':'Move out of red tiles before spells land.':'The enemy guards this turn and takes less damage.'}</small>}
   {moving?<button type="button" disabled={props.disabled||!first} onClick={()=>props.onSpell(first.spell.id)}>Stay here</button>:!done?<>
    {choices.map(({spell,available,cost,reason})=><button type="button" className="th-spell" key={spell.id}
     onClick={()=>props.onSpell(spell.id)} disabled={props.disabled||!available} aria-pressed={props.selectedSpellId===spell.id} data-tip={reason??profiledSpellDescription(spell)}>
      <ElementIcon spell={spell} size={22}/><strong>{ink(spell.name)}<span className="hx-effect">{spellReadout(spell)}</span></strong><small>{cost} Flux</small></button>)}
    <button type="button" disabled={props.disabled} onClick={props.onGuard} data-tip="Take less damage and recover Flux, the energy for spells.">Guard · recover Flux</button>
   </>:null}
   {!!props.lesson.result&&<p className="th-after" role="status">{ink(props.lesson.result)}</p>}
   {done&&!props.locked&&<button type="button" className="s18-primary" disabled={props.disabled} onClick={props.onCommit}>{props.commitLabel}</button>}
   {!moving&&!props.locked&&<button type="button" className="th-undo" disabled={props.disabled} onClick={reset}>Change plan</button>}
  </section>;
 }
 return <section className="bc41-command" aria-label={`${props.name} orders`}>
  <div className="bc41-fighter">
   <button className="bc41-identity" onClick={props.onInspect} aria-label={`Inspect ${props.name}`}>
    <span className="bc41-portrait">{props.portrait}</span><span><strong>{props.name}</strong><small>{props.identity} <span aria-hidden="true">↗</span></small><CombatVitals unit={props.unit}/></span>
   </button>
   <div className="bc41-affinities" aria-label="Element affinities">{Object.entries(props.unit.affinities).filter(([,rank])=>rank&&rank>0).map(([element,rank])=><span key={element} tabIndex={0} data-tip={`${element} ${rank} · ${elementGuide[element as Element]} ${definitions.Affinity}`}><ElementIcon element={element as Element} size={17} label={`${element} affinity ${rank}`}/><b>{rank}</b></span>)}</div>
  </div>
  <StatusChips statuses={props.unit.statuses} label={`${props.name} conditions`}/>
  {props.stamina}
  {settled?<div className="hx-plan-review" aria-label="Planned order">
   <button type="button" disabled={props.disabled||cannotMove} onClick={props.onMove} data-tip="Choose a new starting tile and action.">
    <span>{props.order?.move?'Move to '+moveLabel:'Stay here'}</span>{!props.disabled&&!cannotMove&&<b>Edit</b>}
   </button>
   <button type="button" className="hx-edit-shot" disabled={props.disabled} onClick={props.onEditAction} data-tip="Keep your move and choose a new action.">
    <span>{ink(readout.action)}{props.via?' via '+props.formatPoint(props.via):''}</span>{!props.disabled&&<b>Edit</b>}
   </button>
  </div>:<>
  <div className="bc41-actions" data-bend={props.bend?'yes':undefined}>
   <button disabled={props.disabled||cannotMove} aria-pressed={!settled&&!cannotMove&&props.kind==='move'} onClick={props.onMove}
    data-tip={cannotMove?stopReason+' Choose a spell or Guard.':'Choose a landing. Rough ground costs extra movement. Everyone moves before casting.'}>
    <b>{props.decision&&props.order?.move?'Edit move':'Move'}</b><small>{props.order?.move&&props.decision?moveLabel:cannotMove?props.unit.statuses.rooted?'Rooted':'Unavailable':props.stamina?'1–2 AP':props.movement}</small>
   </button>
   <button disabled={props.disabled} aria-pressed={!!props.order?.guard} onClick={props.onGuard} data-tip={props.guardDetail??definitions.Guard}><b>Guard</b><small>{props.stamina?'0 AP':'Recover · resist'}</small></button>
   {props.bend}
  </div>
  {props.melee}
  <div className="s18-spells bc41-spells" data-count={choices.length} aria-label="Spells">{choices.map(({spell,cost,available,reason,recovery,ap},index)=><button type="button" key={spell.id} disabled={props.disabled} aria-disabled={props.decision?(!available||props.disabled):undefined} aria-pressed={!choosing&&props.kind==='cast'&&props.selectedSpellId===spell.id} className={available?'':'is-unready'} style={{'--element':ELEMENT_STYLE[spell.element].color} as CSSProperties} aria-label={`${index+1}. ${spell.name}. ${cost} Flux. ${spell.range?`${spell.range} reach`:'Self'}. ${SHAPE_NAME[spell.shape]} area. ${props.crowded?spellReadout(spell,true)+' · Cast costs 2 HP':profiledEffectLabel(spell)}. ${reason??''}`} data-tip={[reason,ap&&ap+' AP · '+cost+' Flux · '+(spell.range?spell.range+' reach':'Self'),props.crowded?spellReadout(spell,true)+' · Cast costs 2 HP':profiledEffectLabel(spell),elementGuide[spell.element]].filter(Boolean).join('\n')} onClick={()=>{if(available||!props.decision)props.onSpell(spell.id)}}>
   <ElementIcon element={spell.element} spell={spell} size={22}/><strong>{ink(spell.name)}</strong><SpellFootprint shape={spell.shape}/>{ap?<small className="fs-price">{recovery?'Ready in '+recovery+' turn'+(recovery===1?'':'s'):!available&&props.unit.flux<cost?'Need '+(cost-props.unit.flux)+' more Flux':!available&&reason?.includes(' AP')?'Need '+ap+' AP':<><span>{ap} AP</span><span>{cost} Flux</span></>}</small>:<small>{recovery?`${recovery}r recovery`:`${cost} Flux`} · {spell.range?`${spell.range} reach`:'Self'}</small>}<span className="bc41-spell-effect" data-purpose={ap?true:undefined}>{ap?spellReadout(spell,props.crowded):spellProfileLabel(spell)||spellEffectLabel(spell)}</span>
  </button>)}</div>
  </>}
  <div className="bc41-mobile-preview" data-show={!!(props.kind==='cast'||hasOrder||props.locked||!props.stamina)}>
   <BattleInsight className={props.kind==='cast'&&(!selected?.available||props.friendlyNames?.length&&!props.impact?.cancelled)?'bc41-compact-warning':''} ariaLabel={`${compactTitle}. ${compactDetail}. Inspect action and queued order.`} title={compactTitle} label={<span><strong>{compactTitle}{props.kind==='cast'&&props.aim?` · ${props.formatPoint(props.aim)}`:''}<b aria-hidden="true">ⓘ</b></strong><small>{ink(compactDetail)}</small></span>}>
    {props.kind==='cast'&&spell?<><p>{selected?.cost} Flux · {spell.range?`${spell.range} reach`:'Self'} · {spellProfileLabel(spell)||SHAPE_NAME[spell.shape]}</p><SpellProfile spell={spell}/><p>{profiledSpellDescription(spell)}</p>{!selected?.available&&<p className="bc41-warning">{selected?.reason}</p>}{props.friendlyNames?.length&&!props.impact?.cancelled?<p className="bc41-warning">Friendly fire · {props.friendlyNames.join(', ')}</p>:null}{props.impact&&<TargetReadout preview={props.impact} formatPoint={props.formatPoint}/>}</>:<p>{cannotMove?stopReason+' Choose a spell or Guard.':'Choose a teal landing. Movement happens before every fighter casts.'}</p>}
    {props.outcome}{props.forecast}
    {hasOrder&&<><p><strong>{readout.movement}</strong><br/>{ink(readout.action)}</p><div className="bc41-insight-order-tools">{props.order?.move&&<button disabled={props.disabled} onClick={props.onCancelMove}>Cancel move</button>}<button disabled={props.disabled} onClick={props.onClear}>Clear order</button></div></>}
   </BattleInsight>
  </div>
  <div className="bc41-preview s18-aim-summary" data-kind={props.kind} aria-live="polite">
   {props.outcome??(settled?<strong>{ink(readout.action)}</strong>:choosing?<strong>Choose an action or Guard</strong>:props.strikeName?<strong>{ink(readout.action)}</strong>:props.locked?<strong>{props.commitLabel==='Ready'?'Waiting for friends':props.commitLabel}</strong>:props.kind==='move'?<><strong>{cannotMove?'Cannot move this round':'Choose a landing'}</strong><small>{cannotMove?'Choose a spell or Guard.':'Teal dots · choose a spell to stay'}</small></>:spell&&<>
    <div className="bc41-spell-heading"><SpellFootprint shape={spell.shape}/><strong>{ink(spell.name)}</strong><small>{SHAPE_NAME[spell.shape]}</small></div>
    <SpellProfile spell={spell}/>
    <small className="bc41-selected-effect">{profiledEffectLabel(spell)}</small>
    {!selected?.available?<strong className="bc41-warning">{selected?.reason??'Unavailable this turn'}</strong>:<small>{props.bendStep==='corner'?'Pick the turn in the shot':props.aim?`${props.areaCount??0} hexes · ${props.formatPoint(props.aim)}`:props.bendStep?'Choose where the shot lands':'Aim at a gold diamond · stripes show the area'}</small>}
    {props.friendlyNames?.length&&!props.impact?.cancelled?<strong className="bc41-warning">Friendly fire · {props.friendlyNames.join(', ')}</strong>:null}
    {props.impact&&<TargetReadout preview={props.impact} formatPoint={props.formatPoint}/>}
   </>)}
   {props.forecast}
  </div>
  {hasOrder&&!props.decision&&<div className="bc41-queued" data-ready={readout.queued} aria-label="Queued order"><span>{readout.movement}</span><strong>{ink(readout.action)}</strong></div>}
  {!settled&&props.extra}
  {hasOrder&&(!props.decision||settled)&&!props.locked&&<div className="bc41-order-tools">{props.order?.move&&<button disabled={props.disabled} onClick={props.onCancelMove}>{props.decision?'Stay here':'Cancel move'}</button>}<button disabled={props.disabled} onClick={props.onClear}>{props.decision?'Clear':'Clear order'}</button></div>}
  <div className="bc41-footer s18-command-dock">
   <div className="bc41-history"><button disabled={props.disabled||!props.canUndo} onClick={props.onUndo} aria-label="Undo order" data-tip="Undo · U">↶</button>{props.onRedo&&<button disabled={props.disabled||!props.canRedo} onClick={props.onRedo} aria-label="Redo order" data-tip="Redo">↷</button>}</div>
   {props.canNext&&<button disabled={props.disabled} className="bc41-next" data-pending={!!props.nextActor} aria-label={props.nextActor??'Next fighter'} data-tip={props.nextActor?'Next · '+props.nextActor:'Next fighter'} onClick={props.onNext}>{props.stamina?'Next':(props.nextActor??'Next fighter')+' →'}</button>}
   <button className="s18-primary bc41-commit" disabled={props.disabled||props.commitDisabled} data-tip={props.commitDisabled?'Choose an action or Guard to finish your plan.':props.commitNote||undefined} onClick={props.onCommit}>{props.commitLabel}{props.commitNote&&<small>{props.commitNote}</small>}</button>
  </div>
 </section>;
}

export function BattlePhaseHeader({round,context,phase,planned,total,enemiesOpen,onToggleEnemies,opponentsLabel='Enemies',extra,caption}:{caption?:ReactNode;round:number;context:string;phase:'planning'|'move'|'cast'|'impact'|'settle';planned:number;total:number;enemiesOpen:boolean;onToggleEnemies:()=>void;opponentsLabel?:string;extra?:ReactNode}){
 const phases=[['planning','Plan'],['move','Move'],['cast','Cast'],['impact','Effects'],['settle','Review']] as const;
 const descriptions={
  planning:'Choose a landing and a spell for each fighter.',
  move:'Everyone moves before any spell begins.',
  cast:'Projectiles travel together; collisions can change the field.',
  impact:'Fields, hits, statuses, and pushes resolve.',
  settle:'Review what changed before planning again.',
 } satisfies Record<typeof phase,string>;
 const activeIndex=phases.findIndex(([id])=>id===phase);
 return <header className="bc41-phase-header" data-phase={phase} data-hint={!!caption}>
  <div className="bc41-round"><strong>Round {round}</strong><span>{context}</span></div>
  <div className="bc41-phase-flow"><ol className="bc41-phases" aria-label="Turn phases">{phases.map(([id,label],index)=>{const state=index<activeIndex?'complete':index===activeIndex?'current':'upcoming';return <li key={id} data-state={state} aria-label={`${label}: ${state}`} aria-current={state==='current'?'step':undefined}><span aria-hidden="true">{state==='complete'?'✓':index+1}</span>{label}</li>})}</ol><p className="bc41-phase-caption">{ink(caption??descriptions[phase])}</p></div>
  <div className="bc41-phase-tools">{phase==='planning'&&total>1&&<span className="bc41-ready">{planned}/{total} ready</span>}{extra}<button className="s18-enemy-toggle" aria-expanded={enemiesOpen} onClick={onToggleEnemies}>{opponentsLabel}</button></div>
 </header>;
}
