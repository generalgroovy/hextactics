"use client";
import {useEffect,type ReactNode} from 'react';
import './game-hints.css';
import {combatInk} from '../../lib/combat-ink';
import {ink} from './CombatText';

export const definitions={
 Scout:'Each champion can scout once per floor. The whole party sees the discovery.',
 Flux:'Energy spent to cast spells. Guard to recover extra Flux.',
 HP:'Health. At zero this fighter is knocked out.',
 Reach:'Maximum hexes from your landing to the centre of your spell. Walls and high ground can block the shot.',
 Strike:'Hit an adjacent enemy for 2 at release. Costs no Flux. Stay within one elevation step.',
 Guard:'Reduce incoming damage and pushes. Recover extra Flux instead of casting.',
 Affinity:'Higher affinity strengthens spells of this element and opens higher spell levels.',
 Signature:'A champion’s own spell costs 2 less Flux and requires 2 less affinity for its creator.',
 Spell:'Learn this spell for the party. Equip it in a free slot or replace another spell.',
 Recovery:'Restore health up to each character’s maximum.',
 Companion:'Add a fighter to your party. At three, choose who to replace.',
 Charm:'Equip this on one fighter for a lasting bonus in this run.',
 Scroll:'One free cast. No affinity required. The scroll is spent on use.',
 Cooldown:'How many rounds you must wait before casting this spell again.',
} as const;
export function Term({children,tip}:{children:ReactNode;tip?:string}){
 const hint=tip??definitions[children as keyof typeof definitions];
 return hint?<span className="hex-term" tabIndex={0} data-tip={hint}>{ink(children)}</span>:<>{children}</>;
}

/** One transient hint, including inside native modal dialogs. Never intercept board input. */
export default function GameHints(){
 useEffect(()=>{
  let owner:Element|null=null, timer=0, source:'focus'|'mouse'='mouse', prior:string|null=null;
  const tip=document.createElement('div');
  tip.id='hex-explanation';tip.setAttribute('role','tooltip');
  function close(){
   window.clearTimeout(timer);
   if(owner?.getAttribute('aria-describedby')?.split(' ').includes(tip.id)){
    if(prior)owner.setAttribute('aria-describedby',prior);else owner.removeAttribute('aria-describedby');
   }
   owner=null;tip.remove();
  }
  function show(target:EventTarget|null,mode:typeof source){
   const el=target instanceof Element?target.closest('[data-tip]'):null;
   if(!el||!el.getAttribute('data-tip')){if(source===mode)close();return}
   if(el===owner&&mode===source)return;
   close();owner=el;source=mode;
   timer=window.setTimeout(()=>{
    if(!el.isConnected||owner!==el)return close();
    prior=el.getAttribute('aria-describedby');
    if(el.getAttribute('aria-label')!==el.getAttribute('data-tip'))el.setAttribute('aria-describedby',[prior,tip.id].filter(Boolean).join(' '));
    tip.replaceChildren(...combatInk(el.getAttribute('data-tip')??'').map(({value,tone})=>{
     if(!tone)return document.createTextNode(value);
     const mark=document.createElement('strong');
     mark.className='hx-keyword';mark.dataset.ink=tone;mark.textContent=value;
     return mark;
    }));
    tip.style.cssText='left:0;top:0';
    (el.closest<HTMLDialogElement>('dialog[open]')??document.body).appendChild(tip);
    const b=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
    const clamp=(n:number,max:number)=>Math.max(8,Math.min(n,max-8));
    const y=b.top>=h+16?b.top-h-8:b.bottom+8;
    tip.style.left=clamp(b.left+b.width/2-w/2,innerWidth-w)+'px';
    tip.style.top=clamp(y,innerHeight-h)+'px';
   },el.hasAttribute('data-tile')?720:mode==='mouse'?200:10);
  }
  function over(e:PointerEvent){if(e.pointerType==='mouse')show(e.target,'mouse')}
  function out(e:PointerEvent){if(source==='mouse'&&!(e.relatedTarget instanceof Node&&owner?.contains(e.relatedTarget)))close()}
  function focus(e:FocusEvent){
   // Pointer-down already dismissed the hover hint. Only a keyboard
   // focus should reopen it and keep it visible when aiming elsewhere.
   if(e.target instanceof Element&&e.target.matches(':focus-visible'))show(e.target,'focus')
  }
  function blur(){if(source==='focus')close()}
  function escape(e:KeyboardEvent){if(e.key==='Escape')close()}
  const observe=new MutationObserver(()=>{if(owner&&(!owner.isConnected||tip.isConnected&&tip.textContent!==owner.getAttribute('data-tip')))close()});
  observe.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-tip']});
  document.addEventListener('pointerover',over,true);
  document.addEventListener('pointerout',out,true);
  document.addEventListener('focusin',focus,true);
  document.addEventListener('focusout',blur,true);
  document.addEventListener('pointerdown',close,true);
  document.addEventListener('keydown',escape,true);
  document.addEventListener('wheel',close,{passive:true,capture:true});
  document.addEventListener('scroll',close,true);
  window.addEventListener('blur',close);window.addEventListener('resize',close);
  return ()=>{
   close();observe.disconnect();
   document.removeEventListener('pointerover',over,true);
   document.removeEventListener('pointerout',out,true);
   document.removeEventListener('focusin',focus,true);
   document.removeEventListener('focusout',blur,true);
   document.removeEventListener('pointerdown',close,true);
   document.removeEventListener('keydown',escape,true);
   document.removeEventListener('wheel',close,true);
   document.removeEventListener('scroll',close,true);
   window.removeEventListener('blur',close);window.removeEventListener('resize',close);
  }
 },[]);
 return null;
}
