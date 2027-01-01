import {at,key,same,type Battle,type Element,type Hex,type Order,type Outcome} from './model.ts';
import {matchLabel,matchArea,isSource} from './matches.ts';
import {issue,targets,terrainLoan,tileMap,traceWake} from './geometry.ts';
import {arrivalElement} from './traits.ts';
import {baseCast} from './schools.ts';
import {spells} from './content.ts';
import {reaction,terrain} from './reactions.ts';
import {preview} from './planning.ts';

type Glint={kind:'star'|'trail';name:string};
export type Glints=Record<string,Glint>;
export type Stream=Hex&{mix:Element[]};
// A pair is a source only if the spell shares one of its elements. Restrict
// markers to deliberate continuations. Ordinary single fields stay readable.
export function pairCorners(b:Battle,order:Order,options:Hex[],team:Order[]):Stream[]{
 if(!b.currents||order.echo||!order.spell||!spells[order.spell])return [];
 const element=spells[order.spell].element;
 const result:Stream[]=[];
 const guards=b.units.flatMap(u=>{
  if(!u.hp||u.seat<0||u.id===order.unit)return [];
  const o=team.find(a=>a.unit===u.id);
  return o?.guard||o?.action==='guard'?[o.move??u]:[];
 });
 for(const t of b.tiles){
  if(!t.field?.length||!options.some(h=>same(h,t))||guards.some(g=>same(g,t)))continue;
  const mix=terrain(t);
  if(mix.length===2&&mix.includes(element))result.push({...at(t),mix});
 }
 return result;
}

// Only inspect at spell selection / draft changes. Do not evaluate the whole
// board on pointermove. Validate the strongest examples against public orders
// so interceptions, a blocked move and competing landings can veto a hint.
export function pairAims(b:Battle,seat:number,shot:Order,options:Hex[],team:Order[],seen:Order[],spent:Record<string,number>,limit=3):Stream[]{
 if(!b.currents||!shot.spell||!spells[shot.spell]||!b.craft||b.floor<4)return [];
 const u=b.units.find(a=>a.id===shot.unit&&a.seat===seat&&a.hp);
 if(!u)return [];
 const s=spells[shot.spell],from=shot.via??shot.move??u;
 const tiles=tileMap(b);
 const candidates=options.flatMap(h=>{
  const t=tiles.get(key(h));
  if(!t?.field?.length||terrain(t).length!==2)return [];
  const trace=traceWake(tiles,from,t,s.element,true);
  if(!trace||trace.area.length<=s.radius)return [];
  return [{h,reach:trace.area.length}];
 }).sort((a,z)=>z.reach-a.reach);
 const found:Stream[]=[];
 const others=team.filter(o=>o.unit!==u.id);
 for(const {h} of candidates.slice(0,limit+2)){
  const order={...shot,aim:at(h)};
  if(issue(b,order,spent[u.id]??0))continue;
  const {events}=preview(b,[...others,order],seen,seat,spent,true).outcome;
  const trail=events.find(e=>e.kind==='wake'&&e.actor===u.id);
  if(!trail?.elements||!trail.area||trail.area.length<=s.radius)continue;
  if(!trail.area.every(q=>events.some(e=>e.kind==='field'&&e.text===trail.text&&e.area?.some(p=>same(q,p)))))continue;
  found.push({...at(h),mix:trail.elements});
  if(found.length===limit)break;
 }
 return found;
}

// Mark useful basic spells before the player has to open every school.
// The open spell already has its own complete board marks.
export function spellGlints(b:Battle,seat:number,base:Order,team:Order[],seen:Order[],spent:Record<string,number>):Glints{
 const u=b.units.find(a=>a.id===base.unit&&a.seat===seat&&a.hp);
 const result:Glints={};
 if(!b.surges||!u||b.winner)return result;
 const others=team.filter(o=>o.unit!==u.id);
 const board=tileMap(b);
 for(const id of u.spells){
  const s=spells[id],match=matchLabel(s);
  if(!match)continue;
  const shot:Order={...base,spell:id,action:'cast'};
  const options=targets(b,shot);
  let probes=0;
  for(const aim of options){
   const t=board.get(key(aim))!;
   if(!isSource(t,s.element)||!matchArea(b,board,s,base.move??u,t).length)continue;
   const order={...shot,aim};
   if(issue(b,order,spent[u.id]??0))continue;
   const {events}=preview(b,[...others,order],seen,seat,spent,true).outcome;
   if(events.some(e=>e.kind==='surge'&&e.actor===u.id)){
    result[id]={kind:'star',name:match.name};break;
   }
   if(++probes>=2)break;
  }
  if(result[id])continue;
  const [pair]=pairAims(b,seat,shot,options,team,seen,spent,1);
  if(pair)result[id]={kind:'trail',name:reaction(pair.mix).name};
 }
 return result;
}

// Show one concrete follow-up on the *surviving* board. Check range, sight,
// last-tick residue, passive imprints and the caster's actual resting place.
export function nextPlay(b:Battle,shot:Order,outcome:Outcome){
 const {battle:next,events}=outcome;
 if(!b.surges||!shot.aim||!shot.spell||next.winner)return;
 const impact=events.find(e=>e.kind==='cast'&&e.actor===shot.unit&&e.area?.length);
 if(!impact||events.some(e=>e.actor===shot.unit&&(e.kind==='surge'||e.kind==='wake')))return;
 const u=next.units.find(a=>a.id===shot.unit&&a.hp);
 if(!u)return;
 const t=next.tiles.find(x=>same(x,impact.to));
 if(!t)return;
 const element=spells[shot.spell].element,spell=baseCast[element],s=spells[spell];
 const aim=at(t);
 if(issue(next,{unit:u.id,action:'cast',spell,aim}))return;
 const tiles=tileMap(next),from=tiles.get(key(u))!;
 const extra=arrivalElement(u,s,from);
 const field=terrain(t),name=reaction(field).name;
 if(isSource(t,element)&&!extra&&matchArea(next,tiles,s,from,t).length){
  return {spell:s.name,name,effect:matchLabel(s)!.name,kind:'star' as const};
 }
 if(!next.currents||field.length!==2||!terrainLoan(t,element,true))return;
 const trace=traceWake(tiles,from,t,element,true);
 if(!trace||trace.area.length<=s.radius||extra&&!field.includes(extra))return;
 return {spell:s.name,name,effect:name+' trail',kind:'trail' as const};
}
