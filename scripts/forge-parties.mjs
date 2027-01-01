// Usage: node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS 3,4,5,6,7,8 early,late,rotate,pairs,free
// lateScout postpones the split where possible. Seven or eight players
// need at least two doors on floor four. relay uses Free climb advice.
// wide explicitly proposes three fights whenever both splits are available.
// Matched late split: ... FIRE,MOSS,INK,TIDE 7 reinforce,flank
// The same pilot, founders, seats and prize policy for every route.
// "volunteer" holds the early route through floor five. On six everyone
// picks before scouting, then follows just the personal reinforcement cue.
// "hold" spends the exact same scouts but declines the transfer.
// "team" follows the shared scout, survey and route suggestions each floor.
import {protectPlans} from './forge-protect.mjs';
import {issue} from '../lib/forge/geometry.ts';
import {preview} from '../lib/forge/planning.ts';
import {entryHealth} from '../lib/forge/journey.ts';
import assert from 'node:assert/strict';
import {begin,enroll,step,frontOf,alive,rewards,canClaim,rescueTarget,healingAid} from '../lib/forge/run.ts';
import {suggestions,splitBonus,splitOptions,crossing,routeAdvice} from '../lib/forge/crossing.ts';
import {defaultSign} from '../lib/forge/schools.ts';
import {heroes} from '../lib/forge/content.ts';
import {choose} from '../lib/forge/ai.ts';
import {same} from '../lib/forge/model.ts';
import {terrain} from '../lib/forge/reactions.ts';
import {doors} from '../lib/forge/world.ts';

