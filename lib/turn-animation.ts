import type {FrameAction} from './character-animation.ts';

export const HEX_FACINGS=[1,2,3,5,6,7] as const;
export const HEX_BEARINGS=['SE','E','NE','NW','W','SW'] as const;
export const TURN_ACTIONS=['idle','walk','cast','hit','defeat'] as const;
export const TURN_ROWS=HEX_FACINGS.length*TURN_ACTIONS.length;
type At={q:number;r:number};

/** Legacy 8-point bearings are retained in orders, portraits and saved matches.
 * The two vertical ties favour the actor's current side. */
export function hexFacing(from:At,to:At,fallback=2){
 const r=to.r-from.r,x=2*(to.q-from.q)+r;
 if(!x&&!r)return fallback;
 const left=x<0||x===0&&fallback>=5;
 if(Math.abs(x)>Math.abs(r)*3)return left?6:2;
 return r<0?(left?5:3):(left?7:1);
}
export function turnView(facing:number){
 return [0,0,1,2,2,3,4,5][Math.round(facing)]??0;
}
export function turnRow(action:FrameAction,facing:number){
 return 6*TURN_ACTIONS.indexOf(action)+turnView(facing);
}
/** Keep two feet in the same cadence through a bend. Smooth the initial
 * push-off and braking without cutting across corners or slowing every tile. */
export function routePose(path:readonly At[],progress:number,fallback=2){
 const n=path.length-1;
 if(n<1)return {edge:0,fraction:0,facing:fallback,travel:0};
 const t=Math.max(0,Math.min(1,progress)),edge=Math.min(n-1,Math.floor(t*n));
 const p=t*n-edge;
 const fraction=n===1?p*p*(3-2*p):edge===0?p*p*(2-p):edge===n-1?p+p*p*(1-p):p;
 return {edge,fraction,travel:edge+fraction,facing:hexFacing(path[edge],path[edge+1],fallback)};
}
