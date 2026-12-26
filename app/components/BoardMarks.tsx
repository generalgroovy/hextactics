import {SIDES, type Relation,type GroundNote,type fieldMarks} from '../../lib/board-ink';
import {combinationById} from '../../lib/combinations-v16';
import {FieldRune} from './FieldSignal';
import './board-ink.css';

export function SideBadge({side}:{side:Relation}){
 const style=SIDES[side];
 return <svg className="bm-side" width="18" height="18" viewBox="-13 -13 26 26" data-team={side} aria-hidden="true">
   <path d={style.shape} fill={style.color} stroke={style.ink} strokeWidth="2.3"/>
   <path d={side==='foe'?'M-4-1H4V2H-4Z':side==='ally'?'M-5-3H0L3 0 0 3H-5L-2 0Z':'M-5-3H5V0L0 5-5 0Z'} fill={style.ink}/>
 </svg>;
}
const help={
 mine:'Teal shields · You control these fighters.',
 ally:'Blue flags · Teammates choose their own orders.',
 foe:'Red diamonds · Hover an enemy to see its possible reach.'
};
export function TeamKey({totals,locked,focus,toggle}:{totals:Record<Relation,number>;locked:Relation|null;focus:(v:Relation|null)=>void;toggle:(v:Relation|null)=>void}){
 return <div className="bm-teams" role="group" aria-label="Highlight fighters" onPointerLeave={()=>focus(null)}>
  {(['mine','ally','foe'] as const).map(side=>totals[side]>0&&<button key={side} type="button" aria-label={'Highlight '+(side==='mine'?'your fighters':SIDES[side].name.toLowerCase())+' · '+totals[side]} aria-pressed={locked===side} data-team={side}
    data-tip={help[side]+'\nClick to keep highlighted. Click again to clear.'}
    onPointerEnter={()=>focus(side)} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))focus(side)}} onBlur={()=>focus(null)}
    onClick={()=>{focus(null);toggle(locked===side?null:side)}}>
    <SideBadge side={side}/><span>{side==='mine'?'You':SIDES[side].name}</span><b>{totals[side]}</b>
  </button>)}
 </div>;
}
export function Footing({side,offset,width,chosen,lit}:{side:Relation;offset:number;width:number;chosen:boolean;lit:boolean}){
 const c=SIDES[side],w=Math.round(width),d=side==='foe'?`M0-24 ${w} 0 0 25 ${-w} 0Z`:
  side==='ally'?`M${-w}-16 H${w-19}L${w} 0 ${w-19} 18H${-w}l16-18Z`:
  `M${-w+10}-17H${w-10}l10 10V4L${w-17} 15 0 24 ${-w+17} 15 ${-w} 4V-7Z`;
 return <g transform={`translate(${offset} 0)`} data-foot={side} strokeLinejoin="round">
  <path d={d} fill="#142030" stroke="#101c29" strokeWidth={chosen||lit?13:9}/>
  <path d={d} fill={c.color} stroke={c.ink} strokeWidth={lit?6:4}/>
  {(chosen||lit)&&<path d={`M${-w+8}-21H${-w-10}v14 M${-w-10} 6v14h18 M${w-8}-21H${w+10}v14 M${w+10} 6v14h-18`} fill="none" stroke={chosen?'#ffe383':'#fffbe6'} strokeWidth="6" paintOrder="stroke"/>}
 </g>
}

// These marks describe an effect even when the terrain texture is hidden by a plan.
const marks={
 fire:'M-15 17V-1L-7 6V-19L8-6V1L15-6V16ZM-5 17V6L4 10V17',
 water:'M-20-6L-10-12 0-6 10-12 20-6M-20 6L-10 0 0 6 10 0 20 6M-14 16L-9 13 0 17 10 13 15 16',
 ice:'M0-21V21M-18-11L18 11M-18 11L18-11M-8-16L0-10 8-16M-8 16L0 10 8 16',
 earth:'M-20 13L-10-8-4 0 4-16 20 13ZM-4 0L3 13',
 air:'M-20-7H4V-14H-3M-20 3H18V-6H13M-10 13H6V19',
 light:'M0-21 6-5 20 0 6 6 0 21-6 6-20 0-6-5Z',
 dark:'M6-18Q-19 0 12 13Q-13 25-18 1Q-17-16 6-18Z',
 steam:'M-19 12H19M-16 0H16M-10-12H10',
 cover:'M-16-16H16V2L0 18-16 2Z',
 heal:'M-18 0H18M0-18V18',
 wall:'M-18-13H18V13H-18ZM-18 0H18M0 0V13M-9-13V0M9-13V0',
 plain:'M-18 10H16M-4 10L-11-8M-1 10L7-14M2 10L15-5'
};
function GroundRune({note}:{note:GroundNote}){
 const mix=combinationById(note.id);
 return mix&&mix.elements.length>1?<FieldRune mix={mix}/>:<g stroke={note.color} fill="none" strokeWidth="5" strokeLinecap="square">
  <path d={marks[note.stamp]}/></g>
}
export function GroundIcon({note}:{note:GroundNote}){
 return <svg className="bm-ground-icon" width="21" height="21" viewBox="-33 -33 66 66" aria-hidden="true"><GroundRune note={note}/></svg>;
}
export function GroundLabels({items,scale,inspect}:{items:ReturnType<typeof fieldMarks>;scale:number;inspect:boolean}){
 return <g className="bm-fields" aria-hidden="true" pointerEvents="none">
  {items.map(({region,at,note,half})=><g key={region.id} data-field-tag={region.material} transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
   <rect x={-half} y={-11} width={half*2} height="22" rx="4" fill="#0c202a" fillOpacity=".96" stroke={note.color} strokeWidth="1.5"/>
   <g transform={`translate(${-half+12} 0) scale(.35)`}><GroundRune note={note}/></g>
   {inspect&&<text x={-half+24} y="4.5" style={{fill:note.color}}>{note.name}</text>}
   {note.rounds&&<text x={half-17} y="4.5">{note.rounds}r</text>}
  </g>)}
 </g>
}