const [seeds='FIRE,MOSS',sizes='3,4,5,6,7,8',styles='early,late,rotate,pairs,free',leads='oh_tipi,steezo,wa_bidi,s_wayne,haara',sign='comet']=process.argv.slice(2).filter(s=>!s.startsWith('--'));
const roster=['steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
const build=hero=>({hero,sign:sign==='default'?defaultSign(hero):sign,name:''});
function laneFor(size,route,floor,i,pass){
 if(route==='free'||floor<2||floor>7&&route!=='tour'||floor===9)return 1;
 // A voluntary split after recruitment and before the last two fights.
 if(route==='tour')return [3,6,8].includes(floor)?[1,0][i%2]:1;
 // The middle leg now needs four doors for four seats. Pair up twice.
 if(size===4&&(floor===4||floor===5))return (floor===4?[1,0,1,0]:[1,1,0,0])[i];
 // Early crews bank the extra room on five. Late crews leave it
 // until six or seven. Both use the same public crossing count.
 if(pass?.start===6&&pass.goal>=5){
  const three=pass.next?pass.goal===6||route==='early':pass.goal-pass.earned>=3;
  if(size<=6&&route==='rotate'&&floor===6)return [0,1,1][i%3];
  return (three?[1,0,2]:[1,0,1])[i%3];
 }
 const rotate=route==='rotate'&&floor===5;
 const early=route==='early';
 if(early&&size===5&&floor===5)return [1,0,1][i%3];
 if(size>=7){
  // Rotate the two centre groups on floor five only.
  if(floor===4)return (early?[1,0,2]:[1,0,1])[i%3];
  if(floor===5)return (rotate?[2,0,1]:[1,0,2])[i%3];
 }
 if(route==='pairs')return [1,0][(i+Math.floor(floor/2))%2];
 if(floor%2!==Number(!early))return 1;
 return [1,0,2][(i+Number(rotate))%(size>=5?3:2)];
}
// Compare the normal route pilot with a party that rotates worn leaders
// and spends spare effort covering a hit they can already see. Never inspect
// a rival's hidden order or a room that has not been scouted.
const adapt=process.argv.includes('--adapt');
function cover(f,orders,stats){
 if(!adapt||!f.plays||!f.reports.length)return orders;
 const b=f.game,team=b.units.filter(u=>u.hp&&u.seat>=0);
 for(const u of team){
  const draft=orders.find(o=>o.unit===u.id);
  if(!draft||draft.protect||draft.action==='guard'||draft.guard)continue;
  const before=preview(b,orders,f.reports,u.seat,f.spent,true).outcome;
  const after=(result,id)=>result.battle.units.find(v=>v.id===id);
  const hurt=team.filter(v=>v!==u&&after(before,v.id).hp<v.hp)
   .sort((a,c)=>after(before,a.id).hp-after(before,c.id).hp);
  for(const friend of hurt){
   const order={...draft,protect:friend.id};
   if(issue(b,order,f.spent[u.id]??0))continue;
   const mix=orders.map(o=>o===draft?order:o);
   const next=preview(b,mix,f.reports,u.seat,f.spent,true).outcome;
   if(after(next,friend.id).hp<=after(before,friend.id).hp)continue;
   if(team.some(v=>after(next,v.id).hp<after(before,v.id).hp))continue;
   orders=mix;stats.covers++;break;
  }
 }
 return orders;
}
function expedition(seed,size,route,id){
 const draft=route==='volunteer'||route==='hold';
 const scoutWing=route==='reinforce'||route==='flank';
 if(scoutWing)assert.equal(size,7,'The two assignment trials use seven seats.');
 let r=begin(seed,build(id),true);
 for(const h of roster.slice(0,size-1))r=enroll(r,build(h));
 const act=(seat,m)=>r=step(r,seat,{...m,floor:r.floor});
 if(['free','tour','rest','relay','wide'].includes(route))act(0,{op:'mode',linked:false});
 act(0,{op:'start'});
 const stats={adapt,swaps:0,covers:0,rests:0,plays:{},matches:{},seed,size,id,route,sign,gifts:0,strain:0,rested:0,healingShields:0,echoes:0,infused:0,pickups:0,armedStrikes:0,relay:0,aid:0,earlyAid:0,lateHits:0,freeBends:0,rallies:0,scouts:0,protected:0,restored:0,ko:0,reported:0,rounds:0,peak:0,log:[]};
 for(let floor=1;floor<=9;floor++){
  assert.equal(r.floor,floor);assert.equal(r.phase,'map');
  // Both variants follow the late split and spend real scouts. Only
  // reassign the seventh player after the elite has been revealed.
  let elite;
  if(scoutWing&&(floor===5||floor===7)){
   for(const lane of [0,2])for(let n=0;n<3;n++){
    const scout=r.seats.find(s=>s.clues&&s.paths.includes(lane));
    act(scout.seat,{op:'scout',lane});
   }
   assert.ok([0,2].every(lane=>r.scouts[lane].includes(1)));
   elite=doors(seed,floor,r.rules).find(d=>d.kind==='elite').lane;
  }
  let advice,inn;
  if(route==='rest'&&[3,6,8].includes(floor)){
   // Scout a side door until camp or the elite is confirmed. Never act on
   // unrevealed data. A second room can shield the centre and reunite later.
   for(const lane of [0,2]){
    for(let n=0;n<3&&!r.scouts[lane]?.includes(1);n++){
     const scout=r.seats.find(s=>s.clues&&s.paths.includes(lane));
     if(scout)act(scout.seat,{op:'scout',lane});
    }
    if(r.scouts[lane]?.includes(1)&&doors(seed,floor,r.rules)[lane].kind==='camp'){inn=lane;break;}
   }
   assert.notEqual(inn,undefined);
  }
  const pass=crossing(r);
  if(pass&&(pass.start===8&&route!=='team'||route==='scouted'||route==='lateScout'&&(!pass.next||pass.goal>4))){
   // Buy only public clues, using the same seats and costs as the game.
   for(const lane of [0,2])for(let n=0;n<3&&!r.scouts[lane]?.includes(1);n++){
    const scout=r.seats.find(s=>s.clues&&s.paths.includes(lane));
    if(!scout)break;
    act(scout.seat,{op:'scout',lane});
   }
   advice=suggestions(r);
   assert.ok(advice);
  }
  if((route==='relay'||route==='wide')&&floor>=3&&floor<9){
   for(const lane of [1,0,2]){
    const scout=r.seats.find(s=>s.clues&&s.paths.includes(lane));
    if(scout)act(scout.seat,{op:'scout',lane});
   }
   if(route==='wide'&&splitOptions(r))act(0,{op:'propose',paths:3});
   advice=suggestions(r);
  }
  if(draft&&floor===6||route==='team'&&floor>=3){
   if(draft)for(let i=0;i<size;i++)act(i,{op:'pick',lane:laneFor(size,'early',floor,i,pass)});
   // Follow each on-screen suggestion, re-reading the shared state
   // between clicks. Do not query door contents before paying a scout.
   for(let clicks=0;clicks<=2*size;clicks++){
    const plan=suggestions(r);
    const tips=r.seats.map(s=>routeAdvice(r,s.seat,plan));
    const first=tips.findIndex(t=>t.scout!==undefined);
    const seat=first>=0?first:tips.findIndex(t=>t.survey!==undefined);
    if(seat<0)break;
    const lane=tips[seat].scout??tips[seat].survey;
    act(seat,{op:'scout',lane,seen:r.scouts[lane]?.length??0});
   }
   advice=suggestions(r);
   if(draft){
    const volunteer=r.seats.find(s=>routeAdvice(r,s.seat,advice).reinforce!==undefined);
    if(volunteer&&route==='volunteer'){
     act(volunteer.seat,{op:'pick',lane:advice[volunteer.seat]});
     stats.volunteer=volunteer.seat;
    }
    advice=r.seats.map(s=>s.lane);
   }
  }
  stats.scouts+=r.seats.reduce((n,s)=>n+1+s.allies.length-s.clues,0);
  const oldWear=r.seats.map(s=>s.fatigue?.[s.hero]??0);
  for(let i=0;i<size;i++){
   // Swap Steezo and Treevor between West and Centre on floor seven.
   const post=route==='flank'&&floor===7?(i===1?3:i===3?1:i):i;
   const follow=route==='lateScout'||route==='relay'||route==='wide'||route==='team'&&floor>=3;
   const lane=follow?advice?.[i]??1:route==='rest'?(i===size-1&&inn!==undefined?inn:1):
    advice?.[i]??(i===6&&elite!==undefined?elite:laneFor(size,draft||route==='team'?'early':route,floor,post,pass));
   // A volunteer crossing from the west camp to east no longer has
   // a path straight back west. Rejoin through the connected centre.
   const rejoin=route==='volunteer'&&floor===7&&stats.volunteer===i&&!r.seats[i].paths.includes(lane);
   if(adapt&&r.teamPlays&&floor>=4)act(i,{op:'pick',lane:rejoin?1:lane});
   else act(i,{op:'lock',lane:rejoin?1:lane});
  }
  if(adapt&&r.teamPlays&&floor>=4){
   for(const s of r.seats){
    const group=r.seats.filter(t=>t.lane===s.lane),other=s.allies[0];
    if(!other||group.length<2)continue;
    if(r.scouts[s.lane]?.includes(1)&&doors(seed,floor,r.rules,true).find(d=>d.lane===s.lane).kind==='camp')continue;
    const hp=id=>entryHealth(r,s,id,group).hp;
    if(hp(s.hero)<7&&hp(other)>=hp(s.hero)+2){act(s.seat,{op:'switch'});stats.swaps++}
   }
   for(const s of r.seats)act(s.seat,{op:'lock',lane:s.lane});
  }
  const entries=r.fronts.map(f=>({door:f.door.id,kind:f.door.kind,form:f.door.form,turns:0,team:f.seats.length,fallen:0,seats:f.seats}));
  for(const f of r.fronts)if(f.game?.reunion){
   stats.gifts+=f.game.units.filter(u=>u.echo).length;
   stats.rested+=f.seats.reduce((n,i)=>n+(r.seats[i].wounds?.[r.seats[i].hero]??0),0);
  }
  stats.restored+=r.seats.reduce((n,s)=>n+Number(oldWear[s.seat]>0&&!s.fatigue?.[s.hero]),0);
  stats.protected+=Number(splitBonus(r)>0);
  stats.log.push(entries);stats.reported+=r.fronts.reduce((a,f)=>a+f.reports.length,0);
  let tick=0;
  while(r.phase==='rooms'&&r.floor===floor){
   assert.ok(++tick<=22);
   for(const front of r.fronts){
    const help=rescueTarget(r,front);
    if(!help)continue;
    const {u:target,f:other}=help;
    act(front.seats[0],{op:'aid',door:other.door.id,round:other.game.round,target:target.id});
    if(help.rally)stats.lent=(stats.lent??0)+1;
    stats.aid++;
    if(!canClaim(front))stats.earlyAid++;
    if(healingAid(r))stats.healingShields++;
   }
   for(const s of r.seats)if(!s.claimed&&canClaim(frontOf(r,s.seat))){
    const list=rewards(r,s),p=list.find(x=>x.kind!=='spell')??list[0];
    act(s.seat,{op:'prize',id:p.id});
    if(r.floor!==floor)break;
   }
   if(r.floor!==floor)break;
   for(const e of entries){
    const f=r.fronts.find(g=>g.door.id===e.door);
    if(canClaim(f))continue;
    const b=f.game,plans=cover(f,protectPlans(f,choose(b,'party'),stats),stats);
    if(b.round===1&&b.reunion){stats.rallies++;stats.freeBends+=plans.filter(o=>o.via).length}
    for(const seat of f.seats){
     const friends=alive(b,seat);
     if(friends.length)act(seat,{op:'ready',round:b.round,orders:plans.filter(o=>friends.some(u=>u.id===o.unit))});
    }
    const result=frontOf(r,f.seats[0]);
    assert.equal(result.game.round,b.round+1);e.turns++;e.winner=result.game.winner;
    stats.strain+=(result.strain??0)-(f.strain??0);
    if(result.plays){
     const count=f=>new Set(f.plays.flatMap(p=>[p.a,p.b])).size;
     stats.rests+=count(result)-count(f);
     for(const p of result.plays.slice(f.plays.length))stats.plays[p.play]=(stats.plays[p.play]??0)+1;
    }
    stats.peak=Math.max(stats.peak,e.turns);
    stats.infused+=result.replay.orders.filter(o=>o.echo).length;
    for(const beat of result.replay.events){
     if(beat.kind==='surge'){
      const k=(b.units.find(u=>u.id===beat.actor)?.seat>=0?'party ':'rival ')+beat.text;
      stats.matches[k]=(stats.matches[k]??0)+1;
     }
     if(beat.kind==='protect'){stats.protect=(stats.protect??0)+1;stats.shielded=(stats.shielded??0)+beat.amount}
     if(beat.kind==='wake'){
      if(b.currents&&terrain(b.tiles.find(t=>same(t,beat.from))).length===2){
       const team=b.units.find(u=>u.id===beat.actor)?.seat>=0?'carried':'rivalCarried';
       stats[team]=(stats[team]??0)+1;
      }
      const k=b.units.find(u=>u.id===beat.actor)?.seat>=0?'wakes':'rivalWakes';
      stats[k]=(stats[k]??0)+1;
     }
     if(beat.kind==='ring'||beat.kind==='ringCharge'){
      const stat=beat.kind==='ringCharge'?'linkCharges':b.units.find(u=>u.id===beat.actor)?.seat>=0?'rings':'foeRings';
      stats[stat]=(stats[stat]??0)+1;
     }
     if(beat.kind==='echo')stats.echoes++;
     if(beat.kind==='pickup')stats.pickups++;
     if(beat.kind==='strike'&&beat.elements?.length&&b.units.find(u=>u.id===beat.actor)?.seat>=0)stats.armedStrikes++;
     if(beat.kind==='relay'&&b.units.find(u=>u.id===beat.actor)?.seat>=0)stats.relay++;
     if(beat.kind==='excess')stats.lateHits++;
     if(beat.kind==='rally'){
      const source=b.rally?.from==='reunion'?'reunionSaves':'shieldSaves';
      stats[source]=(stats[source]??0)+1;
     }
     if(beat.kind==='defeat'&&b.units.find(u=>u.id===beat.target)?.seat>=0){stats.ko++;e.fallen++}
    }
    if(r.phase==='won'||r.phase==='lost')break;
   }
  }
  stats.rounds+=Math.max(...entries.map(e=>e.turns));
  if(r.phase==='won'||r.phase==='lost')break;
 }
 assert.ok(['won','lost'].includes(r.phase));
 if(r.endurance||r.partners)assert.equal(r.falls??0,stats.ko);
 console.log(JSON.stringify({...stats,cleanFloors:r.cleanFloors??[],clear:r.phase==='won',floor:r.floor,turns:r.rounds}));
}
for(const route of styles.split(','))for(const seed of seeds.split(','))for(const n of sizes.split(',').map(Number))
 for(const id of leads.split(','))expedition(seed,n,route,id);
