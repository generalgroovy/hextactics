'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {firstTechnique} from '../../lib/field-reading';
import {Arcana} from './Arcana';
import {ElementFleck,accentStyle} from './FieldSigns';
import ChampionFrames from './ChampionFrames';

const points=[[10,64],[20,33],[78,57],[91,41],[27,71],[84,79],[64,29],[33,19],[70,72],[13,50],[55,18],[82,31]];
export function ElementHalo({element,casting=false}:{element:string;casting?:boolean}){
 return <svg className="fs-halo" data-element={element} data-active={casting} viewBox="0 0 100 100" aria-hidden="true" focusable="false" style={accentStyle(element)}>
  <g fill="none" stroke="var(--gem)">
   <ellipse className="fs-pool" cx="50" cy="82" rx="39" ry="7.5" strokeWidth=".65" strokeDasharray="28 6 3 6"/>
   <ellipse cx="50" cy="82" rx="31" ry="5" stroke="var(--spark)" strokeWidth=".55" opacity=".8"/>
  </g>
  {points.map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
    <g className="fs-mote" style={{'--time':(2.6+(i*5%7)*.29)+'s','--lag':(-i*.86)+'s','--lean':((i%2?1:-1)*(2+i%4))+'px'} as CSSProperties}>
     <g transform={'scale('+(i%3===0?.39:.22)+')'}><ElementFleck element={element}/></g>
    </g>
   </g>)}
  {casting&&Array.from({length:12},(_,i)=><g key={'ray'+i} transform={'translate(50 52) rotate('+30*i+')'}>
   <g className="fs-release"><g transform="scale(.56)"><ElementFleck element={element}/></g></g>
  </g>)}
 </svg>;
}

export function ChampionStage({id,name,element}:{id:string;name:string;element:string}){
 const [take,play]=useState(0);
 useEffect(()=>{
  if(!take)return;
  const timer=setTimeout(()=>play(0),1260);
  return ()=>clearTimeout(timer);
 },[take]);
 return <button type="button" className="fs-actor" onClick={()=>play(last=>last+1)} aria-label={'Preview '+name+' casting'} data-tip="Click to cast">
   <ElementHalo key={take} element={element} casting={!!take}/>
   <ChampionFrames key={'actor'+take} id={id} size={294} action={take?'cast':'idle'} releaseMs={370}/>
   {take>0&&<svg key={'flash'+take} aria-hidden="true" className="hx-sample" viewBox="0 0 100 100">
    <g transform="translate(52 75)" style={{'--px-impact-delay':'370ms'} as CSSProperties}>
     <Arcana material={element} size={69} stage="burst"/>
    </g>
   </svg>}
 </button>
}

export function TechniqueMap({technique}:{technique:ReturnType<typeof firstTechnique>}){
 const {area,spell}=technique,burst=area.length>1;
 const band=(n:number)=>area.find(cell=>cell.distance===n)?.power;
 const message=(burst?'Centre '+band(0)+' · inner '+band(1)+' · rim '+band(2):'Single target · '+band(0))+' damage before protection.'+
  (spell.harm==='all'?(burst?' Allies in the area can be hit too.':' Can hit an ally.'):spell.heal?' Also heals allies.':'');
 return <span className="fs-spell-map" style={accentStyle(spell.element)} tabIndex={0} role="img"
    aria-label={spell.name+' · '+message} data-tip={message}>
  <svg viewBox="-50 -48 100 96" aria-hidden="true">
   {area.map(({q,r,distance})=><g key={q+','+r} transform={'translate('+((q+r*.5)*18)+' '+r*15.6+')'}>
    <path d="M0-9.4L8-4.7V4.7L0 9.4 -8 4.7V-4.7Z" stroke="var(--gem)" strokeWidth="1.25"
     fill={distance?'var(--gem)':'var(--spark)'} fillOpacity={distance===2?.18:distance===1?.59:1}/>
   </g>)}
   {!burst&&<path d="M-23-8v-9h9M23-8v-9h-9M23 8v9h-9M-23 8v9h9" fill="none" stroke="var(--gem)" strokeWidth="3"/>}
   <path d="M0-6L2-2 6 0 2 2 0 6 -2 2 -6 0 -2 -2Z" fill="var(--umber)"/>
  </svg>
 </span>;
}

/** An interactive example of the first mid-air reaction. No timer changes page layout. */
export function SteamLesson(){
 const [take,play]=useState(0);
 const shared=take>0&&take%2===0;
 const replay=(together:boolean)=>play(n=>n+(together===(n%2===0)?2:1));
 return <>
  <button type="button" className="fs-combine" onClick={()=>play(n=>n+1)}
   aria-label={take?shared?'Show a midair interception':'Show a shared target':'Mix Water and Fire to make Steam'}
   aria-expanded={!!take} onKeyDown={e=>{if(e.key==='Escape')play(0)}}>
    <svg key={take} viewBox="0 0 116 48" aria-hidden="true" className={take?'fs-mix':''}>
     {take>0&&<g fill="none" strokeWidth="2" opacity=".8">
      <path d={shared?'M12 9 58 29':'M12 29H58'} stroke="#0767a2" strokeDasharray="4 3"/>
      <path d={shared?'M104 9 58 29':'M104 29H58'} stroke="#a73b17" strokeDasharray="4 3"/>
      {shared&&<path d="M58 14 82 22V36L58 45 34 36V22Z" stroke="#67472d" fill="#ffdb8e"/>}
     </g>}
     {['water','fire'].map((element,i)=><g key={element} style={accentStyle(element)} transform={'translate('+(i?104:12)+' '+(shared?9:29)+')'}>
      <g className={i?'fs-mix-right':'fs-mix-left'} style={{'--drop':shared?'20px':'0px'} as CSSProperties}><g transform="scale(1.33)"><ElementFleck element={element}/></g></g>
     </g>)}
     {take?<g className="fs-cloud" strokeLinejoin="miter" shapeRendering="crispEdges">
      <path d="M33 36V24H39V17H49V10H65V15H74V22H82V36H76V40H40V36Z" fill="#cdf2f4" stroke="#41342b" strokeWidth="2.5"/>
      <path d="M35 32V25H41V19H50V12H64V18H56V23H46V30H41V32Z" fill="#fffdf3"/>
      <path d="M43 32H53V27H59V31H72V24H80V35H74V38H43Z" fill="#86b2bd"/>
      <path d="M38 10h6M70 7h5M83 16h6" stroke="#426674" strokeWidth="3"/>
     </g>:<path d="M55 19h6v7h7v6h-7v7h-6v-7h-7v-6h7z" fill="#553d23"/>}
    </svg>
    <strong>{take?'Steam':'Try a mix'}</strong>
  </button>
  {take>0&&<div className="fs-example" onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.parentElement?.querySelector<HTMLButtonElement>('.fs-combine')?.focus();play(0)}}}>
   <div role="group" aria-label="Where the spells meet">
    <button type="button" aria-pressed={!shared} onClick={()=>replay(false)}>Midair</button>
    <button type="button" aria-pressed={shared} onClick={()=>replay(true)}>Same hex</button>
   </div>
   <span role="status">{shared?'Both spells land. Steam halves spell damage.':'Both shots stop. Steam blocks sight.'}</span>
  </div>}
 </>;
}
