"use client";
import {spellReadout} from '../../lib/spell-readout';
import {openingChoice,openingTrade} from '../../lib/opening-choice';
import {towerRule} from '../../lib/tower-elements';
import {MixSignal} from './FieldSignal';
import {combinationFor,combinationById} from '../../lib/element-rules';
import {ink} from './CombatText';
import {towerCharm,towerScrollSpell} from '../../lib/tower-supplies-v45';
import {PlanStrip,PlanSignal,PlanResult,CompareButton} from './PlanTrace';
import {formationTip,usesFormation,singleWard} from '../../lib/tower-company';
import {compareCast} from '../../lib/tower-comparison';
import {projectPlan,focusPlan,mixKey} from '../../lib/plan-trace';
import {distance} from '../../lib/game';
import {TeamPlay} from './TeamPlay';
import {jointAim,comboOffer} from '../../lib/tower-intent';
import {activeField,reactionCue} from '../../lib/turn-counterplay';
import {inspectedPlay,traceTurn} from '../../lib/turn-trace';
import {TraceHeadline,TurnRail,TraceReview} from './TurnTrace';
import {StepIcon,TowerTurns} from './TowerSteps';
import {useTowerHints} from './TowerHints';
import {guardPair} from '../../lib/tower-practice';
import {towerCue,counterShot,towerMoment,surfaceLine,type BoardGuide} from '../../lib/tower-guidance';
import {bendExample,bendTip} from '../../lib/tower-bend';
import {bendPoints,bendSource,castIssue,guardElement,spellElements,movementAP,orderAP,scoutEnemy} from '../../lib/tactics-v22';
import {hasAction,reopenOrder,shownAim,guardRemaining} from '../../lib/tower-plan-ui';
import {BEND_AP,staminaLeft,actionAP,spellAP,scoutCost,type ScoutMode} from '../../lib/tower-stamina';
import {towerEncounter,publicGuard} from '../../lib/tower-encounters';
import {scoutPlay,readScouts,scoutReports,type BattleScout} from '../../lib/tower-battle-scout';
import {ScoutPlayButton,ScoutButton,ScoutChoices} from './BattleScout';
import {groundPlay} from '../../lib/tower-ground-play';
import {TowerStamina} from './TowerStamina';
import {proposedAim} from '../../lib/field-reading';
import {openingMarks,openingResult} from '../../lib/opening-feedback';
import {towerPreviewRules} from '../../lib/tower-preview-v45';
import {Fragment,memo,useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {getChampion} from '../../lib/roster-v13';
import {getSpell,effectiveSpell} from '../../lib/spells-v20';
import SpellProfile from './SpellProfileV42';
import BattleCommandV41,{BattlePhaseHeader} from './BattleCommandV41';
import {landingPreview,towerDecision,orderAfterMove,nextAim,explainTile} from '../../lib/tower-decision';
import {enemyThreatReader} from '../../lib/enemy-threat-v42';
import {targetImpactPreview} from '../../lib/target-impact-v41';
import {referenceSpellRow} from '../../lib/combat-reference';
import {StatusChips,CombatVitals} from './BattleInsightV24';
import {towerOpeningIntent,legalMoves,strikeChoices,STRIKE_DAMAGE,CRIT_PERCENT,legalCasts,spellArea,castAvailability,battleSpell,validatePlan,resolveRound,chooseAIPlan,availableUnitSpellIds,movementBudget,towerHealingTax,type SimState,type TeamPlan,type Order} from '../../lib/tactics-v22';
import type {SimState as ReviewState} from '../../lib/tactics-v20';
import type {SimState as PresentedState} from '../../lib/tactics-v16';
import {getCreature,CREATURE_PERKS} from '../../lib/campaign-creatures-v20';
import {endgameForecast} from '../../lib/tower-endgame-v22';
import {landingBoundaryNote,frontierReadout} from '../../lib/tower-guidance-v22';
import {formatTile} from '../../lib/board-labels-v17';
import {threatensAlly} from '../../lib/combat-ai-v16';
import {gameShortcut} from '../../lib/input-v7';
import type {ResolutionPhase} from '../../lib/feedback-v16';
import useBattlePresentationV44 from './useBattlePresentationV44';
import useBattlePlaybackV44 from './useBattlePlaybackV44';
import PlaybackControlsV44 from './PlaybackControlsV44';
import BattleSoundSettingsV44 from './BattleSoundSettingsV44';
import type {Element,Point} from '../../lib/game';
import {SIDES,sideOf,fieldNote} from '../../lib/board-ink';
import {SideBadge} from './BoardMarks';
import PixelBattlefield,{type BattlefieldSpellRules} from './PixelBattlefieldV16';
import {planningForecast} from '../../lib/planning-forecast-v20';
import {projectedVolley} from '../../lib/planned-volley-v20';
import {queuedOrderLabel as ordinaryQueuedOrderLabel,nextUnplannedId} from '../../lib/battle-experience-v20';
import CampaignReview,{PhaseHighlights} from './CampaignReviewV20';
import PixelChampion from './PixelChampion';
import CombatCreature from './CombatCreatureV19';
import ElementIcon from './ElementIcon';
import {SHAPE_NAME} from './SpellFootprint';
import {ReactionReader} from './ReactionCue';
import {CombatReferenceButton,type MixReader} from './CombatReference';
import '../visual-tokens.css';
import './skirmish-v18.css';
import './campaign-v19.css';
import './campaign-v20.css';
import './tower-v23.css';
import './tower-supplies-v45.css';
import './tower-dusk.css';
import './tower-field.css';
import './tower-steps.css';
import './battle-command-v41.css';
import './tower-cues.css';
import './turn-trace.css';
import './plan-trace.css';
import './field-focus.css';

const queuedOrderLabel=(state:ReviewState,plan:TeamPlan,id:string)=>plan.orders.find(o=>o.unitId===id)?.strike?'Strike':`${ordinaryQueuedOrderLabel(state,plan,id)}${plan.orders.find(order=>order.unitId===id)?.scroll?' · scroll':''}`;
const EMPTY_NAMES:Record<string,string>={};
const Board=memo(PixelBattlefield),EMPTY:TeamPlan={orders:[]};
const alive=(unit:SimState['units'][number])=>unit.hp>0&&unit.respawn===undefined;
const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;
const actorName=(unit:SimState['units'][number])=>unit.displayName??getChampion(unit.championId).name;
function EnemyKit({actor,game}:{actor:SimState['units'][number];game:SimState}){
 const ids=availableUnitSpellIds(game,actor.id);
 return <span className="td-enemy-kit" data-single={ids.length===1} data-spells={ids.length}>
  {ids.map(id=>{
   const {spell}=referenceSpellRow(getSpell(id),{championId:actor.championId,affinities:actor.affinities,statuses:actor.statuses},game.spellModel);
   const access=castAvailability(game,actor.id,id);
   const hint=[spell.name,access.cost+' Flux',spell.range?spell.range+' reach':'Self',SHAPE_NAME[spell.shape],access.available?'':access.reason,spell.description].filter(Boolean).join(' · ');
   return <span key={id} aria-label={hint} data-tip={hint} data-ready={access.available}>
    <ElementIcon element={spell.element} spell={spell} size={20}/>
    <span>{ink(spell.name)}<small className="hx-effect">{spellReadout(spell)}</small></span><b>{access.cost}<svg viewBox="0 0 10 12" width="10" height="12" aria-hidden="true"><path fill="currentColor" d="M4 0h4L5 5h4L2 12l1-5H0Z"/></svg></b>
   </span>;
  })}
 </span>;
}
function Portrait({unit,size=56}:{unit:SimState['units'][number];size?:number}){
 if(unit.creatureId)return <CombatCreature creatureId={unit.creatureId} size={size}/>;
 // The action rail has room for a face and the size of a portrait matters here.
 return <span aria-hidden="true" className="hx-portrait" style={{width:size,height:size}}>
  <PixelChampion id={unit.championId} size={size} paused/>
 </span>;
}
// These read-only adapters feed existing geometry and replay presentation.
// A tower snapshot never enters the campaign resolver or campaign storage.
export const reviewState=(state:SimState)=>({...state,rulesVersion:20}) as unknown as ReviewState;
const present=(state:SimState)=>({...state,rulesVersion:16}) as unknown as PresentedState;
/** Scroll menu details use printed strength and current sight, never caster affinity. */
export function towerScrollCommand(state:SimState,unitId:string,spellId:string){
 const unit=state.units.find(unit=>unit.id===unitId);if(!unit)throw new Error('Unknown fighter.');
 const printed=battleSpell(state,unitId,spellId,true),availability=castAvailability(state,unitId,spellId,true);
 const spell={...printed,name:`${printed.name} scroll`,range:printed.range===0?0:Math.max(1,printed.range-Number(!!unit.statuses.blind))};
 return {...referenceSpellRow(spell,undefined,state.spellModel),...availability,recovery:0,requiredAffinity:0 as const,
  access:{unlocked:availability.available,requiredAffinity:0 as const,level:printed.level,branch:printed.branch,...(availability.reason?{reason:availability.reason}:{})}};
}
/** The menu admits a free scroll alongside ordinary affinity-gated spells;
 * the underlying SpellAccess contract remains unchanged. */
type TowerCommandSpell={ap?:number}&(ReturnType<typeof towerScrollCommand>|(ReturnType<typeof referenceSpellRow>&ReturnType<typeof castAvailability>&{recovery?:number}));
export type TowerBattleProps={squadMenu?:import('react').ReactNode;readySeats?:readonly number[];scouts?:BattleScout[];onScout?:(actorId:string,enemyId:string,mode:ScoutMode)=>void;battle:SimState;plan:TeamPlan;previous?:SimState;title:string;finalRoom?:boolean;onChange:(battle:SimState,plan:TeamPlan,previous?:SimState)=>void;onFinish:()=>void;onExit:()=>void;controlledActorIds?:string[];teammatePlan?:TeamPlan;allyNames?:Record<string,string>;onLockPlan?:()=>void|Promise<void>;onUnlockPlan?:()=>void|Promise<void>;locked?:boolean;networkStatus?:string;spectator?:boolean;spectatorName?:string};
export default function TowerBattleV23({battle:game,readySeats,squadMenu,scouts,onScout,plan,previous,title,finalRoom=false,onChange,onFinish,onExit,controlledActorIds,teammatePlan,allyNames=EMPTY_NAMES,onLockPlan,onUnlockPlan,locked=false,networkStatus,spectator=false,spectatorName='Friend'}:TowerBattleProps){
 const [rosterHover,hoverRoster]=useState<string|null>(null),[boardHover,hoverBoard]=useState<string|null>(null);
 const [previewEnemyId,setPreviewEnemyId]=useState<string|null>(null);
 const enemyThreat=useMemo(()=>enemyThreatReader(game,{legalMoves,legalCasts,spellArea,availableUnitSpellIds,castAvailability,spellGeometry:battleSpell}),[game]);
 const sharing=!!onLockPlan&&game.tower.mode==='coop';
 const crowdTip=formationTip(game.tower);
 const inSquad=(id:string)=>!controlledActorIds||controlledActorIds.includes(id);
 const watchedParty=`${spectatorName}’s party`;
 const owns=(id:string)=>!spectator&&inSquad(id);
 const combinedPlan=useMemo<TeamPlan>(()=>({orders:[...plan.orders,...(teammatePlan?.orders??[]).filter(order=>!plan.orders.some(own=>own.unitId===order.unitId))]}),[plan,teammatePlan]);
 const first=game.units.find(actor=>actor.owner===0&&inSquad(actor.id)&&alive(actor));
 const draft=first&&plan.orders.find(o=>o.unitId===first.id);
 const [usingScroll,setUsingScroll]=useState(draft?.scroll===true);
 const previewRules=useMemo(()=>towerPreviewRules(game),[game]);
 const [selected,setSelected]=useState<string|null>(first?.id??null),[kind,setKind]=useState<'move'|'cast'>(draft?.cast||(draft?.move&&!hasAction(draft))?'cast':'move'),[spellId,setSpellId]=useState(draft?.spellId??first?.loadout[0]??''),[hover,setHover]=useState<Point|null>(null),[focus,setFocus]=useState(0);
 const hints=useTowerHints(game,selected);
 const [history,setHistory]=useState<TeamPlan[]>([]),[redoHistory,setRedoHistory]=useState<TeamPlan[]>([]),[playing,setPlaying]=useState(false),[review,setReview]=useState(false),[phase,setPhase]=useState<ResolutionPhase>('move'),[run,setRun]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[enemiesOpen,setEnemiesOpen]=useState(false);
 const [inspection,setInspection]=useState<string|null>(null),[reportOpen,setReportOpen]=useState(false),[rulesOpen,setRulesOpen]=useState(false),[referenceOpen,setReferenceOpen]=useState(false);
 const {audio,sound,audioReady,toggleSound,instant,setInstant,mix,setMix}=useBattlePresentationV44();
 const playbackControl=useBattlePlaybackV44({audio,sound:sound&&audioReady,onPhase:setPhase,onComplete:()=>{setPlaying(false);setReview(true)}});
 useEffect(()=>{if(!playing&&playbackControl.clock.read().active)playbackControl.clock.stop()},[playing,playbackControl.clock]);
 const busyRef=useRef(false),inspectDialog=useRef<HTMLDialogElement|null>(null),reportDialog=useRef<HTMLDialogElement|null>(null),rulesDialog=useRef<HTMLDialogElement|null>(null);
 const lastBattle=useRef(`${game.mapId}:${game.version}`);
 const resolving=playing||review,canPlan=!spectator&&game.winner===null&&!resolving&&!busy&&!locked&&!reportOpen&&!rulesOpen&&!referenceOpen&&!inspection;
 const unit=game.units.find(entry=>entry.id===selected),order=plan.orders.find(entry=>entry.unitId===selected),chosen=unit?battleSpell(game,unit.id,spellId||unit.loadout[0],usingScroll):null;
 const shown=playing&&phase!=='settle'&&previous?previous:game,inspected=shown.units.find(entry=>entry.id===inspection),inspectionState=shown,living=game.units.filter(actor=>actor.owner===0&&owns(actor.id)&&alive(actor));
 useEffect(()=>setPreviewEnemyId(null),[game.version,selected]);
 const [bendDraft,setBendDraft]=useState<{key:string;via?:Point}>();
 const direct=useMemo(()=>towerDecision(game,unit,order,kind,chosen?.id,usingScroll,canPlan),[canPlan,game,unit,order,kind,chosen?.id,usingScroll]);
 const bendKey=[game.mapId,game.version,selected,chosen?.id,order?.move?.q,order?.move?.r].join('|');
 const corners=useMemo(()=>unit&&chosen&&!usingScroll&&kind==='cast'&&(direct.step==='aim'||direct.step==='act')
  ?bendPoints(game,unit.id,order?.move,chosen.id):[],[game,unit,order?.move,chosen?.id,usingScroll,kind,direct.step]);
 const bending=!!corners.length&&bendDraft?.key===bendKey;
 const via=bending?bendDraft?.via:undefined,picking=bending&&!via;
 // Ready commits every omitted action to Guard. Use that same public
 // commitment for the corner picker and the full resolver forecast.
 const bendOrders=useMemo(()=>{
  if(!readySeats?.length||!corners.length)return combinedPlan.orders;
  const shared=new Map(combinedPlan.orders.map(o=>[o.unitId,o]));
  for(const a of game.units)if(a.owner===0&&alive(a)&&readySeats.includes(game.tower.controllers?.[a.id]??-1)){
   const existing=shared.get(a.id);
   if(!existing?.strike&&!existing?.cast)shared.set(a.id,{unitId:a.id,move:existing?.move,guard:true});
  }
  return [...shared.values()];
 },[game,readySeats,corners,combinedPlan]);
 const borrow=useMemo(()=>unit&&chosen&&!bending?bendExample(game,unit,order?.move,chosen.id,corners,bendOrders):undefined,
  [game,unit,order?.move,chosen?.id,corners,bending,bendOrders]);
 const decision=useMemo(()=>{
  if(!bending||!unit||!chosen)return direct;
  const targets=via?legalCasts(game,unit.id,order?.move,chosen.id,false,via)
   :game.cells.filter(t=>corners.some(p=>same(p,t)));
  return {step:'aim' as const,targets,reason:undefined};
 },[game,direct,unit,bending,corners,chosen?.id,order?.move,via]);
 const targets=decision.targets;
 const turnAt=via??(picking&&hover&&corners.some(t=>same(t,hover))?hover:undefined);
 const bend=useMemo(()=>!bending||!unit?undefined:{picking,via:turnAt,...(turnAt?bendSource(game,unit.id,turnAt,bendOrders):{})},
  [game,unit,bendOrders,bending,picking,turnAt,via]);
 const aim=picking?undefined:shownAim(kind,chosen?.id,usingScroll,order,hover,targets,true);
 const area=useMemo(()=>unit&&chosen&&aim?spellArea(game,unit.id,chosen.id,aim,order?.move,usingScroll):[],[game,unit,chosen?.id,aim,order?.move,usingScroll]);
 const forecast=useMemo(()=>canPlan&&!bending&&!order?.via?planningForecast(reviewState(game),0,combinedPlan,selected,kind==='cast'?chosen?.id:undefined,aim,{rules:previewRules,selectedScroll:usingScroll?true:undefined}):null,[canPlan,game,combinedPlan,selected,kind,chosen?.id,aim,usingScroll,previewRules,bending,order?.via]);
 const teamCamera=useRef<((points:Point[])=>void)|null>(null);
 const [markHover,setMarkHover]=useState<Point|null>(null);
 const [readingMap,setReadingMap]=useState<'terrain'|'enemy'|undefined>();
 const [previewReply,setPreviewReply]=useState(false),[previewLink,setPreviewLink]=useState(false),[scoutTarget,setScoutTarget]=useState<string>();
 const [trying,setTrying]=useState<string>();
 const [peek,setPeek]=useState<string>(),[pin,setPin]=useState<string>(),[mixFocus,setMixFocus]=useState<string>();
 const clearFocus=()=>{setTrying(undefined);setPin(undefined);setPeek(undefined);setMixFocus(undefined)};
 useEffect(clearFocus,[selected,kind,game.mapId,game.round,resolving,spellId]);
 const projection=useMemo(()=>{
  const orders=combinedPlan.orders;
  if(picking||!canPlan||!unit||!hover||!targets.some(p=>same(p,hover))||hasAction(order))return orders;
  let tentative:Order;
  if(kind==='cast'&&chosen){
   if(order?.cast&&same(order.cast,hover)&&chosen.id===order.spellId&&!!order.scroll===usingScroll)return orders;
   if(!castAvailability(game,unit.id,chosen.id,usingScroll,order?.move).available)return orders;
   tentative={unitId:unit.id,move:order?.move,cast:{q:hover.q,r:hover.r},spellId:chosen.id,...(via?{via}:{}),...(usingScroll?{scroll:true as const}:{})};
  }else{
   if(game.units.some(u=>u.owner===0&&alive(u)&&same(u,hover))||order?.move&&same(order.move,hover))return orders;
   tentative=orderAfterMove(game,unit,order,hover);
  }
  return [...orders.filter(o=>o.unitId!==unit.id),tentative];
 },[game,combinedPlan,unit,order,canPlan,hover,targets,kind,chosen?.id,usingScroll,picking,via]);
 const scoutId=living.find(u=>u.scouted)?.scouted;
 // Solo locks the AI's plan as soon as the player scouts. Network rooms
 // receive only explicitly uncovered orders from the server.
 const localRival=useMemo(()=>scoutId&&!onLockPlan&&!spectator&&game.winner===null?chooseAIPlan(game,1):undefined,[scoutId,game,onLockPlan,spectator]);
 // Guided rounds already telegraph the entire opposing plan. Scouting
 // becomes a paid decision once opponents have private orders.
 const known=useMemo<BattleScout[]|undefined>(()=>{
  if(resolving||spectator||game.winner!==null)return;
  if(game.tower.training)return towerOpeningIntent(game).orders.map(order=>({seat:0,order}));
  const reports=scouts??(localRival?scoutReports(game,localRival):undefined);
  const guard=publicGuard(game);
  return guard?[{seat:-1,order:guard},...(reports??[]).filter(r=>r.order.unitId!==guard.unitId)]:reports;
 },
 [game,scouts,localRival,scoutId,resolving,spectator]);
 const knownGuards=useMemo(()=>new Set(known?.filter(r=>r.order.guard&&!r.order.move&&!r.mode).map(r=>r.order.unitId)),[known]);
 const pairPossible=useMemo(()=>{
  const guard=game.tower.stage===4&&publicGuard(game);
  const target=guard&&game.units.find(a=>a.id===guard.unitId);
  return target&&guardPair(game,target);
 },[game]);
 const scoutReply=useMemo(()=>!bending&&canPlan&&unit&&!hasAction(order)&&known?.some(r=>r.seat!==-1||r.regroup)&&!usingScroll
  ?scoutPlay(game,unit.id,combinedPlan.orders,known,kind==='cast'?chosen?.id:undefined,readySeats):undefined,
  [bending,canPlan,unit,known,usingScroll,game,combinedPlan,kind,chosen?.id,readySeats,order]);
 const preferredPartner=pin&&pin!==unit?.id?pin:undefined;
 const link=useMemo(()=>{
  if(bending||!canPlan||!unit||hasAction(order))return;
  const reports=known?.map(r=>r.order)??[];
  if(kind==='move')return comboOffer(game,combinedPlan,unit.id,reports,preferredPartner);
  if(chosen)return jointAim(game,combinedPlan,unit.id,chosen.id,targets,usingScroll,reports,preferredPartner);
 },[game,unit,order,canPlan,kind,chosen?.id,combinedPlan,targets,usingScroll,known,preferredPartner,bending]);
 const joinTrial=previewLink?link:undefined;
 const ground=useMemo(()=>{
  if(!canPlan||!unit||bending||usingScroll||hasAction(order)||known?.length||link||borrow?.relayId)return;
  if(decision.step!=='move'&&!(kind==='move'&&decision.step==='act')&&(decision.step!=='aim'||!chosen?.push))return;
  return groundPlay(game,unit.id,{orders:combinedPlan.orders,ready:readySeats,owned:[unit.id]},targets,
    decision.step==='aim'?chosen?.id:undefined);
 },[game,unit,order,bending,canPlan,usingScroll,chosen?.id,kind,decision,targets,known,link,borrow,combinedPlan,readySeats]);
 const reply=scoutReply??ground;
 const replySkill=ground?.kind??(reply?.kind==='aim'?known?.some(r=>r.order.move&&reply.order.cast&&same(r.order.move,reply.order.cast))?'lead':'center'
  :reply?.kind==='intercept'?'intercept':'dodge');
 const replyHint=reply&&hints.hint(replySkill,'.scout-play',ground?undefined:reply.source);
 const counterTrial=previewReply&&reply&&!replyHint&&!previewLink?reply.order:undefined;
 useEffect(()=>{setPreviewReply(false)},[selected,kind,game.round,scoutId,locked]);
 useEffect(()=>{if(!reply)setPreviewReply(false)},[reply]);
 useEffect(()=>{if(!link)setPreviewLink(false)},[link]);
 const partner=link?.partner?game.units.find(actor=>actor.id===link.partner):undefined;
 const intel=useMemo(()=>{
  if(resolving||spectator||game.winner!==null)return;
  if(known?.length)return readScouts(game,known,projection,selected);
 },[game,known,projection,resolving,spectator,selected]);
 const scoutReady=game.units.some(u=>u.owner===1&&alive(u)&&!known?.some(s=>s.order.unitId===u.id&&!s.mode))&&!game.tower.training&&!spectator&&!resolving&&game.winner===null&&!scoutId&&!!living.length&&(!onLockPlan||!!onScout);
 const moveCost=useMemo(()=>unit?movementAP(game,unit,order?.move):0,[game,unit,order?.move]);
 const spareAP=unit?staminaLeft(unit)-moveCost-actionAP(order):0;
 useEffect(()=>{if(scoutId){
  // An old undo entry may exceed the new budget. Preserve affordable edits.
  const fits=(p:TeamPlan)=>living.every(a=>orderAP(game,a,p.orders.find(o=>o.unitId===a.id))<=staminaLeft(a));
  setHistory(h=>h.filter(fits));setRedoHistory(h=>h.filter(fits));
 }},[scoutId]);
 function scout(enemyId:string,mode:ScoutMode){
  if(!canPlan||!unit||!scoutReady)return;
  if(spareAP<scoutCost(mode)){setError('Keep '+scoutCost(mode)+' AP for Scout. Shorten the move or change the action.');return}
  setBendDraft(undefined);setPreviewEnemyId(null);setHover(null);setError('');audio.current?.playUi('select');
  if(onScout){onScout(unit.id,enemyId,mode);return}
  try{onChange(scoutEnemy(game,unit.id,enemyId,plan,mode),plan,previous)}
  catch(e){setError((e as Error).message)}
 }
 const lesson=useMemo(()=>{
  const floor=game.tower.training;
  if(!floor||resolving||game.winner!==null||spectator)return;
  const rival={orders:known?.map(note=>note.order)??[]},marks=openingMarks(rival.orders,(u,s,t)=>spellArea(game,u,s,t));
  return {rival,marks,floor,danger:marks.size>0};
 },[game,resolving,spectator,known]);
 const counterOption=useMemo(()=>lesson?.danger&&unit&&canPlan&&lesson.marks.has(unit.q+','+unit.r)
  ?counterShot(game,unit,combinedPlan.orders,lesson.rival):undefined,[lesson,unit,canPlan,game,combinedPlan]);
 const counter=hints.level('intercept')?undefined:counterOption;
 const example=useMemo(()=>lesson&&unit&&chosen&&(decision.step==='move'||decision.step==='aim')
  &&!(kind==='move'&&link?.effect.combo&&!lesson.marks.has(unit.q+','+unit.r))
  ?kind==='cast'&&counterOption?.spellId===chosen.id?counterOption.cue:towerCue(game,unit,combinedPlan.orders,lesson.marks,kind,chosen.id,lesson.rival)
  :undefined,[game,unit,chosen?.id,kind,combinedPlan,decision.step,lesson,counterOption,link]);
 const skill=kind==='move'?unit&&lesson?.marks.has(unit.q+','+unit.r)?'dodge':'approach'
  :example===counterOption?.cue?'intercept':'center';
 // Team invitations and aid keep their own controls. Fading the example
 // must not remove the legal target overlay, enemy intent or hover forecast.
 const lessonHint=canPlan&&example&&example.kind!=='aid'&&!(link&&kind==='cast'&&same(link.at,example.at))
  ?hints.hint(skill,'.tc-example'):undefined;
 const cue=lessonHint?undefined:example;
 // Offer a first shot without committing an order or sending it to the party.
 const trialAim=useMemo(()=>lesson&&canPlan
  ?proposedAim(kind,cue,targets,hover,!!(order?.strike||order?.cast||order?.guard))
  :undefined,[lesson,canPlan,kind,cue,targets,hover,order]);
 // Hover and suggested aims stay local. Following a friend hides the suggestion.
 const follow=joinTrial||counterTrial?undefined:peek??pin;
 const suggest=trialAim&&!hover&&!follow&&!joinTrial?trialAim:undefined;
 const [compare,setCompare]=useState<'move'|'stay'>();
 useEffect(()=>setCompare(undefined),[selected,kind,game.mapId,game.round,locked,spellId,order]);
 const opening=useMemo(()=>{
  if(!unit||!chosen||!canPlan||lesson?.floor!==1||game.round!==1||kind!=='move'||hasAction(order)||usingScroll)return;
  const remote={orders:combinedPlan.orders,ready:readySeats,owned:controlledActorIds??[unit.id],names:allyNames,revealed:lesson.rival.orders};
  const tryFrom=(at?:Point)=>openingChoice(game,unit,chosen.id,remote,lesson.marks,at);
  const move=example?.kind==='move'?tryFrom(example.at):undefined;
  const stay=tryFrom();
  return move||stay?{move,stay,tryFrom}:undefined;
 },[game,unit,chosen?.id,canPlan,lesson,kind,order,usingScroll,combinedPlan,readySeats,controlledActorIds,allyNames,example]);
 const rehearsal=useMemo(()=>{
  if(!opening||follow||mixFocus||joinTrial)return;
  if(compare)return opening[compare];
  if(hover){
   if(unit&&same(hover,unit))return opening.stay;
   if(cue&&same(hover,cue.at))return opening.move;
   if(!targets.some(t=>same(t,hover))||game.units.some(u=>alive(u)&&same(u,hover)))return;
   return opening.tryFrom(hover);
  }
  return undefined;
 },[opening,follow,mixFocus,joinTrial,hover,targets,cue,compare,unit,game]);
 const baseView=useMemo(()=>{
  if(rehearsal)return rehearsal.view;
  if(resolving||game.winner!==null||spectator)return;
  const trial=counterTrial??(joinTrial&&unit?{unitId:unit.id,move:order?.move,cast:joinTrial.at,spellId:joinTrial.spellId,...(joinTrial.scroll?{scroll:true as const}:{})}:suggest&&chosen&&unit?{unitId:unit.id,move:order?.move,cast:suggest,spellId:chosen.id,...(usingScroll?{scroll:true as const}:{})}:undefined);
  const orders=trial?[...projection.filter(x=>x.unitId!==trial.unitId),trial]:projection;
  if(!sharing&&!orders.length&&!known?.length)return;
  return projectPlan(game,{orders,ready:readySeats,owned:controlledActorIds??living.map(x=>x.id),names:allyNames,
    trial:trial||projection!==combinedPlan.orders?unit?.id:undefined,revealed:known?.map(r=>r.order),partial:known?.some(r=>!!r.mode)});
 },[resolving,game,spectator,sharing,projection,combinedPlan,unit,order,chosen?.id,usingScroll,suggest,joinTrial,counterTrial,known,controlledActorIds,allyNames,readySeats,rehearsal]);
 // Only compare an owned, settled draft. Keep the two projections separate.
 const suggestion=useMemo(()=>{
  if(!canPlan||lesson||!unit||decision.step!=='review'||!order?.cast||!baseView||baseView.trial)return;
  return compareCast(game,{orders:combinedPlan.orders,ready:readySeats,owned:controlledActorIds??living.map(a=>a.id),
   names:allyNames,revealed:known?.map(r=>r.order),partial:known?.some(r=>!!r.mode)},baseView,unit.id);
 },[game,canPlan,unit,lesson,decision.step,order,baseView,combinedPlan,readySeats,controlledActorIds,allyNames,known]);
 const idea=!follow&&!mixFocus?suggestion:undefined;
 const ideaHint=idea?.kind==='mix'?hints.hint('pair','.hx-spare'):idea&&(idea.kind==='center'||idea.kind==='lead'||idea.kind==='lane')?hints.hint(idea.kind,'.hx-spare'):undefined;
 const ideaKey=idea&&JSON.stringify([selected,game.version,idea.kind,idea.patch,idea.effect]);
 // If a teammate changes the offer the old preview is immediately invalid.
 const comparing=!ideaHint&&trying&&trying===ideaKey?idea:undefined;
 useEffect(()=>{setTrying(undefined)},[ideaKey]);
 const view=comparing?.view??baseView;
 // Only legal movement targets can show a crowd warning. No board-wide
 // proximity pass when following a spell, aiming, or reviewing an order.
 const playPlan=useMemo(()=>view&&focusPlan(view,selected,follow,peek||joinTrial?undefined:mixFocus,joinTrial?undefined:markHover,
  decision.step==='move'?targets:[]),[view,selected,follow,peek,mixFocus,markHover,joinTrial,decision.step,targets]);
 const studying=!joinTrial&&!!(follow||mixFocus&&playPlan?.contact&&mixKey(playPlan.contact)===mixFocus);
 const focusPlanActor=(id:string,points:Point[])=>{
  const active=pin===id;
  setHover(null);clearFocus();
  if(!active){setPin(id);if(points.length)teamCamera.current?.(points)}
  else setFocus(value=>value+1);
 };
 const cycleMix=()=>{
  if(!playPlan||!view||!playPlan.count)return;
  const next=view.trace.contacts[(playPlan.index+1)%playPlan.count];
  clearFocus();setMixFocus(mixKey(next));
  teamCamera.current?.(focusPlan(view,selected,undefined,mixKey(next)).points);
 };
 const actorPlan=view?.trace.actors.find(a=>a.id===unit?.id);
 const boardAim=studying||actorPlan?.kind==='fizzle'?undefined:comparing?actorPlan?.target:counterTrial?counterTrial.cast:joinTrial?.at??aim??suggest??rehearsal?.aim;
 const boardArea=useMemo(()=>!boardAim?[]:actorPlan?.kind==='cast'?actorPlan.area:area,[boardAim,actorPlan,area]);
 const preview=useMemo(()=>{
  if(!lesson||!unit||!view||(!hasAction(order)&&!trialAim&&!rehearsal&&!studying&&!view.cards.some(c=>c.actor.side==='ally'&&c.actor.kind==='cast')))return;
  const {after,life}=view,contact=playPlan?.contact;
  const moment=towerMoment(after,[unit.id]);
  const result=openingResult(game.units,after,unit.id,actorName);
  return {after,life,moment:contact?{fieldId:contact.id,refresh:contact.refresh,time:contact.time,combo:playPlan?.combo,title:contact.name,elements:contact.elements,meeting:contact.meeting,
   effect:[contact.kind==='flight'?'No direct hits':'',contact.rule,playPlan?.combo?'Combo +1':''].filter(Boolean).join(' · '),
   detail:contact.cells.length+' hexes · '+contact.rule}:moment,changes:result.replace(/^Spells meet → .*? · /,'')};
 },[lesson,game,unit,order,trialAim,view,studying,playPlan,rehearsal]);
 const sharedMarks=useMemo(()=>{
  if(!playPlan||!intel||!known?.some(report=>report.mode==='aim'))return playPlan?.marks??intel?.marks;
  const marks=new Map(playPlan.marks);
  for(const [k,mark] of intel.marks)if(mark.rule==='Scouted target · effect unknown'&&!marks.get(k)?.danger)marks.set(k,mark);
  return marks;
 },[intel,playPlan,known]);
 const guide=useMemo<BoardGuide|undefined>(()=>{
  if(!view||!unit)return;
  const meeting=studying?undefined:actorPlan?.meeting;
  const hit=meeting&&view.after.lastResolution.find(e=>e.kind==='clash'&&e.participants?.includes(unit.id));
  const field=hit?.q!=null&&hit.r!=null?{q:hit.q,r:hit.r,radius:hit.radius??1}:undefined;
  return {steps:view.steps,rays:view.rays,meeting,field,life:view.life,suggested:!!comparing||!!counterTrial||!!joinTrial||!!suggest||!!rehearsal,cue:counterTrial?.move&&!counterTrial.cast&&reply?{kind:'move',at:counterTrial.move,label:reply.label,why:reply.tip}:joinTrial?undefined:rehearsal?(rehearsal.move&&cue?{...cue,at:rehearsal.move}:undefined):studying||aim&&targets.some(t=>same(t,aim))?undefined:cue};
 },[view,unit,actorPlan,studying,comparing,suggest,joinTrial,counterTrial,reply,cue,aim,targets,rehearsal]);
 const planResult=playPlan&&view&&!lesson&&(view.orders.some(o=>o.cast||o.guard||o.strike)||known?.length||playPlan.impact.length>0)
  ?<>
   {idea&&ideaKey&&!studying&&(ideaHint??<CompareButton key={ideaKey} idea={idea} active={!!comparing} uncertain={view.uncertain}
    preview={active=>setTrying(active?ideaKey:undefined)}
    choose={()=>{setHover(null);edit(idea.patch);audio.current?.playUi('select')}}/>)}
   <PlanResult view={view} play={playPlan} comparing={!!comparing}/>
  </>:undefined;
 const friendly=chosen&&threatensAlly(chosen)&&actorPlan?.kind==='cast'?view!.positioned.filter(other=>actorPlan.area.some(p=>same(p,other))):[];
 const landing=kind==='move'&&hover&&targets.some(point=>same(point,hover))?hover:order?.move??unit,landingNote=landing?landingBoundaryNote(game,landing):null;
 const presented=useMemo(()=>present(game),[game]),presentedPrevious=useMemo(()=>previous?present(previous):undefined,[previous]),zone=useMemo(()=>endgameForecast(game),[game]),oldZone=useMemo(()=>previous?endgameForecast(previous):undefined,[previous]);
 const frontier=frontierReadout(resolving&&oldZone?oldZone:zone),ready=living.filter(actor=>{const queued=plan.orders.find(entry=>entry.unitId===actor.id);return queued?.guard||queued?.cast||queued?.strike}).length;
 useEffect(()=>{const identity=`${game.mapId}:${game.version}`;if(lastBattle.current===identity)return;lastBattle.current=identity;if(!onLockPlan&&!spectator)return;setHistory([]);setRedoHistory([]);setHover(null);setKind('move');setSelected(first?.id??null);setSpellId(first?.loadout[0]??'');setUsingScroll(false);if(previous)playback(game)},[game.mapId,game.version]);
 useEffect(()=>{const dialog=inspectDialog.current;if(inspected&&!dialog?.open)dialog?.showModal();else if(!inspected&&dialog?.open)dialog.close()},[inspected?.id]);
 useEffect(()=>{const dialog=reportDialog.current;if(reportOpen&&!dialog?.open)dialog?.showModal();else if(!reportOpen&&dialog?.open)dialog.close()},[reportOpen]);
 useEffect(()=>{
  const help=(event:KeyboardEvent)=>{
   if(event.key!=='?'||event.ctrlKey||event.metaKey||event.altKey||event.repeat||resolving)return;
   if((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]'))return;
   if(!rulesOpen&&document.querySelector('dialog[open]'))return;
   event.preventDefault();
   if(menuRef.current)menuRef.current.open=false;
   setRulesOpen(!rulesOpen);
  };
  window.addEventListener('keydown',help);
  return ()=>window.removeEventListener('keydown',help);
 },[rulesOpen,resolving]);
 useEffect(()=>{const dialog=rulesDialog.current;if(rulesOpen&&!dialog?.open)dialog?.showModal();else if(!rulesOpen&&dialog?.open)dialog.close()},[rulesOpen]);
 function closeInspection(){setInspection(null)}
 function select(id:string){setBendDraft(undefined);const actor=game.units.find(entry=>entry.id===id);if(!actor||actor.owner!==0||!alive(actor))return;if(!owns(id)){setInspection(id);return}const queued=plan.orders.find(entry=>entry.unitId===id);setSelected(id);setUsingScroll(queued?.scroll===true);setSpellId(queued?.spellId??actor.loadout[0]);setKind(queued?.cast||queued?.move&&!hasAction(queued)?'cast':'move');setHover(null);setFocus(value=>value+1);setError('');setNotice('')}
 function revise(next:TeamPlan){setBendDraft(undefined);clearFocus();setHistory(old=>[...old.slice(-19),plan]);setRedoHistory([]);onChange(game,{...plan,...next},previous);setError('');setNotice('')}
 function advanceOrder(){
  if(!unit||game.tower.training||living.length<2)return;
  const start=living.findIndex(a=>a.id===unit.id);
  const next=[...living.slice(start+1),...living.slice(0,start)].find(a=>!plan.orders.some(o=>o.unitId===a.id&&(o.guard||o.cast||o.strike)));
  if(next)select(next.id);
 }
 function edit(patch:Partial<Order>){
  if(!canPlan||!unit)return;
  const next={...(order??{unitId:unit.id}),...patch};
  if(!patch.via)delete next.via;
  revise({orders:[...plan.orders.filter(entry=>entry.unitId!==unit.id),next]});
 }
 function setCorner(at?:Point){
  if(!corners.length)return;
  clearFocus();setHover(null);setMarkHover(null);setError('');setNotice('');
  setPreviewReply(false);setPreviewLink(false);
  setBendDraft({key:bendKey,...(at?{via:{q:at.q,r:at.r}}:{})});
  audio.current?.playUi('select');
 }
 function straight(){
  setBendDraft(undefined);setHover(null);setMarkHover(null);setError('');setNotice('');
 }
 function backFromBend(){if(via)setCorner();else straight()}
 function restart(part:'move'|'action'){
  if(!canPlan||!unit)return;
  setBendDraft(undefined);
  if(order&&(part==='move'||hasAction(order)))revise(reopenOrder(plan,unit.id,part));
  const next=nextAim(game,unit,spellId,part==='action'&&!!order?.scroll,part==='action'?order?.move:undefined);
  clearFocus();setSpellId(next.spell);setKind(part==='action'?'cast':'move');setUsingScroll(next.scroll);setHover(null);setError('');setNotice('');
 }
 function chooseSpell(id:string,scroll=false){
  if(!canPlan||!unit)return;
  const access=castAvailability(game,unit.id,id,scroll,order?.move);
  if(!access.available){setError(access.reason??'Choose a ready spell.');return}
  setBendDraft(undefined);
  // A new choice cannot accidentally submit the old shot.
  if(hasAction(order))revise(reopenOrder(plan,unit.id,'action'));
  audio.current?.playUi('select');setUsingScroll(scroll);setSpellId(id);setKind('cast');setHover(null);setError('');setNotice('');
 }
 function takeOffer(){
  if(!canPlan||!link||!unit||hasAction(order))return;
  setPreviewLink(false);clearFocus();setSpellId(link.spellId);setUsingScroll(link.scroll);setKind('cast');setHover(null);
  audio.current?.playUi('select');
  edit({cast:link.at,spellId:link.spellId,scroll:link.scroll?true:undefined,guard:undefined,strike:undefined});
  advanceOrder();
 }
 function strike(id:string){
  if(!unit||!canPlan)return;
  audio.current?.playUi('select');setUsingScroll(false);setKind('move');setHover(null);
  edit({strike:id,guard:undefined,cast:undefined,scroll:undefined,spellId:undefined});advanceOrder();
 }
 function guard(){if(!unit||!canPlan)return;setUsingScroll(false);edit({strike:undefined,guard:true,cast:undefined,spellId:undefined,scroll:undefined});setKind('move');setHover(null);advanceOrder()}
 function reviewEdit(next:TeamPlan){
  setBendDraft(undefined);
  const find=(p:TeamPlan,id:string)=>p.orders.find(o=>o.unitId===id);
  const actor=living.find(a=>JSON.stringify(find(plan,a.id))!==JSON.stringify(find(next,a.id)));
  if(!actor)return;
  const action=find(next,actor.id);
  const nextSpell=nextAim(game,actor,action?.spellId??actor.loadout[0],!!action?.scroll,action?.move);
  clearFocus();setNotice('');setSelected(actor.id);setUsingScroll(!!action?.scroll);setSpellId(action?.spellId??nextSpell.spell);
  setKind(action?.cast||action?.move&&!action.guard&&!action.strike?'cast':'move');setFocus(value=>value+1);
 }
 function undo(){if(!canPlan||!history.length)return;reviewEdit(history.at(-1)!);setRedoHistory(old=>[...old,plan]);onChange(game,history.at(-1)!,previous);setHistory(history.slice(0,-1));setHover(null);setError('')}
 function redo(){if(!canPlan||!redoHistory.length)return;reviewEdit(redoHistory.at(-1)!);setHistory(old=>[...old,plan]);onChange(game,redoHistory.at(-1)!,previous);setRedoHistory(redoHistory.slice(0,-1));setHover(null);setError('')}
 function nextToPlan(){const start=living.findIndex(actor=>actor.id===selected),ordered=[...living.slice(start+1),...living.slice(0,start+1)],next=ordered.find(actor=>!plan.orders.some(order=>order.unitId===actor.id&&(order.guard||order.cast||order.strike)))??ordered[0];if(next)select(next.id)}
 function cancelMove(){
  if(!unit||!order?.move||!canPlan)return;
  const kept=orderAfterMove(game,unit,order);
  const rest=plan.orders.filter(entry=>entry.unitId!==unit.id);
  revise({orders:hasAction(kept)?[...rest,kept]:rest});
  setHover(null);
  if(!hasAction(kept)){
   const next=nextAim(game,unit,spellId,usingScroll);
   setKind('cast');setSpellId(next.spell);setUsingScroll(next.scroll);
   if(hasAction(order))setNotice('That action needed the move. Choose a new action.');
  }
 }
 function cell(point:Point){
  if(!canPlan||!unit)return;
  if(studying){clearFocus();setHover(null);return}
  const occupant=game.units.find(actor=>alive(actor)&&same(actor,point));
  if(decision.step!=='aim'&&occupant?.owner===0&&occupant.id!==unit.id){select(occupant.id);return}
  if(decision.step==='review'){setNotice('Plan set · choose Edit to make a change.');return}
  if(decision.step==='move'&&same(unit,point)){
   const next=nextAim(game,unit,spellId,false);
   setSpellId(next.spell);setUsingScroll(false);setKind('cast');setHover(null);setError('');setNotice('');return;
  }
  if(picking){
   if(corners.some(t=>same(t,point)))setCorner(point);
   else setError('Choose a marked corner within 3 hexes.');
   return;
  }
  const problem=via?castIssue(game,unit,spellId,false,order?.move,point,via):explainTile(game,unit,order,decision,spellId,usingScroll,point);
  if(problem){setError(problem);setNotice('');return}
  if(!targets.some(target=>same(target,point)))return;
  if(decision.step==='move'){
   const next=orderAfterMove(game,unit,order,point);
   revise({orders:[...plan.orders.filter(entry=>entry.unitId!==unit.id),next]});
   const pick=nextAim(game,unit,spellId,usingScroll,next.move);
   setSpellId(pick.spell);setUsingScroll(pick.scroll);setKind('cast');setHover(null);
  }else if(decision.step==='aim'&&chosen){
   edit({strike:undefined,...(via?{via}:{}),cast:{q:point.q,r:point.r},spellId:chosen.id,scroll:usingScroll?true:undefined,guard:undefined});setHover(null);advanceOrder();
  }
 }
 const [reading,readPlay]=useState<{actor?:string;contact?:number}>({});
 const resolvedTurn=useMemo(()=>resolving&&previous?traceTurn(previous,game,game.units.filter(u=>u.owner===0&&owns(u.id)).map(u=>u.id),allyNames):undefined,
  [resolving,previous,game,controlledActorIds,spectator,allyNames]);
 useEffect(()=>{
  if(!spectator&&previous&&resolvedTurn)hints.observe(previous,resolvedTurn);
 },[previous,resolvedTurn,spectator]);
 const play=useMemo(()=>resolvedTurn?inspectedPlay(resolvedTurn,reading.actor,reading.contact):undefined,[resolvedTurn,reading]);
 const selectAction=(actor:string)=>{
  if(playing)playbackControl.clock.pause();
  readPlay({actor});
 };
 const rail=resolvedTurn&&play&&<TurnRail key={game.mapId+'-'+game.version+'-'+run} portrait={a=><Portrait unit={a.unit} size={42}/>} trace={resolvedTurn} play={play} phase={phase} review={review} select={selectAction}/>;
 // Start the local clock only after the new arena and portrait strip
 // have mounted. A crowded board can take time to paint on slower hosts.
 const pendingReplay=useRef<SimState|null>(null);
 useLayoutEffect(()=>{
  if(!playing||!pendingReplay.current)return;
  const state=pendingReplay.current;pendingReplay.current=null;
  playbackControl.startReplay(present(state).lastResolution);
 },[playing,run,playbackControl.startReplay]);
 function playback(state:SimState){readPlay({});setPhase(instant?'settle':'move');setPlaying(!instant);setReview(instant);setRun(value=>value+1);setInspection(null);if(instant){playbackControl.clock.stop();if(sound)audio.current?.playResolution(present(state).lastResolution,{instant:true})}else pendingReplay.current=state}
 async function endTurn(){
  if(!canPlan||busyRef.current)return;
  if(ready<living.length){
   // A preview never spends a turn. Require an explicit action from a
   // lone fighter. A larger party can draft its remaining guards at once.
   if(living.length===1||!ready)return;
   revise(guardRemaining(plan,living.map(a=>a.id)));
   setKind(order?.cast?'cast':'move');setUsingScroll(!!order?.scroll);setHover(null);
   return;
  }
  hints.submit(game.tower.mode==='coop'&&!controlledActorIds?[]:living.map(a=>a.id));
  busyRef.current=true;setBusy(true);setError('');try{if(onLockPlan){await onLockPlan();return}const checked=validatePlan(game,0,plan);await new Promise(resolve=>setTimeout(resolve,0));const next=resolveRound(game,[checked,localRival??chooseAIPlan(game,1)]);onChange(next,EMPTY,game);setHistory([]);setRedoHistory([]);setHover(null);setKind('move');const first=next.units.find(actor=>actor.owner===0&&alive(actor));setSelected(first?.id??null);setSpellId(first?.loadout[0]??'');setUsingScroll(false);playback(next)}catch(problem){setError((problem as Error).message)}finally{busyRef.current=false;setBusy(false)}}
 function continuePlanning(){setPlaying(false);setReview(false);setHover(null);const first=living[0];if(first)select(first.id)}
 const reader=useRef<MixReader>(null);
 const menuRef=useRef<HTMLDetailsElement>(null);
 const enemyRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  function dismiss(e:Event){
   const t=e.target as Node;
   if(menuRef.current&&!menuRef.current.contains(t))menuRef.current.open=false;
   if(!enemyRef.current?.contains(t))setEnemiesOpen(false);
  }
  function escape(e:KeyboardEvent){
   if(e.key!=='Escape'||(!enemiesOpen&&!menuRef.current?.open)||document.querySelector('dialog[open]'))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(menuRef.current?.open){menuRef.current.open=false;menuRef.current.querySelector('summary')?.focus()}
   if(enemiesOpen){setEnemiesOpen(false);enemyRef.current?.querySelector('button')?.focus()}
  }
  document.addEventListener('pointerdown',dismiss,true);window.addEventListener('keydown',escape,true);
  return ()=>{document.removeEventListener('pointerdown',dismiss,true);window.removeEventListener('keydown',escape,true)};
 },[enemiesOpen]);
 useEffect(()=>{setEnemiesOpen(false);if(menuRef.current)menuRef.current.open=false},[game.round,resolving]);
 useEffect(()=>{if(!enemiesOpen){setPreviewEnemyId(null);setScoutTarget(undefined)}},[enemiesOpen]);
 useEffect(()=>{setScoutTarget(undefined)},[scoutId,game.round,selected]);
 function leave(){audio.current?.cancel();onExit()}
 useEffect(()=>{const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape'&&comparing){event.preventDefault();setTrying(undefined);return}
 if(event.key==='Escape'&&studying){event.preventDefault();clearFocus();setFocus(x=>x+1);return}if(!canPlan||!unit)return;
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.altKey&&!((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]'))){
   event.preventDefault();if(event.shiftKey)redo();else undo();return;
 }
 if(!event.repeat&&event.key.toLowerCase()==='b'&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&corners.length&&!studying&&
    !(event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]')){
   event.preventDefault();if(bending)straight();else setCorner();return;
 }
 const command=gameShortcut(event);if(!command)return;event.preventDefault();if(command==='move'||command==='cancel'){
   if(command==='cancel'&&bending)backFromBend();
   else if(command==='cancel'&&hasAction(order))restart('action');
   else if(command==='cancel'||movementBudget(unit,game)>0)restart('move');
  }else if(command==='guard')guard();else if(command==='undo')undo();else{const id=availableUnitSpellIds(game,unit.id)[Number(command.slice(-1))-1];if(id)chooseSpell(id)}};window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown)},[canPlan,game,unit,plan,history,redoHistory,kind,usingScroll,order,studying,comparing,bendKey,bending,corners,via]);
 const boardRules=useMemo<BattlefieldSpellRules>(()=>({getSpell,effectiveSpell,spellForCast:(state,id,spell,scroll)=>battleSpell(previous&&state.version===previous.version?previous:game,id,spell,scroll??(id===selected&&usingScroll)),spellArea:(state,id,spell,target,from)=>spellArea(previous&&state.version===previous.version?previous:game,id,spell,target,from,resolving?game.lastResolution.find(event=>event.kind==='cast'&&event.unitId===id)?.scroll:(id===selected&&usingScroll?true:combinedPlan.orders.find(order=>order.unitId===id)?.scroll)),projectedVolley:(_state,player,draft)=>projectedVolley(reviewState(game),player,draft,false,{rules:previewRules})}),[game,previous,combinedPlan,selected,usingScroll,previewRules,resolving]);
 const battlefield=useMemo(()=><Board bend={bend} afterFields={view?.after.cells} onReadMode={setReadingMap} decisionStep={decision.step} onBack={comparing?()=>setTrying(undefined):studying?()=>{clearFocus();setHover(null)}:bending?backFromBend:canPlan&&!spectator&&(kind==='cast'||hasAction(order))?()=>restart(hasAction(order)?'action':'move'):undefined} planning={playPlan} studying={studying} trace={play} traceSelection={reading.actor} rosterHover={rosterHover} onFighterHover={hoverBoard} guide={guide} knownGuards={knownGuards} covered={view?.covered} landingAP={comparing?.kind==='lane'?comparing.cost:moveCost} frameEncounter enemyThreat={enemyThreat} previewEnemyId={previewEnemyId} spellRules={boardRules} state={presented} previousState={presentedPrevious} endgameZone={zone} previousEndgameZone={oldZone} plan={view&&(!view.trial||comparing)?{orders:view.orders}:combinedPlan} player={0} selected={selected} kind={kind} onCell={(q,r)=>cell({q,r})} interactive={canPlan} resolving={resolving} playback={{phase,active:playing,key:run,clock:playbackControl.clock}} onReplay={()=>previous&&playback(game)} legalTargets={targets} affectedTargets={boardArea} aimTarget={boardAim} forecast={comparing||counterTrial||joinTrial||lesson||studying||actorPlan?.meeting||actorPlan?.kind==='fizzle'?null:forecast} spellId={counterTrial?.spellId??joinTrial?.spellId??(kind==='cast'?chosen?.id:undefined)} onPreviewCell={p=>{if(!studying)setHover(old=>old&&p&&same(old,p)?old:p)}} onInspectUnit={setInspection} focusRequest={focus} boardRadius={game.boardRadius} presentationOnlyRules sharedAlliedOrders={!!onLockPlan||spectator} teamCamera={teamCamera} sharedMarks={sharedMarks} onMarkHover={setMarkHover} controllableUnitIds={game.units.filter(actor=>actor.owner===0&&owns(actor.id)).map(actor=>actor.id)} unitPresentation={Object.fromEntries(game.units.map(actor=>[actor.id,{color:SIDES[sideOf(actor.owner===0,owns(actor.id))].color,label:actor.owner===0?spectator&&inSquad(actor.id)?watchedParty:owns(actor.id)?'Your party':allyNames[actor.id]??'Ally':'Enemy party',name:actorName(actor),creatureId:actor.creatureId}]))}/>,[bend,bendKey,play,reading.actor,rosterHover,game,presented,presentedPrevious,zone,oldZone,combinedPlan,controlledActorIds,selected,kind,canPlan,resolving,phase,playing,run,previous,targets,boardArea,boardAim,chosen?.id,order,plan,focus,sound,boardRules,forecast,spectator,spectatorName,enemyThreat,previewEnemyId,sharedMarks,allyNames,guide,moveCost,view,playPlan,studying,joinTrial,counterTrial,comparing]);
 const commandSpells:TowerCommandSpell[]=unit?availableUnitSpellIds(game,unit.id).filter(id=>!usingScroll||id!==chosen?.id).map(id=>({...referenceSpellRow(getSpell(id),{championId:unit.championId,affinities:unit.affinities,statuses:unit.statuses},game.spellModel),...castAvailability(game,unit.id,id,false,order?.move),ap:spellAP(id)+(bending&&chosen?.id===id?BEND_AP:0),recovery:unit.cooldowns[id]})):[];
 if(unit&&usingScroll&&chosen)commandSpells.push({...towerScrollCommand(game,unit.id,chosen.id),...castAvailability(game,unit.id,chosen.id,true,order?.move),ap:1});
 // The resolved draft already includes protection, movement and team hits.
 // Avoid a second, less complete estimate in the same decision.
 const needImpact=canPlan&&!planResult&&!bending&&!order?.via;
 const targetImpact=useMemo(()=>needImpact&&kind==='cast'&&aim?targetImpactPreview(reviewState(game),0,combinedPlan,selected,chosen?.id,aim,{healingTax:towerHealingTax(game),rules:previewRules,selectedScroll:usingScroll?true:undefined}):null,[game,needImpact,kind,combinedPlan,selected,chosen?.id,aim,usingScroll,previewRules]);
 const Command=lesson?TowerTurns:BattleCommandV41;
 const done=hasAction(order);
 const struck=order?.strike&&game.units.find(actor=>actor.id===order.strike);
 const reachable=unit&&!resolving&&canPlan?strikeChoices(game,unit.id,order?.move):[];
 const melee=reachable.length&&(!lesson||!done)?<div className="hx-strikes" role="group" aria-label="Melee">
  {reachable.map(enemy=><button type="button" key={enemy.id} aria-pressed={order?.strike===enemy.id}
    onClick={()=>strike(enemy.id)} onPointerEnter={()=>setPreviewEnemyId(enemy.id)} onPointerLeave={()=>setPreviewEnemyId(null)}
    data-tip={`No Flux or cooldown. Hits after movement if still adjacent. Guard and Ward block damage. ${CRIT_PERCENT}% chance of +1 damage.`}>
    <svg viewBox="0 0 20 20" width="21" height="21" aria-hidden="true"><path fill="#fff3cd" d="M17 1h2v5L9 16l-5-5L14 1Z"/><path fill="#abc7d8" d="M18 2v4L9 15l-2-2Z"/><path fill="#edb34d" d="M3 8l9 9-2 2-3-3-4 4-3-3 4-4-3-3Z"/></svg>
    <b>Strike · 1 AP</b><span>{actorName(enemy)}</span><strong>{STRIKE_DAMAGE} DMG</strong>
  </button>)}
 </div>:undefined;
 const formation=game.tower.fixed&&unit?view:undefined;
 const place=formation?.positioned.find(u=>u.id===unit?.id);
 const nearby=place&&formation?formation.positioned.filter(v=>distance(v,place)===1&&!projection.some(o=>o.unitId===v.id&&o.guard)):[];
 const guardian=unit&&formation?.covered.get(unit.id);
 const guardDetail=game.tower.fixed?'Block 1 hit point for you and adjacent allies after movement. Multiple Guards never stack. Only you resist a push and regain 1 extra Flux.'+
   (game.tower.stage&&unit?' A shot bent through '+actorName(unit)+' borrows '+guardElement(unit)+'.':'')+
   (nearby.length?' Covers '+nearby.map(actorName).join(', ')+'.':''):undefined;
 const nextActor=done&&living.find(actor=>!plan.orders.some(o=>o.unitId===actor.id&&(o.cast||o.guard||o.strike)));
 const planned=order?.move??unit,unsafe=planned&&lesson?.marks.has(planned.q+','+planned.r);
 const focusTarget=order?.cast&&game.units.find(actor=>alive(actor)&&same(actor,order.cast!));
 const touch=hover&&game.cells.find(c=>same(c,hover));
 const terrain=touch?surfaceLine(touch):undefined;
 const moment=useMemo(()=>resolving?towerMoment(game,game.units.filter(u=>u.owner===0&&inSquad(u.id)).map(u=>u.id)):undefined,[game,resolving,controlledActorIds]);
 const aimTile=forecast?.cells.find(c=>same(c,forecast.aim));
 const mixed=aimTile&&aimTile.elements.length>1?aimTile:undefined;
 const previousGround=mixed&&game.cells.find(c=>same(c,mixed))?.terrain;
 // Freeze the reference on exactly the recipe the player is following,
 // including revealed shots, intercepts and fields spent during the turn.
 const read=touch??boardAim??unit;
 const liveField=(resolving?play?.contact?.id:playPlan?.contact?.id)
  ??(read&&activeField((view?.after??game).cells.find(c=>same(c,read))))
  ??(!resolving&&mixed?.field||undefined);
 const compactCue=playPlan?.contact&&reactionCue(playPlan.contact.id,playPlan.contact.refresh);
 const caption=()=>{
  if(resolving&&play&&resolvedTurn)return <TraceHeadline trace={resolvedTurn} play={play} phase={phase} review={review}/>;
  if(spectator)return undefined;
  if(resolving){
   if(review)return game.winner===0?'Room cleared':game.winner!==null?'Battle over':undefined;
   if(phase==='cast'&&moment?.meeting)return 'Spells collide → '+moment.title;
   if(phase==='move')return 'Everyone moves first';
   if(phase==='cast')return 'Both sides cast together';
   const effect=moment?.elements.length&&moment.elements.length>1?combinationFor(moment.elements):undefined;
   if(effect&&phase==='impact')return <MixSignal field={effect.id}/>;
   return undefined;
  }
  if(game.winner!==null)return undefined;
  if(readingMap==='enemy')return 'Enemy reach · possible moves and spells';
  if(readingMap==='terrain')return 'Inspect tiles · numbers show rounds left';
  if(comparing)return <span className="pt-signal" data-comparison={comparing.kind}>
   <span>{comparing.reason.split('\n')[0]}</span><strong>Click to use · Esc to return</strong></span>;
  if(rehearsal&&!studying&&unit){
   const cast=spellAP(rehearsal.spellId);
   return <span data-rehearsal="" data-tip="This tries both steps. Choose a move, then aim. Nothing is sent until you choose.">
    <b>Preview · {rehearsal.hit}</b> · {rehearsal.move?'Move '+(rehearsal.ap-cast)+' + ':''}{ink(rehearsal.spell)} {cast} · <b>{staminaLeft(unit)-rehearsal.ap} AP left</b>
   </span>;
  }
  if(bending&&!studying&&unit&&chosen){
   if(via&&hover&&view&&playPlan&&(actorPlan?.meeting||playPlan.warning||playPlan.contact))
    return <PlanSignal view={view} play={playPlan} following={false} cycle={cycleMix}/>;
   if(via&&friendly.length)return <strong className="tc-warning">Allies in the blast</strong>;
   const element=bend?.carried;
   const ingredients=spellElements(chosen);
   const mix=element&&!ingredients.includes(element)&&combinationFor([...ingredients,element]);
   const friend=bend?.relayId&&game.units.find(a=>a.id===bend.relayId);
   if(mix&&turnAt)return <span data-bend-source="" data-tip={bendTip}>
    {friend?actorName(friend):formatTile(turnAt,game.boardRadius)} · <b>{ink(mix.name)}</b> · {ink(towerRule(mix.id))}
   </span>;
   if(element&&turnAt)return <span data-tip={bendTip}><b>{ink(element[0].toUpperCase()+element.slice(1))} already in shot</b> · {picking?'choose a corner':'choose a landing'}</span>;
   if(picking)return <span data-tip={bendTip}><b>Pick a corner</b> · borrow a field or a friend’s Guard</span>;
   if(via)return <span data-tip={bendTip}><b>Via {formatTile(via,game.boardRadius)}</b> · choose a landing · {spellAP(chosen.id)+BEND_AP} AP</span>;
  }
  if(!studying&&markHover&&unit&&(decision.step==='aim'||decision.step==='move')&&
     !game.units.some(u=>kind==='move'&&alive(u)&&same(u,markHover))&&!targets.some(p=>same(p,markHover))){
   const reason=explainTile(game,unit,order,decision,spellId,usingScroll,markHover);
   if(reason)return <span className="tc-warning">{ink(reason)}</span>;
  }
  if(!studying&&decision.step==='move'&&unit&&hover&&targets.some(t=>same(t,hover))){
   const p=landingPreview(game,unit,hover,actorPlan?.release,view?.after);
   const incoming=lesson?.marks.has(hover.q+','+hover.r)||sharedMarks?.get(hover.q+','+hover.r)?.danger;
   const field=p.field&&fieldNote(p.field.ice&&p.field.terrain==='water'?'ice':p.field.terrain,!!game.tower.fixed);
   const effect=incoming&&!p.danger?'In enemy aim':p.effect;
   const time=p.rounds?p.rounds+' more turn'+(p.rounds===1?'':'s'):'ends now';
   const crowded=playPlan?.crowdedTiles.has(hover.q+','+hover.r);
   const hint=crowded?'Crowded · spells cost 2 HP':field?field.name+' · '+time:terrain?.[0];
   return <span data-landing-preview="" data-danger={p.danger||!!incoming||crowded}
    data-tip={['Before your action · includes visible plans only',hint,crowded&&crowdTip,field?.rule,landingNote?.text].filter(Boolean).join('\n')}>
    {effect&&<><b>{effect}</b> · </>}{!p.blocked&&<>{p.price} AP · {p.left} left{hint&&<> · {ink(hint)}</>}</>}
   </span>;
  }
  if(!studying&&unit&&view?.pressed.has(unit.id)&&!actorPlan?.crowded&&!done&&!reply&&!hover)
   return <span className="pt-signal" data-tip={crowdTip}><strong className="pt-risk">Crowded</strong><span>Spread out, Strike or Guard</span></span>;
  if(reply&&canPlan&&!hover&&!studying&&!joinTrial&&!enemiesOpen&&!locked)return replyHint??<ScoutPlayButton play={reply}
   onPreview={order=>setPreviewReply(!!order)}
   onChoose={()=>{
    if(ground){
     audio.current?.playUi('select');
     if(ground.order.guard)guard();
     else cell(ground.order.cast??ground.order.move!);
     return;
    }
    setHover(null);clearFocus();setUsingScroll(false);setKind(reply.order.cast?'cast':'move');
    if(reply.order.spellId)setSpellId(reply.order.spellId);
    audio.current?.playUi('select');edit(reply.order);
   }}/>;
  if(borrow&&chosen&&!studying&&!hover&&!mixFocus&&!previewLink&&!playPlan?.warning&&!playPlan?.contact){
   const ally=borrow.relayId&&game.units.find(a=>a.id===borrow.relayId);
   const name=ally?actorName(ally):formatTile(borrow.via,game.boardRadius);
   return hints.hint('bend','.hx-bend')??<button type="button" className="hx-guard-focus hx-bend-example"
    data-tip={towerRule(borrow.field.id)+' · '+bendTip} onClick={()=>setCorner(borrow.via)}>
    Bend via {name} → {ink(borrow.field.name)} · +1 AP
   </button>;
  }
  if(view&&playPlan&&(playPlan.warning||playPlan.contact||studying&&playPlan.card||playPlan.count&&playPlan.card?.actor.kind==='cast'))
   return <PlanSignal view={view} play={playPlan} cycle={cycleMix} following={studying} onReturn={mixFocus&&studying?()=>{clearFocus();setHover(null);setFocus(v=>v+1)}:undefined}/>;
  if(locked)return onUnlockPlan?'Ready · watching the team':networkStatus??'Sending orders…';
  if(!unit)return 'Your allies can still win';
  if(decision.step==='act'&&decision.reason)return reachable.length?'Strike an adjacent enemy or Guard':ink(decision.reason);
  const rooted=movementBudget(unit,game)===0;
  if(rooted&&!done&&kind==='move')return <><b>Rooted</b> · {unsafe?'Guard to take less damage or cast from here':'Choose a spell or Guard'}</>;
  if(intel?.mixture&&!lesson&&!view)return <><b>Intercept → {ink(intel.mixture.name)}</b> · {ink(game.tower.fixed?towerRule(intel.mixture.id):intel.mixture.shortRule)}</>;
  if(intel&&!lesson&&landing){
   const marked=sharedMarks?.get(landing.q+','+landing.r);
   if(marked?.rule==='Scouted target · effect unknown')return <><b>Targeted hex</b> · effect unknown</>;
   if(marked?.danger)return <strong className="tc-warning">{ink(marked.name)} aimed here · {rooted?'Guard or intercept':'move clear or intercept'}</strong>;
   const threat=sharedMarks?.get(unit.q+','+unit.r);
   if(threat?.danger&&threat.rule!=='Scouted target · effect unknown'&&kind==='move')return <>Clear of {ink(threat.name)}</>;
  }
  if(struck)return 'Strike '+actorName(struck)+' · misses if they move out of reach';
  if(order?.guard&&unit&&game.tower.stage&&game.units.some(a=>a.owner===0&&alive(a)&&a.id!==unit.id)){
   const offered=guardElement(unit);
   const incoming=view?.trace.actors.find(a=>a.relayId===unit.id);
   return <span data-tip={guardDetail}>{incoming?<><b>{incoming.label}</b> borrows</>:<>Bend through <b>{actorName(unit)}</b> for</>} {ink(offered[0].toUpperCase()+offered.slice(1))}{nearby.length?' · covers '+nearby.length:''}</span>;
  }
  if(order?.guard&&nearby.length)return 'Guard covers '+(nearby.length===1?actorName(nearby[0]):nearby.length+' allies')+' · block 1 each';
  if(lesson&&done)return preview?.moment?.meeting?'Shots collide · target hits cancel':sharing?'Choose Ready to wait for friends':order?.cast?'Press Play to cast '+(focusTarget?'at '+actorName(focusTarget):chosen?.name??''):'Play turn when ready';
  if(lesson&&preview?.moment?.meeting)return 'Shots meet → '+preview.moment.title;
  if(lesson&&unsafe&&counter)return kind==='move'?'Dodge the red tiles or intercept the shot':chosen?.id===counter.spellId?'Aim at the attacker to intercept':'Your tile is under fire';
  if(lesson&&unsafe)return <strong className="tc-warning">{order?.move?'Incoming spell at your landing':rooted?'Red tiles will be hit · Guard to take less damage':'Red tiles will be hit · move clear'}</strong>;
  if(kind==='cast'&&!commandSpells.find(c=>c.spell.id===chosen?.id)?.available&&chosen)return commandSpells.find(c=>c.spell.id===chosen.id)?.reason;
  if(game.tower.fixed&&kind==='cast'&&!friendly.length&&mixed&&!forecast?.clashes.length&&!link)return <MixSignal field={mixed.field} before={previousGround}/>;
  if(game.tower.fixed&&kind==='move'&&touch?.ttl&&(combinationById(touch.terrain)?.elements.length??0)>1)return <MixSignal field={touch.terrain}/>;
  if(terrain&&kind==='move')return <><b>{terrain[0]}</b> · {terrain[1]}</>;
  if(guardian&&kind==='move')return <>{actorName(guardian)} guards you · block 1</>;
  if(lesson&&kind==='move'){
   const rivals=game.units.filter(a=>a.owner===1&&alive(a));
   if(lessonHint)return <b>Defeat {rivals.length===1?actorName(rivals[0]):'all rivals'}</b>;
   if(cue?.kind==='move'&&game.round===1){
    const trade=openingTrade(opening?.move,opening?.stay);
    if(trade&&rivals.length===1)return <span data-opening-trade=""><b>Defeat {actorName(rivals[0])}</b> · <strong className="tt-teal">Move {trade.extra} AP · centre hit +{trade.damage} damage</strong></span>;
    const why=opening?.move&&!opening.stay?'Move into range':
     opening?.move&&opening.stay&&opening.move.after<opening.stay.after?'Follow the footprints or cast from here':'Move to a teal dot or choose a spell';
    return <><b>Defeat {rivals.length===1?actorName(rivals[0]):'all rivals'}</b> · <strong className="tt-teal">{why}</strong></>;
   }
   return cue||link?.effect.combo?'Follow the footprints or cast from here':'Choose a spell or Guard';
  }
  if(lesson&&guide?.suggested)return cue?.kind==='aid'?'Choose a teammate or yourself':<><b>Aim {ink(chosen?.name)}</b> · pick a gold diamond</>;
  if(lesson)return chosen?.damage?'Pick a rival inside the gold edge':'Aim at a friend or yourself';
  if(forecast?.clashes.length)return 'Shots meet before their targets';
  if(kind==='cast'&&friendly.length)return <strong className="tc-warning">Allies in the blast</strong>;
  if(playPlan?.combo||targetImpact?.targets.some(t=>t.combo))return <><b>Combo +1</b> · if the target stays</>;
  if(decision.step==='aim'&&!aim)return <>Pick a gold diamond · <b>{ink(chosen?.name)}</b></>;
  if(nextActor)return <><b>{actorName(nextActor)}</b> still needs an order</>;
  if(ready===living.length)return sharing?'Ready locks your plan for the team':'All orders set · end turn';
  if(kind==='cast')return usingScroll?'One cast · the scroll is consumed on release':'Aim where the rival will land';
  if(intel?.cards.length===1){
   const c=intel.cards[0],actor=game.units.find(u=>u.id===c.id);
   if(c.seat===-1&&actor&&game.tower.stage===4)return <>
    <button className="hx-guard-focus" type="button" data-tip={'Show '+actorName(actor)+' · '+formatTile(actor,game.boardRadius)+' · Guard blocks 1 damage'}
     onFocus={()=>hoverRoster(actor.id)} onBlur={()=>hoverRoster(null)} onPointerEnter={()=>hoverRoster(actor.id)} onPointerLeave={()=>hoverRoster(null)}
     onClick={()=>teamCamera.current?.(c.focus)}>{actorName(actor)} Guards here</button>
    {' · '}{pairPossible?hints.hint('pair','.hx-guard-focus')??'Aim two elements at this hex':'Blocks 1 damage'}
   </>;
   if(c.mode)return <><b>{actor&&actorName(actor)}</b> · {c.destination?'Moves to '+c.destination:c.aim?'Target '+c.aim+' · effect unknown':ink(c.label)}</>;
   return <>{actor&&actorName(actor)}{c.destination?' moves to '+c.destination:''} · <b>{ink(c.label)}</b>{c.aim?' at '+c.aim:c.guard?' blocks 1 damage':''}</>;
  }
  const layout=game.round===1?towerEncounter(game.tower):undefined;
  if(layout)return <><b>{layout.name}</b> · {layout.hint}</>;
  if(unit.charmId&&game.round===1)return towerCharm(unit.charmId).name+' · '+towerCharm(unit.charmId).description;
  if(unit.scrollSpellId&&!unit.spentScroll)return 'Scroll · 1 AP, no Flux';
  const env=game.tower.environment;
  if(game.round===1&&env&&env!=='plain')return {flooded:'Flood · 2 movement to enter or leave',embers:'Embers · end here and take 1 damage',draft:'Current · start here for +1 movement'}[env];
  return 'Move to a teal dot or choose a spell';
 };
 const foes=shown.units.filter(a=>a.owner===1&&alive(a));
 const seen=intel?.cards[0],reunited=intel?.cards.find(card=>card.regroup);
 const phaseBar=<BattlePhaseHeader caption={caption()} round={resolving||game.winner!==null?previous?.round??game.round:game.round} context={title} phase={resolving?phase:game.winner!==null?'settle':'planning'} planned={ready} total={living.length} enemiesOpen={enemiesOpen} onToggleEnemies={()=>setEnemiesOpen(!enemiesOpen)}/>;
 return <ReactionReader.Provider value={reader}><main id="battle" data-decision={decision.step} className="s18-game c19-game c20-game s18-in-battle t22-battle t23-battle bc41-battle td-combat" data-plan={!!view||undefined} data-trace={resolving&&!!resolvedTurn||undefined} data-review={review||undefined} data-playing={playing&&!spectator} data-training={game.tower.training} data-spectator={spectator} data-large-battle={game.units.length>8} data-crowded={game.units.length>16}>
 <div className="s18-header c19-header" data-enemies-open={enemiesOpen}>
   <details className="ff-menu" ref={menuRef}><summary>Menu</summary>
     <nav aria-label="Battle controls" onClick={e=>{if((e.target as HTMLElement).closest("button")&&menuRef.current)menuRef.current.open=false}}><button disabled={busy} onClick={leave}>{spectator?'My squad':'Tower'}</button><CombatReferenceButton tower stage={game.tower.stage} reader={reader} formation={usesFormation(game.tower)} pace={game.pace} initialField={liveField} spellModel={game.spellModel} caster={unit?{championId:unit.championId,creatureId:unit.creatureId,affinities:unit.affinities,learnedSpells:game.tower.learnedSpells,statuses:unit.statuses,name:actorName(unit)}:undefined} spellIds={unit?availableUnitSpellIds(game,unit.id):undefined} onOpenChange={setReferenceOpen}/><button onClick={()=>setRulesOpen(true)} aria-label="Battle help and animation settings">Help & settings</button>{previous&&!resolving&&!spectator&&<button onClick={()=>setReportOpen(true)}>Report</button>}<button onClick={()=>void toggleSound()} aria-label={sound?'Mute sound':'Enable sound'} aria-pressed={sound}>{sound?'♪ On':'♪ Off'}</button></nav>
   </details>
   {!rail&&!resolving&&<button type="button" className="hx-how" aria-label="How to play" aria-keyshortcuts="?" data-tip="How to play · ?" onClick={()=>setRulesOpen(true)}>?</button>}
   {rail??phaseBar}
   {!rail&&<div className="ff-enemy" ref={enemyRef}>
     <button type="button" className="ff-rivals" data-regroup={!!reunited||undefined} data-tip={reunited?'Regrouped · free opening plan for '+(foes.find(f=>f.id===reunited.id)?.displayName??'one rival')+'.'+(scoutReady?' You can still scout another rival.':''):undefined} aria-expanded={enemiesOpen} aria-label={'Enemies · '+foes.length+(scoutReady?' · Scout':'')} onClick={()=>setEnemiesOpen(!enemiesOpen)}>
       <SideBadge side="foe"/>{scoutReady?'Scout':foes.length===1?actorName(foes[0]):'Enemies'}
       {reunited&&!scoutId?<span>Regroup · {ink(reunited.label)}</span>:scoutReady?<span>{intel?.cards.some(c=>c.mode)?'Complete · 1 AP':'1–2 AP'}</span>:seen&&!game.tower.training?<span>{ink(seen.destination&&seen.mode==='move'?'↝ '+seen.destination:seen.aim&&seen.mode==='aim'?'◎ '+seen.aim:seen.label)}{(intel?.cards.length??0)>1?' +'+(intel!.cards.length-1):''}</span>:foes.length!==1?<b>{foes.length}</b>:seen&&<span>{ink(seen.label)}</span>}
     </button>
     <aside className="s18-opponents" aria-label="Enemy party" data-many={shown.units.filter(actor=>actor.owner===1).length>2}><header><strong>Enemy party</strong><button aria-label="Close enemies" onClick={()=>setEnemiesOpen(false)}>×</button></header>{shown?.units.filter(actor=>actor.owner===1).map(actor=><Fragment key={actor.id}><section data-related={boardHover===actor.id||undefined} className={`s18-opponent-company c19-enemy ${alive(actor)?'':'is-eliminated'}`} style={{'--seat':'#a94230'} as CSSProperties}><button data-tip={[actorName(actor),actor.creatureId?getCreature(actor.creatureId).role:getChampion(actor.championId).race,...availableUnitSpellIds(shown,actor.id).map(id=>getSpell(id).name)].join(" · ")} onPointerEnter={()=>alive(actor)&&setPreviewEnemyId(actor.id)} onPointerLeave={()=>setPreviewEnemyId(null)} onFocus={()=>alive(actor)&&setPreviewEnemyId(actor.id)} onBlur={()=>setPreviewEnemyId(null)} onClick={()=>setInspection(actor.id)} aria-label={`Inspect ${actorName(actor)}, ${actor.hp} health`}><Portrait unit={actor} size={48}/><span className="td-enemy-head"><strong><SideBadge side="foe"/>{actorName(actor)}</strong><small>{actor.creatureId?getCreature(actor.creatureId).role:getChampion(actor.championId).race}</small>{alive(actor)?<CombatVitals unit={actor}/>:<small>Defeated</small>}</span>{alive(actor)&&!resolving&&<EnemyKit actor={actor} game={shown}/>}</button>{alive(actor)&&!resolving&&(()=>{
  const card=intel?.cards.find(c=>c.id===actor.id);
  return <ScoutButton revealed={!!game.tower.training||card?.seat===-1} name={actorName(actor)} card={card} ally={!!card&&actor.id!==scoutId} enabled={canPlan} ready={scoutReady} afford={spareAP>=1} open={scoutTarget===actor.id}
    onOpen={()=>setScoutTarget(id=>id===actor.id?undefined:actor.id)} onFocus={entry=>{teamCamera.current?.([...entry.focus,...(unit?[unit]:[])]);setEnemiesOpen(false)}}/>;
 })()}<StatusChips stage={game.tower.stage} statuses={actor.statuses} label={`${actorName(actor)} conditions`}/></section>{alive(actor)&&canPlan&&scoutReady&&(()=>{
 const card=intel?.cards.find(c=>c.id===actor.id);
 return (card?!!card.mode:scoutTarget===actor.id)&&<ScoutChoices name={actorName(actor)} spare={spareAP} assist={!!card} onScout={mode=>{scout(actor.id,mode);setEnemiesOpen(false)}}/>;
})()}</Fragment>)}</aside></div>}{rail&&playing&&<PlaybackControlsV44 clock={playbackControl.clock}/>}{squadMenu}
 {networkStatus&&(!rail||networkStatus.startsWith('Reconnecting'))&&<div className="t22-network-status" role="status"><span>{networkStatus}</span>{!spectator&&locked&&onUnlockPlan&&<button onClick={()=>void onUnlockPlan()}>Edit orders</button>}</div>}</div>{(error||notice)&&<div className={`s18-message ${error?'is-error':''}`} role={error?'alert':'status'}><span>{ink(error||notice)}</span><button aria-label="Dismiss message" onClick={()=>{setError('');setNotice('')}}>×</button></div>}
