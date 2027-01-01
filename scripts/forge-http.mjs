// Real room protocol, one independent seat token per player. Each invocation
// creates one private expedition. Nothing prints the invite or seat tokens.
// node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:8787 4 FIRE --split
// --smoke stops after three floors. Default follows the tower to victory or loss.
import assert from 'node:assert/strict';
import {teamPlays,recordPlays,onTrail} from '../lib/forge/team-plays.ts';
import {randomBytes,randomUUID} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {isDeepStrictEqual} from 'node:util';
import {begin,enroll,step,frontOf,alive,rewards,rescueTarget,canClaim} from '../lib/forge/run.ts';
import {choose} from '../lib/forge/ai.ts';
import {issue} from '../lib/forge/engine.ts';
import {heroes} from '../lib/forge/content.ts';
import {doors} from '../lib/forge/world.ts';
import {entryHealth,finalSupport,bringsRally} from '../lib/forge/journey.ts';
import {crossing,suggestions,splitBonus,routeAdvice,splitOptions} from '../lib/forge/crossing.ts';

const [base='http://127.0.0.1:8787',count='2',seed='FIRE',...flags]=process.argv.slice(2);
const players=Number(count),url=new URL('/api/forge',base);
const early=flags.includes('--early')||flags.includes('early');
const guided=flags.includes('--guided')||flags.includes('guided');
const late=flags.includes('--late');
const wide=flags.includes('--wide');
const relay=wide||flags.includes('--relay');
if(wide)assert.ok(players>=7);
if(late)assert.ok(players===5||players>=7);
if(relay)assert.ok(players>=6);
const split=late||guided||early||flags.includes('--split')||flags.includes('split');
const smoke=flags.includes('--smoke')||flags.includes('smoke');
assert.ok(Number.isInteger(players)&&players>=2&&players<=8,'Use 2 to 8 seats.');
assert.ok(/^[A-Z0-9-]{1,14}$/.test(seed),'Use a seed of 1–14 capital letters, digits or hyphens.');
assert.ok(flags.every(f=>/^(--)?(early|split|guided|late|relay|wide|smoke|full|together|originals|recover)$/.test(f)),'Expected --early, --split, --together or --smoke.');
assert.ok(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password);
const seats=Array.from({length:players},(_,i)=>i);
const roster=['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
if(flags.includes('--originals'))roster.splice(0,2,'der_scheer','kirtap_reburg');
const builds=seats.map(i=>({name:'Tester '+(i+1),hero:roster[i],sign:flags.includes('--originals')?['lantern','moth','owl'][i%3]:['comet','oak','owl'][i%3]}));
const tokens=seats.map(()=>randomBytes(32).toString('hex'));
const checks={calls:0,plays:0,witnessed:0,assignments:0,proposals:0,early:0,lent:0,met:0,saves:0,surveys:0,shared:0,bonus:0,restored:0,forms:0,echoes:0,blends:0,orders:0,views:0,scouts:0,plans:0,concurrent:0,reads:0,observed:0,locks:0,claims:0,trades:0,shields:0,reunions:0,equips:0,weaponGifts:0,weaponSwaps:0};
const log=[],started=Date.now(),writes=[];
let code,version=0,run;

async function request(seat,body,status=200,known=-1){
 const endpoint=new URL(url);
 const headers={authorization:'Bearer '+tokens[seat],origin:url.origin};
 const options={headers,redirect:'error'};
 if(body){
  // Respect the service's per-IP write budget even in a very long climb.
  while(writes.length&&Date.now()-writes[0]>=60000)writes.shift();
  if(writes.length>=440)await wait(Math.max(0,60010-Date.now()-writes.shift()));
  writes.push(Date.now());
  options.method='POST';options.body=JSON.stringify(body);
  headers['content-type']='application/json';checks.orders++;
 }else{
  endpoint.searchParams.set('code',code);endpoint.searchParams.set('version',String(known));checks.views++;
 }
 // A prior run may still share this address's minute window. Honour the
 // whole cooldown and retry once with the exact body and nonce.
 let response=await fetch(endpoint,{...options,signal:AbortSignal.timeout(30000)});
 if(response.status===429&&body?.op!=='create'){
  const seconds=Number(response.headers.get('retry-after'))||60;
  await response.body?.cancel();
  await wait(Math.max(60,seconds)*1000+250);
  response=await fetch(endpoint,{...options,signal:AbortSignal.timeout(30000)});
 }
 const payload=response.status===304?null:await response.json();
 const context='Seat '+seat+' · '+(body?.command?.op??body?.op??'watch')+' · floor '+(run?.floor??1);
 assert.equal(response.status,status,context+' '+(payload?.error??''));
 assert.match(response.headers.get('cache-control')??'',/no-store/);
 if(status!==200)return;
 if(payload.recovery){
  assert(flags.includes('--recover'));assert.deepEqual(Object.keys(payload).sort(),['code','recovery','run','seat','version']);
 }else assert.deepEqual(Object.keys(payload).sort(),['code','run','seat','version']);
 assert.equal(payload.seat,seat,context);
 if(code)assert.equal(payload.code,code,context);
 else assert.match(payload.code,/^[A-Z2-9]{7}$/);
 return payload;
}
function accept(response,expected,bump=1){
 assert.equal(response.version,version+bump,'Unexpected revision');
 // Check the persisted state against a separate local simulation. Going
 // through JSON also normalizes the wire format of optional properties.
 const canonical=JSON.parse(JSON.stringify(expected));
 assert.ok(isDeepStrictEqual(response.run,canonical),'State mismatch at revision '+response.version+' on floor '+expected.floor);
 version=response.version;run=response.run;
}
async function watch(seat){
 const response=await request(seat,null,200,version-1);
 accept(response,run,0);
 return response.run;
}
function command(move){return {op:'apply',code,nonce:randomUUID(),command:{...move,floor:run.floor}};}
async function act(seat,move){
 const body=command(move);
 const expected=step(run,seat,body.command);
 accept(await request(seat,body),expected);
 return body;
}

const created=await request(0,{op:'create',seed,build:builds[0]});
code=created.code;
accept(created,begin(seed,builds[0],true));
for(const seat of seats.slice(1)){
 const join={op:'join',code,build:builds[seat]};
 accept(await request(seat,join),enroll(run,builds[seat]));
 if(seat===1)accept(await request(seat,join),run,0);
}
for(const seat of seats)await watch(seat);
await request(0,null,304,version);
await request(1,command({op:'start'}),409);
await request(1,command({op:'mode',linked:false}),409);
if(!split)await act(0,{op:'mode',linked:false});
const start=await act(0,{op:'start'});
accept(await request(0,start),run,0); // Retry the same nonce without a second transition.

if(flags.includes('--recover')){
 const target=players-1;
 const ask=async()=>{const r=await request(0,command({op:'ping',target}));accept(r,run);return r.recovery.checks[target]-r.recovery.now};
 const cover=async(lane)=>{const a=command({op:'cover',target,lane,revision:version});const result=await request(0,a);
  const {cover:standIn}=await import('../lib/forge/recovery.ts');
  accept(result,standIn(run,run.seats[target],lane));};
 await ask();
 await request(0,command({op:'cover',target,lane:1,revision:version}),409);
 accept(await request(target,null,200,version),run);
 const delay=await ask();
 assert(delay>50000&&delay<=60000);
 for(let seat=0;seat<target;seat++)await act(seat,{op:'lock',lane:1});
 await wait(delay+250);
 await cover(1);
 while(run.fronts[0].game&&!run.fronts[0].game.winner){
  const b=run.fronts[0].game;
  assert(b.round<18);
  if(alive(b,target).length)await cover();
  for(let seat=0;seat<target;seat++){
   const units=alive(b,seat);if(!units.length)continue;
   const orders=choose(b,'party').filter(p=>units.some(u=>u.id===p.unit));
   await act(seat,{op:'ready',round:b.round,orders});
  }
 }
 assert.equal(run.fronts[0].game.winner,'party');
 await cover();
 for(let seat=0;seat<target;seat++)await act(seat,{op:'prize',id:rewards(run,run.seats[seat])[0].id});
 assert.equal(run.floor,2);
 const resumed=await request(target,{op:'join',code,build:builds[target]});
 accept(resumed,run);assert(!resumed.recovery);
 assert.equal(run.seats[target].saved[0].floor,1);
 await act(target,{op:'prize',saved:1,id:rewards(run,run.seats[target])[0].id});
 assert(!run.seats[target].saved);
 console.log(JSON.stringify({players,reconnected:true,revision:version,floor:run.floor,rounds:run.rounds}));
 process.exit(0);
}

// Exercise the real authenticated reducer. Restore starting ownership and
// equipment so comparison battles still use the same strategy.
async function exercisePack(lanes){
 const owner=run.seats.find(s=>s.weapons?.length);
 if(!owner)return;
 if(!checks.equips){
  const [weapon]=owner.weapons,hero=Object.keys(owner.hands).find(h=>owner.hands[h]===weapon);
  if(hero){
   await act(owner.seat,{op:'equip',weapon:null,hero});
   assert.ok(!(await watch((owner.seat+1)%players)).seats[owner.seat].hands[hero]);
   await act(owner.seat,{op:'equip',weapon,hero});checks.equips++;
  }
 }
 async function deal(from,to,weapon,want){
  const message={from,weapon,...(want?{want}:{})};
  await act(from,{op:'deal',to,weapon,...(want?{want}:{})});
  assert.ok((await watch(to)).deals.some(d=>d.to===to&&d.from===from&&d.weapon===weapon&&d.want===want));
  await request(from,command({op:'accept',...message}),409);
  if(want)await request(to,command({op:'accept',from,weapon}),409);
  await act(to,{op:'accept',...message});
  await request(to,command({op:'accept',...message}),409);
  assert.ok((await watch(from)).seats[to].weapons.includes(weapon)&&!run.seats[from].weapons.includes(weapon));
  if(want)checks.weaponSwaps++;else checks.weaponGifts++;
 }
 if(!checks.weaponGifts&&run.floor===3){
  const other=run.seats.find(s=>s.seat!==owner.seat&&!s.weapons?.length);
  if(other){
   const w=owner.weapons[0];
   await deal(owner.seat,other.seat,w);await deal(other.seat,owner.seat,w);
  }
 }
 if(!checks.weaponSwaps&&run.floor>=4){
  for(const a of run.seats)for(const b of run.seats){
   const give=a.weapons?.find(w=>!b.weapons?.includes(w)),want=b.weapons?.find(w=>!a.weapons?.includes(w));
   if(!give||!want||a.seat===b.seat||lanes[a.seat]!==lanes[b.seat]&&a.routes.at(-1)!==b.routes.at(-1))continue;
   for(const s of [a,b])await act(s.seat,{op:'pick',lane:lanes[s.seat]});
   await deal(a.seat,b.seat,give,want);
   await deal(b.seat,a.seat,give,want);
   for(const s of [a,b])for(const h of [s.hero,...s.allies]){
    if(run.seats[s.seat].hands?.[h]!==s.hands?.[h])await act(s.seat,{op:'equip',hero:h,weapon:s.hands?.[h]??null});
   }
   return;
  }
 }
}
async function travel(floor){
 assert.equal(run.phase,'map');assert.equal(run.floor,floor);
 // Separate training fights, meet for recruitment, then let one group
 // take the third-floor camp and watch the other battle before regrouping.
 const camp=doors(seed,floor,run.rules).find(d=>d.kind==='camp');
 const campSide=doors(seed,3,run.rules).find(d=>d.kind==='camp').lane;
 const pass=crossing(run);
 const lanes=seats.map(i=>{
  if(!split)return 1;
  if(floor===1)return 2*(i%2);
  if(floor===3)return [1,camp.lane,2-camp.lane][i%(players>=5?3:2)];
  // The early route pays the extra room on five. Otherwise use the
  // visible crossing count to decide when all three paths are required.
  if(early&&run.foresight&&(players===5||players>=7)&&pass?.start===4){
   return [1,campSide,players===5&&floor===5?1:2-campSide][i%3];
  }
  if(pass?.start===6&&pass.goal>=5){
   const three=pass.next?pass.goal===6||early:pass.goal-pass.earned>=3;
   // Late scouts chose their own wing on five. Take one reachable
   // side on six and let the shared plan choose all three on seven.
   if(late&&players===5&&floor===6)return i===1?run.seats[i].paths.find(l=>l!==1):1;
   const side=players<=6?0:campSide;
   return [1,side,three?2-side:1][i%3];
  }
  if(early&&players>=7){
   if(floor===4||floor===6)return [1,campSide,2-campSide][i%3];
   if(floor===5)return [campSide,1,1][i%3];
   if(floor===7)return 1;
  }
  if(players===4&&floor===4)return [1,campSide,1,campSide][i];
  if(players===4&&floor===5)return [1,1,campSide,campSide][i];
  if(players>=7&&floor===4)return [1,campSide,1][i%3];
  if(players>=7&&floor===5)return [1,campSide,2-campSide][i%3];
  if(players>=3&&[5,7].includes(floor))return [1,0,2][i%(players>=5?3:2)];
  return 1;
 });
 assert.deepEqual(run.scouts,{});

 await act(0,{op:'scout',lane:lanes[0],seen:0});
 const seen=await watch(1);
 assert.equal(seen.scouts[lanes[0]].length,1);assert.equal(seen.seats[1].clues,1+seen.seats[1].allies.length);
 checks.scouts++;
 // A pair can scout the last fork before a joint finish. Keep their
 // fallback when suggestions cannot find two safe paths.
 const duo=players===2&&floor===7&&split;
 const finalFork=run.linked&&run.currents&&floor===8&&players>=6;
 if((relay||late||guided&&players>2||duo||finalFork)&&floor>=3){
  const first=lanes[0],known=doors(seed,floor,run.rules);
  // A second client sees the same volunteers before spending a scout.
  const helpers=routeAdvice(run,0).scouts;
  assert.deepEqual(helpers,routeAdvice(seen,1).scouts);
  assert.equal(new Set(helpers.filter(Number.isInteger)).size,helpers.filter(Number.isInteger).length);
  checks.assignments+=helpers.filter(Number.isInteger).length;
  assert.deepEqual(run.scouts[first],[1]);
  if(floor===3){
   // A stale click must not spend another player's second scout.
   await request(1,command({op:'scout',lane:first,seen:0}),409);
   assert.equal((await watch(1)).seats[1].clues,2);
  }
  if(floor<=8)for(const lane of [0,2]){
   if(run.scouts[lane]?.includes(1))continue;
   const volunteer=routeAdvice(run,0).scouts[lane];
   const scouter=volunteer===undefined?run.seats.find(s=>s.clues&&s.paths.includes(lane)):run.seats[volunteer];
   if(!scouter)continue;
   await act(scouter.seat,{op:'scout',lane,seen:0});checks.scouts++;
  }
  if(late&&players>=7&&floor===4){
   // Take two rooms here to force both late forks. The floor-three
   // suggestions can put any seat on the opposite wing, so a fixed
   // seat pattern cannot guarantee a connected path.
   const wing=known.find(d=>d.lane!==1&&run.scouts[d.lane]?.includes(1)&&d.kind==='battle');
   assert.ok(wing);
   const party=run.seats.filter(s=>s.paths.includes(wing.lane)).slice(0,3);
   assert.equal(party.length,3);
   lanes.fill(1);
   for(const s of party)lanes[s.seat]=wing.lane;
  }
  if(wide&&splitOptions(run)){
   const pending=structuredClone(run.seats);
   await act(1,{op:'propose',paths:3});checks.proposals++;
   assert.deepEqual((await watch(2)).proposal,{seat:1,paths:3});
   assert.deepEqual(run.seats,pending);
  }
  if(duo||finalFork||guided&&floor<=7||late&&([3,5,7].includes(floor)||players>=7&&floor===6)||relay&&floor<9){
   const plan=suggestions(run);
   if(!relay&&!duo)assert.ok(plan);
   assert.deepEqual(suggestions(await watch(1)),plan);
   if(plan)lanes.splice(0,lanes.length,...plan);
  }
  const seenFight=known.find(d=>run.scouts[d.lane]?.includes(1)&&lanes.includes(d.lane)&&d.kind!=='camp');
  const scout=seenFight&&run.seats.find(s=>s.clues&&s.paths.includes(seenFight.lane));
  if(scout){
   await act(scout.seat,{op:'scout',lane:seenFight.lane,seen:1});checks.surveys++;
   assert.deepEqual((await watch((scout.seat+1)%players)).scouts[seenFight.lane],[1,0,2]);checks.shared++;
  }
 }
 for(const s of run.seats)assert.ok(s.paths.includes(lanes[s.seat]),'No path on floor '+floor+' for seat '+s.seat);
 if(onTrail(run)){
  const group=doors(seed,floor,run.rules,true).find(d=>d.kind!=='camp'&&run.scouts[d.lane]?.includes(1)&&lanes.filter(l=>l===d.lane).length>=2);
  if(group){
   const lane=group.lane,[from,answer]=seats.filter(i=>lanes[i]===lane);
   await act(from,{op:'pick',lane});
   await act(from,{op:'call',open:true,lane});
   assert.equal((await watch(answer)).seats[from].calling,true);
   const stale=command({op:'pick',lane,answer:from});
   await act(answer,{op:'pick',lane,answer:from});
   assert.equal((await watch(from)).seats[from].calling,undefined);
   const third=seats.find(i=>i!==from&&i!==answer&&run.seats[i].paths.includes(lane));
   if(third!==undefined){
    const was=run.seats[third].lane;
    await request(third,stale,409);
    assert.equal((await watch(third)).seats[third].lane,was);
   }
   checks.calls++;
  }
 }
 const wear=run.seats.map(s=>s.fatigue?.[s.hero]??0);
 if(floor>=3)await exercisePack(lanes);
 if(floor<=2){
  for(const seat of seats)await act(seat,{op:'pick',lane:lanes[seat]});
  assert.deepEqual((await watch(0)).seats.map(s=>s.lane),lanes);
  if(floor===2){
   const perk=run.seats[0].perks[0];
   const friend=seats.find(s=>!run.seats[s].perks.includes(perk));
   if(friend!==undefined){
    for(const [from,to] of [[0,friend],[friend,0]]){
     await act(from,{op:'offer',to,perk});
     assert.ok((await watch(to)).offers.some(t=>t.to===to&&t.perk===perk));
     await act(to,{op:'take',from,perk});
     assert.ok(run.seats[to].perks.includes(perk)&&!run.seats[from].perks.includes(perk));checks.trades++;
    }
   }
  }
 }
 // Freeze the preview before the last lock banks any fatigue recovery.
 const draft={...run,seats:run.seats.map(s=>({...s,lane:lanes[s.seat]}))};
 for(const seat of seats){
  await act(seat,{op:'lock',lane:lanes[seat]});
  if(seat<players-1)assert.equal(run.phase,'map');
 }
 assert.equal(run.phase,'rooms');
 assert.equal(run.fronts.length,new Set(lanes).size);
 for(const front of run.fronts)for(const u of front.game?.units??[]){
  if(u.seat<0)continue;
  const party=front.seats.map(i=>draft.seats[i]);
  const view=entryHealth(draft,draft.seats[u.seat],u.hero,party);
  assert.deepEqual([u.hp,u.maxHp],[view.hp,view.max],'Actual HP must match the route preview');
 }
 if(late&&players===5&&[3,5,7].includes(floor)){
  const expected=floor===7&&run.foresight?0:2;
  assert.equal(splitBonus(run),expected);
  if(expected)checks.bonus++;
 }
 if((run.provisions||run.teamPlays&&run.linked)&&floor>=4&&floor<=7&&run.fronts.length===3){
  assert.equal(splitBonus(run),run.teamPlays?2:3);checks.bonus++;
 }
 if(relay)checks.restored+=run.seats.filter(s=>wear[s.seat]&&!s.fatigue?.[s.hero]).length;
 for(const seat of seats)assert.equal(frontOf(run,seat).door.lane,lanes[seat]);
}
async function round(lane){
 const front=run.fronts.find(f=>f.door.lane===lane),b=front.game;
 const plans=choose(b,'party');
 const active=front.seats.filter(s=>alive(b,s).length);
 const orders=s=>plans.filter(o=>alive(b,s).some(v=>v.id===o.unit));
 assert.ok(active.length&&b.round<=40,'Unresolved battle');
 const first=active[0],friend=active[1]??(first+1)%players;
 if(b.floor>2&&!checks.reads){
  const unknown=b.units.find(u=>u.seat<0&&u.hp>0&&!front.reports.some(o=>o.unit===u.id));
  const reader=unknown&&plans.find(o=>!issue(b,o,1));
  if(reader){
   const user=b.units.find(u=>u.id===reader.unit).seat;
   const target=unknown.id;
   await act(user,{op:'read',round:b.round,unit:reader.unit,target});
   const copy=frontOf(await watch((user+1)%players),user);
   assert.equal(copy.spent[reader.unit],b.units.find(u=>u.id===reader.unit).sign==='owl'&&!b.units.find(u=>u.id===reader.unit).signUsed?0:1);assert.ok(copy.reports.some(o=>o.unit===target));checks.reads++;
  }
 }
 if(b.round===1){
  const plan=seat=>({op:'plan',round:b.round,orders:orders(seat)});
  const writers=b.floor===2?active.slice(0,2):[first];
  if(writers.length>1){
   // Race two drafts and verify both persisted, whichever write won.
   const replies=await Promise.all(writers.map(async seat=>{
    const body=command(plan(seat));
    return {seat,move:body.command,result:await request(seat,body)};
   }));
   for(const {seat,move,result} of replies.sort((a,c)=>a.result.version-c.result.version)){
    accept(result,step(run,seat,move));
   }
   checks.concurrent++;
  }else await act(first,plan(first));
  const copy=frontOf(await watch(friend),first);
  assert.equal(copy.door.lane,lane);
  assert.deepEqual(copy.draft.map(o=>o.unit).sort(),writers.flatMap(orders).map(o=>o.unit).sort());
  if(!front.seats.includes(friend))checks.observed++;
  checks.plans++;
 }
 const ready=seat=>({op:'ready',round:b.round,orders:orders(seat)});
 for(const seat of active){
  await act(seat,ready(seat));
  if(seat!==active.at(-1)){
   const pending=frontOf(run,seat);
   assert.equal(pending.game.round,b.round);assert.ok(pending.ready.includes(seat));
   if(!checks.locks){
    await request(seat,command(ready(seat)),409);
    assert.ok(frontOf(await watch(friend),seat).ready.includes(seat));checks.locks++;
   }
  }
 }
 const next=frontOf(run,first);
 if(onTrail(run)){
  const expected=structuredClone(front.plays);
  assert.ok(expected);
  recordPlays(expected,teamPlays(b,next.replay.events));
  assert.deepEqual(next.plays,expected);
  if(expected.length>front.plays.length){
   checks.plays+=expected.length-front.plays.length;
   assert.deepEqual(frontOf(await watch(friend),first).plays,expected);
   checks.witnessed++;
  }
 }else assert.equal(next.plays,undefined);
 if(next.replay.events.some(e=>e.kind==='rally')){
  assert.ok(b.rally&&!b.rally.spent&&next.game.rally.spent);
  assert.equal(next.replay.events.filter(e=>e.kind==='rally').length,1);
  checks.saves++;
 }
 checks.echoes+=next.replay.events.filter(e=>e.kind==='echo').length;
 checks.blends+=next.replay.orders.filter(o=>o.echo).length;
 assert.equal(next.game.round,b.round+1);assert.equal(next.replay.before.round,b.round);
 assert.deepEqual(next.ready,[]);assert.deepEqual(next.draft,[]);assert.deepEqual(next.spent,{});
 if(!next.game.winner&&b.round===1){
  await request(first,command(ready(first)),409);
  const witness=run.fronts.length>1?seats.find(s=>!front.seats.includes(s)):friend;
  assert.equal(frontOf(await watch(witness),first).game.round,b.round+1);
  if(!front.seats.includes(witness))checks.observed++;
 }
}

for(let floor=1;floor<=(smoke?3:9);floor++){
 await travel(floor);
 const entry={floor,rooms:run.fronts.map(f=>f.door.id),claims:[],assists:[]};
 if(floor>=8)for(const front of run.fronts){
  for(const u of front.game?.units??[]){
   if(u.seat<0)continue;
   const who=run.seats[u.seat];
   (entry.health??=[]).push({seat:u.seat,hp:u.hp,max:u.maxHp,support:finalSupport(run,who,u.hero)});
  }
 }
 for(const front of run.fronts)if(front.game){
  const earned=bringsRally(run,front.seats.map(i=>run.seats[i]));
  assert.equal(front.game.rally?.from==='reunion',earned);
  if(earned)checks.met++;
 }
 log.push(entry);
 checks.reunions+=run.fronts.filter(f=>f.game?.reunion).length;
 // Resolve one turn per occupied room, including early prizes. A completed
 // room must be able to watch the others without leaving its floor.
 const remaining=new Set(seats);
 let lastFronts=run.fronts;
 while(run.phase==='rooms'&&run.floor===floor){
  for(const from of run.fronts){
   // A previous sender may already have helped a room in this loop.
   const source=frontOf(run,from.seats[0]);
   const help=rescueTarget(run,source);
   if(!help)continue;
   const {f:dest,u:target}=help;
   const m={op:'aid',door:dest.door.id,target:target.id,round:dest.game.round};
   await act(from.seats[0],m);
   const other=frontOf(await watch(target.seat),target.seat);
   assert.ok(other.game.aid.some(a=>a.unit===target.id&&a.from===from.seats[0]));
   entry.assists.push({from:source.door.lane,to:dest.door.lane,round:m.round,early:!canClaim(source),rally:help.rally,keep:help.keep});
   if(!canClaim(source))checks.early++;
   if(help.rally){
    assert.deepEqual(other.game.rally,{from:from.seats[0]});
    checks.lent++;
   }
   if(!checks.shields||help.rally&&checks.lent===1)await request(from.seats.at(-1),command(m),409);
   checks.shields++;
  }
  lastFronts=run.fronts;
  const claims=Array.from(remaining).filter(s=>{
   const f=frontOf(run,s);
   return !f.game||f.game.winner==='party';
  });
  for(const seat of claims){
   const list=rewards(run,run.seats[seat]);
   assert.equal(list.length,3);
   const p=list.find(v=>seat%2?v.kind==='spell':v.kind!=='spell')??list[0];
   const before=run.seats[seat].kit;
   await act(seat,{op:'prize',id:p.id});
   if(p.kind==='spell'){
    assert.deepEqual(run.seats[seat].kit,[...before,p.value]);
    checks.forms++;
   }
   remaining.delete(seat);entry.claims.push(p.value);checks.claims++;
   if(remaining.size){
    assert.equal(run.floor,floor);assert.equal(run.seats[seat].claimed,p.name);
    if(run.fronts.length>1){
     const other=run.fronts.find(f=>f.game&&!f.game.winner&&!f.seats.includes(seat));
     if(other){assert.ok(frontOf(await watch(seat),other.seats[0]).game);checks.observed++;}
    }
   }
  }
  if(run.floor!==floor)break;
  const lanes=run.fronts.filter(f=>f.game&&!f.game.winner).map(f=>f.door.lane);
  assert.ok(lanes.length,'No unfinished room can advance.');
  for(const lane of lanes){
   await round(lane);
   if(run.phase!=='rooms')break;
  }
 }
 entry.results=(run.floor===floor?run.fronts:lastFronts).map(f=>({lane:f.door.lane,seats:f.seats.length,
  status:f.game?.winner??(f.game?'active':'camp'),rally:f.game?.rally?.spent?'used':f.game?.rally?'ready':'none'}));
 entry.totalTurns=run.rounds;
 if(run.phase==='lost'||run.phase==='won')break;
 assert.equal(remaining.size,0);assert.equal(run.floor,floor+1);
}
for(const seat of seats)await watch(seat);
if(run.phase!=='lost'){
 assert.equal(run.phase,smoke?'map':'won');
 assert.ok(checks.locks&&checks.plans&&checks.scouts&&checks.claims&&checks.concurrent);
 assert.ok(checks.equips&&checks.weaponGifts);
 if(split)assert.ok(checks.observed&&checks.shields&&checks.reunions);
 if(relay||guided&&players>2||late)assert.ok(checks.surveys&&checks.surveys===checks.shared);
}
console.log(JSON.stringify({players,seed,split,smoke,outcome:run.phase==='map'?'smoke':run.phase,
 floor:run.floor,rounds:run.rounds,version,checks,log,ms:Date.now()-started}));
