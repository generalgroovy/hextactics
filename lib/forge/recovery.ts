import {choose} from './ai.ts';
import {issue} from './engine.ts';
import {alive,canClaim,check,frontOf,saveReward,step,type Run,type Seat} from './run.ts';

export const grace=60_000;
export type Checks=Record<number,number>; // Server deadline for each unanswered check.
export type RecoveryMove={op:'ping';target:number}|{op:'cover';target:number;revision:number;lane?:number};
export function waiting(r:Run,s:Seat){
 if(s.retired)return;
 if(r.phase==='map')return s.locked?undefined:'path';
 if(r.phase!=='rooms')return;
 const f=frontOf(r,s.seat)!;
 if(canClaim(f))return !s.claimed&&r.floor<9?'reward':undefined;
 if(!f.ready.includes(s.seat)&&alive(f.game!,s.seat).length)return 'turn';
}

// Only the next blocking decision can be covered. No proxy credentials,
// trades, retirement or free-form combat orders ever cross this boundary.
export function cover(r:Run,s:Seat,lane?:number):Run{
 const gate=waiting(r,s),seat=s.seat,floor=r.floor;
 check(gate,'That player is already ready.');
 if(gate==='reward')return saveReward(r,seat);
 if(gate==='path'){
  check(lane!==undefined&&Number.isInteger(lane),'Choose a path.');
  // Return pending offers untouched to their owners before locking.
  const clear={...r,offers:r.offers.filter(o=>o.to!==seat&&o.from!==seat)};
  if(r.deals)clear.deals=r.deals.filter(o=>o.to!==seat&&o.from!==seat);
  return step(clear,seat,{op:'lock',floor,lane});
 }
 const f=frontOf(r,seat)!,b=f.game!,plans=choose(b,'party');
 const orders=alive(b,seat).map(u=>{
  // Keep the player's own draft. A stand-in without a draft may have
  // fewer AP left after scouting, so retry without Guard, then wait.
  const draft=f.draft.find(o=>o.unit===u.id),plan=plans.find(o=>o.unit===u.id);
  const candidates=[draft,plan,plan&&{...plan,guard:false}];
  return candidates.find(o=>o&&!issue(b,o,f.spent[u.id]??0))??{unit:u.id};
 });
 return step(r,seat,{op:'ready',floor,round:b.round,orders});
}
