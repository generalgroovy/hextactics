import type {Run,Seat} from './run.ts';
import {doors} from './world.ts';

const count=(n:number)=>(n&1)+((n>>1)&1)+((n>>2)&1);
// The middle crossing has no resting doors. In a party of seven or
// eight, assembling two groups and then three (or the reverse) means
// even the largest expedition will tackle at least one elite.
export const crossingGoal=(n:number,first=2,trail=false)=>n>=7&&first===4?5:n>=5||trail&&n===4&&first===4?4:3;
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
 const goal=Math.min(crossingGoal(party.length,start,r.trail),next?6:earned+new Set(party.flatMap(s=>s.paths)).size);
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

// Advisory only. The same planner can run in every browser. It sees map
// connections, the party's picks and revealed rosters, never a hidden enemy.
export function suggestions(r:Run):number[]|undefined{
 const leg=crossing(r);
 if(!leg||r.phase!=='map')return;
 const members=r.seats.filter(s=>!s.retired);
 const rooms=doors(r.seed,r.floor,r.rules);
 const kinds=rooms.map(d=>r.scouts[d.lane]?.includes(1)?d.kind:undefined);
 const need=leg.next?Math.ceil(leg.goal/2):Math.max(1,leg.goal-leg.earned);
 const reach=rooms.map(d=>d.paths);
 const occupied=[0,0,0],origins=[0,0,0],assignment:number[]=[];
 let best=Infinity,plan:number[]|undefined;
 // At most 3^8 small assignments. Cache the exit test by lane headcount.
 const possible=new Map<number,boolean>();
 function viable(total:number){
  if(!leg!.next||total>=leg!.goal-1)return true;
  const key=occupied[0]*10+occupied[1];
  if(!possible.has(key)){
   let masks=new Set([0]);
   for(const s of members){
    const paths=reach[assignment[s.seat]],next=new Set<number>();
    for(const m of masks)for(const path of paths)next.add(m|1<<path);
    masks=next;
   }
   possible.set(key,[...masks].some(m=>total+count(m)>=leg!.goal));
  }
  return possible.get(key)!;
 }
 function fill(index:number,cost:number){
  if(cost>=best)return;
  if(index<members.length){
   const s=members[index],origin=s.routes.at(-1);
   for(const lane of s.locked?[s.lane!]:s.paths){
    const previous=origins[lane];
    occupied[lane]++;assignment[s.seat]=lane;
    if(origin!==undefined)origins[lane]|=1<<origin;
    fill(index+1,cost+(s.lane!==undefined&&lane!==s.lane?2000:0));
    occupied[lane]--;origins[lane]=previous;
   }
   return;
  }
  const total=Number(!!occupied[0])+Number(!!occupied[1])+Number(!!occupied[2]);
  if(total+leg!.earned<leg!.goal&&!leg!.next||!viable(total))return;
  cost+=Math.abs(total-need)*350;
  for(let lane=0;lane<3;lane++){
   const n=occupied[lane];
   if(!n)continue;
   const kind=kinds[lane],camp=kind==='camp',elite=kind==='elite';
   // Give a known elite the spare champion. A single camper can send a
   // shield straight away. Otherwise prefer pairs and reunite across routes.
   if(elite)cost+=25+Math.max(0,3-n)*65;
   if(camp)cost+=Math.max(0,n-1)*23;
   if(!camp&&n===1&&r.floor>2)cost+=30;
   cost+=n*n*4+(lane===1?0:4)+(camp?0:10)+(count(origins[lane])>1&&!camp?0:3);
  }
  if(cost<best){best=cost;plan=assignment.slice()}
 }
 fill(0,0);
 return plan;
}
