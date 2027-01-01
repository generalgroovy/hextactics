import type {CSSProperties,ReactNode} from 'react';
import {useEffect,useRef} from 'react';
import ElementIcon from '../components/ElementIcon';
import {RosterPose} from './AffinityHex';
import ChampionFrames from '../components/ChampionFrames';
import CombatCreature from '../components/CombatCreatureV19';
import type {Element,Fighter} from '../../lib/forge/model';
import {points} from '../../lib/forge/points';
import {reaction} from '../../lib/forge/engine';
import {heroes,perks,spells} from '../../lib/forge/content';
import {annotate,colors,cap,spellTip} from './terms';
import './guide.css';
export {colors,cap,description,spellTip,wordTip} from './terms';
export {Guide} from './FieldGuide';

// Use inline inside a button, link or other focusable control so it keeps one tab stop.
export function Keywords({text,inline=false}:{text:string;inline?:boolean}){
 return <>{annotate(text).map(({value,detail,color,name},i)=>detail?
  <span key={i} className="x-key" style={{color}} tabIndex={inline?undefined:0} data-tip={name+' · '+detail}>{value}</span>:value)}</>
}
export function tone(element:Element):CSSProperties{return {'--accent':colors[element]} as CSSProperties}
export function Glyph({e,size=23}:{e:Element;size?:number}){
 return <ElementIcon element={e} size={size} label={e}/>;
}
export function Face({id,size=64,still=false}:{id:string;size?:number;still?:boolean}){
 if(still&&heroes[id]&&size<=100)return <RosterPose id={id} size={size}/>;
 return id.startsWith('creature-')?<CombatCreature creatureId={id} size={size} paused={still}/>:<ChampionFrames id={id} size={size} frame={still?0:undefined} paused={still}/>;
}
export function nameOf(u:Fighter){return u.creature??u.hero}
export function Badges({list}:{list:Element[]}){
 return <span className="x-badges">{list.map(e=><span key={e} data-tip={cap(e)+' · '+reaction([e]).detail}><Glyph e={e}/></span>)}</span>
}
export function PowerList({list}:{list:string[]}){
 return <div className="x-powers">{list.map(p=><span key={p} tabIndex={0} data-tip={perks[p]?.detail}>{perks[p]?.name}</span>)}</div>
}
export function Modal({close,children,label}:{close:()=>void;children:ReactNode;label:string}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();el.querySelector<HTMLInputElement>('[data-find]')?.focus();return ()=>el.close()},[]);
 return <dialog className="x-modal" ref={ref} aria-label={label} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
  <section><header><h2>{label}</h2><button className="x-quiet" onClick={close}>Close</button></header>{children}</section>
 </dialog>;
}
export function KitRow({ids}:{ids:string[]}){
 return <div className="x-kitrow">{ids.map(k=>{const s=spells[k];return <span key={k} tabIndex={0} data-tip={spellTip(s)} style={tone(s.element)}><Glyph e={s.element} size={19}/>{s.name}</span>})}</div>
}
export function HeroInfo({id}:{id:string}){
 const h=heroes[id];
 return <><div className="x-line"><Badges list={h.elements}/><span>{h.race} · {points(h.hp)} HP</span></div><h2>{h.name}</h2><p><Keywords text={h.passive}/></p></>
}
