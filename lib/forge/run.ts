import type {Battle,Beat,Door,Element,Hex,Order,Squad,Prize,Sign} from './model.ts';
import {heroes,spells,options,isGift,type SummitGift} from './content.ts';
import {isSign,repertoire,scoutPrice} from './schools.ts';
import {battle,doors,prizes,face,cache} from './world.ts';
import {carrying,disarm,isWeapon,storeWeapon,wielder,type WeaponId} from './weapons.ts';
import {issue,resolve} from './engine.ts';
import {readyOrders} from './planning.ts';
import {sentryOrders} from './encounters.ts';
import {choose} from './ai.ts';
import {arrive,echoChoices,travel,departureStrain,bankRally} from './journey.ts';
import {onTrail,recordPlays,teamPlays,type TeamPlay} from './team-plays.ts';
import {travelMinimum} from './travel-health.ts';
import {canLock,rendezvous,splitOptions} from './crossing.ts';

export type Seat=Squad & {
 name:string; paths:number[]; lane?:number; locked:boolean; clues:number;
 claimed?:string; retired?:boolean; reserves:Record<string,string[]>; routes:number[];
 saved?:{floor:number;lane:number}[];
 reserveReady?:true;travelMin?:number;calling?:true;
 borrow?:Element;wounds?:Record<string,number>;fatigue?:Record<string,number>;reunions?:number;shields?:number;
};
type FreeRead={unit:string;target:string};
export type Replay={freeReads?:FreeRead[];before:Battle;events:Beat[];orders:Order[]};
export type Front={
 plays?:TeamPlay[];
 surveyReport?:string;followUp?:true;
 strain?:number;freeReads?:FreeRead[];
 door:Door; seats:number[]; game?:Battle; replay?:Replay; draft:Order[];
 warning?:{fighter:string;rival:string;round:number};
 ready:number[]; spent:Record<string,number>; reports:Order[];sent?:{by:number;to:string};
 found?:{seat:number;weapon:WeaponId;hero?:string;field:boolean};
};
type Trade={from:number;to:number;perk:string};
export type Deal={from:number;to:number;weapon:WeaponId;want?:WeaponId};
export type Run={
 teamPlays?:true;
 provisions?:true;
 rescues?:true;
 foresight?:true;
 currents?:true;
 teamwork?:true;
 surges?:true;partners?:true;tides?:true;craft?:true;cleanFloors?:number[];rules?:2; pairs?:true; rings?:true;bonds?:true; trail?:true;guided?:true;relay?:true;fatigue?:true; endurance?:true; falls?:number;
 firstFall?:{floor:number;hero:string};
 format:'forge-1';seed:string;floor:number;phase:'lobby'|'map'|'rooms'|'won'|'lost';
 host?:number;linked?:boolean;proposal?:{seat:number;paths:2|3};
 seats:Seat[];fronts:Front[];scouts:Record<number,number[]>;rounds:number;offers:Trade[];deals?:Deal[];
};
export type Build={gift?:SummitGift;name:string;hero:string}&({sign:Sign;kit?:never}|{sign?:never;kit:string[]});
export type Move=
 | {op:'mode';linked:boolean}
 | {op:'champion';hero:string;sign:Sign}
 | {op:'sign';sign:Sign}
 | {op:'aid';door:string;target:string;round:number}
 | {op:'start'|'switch'|'leave'|'cancel'|'withdraw'}
 | {op:'unlock';round?:number}
 | {op:'borrow';element:Element;lane:number}
 | {op:'propose';paths:2|3}
 | {op:'call';lane:number;open:boolean}
 | {op:'pick';lane:number;answer?:number}
 | {op:'scout';lane:number;seen?:number}
 | {op:'offer';perk:string;to:number}
 | {op:'equip';hero:string;weapon:WeaponId|null}
 | {op:'deal';to:number;weapon:WeaponId;want?:WeaponId}
 | {op:'accept'|'pass';from:number;weapon:WeaponId;want?:WeaponId}
 | {op:'take'|'decline';from:number;perk:string}
 | {op:'lock';lane:number}
 | {op:'read';unit:string;target:string;round:number}
 | {op:'plan'|'ready';round:number;orders:Order[]}
 | {op:'prize';id:string;slot?:number;saved?:number};
export type Command=Move&{floor:number};

