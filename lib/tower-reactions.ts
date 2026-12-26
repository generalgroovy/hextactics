import {distance,type Element,type Point} from './game.ts';

type Hit={target:Point;spell:{damage:number;element:Element}};
type Ground=Point&{ttl?:number;elements?:readonly Element[]};

/** Test surviving hostile shots against the ground *before* this exchange.
 * The caller supplies only attacks that reached this occupant. A large
 * footprint mixes fields everywhere, but only its aimed hex can earn damage. */
export function comboAt(tile:Ground,hits:readonly Hit[]){
 let first:Element|undefined,prepared=false;
 for(const {target,spell} of hits){
  if(target.q!==tile.q||target.r!==tile.r||spell.damage<=0)continue;
  if(first&&first!==spell.element)return 'together' as const;
  first=spell.element;
  if(tile.ttl&&tile.elements?.length&&!tile.elements.includes(spell.element))prepared=true;
 }
 return prepared?'ground' as const:undefined;
}

type Body=Point&{id:string;owner:number;hp:number};
/** Positions must be the actual landings, including bounces. Personal Guard
 * takes precedence. Multiple adjacent guards never stack or chain. */
export function guardCover<T extends Body>(units:readonly T[],guards:ReadonlySet<string>){
 const result=new Map<string,T>();
 const defending=units.filter(u=>u.hp>0&&guards.has(u.id)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 for(const u of units){
  if(u.hp<=0||guards.has(u.id))continue;
  const ally=defending.find(a=>a.owner===u.owner&&distance(a,u)===1);
  if(ally)result.set(u.id,ally);
 }
 return result;
}
