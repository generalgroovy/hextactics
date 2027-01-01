import {points} from './points.ts';
import type {Battle,Order,Hex} from './model.ts';
import {matchLabel,isSource} from './matches.ts';
import {issue} from './geometry.ts';

/** The exact final edit made by Ready, shared by the planner and the server.
 * Only fill unspent actions owned by this seat. An ally's draft is provisional. */
export function readyOrders(b:Battle,seat:number,draft:Order[],spent:Record<string,number>){
 const result=draft.map(o=>({...o}));
 for(const u of b.units){
  if(u.seat!==seat||!u.hp)continue;
  const o=result.find(a=>a.unit===u.id);
  if(o?.action||o?.guard||o?.protect)continue;
  const guard={unit:u.id,...o,guard:true};
  if(issue(b,guard,spent[u.id]??0))continue;
  if(o)o.guard=true;else result.push(guard);
 }
 return result.sort((a,b)=>a.unit.localeCompare(b.unit));
}
// The star is a promise about the public plan, not just a terrain lookup.
// A revealed interception, a teammate moving onto a future wall, a relay or
// an imprint can remove the effect. Never ask the enemy planner for more.
export function matchTargets(b:Battle,seat:number,shot:Order,options:Hex[],party:Order[],seen:Order[],spent:Record<string,number>){
 const s=shot.spell&&spells[shot.spell];
 if(!b.surges||!s||!matchLabel(s)||shot.echo)return [];
 const others=party.filter(o=>o.unit!==shot.unit);
 return options.filter(aim=>{
  const t=b.tiles.find(z=>same(z,aim));
  if(!t||!isSource(t,s.element))return false;
  const {outcome}=preview(b,[...others,{...shot,aim}],seen,seat,spent,true);
  return outcome.events.some(e=>e.kind==='surge'&&e.actor===shot.unit);
 });
}

import {resolve} from './resolve.ts';
import {spells} from './content.ts';
import {reaction,terrain} from './reactions.ts';
import {same,type Outcome,type Fighter} from './model.ts';

/** Use only the orders visible to this client. Never ask the enemy planner
 * how a target will move to rank aims or evaluate a second possible cast. */
export function preview(b:Battle,party:Order[],seen:Order[],seat:number,spent:Record<string,number>,editing:boolean){
 const submitted=editing?readyOrders(b,seat,party,spent):party;
 const outcome=resolve(b,[...submitted,...seen]);
 return {submitted,outcome};
}

