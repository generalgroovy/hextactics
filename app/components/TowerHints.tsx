"use client";
import {useEffect,useRef,useState} from 'react';
import {hintLevel,learnTurn,PRACTICE_KEY,practiceTicket,principles,readPractice,
 type HintMode,type Practice,type PracticeTicket,type Skill} from '../../lib/tower-practice';
import type {SimState} from '../../lib/tactics-v22';
import type {TurnTrace} from '../../lib/turn-trace';
import './tower-hints.css';

/** Asking reveals the same live suggestion the first-turn player sees.
 * The click itself must never edit an order, send Ready or spend AP. */
export function useTowerHints(game:SimState,actorId:string|null){
 const [practice,setPractice]=useState<Practice>(()=>readPractice());
 const [shown,show]=useState<string>();
 const asks=useRef(new Set<Skill>());
 const pending=useRef<PracticeTicket|undefined>(undefined);
 const step=game.tower.id+'|'+game.version+'|'+actorId+'|';
 useEffect(()=>{
  try{setPractice(readPractice(localStorage.getItem(PRACTICE_KEY)))}catch{}
 },[]);
 useEffect(()=>{asks.current.clear()},[game.tower.id,game.version]);
 function update(next:Practice){
  if(practice===next)return;
  setPractice(next);
  try{localStorage.setItem(PRACTICE_KEY,JSON.stringify(next))}catch{}
 }
 function change(mode:HintMode,reset=false){
  show(undefined);
  update({mode,scores:reset?{}:practice.scores});
 }
 function submit(owned:readonly string[]){
  pending.current=practiceTicket(game,owned,asks.current);
 }
 function observe(previous:SimState,trace:TurnTrace){
  const ticket=pending.current;
  if(!ticket||game.version<=ticket.version)return;
  pending.current=undefined;
  update(learnTurn(practice,ticket,previous,game,trace));
 }
 function level(skill?:Skill){
  return shown===step+skill?0:hintLevel(practice,skill);
 }
 function hint(skill:Skill,target:string,source?:string){
  const n=level(skill);
  if(!n)return;
  return <button type="button" className="hx-hint" data-hint={skill} data-level={n}
    aria-label={'Show a hint · '+principles[skill]} data-tip="Show one example without changing your orders."
    onClick={event=>{
     asks.current.add(skill);
     show(step+skill);
     // Keep the keyboard in this decision when the hint becomes an action.
     if(!event.detail)requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('#battle '+target)?.focus());
    }}>
   {source&&<span>{source}</span>}{n===1&&<span>{principles[skill]}</span>}<b>Hint</b>
  </button>;
 }
 const settings=<div className="hx-hint-settings">
   <label className="c20-setting"><span>Tactical hints</span>
    <select aria-label="Tactical hints" value={practice.mode} onChange={event=>change(event.target.value as HintMode)}>
     <option value="auto">Fade as I learn</option>
     <option value="always">Show examples</option>
     <option value="request">On request</option>
    </select>
   </label>
   <div><small>{practice.mode==='auto'?'Examples become clues, then wait for you to ask.':practice.mode==='always'?
    'Show suggested moves and aims whenever possible.':'Choose Hint to see one example. Warnings stay on.'}</small>
    {Object.keys(practice.scores).length>0&&<button type="button" onClick={()=>change('auto',true)}
     data-tip="Show examples again for all tactics. Your run stays the same.">Reset hints</button>}
   </div>
 </div>;
 return {submit,observe,hint,settings,level};
}
