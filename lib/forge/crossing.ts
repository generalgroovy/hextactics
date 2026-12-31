import type {Run,Seat} from './run.ts';
import {doors} from './world.ts';

const count=(n:number)=>(n&1)+((n>>1)&1)+((n>>2)&1);
// The middle crossing has no resting doors. In a party of seven or
// eight, assembling two groups and then three (or the reverse) means
// even the largest expedition will tackle at least one elite.
export const crossingGoal=(n:number,first=2)=>n>=7&&first===4?5:n>=5?4:3;
type Pass={start:number;goal:number;earned:number;planned:number;next:boolean;remaining:number};
// A crossing spans two floors. The party chooses *when* to split. Existing
// climbs have no flag, so no additional commitments appear halfway through.
export function crossing(r:Run):Pass|undefined{
 const party=r.seats.filter(s=>!s.retired);
 if(!r.linked||party.length<3||r.floor<2||r.floor>7)return;
 const start=r.floor-r.floor%2,next=r.floor===start;
 const earned=next?0:new Set(r.seats.flatMap(s=>s.routes[start-1]===undefined?[]:[s.routes[start-1]])).size;
 const planned=new Set(party.flatMap(s=>s.lane===undefined?[]:[s.lane])).size;
 // If an entire wing retires mid-fight, don't demand an unreachable
 // door from the surviving wing. The centre always links all three.
 const goal=Math.min(crossingGoal(party.length,start),next?6:earned+new Set(party.flatMap(s=>s.paths)).size);
 return {start,next,earned,goal,planned,remaining:Math.max(0,goal-earned-planned)};
}
// Each bit is one path. For every possible occupied set, add the paths
// reachable by each unlocked player. Two floors fit into 64 masks.
// On the first floor also prove the next floor can finish the crossing.
export function canLock(r:Run,seat:number,lane:number):boolean{
 const leg=crossing(r);
 if(!leg)return true;
 const members=r.seats.filter(s=>!s.retired);
 if(seat>=0&&!members.some(s=>s.seat===seat&&s.paths.includes(lane)))return false;
 const options=(s:Seat)=>s.seat===seat?[lane]:s.locked?[s.lane!]:s.paths;
 const exits=doors(r.seed,r.floor,r.rules);
 // Low three bits describe this floor, high three describe the next.
 let masks=new Set([0]);
 for(const s of members){
  const next=new Set<number>();
  for(const m of masks)for(const l of options(s)){
   const here=m|1<<l;
   if(!leg.next)next.add(here);
   else for(const exit of exits.find(d=>d.lane===l)?.paths??[])next.add(here|1<<(exit+3));
  }
  masks=next;
 }
 return [...masks].some(m=>count(m)+count(m>>3)+leg.earned>=leg.goal);
}
export function rendezvous(members:Seat[]){
 return new Set(members.flatMap(s=>s.routes.length?[s.routes.at(-1)!]:[])).size>1;
}
