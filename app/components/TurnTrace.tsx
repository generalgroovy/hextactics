"use client";
import {useState,type CSSProperties,type ReactNode} from 'react';
import {SIDES} from '../../lib/board-ink';
import type {ResolutionPhase} from '../../lib/feedback-v16';
import {actionPages,evadedShot,type TurnActor,type Contact,type TraceFocus,type TurnTrace} from '../../lib/turn-trace';
import {ink} from './CombatText';
import {reactionCue} from '../../lib/turn-counterplay';
import {ReactionCue} from './ReactionCue';
import {SideBadge} from './BoardMarks';
import ElementIcon from './ElementIcon';

const actorStyle=(a:TurnActor)=>({'--side':SIDES[a.side].ink,'--edge':SIDES[a.side].color} as CSSProperties);
const actorTip=(a:TurnActor)=>[SIDES[a.side].name+' · '+a.name,a.owner,a.move,a.note,a.bendNote,a.detail].filter(Boolean).join('\n');
const result=(a:TurnActor)=>a.after===0?'KO':a.after===a.before?a.blocked?'Blocked':a.status[0]??'':(a.after>a.before?'+':'−')+Math.abs(a.after-a.before)+' HP';
export function SpellMark({actor:a}:{actor:TurnActor}){
 return a.spell?<ElementIcon spell={a.spell} size={19}/>:<svg className="tt-symbol" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
  <path fill="none" stroke="currentColor" strokeWidth="2" d={a.kind==='guard'?'M9 2 16 4V9L13 14 9 16 5 14 2 9V4Z M9 5V13':a.kind==='strike'?'M3 15 13 5M6 6 12 12M10 3H15V8L10 11':'M4 4 14 14M14 4 4 14'}/>
 </svg>;
}
export function Ingredients({c,actors}:{c:Contact;actors:TurnActor[]}){
 if(actors.length===2&&!c.carriedBy?.length&&!c.base&&!c.creature&&actors.every(a=>a.spell&&a.elements.length===1))return <span className="tt-elements" aria-label={c.elements.join(' + ')}>{actors.map((a,i)=><span key={a.id}>{i>0&&<b>+</b>}<SpellMark actor={a}/><span className="tt-pair-name">{ink(a.action)}</span></span>)}</span>;
 return <span className="tt-elements" aria-label={c.elements.join(' + ')}>{c.elements.map((el,i)=><span key={el}>{i>0&&<b>+</b>}<ElementIcon element={el} size={20}/></span>)}</span>
}
export const cause=(c:Contact)=>{
 if(c.kind==='flight')return 'Shots collide';
 if(c.kind==='pulse')return 'Creature pulse';
 if(c.carriedBy?.length)return c.relayIds?.length?'Guard relay':'Bend';
 return c.kind==='ground'?'On '+c.base:c.kind==='spell'?'One spell':'Areas overlap';
};
export const carrierHint=(c:Contact,actors:TurnActor[])=>actors.filter(a=>c.carriedBy?.includes(a.id)&&a.bendNote)
 .map(a=>a.label+' · '+a.bendNote).join('\n');

