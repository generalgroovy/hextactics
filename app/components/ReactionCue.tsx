import {createContext,useContext,type CSSProperties,type RefObject} from 'react';
import type {MixReader} from './CombatReference';
import {combinationById} from '../../lib/element-rules';
import {reactionCue} from '../../lib/turn-counterplay';
import {FieldRune} from './FieldSignal';
import ElementIcon from './ElementIcon';
import {ink} from './CombatText';
import './reaction-cue.css';

export const ReactionReader=createContext<RefObject<MixReader|null>|null>(null);
export function FieldMark({id}:{id:string}){
 const field=combinationById(id);
 return field&&field.elements.length>1
  ?<svg viewBox="-35 -32 70 64" aria-hidden="true" width="23" height="21"><FieldRune mix={field}/></svg>
  :field?<ElementIcon element={field.elements[0]} size={20}/>:null;
}

/** One repeatable reading order in the opening, live forecast and review.
 * Keep the whole recipe on focus. The visible last line is an action. */
export function ReactionCue({id,time,refresh,flight,combo,lesson,extra}:{
 id:string;time?:string;refresh?:boolean;flight?:boolean;combo?:boolean;lesson?:boolean;extra?:string;
}){
 const reader=useContext(ReactionReader);
 const cue=reactionCue(id,refresh);
 if(!cue)return null;
 const heading=[cue.name,flight?'Shots stop':undefined,combo?'Combo +1':undefined,time].filter(Boolean).join(' · ');
 const tip=[extra,heading,cue.detail,reader?'Open Mix to try another element.':''].filter(Boolean).join('\n');
 return <div tabIndex={0} role={reader?'button':undefined} aria-haspopup={reader?'dialog':undefined}
   aria-label={reader?[heading,cue.effect,cue.answer,'Open Mix'].join(' · '):undefined}
   onClick={e=>reader?.current?.show(id,e.currentTarget)}
   onKeyDown={e=>{if(reader&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();reader.current?.show(id,e.currentTarget)}}}
   className={lesson?'tc-moment hx-response':'hx-response'} data-field-response={id} data-tip={tip}
   style={{'--field-ink':cue.color} as CSSProperties}>
   <strong><FieldMark id={id}/>{cue.name}{reader&&<svg aria-hidden="true" viewBox="0 0 12 12" width="11" height="11"><g fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="4.7" cy="4.7" r="3.6"/><path d="M7.5 7.5L11 11"/></g></svg>}{combo?<b>Combo +1</b>:time&&<em>{time}</em>}</strong>
   <span>{flight&&<b>No direct hits · </b>}{ink(cue.effect)}</span>
   <span className="hx-reply"><svg viewBox="0 0 16 16" aria-hidden="true" width="16" height="16"><path stroke="currentColor" fill="none" strokeWidth="1.6" d="M8 1 14 3V9L8 15 2 9V3ZM5 7l2 2 4-4"/></svg>{ink(cue.answer)}</span>
 </div>;
}
