import {protectFriend} from '../lib/forge/replan.ts';
import {preview} from '../lib/forge/planning.ts';
// Use only the same orders reported in the client. Never look at a
// hidden rival order or give the pilot a free action.
export function protectPlans(f,orders,stats){
 if(!process.argv.includes('--protect')||!f.game.protect||!f.reports.length)return orders;
 const b=f.game,team=b.units.filter(u=>u.hp&&u.seat>=0);
 if(f.warning?.round===b.round)stats.warnings=(stats.warnings??0)+1;
 for(const u of team){
  const draft=orders.find(o=>o.unit===u.id);
  if(!draft)continue;
  const before=preview(f.game,orders,f.reports,u.seat,f.spent,true);
  const a=protectFriend(f.game,before,f.reports,u.seat,f.spent,draft);
  if(a){orders=orders.map(o=>o===draft?a.order:o);continue}
  // If the pilot has already spent the last point, try Protect from
  // rest. Only abandon an attack to prevent a visible knockout, never
  // to optimize a hidden order. A human gets the same preview on Clear.
  const ko=before.outcome.battle.units.find(v=>v.seat>=0&&v.id!==u.id&&!v.hp&&team.some(t=>t.id===v.id));
  if(!ko)continue;
  const fresh={unit:u.id};
  const trial=preview(f.game,orders.map(o=>o===draft?fresh:o),f.reports,u.seat,f.spent,true);
  const rescue=protectFriend(f.game,trial,f.reports,u.seat,f.spent,fresh);
  if(!rescue||rescue.order.protect!==ko.id)continue;
  const safe=before.outcome.battle.units.every(v=>v.seat<0||rescue.result.outcome.battle.units.find(t=>t.id===v.id).hp>=v.hp);
  if(safe)orders=orders.map(o=>o===draft?rescue.order:o);
 }
 return orders;
}