/** Concise live and review cues use the same event groups. */
export function TraceHeadline({play,phase,review,trace}:{trace:TurnTrace;play:TraceFocus;phase:ResolutionPhase;review:boolean}){
 const c=play.contact,a=play.actors.find(x=>x.id===play.focus)??play.actors[0];
 if(!review&&phase==='move')return <>Everyone moves first</>;
 if(!review&&phase==='cast'&&c?.kind!=='flight')return <>Both sides cast together</>;
 if(c){
  const cue=reactionCue(c.id,c.refresh);
  const flash=c.kind==='flight'&&phase==='cast'?'Shots stop':phase==='settle'?cue?.answer:cue?.effect;
  return <span className="tt-recipe" data-cause={c.kind} data-tip={[carrierHint(c,play.actors),cue?.detail].filter(Boolean).join('\n')||undefined}>
   <strong>{cause(c)}</strong><Ingredients c={c} actors={play.actors}/><b>→</b><strong>{ink(c.name)}</strong>
   {!review&&flash&&<span className="hx-hit-cue">{ink(flash)}</span>}
  </span>;
 }
 if(!a)return null;
 const targets=trace.actors.filter(t=>t.contributors.includes(a.id)&&t.id!==a.id);
 if(targets.length===1&&a.kind==='cast'){
  const t=targets[0];
  return <span className="tt-recipe"><SpellMark actor={a}/>{ink(a.action)}<b>→</b><SideBadge side={t.side}/><strong style={{color:SIDES[t.side].ink}}>{t.label}</strong>{t.kind==='guard'&&t.blocked>0&&<><SpellMark actor={t}/> Guard</>}</span>;
 }
 return <span className="tt-recipe"><SideBadge side={a.side}/><b style={{color:SIDES[a.side].ink}}>{a.label}</b><SpellMark actor={a}/>{ink(a.action)}{a.field&&<><b>·</b>{ink(a.field.name)}</>}</span>
}

type RailProps={portrait:(a:TurnActor)=>ReactNode;trace:TurnTrace;play:TraceFocus;phase:ResolutionPhase;review:boolean;select:(id:string)=>void};
export function TurnRail({portrait,trace,play,phase,review,select}:RailProps){
 const [page,setPage]=useState(0);
 const pages=actionPages(trace,play),visible=pages[page]??pages[0];
 const n=visible.length,rows=n<=6?1:Math.ceil(n/6);
 return <><div className="tt-rail" role="group" aria-label="Actions this turn" data-review={review} data-dense={n>5} style={{'--columns':Math.ceil(n/rows),'--actors':n} as CSSProperties}>
  {visible.map(a=>{
   const moving=!review&&phase==='move',change=!review&&phase==='settle'?result(a):'';
   const label=moving?a.move:change||a.action;
   const focused=play.focus===a.id;
   const tag=moving?undefined:a.meeting?'intercepted':undefined;
   return <button type="button" className="tt-actor" key={a.id} data-actor={a.id} data-side={a.side} data-linked={!moving&&play.actors.some(b=>b.id===a.id)} style={actorStyle(a)}
    data-tip={moving?a.name+' · '+a.move:actorTip(a)} aria-label={[a.label,a.name===a.label?'':a.name,label,tag].filter(Boolean).join(' · ')}
    aria-pressed={focused} onClick={()=>{setPage(0);select(a.id)}}>
     <span aria-hidden="true" className="tt-face">{portrait(a)}<SideBadge side={a.side}/></span>
     <strong>{a.label}</strong><span data-loss={change&&a.before>a.after||undefined}>{!moving&&!change&&<SpellMark actor={a}/>}{label}</span>
   </button>
  })}
 </div>
 {pages.length>1&&<button type="button" className="tt-page" aria-label="Show other fighters" onClick={()=>setPage((page+1)%pages.length)}>More<br/>{page+1} / {pages.length}</button>}</>
}

