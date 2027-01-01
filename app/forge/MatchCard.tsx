import {useState} from 'react';
import {spells} from '../../lib/forge/content';
import {matchArea,matches} from '../../lib/forge/matches';
import {dirs,dist,key,same,type Element,type Tile} from '../../lib/forge/model';
import {baseCast} from '../../lib/forge/schools';
import {tone} from './Pieces';

// The miniature uses the actual effect geometry, including the last leg
// of a bent shot. Rotate the incoming shot to try the other five angles.
export function MatchCard({element}:{element:Element}){
 const [angle,turn]=useState(0);
 const d=dirs[angle],origin={q:-4*d.q,r:-4*d.r};
 const centre:Tile={q:0,r:0,height:0,ground:'grass',field:[element]};
 const tiles:Tile[]=[];
 for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){
  if(dist(centre,{q,r})<=3)tiles.push(!q&&!r?centre:{q,r,height:0,ground:'grass'});
 }
 const book=spells[baseCast[element]],rule=matches[element];
 const cells=matchArea({tiles,units:[],surges:true},new Map(tiles.map(t=>[key(t),t])),book,origin,centre);
 const radial=element==='dark'||element==='light';
 const diagram=<svg width="112" height="90" viewBox="-58 -52 116 104" aria-hidden="true">
  {tiles.map(t=>{
   const range=dist(t,centre),changed=cells.some(p=>same(p,t));
   if(range>2&&!changed)return null;
   return <path key={key(t)} transform={'translate('+((t.q+t.r/2)*18)+' '+(t.r*15.6)+')'}
    d="M0 -9.3 8 -4.65V4.65L0 9.3 -8 4.65V-4.65Z" stroke={changed?'currentColor':'#517488'}
    fill={changed?'currentColor':'#20374a'} fillOpacity={changed ? .78 : range<=1 ? .92 : .32}
    strokeWidth={changed?1.6:1}/>;
  })}
  {!radial&&<path d="M-39 0H-12M-17 -4L-12 0 -17 4" transform={'rotate('+(angle*60)+')'}
   fill="none" stroke="#fff4cc" strokeWidth="2.3" strokeLinejoin="round"/>}
  <path fill="#ffe298" stroke="#152430" strokeWidth="1.5" d="M0 -9 2.5 -2.5 9 0 2.5 2.5 0 9 -2.5 2.5 -9 0 -2.5 -2.5Z"/>
 </svg>;
 const body=<>{diagram}<span><b>{book.name} on {rule.field} · <strong>{rule.name}</strong></b><small>{rule.detail}</small></span></>;
 return radial?<div className="x-match-book" style={tone(element)}>{body}</div>:
  <button type="button" className="x-match-book" style={tone(element)} data-turn={angle} data-tip="Click to turn the shot. Bend gives you the same control in combat."
   onClick={()=>turn((angle+1)%6)}>{body}<i aria-hidden="true">↻</i></button>;
}
