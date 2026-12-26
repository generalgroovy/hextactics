import type {Biome} from '../../lib/arena-v7';
import {TILE_SCALE,type ScreenPoint} from '../../lib/battlefield-geometry';
import type {GroundEdge} from '../../lib/world-readability-v24';

const atlas=['grass','pool','rock','wood'] as const;
const material:Record<Biome,typeof atlas[number]>={plain:'grass',earth:'rock',forest:'wood',water:'pool',marsh:'pool',ruins:'rock'};
// One decoded sheet, four world-space paints. Inset each quadrant by 3 source
// pixels so image filtering never pulls a neighbouring material into a seam.
export function HighlandPaints({uid}:{uid:string}){
 return <>{atlas.map((kind,i)=><pattern id={uid+'-floor-'+kind} key={kind} width="352" height="270" patternUnits="userSpaceOnUse" viewBox="0 0 621 621" preserveAspectRatio="none" overflow="hidden">
   <image href="/art/grasslands.webp" width="1254" height="1254" x={-3-(i%2)*627} y={-3-Math.floor(i/2)*627}/>
 </pattern>)}
 <radialGradient id={uid+'-slope'} cx=".39" cy=".2" r=".89">
  <stop stopColor="#ffe2a5" stopOpacity=".09"/><stop offset=".7" stopColor="#0d2731" stopOpacity=".02"/><stop offset="1" stopColor="#021628" stopOpacity=".24"/>
 </radialGradient></>;
}

export function HighlandGround({uid,biome,at,edges,spell,hex}:{uid:string;biome:Biome;at:ScreenPoint;edges?:readonly GroundEdge[];spell:boolean;hex:string}){
 const x=at.x/TILE_SCALE,y=at.y/TILE_SCALE;
 // Undo the local translation for the paint only. Grain stays continuous
 // across adjacent hexes and moves exactly with camera pan, shake and zoom.
 return <>
  <path className="hx-material" data-active={spell||undefined} transform={`translate(${-x} ${-y})`}
    d={`M${x} ${y-30}l44 15v30l-44 15-44-15v-30z`} fill={`url(#${uid}-floor-${material[biome]})`}/>
  <polygon points={hex} fill={`url(#${uid}-slope)`}/>
  {edges?.map(({edge,kind,path})=><path key={edge} d={path} fill="none" stroke={kind==='woodland'?'#103c32':'#d5cba1'} strokeWidth={kind==='woodland'?2:1.2} opacity={kind==='rise'?.74:.38}/>)}
 </>;
}
