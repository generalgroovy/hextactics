"use client";
import {firstTechnique} from '../../lib/field-reading';
import {spellReadout} from '../../lib/spell-readout';
import TowerLobby from './TowerLobby';
import {SideBadge} from './BoardMarks';
import TowerVista from './TowerVista';
import TowerRecovery from './TowerRecoveryV44';
import {towerLearningNotice} from '../../lib/tower-choice-v44';
import {CURRENT_SPELL_MODEL} from '../../lib/spell-profile-v42';
import {useEffect,useRef,useState} from 'react';
import type {TowerRoomSnapshot,TowerPlayerSummary} from '../../lib/tower-rooms-v23';
import {TowerSupplies} from './TowerSuppliesV45';
import {carryTowerSupplies} from '../../lib/tower-supplies-v45';
import {towerHeroStart,founderFrom,isHeroClimb,towerRoomChoices,towerRewardChoices,towerReplaceableActors,type TowerHeroStart,type TowerStart,type TowerActor,type TowerReward} from '../../lib/tower-v23';
import {fetchTowerRoom,requestTowerAction,enterTowerRoom,TowerResponseError,isCredentials,prepareTowerEntry,acknowledgeTowerEntry} from '../../lib/tower-client-v23';
import {readCampaignStorage,writeCampaignStorage} from '../../lib/campaign-storage-v20';
import {affinityTotal,getChampion} from '../../lib/roster-v13';
import {getCreature} from '../../lib/campaign-creatures-v20';
import {getSpell} from '../../lib/spells-v20';
import type {TeamPlan,Element} from '../../lib/tactics-v22';
import {FinishTrail,ReplacementDetails,TowerDialog,TowerRoomChoices,TowerRewardChoices,TowerLoadout,TowerRouteProgress,TowerEnemyInspection} from './TowerGameV23';
import TowerCharacterBuilder from './TowerCharacterBuilderV23';
import TowerHero,{ClimbHint} from './TowerHero';
import TowerMode from './TowerModeV41';
import TowerBattle from './TowerBattleV23';
import TowerRouteChoices from './TowerRouteMap';
import TowerPartyRoute from './TowerPartyRouteV43';
import {towerRouteParty} from '../../lib/tower-route-party-v43';
import {towerFloorRooms} from '../../lib/tower-v23';
import {sharedActorId} from '../../lib/tower-shared-battle-v23';
import {CombatReferenceButton} from './CombatReference';
import PixelChampion from './PixelChampion';
import ChampionFrames from './ChampionFrames';
import CombatCreature from './CombatCreatureV19';
import ElementIcon from './ElementIcon';
import {normalizeTowerInvite,towerEntryFromUrl} from '../../lib/tower-invite-v23';
import './tower-v22.css';
import './coop-tower-v23.css';
import './tower-route-shell-v43.css';
import TowerExchange from './TowerExchange';
import './tower-eight.css';
import './tower-dusk.css';
import './tower-welcome.css';

type Credentials={code:string;token:string;seat:number};
const LAST='hex-tower-coop-last-v23',PREFIX='hex-tower-coop-seat-v23:',NAME='hex-tower-coop-name-v23';
const EMPTY:TeamPlan={orders:[]};
const newSecret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('');
const nameOf=(actor:TowerActor)=>actor.displayName??(actor.creatureId?getCreature(actor.creatureId).name:getChampion(actor.championId).name);
function read(key:string){try{return readCampaignStorage(key,localStorage,sessionStorage)}catch{return null}}
function write(key:string,value:string){try{return writeCampaignStorage(key,value,localStorage,sessionStorage)}catch{return false}}
function Portrait({actor,size=60}:{actor:TowerActor;size?:number}){return actor.creatureId?<CombatCreature creatureId={actor.creatureId} size={size}/>:<ChampionFrames id={actor.championId} size={size}/>;}
function MemberPortrait({member,size=42}:{member:TowerStart['members'][number];size?:number}){return member.kind==='champion'?<PixelChampion id={member.build.championId} size={size} paused/>:<CombatCreature creatureId={member.creatureId} size={size}/>;}
const phaseLabel=(player:TowerPlayerSummary)=>({lobby:player.ready?'Ready':'Choosing',route:'Choosing a room',battle:player.round?`Round ${player.round}`:'In battle',reward:'Choosing a reward',barrier:'At the stairs',won:'Tower cleared',lost:'Defeated',retired:'Retired'}[player.phase]);

function doorLabel(p:TowerPlayerSummary){
 const index=Number(p.roomId?.split('-').at(-1));
 return p.roomId&&Number.isInteger(index)?String.fromCharCode(65+index)+' · ':'';
}
/** Every selector switches only the viewed squad; it never changes ownership. */
export function TowerPlayerStrip({players,yourSeat,watchSeat,onWatch}:{players:(TowerPlayerSummary|null)[];yourSeat:number;watchSeat:number|null;onWatch:(seat:number|null)=>void}){
 return <nav className="c23-player-strip" aria-label="Squads in this climb">{players.filter((player):player is TowerPlayerSummary=>!!player).map(player=><button type="button" key={player.seat} data-side={player.seat===yourSeat?'mine':'ally'} data-done={player.ordersLocked||player.phase==='barrier'||undefined} aria-pressed={(watchSeat??yourSeat)===player.seat} aria-label={player.seat===yourSeat?`Your squad, ${phaseLabel(player)}`:`Watch ${player.name}, ${phaseLabel(player)}`} onClick={()=>onWatch(player.seat===yourSeat?null:player.seat)}><span className="c23-strip-portraits" aria-hidden="true">{player.start.members.map((member,index)=><MemberPortrait member={member} key={index} size={30}/>)}</span><span className="c23-strip-copy" data-tip={[player.name,player.currentRoomName,phaseLabel(player),player.ordersLocked?'Orders ready':null].filter(Boolean).join(' · ')}><strong><SideBadge side={player.seat===yourSeat?'mine':'ally'}/>{player.seat===yourSeat?'My squad':player.name}</strong><small>{player.phase==='battle'?doorLabel(player)+'R'+player.round+(player.ordersLocked?' ✓':''):player.phase==='lobby'?phaseLabel(player):player.phase==='barrier'?`F${player.floor-1} complete`:`F${player.floor} · ${phaseLabel(player)}`}</small></span></button>)}</nav>;
}