<div className="s18-workspace" data-watching={spectator||undefined} data-enemies-open={enemiesOpen} data-player-count="2" data-party={living.length}><aside className="s18-orders"><header><strong>{spectator?watchedParty:game.tower.training?'Defeat the rivals':'Your party'}</strong>{spectator&&<span>Watching</span>}</header>{(!game.tower.training||spectator)&&<div className="s18-unit-tabs" data-team={spectator?'ally':'mine'} data-count={shown.units.filter(actor=>actor.owner===0&&inSquad(actor.id)).length}>{shown?.units.filter(actor=>actor.owner===0&&inSquad(actor.id)).map(actor=>{const queued=combinedPlan.orders.find(entry=>entry.unitId===actor.id);return <button key={actor.id} data-related={boardHover===actor.id||undefined} onPointerEnter={()=>hoverRoster(actor.id)} onPointerLeave={()=>hoverRoster(null)} onFocus={()=>hoverRoster(actor.id)} onBlur={()=>hoverRoster(null)} disabled={resolving||(!spectator&&!alive(actor))} aria-pressed={selected===actor.id} data-ready={!!(queued?.cast||queued?.guard||queued?.strike)} data-next={nextActor&&nextActor.id===actor.id} aria-label={`${actorName(actor)}. ${actor.hp} health. ${queuedOrderLabel(reviewState(game),combinedPlan,actor.id)}`} onClick={()=>spectator?setInspection(actor.id):select(actor.id)}><Portrait unit={actor}/><strong>{actorName(actor)}</strong><span className="bm-squad-mark" aria-hidden="true"><SideBadge side={spectator?'ally':'mine'}/></span>{alive(actor)?<CombatVitals unit={actor}/>:<small>Defeated</small>}{!spectator&&!resolving&&game.winner===null&&<span className="s18-queued-action">{queuedOrderLabel(reviewState(game),combinedPlan,actor.id)}</span>}</button>})}</div>}
   {!spectator&&controlledActorIds&&shown.units.some(actor=>actor.owner===0&&!owns(actor.id))&&<details className="t23-allied-squads"><summary><SideBadge side="ally"/><span>Allies · {shown.units.filter(actor=>actor.owner===0&&!owns(actor.id)&&alive(actor)).length} standing</span></summary><div>{shown.units.filter(actor=>actor.owner===0&&!owns(actor.id)).map(actor=><button type="button" key={actor.id} data-related={boardHover===actor.id||undefined} onPointerEnter={()=>hoverRoster(actor.id)} onPointerLeave={()=>hoverRoster(null)} onFocus={()=>hoverRoster(actor.id)} onBlur={()=>hoverRoster(null)} onClick={()=>setInspection(actor.id)}><Portrait unit={actor} size={32}/><span><strong>{actorName(actor)}</strong><small>{allyNames[actor.id]??'Ally'} · {actor.hp}/{actor.maxHp} HP</small></span></button>)}</div></details>}{spectator?<section className="t23-watch-panel"><h2>{game.winner===null?'Watching live':game.winner===0?'Room cleared':'Squad defeated'}</h2><p>{game.winner===null?'Their orders and resolved rounds update here. You can inspect fighters without changing their plans.':'They are reviewing the result.'}</p>{previous&&<><button onClick={()=>setReportOpen(true)}>Round report</button>{!playing&&<button onClick={()=>playback(game)}>Replay last round</button>}</>}{playing&&!rail&&<PlaybackControlsV44 clock={playbackControl.clock}/>}<button className="s18-primary" onClick={onExit}>Return to my squad</button></section>:resolving?<section className="s18-resolution c20-resolution">
    <h2>{playing?({move:'Movement',cast:'Casting',impact:'Elemental effects',settle:'Results'}[phase]):game.winner===null?`Round ${previous?.round??Math.max(1,game.round-1)} complete`:game.winner===0?finalRoom?'Tower cleared':'Room cleared':game.winner==='draw'?'Both parties fell':'Run ended'}</h2>
    {review&&resolvedTurn&&play?<TraceReview advise={spectator||locked||game.winner!==null?undefined:game.tower.training?'training':'scout'} portrait={a=><Portrait unit={a.unit} size={26}/>} trace={resolvedTurn} play={play} select={selectAction} pick={contact=>readPlay({contact})} inspect={setInspection}/>:!rail&&<PhaseHighlights state={reviewState(game)} phase={phase}/>}
    {review?<div className="c20-review-actions"><button className="s18-primary" disabled={busy} onClick={game.winner===null?continuePlanning:onFinish}>{game.winner===null?`Plan round ${game.round}`:game.winner===0?finalRoom?'Finish climb':'Choose reward':'See run'}</button><div className="c20-review-tools"><button onClick={()=>setReportOpen(true)} aria-label="Round report">Report</button><button disabled={!previous} onClick={()=>playback(game)}>Replay</button></div></div>:!rail&&<PlaybackControlsV44 clock={playbackControl.clock}/>}
   </section>:game.winner!==null?<section className="s18-result c20-result">
    <h2>{game.winner===0?finalRoom?'Tower cleared':'Room cleared':game.winner==='draw'?'Both parties fell':'Run ended'}</h2>{game.winner===0&&!finalRoom&&<p>Health carries over.</p>}
    <button className="s18-primary" onClick={onFinish}>{game.winner===0?finalRoom?'Finish climb':'Choose reward':'See run'}</button><button onClick={()=>setReportOpen(true)}>Round report</button>
   </section>:unit&&alive(unit)?<Command via={order?.via} bendStep={bending?picking?'corner':'target':undefined}
    bend={corners.length>0?<button className="hx-bend" type="button" aria-pressed={bending} aria-keyshortcuts="B"
      data-tip={bendTip+'  B · toggle Bend. Esc · back one step.'} onClick={()=>bending?straight():setCorner()}>
      <b>Bend</b><small>{bending?'Cancel':'+'+BEND_AP+' AP'}</small>
    </button>:undefined} crowded={view?.pressed.has(unit.id)} commitDisabled={ready<living.length&&(living.length===1||ready===0)} guardDetail={guardDetail} stamina={<><TowerStamina unit={unit} move={comparing?.kind==='lane'?comparing.cost:moveCost} action={bending&&chosen?spellAP(chosen.id)+BEND_AP:actionAP(order)}/>
    {view?.pressed.has(unit.id)&&!order?.guard&&!order?.strike?<small className="hx-formation" data-risk="true" tabIndex={0} data-tip={crowdTip}>{game.tower.stage?'Crowded · cast −2 HP · hit, heal or recover ≤1':'Crowded · cast −2 HP · hit or heal ≤1'}</small>:
     game.tower.practice&&game.tower.mode==='solo'&&game.round===1&&unit.statuses.ward?<small className="hx-formation" tabIndex={0} data-tip="One squad starts with Ward for up to 3 turns. When it runs out, land a damaging spell or Strike to block 1 damage next turn.">Ward {unit.statuses.ward.power} · hit to renew 1</small>:
     !game.tower.stage&&usesFormation(game.tower)&&game.tower.mode==='solo'&&game.round===1&&unit.statuses.ward&&<small className="hx-formation" tabIndex={0} data-tip={'One squad starts with Ward '+singleWard+' for 3 turns. The first damaging volley spends it. River stone adds 2.'}>Opening Ward · {unit.statuses.ward.power} block</small>}
    </>} guide={lesson?{hint:lessonHint,cue:preferredPartner&&link&&kind==='cast'&&cue&&same(cue.at,link.at)?undefined:cue,opening:lessonHint?undefined:opening,compare:setCompare,combine:link?.effect.combo&&cue&&kind==='cast'&&same(link.at,cue.at)?(partner?'With '+(allyNames[partner.id]??actorName(partner)):'Use the field')+' · +1':undefined,choose:cell,reopen:restart,moveCost,cueCost:cue?.kind==='move'?movementAP(game,unit,cue.at):undefined,life:preview?.life,names:Object.fromEntries(view?.trace.actors.map(a=>[a.id,a.label])??[]),actionCost:actionAP(order),suggested:!!view?.trial,moment:preview?.moment,changes:preview?.changes,counter,cooperative:sharing,noTarget:kind==='cast'&&!example&&!!chosen?.damage,focusName:focusTarget?actorName(focusTarget):undefined}:undefined} spellModel={game.spellModel} name={actorName(unit)} identity={unit.creatureId?getCreature(unit.creatureId).family:getChampion(unit.championId).race} portrait={<Portrait unit={unit} size={72}/>} unit={unit} spells={commandSpells} selectedSpellId={chosen?.id} kind={kind} movement={movementBudget(unit,game)} disabled={!canPlan} locked={locked}
    order={order} melee={melee} strikeName={struck?actorName(struck):undefined} formatPoint={point=>formatTile(point,game.boardRadius)} spellName={id=>`${getSpell(id).name}${order?.scroll&&order.spellId===id?' scroll':''}`} onInspect={()=>setInspection(unit.id)} onMove={()=>restart('move')} onGuard={guard} onSpell={id=>chooseSpell(id,usingScroll&&id===unit.scrollSpellId)} onCancelMove={cancelMove} onClear={()=>restart('move')} onEditAction={done?()=>restart('action'):undefined} decision={decision} onNext={nextToPlan} onUndo={undo} onRedo={redo} canUndo={history.length>0} canRedo={redoHistory.length>0} canNext={living.length>1} nextActor={nextActor?actorName(nextActor):undefined} onCommit={()=>void endTurn()} commitLabel={locked?(onUnlockPlan?'Ready':networkStatus?.startsWith('Reconnecting')?'Reconnecting':'Sending…'):busy?'Sending…':ready>0&&ready<living.length?'Guard rest':sharing?'Ready':lesson?'Play turn':'End turn'} commitNote={ready>0&&ready<living.length?'Review before playing':''}
    aim={aim} areaCount={area.length} friendlyNames={friendly.map(actorName)} impact={planResult?null:targetImpact} outcome={planResult} compactEffect={compactCue?compactCue.name+' · '+(playPlan?.contact?.kind==='flight'?'Shots stop':compactCue.effect):undefined} extra={<>{unit.charmId&&<small tabIndex={0} data-tip={towerCharm(unit.charmId).description}>{towerCharm(unit.charmId).name}</small>}{unit.scrollSpellId&&!unit.spentScroll&&<button type="button" className="t45-scroll-action" data-tip="One use at printed strength. No affinity needed." disabled={!canPlan} aria-pressed={usingScroll} onClick={()=>{if(usingScroll){restart('action');setSpellId(unit.loadout[0])}else chooseSpell(unit.scrollSpellId!,true)}}><strong>{usingScroll?'Scroll selected':`Use ${getSpell(unit.scrollSpellId).name} scroll`}</strong><small>1 AP · 0 Flux · one use</small></button>}{!game.tower.fixed&&controlledActorIds&&game.tower.mode==='coop'?<label className="t23-link-toggle"><input type="checkbox" checked={plan.link===true} disabled={!canPlan} onChange={event=>revise({orders:plan.orders,link:event.target.checked})}/> Link spells <small data-tip="Everyone readies Link. Two players hit the same rival with different elements. If both shots land, each pays 1 extra Flux for 1 bonus damage.">Different elements · same rival · +1 hit</small></label>:null}</>}
    forecast={<>{!planResult&&forecast&&<small className="c20-field-preview">{forecast.blocked?'Blocked landing may cancel this spell.':forecast.groups.slice(0,2).map(group=>`${group.name} · ${group.count} hex${group.count===1?'':'es'}`).join(' + ')}{forecast.clashes.length?' · allied spells collide':''}</small>}{landingNote&&<small className="s18-boundary-note" data-severity={landingNote.severity}>{landingNote.text}</small>}</>}
   />:onLockPlan&&game.winner===null&&!resolving?<section className="t22-waiting"><h2>Allies are still fighting</h2><p>Your squad returns with {game.tower.fixed&&!game.tower.training?3:1} HP if your allies win.</p></section>:null}
   </aside><section className="s18-field">{link&&(preferredPartner||!(lesson&&kind==='cast'&&cue&&same(cue.at,link.at)))&&<TeamPlay offer={link} partner={partner?(view?.cards.find(c=>c.actor.id===partner.id)?.actor.label??allyNames[partner.id]??actorName(partner)):undefined} target={link.victim?actorName(link.victim):undefined} onChoose={takeOffer} onPreview={at=>setPreviewLink(!!at)}/>}{rail&&phaseBar}{frontier&&(game.winner===null||resolving)&&<div className="s18-frontier" role="status" data-severity={zone.phase}><strong>{frontier.title}</strong><span>{frontier.detail}</span></div>}{towerHealingTax(resolving&&previous?previous:game)>0&&(game.winner===null||resolving)&&<div className="t22-overtime" role="status"><strong aria-label={'Overtime. Each fighter heals '+towerHealingTax(resolving&&previous?previous:game)+' less per round. Both teams.'} data-tip="Per fighter, once each turn across all healing sources. Both teams.">Healing −{towerHealingTax(resolving&&previous?previous:game)} · both teams</strong></div>}{sharing&&view&&playPlan&&view.cards.length>1&&<PlanStrip view={view} play={playPlan} portrait={a=><Portrait unit={a.unit} size={34}/>} pin={pin} peek={setPeek} follow={focusPlanActor}/>} {battlefield}</section></div>
  <dialog ref={inspectDialog} className="s18-dialog" aria-label="Character details" onCancel={closeInspection} onClose={closeInspection}>{inspected&&inspectionState&&<><header><h2>{actorName(inspected)}</h2><button aria-label="Close character details" onClick={closeInspection}>×</button></header><div className="s18-inspect-identity"><Portrait unit={inspected} size={100}/><div><CombatVitals unit={inspected}/>{alive(inspected)&&<TowerStamina unit={inspected}/>}<p>{inspected.creatureId?getCreature(inspected.creatureId).description:getChampion(inspected.championId).race}</p><div className="c19-affinity-marks">{Object.entries(inspected.affinities).map(([element,rank])=><span key={element}><ElementIcon element={element as Element} label={element} size={20}/><b>{rank}</b></span>)}</div>{inspected.creatureId&&<p>{CREATURE_PERKS.find(perk=>perk.id===getCreature(inspected.creatureId!).perkId)?.description}</p>}<StatusChips stage={game.tower.stage} statuses={inspected.statuses} label={`${actorName(inspected)} conditions`}/></div></div><div className="s18-inspect-spells">{availableUnitSpellIds(inspectionState,inspected.id).map(id=>{const {spell}=referenceSpellRow(getSpell(id),{championId:inspected.championId,affinities:inspected.affinities,statuses:inspected.statuses},inspectionState.spellModel),access=castAvailability(inspectionState,inspected.id,id);return <article key={id}><ElementIcon element={spell.element} spell={spell} size={25}/><div><strong>{ink(spell.name)}</strong><small>{access.cost} Flux · {spell.range?`${spell.range} reach`:'Self'} · {SHAPE_NAME[spell.shape]}</small><SpellProfile spell={spell}/><p>{spell.description}</p>{!access.available&&inspectionState.winner===null&&<small className="b24-spell-availability">{access.reason}</small>}</div></article>})}</div></>}</dialog>

 <dialog ref={reportDialog} className="s18-dialog c20-report-dialog" aria-label="Round report" onCancel={()=>setReportOpen(false)} onClose={()=>setReportOpen(false)}><header><h2>Round report</h2>{previous&&<button onClick={()=>{setReportOpen(false);playback(game)}}>Replay</button>}<button aria-label="Close round report" onClick={()=>setReportOpen(false)}>×</button></header><CampaignReview previous={previous?reviewState(previous):undefined} state={reviewState(game)}/></dialog>
 <dialog ref={rulesDialog} className="s18-dialog" aria-label="Tower battle help" onCancel={()=>setRulesOpen(false)} onClose={()=>setRulesOpen(false)}><header><h2>How to play</h2><button aria-label="Close help" onClick={()=>setRulesOpen(false)}>×</button></header><div className="hx-turn-key">
  <div><StepIcon kind="move"/><strong>Move</strong><span>Pick a teal dot to move. Choose a spell first to stay here.</span></div>
  <div><StepIcon kind="aim"/><strong>Aim</strong><span>Pick a gold diamond. Stripes show which tiles the spell affects.</span></div>
  <div><StepIcon kind="play"/><strong>{sharing?'Ready':'Play'}</strong><span>{sharing?'Wait for your friends. ':''}Everyone moves, then spells fly together.</span></div>
 </div>
 <ol className="s18-rules"><li><strong>Defeat the other team.</strong><p>HP is health. At zero, a fighter is out. Choose Guard to block 1 damage and gain extra Flux.</p></li><li><strong>AP is stamina. Flux powers spells.</strong><p>Moving costs 1 or 2 AP. A strike or scroll costs 1. Spells cost 2 or 3 plus Flux. Spare AP carries over.</p></li>
 <li><strong>Try Fire and Water.</strong><p>When the shots meet, they make Steam. Aim with a friend and check the preview before you play.</p></li></ol>
 <p className="hx-back-tip">Change your plan with Undo or click a completed step. Right-click or press Esc to go back.</p>
 <details className="hx-more"><summary>Spells, scouting and later rounds</summary><ol className="s18-rules">
 {game.tower.stage&&<li><strong>Bend · +1 AP</strong><p>{bendTip} Choose a damaging bolt or burst, press B, then pick the turn and the landing.</p></li>}{game.tower.fixed&&<><li><strong>Combo · +1 damage</strong><p>Centre two different attack elements on one enemy. Or hit an enemy on an active field with a new element next turn. Once per enemy, after protection. Overlapping edges only change the ground.</p></li><li><strong>Guard together</strong><p>Guard also blocks 1 damage for each adjacent ally after moving. Extra guards do not stack.</p></li></>}{game.tower.variation&&!game.tower.training&&<li><strong>{game.tower.practice?'Two elements per target':'Two spell hits per fighter'}</strong><p>{game.tower.practice?'Only the strongest spell hit from each of the top two elements deals damage. Mix elements or split targets.':'Only the two strongest opposing spell hits deal damage to each fighter.'} Fields and statuses still apply. Strike counts separately.</p></li>}{game.tower.practice&&new Set(Object.values(game.tower.controllers??{})).size===1&&<li><strong>One squad · Ward</strong><p>Start with 3 Ward. When it runs out, land a damaging spell or Strike to gain 1 Ward next turn. Hitting a shield counts.</p></li>}<li><strong>Scout once per player each round.</strong><p>Floors 1–2 reveal all plans. Later, spend 1 AP on movement, spell or target, or 2 AP on all three. A friend in this fight can finish your report for 1 AP. Dots show movement. Dashes show aim. A question mark marks an unknown effect. Select a suggested response to draft it. You can still adjust the order.</p></li><li><strong>Everyone acts together.</strong><p>Moves resolve first. Spells that meet midair cancel and leave their field there. Spells aimed at the same hex land together. Area spells can hit friends.</p></li><li><strong>Defeat every enemy.</strong><p>There is no points victory. The safe ground contracts from round {zone.firstClosureRound}. The boundary preview shows exactly when and where damage applies. Outside damage ignores protection.</p></li><li><strong>Healing fades in long fights.</strong><p>{game.pace?'Each fighter heals 1 less from round 5, 2 less from round 7 and 3 less from round 10.':'Each fighter heals 1 less from round 6 and 2 less from round 9.'} This includes spells, terrain and teammate perks, for both teams. Overtime cannot be cleansed.</p></li><li><strong>Health carries upstairs.</strong><p>{game.tower.fixed&&!game.tower.training?'Everyone heals 2 HP after a win. Anyone below 3 HP returns with 3, up to their maximum.':'Everyone recovers 1 HP after a win, including fallen allies.'} Rest rooms offer more recovery. Flux, cooldowns and statuses reset between rooms.</p></li></ol></details>{!spectator&&hints.settings}<label className="c20-setting"><span>Animations</span><select value={instant?'instant':'full'} onChange={event=>setInstant(event.target.value==='instant')}><option value="full">Full exchange</option><option value="instant">Instant results</option></select></label><BattleSoundSettingsV44 mix={mix} onChange={setMix}/><details className="hx-more"><summary>Mouse and keyboard</summary><p>Drag to pan · Wheel to zoom · View to see the whole map</p><p>1–5 spells · M move · G guard · U undo<br/>Arrows and Q/E move focus · Enter picks a tile</p></details></dialog>
 </main></ReactionReader.Provider>;
}
