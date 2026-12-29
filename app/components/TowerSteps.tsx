import {ReactionCue} from './ReactionCue';
import {SideBadge} from './BoardMarks';
import {ink} from './CombatText';
import type {BattleCommandProps} from './BattleCommandV41';
import {CombatVitals,StatusChips} from './BattleInsightV24';
import ElementIcon from './ElementIcon';
import {spellReadout} from '../../lib/spell-readout';
import {type PlayCue,type Moment,type CounterShot} from '../../lib/tower-guidance';
import {profiledSpellDescription} from '../../lib/spell-profile-label-v42';
import {profileSpell} from '../../lib/spell-profile-v42';
import type {Point} from '../../lib/game';

export function StepIcon({kind}:{kind:'move'|'aim'|'aid'|'play'|'scout'|'guard'|'ready'}){
 return <svg className="tc-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
 {kind==='move'?<g fill="currentColor" stroke="none"><path d="M4 10h5v2h2v5H4zm1 9h6v3H5zM14 2h5v2h1v5h-7V4h1zm-1 9h6v3h-6z"/></g>:
 kind==='aim'?<><circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6M10 12h4"/></>:
 kind==='aid'?<path fill="currentColor" d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>:
 kind==='play'?<path d="M7 3v18l13-9Z" fill="currentColor"/>:
 kind==='ready'?<path d="m3 13 6 6L21 5" strokeWidth="3"/>:
 kind==='guard'?<path d="M4 5l8-3 8 3v9l-8 7-8-7Z"/>:
 <><path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></>}
 </svg>
}

export function MomentLine({moment}:{moment?:Moment}){
 if(!moment)return null;
 if(moment.fieldId)return <ReactionCue lesson id={moment.fieldId} time={moment.time} refresh={moment.refresh} flight={!!moment.meeting} combo={moment.combo} extra={moment.detail}/>;
 return <div className="tc-moment" data-meeting={!!moment.meeting} data-tip={moment.detail} tabIndex={moment.detail?0:undefined} role="status">
  <strong>{moment.elements.length<=2&&moment.elements.map((element,index)=><span key={element}>{index>0&&<b aria-hidden="true">+</b>}<ElementIcon element={element} size={21}/></span>)}{moment.title}</strong>
  <span>{ink(moment.effect)}</span>
 </div>;
}

