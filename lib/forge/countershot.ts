import {at,dist,type Battle,type Fighter,type Hex,type Order} from './model.ts';
import {spells} from './content.ts';
import {contacts,type Shot} from './flight.ts';
import {cost,issue} from './geometry.ts';
import {preview} from './planning.ts';

// After a scout, reuse the selected spell and its legal targets. Compare
// with Ready, including any Guard it would have supplied automatically.
// A shot that merely crosses the enemy's line at a different time fails.
export function countershot(b:Battle,seat:number,shot:Order,options:Hex[],team:Order[],seen:Order[],spent:Record<string,number>){
 if(!b.pairs||b.floor<3||b.winner||!options.length||shot.action!=='cast'||!shot.spell)return;
 const spell=spells[shot.spell],u=b.units.find(v=>v.id===shot.unit&&v.hp&&v.seat===seat&&seat>=0);
 if(!u||!spell?.damage||!spell.range||team.some(o=>o.unit===u.id&&o.action))return;
 const reports=seen.filter(o=>o.spell&&o.action==='cast'&&o.aim&&spells[o.spell]?.damage);
 if(!reports.length||cost(b,shot)+(spent[u.id]??0)>4)return;
 const baseline=preview(b,team,seen,seat,spent,true).outcome;
 const {events}=baseline;
 if(events.some(e=>e.actor===u.id&&e.kind==='bounce'))return;
 const source={...u,...shot.move};
 const friends=team.filter(o=>o.unit!==u.id);
 const lanes=reports.flatMap(o=>{
  const rival=b.units.find(v=>v.seat<0&&v.hp&&v.id===o.unit);
  const cast=events.find(e=>e.kind==='cast'&&e.actor===o.unit);
  if(!rival||!cast?.area?.length||!cast.from)return [];
  const incoming:Shot={source:{...rival,...cast.from},spell:spells[o.spell!],aim:cast.to,via:cast.via};
  const victims=baseline.battle.units.filter(v=>v.seat>=0&&events.some(e=>e.kind==='hit'&&e.actor===rival.id&&e.target===v.id));
  if(!victims.length)return [];
  // Aiming short can move the collision far enough to avoid burning an
  // ally. Try each threat's direct line first, then distinct impact tiles.
  // Retain the same limit of three full forecasts over all threats.
  const landings=new Set<string>(),risk=Math.min(...victims.map(v=>v.hp));
  const optionsByRange=options.flatMap(aim=>{
   const hit=contacts([{source,spell,aim,via:shot.via},incoming],true)[0];
   return hit?[{aim,tile:hit.tile}]:[];
  }).sort((a,z)=>dist(a.aim,incoming.source)-dist(z.aim,incoming.source)||a.aim.q-z.aim.q||a.aim.r-z.aim.r);
  return optionsByRange.flatMap(({aim,tile})=>{
   const key=tile.q+','+tile.r;
   if(landings.has(key))return [];
   landings.add(key);
   return [{aim,rival,incoming,victims,risk,rank:landings.size}];
  });
 }).sort((a,z)=>a.rank-z.rank||a.risk-z.risk||a.rival.id.localeCompare(z.rival.id));
 for(const {aim,rival,incoming,victims} of lanes.slice(0,3)){
  const order={...shot,aim:at(aim)};
  if(issue(b,order,spent[u.id]??0))continue;
  const result=preview(b,[...friends,order],seen,seat,spent,true);
  const next=result.outcome;
  const clash=next.events.find(e=>e.kind==='clash'&&(
    e.actor===u.id&&e.target===rival.id||e.actor===rival.id&&e.target===u.id));
  if(!clash?.text||!clash.elements)continue;
  // Remove trades that leave another ally worse off, or erase a
  // teammate's hit, relay or ring charge in the same volley.
  const after=(v:Fighter)=>next.battle.units.find(a=>a.id===v.id)!;
  if(baseline.battle.units.some(v=>v.seat<0?after(v).hp>v.hp:after(v).hp<v.hp))continue;
  if(events.some(e=>e.actor!==u.id&&e.actor&&['hit','relay','ringCharge'].includes(e.kind)&&
    b.units.some(a=>a.seat>=0&&a.id===e.actor)&&!next.events.some(t=>t.kind===e.kind&&t.actor===e.actor&&t.target===e.target&&
    (t.amount??0)>=(e.amount??0))))continue;
  const saved=victims.filter(v=>after(v).hp>v.hp)
   .sort((a,z)=>Number(!z.hp)-Number(!a.hp)||(after(z).hp-z.hp)-(after(a).hp-a.hp)||a.id.localeCompare(z.id))[0];
  if(!saved)continue;
  const caught=next.events.find(e=>e.kind==='echo'&&e.actor===u.id)?.elements?.[0];
  return {order,result,defender:saved.id,before:saved.hp,after:after(saved).hp,incoming:incoming.spell,
   enemy:rival.id,mix:clash.text,elements:clash.elements,caught};
 }
}
