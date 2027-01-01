import {at,key,same,dirs,dist,type Element,type Battle,type Hex,type Spell,type Tile} from './model.ts';
import {baseCast} from './schools.ts';
import {terrain} from './reactions.ts';
import {add,direction,lerp,nearest,sight,solid} from './hex-grid.ts';

// One mechanic, six spatial choices. This table also feeds the book, search,
// aim prompt and combat log. The stored order is still an ordinary cast.
export const matches:Record<Element,{name:string;field:string;cue:string;detail:string}>={
 water:{name:'Ice Run',field:'Flood',cue:'Freeze a sliding lane',
  detail:'Freeze the centre and up to 2 hexes ahead. Step onto the ice to slide. Fire melts it.'},
 fire:{name:'Forkfire',field:'Fire',cue:'Light two trails',
  detail:'Fire forks left and right for up to 2 hexes. The flames affect both teams. Water makes Steam.'},
 earth:{name:'Stone Gate',field:'Stone',cue:'Raise two side walls',
  detail:'Raise temporary walls on the empty flanks ahead. The middle stays open. Walls take effect after shots land.'},
 air:{name:'Wind Tunnel',field:'Wind',cue:'Push rivals along the shot',
  detail:'Rivals between you and the splash are swept 2 hexes toward it. A Bend turns the last stretch into the tunnel.'},
 light:{name:'Halo',field:'Light',cue:'Cleanse and heal out to 2',
  detail:'Cleanse allies within 2 hexes. The outer ring also heals 10 HP. Only the normal splash damages rivals.'},
 dark:{name:'Gravity Well',field:'Dark',cue:'Pull the outer ring in',
  detail:'Pull rivals exactly 2 hexes away one step inward. Guard to resist. Only the normal splash drains charge.'}
};
export const matchLabel=(s:Spell)=>s.id===baseCast[s.element]?matches[s.element]:undefined;
export function isSource(t:Tile,element:Element){
 if(solid(t))return false;
 const es=terrain(t);
 return es.length===1&&es[0]===element;
}

// Called with the board at launch. Never feed an effect back into the same
// volley. An elemental pair takes precedence over a matching cast.
export function matchArea(b:Pick<Battle,'tiles'|'units'|'surges'|'find'|'rings'>,tiles:Map<string,Tile>,s:Spell,from:Hex,t:Tile):Hex[]{
 if(!b.surges||!matchLabel(s)||!isSource(t,s.element))return [];
 const e=s.element;
 if(e==='light'||e==='dark'){
  return b.tiles.filter(h=>!solid(h)&&dist(h,t)<=2&&(e==='light'||dist(h,t)===2)&&sight(tiles,t,h)).map(at);
 }
 // A shot dropped at the caster's feet has no forward direction.
 if(same(from,t))return [];
 const area:Hex[]=[];
 if(e==='air'){
  const n=dist(from,t);
  for(let i=1;i<n-s.radius;i++){
   const h=tiles.get(key(nearest(lerp(from,t,i/n))));
   if(!h||solid(h))break;
   area.push(at(h));
  }
  return area;
 }
 const ahead=direction(from,t),i=dirs.indexOf(ahead);
 if(e==='water')area.push(at(t));
 for(const d of e==='water'?[ahead]:[dirs[(i+5)%6],dirs[(i+1)%6]]){
  let last=t;
  for(let step=0;step<2;step++){
   const h=tiles.get(key(add(last,d)));
   if(!h||solid(h)||h.height>last.height)break;
   if(e==='earth'){
    if(!h.rune&&!h.restore&&(!b.find||!same(h,b.find))&&!b.rings?.some(p=>same(p,h))&&
      !b.units.some(u=>u.hp>0&&same(u,h)))area.push(at(h));
    break;
   }
   if(e==='water'&&terrain(h).includes('fire'))break;
   area.push(at(h));last=h;
  }
 }
 return area;
}
