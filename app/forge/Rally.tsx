import {rallyHp} from '../../lib/forge/model';
import {points} from '../../lib/forge/points';
import {terms} from './terms';

// One symbol across the route, outgoing shield and receiving party.
export function RallyMark(){
 return <svg className="x-rally-mark" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
  <path fill="#66e5c4" d="M6 0h4v1h3v1h2v7h-1v2h-2v2h-2v2H6v-2H4v-2H2V9H1V2h2V1h3z"/>
  <path fill="#104745" d="M6 2h4v1h3v6h-1v1h-2v2H9v1H7v-1H6v-2H4V9H3V3h3z"/>
  <path fill="#ffecaa" d="M7 4h2v2h2v2H9v2H7V8H5V6h2z"/>
 </svg>;
}
export const rallyLabel='Rally · '+points(rallyHp)+' HP';
export function shieldHelp(heal?:boolean,ward?:boolean,rally?:boolean){
 return 'Block up to 20 damage this turn.'+(heal?' Heal 20 HP, or 10 after dusk.':'')+
  (ward?' If unused, gain Ward next turn.':'')+(rally?'\nAlso grants Rally to this room. '+terms.Rally:'');
}
