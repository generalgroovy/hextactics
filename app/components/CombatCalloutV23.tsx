/** One pixel-edged speech tag per consequence. The parent controls when the
 * resolved fact becomes visible; this component never predicts a result. */
import './focused-area-v42.css';
export default function CombatCallout({label,combo=false,tone='status',row=0,centered=false,critical=false}:{label:string;combo?:boolean;tone?:'damage'|'heal'|'status';row?:number;centered?:boolean;critical?:boolean}){
 const half=Math.max(22,label.length*3.7+9);
 return <g className={`px23-callout is-${tone}${critical?' is-critical':''}`} data-combat-callout={label} data-centre-critical={critical||undefined} transform={`translate(0 ${row*29})`}>
  <g className="px23-callout-pop"><path d={`M${-half+3}-12H${half-3}v3h3V9h-3v3H6l-6 5-6-5H${-half+3}V9h-3V-9h3Z`}/><text y="4">{label}</text>{(combo||critical||centered)&&<g><title>{combo?'Combo +1':critical?'Critical hit':'Centre bonus'}</title><path className="px42-crit-badge" d="M-32-26H32v14H-32Z"/><text className="px42-crit-label" y="-16">{combo?'COMBO +1':critical?'CRIT':'CENTRE'}</text></g>}</g>
 </g>;
}