export function TowerFloorWait({players,waitingFor,sharedFloor,onWatch,prepare}:{prepare?:()=>void;players:(TowerPlayerSummary|null)[];waitingFor:number[];sharedFloor:number;onWatch:(seat:number)=>void}){
 const waiting=waitingFor.map(seat=>players.find(player=>player?.seat===seat)).filter((player):player is TowerPlayerSummary=>!!player);
 return <article className="c23-floor-wait" role="status">
  <h2>{waiting.length===1?'One squad left':waiting.length+' squads left'} on floor {sharedFloor}</h2>
  <div>{waiting.map(player=><button key={player.seat} type="button" onClick={()=>onWatch(player.seat)}>
   {player.phase==='battle'?'Watch ':'View squad · '}{player.name}<small>{phaseLabel(player)}</small>
  </button>)}</div>
  {prepare&&<button type="button" className="t22-primary" onClick={prepare}>Prepare spells</button>}
  <p className="c23-quiet">The next floor opens and spells are shared when everyone finishes.</p>
 </article>;
}

export function TowerGathering({gathering,players,busy,onWithdraw}:{gathering:TowerRoomSnapshot['gathering'];players:(TowerPlayerSummary|null)[];busy:boolean;onWithdraw:()=>void}){
 if(!gathering)return null;const waiting=gathering.waitingFor.map(seat=>players.find(player=>player?.seat===seat)?.name).filter(Boolean);
 return <section className="c23-gathering" aria-label="Room choices"><div><strong>{gathering.choiceId?'Room selected':'Choose your path'}</strong><span>{gathering.choiceId?`Waiting for ${waiting.join(', ')}`:gathering.regroupSeats?.length?'Regroup for one free enemy plan.':'Same room, same fight. Split for extra scouting.'}</span></div>{gathering.choiceId&&<button type="button" disabled={busy} data-tip="Withdraw your choice to scout or edit your squad. You can switch rooms directly below." onClick={onWithdraw}>Change room</button>}</section>;
}