const value=(u:Fighter)=>u.seat>=0?1:-1;
export function compareEcho(b:Battle,orders:Order[],outcome:Outcome,id:string){
 const unit=b.units.find(u=>u.id===id),shot=orders.find(o=>o.unit===id);
 if(!unit?.echo||!shot?.spell||!shot.aim||spells[shot.spell].element===unit.echo)return;
 const delivery=outcome.events.find(e=>e.kind==='cast'&&e.actor===id);
 if(!delivery)return;
 const other=resolve(b,orders.map(o=>o===shot?{...o,echo:!o.echo}:o));
 const [plain,mixed]=shot.echo?[other,outcome]:[outcome,other];
 const result=(v:Outcome,u:Fighter)=>v.battle.units.find(a=>a.id===u.id)!;
 // Lead with knockouts and friendly harm, never bury a lethal trade behind a small gain.
 const changes=b.units.filter(u=>u.hp>0).map(u=>{
  const a=result(plain,u),z=result(mixed,u);
  const delta=z.hp-a.hp,score=delta*value(u);
  return {u,a,z,score,priority:100*Number(!z.hp!==!a.hp)+30*Number(score<0)+10*Number(u.id===id)+Math.abs(delta)};
 }).filter(c=>c.score).sort((a,b)=>b.priority-a.priority);
 const effect=(n:number)=>n?points(n)+' HP':'KO';
 const row=changes[0];
 const cast=mixed.events.find(e=>e.kind==='cast'&&e.actor===id)!;
 const place=mixed.events.find(e=>e.kind==='field'&&e.area?.some(h=>same(h,shot.aim!)));
 const collision=!cast.area?.length&&mixed.events.find(e=>e.kind==='clash'&&e.time===cast.time&&
   (e.actor===id||e.target===id||Math.hypot(e.to.q-cast.to.q,e.to.r-cast.to.r)<.98));
 const name=collision&&collision.text||place?.text||reaction(cast.elements!).name;
 const text=changes.map(({u,a,z})=>u.name+' · Plain '+effect(a.hp)+' · Blend '+effect(z.hp));
 const moth=unit.sign==='moth'&&!unit.signUsed;
 const bonus=moth&&result(mixed,unit).charge>result(plain,unit).charge;
 const kept=bonus?'Moth keeps your echo and adds 1 charge.':'Moth keeps your echo.';
 if(moth)text.push(kept);
 if(row)return {name,target:row.u.name,plain:effect(row.a.hp),blend:effect(row.z.hp),detail:text.join('\n'),score:row.score};
 for(const {u,a,z} of b.units.filter(u=>u.hp>0).map(u=>({u,a:result(plain,u),z:result(mixed,u)}))){
  const mark=(v:Fighter)=>Object.keys(v.status).sort().join(', ')||'clear';
  if(mark(a)!==mark(z))return {name,target:u.name,plain:mark(a),blend:mark(z),score:0,detail:'Same health. The marks on '+u.name+' change.'};
  if(a.charge!==z.charge)return {name,target:u.name,plain:a.charge+' charge',blend:z.charge+' charge',score:0,detail:moth&&u===unit?kept:'Same health. Changes signature charge.'};
  if(!same(a,z))return {name,target:u.name,plain:'same HP',blend:'new landing',score:0,detail:'The blend changes where '+u.name+' ends the turn.'};
 }
 const extra=plain.events.find(e=>e.kind==='surge'&&e.actor===id);
 if(extra?.text)return {name,target:'Field',plain:extra.text,blend:name,
  detail:'Blend replaces '+extra.text+' with '+name+'.',score:0};
 const first=plain.battle.tiles.find((t,i)=>reaction(terrain(t)).detail!==reaction(terrain(mixed.battle.tiles[i])).detail);
 if(first){
  const next=mixed.battle.tiles.find(t=>same(t,first))!;
  return {name,target:'Same HP',plain:reaction(terrain(first)).name,blend:reaction(terrain(next)).name,score:0,detail:reaction(terrain(next)).detail};
 }
 const again=result(mixed,unit).echo;
 if(again&&moth)return {name,target:'Same effect',plain:'save Moth',blend:'use Moth',score:0,detail:'Both keep your echo. A plain cast also saves Moth for later.'};
 if(again)return {name,target:'Same effect',plain:'keep echo',blend:'catch '+again,score:0,detail:'The interception catches '+again+' after the blend.'};
 return {name,target:'Same effect',plain:'keep echo',blend:'spend echo',score:0,detail:'Save the echo for another turn.'};
}

export function relayCredit(b:Battle,events:Outcome['events'],names:(id:string)=>string,owner:(seat:number)=>string=()=> 'Ally'){
 const lines:string[]=[];
 for(const e of events){
  if(e.kind==='relay'&&e.actor&&e.target&&e.elements){
   const landing=events.find(t=>t.kind==='cast'&&t.actor===e.actor);
   lines.push(names(e.target)+' lends '+e.elements[0]+' to '+names(e.actor)+(landing?.elements?' · '+reaction(landing.elements).name:''));
  }
  if(e.kind==='clash'&&e.actor&&e.target){
   const pair=[e.actor,e.target].map(actor=>events.find(t=>t.kind==='cast'&&t.actor===actor)?.text??names(actor));
   lines.push(pair.join(' + ')+' · '+e.text);
  }
  if(e.kind==='protect'&&e.actor&&e.target){
   lines.push(names(e.actor)+' protects '+names(e.target));
  }
  if(e.kind==='rally'&&e.target&&b.rally){
   const from=b.rally.from;
   lines.unshift((from==='reunion'?'Regrouping':owner(from))+' saves '+names(e.target)+' · '+points(e.amount!)+' HP');
  }
  if(e.kind==='aid'&&e.phase==='cast'&&e.target){
   const link=b.aid?.find(a=>a.unit===e.target);
   if(link)lines.push(owner(link.from)+' shields '+names(e.target));
  }
 }
 // Preserve rescues and interceptions at the front of the short replay.
 // One line per actor, even if a bent shot also sends a trail onward.
 if(b.currents)for(const e of events){
  if(e.kind!=='cast'||!e.actor||!e.area?.length)continue;
  const trail=events.find(t=>t.kind==='wake'&&t.actor===e.actor);
  const old=trail?.from&&b.tiles.find(t=>same(t,trail.from!));
  if(old&&terrain(old).length===2)lines.push(names(e.actor)+' spreads '+trail!.text);
  else if(e.carried&&e.elements)lines.push(names(e.actor)+' carries '+reaction(e.elements).name);
 }
 return lines;
}
