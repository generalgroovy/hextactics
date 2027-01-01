import {at,key,dist,same,type Battle,type Beat,type Element,type Hex,type Order} from './model.ts';
import {spells} from './content.ts';
import {cost,issue,tileMap} from './geometry.ts';
import {preview} from './planning.ts';
import {fieldRules,reaction,terrain} from './reactions.ts';

// Read the mixture when it actually takes effect. An edge can disappear
// before the next board snapshot and a third ingredient can lose its place.
const paint=(events:Beat[],h:Hex)=>events.find(e=>e.kind==='field'&&e.area?.some(p=>same(p,h)))?.elements;
function explain(old:Element[],elements:Element[],before:Beat[],after:Beat[],vent:boolean){
 const was=fieldRules(old),now=fieldRules(elements);
 const burn=(e:Beat)=>e.phase==='impact'&&e.kind==='hit'&&!e.actor;
 const groundHit=(e:Beat)=>e.phase==='field'&&e.kind==='hit'&&e.elements;
 const healing=(events:Beat[])=>events.find(e=>e.phase==='field'&&e.kind==='heal'&&!e.actor)?.amount??0;
 const blocked=(events:Beat[])=>events.find(e=>e.kind==='blocked')?.amount??0;
 if(vent&&!was.wet&&now.wet&&before.some(groundHit)&&after.some(e=>e.kind==='rune'))
  return {label:'Cool vent',detail:'Water prevents 20 damage from the vent.'};
 if(now.steam&&!was.steam&&was.harm&&before.some(groundHit)&&!after.some(groundHit))
  return {label:'Make Steam',detail:'Water turns Fire into Steam. It puts out the flames and blocks 10 spell damage.'};
 if(before.some(burn)&&!after.some(burn)&&(now.wet||now.cleanse))
  return {label:'Put out Burn',detail:(now.wet?'Water':'Flare')+' clears Burn before it deals damage.'};
 if(now.cover&&!was.cover&&blocked(after)>blocked(before)&&before.some(e=>e.kind==='hit'&&e.actor&&e.elements))
  return {label:now.steam?'Make Steam':'Raise cover',detail:(now.steam?'Fire and Water make Steam. It':'Earth')+' blocks 10 spell damage.'};
 if(healing(after)>healing(before)){
  if(now.heal===2&&was.heal<2)return {label:'Make Spring',detail:'Water and Light restore up to 20 HP at turn end.'};
  if(now.lift&&!was.lift)return {label:'Make Current',detail:'Air and Water heal anyone moving here this turn.'};
 }
}

// One optional demonstration for the selected spell. Use only visible
// orders, compare against Ready (including automatic Guard), and try at
// most three landings, regardless of board or party size.
export function counterplay(b:Battle,seat:number,shot:Order,options:Hex[],team:Order[],seen:Order[],spent:Record<string,number>){
 if(!b.pairs||b.floor<2||b.winner||!options.length||shot.action!=='cast'||!shot.spell)return;
 const s=spells[shot.spell],u=b.units.find(v=>v.id===shot.unit&&v.hp&&v.seat===seat&&seat>=0);
 if(!u||!s||s.effect?.includes('wall')||team.some(o=>o.unit===u.id&&o.action)||cost(b,shot)+(spent[u.id]??0)>4)return;
 const others=team.filter(o=>o.unit!==u.id);
 const wait={unit:u.id,move:shot.move,guard:shot.guard,protect:shot.protect};
 const tiles=tileMap(b);
 if(!seen.length&&!others.some(o=>o.action==='cast')&&!b.units.some(v=>{
  if(v.seat<0||!v.hp)return false;
  const t=tiles.get(key((v===u?shot:others.find(o=>o.unit===v.id))?.move??v));
  return v.status.burn||t&&(t.rune==='ember'||fieldRules(terrain(t)).harm||v.hp<v.maxHp&&terrain(t).length);
 }))return;
 const baseline=preview(b,[...others,wait],seen,seat,spent,true).outcome;
 const {events}=baseline;
 if(events.some(e=>e.actor===u.id&&e.kind==='bounce'))return;
 // A volley can push a patient from an impact into a different hazard.
 // Test the impact and landing separately. Centre the spell on the most
 // vulnerable ally when possible, but keep edge saves in reach.
 const needs=baseline.battle.units.flatMap(v=>{
  if(v.seat<0||v.hp===v.maxHp||!b.units.some(a=>a.id===v.id&&a.hp))return [];
  const locations=new Map([[key(v),at(v)]]);
  for(const e of events)if(e.target===v.id&&e.kind==='hit'&&e.elements)locations.set(key(e.to),e.to);
  return [...locations.values()].flatMap(h=>{
   const t=tiles.get(key(h))!;
   const old=paint(events,h)??terrain(t);
   const before=events.filter(e=>e.target===v.id&&same(e.to,h));
   // A resting fighter on water is not a Current rescue. Don't let an
   // unrelated low-HP ally consume the few probes for a genuine save.
   if(!before.some(e=>e.kind==='hit'&&e.elements)&&!shot.echo&&!shot.via&&!u.perks.length){
    const mix=fieldRules([...old,s.element]),was=fieldRules(old);
    const spring=mix.heal===2&&was.heal<2;
    const current=mix.lift&&!was.lift&&!b.units.some(a=>a.id===v.id&&same(a,h));
    if(!spring&&!current)return [];
   }
   return [{v,h,old,before,vent:t.rune==='ember'}];
  });
 }).sort((a,z)=>a.v.hp-z.v.hp||a.v.id.localeCompare(z.v.id));
 if(!needs.length)return;
 const choices=options.flatMap(aim=>{
  const helps=needs.filter(n=>dist(n.h,aim)<=s.radius);
  if(!helps.length)return [];
  return [{aim,helps,range:dist(aim,helps[0].h)}];
 }).sort((a,z)=>a.helps[0].v.hp-z.helps[0].v.hp||z.helps.length-a.helps.length||a.range-z.range||a.aim.q-z.aim.q||a.aim.r-z.aim.r);
 for(const {aim,helps} of choices.slice(0,3)){
  const order={...shot,aim:at(aim)};
  if(issue(b,order,spent[u.id]??0))continue;
  const result=preview(b,[...others,order],seen,seat,spent,true);
  const next=result.outcome;
  const cast=next.events.find(e=>e.kind==='cast'&&e.actor===u.id);
  if(!cast?.area?.length||next.events.some(e=>e.actor===u.id&&(e.kind==='excess'||e.kind==='bounce')))continue;
  const hp=(id:string)=>next.battle.units.find(v=>v.id===id)!.hp;
  if(baseline.battle.units.some(v=>v.seat<0?hp(v.id)>v.hp:hp(v.id)<v.hp))continue;
  if(events.some(e=>e.actor&&e.actor!==u.id&&['hit','relay','ringCharge'].includes(e.kind)&&
    b.units.some(a=>a.seat>=0&&a.id===e.actor)&&!next.events.some(t=>t.kind===e.kind&&t.actor===e.actor&&
     t.target===e.target&&(t.amount??0)>=(e.amount??0))))continue;
  for(const {v,h,old,before,vent} of helps){
   if(hp(v.id)<=v.hp)continue;
   const elements=paint(next.events,h);
   if(!elements||!elements.includes(s.element))continue;
   const after=next.events.filter(e=>e.target===v.id&&same(e.to,h));
   const lesson=explain(old,elements,before,after,vent);
   if(lesson)return {order,result,defender:v.id,before:v.hp,after:hp(v.id),elements,mix:reaction(elements).name,...lesson};
  }
 }
}
