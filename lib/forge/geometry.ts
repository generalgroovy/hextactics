import {at,key,same,dirs,dist,type Battle,type Fighter,type Hex,type Order,type Tile,type Spell,type Element} from './model.ts';
import {spells} from './content.ts';
import {pair,terrain} from './reactions.ts';
import {stepBonus,reachBonus,arrivalElement} from './traits.ts';
import {affinity,strikeReach} from './weapons.ts';
import {solid,add,sight,direction} from './hex-grid.ts';
import {matchArea,matchLabel} from './matches.ts';

export const hostile=(a:Fighter,b:Fighter)=>(a.seat<0)!==(b.seat<0);
export const alive=(u:Fighter)=>u.hp>0;
export const protectBlock=3;
export const guarding=(o:Order)=>o.action==='guard'||!!o.guard;
export const tileMap=(b:Battle)=>new Map(b.tiles.map(t=>[key(t),t]));
export {solid,add,sight,nearest,direction,lerp} from './hex-grid.ts';
export const active=(u:Fighter,book:Record<string,Spell>=spells)=>u.spells.map(id=>book[id]).filter(s=>s&&(!s.signature||u.charge>=3));
export const icy=(t:Tile)=>t.ground==='ice'||!!(t.field?.includes('water')&&t.field.includes('dark'));
export const flooded=(t:Tile)=>!icy(t)&&!t.field?.includes('fire')&&(t.ground==='water'||!!t.field?.includes('water'));

