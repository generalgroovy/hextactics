import {publicGuard} from './tower-encounters.ts';
import {canRegroup,splitLastFloor,secondClue} from './tower-regroup.ts';
import {towerOpposition} from './tower-squad-plan.ts';
import {matchesTrade,tradeSupplies,type TowerOffer,type TowerExchange} from './tower-trade.ts';
import {TOWER_SCROLLS} from './tower-supplies-v45.ts';
import {RoomError,hashSecret,normalizeRoomCode,type RoomDatabase} from './rooms.ts';
import {createTowerRun,validateTowerEntry,chooseTowerRoom,claimTowerReward,finishTowerBattle,updateTowerLoadout,updateTowerBuild,transferTowerSupply,createTowerSession,shareTowerSpells,type TowerSession,type TowerEntry,type TowerStarterInput,type TowerBuild,type TowerActor} from './tower-v23.ts';
import {scoutReports as combatReports} from './tower-battle-scout.ts';
import {isScoutMode,scoutCost} from './tower-stamina.ts';
import {scoutEnemy,validatePlan,validateTowerDraft,chooseAIPlan,resolveRound,eliminationWinner,type TeamPlan} from './tactics-v22.ts';
import {scoutTowerRoom,scoutReportsForRun,type ScoutReport,type ScoutNote} from './tower-scouting-actions.ts';
import {createSharedTowerBattle,sharedActorId,sharedControlledActorIds,validateSharedTowerPlan,finishSharedTowerBattle,type SharedTowerBattle} from './tower-shared-battle-v23.ts';

export const TOWER_PROTOCOL=23;
export const TOWER_ROOM_TTL=7*24*60*60*1000;
export type TowerPlayerSummary={seat:number;name:string;start:TowerEntry;ready:boolean;alive:boolean;floor:number;phase:'lobby'|'route'|'battle'|'reward'|'barrier'|'won'|'lost'|'retired';party:TowerActor[];currentRoomName:string|null;roomId?:string|null;ordersLocked?:boolean;round:number|null};
export type TowerGathering={doubleScout?:true;regroupSeats?:number[];choiceId:string|null;choices:{seat:number;name:string;choiceId:string}[];waitingFor:number[]};
export type TowerSharedBattleSnapshot={id:string;seats:number[];readySeats:number[];ownReady:boolean;controlledActorIds:string[];teammatePlan:TeamPlan};
export type TowerRoomSnapshot={battleScouts?:import('./tower-battle-scout').BattleScout[];exchange?:TowerExchange;protocolVersion:23;code:string;version:number;runId:string;stepId:string;yourSeat:number;hostSeat:0;capacity:number;seed:string;status:'waiting'|'active'|'finished';sharedFloor:number;waitingFor:number[];canEnter:boolean;players:(TowerPlayerSummary|null)[];session:TowerSession|null;scoutReports:ScoutReport[];scoutFeed?:ScoutNote[];gathering:TowerGathering|null;sharedBattle:TowerSharedBattleSnapshot|null;watch:{seat:number;session:TowerSession}|null;expiresAt:number};
type Receipt={id:string;digest:string};
type Player={seat:number;name:string;start:TowerEntry;tokenHash:string;ready:boolean;retired:boolean;step:number;session:TowerSession|null;enemyPlan:TeamPlan|null;receipts:Receipt[];choiceId?:string};
type Envelope={gifts?:true;offers?:TowerOffer[];protocolVersion:23;runId:string;seed:string;capacity:number;status:TowerRoomSnapshot['status'];sharedFloor:number;players:(Player|null)[];scoutReports?:ScoutReport[];scoutSeats?:Record<string,number>;sharedRules?:boolean;battles?:SharedTowerBattle[]};
type Row={code:string;version:number;host_hash:string;data_json:string;created_at:number;updated_at:number;expires_at:number};
const ALPHABET='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const fail=(code:string,message:string,status=400):never=>{throw new RoomError(status,code,message);};
function object(input:unknown,keys?:readonly string[]):Record<string,unknown>{if(!input||typeof input!=='object'||Array.isArray(input)||![Object.prototype,null].includes(Object.getPrototypeOf(input)))return fail('INVALID_INPUT','Send a valid tower request.');const result=input as Record<string,unknown>;if(keys&&Object.keys(result).some(key=>!keys.includes(key)))return fail('INVALID_INPUT','This request contains unsupported fields.');return result;}
function tokenValue(value:unknown):string{if(value===undefined)return Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('');if(typeof value!=='string'||!/^[a-f0-9]{64}$/.test(value))return fail('INVALID_KEY','Use a valid player key.');return value;}
function randomCode():string{let code='';while(code.length<12)for(const byte of crypto.getRandomValues(new Uint8Array(24))){if(byte<Math.floor(256/ALPHABET.length)*ALPHABET.length)code+=ALPHABET[byte%ALPHABET.length];if(code.length===12)break;}return code;}
function playerInput(value:Record<string,unknown>):Pick<Player,'name'|'start'>{
 if(typeof value.name!=='string'||value.name.trim().length<1||value.name.trim().length>24||/[\u0000-\u001f\u007f-\u009f<>]/.test(value.name))return fail('INVALID_NAME','Use a player name from 1 to 24 plain characters.');
 try{return {name:value.name.trim(),start:validateTowerEntry(value.starter as TowerStarterInput)}}catch(error){return fail('INVALID_BUILD',error instanceof Error?error.message:'Choose a champion.');}
}
function envelope(row:Row):Envelope{let data:Envelope;try{data=JSON.parse(row.data_json)}catch{return fail('CORRUPT_ROOM','This saved climb could not be read. It has been preserved.',409);}if(data.protocolVersion!==23)return fail('RULES_CHANGED','Open this climb in its original rules version.',409);return data;}
const players=(data:Envelope)=>data.players.filter((player):player is Player=>!!player);
const living=(player:Player)=>!player.retired&&player.session?.run.phase!=='lost';
const stepId=(data:Envelope,player:Player)=>`${data.runId}:${player.seat}:${player.step}`;
function waitingFor(data:Envelope):number[]{return data.status==='active'?players(data).filter(player=>living(player)&&player.session!.run.phase!=='won'&&player.session!.run.floor<=data.sharedFloor).map(player=>player.seat):[];}
function battleFor(data:Envelope,player:Player):SharedTowerBattle|undefined{return player.session?.run.phase==='battle'?data.battles?.find(group=>group.seats.includes(player.seat)&&group.battle.tower.id===`shared:tower:${data.seed}:${player.session!.run.currentRoom?.id}`):undefined;}
function playerSession(data:Envelope,player:Player):TowerSession|null {const group=battleFor(data,player);return group&&player.session?{...player.session,battle:group.battle,...(group.previous?{previous:group.previous}:{})}:player.session;}
function summary(data:Envelope,player:Player):TowerPlayerSummary{
 const run=player.session?.run,battle=playerSession(data,player)?.battle,shared=battleFor(data,player);
 return {seat:player.seat,name:player.name,start:player.start,ready:player.ready,alive:living(player),floor:run?.floor??1,phase:player.retired?'retired':!run?'lobby':run.phase==='route'&&run.floor>data.sharedFloor?'barrier':run.phase,party:run?run.party.map(actor=>{const unit=battle?.units.find(unit=>unit.id===(shared?sharedActorId(player.seat,actor.id):actor.id));return unit?{...actor,hp:unit.hp}:actor;}):[],roomId:run?.currentRoom?.id??player.choiceId??null,ordersLocked:!!shared?.readySeats.includes(player.seat),currentRoomName:run?.currentRoom?.name??null,round:battle?.round??null};
}
// A named door alone is insufficient. Parties must be together now or
// have finished the exact same room on their most recent floor.
function tradeWindow(data:Envelope,a:Player,b:Player):string|undefined {
 const left=a.session?.run,right=b.session?.run;
 if(data.status!=='active'||a===b||!left||!right||!living(a)||!living(b)
   ||left.suppliesModel!=='v45'||right.suppliesModel!=='v45')return;
 if(left.phase==='battle'||right.phase==='battle'){
  const group=battleFor(data,a);
  if(group && group===battleFor(data,b) && !group.battle.retirements?.length
    && group.battle.version===1 && group.battle.winner===null && !group.readySeats.length)return 'opening-'+group.id;
  return;
 }
 if(left.phase==='won'||right.phase==='won')return;
 if(a.choiceId && a.choiceId===b.choiceId)return 'door-'+a.choiceId;
 const last=(run:typeof left)=>run.phase==='reward'?run.currentRoom:run.history.at(-1);
 const cleared=last(left);
 if(cleared && cleared.id===last(right)?.id)return 'cleared-'+cleared.id;
}