export class Invalid extends Error{}
export function check(value:unknown,message='That choice is no longer available.'):asserts value{
 if(!value)throw new Invalid(message);
}
const has=(record:object,id:string)=>typeof id==='string'&&Object.hasOwn(record,id);
export function playableKit(hero:string,kit:string[]){
 if(!has(heroes,hero)||!Array.isArray(kit)||kit.length!==4||new Set(kit).size!==4)return false;
 const pool=options(hero);
 if(!kit.every(id=>typeof id==='string'&&pool.includes(id)))return false;
 return spells[kit[0]].damage>0&&spells[kit[0]].range>0&&!spells[kit[0]].effect?.includes('wall');
}
function member(input:Build,seat:number):Seat{
 check(input&&has(heroes,input.hero),'Choose a champion.');
 const modern=input.sign!==undefined;
 if(modern)check(isSign(input.sign)&&input.kit===undefined,'Choose one sign.');
 else check(playableKit(input.hero,input.kit),'Choose a valid spellbook.');
 const title=typeof input.name==='string'?input.name.trim():'';
 check(title.length<=16&&!/[<>\u0000-\u001f]/.test(title),'Use a name of up to 16 characters.');
 return {seat,...(modern&&isGift(input.gift)?{gift:input.gift}:{}),name:title||heroes[input.hero].name,hero:input.hero,kit:modern?repertoire(input.hero):[...input.kit],...(modern?{sign:input.sign}:{}),allies:[],perks:[],
  reserves:{},paths:[0,1,2],routes:[],clues:1,locked:false};
}
export function begin(seed:string,build:Build,lobby=false):Run{
 check(typeof seed==='string'&&/^[A-Z0-9-]{1,14}$/.test(seed),'Use a 1–14 character seed with letters or numbers.');
 const leader=member(build,0);
 if(leader.sign)leader.rules=2;
 return {...(leader.rules?{rules:leader.rules,foresight:true as const,currents:true as const,surges:true as const,partners:true as const,tides:true as const,craft:true as const,pairs:true as const,rings:true as const,bonds:true as const,...(lobby?{teamPlays:true as const,provisions:true as const,rescues:true as const,teamwork:true as const,trail:true as const,guided:true as const,relay:true as const}:{})}:{}),format:'forge-1',seed,floor:1,phase:lobby?'lobby':'map',linked:lobby,seats:[leader],fronts:[],scouts:{},rounds:0,offers:[]};
}
export function enroll(run:Run,build:Build):Run{
 check(run.phase==='lobby','The climb has started.');
 const vacancy=run.seats.find(s=>s.retired);
 const index=vacancy?.seat??run.seats.length;
 check(index<8,'All eight places are taken.');
 const seats=run.seats.slice();
 const newcomer=member(build,index);
 if(run.seats[0].sign)check(newcomer.sign,'Refresh your game before joining this party.');
 else if(newcomer.sign){
  // A pre-update lobby keeps its original rules until that climb ends.
  delete newcomer.sign;newcomer.kit=[...heroes[newcomer.hero].kit];
 }
 if(run.rules)newcomer.rules=run.rules;
 seats[index]=newcomer;
 return {...run,seats};
}
export function chart(run:Run){
 const completed=Array.from({length:run.floor-1},(_,i)=>new Set(run.seats.flatMap(s=>s.routes[i]===undefined?[]:[s.routes[i]])));
 return {completed,extra:completed.reduce((n,lanes)=>n+Math.max(0,lanes.size-1),0)};
}
export const frontOf=(run:Run,seat:number)=>run.fronts.find(f=>f.seats.includes(seat));
// One rescue per path, even if several people try to send it at once.
// A camp can still send a shield, but cannot unlock early aid in a lone battle.
export const separateFights=(r:Run)=>!!(r.relay&&r.floor>=3||r.rescues&&r.floor>=4)&&r.fronts.filter(f=>f.game).length>1;
export const healingAid=(r:Run)=>!!r.trail&&(r.fronts.length===3||separateFights(r));
function aidFor(r:Run,from:number,unit:string){
 return {unit,from,...(healingAid(r)?{heal:true as const}:{}),...(r.teamwork?{reserve:true as const}:{})};
}
// The shield belongs to one target. The Rally belongs to the whole room.
// A resting camp can still send a shield, but cannot earn a rescue.
export function lendsRally(r:Run,from:Front,game:Battle){
 return !!(r.rescues&&r.floor>=4&&from.game&&from.game!==game&&!game.rally);
}
function withAid(r:Run,from:Front,seat:number,b:Battle,unit:string):Battle{
 const next={...b,aid:[...b.aid??[],aidFor(r,seat,unit)]};
 if(lendsRally(r,from,b))next.rally={from:seat};
 return next;
}
export function canAssist(r:Run,f:Front){
 return !f.sent&&(canClaim(f)||separateFights(r)&&!!f.game?.units.some(u=>u.seat<0&&!u.hp));
}
export function rescueTarget(r:Run,from:Front){
 if(!canAssist(r,from))return;
 // Forecast only the same orders a spectator can see. A shield that
 // actually changes a knockout takes priority over topping up a survivor.
 return r.fronts.flatMap(f=>{
  const b=f.game;
  if(f.door.id===from.door.id||!b||b.winner)return [];
  const orders=[...f.draft,...f.reports];
  const outcome=resolve(b,orders),after=outcome.battle;
  const needsRally=outcome.events.find(e=>e.kind==='rally')?.target;
  const hp=(game:Battle,id:string)=>game.units.find(v=>v.id===id)?.hp??0;
  return b.units.filter(u=>u.hp>0&&u.seat>=0&&!b.aid?.some(a=>a.unit===u.id)).map(u=>{
   const projected=hp(after,u.id);
   let saved=0,keep=false;
   if(!projected||needsRally===u.id){
    const covered=resolve(withAid(r,from,from.seats[0],b,u.id),orders).battle;
    if(!projected)saved=hp(covered,u.id);
    else keep=!!covered.rally&&!covered.rally.spent&&hp(covered,u.id)>0;
   }
   // When nobody faces a knockout, prefer a known incoming hit. At
   // equal exposure, protect the most outnumbered group before topping up.
   const incoming=r.teamwork?Math.max(0,u.hp-projected):0;
   const pressure=r.teamwork?b.units.reduce((n,x)=>n+(x.hp?(x.seat<0?1:-1):0),0):0;
   const rally=lendsRally(r,from,b);
   // Save a life, then preserve an existing Rally. When both rooms are
   // safe, cover the exposed team before topping up an ally at full HP.
   const priority=!r.rescues||r.floor<4?0:
    keep?4:projected<=u.maxHp/2?3:rally&&pressure>0?2:rally?1:0;
   return {f,u,projected,saved,incoming,pressure,rally,keep,priority};
  });
 }).sort((a,b)=>Number(!!b.saved)-Number(!!a.saved)||Number(!a.projected)-Number(!b.projected)||
   b.priority-a.priority||a.projected-b.projected||b.incoming-a.incoming||b.pressure-a.pressure||a.u.hp-b.u.hp||b.u.maxHp-a.u.maxHp)[0];
}
export const liveSeats=(run:Run)=>run.seats.filter(s=>!s.retired);
export const alive=(b:Battle,seat:number)=>b.units.filter(u=>u.seat===seat&&u.hp>0);
export function canClaim(f:Front){return !f.game||f.game.winner==='party'}
// Recreate each earned choice in order, just as if the owner had selected
// the previous one in time. This avoids duplicate spells or perks after a
// multi-floor absence. Never change a squad in the middle of its fight.
export function savedReward(r:Run,s:Seat){
 const oldest=s.saved?.[0];
 if(!oldest||s.retired||r.phase!=='map'&&!(r.phase==='rooms'&&canClaim(frontOf(r,s.seat)!)))return;
 return doors(r.seed,oldest.floor,r.rules,!!r.tides).find(d=>d.lane===oldest.lane);
}
export const rewards=(r:Run,s:Seat)=>prizes(r.seed,savedReward(r,s)??frontOf(r,s.seat)!.door,s,!!r.tides);
const possible=(r:Run,s:Seat,lane:number)=>s.paths.includes(lane)&&doors(r.seed,r.floor,r.rules,!!r.tides).some(d=>d.lane===lane);
export function facts(d:Door):string[]{
 const foes=d.enemies.map(id=>face(id).name).join(' · ');
 return [d.title,d.kind==='camp'?'Rest · choose a reward':(d.kind==='elite'?'Elite · ':d.kind==='boss'?'Final battle · ':'Rivals · ')+foes,d.hint];
}
// The first two floors keep the single-clue lesson. Once the party recruits,
// a scout answers "who is here?" and a second scout reads the battlefield.
export const sharedScouting=(r:Run)=>!!r.guided&&r.floor>=3;
export function scoutSteps(r:Run,d:Door){
 const seen=r.scouts[d.lane]??[];
 if(!sharedScouting(r))return 3-seen.length;
 if(!seen.includes(1))return 2;
 return d.kind==='camp'||seen.includes(2)?0:1;
}
export function surveyed(r:Run,lane:number){
 return sharedScouting(r)&&!!r.scouts[lane]?.includes(2);
}
// Whether a survey can reveal an order on the first turn. If all
// are already known, new parties bank the information until turn two.
export function surveyGain(r:Run,d:Door){
 if(!sharedScouting(r)||!r.scouts[d.lane]?.includes(1)||d.kind==='camp')return false;
 const free=(d.form==='crown'?2:r.rings&&d.floor===3?1:0)+Math.max(0,(chart(r).completed.at(-1)?.size??1)-1);
 return free<d.enemies.length;
}
function inspect(r:Run,s:Seat,lane:number){
 check(s.clues>0&&possible(r,s,lane),'No scout available here.');
 const clues=r.scouts[lane]??=[];
 if(sharedScouting(r)){
  const door=doors(r.seed,r.floor,r.rules,!!r.tides).find(d=>d.lane===lane)!;
  check(scoutSteps(r,door)>0,'This room is fully scouted.');
  if(!clues.includes(1))clues.push(1);
  else clues.push(0,2);
  s.clues--;return;
 }
 const list=[0,1,2].filter(i=>!clues.includes(i));
 check(list.length,'This room is fully scouted.');
 const salt=[...r.seed].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,73*r.floor+lane*11+s.seat);
 clues.push(list[salt%list.length]);s.clues--;
}
export function canRetune(r:Run,s:Seat){
 return !!s.sign&&!s.locked&&r.phase==='map'&&r.floor>1&&doors(r.seed,r.floor-1,r.rules).some(d=>d.lane===s.routes.at(-1)&&d.kind==='camp');
}
// Prepare the actual arrival without changing the saved party. The same
// projector is safe to use while a route is still being decided.
export function openingBattle(r:Run,door:Door,team:Seat[]){
 const game=battle(r.seed,door,team,!!r.rings,!!r.partners);
 if(r.pairs)game.pairs=true;
 if(r.foresight)game.rolls=true;
 if(r.currents&&game.floor>=4)game.currents=true;
 if(r.surges&&game.floor>=2)game.surges=true;
 if(r.craft&&game.floor>=3)game.craft=true;
 if(r.bonds&&game.floor>=3)game.protect=true;
 if(rendezvous(team))game.reunion=true;
 if(r.trail||r.foresight&&!r.linked)arrive(r,game,team);
 return game;
}
// A call belongs to a visible fight and one real player. Nobody is
// reassigned until a volunteer actually picks it. A race to answer the
// same call cannot accidentally draw two players off their paths.
export function canCall(r:Run,s:Seat,lane:number){
 if(!r.teamPlays||r.phase!=='map'||r.floor<3||r.floor>8||s.retired||s.locked||
    s.lane!==lane||!r.scouts[lane]?.includes(1)||!canLock(r,s.seat,lane))return false;
 if(!doors(r.seed,r.floor,r.rules,!!r.tides).some(d=>d.lane===lane&&d.kind!=='camp'))return false;
 const team=liveSeats(r);
 return !team.some(a=>a.lane===lane&&a.calling)&&team.some(a=>!a.locked&&a.lane!==lane&&canLock(r,a.seat,lane));
}
function launch(r:Run){
 const active=liveSeats(r);
 if(!active.length||!active.every(s=>s.locked))return;
 r.phase='rooms';r.offers=[];delete r.deals;delete r.proposal;
 for(const a of active)delete a.calling;
 r.fronts=doors(r.seed,r.floor,r.rules,!!r.tides).flatMap(door=>{
  const team=active.filter(s=>s.lane===door.lane);
  if(!team.length)return [];
  const game=door.kind==='camp'?undefined:openingBattle(r,door,team);
  if(game&&r.trail){
   bankRally(r,team);
   for(const u of game.units)if(u.seat>=0&&u.echo){
    const s=r.seats[u.seat];s.reunions=(s.reunions??0)+1;
   }
  }
  // Splitting on the preceding floor supplies one opening report for
  // every extra path. No door's enemies or rewards change with attendance.
  const bonus=Math.max(0,(chart(r).completed.at(-1)?.size??1)-1);
  const survey=surveyed(r,door.lane);
  const extra=bonus+Number(survey);
  const reports=game?sentryOrders(game):[];
  const front:Front={door,seats:team.map(s=>s.seat),game,ready:[],draft:[],reports,spent:{}};
  if(game&&onTrail(r))front.plays=[];
  if(game&&r.floor>2&&extra>0){
   const hidden=choose(game,'foes').filter(o=>!reports.some(k=>k.unit===o.unit));
   reports.push(...hidden.slice(0,extra));
   if(r.teamwork&&survey){
    if(hidden[bonus])front.surveyReport=hidden[bonus].unit;
    else front.followUp=true;
   }
  }
  return [front];
 });
 for(const f of r.fronts)if(!f.game)salvage(r,f);
}
// A single loose weapon is shared by this room. Walking to it wins first
// choice and immediate use. Otherwise it goes to the least-equipped seat
// after victory. No race between ready clicks or prize claims.
function salvage(r:Run,f:Front){
 if(f.found||r.floor>=9)return;
 const w=cache(r.seed,f.door);if(!w)return;
 const order=(x:number)=>(x+r.floor)%r.seats.length;
 const candidates=f.seats.map(i=>r.seats[i]).filter(s=>!s.retired&&!carrying(s,w))
  .sort((a,b)=>(a.weapons?.length??0)-(b.weapons?.length??0)||order(a.seat)-order(b.seat));
 const s=candidates[0];if(!s)return;
 const recipient=[s.hero,...s.allies].find(id=>!s.hands?.[id]);
 storeWeapon(s,w,recipient);
 f.found={seat:s.seat,weapon:w,field:false,...(recipient?{hero:recipient}:{})};
 if(f.game)delete f.game.find;
}
function claim(s:Seat,p:Prize,slot?:number){
 if(p.kind==='hero'){
  check(has(heroes,p.value)&&s.hero!==p.value);
  s.allies=[p.value];s.reserves={[p.value]:s.sign?repertoire(p.value):[...heroes[p.value].kit]};
  const spare=s.weapons?.find(w=>!wielder(s,w));
  if(spare)(s.hands??={})[p.value]=spare;
 }else if(p.kind==='spell'&&s.sign){
  check(slot===undefined&&!s.kit.includes(p.value)&&has(spells,p.value),'Choose a new form.');
  s.kit.push(p.value);
 }else if(p.kind==='spell'){
  check(slot!==undefined&&Number.isInteger(slot)&&slot>=0&&slot<4,'Choose a spell to replace.');
  check(!s.kit.includes(p.value)&&has(spells,p.value),'Choose a different spell.');
  s.kit[slot]=p.value;
  check(s.kit.some(k=>spells[k].damage>0&&!spells[k].effect?.includes('wall')),'Keep one attack in your kit.');
 }else if(p.kind==='perk'&&!s.perks.includes(p.value))s.perks.push(p.value);
 s.claimed=p.name;
}
function advance(r:Run){
 if(!liveSeats(r).every(s=>s.claimed))return;
 // Everyone must bring their whole deployed squad home. Check the actual
 // fights before throwing away the boards, never an announced route.
 if(r.craft&&r.bonds&&r.fronts.length===3&&r.fronts.every(f=>
  f.game?.winner==='party'&&f.game.units.every(u=>u.seat<0||u.hp>0))){
  (r.cleanFloors??=[]).push(r.floor);
 }
 for(const s of liveSeats(r)){
  const front=frontOf(r,s.seat)!,d=front.door;
  if(r.endurance)travel(s,front.game,front.strain,r.fatigue,r.partners,front.plays);
  // Use the finished battle, not today's roster. A newly recruited or
  // belatedly claimed companion did not fight on the preceding floor.
  if(r.currents&&r.trail&&front.game?.units.some(u=>u.seat===s.seat&&u.id==='a'+s.seat))s.reserveReady=true;
  else delete s.reserveReady;
  s.routes.push(d.lane);s.paths=[...d.paths];
  delete s.lane;delete s.borrow;delete s.claimed;s.locked=false;s.clues=1+s.allies.length;
 }
 r.floor++;r.phase='map';r.scouts={};r.fronts=[];
}
// Only the room server can defer a decision for an absent player.
export function saveReward(previous:Run,seat:number){
 const r=structuredClone(previous),s=r.seats[seat],f=frontOf(r,seat);
 check(r.phase==='rooms'&&r.floor<9&&s&&!s.retired&&!s.claimed&&f&&canClaim(f));
 (s.saved??=[]).push({floor:r.floor,lane:f.door.lane});
 s.claimed='Reward saved';
 advance(r);return r;
}
export function intents(b:Battle){return orderHints(choose(b,'foes'))}
export function orderHints(orders:Order[]){
 return orders.map(o=>({unit:o.unit,move:!!o.move,action:o.action||'wait',element:o.spell?spells[o.spell]?.element:undefined}));
}
export const knownOrders=(f:Front)=>f.game&&f.game.floor<=2?choose(f.game,'foes'):f.reports;
function cleanPoint(x:Hex):Hex{
 check(x&&Number.isInteger(x.q)&&Number.isInteger(x.r)&&Math.abs(x.q)<=50&&Math.abs(x.r)<=50);
 return {q:x.q,r:x.r};
}
function verify(b:Battle,s:Seat,orders:Order[],spent:Front['spent']){
 check(Array.isArray(orders)&&orders.length<=2);
 const seen=new Set<string>();
 return orders.map(o=>{
  check(o&&typeof o.unit==='string'&&!seen.has(o.unit)&&alive(b,s.seat).some(u=>u.id===o.unit),'You can only plan for your own fighters.');
  seen.add(o.unit);
  const a:Order={unit:o.unit};
  if(o.move)a.move=cleanPoint(o.move);
  if(o.guard===true)a.guard=true;
  if(o.protect!==undefined){check(typeof o.protect==='string');a.protect=o.protect}
  if(o.echo!==undefined){check(typeof o.echo==='boolean');if(o.echo)a.echo=true}
  if(o.action){
   check(['cast','guard','strike'].includes(o.action));a.action=o.action;
   if(a.action==='cast'){
    check(o.spell&&has(spells,o.spell));a.spell=o.spell;if(o.via)a.via=cleanPoint(o.via);
   }
   if(a.action!=='guard'){check(o.aim,'Choose a target.');a.aim=cleanPoint(o.aim)}
  }
  check(!a.via||b.floor>1,'Bend opens on floor two.');
  const problem=issue(b,a,spent[o.unit]??0);
  check(!problem,problem);
  return a;
 });
}
// First narrow escape per fight. The assailant exposes their next order.
// Use connected hits only. Ground, self-damage, overkill, an eliminated
// attacker and an order already public never spend the warning.
export function warnOfRival(f:Front){
 const b=f.game,previous=f.replay;
 if(!b?.protect||b.winner||f.warning||!previous)return;
 const hurt=b.units.filter(u=>u.seat>=0&&u.hp>0&&u.hp*2<=u.maxHp&&
  previous.before.units.some(v=>v.id===u.id&&v.hp>u.hp)).sort((a,z)=>a.hp-z.hp||a.id.localeCompare(z.id));
 for(const u of hurt){
  const strike=previous.events.filter(e=>e.kind==='hit'&&e.target===u.id&&e.actor&&
   b.units.some(a=>a.id===e.actor&&a.seat<0&&a.hp)&&!f.reports.some(o=>o.unit===e.actor))
   .sort((a,z)=>(z.amount??0)-(a.amount??0))[0];
  if(!strike)continue;
  const report=choose(b,'foes').find(o=>o.unit===strike.actor);
  if(!report)continue;
  f.reports.push(report);
  f.warning={fighter:u.id,rival:report.unit,round:b.round};
  return;
 }
}
function advanceTurn(r:Run,f:Front){
 const b=f.game!;
 if(b.winner||f.seats.some(x=>!r.seats[x].retired&&alive(b,x).length&&!f.ready.includes(x)))return;
 const allies=f.seats.some(x=>r.seats[x].retired)?choose(b,'party').filter(o=>r.seats[b.units.find(u=>u.id===o.unit)!.seat]?.retired):[];
 const all=[...f.draft,...allies,...choose(b,'foes')];
 const {battle:next,events}=resolve(b,all);
 if(f.plays)recordPlays(f.plays,teamPlays(b,events));
 if(r.endurance)f.strain=departureStrain(r,f.strain??0,b,events);
 // The clean-climb goal is a record only. It never changes an encounter,
 // a reward, or whether the party can continue.
 if(r.endurance||r.partners){
  const fallen=next.units.filter(u=>u.seat>=0&&!u.hp&&b.units.some(v=>v.id===u.id&&v.hp>0));
  if(r.partners&&fallen.length&&!r.firstFall)r.firstFall={floor:b.floor,hero:fallen[0].hero};
  r.falls=(r.falls??0)+fallen.length;
 }
 f.replay={before:b,events,orders:all,...(f.freeReads?{freeReads:f.freeReads}:{})};delete f.freeReads;
 f.game=next;f.ready=[];f.spent={};f.draft=[];f.reports=next.winner?[]:sentryOrders(next);r.rounds++;
 warnOfRival(f);
 // A survey should always be useful, even if the opening is already
 // public. Read the next board only after the simultaneous turn resolves.
 delete f.surveyReport;
 if(f.followUp){
  delete f.followUp;
  if(!next.winner){
   const report=choose(next,'foes').find(o=>!f.reports.some(k=>k.unit===o.unit));
   if(report){f.reports.push(report);f.surveyReport=report.unit}
  }
 }
 const pickup=events.find(e=>e.kind==='pickup');
 if(pickup&&b.find){
  const actor=next.units.find(a=>a.id===pickup.actor)!;
  const s=r.seats[actor.seat],weapon=b.find.weapon;
  storeWeapon(s,weapon,actor.hero);
  f.found={seat:s.seat,weapon,field:true,...(actor.weapon===weapon?{hero:actor.hero}:{})};
 }
 if(next.winner==='party')salvage(r,f);
 if(next.winner==='foes')r.phase='lost';
 if(r.floor===9&&r.fronts.every(canClaim))r.phase='won';
 // Retired players hand their champion to the AI. If the last human in
 // this fight fell, nobody can send another ready. Dusk bounds the tail.
 if(!next.winner&&!f.seats.some(x=>!r.seats[x].retired&&alive(next,x).length))advanceTurn(r,f);
}
export function together(s:Seat,t:Seat){
 return !s.retired&&!t.retired&&!s.locked&&!t.locked&&s.seat!==t.seat&&
  (s.lane!==undefined&&s.lane===t.lane||!!s.routes.length&&s.routes.at(-1)===t.routes.at(-1));
}
function exchange(r:Run,s:Seat,m:Extract<Move,{op:'deal'|'accept'|'pass'}>){
 const {weapon,want}=m;
 const from=m.op==='deal'?s:r.seats[m.from],to=m.op==='deal'?r.seats[m.to]:s;
 check(Number.isInteger(m.op==='deal'?m.to:m.from)&&from&&to&&together(from,to),'Join the same route first.');
 check(isWeapon(weapon)&&(want===undefined||isWeapon(want)),'Unknown weapon.');
 const deals=r.deals??=[];
 const offer=deals.find(d=>d.to===to.seat&&d.from===from.seat&&d.weapon===weapon&&d.want===want);
 if(m.op==='pass'){check(offer);r.deals=deals.filter(d=>d!==offer);return}
 check(carrying(from,weapon)&&!carrying(to,weapon)&&(!want||carrying(to,want)&&!carrying(from,want)),'That equipment has changed.');
 if(m.op==='deal'){
  check(!deals.some(d=>[from.seat,to.seat].some(i=>d.from===i||d.to===i)),'Finish the pending trade first.');
  deals.push({from:from.seat,to:to.seat,weapon,...(want?{want}:{})});return;
 }
 check(m.op==='accept'&&offer,'That offer is no longer available.');
 const remove=(x:Seat,w:WeaponId)=>{
  const held=wielder(x,w);disarm(x,w);x.weapons=x.weapons!.filter(k=>k!==w);return held;
 };
 const a=remove(from,weapon),b=want?remove(to,want):undefined;
 storeWeapon(to,weapon,b??[to.hero,...to.allies].find(id=>!to.hands?.[id]));
 if(want)storeWeapon(from,want,a??[from.hero,...from.allies].find(id=>!from.hands?.[id]));
 r.deals=deals.filter(d=>d!==offer);
}
function trade(r:Run,s:Seat,m:Move){
 const active=(x:number)=>r.seats[x]&&!r.seats[x].retired&&!r.seats[x].locked;
 if(m.op==='cancel'){r.offers=r.offers.filter(o=>o.from!==s.seat);return}
 if(m.op==='withdraw'){
  const deals=r.deals;
  check(deals&&deals.some(o=>o.from===s.seat),'This offer is closed.');
  r.deals=deals.filter(o=>o.from!==s.seat);return
 }
 if(m.op==='offer'){
  check(Number.isInteger(m.to)&&active(m.to)&&m.to!==s.seat&&s.perks.includes(m.perk));
  const other=r.seats[m.to];
  check(!other.perks.includes(m.perk)&&((s.lane!==undefined&&s.lane===other.lane)||
   (s.routes.length&&s.routes.at(-1)===other.routes.at(-1))),'Choose a teammate on the same route.');
  r.offers=r.offers.filter(o=>o.from!==s.seat);
  r.offers.push({from:s.seat,to:m.to,perk:m.perk});
 }else if(m.op==='take'||m.op==='decline'){
  const offer=r.offers.find(o=>o.from===m.from&&o.to===s.seat&&o.perk===m.perk);
  if(m.op==='decline'){check(offer);r.offers=r.offers.filter(o=>o!==offer);return}
  check(offer&&active(offer.from)&&!s.perks.includes(m.perk));
  const other=r.seats[offer.from];check(other.perks.includes(m.perk));
  other.perks=other.perks.filter(k=>k!==m.perk);s.perks.push(m.perk);
  r.offers=r.offers.filter(o=>o.to!==s.seat||o.perk!==m.perk);
 }else check(false);
}
// The same transition function handles offline saves and online commands.
// Failed transitions never mutate the caller. Floors and rounds are explicit
// so a packet from the previous exchange cannot lock the next one.
export function step(previous:Run,seat:number,m:Command):Run{
 const r=structuredClone(previous),s=r.seats[seat];
 check(s&&!s.retired&&m&&m.floor===r.floor,'This floor has changed. Check the map.');
 check(r.phase!=='lost'&&r.phase!=='won');
 if(m.op==='leave'){
  check(liveSeats(r).length>1,'You are the last player.');
  s.retired=true;delete s.calling;r.offers=r.offers.filter(o=>o.to!==seat&&o.from!==seat);
  if(r.deals)r.deals=r.deals.filter(o=>o.to!==seat&&o.from!==seat);
  if(r.phase==='lobby'&&(r.host??0)===seat)r.host=liveSeats(r)[0].seat;
  if(r.phase==='map'){
   // The departing seat might have been the last one able to cover a
   // missing exit. Keep picks, but release incompatible commitments.
   if(r.proposal?.seat===seat||liveSeats(r).length<7)delete r.proposal;
   if(!canLock(r,-1,-1))for(const other of liveSeats(r))other.locked=false;
   launch(r);
  }
  else if(r.phase==='rooms'){
   const f=frontOf(r,seat)!;
   if(!f.seats.some(x=>!r.seats[x].retired))r.fronts=r.fronts.filter(t=>t!==f);
   else if(f.game&&!f.game.winner){
    f.draft=f.draft.filter(o=>!alive(f.game!,seat).some(u=>u.id===o.unit));
    advanceTurn(r,f);
   }
   if(r.phase==='rooms')advance(r);
  }
  return r;
 }
 if(m.op==='prize'&&m.saved!==undefined){
  const saved=savedReward(r,s);
  check(saved&&saved.floor===m.saved,'This reward has already been collected.');
  const p=rewards(r,s).find(v=>v.id===m.id);check(p,'Choose an offered prize.');
  const claimed=s.claimed;
  claim(s,p,m.slot);
  if(saved.floor!==r.floor){
   if(claimed)s.claimed=claimed;else delete s.claimed;
  }
  if(r.phase==='map'&&p.kind==='hero')s.clues++;
  s.saved!.shift();
  if(!s.saved!.length)delete s.saved;
  return r;
 }
 if(r.phase==='lobby'){
  if(m.op==='champion'){
   check(r.pairs&&s.sign&&isSign(m.sign),'Choose a champion before the climb.');
   const name=s.name===heroes[s.hero].name?'':s.name;
   r.seats[seat]={...member({hero:m.hero,name,sign:m.sign,gift:s.gift},seat),rules:s.rules};
   return r;
  }
  check(seat===(r.host??0),'Only the host can set the route or start the climb.');
  if(m.op==='mode'){check(typeof m.linked==='boolean');r.linked=m.linked;return r}
  check(m.op==='start');
  check(liveSeats(r).length>1,'Invite another player first.');
  if(!r.guided||!r.relay||liveSeats(r).length<4)delete r.rescues;
  if(!r.provisions||!r.relay||liveSeats(r).length<6)delete r.teamPlays;
  if(r.teamPlays||r.trail&&!r.linked&&liveSeats(r).length>=3)r.endurance=true;
  if(r.guided&&r.endurance&&liveSeats(r).length>=6)r.fatigue=true;
  // Fix travel rules once, before the first pick. Moving a player to a
  // different room or losing a connection never changes a room's stats.
  if(r.provisions&&r.fatigue)for(const member of liveSeats(r))member.travelMin=travelMinimum;
  if(!r.rescues||!r.linked||liveSeats(r).length<7)delete r.provisions;
  if(r.linked||!r.guided||!r.endurance||liveSeats(r).length<4)delete r.relay;
  r.phase='map';return r;
 }
 if(r.phase==='map'){
  if(m.op==='unlock'){check(m.round===undefined&&s.locked);s.locked=false;return r}
  check(!s.locked,'Undo ready before changing the route.');
  if(m.op==='borrow'){
   check(r.bonds&&(s.lane??(r.floor===9?1:-1))===m.lane&&s.paths.includes(m.lane),'Choose your path first.');
   const team=liveSeats(r).filter(a=>a.lane===m.lane||r.floor===9);
   check(echoChoices(r,s,team).some(o=>o.element===m.element),'That element is no longer available.');
   s.borrow=m.element;
   return r;
  }
  if(m.op==='call'){
   check(Number.isInteger(m.lane)&&m.lane===s.lane&&typeof m.open==='boolean','Choose a fight first.');
   if(m.open){
    check(canCall(r,s,m.lane),'Scout a fight and choose it before calling a friend.');
    s.calling=true;
   }else{check(s.calling);delete s.calling}
   return r;
  }
  if(m.op==='propose'){
   check((m.paths===2||m.paths===3)&&splitOptions(r),'Those routes are no longer available.');
   r.proposal={seat,paths:m.paths};
   return r;
  }
  if(m.op==='deal'||m.op==='accept'||m.op==='pass'){exchange(r,s,m);return r}
  if(m.op==='equip'){
   check([s.hero,...s.allies].includes(m.hero),'Choose your champion.');
   const hands=s.hands??={},old=hands[m.hero];
   if(m.weapon===null){delete hands[m.hero];return r}
   check(isWeapon(m.weapon)&&carrying(s,m.weapon),'That weapon is not in your pack.');
   const other=wielder(s,m.weapon);
   if(other&&other!==m.hero){
    if(old)hands[other]=old;else delete hands[other];
   }
   hands[m.hero]=m.weapon;return r;
  }
  if(m.op==='sign'){
   check(isSign(m.sign)&&canRetune(r,s),'Change signs at a camp.');
   s.sign=m.sign;return r;
  }
  if(m.op==='scout'){
   // Another player may have just revealed this clue while the request
   // was in flight. Never silently turn two Scouts into a paid Survey.
   check(m.seen===undefined||m.seen===(r.scouts[m.lane]?.length??0),'A friend scouted this path. You kept your scout.');
   inspect(r,s,m.lane);return r;
  }
  if(m.op==='switch'){
   const next=s.allies[0];check(next&&s.reserves[next]);
   s.reserves[s.hero]=s.kit;s.kit=s.reserves[next];delete s.reserves[next];
   s.allies=[s.hero];s.hero=next;return r;
  }
  if(m.op==='pick'||m.op==='lock'){
   check(possible(r,s,m.lane),'Choose a connected path.');
   if(m.op==='lock'){
    check(canLock(r,seat,m.lane),'Cover another path or undo ready to regroup.');
    check(!r.offers.some(o=>o.from===seat||o.to===seat)&&!r.deals?.some(o=>o.from===seat||o.to===seat),'Accept or cancel pending trades first.');
   }
   if(m.op==='pick'&&m.answer!==undefined){
    const from=r.seats[m.answer];
    check(Number.isInteger(m.answer)&&from?.calling&&!from.retired&&from.lane===m.lane&&s.lane!==m.lane&&
     canLock(r,seat,m.lane),'That call has ended. Your path is unchanged.');
   }
   if(m.lane!==s.lane){
    delete s.calling;
    for(const a of liveSeats(r))if(a.lane===m.lane)delete a.calling;
   }
   if(m.lane!==s.lane)r.offers=r.offers.filter(o=>o.from!==seat&&o.to!==seat);
   if(m.lane!==s.lane&&r.deals)r.deals=r.deals.filter(o=>o.from!==seat&&o.to!==seat);
   if(m.lane!==s.lane&&r.floor!==9)delete s.borrow;
   s.lane=m.lane;
   if(m.op==='lock'){s.locked=true;launch(r)}
  }else trade(r,s,m);
  return r;
 }
 const f=frontOf(r,seat);
 check(f);
 if(m.op==='aid'){
  const other=r.fronts.find(g=>g.door.id===m.door),game=other?.game;
  check(!f.sent,'A teammate already sent this shield.');
  check(other!==f&&canAssist(r,f),separateFights(r)?'Defeat a rival to send one shield per path.':'Only a cleared path can send one shield.');
  check(game&&!game.winner&&game.round===m.round,'That fight has moved on.');
  const unit=game.units.find(u=>u.id===m.target&&u.seat>=0&&u.hp>0);
  check(unit&&!game.aid?.some(a=>a.unit===unit.id),'Pick a living ally without a shield.');
  other!.game=withAid(r,f,seat,game,unit.id);f.sent={by:seat,to:unit.id};
  if(r.trail)s.shields=(s.shields??0)+1;
  return r;
 }
 if(m.op==='prize'){
  check(canClaim(f)&&!s.claimed&&!s.saved?.length&&r.floor<9);
  const p=rewards(r,s).find(v=>v.id===m.id);check(p,'Choose an offered prize.');claim(s,p,m.slot);
  advance(r);return r;
 }
 const b=f.game;check(b&&!b.winner);
 if(m.op==='unlock'){
  check(m.round===b.round&&f.ready.includes(seat),'The turn has changed.');
  f.ready=f.ready.filter(v=>v!==seat);return r;
 }
 check(m.op==='read'||m.op==='plan'||m.op==='ready');
 check(m.round===b.round&&!f.ready.includes(seat),'The turn has changed.');
 const own=alive(b,seat);check(own.length);
 if(m.op==='read'){
  check(b.floor>2&&own.some(a=>a.id===m.unit));
  check(!f.reports.some(o=>o.unit===m.target),'A friend has already scouted this rival.');
  const report=choose(b,'foes').find(o=>o.unit===m.target);
  check(report,'Choose a living rival.');
  const reader=own.find(a=>a.id===m.unit)!;
  const price=scoutPrice(reader);
  const next=(f.spent[m.unit]??0)+price;
  check(next<=4&&!issue(b,f.draft.find(o=>o.unit===m.unit)??{unit:m.unit},next),'Keep 1 AP free to scout.');
  if(!price){
   reader.signUsed=true;
   (f.freeReads??=[]).push({unit:m.unit,target:m.target});
  }
  f.spent[m.unit]=next;f.reports.push(report);return r;
 }
 const verified=verify(b,s,m.orders,f.spent);
 const orders=m.op==='ready'?readyOrders(b,seat,verified,f.spent):verified;
 const shields=new Set<string>();
 for(const o of [...f.draft.filter(o=>!own.some(u=>u.id===o.unit)),...orders])if(o.protect){
  check(!shields.has(o.protect),'A friend is already protecting that fighter.');
  shields.add(o.protect);
 }
 if(m.op==='ready')f.ready.push(seat);
 f.draft=[...f.draft.filter(o=>!own.some(u=>u.id===o.unit)),...orders].sort((a,b)=>a.unit.localeCompare(b.unit));
 if(m.op==='ready')advanceTurn(r,f);
 return r;
}