export type Walk={tile:Tile;effort:number;cost:number;path:Hex[]};
export function stepLimits(u:Fighter,home:Tile){
 const extra=stepBonus(u,home)+Number(!!u.status.haste);
 return {short:2+extra,long:4+extra};
}
export const waterSteps=(t:Tile)=>flooded(t)?t.field?.includes('earth')?2:1:0;
const living=(b:Battle,id:string)=>b.units.find(u=>u.id===id&&alive(u));
export function walks(b:Battle,u:Fighter,budget=4):Map<string,Walk>{
 const reach=new Map<string,Walk>();
 if(budget<1||u.status.root||!alive(u))return reach;
 const tiles=tileMap(b),home=tiles.get(key(u));
 if(!home)return reach;
 const limit=stepLimits(u,home);
 const busy=new Set(b.units.filter(alive).map(key));
 const queue:Walk[]=[{tile:home,effort:0,cost:0,path:[]}];
 // Both UI and movement use this exact route. Slide over contiguous ice on
 // one step, stopping on the final icy hex before a bank, body or cliff.
 for(let i=0;i<queue.length;i++){
  const w=queue[i];
  if(w.effort>=limit.long)continue;
  for(const d of dirs){
   let tile=tiles.get(key(add(w.tile,d)));
   if(!tile||solid(tile)||busy.has(key(tile))||tile.height>w.tile.height+1)continue;
   const effort=w.effort+1+Number(tile.height>w.tile.height)+waterSteps(tile);
   const cost=effort<=limit.short?1:2;
   if(effort>limit.long||cost>budget)continue;
   const path=[...w.path,at(tile)];
   while(icy(tile)){
    const after:Tile|undefined=tiles.get(key(add(tile,d)));
    if(!after||!icy(after)||solid(after)||busy.has(key(after))||after.height>tile.height+1)break;
    tile=after;path.push(at(tile));
   }
   const k=key(tile);
   if((reach.get(k)?.effort??Infinity)<=effort)continue;
   const next={tile,effort,cost,path};
   reach.set(k,next);queue.push(next);
  }
 }
 return reach;
}
export function moves(b:Battle,id:string,budget=4):Array<Hex&{cost:number}>{
 const u=living(b,id);
 return u?[...walks(b,u,budget).values()].map(w=>({...at(w.tile),cost:w.cost})):[];
}
export function path(b:Battle,o:Order):Hex[]{
 const u=living(b,o.unit);
 return u&&o.move?walks(b,u).get(key(o.move))?.path??[]:[];
}
export function bendPrice(b:Battle,u:Fighter){return b.reunion&&b.round===1&&u.seat>=0||u.sign==='comet'&&!u.signUsed?0:1}
export function cost(b:Battle,o:Order):number{
 const u=living(b,o.unit);
 if(!u)return Infinity;
 const move=o.move&&!same(u,o.move)?walks(b,u).get(key(o.move))?.cost??Infinity:0;
 const main=o.action==='strike'?1:o.action==='cast'||o.spell?spells[o.spell??'']?.ap??0:0;
 return move+main+Number(guarding(o)||!!o.protect)+(o.via?bendPrice(b,u):0);
}
export function reach(u:Fighter,s:Spell,a:Tile,z:Tile):number{
 if(!s.range)return 0;
 return Math.max(1,s.range+affinity(u,s.element)+reachBonus(u,a)+Number(!!a.field?.includes('air')&&terrain(a).includes('light'))+Number(a.height>z.height)-Number(a.height<z.height)-2*Number(!!u.status.blind));
}
export function canStrike(tiles:Map<string,Tile>,u:Fighter,a:Tile,z:Tile){
 const distance=dist(a,z);
 return distance>=1&&distance<=strikeReach(u)&&Math.abs(a.height-z.height)<=1&&(distance===1||sight(tiles,a,z));
}
export function canCast(tiles:Map<string,Tile>,u:Fighter,s:Spell,a:Tile,z:Tile,via?:Hex):boolean{
 if(s.effect?.split(' ').includes('wall')&&(solid(z)||same(a,z)))return false;
 const range=reach(u,s,a,z);
 if(!via)return dist(a,z)<=range&&sight(tiles,a,z);
 const m=tiles.get(key(via));
 if(!m||solid(m)||!s.damage||!s.range||same(a,m)||same(z,m)||same(a,z)||dist(a,m)>3)return false;
 return dist(a,m)+dist(m,z)<=range+1&&sight(tiles,a,m)&&sight(tiles,m,z);
}
export function targets(b:Battle,o:Order):Hex[]{
 const u=living(b,o.unit);
 return u?eligibleTargets(b,o,u):[];
}
// Forecast, validation and the board share one selector. During a turn we
// only have to test the submitted destination, not every tile on the map.
function eligibleTargets(b:Battle,o:Order,u:Fighter,only?:Hex):Hex[]{
 const tiles=tileMap(b),start=tiles.get(key(o.move??u));
 if(!start)return [];
 if(o.action==='strike')return b.units.filter(v=>alive(v)&&hostile(u,v)&&canStrike(tiles,u,start,tiles.get(key(v))!)).map(at);
 const s=active(u).find(s=>s.id===o.spell);
 if(!s)return [];
 const aim=only&&tiles.get(key(only));
 const candidates=only?(aim?[aim]:[]):b.tiles;
 return candidates.filter(z=>canCast(tiles,u,s,start,z,o.via)&&(!s.effect?.split(' ').includes('wall')||!b.units.some(v=>alive(v)&&same(v,z)))).map(at);
}
export function corners(b:Battle,o:Order):Hex[]{
 const u=living(b,o.unit);
 if(!u)return [];
 const s=active(u).find(s=>s.id===o.spell);
 const tiles=tileMap(b),a=tiles.get(key(o.move??u));
 if(!s||!a||!s.damage||!s.range||cost(b,{...o,via:undefined})+bendPrice(b,u)>4)return [];
 return b.tiles.filter(t=>!solid(t)&&!same(a,t)&&dist(a,t)<=3&&sight(tiles,a,t)&&
  b.tiles.some(z=>canCast(tiles,u,s,a,z,t))).map(at);
}
export function area(b:Battle,o:Order):Hex[]{
 if(!o.aim)return [];
 const s=spells[o.spell??''];
 if(!s||o.action==='strike')return [at(o.aim)];
 return b.tiles.filter(t=>dist(t,o.aim!)<=s.radius).map(at);
}
const point=(p:Hex)=>p&&Number.isInteger(p.q)&&Number.isInteger(p.r);
/** Validation deliberately accepts an unfinished move-only or stand-still plan.
 * The service charges scouting before sending the remaining AP here. */