export function TraceReview({trace,play,select,pick,inspect,portrait,advise}:{advise?:'training'|'scout';portrait:(a:TurnActor)=>ReactNode;trace:TurnTrace;play:TraceFocus;select:(id:string)=>void;pick:(index:number)=>void;inspect:(id:string)=>void}){
 const c=play.contact,focus=play.actors.find(a=>a.id===play.focus)??play.actors[0],index=c?trace.contacts.indexOf(c):-1;
 const others=trace.contacts.length-(c?1:0);
 const contributors=new Set(play.actors.map(a=>a.id));
 const related=(a:TurnActor)=>a.contributors.some(id=>contributors.has(id))||contributors.has(a.id);
 const inside=(a:TurnActor)=>Number(!!c?.cells.some(p=>p.q===a.release.q&&p.r===a.release.r||p.q===a.landing.q&&p.r===a.landing.r));
 const changes=trace.actors.filter(a=>a.before!==a.after||a.blocked||a.status.length||a.push||a.surface)
  .sort((a,b)=>inside(b)-inside(a)||Number(related(b))-Number(related(a))||Number(b.side==='mine')-Number(a.side==='mine')||Math.abs(b.after-b.before)-Math.abs(a.after-a.before));
 const ground=c?.id??focus?.field?.id;
 const evade=!c&&evadedShot(trace,focus,advise);
 return <section className="tt-review" aria-label="What happened">
  {focus&&<div className="tt-route" style={actorStyle(focus)} data-tip={actorTip(focus)}>
   <div><SideBadge side={focus.side}/><strong>{focus.label}</strong>{focus.owner&&!focus.label.includes(focus.name)&&<small>{focus.name}</small>}</div>
   <div>{focus.move}<span>·</span><SpellMark actor={focus}/>{focus.meeting?'Intercepted':focus.via?'Bend':focus.kind==='strike'?'Strike':focus.kind==='fizzle'?'Missed':focus.kind==='cast'?'Cast':focus.action}{focus.destination&&!focus.meeting?' '+focus.destination:''}</div>
  </div>}
  {evade&&<small data-evade={evade.id} data-tip={evade.detail} tabIndex={0} aria-label={evade.label+' · '+evade.detail}>{evade.label}</small>}
  {changes.length>0&&<div className="tt-changes" aria-label="Total change this turn">
   {changes.map((a,i)=><div key={a.id} className="tt-result"><button type="button" style={actorStyle(a)} data-change={a.id} data-loss={a.before>a.after} onClick={()=>inspect(a.id)} data-tip={actorTip(a)}>
    <SideBadge side={a.side}/><strong>{a.label}</strong><b>{a.before!==a.after?a.before+' → '+(a.after===0?'KO':a.after+' HP'):a.after+' HP'}</b>
    <small>{ink([a.effectsOnly?.length?'2 spell hits · '+a.effectsOnly.length+' effects only':'',a.blocked?a.blocked+' blocked':'',a.crowded?'Crowded −2 HP':'',a.surface,a.after&&!a.surface&&!a.crowded?a.status[0]:'',a.push?'Pushed':''].filter(Boolean).join(' · '))}</small>
   </button>
   {i===0&&a.amounts.length>0&&<div className="tt-sources" aria-label="Before protection and HP limits" data-many={a.amounts.length>3}>
    {a.blocked>0&&<small>Before blocks</small>}
    {a.amounts.map((effect,j)=>{
     const by=trace.actors.find(x=>x.id===effect.from);
     return by?<button key={j} type="button" aria-label={by.label+' · '+effect.name+' '+effect.amount} onClick={()=>select(by.id)} style={actorStyle(by)} data-tip={by.label+' · '+effect.name+' · before protection and HP limits'}>
       <span aria-hidden="true" className="tt-mini">{portrait(by)}</span><span className="tt-amount-name">{ink(effect.name)}</span><b data-heal={effect.heal}>{effect.heal?'+':''}{effect.amount}</b>
      </button>:<div key={j}>{effect.name}<b data-heal={effect.heal}>{effect.name==='Combo'||effect.name==='Link'||effect.heal?'+':''}{effect.amount}</b></div>
    })}
   </div>}</div>)}
  </div>}
  {ground&&<section className="tt-ground">
   <ReactionCue id={ground} refresh={c?.refresh} time={c?.time} flight={c?.kind==='flight'}
    extra={c?[c.cells.length+(c.cells.length===1?' hex':' hexes'),c.base,c.creature].filter(Boolean).join(' · '):undefined}/>
  </section>}
  {!c&&focus&&['guard','strike','fizzle'].includes(focus.kind)&&<small>{ink(focus.note)}</small>}
  {others>0&&<button type="button" className="tt-next" onClick={()=>pick((index+1)%trace.contacts.length)} data-tip="Show where the next interaction happened">
    {index<0?'Other fields':'Next mix'} <b>{index<0&&trace.contacts.length===1?trace.contacts[0].name:index<0?trace.contacts.length:(index+1)+' / '+trace.contacts.length}</b>
  </button>}
 </section>
}
