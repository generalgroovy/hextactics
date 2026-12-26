import type {CSSProperties} from 'react';
import {MATERIALS,magicRow} from '../../lib/magic-art';
import type {Element} from '../../lib/game';
import {fieldCombination,isIce,type SimCell} from '../../lib/tactics-v16';
import {reactionPresentation} from '../../lib/reaction-presentation-v44';
import {accentStyle,ElementFleck} from './FieldSigns';

/** The entire strip advances in SVG user units. The outer transform turns the
 * tail along the actual shot while the centre follows the resolver's ray. */
export function Arcana({material,stage,size,bearing=0,delay=0,live=true}:{
 material:string;stage:'flight'|'burst'|'field';size:number;bearing?:number;delay?:number;live?:boolean;
}){
 const row=magicRow(material,stage);
 if(row<0)return null;
 return <g transform={bearing?'rotate('+bearing+')':undefined} aria-hidden="true" pointerEvents="none">
  <svg x={-size/2} y={-size/2} width={size} height={size} viewBox="0 0 80 80" overflow="hidden"
    className={'hx-magic hx-'+(stage==='burst'?'flash-frames':stage)} data-ink-material={material} data-animated={live}
    style={{width:size,height:size,overflow:'hidden','--drift':delay+'ms'} as CSSProperties}>
    <image href="/art/arcana.png" x={0} y={-row*80} width={1280} height={MATERIALS.length*240}/>
  </svg>
 </g>;
}

export function FieldAccent({cell,occupied,live}:{cell:SimCell;occupied:boolean;live:boolean}){
 const mix=fieldCombination(cell),fx=mix&&mix.elements.length>1?reactionPresentation(mix.elements):null;
 const material=isIce(cell)?'ice':fx?.family==='mist'?'steam':fx?.material??cell.terrain;
 const seed=Math.abs(17*cell.q+43*cell.r);
 const x=occupied?(seed%2?25:-25):seed%11-5;
 return <g transform={'translate('+x+' '+(occupied?3:seed%7-3)+')'} data-pool-art={material}>
  <Arcana material={material} stage="field" size={occupied?52:80} delay={-seed*47%1690} live={live}/>
 </g>;
}

/** Short tell on the casting side. Keep the centre of the sprite unobstructed. */
export function CastLight({element,dir,delay}:{element:Element;dir:number;delay:number}){
 return <g style={{...accentStyle(element),'--gather':delay+'ms'} as CSSProperties} transform={'translate('+(dir*47)+' -72)'} className="hx-gather">
  <g className="hx-kindle"><circle r="24" fill="var(--gem)" opacity=".38"/><g transform="scale(2.4)"><ElementFleck element={element}/></g></g>
  {[0,1,2,3].map(i=><g key={i} transform={'rotate('+i*90+')'}><path className="hx-grain" d="M-1 -17L-3 -24L0 -29L3 -24L1 -17Z" fill="var(--spark)"/></g>)}
 </g>;
}