export function issue(b:Battle,o:Order,spent=0):string|undefined{
 if(b.winner)return 'Battle over';
 if(!o||typeof o!=='object'||Array.isArray(o)||typeof o.unit!=='string')return 'Choose a fighter';
 const u=living(b,o.unit);
 if(!u)return 'Fighter unavailable';
 if(o.guard!==undefined&&typeof o.guard!=='boolean'||o.action!==undefined&&!['strike','cast','guard'].includes(o.action))return 'Unknown action';
 if(!Number.isInteger(spent)||spent<0||spent>4)return 'Invalid AP';
 if(o.move!==undefined&&!point(o.move))return 'Cannot reach that hex';
 if(o.via!==undefined&&!point(o.via))return 'Choose a corner';
 if(o.echo!==undefined&&typeof o.echo!=='boolean'||o.echo&&(o.action!=='cast'||!u.sign||!u.echo||u.echo===spells[o.spell??'']?.element))return 'Choose a different element to blend';
 if(o.protect!==undefined){
  const ally=typeof o.protect==='string'&&living(b,o.protect);
  if(!b.protect||b.floor<3||u.seat<0||!ally||ally.seat<0||ally===u)return 'Choose a living teammate';
  if(guarding(o))return 'Choose Guard or Protect';
 }
 if(o.action==='cast'){
  if(!o.spell||!u.spells.includes(o.spell)||!Object.hasOwn(spells,o.spell))return 'Choose a known spell';
  if(spells[o.spell].signature&&u.charge<3)return 'Charge your signature first';
 }else if(o.spell!==undefined||o.via!==undefined)return 'Select a spell first';
 const total=cost(b,o)+spent;
 if(!Number.isFinite(total))return 'Cannot reach that hex';
 if(total>4)return 'Not enough AP';
 if(o.action==='cast'||o.action==='strike'){
  if(!o.aim||!point(o.aim)||!eligibleTargets(b,o,u,o.aim).some(t=>same(t,o.aim!)))return o.action==='strike'?(strikeReach(u)>1?'Check Strike reach and sight':'Strike an adjacent rival'):'Check range and clear sight';
 }else if(o.aim!==undefined)return 'Choose an action first';
}
// A field with two elements lends its other half only to one of its own
// schools. A third school passes through the corner without borrowing.
export function terrainLoan(t:Tile,element:Element,carry?:boolean):Element|undefined{
 const es=terrain(t);
 if(es.length===1)return es[0];
 if(carry&&es.length===2&&es.includes(element))return es[0]===element?es[1]:es[0];
}

// The trace is taken against the board before the volley. A passing ray,
// a splash, another wake or a collision cannot repeat it. A bend changes
// the last leg, so the same pool can be used in six different directions.
export function traceWake(tiles:Map<string,Tile>,from:Hex,aim:Tile,element:Element,carry?:boolean){
 if(same(from,aim)||solid(aim))return;
 const loan=terrainLoan(aim,element,carry);
 if(!loan||loan===element)return;
 const mix=pair(element,loan),dir=direction(from,aim);
 const area:Hex[]=[];
 let last=aim;
 for(let i=0;i<3;i++){
  const t=tiles.get(key(add(last,dir)));
  if(!t||solid(t)||t.height>last.height||terrain(t).some(e=>!mix.includes(e)))break;
  area.push(at(t));last=t;
 }
 if(area.length)return {area,elements:mix};
}

