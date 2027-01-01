import type {Run,Seat} from './run.ts';
import type {Door} from './model.ts';
import {heroes,spells} from './content.ts';
import {doors} from './world.ts';
import {points} from './points.ts';
import {trailHealth,wideHealth} from './travel-health.ts';

const count=(n:number)=>(n&1)+((n>>1)&1)+((n>>2)&1);
// The middle crossing has no resting doors. In a party of seven or
// eight, assembling two groups and then three (or the reverse) means
// even the largest expedition will tackle at least one elite.
// On the last crossing a large expedition chooses which fork to cover
// completely. A scouted camp counts, so the safer route can change by seed.
export function crossingGoal(n:number,first=2,trail=false,partners=false){
 if(n>=7&&first===4||partners&&trail&&n>=6&&first===6)return 5;
 return n>=5||trail&&n===4&&first===4?4:3;
}
type Pass={start:number;goal:number;earned:number;planned:number;next:boolean;remaining:number};
const covered=(r:Run,floor:number)=>new Set(r.seats.flatMap(s=>s.routes[floor-1]===undefined?[]:[s.routes[floor-1]])).size;
// A party can put its extra split before or after the fifth floor. Only
// completed rooms count. Current proposals and abandoned picks never do.
// Six already covers five late rooms with a smaller margin than seven.
function earlyTarget(r:Run,n:number){
 if(r.foresight&&r.trail&&r.partners&&(n===5||n>=7))return crossingGoal(n,4,true,true)+1;
}
// Paired crossings let the party choose when to split. Just before the
// summit large crews cover the last fork, then reunite for the boss.
// The goal uses visible connections only. If the sole player with a route
// to an outside path leaves, the remaining crew can still reach the top.
export const finalFork=(r:Run)=>!!(r.currents&&r.linked&&r.seats.filter(s=>!s.retired).length>=6);
export function crossing(r:Run):Pass|undefined{
 const party=r.seats.filter(s=>!s.retired);
 if(!r.linked||party.length<3||r.floor<2||r.floor>8)return;
 if(r.floor===8&&!finalFork(r))return;
 const planned=new Set(party.flatMap(s=>s.lane===undefined?[]:[s.lane])).size;
 if(r.floor===8){
  const goal=new Set(party.flatMap(s=>s.paths)).size;
  return {start:8,next:false,earned:0,planned,goal,remaining:Math.max(0,goal-planned)};
 }
 const start=r.floor-r.floor%2,next=r.floor===start;
 const earned=next?0:covered(r,start);
 const target=start===6&&earlyTarget(r,party.length);
 const extra=target&&covered(r,4)+covered(r,5)===target-1?1:0;
 // If an entire wing retires mid-fight, don't demand an unreachable
 // door from the surviving wing. The centre always links all three.
 const available=new Set(party.flatMap(s=>s.paths)).size;
 const goal=Math.min(crossingGoal(party.length,start,r.trail,r.partners)+extra,next?available+3:earned+available);
 return {start,next,earned,goal,planned,remaining:Math.max(0,goal-earned-planned)};
}
// Each bit is one path. For every possible occupied set, add the paths
// reachable by each unlocked player. Two floors fit into 64 masks.
// On the first floor also prove the next floor can finish the crossing.
export function canLock(r:Run,seat:number,lane:number):boolean{
 const leg=crossing(r);
 return !leg||canCover(r,leg,seat,lane);
}
function canCover(r:Run,leg:Pass,seat:number,lane:number){
 const members=r.seats.filter(s=>!s.retired);
 if(seat>=0&&!members.some(s=>s.seat===seat&&s.paths.includes(lane)))return false;
 const options=(s:Seat)=>s.seat===seat?[lane]:s.locked?[s.lane!]:s.paths;
 const exits=doors(r.seed,r.floor,r.rules,!!r.tides);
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

// Only the route taken matters here. Free climb has separate endurance rules.
export function packedTogether(r:Run){
 if(!r.guided||!r.linked||r.floor<3||r.floor>7)return false;
 const team=r.seats.filter(s=>!s.retired);
 return team.length>=3&&!rendezvous(team);
}
// Seven and eight have consecutive three-way crossings. The travelling
// bonus follows the expedition's route, never the number inside a room.
export function threePathBonus(r:Run){
 if(r.teamPlays&&r.linked&&r.floor>=4&&r.floor<=7)return 2;
 if(r.provisions&&r.linked&&r.floor>=4&&r.floor<=7)return 3;
 return packedTogether(r)?2:0;
}
export function splitBonus(r:Run){
 return new Set(r.seats.flatMap(s=>s.retired||s.lane===undefined?[]:[s.lane])).size===3?threePathBonus(r):0;
}
export function routeOutlook(r:Run){
 const leg=crossing(r);
 if(!r.guided||!leg)return;
 if(leg.start===8){
  if(leg.goal<3)return 'Cover each reachable path. Regroup at the summit.';
  if(![0,2].every(l=>r.scouts[l]?.includes(1)))return 'Cover all three paths. Scout the sides before splitting.';
  return 'One at camp can heal a teammate. Regroup at the summit.';
 }
 if(leg.next&&leg.goal===6){
  const supply=threePathBonus(r);
  return 'Cover all 3 paths on both floors'+(supply?' · +'+points(supply)+' HP each fight.':'.');
 }
 if(leg.next&&leg.goal>=4&&leg.planned>0&&leg.goal-leg.planned>=3){
  return leg.goal===4?'Stay together now → all 3 paths next floor.':'Cover 2 paths now → all 3 next floor.';
 }
 if(!leg.next&&leg.goal-leg.earned===3){
  const hp=threePathBonus(r);
  return hp?'All 3 paths · +'+points(hp)+' HP each. Scout both sides.':'All 3 paths · scout both sides before choosing.';
 }
 if(leg.start===4){
  const target=earlyTarget(r,r.seats.filter(s=>!s.retired).length);
  if(!target||!canCover(r,{...leg,goal:target},-1,-1))return;
  if(leg.next){
   if(!leg.planned||leg.planned===3)return target+' rooms across floors 4–5 → 1 fewer on 6–7.';
  }else if(leg.earned+leg.planned>=target)return 'Extra path covered → 1 fewer room on floors 6–7.';
  else return (target-leg.earned)+' paths here → 1 fewer room on floors 6–7.';
 }
}

// A voluntary split should pair two known fights. Never send the last
// traveller to an unseen door, or override anyone who is already ready.
function freePlan(r:Run,team:Seat[],wide=false){
 if(!r.guided||!r.endurance||r.floor<3||team.length<2)return;
 const plan:number[]=[];
 const canGo=(s:Seat,l:number)=>s.locked?s.lane===l:s.paths.includes(l);
 const visible=doors(r.seed,r.floor,r.rules,!!r.tides).filter(d=>r.scouts[d.lane]?.includes(1));
 if(rendezvous(team)){
  const meet=[1,0,2].filter(l=>team.every(s=>canGo(s,l)))
   .sort((a,b)=>team.filter(s=>s.lane===b).length-team.filter(s=>s.lane===a).length)[0];
  if(meet!==undefined){
   if(wide)return;
   for(const s of team)plan[s.seat]=meet;
   return plan;
  }
 }
 if(team.length<4||r.floor===9)return;
 if(!r.relay&&(!r.fatigue||!team.some(s=>s.fatigue?.[s.hero])))return;
 const fights=visible.filter(d=>d.kind!=='camp');
 const centre=fights.find(d=>d.lane===1);
 if(!centre)return;
 // A fresh party can split before they need a rescue. Avoid sending two
 // travellers to face three rivals. Balance known wounds and respect locks.
 const wear=(s:Seat)=>(s.fatigue?.[s.hero]??0)+(s.wounds?.[s.hero]??0);
 // Scouting the last battle opens a higher-risk line for a healthy party.
 // Each pair gets a different path and the elite gets the extra player.
 const health=(s:Seat)=>r.partners?trailHealth(s,s.hero).hp:heroes[s.hero].hp-wear(s);
 if(wide&&r.relay&&team.length>=7&&fights.length===3&&team.every(s=>health(s)>=wideHealth)){
  const hard=fights.find(d=>d.kind==='elite')!.lane;
  const order=[hard,1,2-hard],slots=[2,team.length-5,2];
  slots[hard]=3;
  const picks:number[]=[];
  const reach=(s:Seat)=>order.filter(l=>canGo(s,l)).length;
  const byNeed=team.slice().sort((a,b)=>reach(a)-reach(b)||health(b)-health(a)||a.seat-b.seat);
  const size=slots.slice();
  for(const s of byNeed){
   const rank=(l:number)=>slots[l]/size[l]+Number(l===s.lane);
   const lane=order.filter(l=>slots[l]&&canGo(s,l)).sort((a,b)=>rank(b)-rank(a))[0];
   if(lane===undefined)break;
   picks[s.seat]=lane;slots[lane]--;
  }
  if(!slots.some(Boolean)){
   // Put a healthier leader alongside a wounded partner. Only exchange two
   // uncommitted places when doing so narrows the teams' HP gap. All
   // three paths, volunteer choices and the extra elite seat stay intact.
   // With a single duo, the original allocation already gives that pair
   // a strong lead. Exchanging leaders there weakened the larger wings.
   if(r.partners&&size.filter(n=>n===2).length===2){
    const free=team.filter(s=>!s.locked&&s.lane===undefined);
    const sum=[0,0,0];
    for(const s of team)sum[picks[s.seat]]+=health(s);
    for(const a of free)for(const b of free){
     const x=picks[a.seat],y=picks[b.seat];
     if(x===y||!canGo(a,y)||!canGo(b,x))continue;
     const delta=health(a)-health(b);
     const gap=sum[x]*size[y]-sum[y]*size[x];
     if(Math.abs(gap-delta*(size[x]+size[y]))>=Math.abs(gap))continue;
     sum[x]-=delta;sum[y]+=delta;picks[a.seat]=y;picks[b.seat]=x;
    }
   }
   return picks;
  }
 }
 if(wide)return;
 for(const side of fights.filter(d=>d!==centre).sort((a,b)=>a.enemies.length-b.enemies.length||Number(a.kind==='elite')-Number(b.kind==='elite'))){
  const lanes=[side.lane,1],wings=[[] as Seat[],[] as Seat[]],options=(s:Seat)=>lanes.filter(l=>canGo(s,l)).length;
  if(team.some(s=>!options(s)))continue;
  const goal=Math.ceil(team.length/2)+Number(side.kind==='elite'&&team.length===8);
  const target=[goal,team.length-goal];
  if(r.relay&&goal<side.enemies.length)continue;
  const load=(s:Seat)=>r.relay?wear(s):s.fatigue?.[s.hero]??0;
  for(const s of team.slice().sort((a,b)=>options(a)-options(b)||load(b)-load(a)||a.seat-b.seat)){
   const score=(i:number)=>!canGo(s,lanes[i])?Infinity:wings[i].length/target[i]+(wings[i].length>=target[i]?2:0)-(s.lane===lanes[i]?0.5:0);
   wings[score(0)<=score(1)?0:1].push(s);
  }
  if(wings.some((w,i)=>w.length<(r.relay?Math.min(3,Math.max(2,i?centre.enemies.length:side.enemies.length)):2)))continue;
  wings.forEach((members,i)=>members.forEach(s=>plan[s.seat]=lanes[i]));
  return plan;
 }
}

// A scout reveals a choice. Only a player can propose a third fight.
// Both alternatives must still respect every player's locked route.
export function splitOptions(r:Run){
 if(!r.relay||r.phase!=='map'||r.floor<3||r.floor===9||crossing(r))return;
 const team=r.seats.filter(s=>!s.retired);
 if(team.length<7||![0,1,2].every(l=>r.scouts[l]?.includes(1)))return;
 const three=freePlan(r,team,true);
 const two=three&&freePlan(r,team);
 if(two&&three)return {2:two,3:three};
}

// On an optional fork, a lone traveller fields their recruit. Two friends
// can therefore cover two ordinary rooms without either fighting alone.
// Only offer it when the two rosters are public, and regroup after a split.
function smallParty(r:Run,team:Seat[],seen:Door[]){
 if(team.length<2||team.length>3)return;
 const canGo=(s:Seat,l:number)=>s.locked?s.lane===l:s.paths.includes(l);
 const plan:number[]=[];
 if(rendezvous(team)){
  if(!team.every(s=>canGo(s,1)))return;
  for(const s of team)plan[s.seat]=1;
  return plan;
 }
 if(team.some(s=>!s.allies.some(a=>a!==s.hero)))return;
 const safe=seen.filter(d=>d.kind==='battle'&&d.enemies.length<=2);
 if(!safe.some(d=>d.lane===1))return;
 const side=safe.find(d=>d.lane!==1)?.lane;
 if(side===undefined)return;
 // A wing with no choice of exit goes first. Keep voluntary picks
 // together when the entire group has already picked the same room.
 if(team.every(s=>s.lane!==undefined&&s.lane===team[0].lane))return;
 // When the two assignments are otherwise equal, avoid putting a
 // champion opposite their own double. Both rosters are public here.
 const mirrors=(s:Seat,lane:number)=>safe.find(d=>d.lane===lane)!.enemies
  .filter(id=>id===s.hero||s.allies.includes(id)).length;
 const mirrorCost=(s:Seat)=>r.currents&&team.length===2?mirrors(s,side)-mirrors(s,1):0;
 const wing=team.filter(s=>canGo(s,side)).sort((a,b)=>
  Number(canGo(a,1))-Number(canGo(b,1))||Number(b.lane===side)-Number(a.lane===side)||
  Number(a.lane===1)-Number(b.lane===1)||mirrorCost(a)-mirrorCost(b)||a.seat-b.seat)[0];
 if(!wing)return;
 for(const s of team){
  const l=s===wing||!canGo(s,1)?side:1;
  if(!canGo(s,l))return;
  plan[s.seat]=l;
 }
 if(plan.includes(1))return plan;
}

// When scouting changes the risk of a complete draft, prefer one clear
// volunteer over reshuffling the whole team. Never close a chosen route.
function backup(r:Run,team:Seat[],seen:Door[]){
 if(r.proposal||team.some(s=>s.lane===undefined))return;
 const elite=seen.find(d=>d.kind==='elite'&&d.enemies.length===3);
 if(!elite)return;
 const assigned=team.filter(s=>s.lane===elite.lane).length;
 // After the volunteer accepts, do not immediately tell them to leave
 // again for an optional regroup. Preserve the supported draft.
 if(assigned>=3&&!crossing(r)){
  const picked:number[]=[];
  for(const s of team)picked[s.seat]=s.lane!;
  return picked;
 }
 if(assigned!==2)return;
 const camp=seen.find(d=>d.kind==='camp')?.lane;
 const volunteers=team.filter(s=>{
  if(s.locked||s.lane===elite.lane||!s.paths.includes(elite.lane))return false;
  const left=team.filter(a=>a!==s&&a.lane===s.lane);
  return left.length>=2||left.length===1&&(s.lane===camp||left[0].allies.some(a=>a!==left[0].hero));
 });
 const hp=(s:Seat)=>trailHealth(s,s.hero).hp;
 volunteers.sort((a,b)=>Number(b.lane===camp)-Number(a.lane===camp)||hp(b)-hp(a)||a.seat-b.seat);
 for(const helper of volunteers){
  const plan:number[]=[];
  for(const s of team)plan[s.seat]=s===helper?elite.lane:s.lane!;
  // Verify the whole draft together. The final pick must still leave
  // enough exits to finish the second half of a linked crossing.
  const draft={...r,seats:r.seats.map(s=>s.retired?s:{...s,lane:plan[s.seat],locked:true})};
  if(canLock(draft,-1,-1))return plan;
 }
}

// Advisory only. The same planner can run in every browser. It sees map
// connections, the party's picks and revealed rosters, never a hidden enemy.
export function suggestions(r:Run):number[]|undefined{
 const leg=crossing(r);
 if(r.phase!=='map')return;
 const members=r.seats.filter(s=>!s.retired);
 const rooms=doors(r.seed,r.floor,r.rules,!!r.tides);
 if(r.guided&&r.partners&&r.floor>=3&&r.floor<9){
  const seen=rooms.filter(d=>r.scouts[d.lane]?.includes(1));
  const chosen=backup(r,members,seen)??(!leg?smallParty(r,members,seen):undefined);
  if(chosen)return chosen;
 }
 if(!leg){
  if(r.proposal?.paths===3)return freePlan(r,members,true)??freePlan(r,members);
  return freePlan(r,members)??(r.relay&&members.length>=7?freePlan(r,members,true):undefined);
 }
 const kinds=rooms.map(d=>r.scouts[d.lane]?.includes(1)?d.kind:undefined);
 // On a tie, offer the rescue role to a different volunteer. Only a
 // scouted camp and an actual visit at the preceding rest stop count.
 const lastCamp=leg.start===8&&kinds.includes('camp')?
  doors(r.seed,6,r.rules,!!r.tides).find(d=>d.kind==='camp')?.lane:undefined;
 // Five can keep three players in the centre with a choice of either
 // wing next floor. If a revealed elite is out of reach for three,
 // postpone the three-way split instead of stranding a weak pair.
 const flexibleFive=r.foresight&&members.length===5;
 const holdCentre=flexibleFive&&r.floor===5&&leg.earned===2;
 const wait=flexibleFive&&r.floor===6&&leg.goal===5&&kinds.some((kind,lane)=>
  kind==='elite'&&members.filter(s=>s.locked?s.lane===lane:s.paths.includes(lane)).length<3);
 // Don't advise regrouping after players volunteer for the early split.
 const target=leg.start===4&&earlyTarget(r,members.length);
 const bank=target&&(leg.next?leg.planned===3:leg.earned+leg.planned>=target);
 const need=bank?leg.planned:wait?2:leg.next?Math.ceil(leg.goal/2):Math.max(1,leg.goal-leg.earned);
 const reach=rooms.map(d=>d.paths);
 // A late fork can consider thousands of assignments. Check each public
 // spellbook once and only score support for revealed ordinary fights.
 const healers=new Set(members.filter(s=>s.kit.some(k=>(spells[k].heal??0)>=2)).map(s=>s.seat));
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
    const repeated=lastCamp!==undefined&&kinds[lane]==='camp'&&s.routes[5]===lastCamp;
    fill(index+1,cost+Number(repeated)+(s.lane!==undefined&&lane!==s.lane?(r.guided?20:2000):0));
    occupied[lane]--;origins[lane]=previous;
   }
   return;
  }
  const total=Number(!!occupied[0])+Number(!!occupied[1])+Number(!!occupied[2]);
  if(total+leg!.earned<leg!.goal&&!leg!.next||!viable(total))return;
  cost+=Math.abs(total-need)*350;
  if(holdCentre&&total===2&&occupied[1]<3)cost+=5;
  for(let lane=0;lane<3;lane++){
   const n=occupied[lane];
   if(!n)continue;
   const kind=kinds[lane],camp=kind==='camp',elite=kind==='elite';
   // Give a known elite the spare champion. A single camper can send a
   // shield straight away. Otherwise prefer pairs and reunite across routes.
   if(elite)cost+=25+Math.max(0,3-n)*65;
   if(camp)cost+=Math.max(0,n-1)*23;
   // Before scouting, cover both wings evenly. This protects either
   // flank without disclosing which one will be harder on this seed.
   if(r.guided&&r.partners&&members.length===8&&r.floor>=5&&total===3&&
      lane!==1&&!kind&&n<3)cost+=8;
   if(!camp&&n===1&&r.floor>2){
    cost+=30;
    // In a late five-player split the player sent alone fields both
    // champions. Prefer pairs that can absorb a volley, then armed pairs.
    // Only public party data is needed, even before a room is surveyed.
    if(r.guided&&members.length===5&&total===3){
     const s=members.find(s=>assignment[s.seat]===lane)!;
     const ally=s.allies[0];
     const pair=ally?heroes[s.hero].hp+heroes[ally].hp+Number(!!s.hands?.[s.hero])+Number(!!s.hands?.[ally]):0;
     // A tie-break only. An established choice or elite assignment comes first.
     cost+=Math.max(0,30-pair)/10;
    }
   }
   // If two friends must hold a path alone, pair a healer with a
   // different role. Keep scouts, explicit choices and safe numbers first.
   if((leg!.start===8||r.provisions&&leg!.start===6&&total===3)&&kind==='battle'&&n===2){
    const support=members.filter(s=>assignment[s.seat]===lane&&healers.has(s.seat)).length;
    if(support!==1)cost+=2;
   }
   cost+=n*n*4+(lane===1?0:4)+(camp?0:10)+(count(origins[lane])>1&&!camp?0:3);
  }
  if(cost<best){best=cost;plan=assignment.slice()}
 }
 fill(0,0);
 return plan;
}