function liveOffer(data:Envelope,offer:TowerOffer){
 const a=data.players[offer.from],b=data.players[offer.to];
 return !!(a&&b&&offer.window===tradeWindow(data,a,b)&&matchesTrade(a.session!.run,b.session!.run,offer));
}
function exchangeView(data:Envelope,own:Player):TowerExchange|undefined {
 const peers=players(data).filter(peer=>tradeWindow(data,own,peer)).map(peer=>peer.seat);
 if(!peers.length)return;
 return {peers,offers:(data.offers??[]).filter(o=>(o.from===own.seat||o.to===own.seat)&&liveOffer(data,o))};
}

function handleTrade(data:Envelope,player:Player,action:string,value:Record<string,unknown>){
 if(action==='offer'){
  const peer=Number.isInteger(value.to)?data.players[value.to as number]:null;
  const window=peer&&tradeWindow(data,player,peer);
  if(!peer||!window)return fail('TRADE_CLOSED','Trade after clearing the same room or before anyone locks the opening turn.',409);
  if((value.slot!=='scroll'&&value.slot!=='charm')||typeof value.fromId!=='string'||typeof value.toId!=='string'
    ||typeof value.give!=='string'||(value.take!==null&&typeof value.take!=='string'))return fail('INVALID_TRADE','Choose a supply and a recipient.');
  const offer:TowerOffer={id:crypto.randomUUID(),window,from:player.seat,to:peer.seat,fromId:value.fromId,toId:value.toId,slot:value.slot,give:value.give,take:value.take};
  if(!liveOffer(data,offer))return fail('ITEM_CHANGED','Check both item slots and offer again.',409);
  data.offers=[...(data.offers??[]).filter(o=>o.from!==player.seat),offer];
  return;
 }
 const offer=data.offers?.find(o=>o.id===value.offerId);
 if(!offer||!liveOffer(data,offer))return fail('TRADE_CLOSED','This offer has expired.',409);
 if(offer.to!==player.seat&&(action!=='dismiss'||offer.from!==player.seat))return fail('NOT_YOUR_TRADE','Only the recipient can accept this offer.',403);
 data.offers=data.offers!.filter(o=>o.id!==offer.id);
 if(action==='dismiss')return;
 const source=data.players[offer.from]!,recipient=data.players[offer.to]!;
 const group=battleFor(data,source);
 const [first,second]=tradeSupplies(source.session!.run,recipient.session!.run,offer);
 source.session!.run=first;recipient.session!.run=second;
 if(group){
  // Opening charms affect legal movement. Preserve drafts only if they
  // remain valid, otherwise abort the entire transfer without consuming it.
  const next=createSharedTowerBattle(group.seats.map(seat=>({seat,run:data.players[seat]!.session!.run})));
  for(const unit of next.units){
   const prior=group.battle.units.find(a=>a.id===unit.id);
   if(prior?.scouted){unit.scouted=prior.scouted;if(prior.scoutMode)unit.scoutMode=prior.scoutMode;unit.stamina=prior.stamina;}
  }
  try{for(const seat of group.seats)validateSharedTowerPlan(next,seat,data.players[seat]!.session!.plan);}
  catch{return fail('TRADE_IN_USE','Clear the planned scroll or move before accepting.',409);}
  group.battle=next;group.enemyPlan=towerOpposition(next);
 }
 source.step++;recipient.step++;
 data.offers=data.offers.filter(o=>![source.seat,recipient.seat].some(s=>o.from===s||o.to===s));
}

