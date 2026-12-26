import type {CSSProperties} from 'react';
import {ELEMENT_PALETTES} from '../../lib/element-presentation';
import {reactionPresentation,REACTION_MOTIFS} from '../../lib/reaction-presentation-v44';
import type {Element} from '../../lib/game';
import './volley-art.css';

const radial='M-11-3H-4V-10H4V-3H11V3H4V10H-4V3H-11Z';
const marks:Record<Element,string>={
 fire:'M-5 5V-2H-2V-10H2V-5H5V5H2V7H-2V5Z',
 water:'M-5 4V-2H-2V-7H2V-2H5V4H2V6H-2V4Z',
 earth:'M-7 4V-3H-4V-6H4V-3H7V4H3V6H-4V4Z',
 air:'M-10 1H-3V-2H4V-6H9V1H5V3H-10Z',
 light:radial,dark:'M-7-6H2V-3H-3V3H2V-1H6V7H-7Z'
};
const ring='M-40-6L-25-18H-11M11-18H25L40-6M40 6L25 18H11M-11 18H-25L-40 6';
const tau=2*Math.PI;
/** Ingredient colours separate on the outside, the result stays in the centre.
 * The same visual vocabulary works on the SVG and HTML combat surfaces. */
export function ReactionPulse({elements,delay=0,stamp=true}:{elements:readonly Element[];delay?:number;stamp?:boolean}){
 if(!elements.length)return null;
 const recipe=reactionPresentation(elements);
 const steam=recipe.family==='mist'&&elements.length>1;
 const tone=recipe.definition?.color??ELEMENT_PALETTES[elements[0]].bright;
 const count=Math.max(6,Math.ceil(6/elements.length)*elements.length);
 return <g className="hex-bloom" style={{'--burst-ms':delay+'ms'} as CSSProperties} aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges">
  <g className="hex-wave">
   <path d={ring} stroke="#2d1927" strokeWidth="7" fill="none"/>
   <path d={ring} stroke={tone} strokeWidth="4" fill="none"/>
  </g>
  {Array.from({length:count},(_,i)=>{
   const element=elements[i%elements.length],p=ELEMENT_PALETTES[element];
   const angle=tau*i/count+.17,r=49+(i%3)*9;
   const lift=element==='earth'?9:element==='water'?6:element==='fire'?23:17;
   const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r*.58;
   const turn=element==='earth'?55:element==='air'?92:element==='water'?24:35;
   const vars={'--bx':dx+'px','--by':(dy-lift)+'px','--drop':(dy+(element==='earth'||element==='water'?24:-26))+'px','--spin':(i%2?turn:-turn)+'deg','--stagger':(i%3)*27+'ms'} as CSSProperties;
   return <g className="hex-fragment" key={i} style={vars}>
    <path d={marks[element]} fill={p.main} stroke={p.shadow} strokeWidth="3" paintOrder="stroke fill"/>
    <path d="M-3-3H1V0H-3Z" fill={p.bright}/>
   </g>;
  })}
  {steam&&[-1,0,1].map((s,i)=><g key={s} className="hex-vapour" style={{'--sx':s*21+'px','--stagger':(s===0?192:84+i*22)+'ms'} as CSSProperties}>
    <path d="M-16 5V-6H-12V-11H-6V-15H5V-11H11V-6H16V6H12V9H-10V5Z" fill="#b9dae3" stroke="#487493" strokeWidth="2"/>
    <path d="M-12-2V-6H-7V-11H4V-7H-4V-2Z" fill="#fffdf3"/>
  </g>)}
  {stamp&&elements.length>1&&<g className="hex-sigil">
   <path d={REACTION_MOTIFS[recipe.family]} fill="none" stroke="#2d1f25" strokeWidth="8"/>
   <path d={REACTION_MOTIFS[recipe.family]} fill="none" stroke="#fff4cc" strokeWidth="4"/>
  </g>}
 </g>;
}