export type RouteAdvice={
 scout?:number;survey?:number;reinforce?:number;counts:number[];here:number[];
 // Index by lane. Everyone sees the same volunteers, even after locking in.
 scouts:(number|undefined)[];backup?:number;
 fighters:number[];projected:number[];
 reason?:'elite'|'camp'|'rejoin'|'pair'|'cover';
};

// Shared, deterministic map cues. Each pending clue has at most one
// highlighted volunteer. Anyone can still scout, survey, pick or decline.
export function routeAdvice(r:Run,seat:number,layout=suggestions(r)):RouteAdvice{
 const team=r.seats.filter(s=>!s.retired),me=team.find(s=>s.seat===seat);
 const counts=[0,0,0],here=[0,0,0];
 for(const s of team){
  if(s.lane!==undefined)here[s.lane]++;
  if(layout?.[s.seat]!==undefined)counts[layout[s.seat]]++;
 }
 const deployed=(numbers:number[],pick:(s:Seat)=>number|undefined)=>numbers.map((n,l)=>
  n===1&&team.some(s=>pick(s)===l&&s.allies.some(a=>a!==s.hero))?2:n);
 const fighters=deployed(here,s=>s.lane),projected=deployed(counts,s=>layout?.[s.seat]);
 const hint:RouteAdvice={counts,here,fighters,projected,scouts:[undefined,undefined,undefined]};
 if(team.length<2||r.phase!=='map'||!r.guided||r.floor<3)return hint;
 const rooms=doors(r.seed,r.floor,r.rules,!!r.tides);
 const chosen=layout?.[seat];
 const known=(lane:number)=>r.scouts[lane]?.includes(1);
 if(me&&!me.locked&&chosen!==undefined){
  const door=known(chosen)?rooms.find(d=>d.lane===chosen):undefined;
  const group=team.filter(s=>layout?.[s.seat]===chosen);
  hint.reason=door?.kind==='elite'?'elite':door?.kind==='camp'?'camp':
   rendezvous(group)?'rejoin':group.length===1&&me.allies.length?'pair':'cover';
 }
 // A recruit steps back when a friend joins. Use seat count for the
 // number needed, combatants for the warning. Name the same helper to
 // everyone, preferring someone who has yet to commit to a path.
 const risk=rooms.find(d=>known(d.lane)&&d.kind==='elite'&&here[d.lane]>0&&
  fighters[d.lane]<d.enemies.length&&projected[d.lane]>=d.enemies.length);
 if(risk){
  const l=risk.lane;
  const incoming=team.filter(s=>!s.locked&&layout?.[s.seat]===l&&s.lane!==l)
   .sort((a,b)=>Number(a.lane!==undefined)-Number(b.lane!==undefined))
   .slice(0,risk.enemies.length-here[l]);
  // When several volunteers are needed, don't imply one would suffice.
  if(incoming.length===1)hint.backup=incoming[0].seat;
  if(me&&incoming.includes(me))hint.reinforce=l;
 }
 const scouts=team.filter(s=>s.clues&&!s.locked);
 // Cover risky side doors before surveying. In Free climb the middle
 // fight is the anchor for comparing alternative routes.
 const order=crossing(r)?[0,2,1]:[1,0,2];
 const available=(lane:number)=>scouts.filter(s=>s.paths.includes(lane)).length;
 const pending=order.filter(l=>rooms.some(d=>d.lane===l)&&!known(l)).sort((a,b)=>available(a)-available(b));
 const surveys=rooms.filter(d=>known(d.lane)&&d.kind!=='camp'&&!r.scouts[d.lane].includes(2)&&
    (counts[d.lane]||here[d.lane]||!layout&&!here.some(Boolean)))
  .sort((a,b)=>Number(b.kind==='elite')-Number(a.kind==='elite')||
   counts[b.lane]-counts[a.lane]).map(d=>d.lane);
 for(const lane of [...pending,...surveys]){
  const rank=(s:Seat)=>s.paths.length-Number(s.lane===lane)*4-Number(layout?.[s.seat]===lane)*2;
  const lead=scouts.filter(s=>s.paths.includes(lane)).sort((a,b)=>rank(a)-rank(b)||a.seat-b.seat)[0];
  if(!lead)continue;
  hint.scouts[lane]=lead.seat;
  if(lead===me){
   if(known(lane))hint.survey=lane;
   else hint.scout=lane;
  }
  scouts.splice(scouts.indexOf(lead),1);
 }
 return hint;
}
