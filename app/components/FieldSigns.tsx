import type {CSSProperties} from 'react';
import {trailSteps,type LifeChange,type XY} from '../../lib/field-reading';
import type {FlightRoute} from '../../lib/combat-clarity-v23';

export const accents:Record<string,{rim:string;core:string;shade:string}>={
 water:{rim:'#47c9ff',core:'#e0ffff',shade:'#10477c'},
 fire:{rim:'#ff7042',core:'#fff6a4',shade:'#892a18'},
 earth:{rim:'#e7a058',core:'#ffebae',shade:'#694026'},
 air:{rim:'#8ce77a',core:'#eeffbd',shade:'#2d622d'},
 dark:{rim:'#bf8bff',core:'#fff1ff',shade:'#4d2a84'},
 light:{rim:'#ffcd46',core:'#ffffed',shade:'#8d5508'},
};
export const accentStyle=(key:string)=>{
 const palette=accents[key]??accents.light;
 return {'--spark':palette.core,'--gem':palette.rim,'--umber':palette.shade} as CSSProperties;
};

/** The same six hand-drawn silhouettes appear beside the champion and on contact. */
export function ElementFleck({element}:{element:string}){
 const silhouettes:Record<string,[string,string]>={
  water:['M-1-6h2v3h2v3h1v4H2v1h-4V4h-2V0h1v-3h2Z','M-2 0h1v2h2v1h-3Z'],
  fire:['M-1-7h2v2h2v5h1v-2h1v6H3v2h-6V4h-2v-6h2v2h1v-4h1Z','M0-2h1v3h1v3h-4V2h1V0h1Z'],
  earth:['M-3-4h5v1h2v2h1v5H2v1h-6V3h-1v-5h2Z','M-3-3h5v2h-4v2h-2v-3h1Z'],
  air:['M-6 2h2v-3h3v-2h6v-2h1v5H4v2H1v2h-7Z','M-3 1h2v-2h4v1H1v2h-4Z'],
  dark:['M-1-6h2v2h2v2h2v4H3v2H1v2h-2V4h-2V2h-2v-4h2v-2h2Z','M-1-3h2v2h1v2H1v2h-2V1h-1v-2h1Z'],
  light:['M-1-7h2v4h2v2h4v2H3v2H1v4h-2V3h-2V1h-4v-2h4v-2h2Z','M-1-3h2v2h2v2H1v2h-2V1h-2v-2h2Z']
 };
 const [base,glint]=silhouettes[element]??silhouettes.light;
 return <g shapeRendering="crispEdges">
  <path d={base} fill="var(--gem)" stroke="var(--umber)" strokeWidth="2" paintOrder="stroke"/>
  <path d={glint} fill="var(--spark)"/>
 </g>;
}

export function TravelMarks({route,locked=false}:{route:XY[];locked?:boolean}){
 if(route.length<2)return null;
 const points=route.map(p=>p.x+','+p.y).join(' ');
 return <g className="fs-steps" data-locked={locked} aria-hidden="true" pointerEvents="none">
  <polyline points={points} fill="none" stroke="#092c30" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/>
  <polyline points={points} fill="none" stroke="#6deacd" strokeWidth="4" strokeDasharray={locked?'none':'10 7'} />
  {trailSteps(route).map(({step,x,y,angle})=><g key={step} transform={`translate(${x} ${y}) rotate(${angle})`}>
   <path className="fs-print" style={{animationDelay:-step*.28+'s'}} fill="#c0fff1" stroke="#102926" strokeWidth="3"
     d="M-9-11H-1L10 0 -1 11H-9L1 0Z"/>
  </g>)}
 </g>;
}

/** The diamond is the second point of the route, never an impact reticle.
 * Offset it beside occupied hexes so a Guard's face stays readable. */
export function BendMark({at,carried,relayId,occupied,scale=2}:{
 at:XY;carried?:string;relayId?:string;occupied?:boolean;scale?:number;
}){
 const shift=occupied?72:0;
 return <g transform={`translate(${at.x} ${at.y})`} pointerEvents="none" aria-hidden="true"
   data-bend-at={at.x+','+at.y} data-carried={carried} data-relay={relayId}>
  {occupied&&<path d="M37 0H67" stroke="#fff4b7" fill="none" strokeWidth="4" strokeDasharray="5 4"/>}
  <g transform={`translate(${shift} 0) scale(${scale})`} style={accentStyle(carried??'light')}>
   <path d="M0 -13 13 0 0 13 -13 0Z" fill="#112431" stroke="#112431" strokeWidth="3"/>
   <path d="M0 -13 13 0 0 13 -13 0Z" fill="none" stroke={carried?'var(--gem)':'#fff4b7'} strokeWidth="1.7"/>
   {carried?<ElementFleck element={carried}/>:<path d="M-5 5V-2H5M1-6 5-2 1 2" stroke="#fff4b7" strokeWidth="2.4" fill="none"/>}
  </g>
 </g>;
}