// An attacker on the other side of a bend can drive a field beyond
// its normal splash. Evaluate only the few sources that might extend
// the union. Use the same AP, sight and elevation tests as a real cast.
function trailDanger(b:Battle,u:Fighter,book:Spell[],tiles:Map<string,Tile>,steps:{tile:Tile;cost:number}[],out:Set<Tile>){
 if((!b.craft||b.floor<4)&&!b.surges||out.size===tiles.size)return;
 const extra=bendPrice(b,u);
 const exposed=(h:Hex)=>{const t=tiles.get(key(h));return t&&!out.has(t)};
 for(const aim of b.tiles){
  const supply=terrain(aim);
  if((supply.length!==1&&!(b.currents&&supply.length===2))||solid(aim))continue;
  const attempts=book.filter(s=>supply.length===1&&s.element===supply[0]?
    b.surges&&matchLabel(s)&&(s.element==='fire'||s.element==='dark'):
    b.craft&&b.floor>=4&&(supply.length===1||supply.includes(s.element)));
  if(!attempts.length)continue;
  for(const d of dirs){
   const behind={q:aim.q-d.q,r:aim.r-d.r};
   const possible=attempts.map(s=>({s,trail:supply.length===2||s.element!==supply[0]?traceWake(tiles,behind,aim,s.element,b.currents):
     {area:matchArea(b,tiles,s,behind,aim),elements:[s.element]}}))
    .filter(x=>x.trail?.area.some(exposed));
   if(!possible.length)continue;
   const lane=(t:Tile)=>!same(t,aim)&&same(direction(t,aim),d);
   // Gravity Well can also be dropped at the caster's feet.
   const corners=b.tiles.filter(m=>!solid(m)&&lane(m)&&sight(tiles,m,aim));
   for(const {s,trail} of possible){
    if(!trail?.area.some(exposed))continue;
    const compatible=(tile:Tile,m?:Tile)=>{
     const loan=m&&terrainLoan(m,s.element,b.currents);
     if(!b.currents)return !loan||trail.elements.includes(loan);
     // Echo overrides a corner. An off-school corner overrides an imprint.
     if(u.echo&&u.sign&&u.echo!==s.element&&trail.elements.includes(u.echo))return true;
     const borrowed=loan&&loan!==s.element?loan:arrivalElement(u,s,tile,m);
     return !borrowed||trail.elements.includes(borrowed);
    };
    const reachable=steps.some(({tile,cost})=>cost+s.ap<=4&&(
     (lane(tile)||same(tile,aim)&&s.element==='dark'&&trail.elements.length===1)&&
      canCast(tiles,u,s,tile,aim)&&compatible(tile)||
     cost+s.ap+extra<=4&&corners.some(m=>canCast(tiles,u,s,tile,aim,m)&&compatible(tile,m))));
    if(reachable)for(const h of trail.area)out.add(tiles.get(key(h))!);
   }
  }
 }
}
/** Threat is a union of possible endpoints and splashes. A 3 AP attack
 * can bend from rest or follow a short move, but cannot do both. Keep
 * only the largest affordable footprint already proved at each centre. */
export function danger(b:Battle,id:string):Hex[]{
 const u=living(b,id);
 if(!u)return [];
 const book=active(u).filter(s=>s.damage&&!s.effect?.includes('wall')).sort((a,b)=>b.radius-a.radius);
 const tiles=tileMap(b),out=new Set<Tile>();
 const steps=[{tile:tiles.get(key(u))!,cost:0},...walks(b,u).values()];
 const hits=new Map<Tile,number>();
 for(const {tile:a,cost} of steps){
  const affordable=book.filter(s=>cost+s.ap<=4);
  const via=affordable.some(s=>s.ap+cost+bendPrice(b,u)<=4)
   ?b.tiles.filter(t=>!solid(t)&&!same(a,t)&&dist(a,t)<=3&&sight(tiles,a,t)):[];
  for(const z of b.tiles){
   const d=dist(a,z);
   if(canStrike(tiles,u,a,z))out.add(z);
   for(const s of affordable){
    if((hits.get(z)??-1)>=s.radius)break;
    const range=reach(u,s,a,z);
    if(d>range+1)continue;
    if(d<=range&&sight(tiles,a,z)||cost+s.ap+bendPrice(b,u)<=4&&s.range&&d&&via.some(m=>
     !same(m,z)&&dist(a,m)+dist(m,z)<=range+1&&sight(tiles,m,z))){
     hits.set(z,s.radius);
     break;
    }
   }
  }
 }
 for(const [centre,r] of hits)for(const z of b.tiles)if(dist(centre,z)<=r)out.add(z);
 // A distant ring is threatened only by an exact reachable centre. Splash
 // over an unreachable inlet does not send anything to the second ring.
 if(b.rings)for(const [i,h] of b.rings.entries()){
  const inlet=tiles.get(key(h)),outlet=tiles.get(key(b.rings[1-i]));
  if(!inlet||!outlet||solid(inlet)||solid(outlet)||!hits.has(inlet))continue;
  for(const z of b.tiles)if(!solid(z)&&dist(outlet,z)<=1)out.add(z);
 }
 trailDanger(b,u,book,tiles,steps,out);
 return b.tiles.filter(t=>out.has(t)).map(at);
}
