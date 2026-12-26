import {provinceArt,type Province} from '../../lib/lands';
import type {CSSProperties} from 'react';
import {spellPresentation,type SpellVisualIdentity} from '../../lib/element-presentation';
import type {Point} from '../../lib/game';

export function sample(p:Point){
 const n=(Math.imul(p.q+27,12971)^Math.imul(p.r+8,23801))>>>0;
 return (n^(n>>>9))>>>0;
}
/** Only the painted body shifts. The floor marker and all input polygons stay on the true hex. */
export function formation(p:Point,others:readonly Point[]){
 let left=0,right=0,behind=0;
 for(const q of others){
  const dy=q.r-p.r,dx=q.q-p.q+dy*.5;
  if((!dy&&!dx)||Math.abs(dy)>2||Math.abs(dx)>1.05)continue;
  if(Math.abs(dy)===2&&dx===0){behind=Math.sign(dy);continue}
  if(Math.abs(dy)>1||Math.abs(dx)>.55&&dy)continue;
  if(dx<0)left++;else if(dx>0)right++;
 }
 const near=left+right;
 return {factor:near>2?.69:near===2?.754:near===1?.83:behind?.87:1,nudge:left===right?behind*.113:left>right?.096:-.096};
}
export function Scenery({index,size,ground=0,source}:{source?:string;index:number;size:number;ground?:number}){
 return <image x={-size*.5} y={ground-size*.976} width={size} height={size}
  style={{imageRendering:'pixelated',width:size,height:size}} pointerEvents="none"
  data-illustration={index} aria-hidden="true" href={source??'/pixel/folio/wild-'+index+'.png'}/>;

}
export function gladeStyle(key:number):CSSProperties{
 return {backgroundPosition:(key%5*25)+'% '+(Math.floor(key/5)*100/3)+'%'};
}
const families=['fire','water','air','earth','light','dark','lightning','ice','storm','metal','radiance','void','steam'];
export function Magic({spell,impact=false,material}:{spell?:SpellVisualIdentity;impact?:boolean;material?:string}){
 const family=material??(spell?spellPresentation(spell).kind:'steam');
 const row=families.indexOf(family)+(impact?families.length:0);
 return <span aria-hidden="true" className={'folio-fx'+(impact?' folio-burst':'')} data-folio-effect={family}
  style={{backgroundPositionY:row*4+'%'}}/>;
}
export function FieldProp({cell,position,solid,busy,land}:{land?:Province;cell:Point&{biome:string;well?:unknown};position:CSSProperties;solid:boolean;busy:boolean}){
 const k=sample(cell),tree=cell.biome==='forest',water=['marsh','water'].includes(cell.biome);
 const id=solid?[5,7,5,8,7,6][k%6]:tree?[0,1,1,2,0,3,4][k%7]:water?14:10+k%4;
 if(!solid&&!tree&&(busy||!cell.well&&k%7>(water?2:0)))return null;
 const structure=land&&(solid||tree||cell.well);
 const skin=structure?{backgroundImage:'url('+provinceArt(land,solid?'wall':tree?'tree':'stone')+')',backgroundPosition:'50% 100%',backgroundSize:'contain'}:gladeStyle(id);
 const style={...position,...skin,'--delay':-(k%19)*.47+'s','--offset':k%2?'-84%':'-16%'} as CSSProperties;
 return <span className={'folio-prop '+(solid?'ruin':tree?'tree':cell.well?'province-stone':'tuft')+(busy?' soft':'')} aria-hidden="true" style={style}/>;
}