export function ShotLine({route,element,locked}:{route:FlightRoute;element:string;locked:boolean}){
 const length=route.length;
 if(length<40)return null;
 const gap=Math.min(54/length,.22);
 const flight=route.path(route.turn?Math.min(gap,(1-route.turn.at)/2):gap),middle=route.at((route.turn?.at??1)/2);
 return <g aria-hidden="true" pointerEvents="none" className="fs-flight" fill="none" strokeLinejoin="round" style={accentStyle(element)} data-planned={locked}>
  <path d={flight} stroke="var(--umber)" strokeWidth="10" opacity=".8"/>
  <path d={flight} stroke="var(--gem)" strokeWidth="6"/>
  <path className="fs-sight" d={flight} stroke="var(--spark)" strokeWidth="3.5" strokeDasharray="11 17"/>
  {(!route.turn||Math.hypot(middle.x-route.turn.x,middle.y-route.turn.y)>58)&&<g transform={`translate(${middle.x} ${middle.y}) scale(2.1)`}>
   <path d="M-9-5L0-10 9-5V5L0 10 -9 5Z" fill="#141d22" stroke="var(--spark)"/>
   <ElementFleck element={element}/>
  </g>}
 </g>;
}

/** The damaged segment sits inside the true bar. The actual HP count stays put. */
export function HealthPrediction({change}:{change:LifeChange}){
 const left=-9+35*Math.min(change.before,change.after)/change.max;
 return <rect data-hp-preview={change.delta} className="fs-health-change" x={left} y="-5"
  width={Math.min(35,35*Math.abs(change.delta)/change.max)} height="6" fill={change.delta>0?'#abff78':'#ffe6b1'}/>;
}

export function TargetFlag({at,name,scale,change,top,friend}:{at:XY;name:string;scale:number;change?:LifeChange;top:number;friend:boolean}){
 const text=change?name+' '+(change.delta>0?'+':'−')+Math.abs(change.delta)+' HP':name;
 const width=Math.max(42,Math.round(text.length*3.65)+10);
 const color=friend?'#89ffde':'#ffaf92';
 return <g transform={`translate(${at.x} ${at.y-top}) scale(${scale})`} pointerEvents="none" aria-hidden="true" className="fs-target" data-prediction={change?.delta}>
   <path fill="#14202add" stroke={color} strokeWidth="1.5" d={`M-${width-4} -11H${width-4}l4 4V7l-4 4H5L0 16 -5 11H-${width-4}l-4-4V-7Z`}/>
   <text y="4" textAnchor="middle" fill="#fff8d8">{name}{change&&<tspan fill={change.delta>0?'#9dfbca':'#ffab86'}>{(change.delta>0?' +':' −')+Math.abs(change.delta)+' HP'}</tspan>}</text>
 </g>;
}

/** Impact only. data-terrain-arrival ties these keyframes to the playback clock. */
export function SpellBreak({element,at,large,dense}:{element:string;at:XY;large:boolean;dense:boolean}){
 const radius=large?276:102,amount=dense?6:11;
 return <g pointerEvents="none" aria-hidden="true" data-terrain-arrival="true" data-spell-break={element} transform={`translate(${at.x} ${at.y})`} style={accentStyle(element)}>
  <g className="fs-surge">
   <ellipse rx={radius} ry={radius*.52} fill="none" stroke="var(--gem)" strokeWidth="12"/>
   <ellipse rx={radius*.93} ry={radius*.48} fill="none" stroke="var(--spark)" strokeWidth="4"/>
  </g>
  {Array.from({length:amount},(_,i)=>{
   const a=(i+.25)*Math.PI*2/amount,reach=radius*(.68+((i*7)%4)*.12);
   const x=Math.round(Math.cos(a)*reach),y=Math.round(Math.sin(a)*reach*.52);
   return <g key={i} className="fs-scatter" style={{'--ox':x+'px','--oy':y+'px','--arc':(element==='fire'?137:element==='water'?102:73)+i%3*13+'px',animationDelay:(i%4)*48+'ms'} as CSSProperties}>
    <g transform={'scale('+(i%3===0?2.45:1.75)+')'}><ElementFleck element={element}/></g>
   </g>;
  })}
 </g>;
}
