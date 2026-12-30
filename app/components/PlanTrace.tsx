"use client";
import {useState,type ReactNode,type CSSProperties} from 'react';
import type {CastComparison} from '../../lib/tower-comparison';
import {SIDES} from '../../lib/board-ink';
import type {TurnActor} from '../../lib/turn-trace';
import {fieldCounter} from '../../lib/tower-elements';
import {focusPlan,type PlanFocus,type PlanView} from '../../lib/plan-trace';
import {ReactionCue} from './ReactionCue';
import {SideBadge} from './BoardMarks';
import {SpellMark,Ingredients,cause,carrierHint} from './TurnTrace';
import {ink} from './CombatText';

const foot=<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M2 9V4l1-2h3l1 3-1 4zm0 1h4v3H3zm7-3 1-3h3l1 2v5H9zm1 5h4l-1 3h-3z"/></svg>;

const outcome=(a:TurnActor)=>a.after===0?'KO':a.after===a.before?a.blocked?'Block '+a.blocked:a.surface??(a.push?'Pushed':a.status[0]??''):(a.after>a.before?'+':'−')+Math.abs(a.after-a.before)+' HP';
function estimate(v:PlanView){
 return [v.trial?'Only you see this preview. Choose the action to edit the draft.':'Based on current orders.',
  v.uncertain?'Unscouted rivals are shown staying put without acting.':'',
  'Includes revealed actions and protection. Excludes random critical hits.'].filter(Boolean).join(' ');
}

export function PlanStrip({view,play,portrait,pin,peek,follow}:{view:PlanView;play:PlanFocus;portrait:(a:TurnActor)=>ReactNode;
 pin?:string;peek:(id?:string)=>void;follow:(id:string,points:PlanFocus['points'])=>void}){
 const [page,setPage]=useState(0);
 const total=Math.ceil(view.cards.length/8),current=Math.min(page,total-1);
 const group=view.cards.slice(current*8,current*8+8);
 const offscreen=view.cards.filter((card,index)=>Math.floor(index/8)!==current&&!!card.warning);
 const issue=offscreen.find(card=>card.warning!=='Effects only')??offscreen[0];
 const nextPage=(current+1)%total;
 const help=issue?offscreen.map(c=>c.actor.label+' · '+c.warning+' · page '+(1+Math.floor(view.cards.indexOf(c)/8))).join('\n')+'\nShow page '+(nextPage+1):'Show other allies';
 const related=new Set(play.actors.map(a=>a.id));
 return <div className="t8-intents">
  <div className="pt-strip" role="group" aria-label="Live team plan" data-count={group.length} data-crowded={group.length>5}>
   {group.map(({actor:a,ready,trial,action,destination,warning,help,cover})=>{
     const tone=SIDES[a.side],chosen=pin===a.id;
     const state=trial?'Preview':ready?'Ready':action==='Planning'?'Planning':'Draft';
     const idle=action==='Planning',move=action==='Move';
     const hint=[a.label,help,trial?'Only you see this aim':idle?'':state,chosen?'Select again to return':a.side==='ally'&&a.kind==='cast'?'Select to follow and look for a joint cast':'Select to follow'].filter(Boolean).join(' · ');
     return <button key={a.id} className="pt-seat" type="button" aria-pressed={chosen} aria-label={hint} data-tip={hint}
      data-plan-owner={a.id} data-stage={state} data-linked={!!play.contact&&related.has(a.id)} data-risk={!!warning}
      style={{'--side':tone.ink,'--edge':tone.color} as CSSProperties}
      onFocus={()=>peek(a.id)} onBlur={()=>peek()} onPointerEnter={()=>peek(a.id)} onPointerLeave={()=>peek()}
      onClick={()=>follow(a.id,focusPlan(view,null,a.id).points)}>
      <span className="pt-face">{portrait(a)}<SideBadge side={a.side}/></span>
      <span className="pt-name"><b>{a.label}</b>{ready?<i aria-label="Ready">✓</i>:trial?<i aria-label="Preview">Preview</i>:null}</span>
      <span className="pt-act">
       {warning?<b>!</b>:move?foot:!idle?<SpellMark actor={a}/>:null}
       {idle&&!warning?<span className="pt-wait" aria-label="Planning"><i/><i/><i/></span>:<span>{warning??(move?'Move':ink(action))}</span>}
       {!warning&&destination&&<small>{destination}</small>}{!!cover.length&&<small>+{cover.length}</small>}
      </span>
     </button>;
   })}
   {total>1&&<button type="button" className="pt-next" aria-label={help} data-tip={help} data-risk={!!issue} onClick={()=>{setPage(nextPage);peek()}}>{issue?'! '+offscreen.length:'More'} {current+1}/{total}</button>}
  </div>
 </div>;
}

