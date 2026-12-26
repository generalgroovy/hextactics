'use client';
import {Fireflies} from './Highlands';

/** Static background. No render loop or resize observer behind menu controls. */
export default function TowerVista({chart=false}:{chart?:boolean}){
 return <span aria-hidden="true" className={'td-vista hx-landscape'+(chart?' td-chart':'')}>
   {!chart&&<Fireflies/>}
 </span>
}