export type GuidedPlan={opening?:{stay?:import('../../lib/opening-choice').OpeningChoice;move?:import('../../lib/opening-choice').OpeningChoice};compare?:(action?:'move'|'stay')=>void;reopen:(part:'action'|'move')=>void;moveCost:number;actionCost:number;combine?:string;cueCost?:number;cue?:PlayCue;choose:(point:Point)=>void;moment?:Moment;counter?:CounterShot;cooperative:boolean;noTarget:boolean;focusName?:string;changes?:string;suggested?:boolean;life?:Record<string,import('../../lib/field-reading').LifeChange>;names?:Record<string,string>};
export function TowerTurns(props:BattleCommandProps&{guide?:GuidedPlan&{hint?:import('react').ReactNode}}){
 const g=props.guide!;
 const {order,locked,disabled,spells,selectedSpellId,kind,unit}=props;
 const canMove=props.movement!==0&&!(props.decision?.step==='act'&&kind==='move');
 const done=!!(order?.cast||order?.guard||order?.strike),move=!done&&kind==='move',step=done?2:move&&canMove?0:1;
 const pick=spells.find(c=>c.spell.id===selectedSpellId);
 const cue=move&&!canMove?undefined:g.cue;
 const watch=(action:'move'|'stay')=>({
  onPointerEnter:()=>g.compare?.(action),onPointerLeave:()=>g.compare?.(),
  onFocus:()=>g.compare?.(action),onBlur:()=>g.compare?.()
 });
 const opening=move&&canMove?g.opening:undefined;
 const moveLine=opening?.move?.label??cue?.why;
 const previewCost=opening?.move?g.cueCost+' + '+(opening.move.ap-(g.cueCost??0))+' AP':g.cueCost+' AP';
 const stayLine=opening?.stay?.label??(opening?.move?'Out of reach':undefined);
 const effects=Object.entries(g.life??{}).sort(([,a],[,b])=>Number(b.friendly&&b.delta<0)-Number(a.friendly&&a.delta<0)||Math.abs(b.delta)-Math.abs(a.delta));
 const warning=effects.some(([,c])=>c.friendly&&c.delta<0);
 const counter=move?g.counter:undefined;
 const chosen=order?.spellId?spells.find(c=>c.spell.id===order.spellId)?.spell:undefined;
 return <section className="tc-turn" aria-label={props.name+' orders'} data-step={step}>
  <button className="tc-hero" onClick={props.onInspect} aria-label={'Inspect '+props.name}>
   <span>{props.portrait}</span><div><strong><SideBadge side="mine"/>{props.name}</strong><CombatVitals unit={unit}/></div>
  </button>
  <StatusChips statuses={unit.statuses} label={props.name+' conditions'}/>
  {props.stamina}
  {!locked&&<ol className="tt-steps" aria-label="Your turn">
   {[!canMove||!move&&!order?.move?'Stay':'Move',order?.guard?'Guard':order?.strike?'Strike':props.decision?.step==='act'?'Act':'Aim',g.cooperative?'Ready':'Play'].map((label,i)=>
    <li key={i} aria-current={i===step?'step':undefined} data-past={i<step}>
     {i<step&&(i!==0||canMove)?<button type="button" disabled={disabled} onClick={()=>g.reopen(i===0?'move':'action')}
       aria-label={i===0?'Change your move':'Change your action'} data-tip={i===0?'Pick a different tile or stay here.':'Keep the move and change your action.'}>✓ {label}</button>:label}
    </li>)}
  </ol>}
  {canMove&&!move&&<div className="fx-order" aria-label="Planned move">
   <button type="button" disabled={disabled} onClick={()=>g.reopen('move')} data-tip="Choose a new starting tile for this turn.">
    <StepIcon kind="move"/><span>{order?.move?'Move '+props.formatPoint(order.move):'Stay here'}{g.moveCost>0&&<small>{g.moveCost} AP</small>}</span>{!locked&&<b>Edit</b>}
   </button>
  </div>}
  {done&&<div className="fx-order" aria-label="Planned action">
   <button type="button" disabled={disabled} onClick={()=>g.reopen('action')} data-tip="Keep your move and choose another action.">
    {chosen?<ElementIcon spell={chosen} size={22}/>:<StepIcon kind={order?.guard?'guard':'aim'}/>}
    <span>{props.strikeName?'Strike':chosen?ink(chosen.name):ink('Guard')}
     <small>{props.strikeName??(order?.cast?g.focusName??props.formatPoint(order.cast):'Block 1 damage')}{g.actionCost>0?' · '+g.actionCost+' AP':''}</small>
    </span>
    {!locked&&<b>Edit</b>}
   </button>
  </div>}
  {!done&&move&&g.hint}
  {!done&&move&&cue&&<button type="button" className="tc-example" data-cue="move" disabled={disabled} {...(opening?watch('move'):{})}
   onClick={()=>g.choose(cue.at)} aria-label={cue.label+' · '+previewCost+' · '+moveLine}>
   <StepIcon kind="move"/><div><strong>{cue.label}</strong><small>{moveLine}</small></div><b>{previewCost}</b>
  </button>}
  {!done&&<div className="tc-attacks" data-at-start={move}>{spells.map(({spell,available,cost,reason,ap})=>{
   const resolved=profileSpell(spell,props.spellModel);
   const detail=spellReadout(resolved);
   const intercept=counter?.spellId===spell.id;
   const compare=opening&&selectedSpellId===spell.id?stayLine:undefined;
   return <button type="button" key={spell.id} {...(compare?watch('stay'):{})} aria-pressed={!move&&selectedSpellId===spell.id} onClick={()=>props.onSpell(spell.id)} disabled={disabled||!available}
    data-tip={compare?undefined:reason??profiledSpellDescription(resolved)} aria-label={spell.name+' · '+(move?'Cast from here':'Aim')+' · '+ap+' AP · '+cost+' Flux · '+detail+(compare?' · '+compare:'')}>
    <ElementIcon spell={spell} size={24}/><div>{compare&&<span className="tc-stay">Stay here</span>}<strong>{ink(spell.name)}</strong><small className="hx-effect">{detail}</small>{(!available||intercept||compare)&&<small>{ink(!available?reason:intercept?'Intercept · '+counter.result:compare)}</small>}</div>
    <small>{ap&&<>{ap} AP<br/></>}{cost} {ink("Flux")}</small>
   </button>
  })}</div>}
  {!done&&!move&&g.hint}
  {!done&&!move&&cue&&<button type="button" className="tc-example" data-cue={cue.kind} disabled={disabled}
   onClick={()=>g.choose(cue.at)} aria-label={cue.label+' · '+cue.why}>
   <StepIcon kind={cue.kind}/><div><strong>{pick&&cue.label.startsWith('Aim at ')?'Aim '+pick.spell.name+cue.label.slice(3):cue.label}</strong>{g.combine&&<small>{g.combine}</small>}</div>
  </button>}
  {props.melee}
  {!done&&<>
   {!move&&props.decision?.step!=='act'&&pick?.available&&g.noTarget&&<small className="tc-why">No rival in reach. {canMove?'Change your move or Guard.':'Try another spell or Guard.'}</small>}
   <button type="button" className="tc-secondary" disabled={disabled} onClick={props.onGuard} data-tip={props.guardDetail??"Block 1 damage, resist a push and recover 1 extra Flux."}><StepIcon kind="guard"/> {ink("Guard")} <small>Block 1 · 0 AP</small></button>
  </>}
  {(g.moment||g.changes)&&<section className="fs-forecast" data-warning={warning} aria-label="Turn forecast">
   <div className="fs-forecast-title" data-tip="What happens if everyone keeps this plan. A friend can still change their move.">{warning?'Allies at risk':g.suggested?'Preview':'Planned'}</div>
   {effects.length>0?<div className="fs-swings" role="status" data-tip={g.changes}>{effects.slice(0,3).map(([id,c])=>
    <div key={id} data-loss={c.delta<0} data-own={c.friendly}>
     <span>{g.names?.[id]??id}</span>
     <b>{c.before} → {c.after===0?'KO':c.after+' HP'}</b>
    </div>)}
    {effects.length>3&&<small>+{effects.length-3} more</small>}
   </div>:g.changes?<strong className="tc-change" role="status">{ink(g.changes)}</strong>:null}
   {g.moment&&<MomentLine moment={g.moment}/>}
  </section>}
  {done&&!locked&&<button type="button" className="s18-primary tc-play" disabled={disabled} onClick={props.onCommit}><StepIcon kind="play"/>{props.commitLabel}</button>}
  {!locked&&(props.canUndo||props.canRedo)&&<div className="tc-history" role="group" aria-label="Edit orders">
   {props.canUndo&&<button type="button" disabled={disabled} onClick={props.onUndo} data-tip="Go back one step · Ctrl+Z">Undo</button>}
   {props.canRedo&&<button type="button" disabled={disabled} onClick={props.onRedo} data-tip="Restore order · Ctrl+Shift+Z">Redo</button>}
  </div>}
  {locked&&<p className="tc-hold" role="status">{props.commitLabel==='Ready'?'Waiting for friends':props.commitLabel}</p>}
 </section>
}