export function PlanSignal({view,play,cycle,following,onReturn}:{view:PlanView;play:PlanFocus;cycle:()=>void;following:boolean;onReturn?:()=>void}){
 const c=play.contact,card=play.card;
 const top=play.impact[0],change=top&&outcome(top);
 const danger=!!top&&top.side!=='foe'&&top.after<top.before;
 const mixHint=c&&[cause(c),play.actors.map(a=>a.label+' · '+a.action).join(' + '),carrierHint(c,play.actors),
  c.name+' · '+c.cells.length+(c.cells.length===1?' hex':' hexes'),c.rule,fieldCounter(c.id),estimate(view)].filter(Boolean).join('\n');
 if(play.warning&&!following)return <span className="pt-signal" data-tip={play.warning.help}><strong className="pt-risk">{play.warning.actor.label} · {play.warning.warning}</strong><span>{play.warning.warning==='Effects only'?'Two hits here · try another target':play.warning.warning==='Heal covered'?'Aim at another ally':play.warning.warning==='Crowded'?'3+ allies within 2 hexes':'Change landing'}</span></span>;
 if(!c&&card)return <span className="pt-signal" data-tip={card.help+'\n'+estimate(view)}>
  <SideBadge side={card.actor.side}/><strong>{card.actor.label}</strong>
  {card.actor.move!=='Stay'&&<>{foot}{card.actor.move}</>}
  {card.action!=='Move'&&<>{card.actor.kind!=='wait'&&<SpellMark actor={card.actor}/>}{ink(card.action)} {card.actor.destination}</>}
  {card.cover.length>0&&<b>Shields {card.cover.length===1?card.cover[0]:card.cover.length+' allies'}</b>}
  {card.actor.field&&<span className="pt-effect">{ink(card.actor.field.name)}</span>}
  {play.count>0&&<button type="button" className="pt-next" onClick={cycle} aria-label="Show other predicted interactions" data-tip="Inspect another reaction without changing this order">Mixes {play.count}</button>}
 </span>;
 if(!c)return null;
 return <span className="pt-signal" data-plan-cause={c.kind}>
   <span className="pt-mix" tabIndex={0} data-tip={mixHint}>
    <strong className="pt-cause">{cause(c)}</strong>
    <Ingredients c={c} actors={play.actors}/><b>→</b><strong>{ink(c.name)}</strong>
   </span>
   {danger?<b className="pt-risk">{top.label} {change}</b>:c.kind==='flight'?<b className="pt-stop">No direct hits</b>:play.combo?<b className="pt-combo">+1</b>:null}
   {onReturn&&<button type="button" className="pt-next" onClick={onReturn} aria-label="Return to my order" data-tip="Return to my order (Esc)">Back</button>}
   {play.count>1&&<button type="button" className="pt-next" onClick={cycle} aria-label="Next predicted interaction" data-tip="Show the next interaction and its area">Mix {play.index+1}/{play.count}</button>}
 </span>;
}

/** This stays above the estimate so the pointer never chases a moving target
 * when the number of affected fighters changes. Only click edits the order. */
export function CompareButton({idea,active,uncertain,preview,choose}:{
 idea:CastComparison;active:boolean;uncertain:boolean;preview:(active:boolean)=>void;choose:()=>void;
}){
 const hint=[idea.title,idea.effect,idea.reason,uncertain?'Uses visible plans only.':'','Choose to edit. U to undo.'].filter(Boolean).join(' · ');
 return <button type="button" className="hx-spare" data-open-lane={idea.kind==='lane'?'':undefined}
   data-try={idea.kind} data-previewing={active||undefined} aria-label={hint}
   onPointerEnter={()=>preview(true)} onPointerLeave={()=>preview(false)}
   onFocus={()=>preview(true)} onBlur={()=>preview(false)} onClick={()=>{preview(false);choose()}}>
   <strong>{idea.title}</strong><span>{idea.effect}</span>
 </button>;
}

export function PlanResult({view,play,comparing=false}:{view:PlanView;play:PlanFocus;comparing?:boolean}){
 const c=play.contact,rule=c?.rule??play.card?.actor.field?.rule;
 const list=play.impact;
 const fieldId=c?.id??play.card?.actor.field?.id;
 const time=play.time??'';
 const hiddenRisk=list.slice(3).filter(a=>a.side!=='foe'&&a.after<a.before).length;
 const name=c?.name??play.card?.actor.field?.name;
 if(!list.length&&!rule&&!play.warning)return null;
 const explanation=[estimate(view),...(rule?[name+' · '+time+' · '+rule]:[]),...list.map(a=>a.label+' · '+outcome(a)+' '+a.status.join(' · ')+'\n'+a.detail)].join('\n');
 return <section className="pt-result" aria-label="Expected outcome" data-tip={explanation} tabIndex={0}>
  <strong>{view.trial||comparing?'Preview':view.uncertain?'If rivals stay':'Expected'}{(view.trial||comparing)&&view.uncertain?' · visible plans':''}</strong>
  {list.slice(0,3).map(a=><div key={a.id} data-outcome={a.id} data-risk={a.side!=='foe'&&a.before>a.after}>
    <SideBadge side={a.side}/><span>{a.label}</span><b>{a.before!==a.after?a.before+' → '+(a.after?a.after+' HP':'KO'):outcome(a)}</b>
    {a.effectsOnly?.length?<small>2 hits · {a.effectsOnly.length} effects only</small>:(a.surface||a.status[0])&&a.before!==a.after&&<small>{ink(a.surface??a.status[0])}</small>}
  </div>)}
  {list.length>3&&<small data-risk={!!hiddenRisk}>+{list.length-3} more{hiddenRisk>0&&' · '+hiddenRisk+(hiddenRisk===1?' ally hurt':' allies hurt')}</small>}
  {fieldId&&<div className="pt-rule"><ReactionCue id={fieldId} time={time} refresh={c?.refresh} flight={c?.kind==='flight'}/></div>}
 </section>;
}