export default function CoopTowerV23(){
 const [auth,setAuth]=useState<Credentials|null>(null),[room,setRoom]=useState<TowerRoomSnapshot|null>(null),[loaded,setLoaded]=useState(false),[connected,setConnected]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [sending,setSending]=useState(false);
 const failedDraft=useRef<null|(()=>void)>(null);
 const [customize,setCustomize]=useState(false);
 const [formMode,setFormMode]=useState<'create'|'join'>('create'),[name,setName]=useState(''),[seed,setSeed]=useState(''),[code,setCode]=useState(''),[capacity,setCapacity]=useState(8),[start,setStart]=useState<TowerHeroStart>(()=>towerHeroStart());
 const [watchSeat,setWatchSeat]=useState<number|null>(null),[battleOpen,setBattleOpen]=useState(true),[plan,setPlan]=useState<TeamPlan>(EMPTY),[lobbyEdit,setLobbyEdit]=useState(false),[rules,setRules]=useState(false),[retireOpen,setRetireOpen]=useState(false),[editActor,setEditActor]=useState<string|null>(null),[editBuild,setEditBuild]=useState(false),[inspect,setInspect]=useState<TowerActor|null>(null),[replacement,setReplacement]=useState<TowerReward|null>(null),[initialSpell,setInitialSpell]=useState<string|undefined>();
 const authRef=useRef<Credentials|null>(null),roomRef=useRef<TowerRoomSnapshot|null>(null),watchRef=useRef<number|null>(null),planRef=useRef<TeamPlan>(EMPTY),revision=useRef(0),dirty=useRef(false),draftTimer=useRef<ReturnType<typeof setTimeout>|null>(null),chain=useRef(Promise.resolve()),mounted=useRef(true),refreshRef=useRef<()=>void>(()=>{}),pending=useRef<{body:Record<string,unknown>;auth:Credentials}|null>(null);
 const seat=auth?.seat??0,run=room?.session?.run,battle=room?.session?.battle,ownPlayer=room?.players.find(player=>player?.seat===seat),watchPlayer=room?.players.find(player=>player?.seat===watchSeat),watch=watchSeat!==null&&room?.watch?.seat===watchSeat?room.watch:null;
 const gathering=room?.gathering,shared=room?.sharedBattle;
 const requiredSeats=shared?.seats.filter(owner=>room?.players[owner]?.phase!=='retired'&&battle?.units.some(unit=>unit.owner===0&&unit.hp>0&&battle.tower.controllers?.[unit.id]===owner))??[];
 const watching=watchSeat!==null,terminal=ownPlayer?.phase==='lost'||ownPlayer?.phase==='won'||ownPlayer?.phase==='retired';
 function accept(next:TowerRoomSnapshot,ackRevision?:number){
  const activeAuth=authRef.current;if(!activeAuth||next.code!==activeAuth.code||next.yourSeat!==activeAuth.seat)return;
  if(ackRevision===revision.current){dirty.current=false;failedDraft.current=null;setSending(false)}
  const old=roomRef.current;if(next===old||old&&old.code===next.code&&next.version<old.version){setConnected(true);return;}
  const changed=!old||old.runId!==next.runId||old.stepId!==next.stepId;
  roomRef.current=next;setRoom(next);setConnected(true);
  if(changed||!dirty.current){const updated=next.session?.plan??EMPTY;planRef.current=updated;setPlan(updated);dirty.current=false;}
  if(changed){failedDraft.current=null;setSending(false);revision.current++;if(draftTimer.current)clearTimeout(draftTimer.current);const sameEditor=old?.runId===next.runId&&old.session?.run.phase==='route'&&next.session?.run.phase==='route'&&old.session.run.floor===next.session.run.floor;if(!sameEditor){setEditActor(null);setEditBuild(false);setInspect(null);setInitialSpell(undefined);}if(next.session?.run.phase==='battle')setBattleOpen(true);}
  if(old&&next.sharedFloor>old.sharedFloor&&next.session&&(!isHeroClimb(next.session.run)||next.sharedFloor>3)){const additions=next.session.run.learnedSpells.filter(id=>!old.session?.run.learnedSpells.includes(id));if(additions.length)setNotice(`Shared at the stairs: ${towerLearningNotice(next.session.run,old.session?.run.learnedSpells??[])}`);}
 }
 function remember(next:Credentials){failedDraft.current=null;setSending(false);authRef.current=next;setAuth(next);pending.current=null;if(!write(PREFIX+next.code,JSON.stringify(next))||!write(LAST,next.code))setNotice('Keep this tab open: this browser could not save your seat key.');}
 useEffect(()=>{
  mounted.current=true;setSeed(`TOWER-${Math.random().toString(36).slice(2,8).toUpperCase()}`);setName(read(NAME)??'');
  const entry=towerEntryFromUrl(location.search,read(LAST)??'');
  if(entry.join){setCode(entry.code);switchMode('join');}
  const raw=entry.resumeCode?read(PREFIX+entry.resumeCode):null;if(raw)try{const saved=JSON.parse(raw);if(isCredentials(saved))remember(saved);else setError('This saved seat key could not be read. It has been left untouched.');}catch{setError('This saved seat key could not be read. It has been left untouched.');}
  setLoaded(true);return ()=>{mounted.current=false;if(draftTimer.current)clearTimeout(draftTimer.current)};
 },[]);
 useEffect(()=>{
  if(!auth)return;let cancelled=false,inFlight=false,again=false,failures=0,timer:ReturnType<typeof setTimeout>|undefined;const abort=new AbortController();
  const refresh=async()=>{if(cancelled)return;if(inFlight){again=true;return;}again=false;if(timer)clearTimeout(timer);inFlight=true;try{const result=await fetchTowerRoom(auth.code,auth.token,watchRef.current??undefined,abort.signal,roomRef.current??undefined);if(!cancelled){accept(result.room);failures=0;const resend=failedDraft.current;failedDraft.current=null;resend?.()}}catch(problem){if(!cancelled){setConnected(false);failures++;if(problem instanceof TowerResponseError&&[401,404,426].includes(problem.status))setError(problem.message)}}finally{inFlight=false;if(!cancelled){
    const live=roomRef.current?.sharedBattle||watchRef.current!==null;
    const interval=document.hidden?4500:roomRef.current?.gathering?500:live?(roomRef.current?.sharedBattle?.seats.length??0)>5?500:375:1150;
    timer=setTimeout(refresh,again?0:Math.min(15000,interval*2**Math.min(failures,4)));
  }}};
  refreshRef.current=()=>{void refresh()};void refresh();const focus=()=>void refresh();window.addEventListener('focus',focus);return ()=>{cancelled=true;abort.abort();if(timer)clearTimeout(timer);window.removeEventListener('focus',focus)};
 },[auth?.code,auth?.token]);
 function selectWatch(next:number|null){watchRef.current=next;setWatchSeat(next);setBattleOpen(true);setInspect(null);setEditActor(null);refreshRef.current();}
 function queue(action:Record<string,unknown>,isDraft=false,ackRevision?:number):Promise<boolean>{
  const activeRoom=roomRef.current,activeAuth=authRef.current;if(!activeRoom||!activeAuth)return Promise.resolve(false);
  const body={...action,runId:activeRoom.runId,stepId:activeRoom.stepId,requestId:crypto.randomUUID()};
  const stillHere=()=>authRef.current?.code===activeAuth.code&&authRef.current.token===activeAuth.token&&roomRef.current?.runId===body.runId;
  const currentDraft=()=>stillHere()&&dirty.current&&ackRevision===revision.current&&body.stepId===roomRef.current?.stepId&&!roomRef.current?.sharedBattle?.ownReady;
  // A retry reuses this exact request, including its idempotency key.
  // A replacement plan or a changed seat/round invalidates it.
  const resume=()=>{
   if(!currentDraft())return;
   const pendingDraft=chain.current.then(execute,execute);
   chain.current=pendingDraft.then(()=>{});
  };
  const execute=async():Promise<boolean>=>{
   if(!stillHere()||isDraft&&!currentDraft())return false;
   if(!isDraft)setBusy(true);
   try{
    const result=await requestTowerAction(activeAuth.code,activeAuth.token,body,watchRef.current??undefined);
    if(!mounted.current||!stillHere())return false;
    accept(result.room,ackRevision);
    if(pending.current?.body.requestId===body.requestId)pending.current=null;
    setError('');return true;
   }catch(problem){
    if(!mounted.current||!stillHere()||isDraft&&!currentDraft())return false;
    const known=problem instanceof TowerResponseError;
    if(known&&problem.code==='SCOUT_SHARED'){refreshRef.current();setNotice('Ally scouted first. Your scout is still ready.');return false}
    if(known&&problem.code==='SCOUT_UPDATED'){refreshRef.current();setNotice('New team report. Your scout is still ready.');return false}
    if(!known||problem.status>=500||problem.status===429){
     setConnected(false);
     if(isDraft)failedDraft.current=resume;
     else pending.current={body,auth:activeAuth};
    }else if(isDraft)setSending(false);
    if(!isDraft||known&&!['STALE_STEP','NOT_PLANNING'].includes(problem.code))setError(problem instanceof Error?problem.message:'The connection was interrupted. Your draft is kept.');
    if(known&&['STALE_STEP','NOT_PLANNING','PLAN_LOCKED'].includes(problem.code))refreshRef.current();
    return false;
   }finally{if(mounted.current&&!isDraft)setBusy(false)}
  };
  const next=chain.current.then(execute,execute);chain.current=next.then(()=>{});return next;
 }
 async function retry(){if(!authRef.current){await enter();return}const request=pending.current;if(!request){refreshRef.current();return}setBusy(true);try{const result=await requestTowerAction(request.auth.code,request.auth.token,request.body,watchRef.current??undefined);pending.current=null;accept(result.room);setError('')}catch(problem){setError(problem instanceof Error?problem.message:'The request could not be retried.')}finally{setBusy(false)}}
 function changePlan(next:TeamPlan){if(watching||busy||!connected||terminal||shared?.ownReady)return;failedDraft.current=null;setSending(true);planRef.current=next;setPlan(next);dirty.current=true;const currentRevision=++revision.current;if(draftTimer.current)clearTimeout(draftTimer.current);draftTimer.current=setTimeout(()=>{void queue({action:'draft',plan:next},true,currentRevision)},90)}
 async function resolve(){failedDraft.current=null;if(draftTimer.current)clearTimeout(draftTimer.current);await queue({action:'resolve',plan:planRef.current},false,revision.current)}
 // A fresh invitation pairs Ember with the host's Water Jet. Switching
 // tabs must never erase a champion or loadout chosen by the player.
 const pickedHero=useRef(false);
 function switchMode(mode:'create'|'join'){
  setFormMode(mode);
  if(!pickedHero.current)setStart(towerHeroStart(mode==='join'?'steezo':'oh_tipi'));
 }
 async function enter(){
  if(busy)return;setBusy(true);setError('');
  const playerName=name.trim()||(formMode==='join'?'Guest':'Host');
  if(formMode==='join')try{const saved=JSON.parse(read(PREFIX+normalizeTowerInvite(code))??'null');if(isCredentials(saved)){roomRef.current=null;setRoom(null);setConnected(false);remember(saved);setBusy(false);return}}catch{}
  const form={action:formMode,name:playerName,starter:start,...(formMode==='create'?{seed,capacity}:{code:normalizeTowerInvite(code)})};let token:string;
  try{token=prepareTowerEntry(JSON.stringify(form),newSecret,localStorage,sessionStorage)}catch{token=newSecret()}
  try{const result=await enterTowerRoom({...form,clientToken:token});remember({code:result.room.code,token,seat:result.room.yourSeat});try{acknowledgeTowerEntry(localStorage,sessionStorage)}catch{}roomRef.current=null;accept(result.room);write(NAME,playerName)}catch(problem){setError(problem instanceof Error?problem.message:'The climb could not be opened. Retry to recover the same seat.')}finally{setBusy(false)}
 }
 function leave(){failedDraft.current=null;setSending(false);if(draftTimer.current)clearTimeout(draftTimer.current);pending.current=null;authRef.current=null;roomRef.current=null;watchRef.current=null;setAuth(null);setRoom(null);setWatchSeat(null);setConnected(false);setError('');setNotice('Your seat is saved. Reopen its code in this browser to resume.');}
 async function copyInvite(){if(!room)return;const url=location.origin+'/tower?play=friends&code='+room.code;try{if(navigator.share){await navigator.share({title:'Join my HEX Tactics Tower climb',text:'Pick a squad and join my climb.',url});setNotice('Invitation shared.');return;}await navigator.clipboard.writeText(url);setNotice('Invite link copied.')}catch(problem){if(problem instanceof Error&&problem.name==='AbortError')return;try{await navigator.clipboard.writeText(url);setNotice('Invite link copied.')}catch{setNotice('Invite link: '+url)}}}
 async function chooseReward(reward:TowerReward,replaceActorId?:string,recipientActorId?:string,swapSpellId?:string){
  if(reward.kind==='recruit'&&run?.party.length===3&&!replaceActorId){setReplacement(reward);return}
  const success=await queue({action:'reward',choiceId:reward.id,...(replaceActorId?{replaceActorId}:{}),...(recipientActorId?{recipientActorId}:{}),...(swapSpellId?{swapSpellId}:{})});if(!success)return;setReplacement(null);
  if(reward.kind==='spell')setNotice(reward.name+(swapSpellId?' equipped.':' learned.'))
 }
 const visibleParty=run?.party.map(actor=>{const unit=battle?.units.find(unit=>unit.id===(shared?sharedActorId(seat,actor.id):actor.id));return unit?{...carryTowerSupplies(actor,unit.spentScroll),hp:unit.hp}:actor})??[],editingActor=visibleParty.find(actor=>actor.id===editActor);
 const joined=room?.players.filter((player):player is TowerPlayerSummary=>!!player)??[];
 const blocked=busy||!connected,waitingAtStairs=run?.phase==='route'&&!room?.canEnter&&!gathering&&!terminal;
 const routeActive=run?.phase==='route'&&!waitingAtStairs&&!terminal&&!watching;
 const routeParty=room?towerRouteParty(room):null;
 const roomActionLabel=(id:string)=>routeParty?.ownChoiceId===id?'Chosen':routeParty?.roomPlayers[id]?.some(person=>!person.you)?(routeParty.encounterCounts[id]===undefined?'Join':routeParty.encounterCounts[id]>0?'Join fight':'Go together'):routeParty?.ownChoiceId?'Switch path':'Choose path';
 const banner=<>{error&&<div className="c23-banner c23-error" role="alert"><span>{error}</span><button type="button" disabled={busy} onClick={()=>void retry()}>Retry</button></div>}{notice&&<div className="c23-banner" role="status"><span>{notice}</span><button type="button" aria-label="Dismiss update" onClick={()=>setNotice('')}>×</button></div>}</>;
 const trade=room?.exchange?.peers.length&&!watching&&[seat,...room.exchange.peers].some(s=>room.players[s]?.party.some(a=>a.charmId||a.scrollSpellId))?<TowerExchange room={room} blocked={!!blocked} send={queue}/>:null;
 const seats=room&&<TowerPlayerStrip players={room.players} yourSeat={seat} watchSeat={watchSeat} onWatch={selectWatch}/>;
 const sameFight=!!shared&&joined.every(p=>shared.seats.includes(p.seat))&&!watching&&battleOpen&&!!battle;
 const strip=room&&room.status!=='waiting'?<div className="t8-bar">{seats}{trade}</div>:null;
 const inspectionModel=watching?(watch?.session.run.phase==='battle'?watch.session.battle?.spellModel??null:CURRENT_SPELL_MODEL):(run?.phase==='battle'?battle?.spellModel??null:CURRENT_SPELL_MODEL);
 const displayedBattle=watching?watch?.session.battle:terminal?null:battle,displayedSession=watching?watch?.session:room?.session;
 if(displayedBattle&&displayedSession&&room&&battleOpen)return <div className="c23-battle">{!sameFight&&strip}{banner}<TowerBattle
   readySeats={watching?undefined:shared?.readySeats} squadMenu={sameFight?<><details className="pt-watch"><summary data-tip="Watch a squad or return to your own view">Squads</summary><div onClick={e=>{if((e.target as HTMLElement).closest('button'))e.currentTarget.closest('details')?.removeAttribute('open')}}><div className="t8-bar">{seats}</div></div></details>{trade}</>:undefined}
   scouts={watching?[]:room.battleScouts??[]} onScout={watching?undefined:(actorId,enemyId,mode)=>{void queue({action:'recon',actorId,enemyId,mode,plan:planRef.current},false,revision.current)}} key={`${room.runId}:seat-${watchSeat??seat}:${displayedBattle.mapId}`} battle={displayedBattle} plan={watching?displayedSession.plan:plan} previous={displayedSession.previous} finalRoom={displayedSession.run.floor===9} title={`Floor ${displayedSession.run.floor} · ${displayedSession.run.currentRoom?.name??'Battle'}`} spectator={watching} spectatorName={watchPlayer?.name??'Friend'} controlledActorIds={watching?(displayedBattle.tower.mode==='coop'?displayedBattle.units.filter(u=>u.owner===0&&displayedBattle.tower.controllers?.[u.id]===watchSeat).map(u=>u.id):undefined):shared?.controlledActorIds} teammatePlan={watching?undefined:shared?.teammatePlan} allyNames={Object.fromEntries(room.players.filter((player):player is TowerPlayerSummary=>!!player).flatMap(player=>player.party.map(actor=>[sharedActorId(player.seat,actor.id),player.seat===seat?'You':player.name])))} locked={watching||blocked||!!terminal||!!shared?.ownReady} networkStatus={!connected?'Reconnecting — draft kept':watching?`Watching ${watchPlayer?.name??'friend'}`:shared?`${sending?'Sharing… · ':busy?'Sending… · ':''}${shared.readySeats.filter(owner=>requiredSeats.includes(owner)).length}/${requiredSeats.length} ready`:undefined} onChange={(_state,next)=>changePlan(next)} onLockPlan={watching?undefined:resolve} onUnlockPlan={!watching&&shared?.ownReady?()=>queue({action:'unlock'}).then(()=>{}):undefined} onFinish={()=>{if(!watching)void queue({action:'finish'})}} onExit={()=>{if(watching)selectWatch(null);else setBattleOpen(false)}}/></div>;
 return <main className={`t22-game tactics c23-game t39-menu td-night${routeActive?' t43-route-screen':run&&!watching?' td-between':''}`}>
  <header className="t22-header"><a href="/" aria-label="HEX Tactics home">← Home</a><strong><svg className="td-turret" viewBox="0 0 16 18" aria-hidden="true"><path fill="currentColor" d="M7 0h1v5H7ZM8 1h6v2h-4v1H8Z M2 5h3v2h2V5h2v2h2V5h3v5h-1v1h-1v4h2v2H2v-2h2v-4H3v-1H2Z"/><path d="M7 12h2v5H7Z" fill="#16293a"/></svg>Tower</strong><TowerMode friends/><nav>{customize&&!room&&<button type="button" onClick={()=>setCustomize(false)}>Back to setup</button>}{routeActive&&trade}{room&&room.status!=='waiting'&&<button type="button" onClick={copyInvite}>Invite · {room.code}</button>}<CombatReferenceButton spellModel={inspectionModel??undefined} tower/><button type="button" onClick={()=>setRules(true)}>Rules</button>{auth&&<button type="button" onClick={leave}>Other climb</button>}</nav></header>{banner}{!routeActive&&strip}
  {!loaded?<p className="c23-loading" role="status">Opening the tower…</p>:auth&&!room?<section className="c23-loading"><p role="status">Reconnecting to {auth.code}…</p><button type="button" onClick={leave}>Use another code</button></section>:!room&&!customize?<section className="ct-join" aria-label="Tower with friends">
    <div className="ct-scene">
      <TowerVista/>
      <div className="ct-pair th-solo"><div><ChampionFrames id={start.members[0].build.championId} size={274} facing={1}/><strong>{start.members[0].build.name} · {getSpell(start.members[0].build.loadout[0]).name}<span className="hx-effect">{spellReadout(firstTechnique(start.members[0].build).spell)}</span></strong></div></div>
    </div>
    <form onSubmit={event=>{event.preventDefault();void enter()}}>
      <h1>{formMode==='create'?'Climb together':'Join your friends'}</h1>
      <p>{formMode==='create'?'Private lobby · up to '+capacity+' players':'Join with a link or code'}</p>
      <label>Name (optional)<input value={name} onChange={event=>setName(event.target.value)} maxLength={24} autoComplete="nickname" placeholder={formMode==='join'?'Guest':'Host'}/></label>
      {formMode==='join'&&<label>Invite link or code<input value={code} onChange={event=>setCode(normalizeTowerInvite(event.target.value))}
        maxLength={180} placeholder="Paste an invite" required/></label>}
      <button className="t22-primary" disabled={busy||formMode==='join'&&!normalizeTowerInvite(code)}>{busy?'Opening…':formMode==='create'?'Create lobby':'Join climb'}</button>
      <button className="ct-choice" disabled={busy} type="button" onClick={()=>switchMode(formMode==='create'?'join':'create')}>{formMode==='create'?'I have an invite':'Create my own lobby'}</button>
      <button className="ct-choice" disabled={busy} type="button" onClick={()=>setCustomize(true)}>{formMode==='create'?'Champion & settings':'Change champion'}</button>
    </form>
  </section>:!room?<section className="td-setup td-friends th-custom" data-mode={formMode}>
    <h1 className="td-sr">{formMode==='join'?'Join a climb':'Choose your champion'}</h1>
    <TowerHero value={start} onChange={hero=>{pickedHero.current=true;setStart(hero)}} disabled={busy}/><form className="c23-entry-form" onSubmit={event=>{event.preventDefault();void enter()}}>
    <div className="c23-tabs" role="group" aria-label="Private climb"><button type="button" aria-pressed={formMode==='create'} onClick={()=>switchMode('create')}>Create</button><button type="button" aria-pressed={formMode==='join'} onClick={()=>switchMode('join')}>Join</button></div>
    <label>{formMode==='join'?'Name (optional)':'Your name'}<input value={name} onChange={event=>setName(event.target.value)} maxLength={24} autoComplete="nickname" placeholder={formMode==='join'?'Guest':'Host'}/></label>
    {formMode==='create'?<><label>Seed<input value={seed} onChange={event=>setSeed(event.target.value)} maxLength={24} autoComplete="off" required/></label><label>Room for<select aria-label="Maximum players" value={capacity} onChange={event=>setCapacity(Number(event.target.value))}>{[2,3,4,5,6,7,8].map(count=><option key={count} value={count}>{count} players</option>)}</select></label></>:<label>Invite link or code<input value={code} onChange={event=>setCode(normalizeTowerInvite(event.target.value))} maxLength={180} autoComplete="off" spellCheck={false} placeholder="Paste invite or enter 12-character code" required/></label>}
    <button type="submit" className="t22-primary" disabled={busy||formMode==='join'&&!normalizeTowerInvite(code)}>{busy?'Opening…':formMode==='create'?'Create climb':'Join climb'}</button>
   </form>
  </section>:room.status==='waiting'?<TowerLobby players={joined} seat={seat} host={room.hostSeat} capacity={room.capacity} code={room.code}
   busy={busy} blocked={blocked} draft={start} editing={lobbyEdit} onDraft={setStart} onCancel={()=>setLobbyEdit(false)}
   onEdit={()=>{if(ownPlayer)setStart(founderFrom(ownPlayer.start));setLobbyEdit(true)}}
   onSave={()=>{void queue({action:'lobby',name:ownPlayer?.name??name,starter:start}).then(saved=>{if(saved)setLobbyEdit(false)})}}
   onReady={()=>{void queue({action:'ready',ready:!ownPlayer?.ready})}} onBegin={()=>{void queue({action:'start'})}}/>:watching?<section className="c23-watching-overview"><button type="button" onClick={()=>selectWatch(null)}>← My squad</button>{watch?<><h1>{watchPlayer?.name}’s squad</h1><p>{watchPlayer&&phaseLabel(watchPlayer)}{watchPlayer?.currentRoomName?` · ${watchPlayer.currentRoomName}`:''}</p><div className="c23-watch-party">{watch.session.run.party.map(actor=><button type="button" key={actor.id} onClick={()=>setInspect(actor)}><Portrait actor={actor}/><strong>{nameOf(actor)}</strong><span>{actor.hp}/{actor.maxHp??8} HP</span></button>)}</div><p className="c23-quiet">Their next battle appears here automatically.</p></>:<p role="status">Opening {watchPlayer?.name??'friend'}’s squad…</p>}</section>:run?<>
   {run.phase!=='route'&&<TowerVista chart/>}<section className="t22-run-heading"><div><span className="t22-floor-label">Floor {waitingAtStairs?room.sharedFloor:run.floor} / 9</span><h1>{terminal?ownPlayer?.phase==='won'?'Tower cleared':ownPlayer?.phase==='retired'?'Squad retired':'Squad defeated':waitingAtStairs?'Waiting at the stairs':run.phase==='reward'?isHeroClimb(run)&&run.floor===2?'Choose your first ally':'Choose a reward':run.phase==='battle'?run.currentRoom?.name:'Choose your room'}</h1></div><div className="t22-seed-readout"><span>Seed</span><code>{run.seed}</code></div>{run.phase!=='route'&&<TowerRouteProgress run={run}/>}</section>
   <div className="t22-run-layout"><aside className="t22-party c23-party"><header><h2>{run.party.length===1?'Your champion':'My squad'}</h2><span>{connected?'Connected':'Reconnecting'}</span></header>{!waitingAtStairs&&<ClimbHint run={run}/>}<div className="t22-party-members">{visibleParty.map(actor=><button type="button" className="t22-party-member" key={actor.id} disabled={isHeroClimb(run)&&run.floor<=2} onClick={()=>{if(terminal){setInspect(actor);return}setEditActor(actor.id);setInitialSpell(undefined);setEditBuild(false)}}><Portrait actor={actor}/><span className="t22-party-copy"><strong>{nameOf(actor)}</strong><small>{actor.creatureId?getCreature(actor.creatureId).role:getChampion(actor.championId).race}</small><b>{actor.hp}/{actor.maxHp??8} HP</b>{isHeroClimb(run)&&run.floor<=2?<small>{getSpell(actor.loadout[0]).name}</small>:<span className="c23-affinities">{Object.entries(actor.affinities).map(([element,points])=><span key={element}><ElementIcon element={element as Element} size={16}/>{points}</span>)}</span>}</span></button>)}</div>{!terminal&&<button type="button" className="c23-retire" onClick={()=>setRetireOpen(true)}>Retire squad</button>}</aside><section className="t22-floor-content">
    {terminal?<article className="t22-summary"><h2>{ownPlayer?.phase==='won'?'Nine floors cleared.':ownPlayer?.phase==='retired'?'Your squad has left the climb.':'Your squad is out.'}</h2><FinishTrail run={run}/><p>{room.status==='finished'?'Every squad has finished.':'You can still watch your friends. Your discoveries join theirs at the next checkpoint.'}</p><button type="button" className="t22-primary" onClick={leave}>Choose another climb</button></article>:waitingAtStairs?<TowerFloorWait prepare={(!isHeroClimb(run)||run.floor>2)&&run.party.some(a=>!a.creatureId)&&!blocked?()=>{
     setEditActor(run.party.find(a=>!a.creatureId)!.id);setInitialSpell(undefined);setEditBuild(false)
    }:undefined} players={room.players} waitingFor={room.waitingFor} sharedFloor={room.sharedFloor} onWatch={selectWatch}/>:run.phase==='route'?<><TowerGathering gathering={gathering??null} players={room.players} busy={blocked} onWithdraw={()=>{void queue({action:'unchoose'})}}/><TowerPartyRoute party={routeParty!} rooms={towerFloorRooms(run)} disabled={blocked} onJoin={id=>{void queue({action:'choose',choiceId:id})}} onWatch={selectWatch}/><fieldset className="c23-choice-fieldset"><TowerRouteChoices cooperative run={run} doubleScout={gathering?.doubleScout} regroupSeats={gathering?.regroupSeats} roomSeats={Object.fromEntries(Object.entries(routeParty?.roomPlayers??{}).map(([id,people])=>[id,people.map(p=>p.seat)]))} disabled={blocked} scoutReports={room.scoutReports} scoutFeed={room.scoutFeed} lockedChoice={gathering?.choiceId} roomActionLabel={roomActionLabel} encounterCount={id=>routeParty?.encounterCounts[id]} roomPlayers={Object.fromEntries(Object.entries(routeParty?.roomPlayers??{}).map(([id,people])=>[id,people.map(person=>person.you?'You':person.name)]))} onScout={(actorId,choiceId)=>{void queue({action:'scout',actorId,choiceId,seen:(room.scoutFeed??room.scoutReports.map(report=>({report}))).filter(note=>note.report.roomId===choiceId).length})}} onChoose={id=>{void queue({action:'choose',choiceId:id})}}/></fieldset></>:run.phase==='reward'?<fieldset className="c23-choice-fieldset" disabled={blocked}><TowerRewardChoices run={run} rewards={towerRewardChoices(run)} onChoose={(reward,recipient,swap)=>{void chooseReward(reward,undefined,recipient,swap)}}/></fieldset>:run.phase==='battle'?<article className="t22-pause"><p>Your orders and the latest round are saved.</p><button type="button" className="t22-primary" onClick={()=>setBattleOpen(true)}>Resume battle</button></article>:null}
   </section></div>
  </>:null}
  {room&&!routeActive&&<TowerRecovery expiresAt={room.expiresAt} finished={room.status==='finished'}/>}
  <TowerDialog open={!!editingActor} title={editingActor?`${nameOf(editingActor)} · spells`:'Spells'} onClose={()=>{setEditActor(null);setEditBuild(false)}} className="t22-spell-dialog">{editingActor&&run&&<>{!editingActor.creatureId&&run.phase==='route'&&!terminal&&<button type="button" className="c23-edit-build" disabled={blocked||!!gathering?.choiceId} onClick={()=>setEditBuild(!editBuild)}>{editBuild?'Back to spells':'Edit name & affinity'}</button>}{editBuild?<TowerCharacterBuilder initial={{championId:editingActor.championId,name:nameOf(editingActor),affinities:editingActor.affinities,loadout:editingActor.loadout}} budget={affinityTotal(editingActor.affinities)} learnedSpells={run.learnedSpells} allowIdentity={false} onSave={build=>{void queue({action:'build',actorId:editingActor.id,build}).then(saved=>{if(saved)setEditBuild(false)})}} onCancel={()=>setEditBuild(false)}/>:<fieldset className="c23-choice-fieldset" disabled={blocked||!!terminal||!!gathering?.choiceId}><TowerSupplies actor={editingActor} party={run.party} editable={run.phase==='route'} onTransfer={(targetActorId,slot)=>{void queue({action:'supply',actorId:editingActor.id,targetActorId,slot})}}/><TowerLoadout key={`${editingActor.id}:${initialSpell??''}`} run={run} actor={editingActor} initialSpellId={initialSpell} spellModel={run.phase==='battle'?battle?.spellModel??null:CURRENT_SPELL_MODEL} onChange={loadout=>{void queue({action:'loadout',actorId:editingActor.id,loadout})}}/></fieldset>}</>}</TowerDialog>
  <TowerDialog open={!!inspect} title={inspect?nameOf(inspect):'Character'} onClose={()=>setInspect(null)} className="t22-spell-dialog">{inspect&&<TowerEnemyInspection actor={inspect} spellModel={inspectionModel}/>}</TowerDialog>
  <TowerDialog open={!!replacement} title="Choose who leaves" onClose={()=>setReplacement(null)}>{replacement&&run&&<><p>{replacement.name} joins with their own spells. Starting champions stay with your squad.</p><div className="c23-replacements">{towerReplaceableActors(run).map(actor=><button type="button" disabled={blocked} key={actor.id} onClick={()=>{void chooseReward(replacement,actor.id)}}><Portrait actor={actor}/><ReplacementDetails run={run} actor={actor} choice={replacement}/></button>)}</div></>}</TowerDialog>
  <TowerDialog open={retireOpen} title="Retire your squad?" onClose={()=>setRetireOpen(false)}><p>Your squad leaves this run permanently. Friends can continue without waiting for you, and you can watch their battles.</p><div className="t22-dialog-actions"><button type="button" disabled={busy} onClick={()=>setRetireOpen(false)}>Keep playing</button><button type="button" className="c23-danger" disabled={blocked} onClick={()=>{void queue({action:'retire',confirm:true}).then(saved=>{if(saved)setRetireOpen(false)})}}>Retire squad</button></div></TowerDialog>
  <TowerDialog open={rules} title="Climbing with friends" onClose={()=>setRules(false)}>{room&&routeActive&&<TowerRecovery expiresAt={room.expiresAt} finished={room.status==='finished'}/>}<p><a href="/tower/coop/legacy-v22">Legacy co-op saves</a></p><ol className="t22-rules"><li>Start together with one champion each. After the second victory, recruit one ally per player.</li><li>Scout once per champion. Pick your own door. When everyone has chosen, matching doors lead to a shared fight. Different doors lead to separate rooms.</li><li>Your chosen moves and casts appear in Team plan. Hover an order to trace it. Each squad locks independently. Movement resolves first, then spells fly together.</li><li>Trade a charm or scroll before the first lock or after you clear the same room. An empty slot accepts a gift. Your partner must agree.</li><li>Choose your own prize. The next floor opens once every surviving squad has finished. Discovered spells are shared at the stairs.</li><li>Select a friend to watch their battle. Select My squad to return.</li><li>Health carries between rooms. Defeated squads become spectators and no longer hold up the group.</li><li>If you must leave the run, retire your squad. Closing the tab saves your place and keeps your friends waiting.</li><li>Private codes admit up to eight players. Keep the browser you joined with to recover your seat. Unfinished climbs expire after seven days without a successful action. Watching does not renew them. The saved-until time below is exact.</li></ol><button type="button" className="t22-primary" onClick={()=>setRules(false)}>Close</button></TowerDialog>
 </main>;
}

