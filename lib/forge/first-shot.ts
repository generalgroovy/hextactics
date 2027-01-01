import {at,dist,same,type Battle,type Order,type Hex} from './model.ts';
import {spells} from './content.ts';
import {issue,moves} from './geometry.ts';
import {preview} from './planning.ts';

// Two examples for one decision. Only use the opening public volley.
// Never use a scripted aim, a hidden order or an ally's uncommitted move.
export function firstShot(b:Battle,seat:number,shot:Order,seen:Order[],spent:Record<string,number>){
 if(b.floor!==1||b.round!==1||b.winner||shot.move||shot.guard||shot.action!=='cast'||!shot.spell)return;
 const u=b.units.find(a=>a.id===shot.unit&&a.seat===seat&&a.hp);
 const rival=b.units.find(a=>a.seat<0&&a.hp);
 if(!u||!rival||b.units.filter(a=>a.hp).length!==2||!spells[shot.spell]?.damage)return;
 const incoming=seen.find(o=>o.unit===rival.id&&o.action==='cast'&&o.aim&&same(o.aim,u));
 if(!incoming||incoming.move)return;
 function test(move?:Hex){
  const order={...shot,aim:at(rival!),...(move?{move:at(move)}:{})};
  if(issue(b,order,spent[shot.unit]??0))return;
  const result=preview(b,[order],seen,seat,spent,true);
  const {events,battle}=result.outcome;
  const me=battle.units.find(v=>v.id===shot.unit)!;
  if(me.hp<u!.hp||events.some(e=>e.kind==='bounce'||e.kind==='miss'))return;
  const stop=events.find(e=>e.kind==='clash');
  const loss=rival!.hp-battle.units.find(v=>v.id===rival!.id)!.hp;
  if(move?stop||loss<=0||!same(move,me):!stop)return;
  return {order,result,loss,mix:stop?.text,caught:me.echo};
 }
 const stop=test();
 if(!stop)return;
 const options=moves(b,u.id,4-spells[shot.spell].ap).filter(h=>dist(u,h)>spells[incoming.spell!].radius);
 options.sort((a,c)=>a.cost-c.cost||dist(a,u)-dist(c,u)||dist(a,rival)-dist(c,rival));
 for(const h of options.slice(0,12)){
  const hit=test(h);
  if(hit)return {stop,hit};
 }
}