function watchedSession(data:Envelope,player:Player):TowerSession|null {
 const session=playerSession(data,player),group=battleFor(data,player);
 if(!session||!group)return session;
 const orders=group.seats.flatMap(seat=>{
  const member=data.players[seat];
  return member&&!member.retired?member.session?.plan.orders??[]:[];
 });
 return {...session,plan:{orders}};
}

// The server keeps the full opposition private. A scout binds to a single
// actor, so opening trades cannot leave the party with an outdated order.
function battleScouts(data:Envelope,own:Player){
 const group=battleFor(data,own),battle=group?.battle??own.session?.battle;
 if(!battle||battle.winner!==null||own.retired||own.session?.run.phase!=='battle')return [];
 const plan=group?.enemyPlan??own.enemyPlan;
 const reports=plan?combatReports(battle,plan,group?undefined:own.seat):[];
 // Bound to a stable enemy across trades. This read is shared in this room
 // only, costs no stamina and never consumes a player's scout for this turn.
 if(group?.openingRead&&battle.round===1){
  const order=plan?.orders.find(o=>o.unitId===group.openingRead);
  if(order&&!reports.some(r=>r.order.unitId===order.unitId))reports.unshift({seat:-1,order,regroup:true});
 }
 return reports;
}
function trailBenefits(data:Envelope,own:Player){
 const run=own.session?.run;
 if(!run?.variation||!run.fixedRooms||run.floor!==data.sharedFloor||run.phase!=='route')return {};
 const friends=players(data).filter(p=>p!==own&&living(p)&&p.session?.run.phase==='route');
 const double=friends.some(p=>splitLastFloor(run,p.session!.run));
 const partners=friends.filter(p=>canRegroup(run,p.session!.run)).map(p=>p.seat);
 return {...(double?{doubleScout:true as const}:{}),...(partners.length?{regroupSeats:partners}:{})};
}
function snapshot(row:Row,seat:number,watch?:number):TowerRoomSnapshot{
 const data=envelope(row),own=data.players[seat]!,watched=watch===undefined?null:data.players[watch];
 const run=own.session?.run,reports=[...(run?.scouting?.reports??[]),...(data.scoutReports??[])];
 // An ally may have a different party and encounter. Keep each attributed
 // observation separate from the verified facts for this squad.
 const scoutFeed:ScoutNote[]=run?.floor===data.sharedFloor?(data.scoutReports??[]).filter(r=>r.roomId.startsWith('floor-'+data.sharedFloor+'-')).map(report=>{
  const seat=data.scoutSeats?.[report.id]??players(data).find(member=>member.session?.run.scouting?.reports.some(r=>r.id===report.id))?.seat??-1;
  return {report,name:data.players[seat]?.name??'Team',seat};
 }):[];
 const scoutReports=run&&run.floor===data.sharedFloor&&reports.length?scoutReportsForRun(run,reports):[];
 const canEnter=data.status==='active'&&living(own)&&run?.phase==='route'&&run.floor===data.sharedFloor,group=battleFor(data,own);
 const gathering=canEnter&&data.sharedRules?{...trailBenefits(data,own),choiceId:own.choiceId??null,choices:players(data).filter(player=>living(player)&&player.choiceId).map(player=>({seat:player.seat,name:player.name,choiceId:player.choiceId!})),waitingFor:players(data).filter(player=>living(player)&&player.session?.run.floor===data.sharedFloor&&!player.choiceId).map(player=>player.seat)}:null;
 const sharedBattle=group?{id:group.id,seats:group.seats,readySeats:group.readySeats,ownReady:group.readySeats.includes(seat),controlledActorIds:sharedControlledActorIds(group.battle,seat),teammatePlan:{orders:group.seats.filter(other=>other!==seat&&!data.players[other]!.retired).flatMap(other=>data.players[other]!.session?.plan.orders??[])}}:null;
 return {battleScouts:battleScouts(data,own),exchange:exchangeView(data,own),protocolVersion:23,code:row.code,version:row.version,runId:data.runId,stepId:stepId(data,own),yourSeat:seat,hostSeat:0,capacity:data.capacity,seed:data.seed,status:data.status,sharedFloor:data.sharedFloor,waitingFor:waitingFor(data),canEnter:!!canEnter&&!own.choiceId,players:data.players.map(player=>player?summary(data,player):null),session:playerSession(data,own),scoutReports,scoutFeed,gathering,sharedBattle,watch:watched?.session?{seat:watched.seat,session:watchedSession(data,watched)!}:null,expiresAt:row.expires_at};
}
function watchSeat(watch:unknown):number|undefined{if(watch===undefined)return undefined;if(!Number.isInteger(watch)||Number(watch)<0||Number(watch)>7)return fail('INVALID_SPECTATOR','Choose a player to watch.');return Number(watch);}
// A squad may be claiming a prize while a teammate finishes the deciding turn.
// Give every poll and each compare-and-swap retry its own authoritative first read.
type TowerDatabase=RoomDatabase & {withSession?:(read:'first-primary')=>RoomDatabase};
function latest(db:TowerDatabase){return db.withSession?.('first-primary')??db}
async function find(db:RoomDatabase,code:string,now:number):Promise<Row>{const row=await latest(db).prepare('SELECT * FROM tower_rooms_v23 WHERE code = ? AND expires_at > ?').bind(normalizeRoomCode(code),now).first<Row>();if(!row)return fail('ROOM_NOT_FOUND','This climb has expired or the code is incorrect.',404);envelope(row);return row;}
async function seatFor(row:Row,token:string):Promise<number>{if(!/^[a-f0-9]{64}$/.test(token))return fail('UNAUTHORIZED','Reopen this climb in the browser you joined with.',401);const digest=await hashSecret(token),player=players(envelope(row)).find(player=>player.tokenHash===digest);if(!player)return fail('UNAUTHORIZED','This player key does not belong to the climb.',401);return player.seat;}
async function save(db:RoomDatabase,row:Row,data:Envelope,now:number):Promise<Row|null>{
 // Polling and receipt replays never extend retention. A successful deliberate
 // action keeps an unfinished climb available for another seven days.
 const expiresAt=data.status==='finished'?row.expires_at:Math.max(row.expires_at,now+TOWER_ROOM_TTL);
 return db.prepare('UPDATE tower_rooms_v23 SET data_json = ?, version = version + 1, updated_at = ?, expires_at = ? WHERE code = ? AND version = ? AND expires_at > ? RETURNING *').bind(JSON.stringify(data),now,expiresAt,row.code,row.version,now).first<Row>();
}
function stable(value:unknown,depth=0):string{if(depth>12)return fail('INVALID_INPUT','This request is nested too deeply.');if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value)){if(value.length>64)return fail('INVALID_INPUT','This request contains too many entries.');return `[${value.map(entry=>stable(entry,depth+1)).join(',')}]`;}return `{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${stable((value as Record<string,unknown>)[key],depth+1)}`).join(',')}}`;}
function openStep(player:Player):void{player.step++;player.enemyPlan=null;const battle=player.session?.battle;if(battle&&battle.winner===null)player.enemyPlan=chooseAIPlan(battle,1);}
function refreshBarrier(data:Envelope):void{
 if(data.status!=='active')return;
 const remaining=players(data).filter(living);
 if(!remaining.length){data.status='finished';return;}
 if(waitingFor(data).length)return;
 const discoveries=[...new Set(players(data).flatMap(player=>player.session?.run.learnedSpells??[]))];
 for(const player of remaining){const session=player.session!;player.session=createTowerSession(shareTowerSpells(session.run,discoveries));player.step++;}
 data.scoutReports=[];data.scoutSeats={};
 data.battles=[];data.sharedRules=true;
 if(data.sharedFloor===9){data.status='finished';return;}
 data.sharedFloor++;
}
function resetReady(data:Envelope):void{for(const player of players(data)){player.ready=false;player.step++;}}
function newPlayer(seat:number,input:Pick<Player,'name'|'start'>,tokenHash:string):Player{return {...input,seat,tokenHash,ready:false,retired:false,step:0,session:null,enemyPlan:null,receipts:[]};}

function launchChosenRooms(data:Envelope):void {
 if(!data.sharedRules||data.status!=='active')return;
 const entrants=players(data).filter(player=>living(player)&&player.session?.run.phase!=='won'&&player.session!.run.floor===data.sharedFloor);
 if(!entrants.length||entrants.some(player=>player.session?.run.phase!=='route'||!player.choiceId))return;
 const groups=new Map<string,Player[]>();
 for(const player of entrants){
  const run=chooseTowerRoom(player.session!.run,player.choiceId!);delete player.choiceId;
  // One scroll per new co-op squad, assigned only after the opening door.
  // Leave existing parties and the strict floor-one route validator intact.
  if(data.gifts&&run.starts[0].members.length===2&&run.floor===1&&run.suppliesModel==='v45'&&run.phase==='battle'){
   run.party[0].scrollSpellId=TOWER_SCROLLS[player.seat%TOWER_SCROLLS.length];
  }
  player.session={format:3,run,battle:null,plan:{orders:[]}};player.step++;player.enemyPlan=null;
  if(run.phase!=='battle'){player.session=createTowerSession(run);continue;}
  const members=groups.get(run.currentRoom!.id)??[];members.push(player);groups.set(run.currentRoom!.id,members);
 }
 for(const [door,members] of groups){
  if(members.length===1){const player=members[0];player.session=createTowerSession(player.session!.run);player.enemyPlan=chooseAIPlan(player.session.battle!,1);continue;}
  const battle=createSharedTowerBattle(members.map(player=>({seat:player.seat,run:player.session!.run})));
  const reunion=!battle.tower.training&&members.some((p,i)=>members.slice(i+1).some(q=>canRegroup(p.session!.run,q.session!.run)));
  // The stationary defender is already public. A reunion reveals
  // its partner instead, so the detour still buys information.
  const hidden=battle.tower.enemies.filter(u=>u.id!==publicGuard(battle)?.unitId);
  const openingRead=reunion?(hidden.find(u=>!u.creatureId)??hidden[0])?.id:undefined;
  (data.battles??=[]).push({...(openingRead?{openingRead}:{}),id:`${door}:${members.map(player=>player.seat).join('-')}`,seats:members.map(player=>player.seat),battle,enemyPlan:towerOpposition(battle),readySeats:[]});
 }
}
function requiredBattleSeats(data:Envelope,group:SharedTowerBattle):number[]{return group.seats.filter(seat=>!data.players[seat]!.retired&&group.battle.units.some(unit=>unit.hp>0&&unit.owner===0&&group.battle.tower.controllers?.[unit.id]===seat));}
function resolveSharedWhenReady(data:Envelope,group:SharedTowerBattle):void {
 if(group.battle.winner!==null)return;
 const required=requiredBattleSeats(data,group);if(!required.length||required.some(seat=>!group.readySeats.includes(seat)))return;
 const plans=required.map(seat=>data.players[seat]!.session!.plan),plan:TeamPlan={orders:plans.flatMap(plan=>plan.orders),link:plans.every(plan=>plan.link===true)};
 const previous=group.battle;group.battle=resolveRound(previous,[plan,group.enemyPlan]);group.previous=previous;group.readySeats=[];
 group.enemyPlan=group.battle.winner===null?towerOpposition(group.battle):{orders:[]};
 for(const seat of group.seats){const player=data.players[seat]!;if(player.retired||player.session?.run.phase!=='battle')continue;player.session.plan={orders:[]};player.step++;}
}
function retireFromBattle(data:Envelope,player:Player):void {
 const group=battleFor(data,player);if(!group||group.battle.winner!==null)return;
 for(const unit of group.battle.units.filter(unit=>unit.owner===0&&group.battle.tower.controllers?.[unit.id]===player.seat)){
  if(unit.hp>0)(group.battle.retirements??=[]).push({unitId:unit.id,round:group.battle.round});
  // A shared read stays known even if one of its two contributors leaves.
  if(unit.scouted){
   const other=group.battle.units.find(u=>u!==unit&&u.scouted===unit.scouted);
   if(other)delete other.scoutMode;
   if(unit.stamina!==undefined)unit.stamina+=scoutCost(unit.scoutMode);
  }
  unit.hp=0;unit.flux=0;delete unit.scouted;delete unit.scoutMode;unit.cooldowns={};unit.statuses={};delete unit.guard;
 }
 group.readySeats=group.readySeats.filter(seat=>seat!==player.seat);group.previous=undefined;
 // Preserve the last exchange's chemistry and collapse evidence. If the final
 // squad leaves, finish through the resolver so the terminal replay is valid.
 if(eliminationWinner(group.battle.units,group.battle.round,group.battle.teams)!==null)group.battle=resolveRound(group.battle,[{orders:[]},{orders:[]}]);
 group.enemyPlan=group.battle.winner===null?towerOpposition(group.battle):{orders:[]};
 for(const seat of group.seats)if(seat!==player.seat){const ally=data.players[seat]!;ally.step++;}
 resolveSharedWhenReady(data,group);
}

export async function createTowerRoom(db:RoomDatabase,input:unknown,now=Date.now()){
 const value=object(input,['action','name','starter','seed','capacity','clientToken']),player=playerInput(value),token=tokenValue(value.clientToken),hostHash=await hashSecret(token),capacity=value.capacity===undefined?8:value.capacity;
 if(!Number.isInteger(capacity)||Number(capacity)<2||Number(capacity)>8)return fail('INVALID_CAPACITY','Choose between two and eight places.');
 let seed:string;try{seed=createTowerRun(value.seed as string,player.start).seed}catch(error){return fail('INVALID_SEED',error instanceof Error?error.message:'Choose a valid seed.');}
 await db.prepare('DELETE FROM tower_rooms_v23 WHERE expires_at <= ?').bind(now).run();await db.prepare('DELETE FROM room_rate_limits WHERE expires_at <= ?').bind(now).run();
 const existing=await latest(db).prepare('SELECT * FROM tower_rooms_v23 WHERE host_hash = ? AND expires_at > ?').bind(hostHash,now).first<Row>();if(existing)return {code:existing.code,token,seat:0,room:snapshot(existing,0)};
 const data:Envelope={protocolVersion:23,runId:crypto.randomUUID(),seed,capacity:Number(capacity),status:'waiting',sharedFloor:1,sharedRules:true,gifts:true,players:Array.from({length:Number(capacity)},(_,seat)=>seat===0?newPlayer(0,player,hostHash):null)};
 for(let attempt=0;attempt<4;attempt++){const code=randomCode(),row=await db.prepare('INSERT INTO tower_rooms_v23 (code,version,host_hash,data_json,created_at,updated_at,expires_at) VALUES (?,0,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING *').bind(code,hostHash,JSON.stringify(data),now,now,now+TOWER_ROOM_TTL).first<Row>();if(row)return {code,token,seat:0,room:snapshot(row,0)};const recovered=await db.prepare('SELECT * FROM tower_rooms_v23 WHERE host_hash = ? AND expires_at > ?').bind(hostHash,now).first<Row>();if(recovered)return {code:recovered.code,token,seat:0,room:snapshot(recovered,0)};}
 return fail('TRY_AGAIN','Could not reserve a climb. Try again.',503);
}
export async function joinTowerRoom(db:RoomDatabase,code:string,input:unknown,now=Date.now()){
 const value=object(input,['action','code','name','starter','clientToken']),player=playerInput(value),token=tokenValue(value.clientToken),tokenHash=await hashSecret(token);
 for(let attempt=0;attempt<16;attempt++){const row=await find(db,code,now),data=envelope(row),existing=players(data).find(player=>player.tokenHash===tokenHash);if(existing)return {code:row.code,token,seat:existing.seat,room:snapshot(row,existing.seat)};
  if(data.status!=='waiting')return fail('CLIMB_STARTED','This climb has already started.',409);const seat=data.players.findIndex(player=>!player);if(seat<0)return fail('ROOM_FULL','Every place is taken.',409);
  if(data.players[0]?.start.members.length===1&&player.start.members.length!==1)return fail('INVALID_BUILD','This climb starts with one champion.');
  if(data.players[0]?.start.members.length===2&&player.start.members.length===1)return fail('INVALID_BUILD','This older lobby uses pairs. Start a new climb together.');
  data.players[seat]=newPlayer(seat,player,tokenHash);resetReady(data);const updated=await save(db,row,data,now);if(updated)return {code:row.code,token,seat,room:snapshot(updated,seat)};
 }return fail('ROOM_CHANGED','Several friends joined together. Try again.',409);
}
export async function getTowerRoom(db:RoomDatabase,code:string,token:string,now=Date.now(),watch?:number){const selected=watchSeat(watch),row=await find(db,code,now),seat=await seatFor(row,token);return {room:snapshot(row,seat,selected)};}
const actionKeys:Record<string,readonly string[]>={offer:['to','fromId','toId','slot','give','take'],accept:['offerId'],dismiss:['offerId'],ready:['ready'],start:[],lobby:['name','starter'],choose:['choiceId'],unchoose:[],recon:['actorId','enemyId','plan','mode'],scout:['actorId','choiceId','seen'],reward:['choiceId','replaceActorId','recipientActorId','swapSpellId'],draft:['plan'],resolve:['plan'],unlock:[],finish:[],loadout:['actorId','loadout'],build:['actorId','build'],supply:['actorId','targetActorId','slot'],retire:['confirm']};
export async function actTowerRoom(db:RoomDatabase,code:string,token:string,input:unknown,now=Date.now(),watch?:number){
 const selected=watchSeat(watch),raw=object(input),action=raw.action;if(typeof action!=='string'||!Object.prototype.hasOwnProperty.call(actionKeys,action))return fail('INVALID_ACTION','Choose a valid tower action.');
 const value=object(raw,['action','runId','stepId','requestId',...actionKeys[action]]);if(typeof value.requestId!=='string'||!/^[a-zA-Z0-9_-]{8,80}$/.test(value.requestId))return fail('INVALID_REQUEST_ID','Give this action a valid request ID.');
 if(typeof value.runId!=='string'||typeof value.stepId!=='string'||value.runId.length>100||value.stepId.length>120)return fail('STALE_STEP','Refresh the climb before acting.',409);
 const digest=await hashSecret(stable(value));
 // A CAS loss caused only by another squad must not recompute this squad's AI.
 // Reuse an exact-source transition within this request; checkpoint logic still
 // runs against the newly read room and can invalidate all next-floor steps.
 // Scouting instead rechecks the shared report pool after every CAS retry.
 let computed:{source:string;player:string}|undefined;
 for(let attempt=0;attempt<16;attempt++){
  const row=await find(db,code,now),seat=await seatFor(row,token),data=envelope(row);let player=data.players[seat]!;const receipt=player.receipts.find(entry=>entry.id===value.requestId);
  if(receipt){if(receipt.digest!==digest)return fail('REQUEST_CHANGED','This request ID was already used for another action.',409);return {room:snapshot(row,seat,selected)};}
  if(value.runId!==data.runId||value.stepId!==stepId(data,player))return fail('STALE_STEP','Your squad has moved on. Review its current choices.',409);
  if(['ready','start','lobby'].includes(action)){
   if(data.status!=='waiting')return fail('CLIMB_STARTED','The climb has already started.',409);
   if(action==='start'){
    if(seat!==0)return fail('HOST_ONLY','The host starts the climb.',403);const joined=players(data);if(joined.length<2||joined.some(player=>!player.ready))return fail('NOT_READY','At least two players must join, and everyone must be ready.',409);
     for(const entrant of joined){entrant.session=createTowerSession(entrant.start.members.length===1?createTowerRun(data.seed,entrant.start):createTowerRun(data.seed,entrant.start,joined.length,(entrant.seat%3) as 0|1|2));openStep(entrant);}data.status='active';
     if(data.sharedRules&&joined.every(p=>p.start.members.length===1)){
      for(const player of joined)player.choiceId='floor-1-0';
      launchChosenRooms(data);
     }
   }else if(action==='ready'){if(typeof value.ready!=='boolean')return fail('INVALID_READY','Choose ready or not ready.');player.ready=value.ready;}
   else {const next=playerInput(value);if(next.start.members.length!==player.start.members.length)return fail('INVALID_BUILD','Keep the same number of starting heroes.');Object.assign(player,next);resetReady(data);}
  }else if(!data.sharedRules&&action!=='scout'&&action!=='recon'&&computed&&computed.source===JSON.stringify(player)){
   player=JSON.parse(computed.player);data.players[seat]=player;refreshBarrier(data);
  }else{
   if(data.status!=='active'||!player.session)return fail('NOT_ACTIVE','This climb is not accepting new actions.',409);
   if(player.retired||player.session.run.phase==='lost'||player.session.run.phase==='won')return fail('SPECTATOR_ONLY','Your squad has finished. You can watch the remaining climbers.',403);
   const current=player.session,source=JSON.stringify(player),group=battleFor(data,player);
   if(player.choiceId&&['scout','build','loadout','supply'].includes(action))return fail('DOOR_CHOSEN','Change your room choice before scouting or editing your squad.',409);
   if(action==='offer'||action==='accept'||action==='dismiss')handleTrade(data,player,action,value);
   else if(action==='retire'){if(value.confirm!==true)return fail('CONFIRM_RETIRE','Confirm that your squad is retiring.');player.retired=true;player.step++;player.enemyPlan=null;delete player.choiceId;retireFromBattle(data,player);launchChosenRooms(data);}
   else if(action==='unchoose'){
    if(!data.sharedRules||current.run.phase!=='route'||!player.choiceId)return fail('NOT_GATHERING','Your room has already started.',409);
    delete player.choiceId;player.step++;
   }
   else if(action==='recon'){
    const battle=group?.battle??current.battle,opposition=group?.enemyPlan??player.enemyPlan;
    if(current.run.phase!=='battle'||!battle||battle.winner!==null||!opposition)return fail('NOT_PLANNING','Scout while your squad is planning.',409);
    if(group?.readySeats.includes(seat))return fail('PLAN_LOCKED','Unlock your plan to scout.',409);
    if(group&&!requiredBattleSeats(data,group).includes(seat))return fail('SPECTATOR_ONLY','Only active squads can scout.',403);
    const id=value.enemyId;
    if(typeof id!=='string'||!battle.units.some(u=>u.owner===1&&u.hp>0&&u.id===id)||!opposition.orders.some(o=>o.unitId===id))
     return fail('INVALID_ENEMY','Choose a living enemy.');
    const actor=battle.units.find(u=>u.id===value.actorId&&u.hp>0&&u.owner===0);
    if(!actor||group&&battle.tower.controllers?.[actor.id]!==seat)return fail('NOT_YOURS','Select one of your living fighters.',403);
    if(value.mode!==undefined&&!isScoutMode(value.mode))return fail('INVALID_SCOUT','Choose a scouting option.');
    if(battle.units.some(u=>u.scouted&&(!group||battle.tower.controllers?.[u.id]===seat)))return fail('SCOUT_USED','Your next scout is available next round.',409);
    if(publicGuard(battle)?.unitId===id)return fail('SCOUT_SHARED','Guard is already visible. Scout the other rival.',409);
    const existing=battleScouts(data,player).find(s=>s.order.unitId===id);
    if(value.mode==='assist'?!existing?.mode:!!existing)return fail('SCOUT_SHARED','Report changed. Your scout is still ready.',409);
    // No step change. Existing and in-flight drafts stay editable.
    try{
     // A player can scout before their debounced edit reaches the server.
     // Validate the same draft they see and commit it atomically with the cost.
     const draft=value.plan===undefined?current.plan:group
      ?validateSharedTowerPlan(battle,seat,object(value.plan,['orders','link']))
      :validateTowerDraft(battle,object(value.plan,['orders']));
     const paid=scoutEnemy(battle,actor.id,id,draft,value.mode);
     current.plan=draft;
     if(group)group.battle=paid;else current.battle=paid;
    }catch(error){return fail('SCOUT_COST',error instanceof Error?error.message:'Reserve 1 AP for scouting.',409);}
   }
   else if(action==='scout'){
    if(current.run.floor!==data.sharedFloor)return fail('FLOOR_BARRIER','Wait for the other squads to finish this floor.',409);
    if(current.run.phase!=='route')return fail('NOT_SCOUTING','Scout a room before entering it.',409);
    if(typeof value.actorId!=='string'||!current.run.party.some(actor=>actor.id===value.actorId))return fail('NOT_YOUR_CHARACTER','Choose a champion of your own squad.',403);
    if(typeof value.choiceId!=='string'||value.choiceId.length>100)return fail('INVALID_CHOICE','Choose an available room.');
    if(value.seen!==undefined&&value.seen!==(data.scoutReports??[]).filter(report=>report.roomId===value.choiceId).length)return fail('SCOUT_UPDATED','New team report. Your scout is still ready.',409);
    try{
     const next=scoutTowerRoom(current.run,value.actorId,value.choiceId,{sharedReports:data.scoutReports??[]});
     const found=next.scouting!.reports.at(-1)!;
     const extra=!data.scoutReports?.some(r=>r.roomId===found.roomId)&&trailBenefits(data,player).doubleScout
       ?secondClue(current.run,found):undefined;
     (data.scoutSeats??={})[found.id]=player.seat;
     if(extra)data.scoutSeats[extra.id]=player.seat;
     player.session=createTowerSession(next);openStep(player);
     // Retain this floor's discoveries until every squad reaches the stairs.
     // A fast finisher may already have reset their own next-floor scouting.
     const reports=[...(data.scoutReports??[]),...(next.scouting?.reports??[]),...(extra?[extra]:[])];
     data.scoutReports=reports.filter((report,index)=>reports.findIndex(other=>other.encounterKey===report.encounterKey&&other.id===report.id)===index);
    }catch(error){if(error instanceof RoomError)throw error;return fail('INVALID_SCOUT',error instanceof Error?error.message:'Choose an available champion and room.');}
   }else if(action==='choose'){
    if(current.run.floor!==data.sharedFloor)return fail('FLOOR_BARRIER','Wait for the other squads to finish this floor.',409);
    if(typeof value.choiceId!=='string'||value.choiceId.length>100)return fail('INVALID_CHOICE','Choose an available room.');
    try{const next=chooseTowerRoom(current.run,value.choiceId);if(data.sharedRules){player.choiceId=value.choiceId;player.step++;launchChosenRooms(data);}else{player.session=createTowerSession(next);openStep(player);}}catch(error){if(error instanceof RoomError)throw error;return fail('INVALID_CHOICE',error instanceof Error?error.message:'Choose an available room.');}
   }else if(action==='reward'){
    if(value.swapSpellId!==undefined&&(typeof value.swapSpellId!=='string'||value.swapSpellId.length>100)||typeof value.choiceId!=='string'||value.choiceId.length>100||value.replaceActorId!==undefined&&typeof value.replaceActorId!=='string'||value.recipientActorId!==undefined&&typeof value.recipientActorId!=='string')return fail('INVALID_CHOICE','Choose an available reward.');
    try{player.session=createTowerSession(claimTowerReward(current.run,value.choiceId,value.replaceActorId as string|undefined,value.recipientActorId as string|undefined,value.swapSpellId as string|undefined));openStep(player);}catch(error){if(error instanceof RoomError)throw error;return fail('INVALID_CHOICE',error instanceof Error?error.message:'Choose an available reward.');}
   }else if(action==='finish'){
    try{player.session=createTowerSession(group?finishSharedTowerBattle(current.run,group.battle,seat):finishTowerBattle(current.run,current.battle));openStep(player);}catch(error){return fail('NOT_FINISHED',error instanceof Error?error.message:'Finish the battle first.',409);}
   }else if(action==='supply'){
    if(typeof value.actorId!=='string'||typeof value.targetActorId!=='string'||!['charm','scroll'].includes(value.slot as string))return fail('INVALID_SUPPLY','Choose a supply and recipient.');
    try{player.session=createTowerSession(transferTowerSupply(current.run,value.actorId,value.targetActorId,value.slot as 'charm'|'scroll'));openStep(player);}catch(error){return fail('INVALID_SUPPLY',error instanceof Error?error.message:'Move supplies between rooms.');}
   }else if(action==='build'||action==='loadout'){
    if(current.run.phase!=='route')return fail('NOT_IN_CAMP','Change your squad between rooms.',409);
    if(typeof value.actorId!=='string'||!current.run.party.some(actor=>actor.id===value.actorId))return fail('NOT_YOUR_CHARACTER','Choose a member of your own squad.',403);
    try{player.session=createTowerSession(action==='build'?updateTowerBuild(current.run,value.actorId,value.build as TowerBuild):updateTowerLoadout(current.run,value.actorId,value.loadout as string[]));openStep(player);}catch(error){return fail('INVALID_BUILD',error instanceof Error?error.message:'Choose a legal build.');}
   }else if(group){
    if(group.battle.winner!==null)return fail('NOT_PLANNING','Your battle is not accepting orders.',409);
    if(action==='unlock'){group.readySeats=group.readySeats.filter(other=>other!==seat);player.step++;}
    else{
     if(group.readySeats.includes(seat))return fail('PLAN_LOCKED','Unlock your orders to change them.',409);
     let plan:TeamPlan;try{plan=validateSharedTowerPlan(group.battle,seat,object(value.plan,['orders','link']));}catch(error){return fail('INVALID_PLAN',error instanceof Error?error.message:'Send legal orders for your own squad.');}
     current.plan=plan;
     if(action==='resolve'){group.readySeats.push(seat);player.step++;resolveSharedWhenReady(data,group);}
    }
   }else{
    if(action==='unlock')return fail('NOT_SHARED','Only a shared battle waits for allied orders.',409);
    if(!current.battle||current.battle.winner!==null)return fail('NOT_PLANNING','Your battle is not accepting orders.',409);
    let plan:TeamPlan;try{const inputPlan=object(value.plan,['orders']);plan=action==='draft'?validateTowerDraft(current.battle,inputPlan):validatePlan(current.battle,0,inputPlan);}catch(error){return fail('INVALID_PLAN',error instanceof Error?error.message:'Send legal orders for your squad.');}
    if(action==='draft')player.session=createTowerSession(current.run,current.battle,plan,current.previous);
    else{if(!player.enemyPlan)return fail('MISSING_ENEMY_PLAN','This turn could not be restored. The climb has been preserved.',409);const next=resolveRound(current.battle,[plan,player.enemyPlan]);player.session=createTowerSession(current.run,next,{orders:[]},current.battle);openStep(player);}
   }
   computed={source,player:JSON.stringify(player)};refreshBarrier(data);
  }
  if(data.offers?.length)data.offers=data.offers.filter(o=>liveOffer(data,o));
  player.receipts=[...player.receipts,{id:value.requestId,digest}].slice(-32);const updated=await save(db,row,data,now);if(updated)return {room:snapshot(updated,seat,selected)};
 }return fail('ROOM_CHANGED','Your friends updated the climb at the same time. Try again.',409);
}
