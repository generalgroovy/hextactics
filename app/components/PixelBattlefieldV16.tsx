"use client";

import type {TraceFocus} from '../../lib/turn-trace';
import ElementIcon from './ElementIcon';
import {CastLight,FieldAccent,Arcana} from './Arcana';
import {impactArt} from '../../lib/impact-art';
import {routeGait} from '../../lib/actor-clock';
import {fieldAccents} from '../../lib/magic-art';
import {reactionPresentation} from '../../lib/reaction-presentation-v44';
import {HighlandPaints,HighlandGround} from './HighlandGround';
import {groundColors} from '../../lib/board-ink';
import {TeamKey,Footing,SideBadge,GroundIcon,GroundLabels} from './BoardMarks';
import {SIDES,sideOf,intentSource,groundNote,fieldNote,fieldMarks,duration,type Relation} from '../../lib/board-ink';
import type {Element as SpellElement} from '../../lib/game';
import {BendMark,HealthPrediction,ShotLine,SpellBreak,TargetFlag,TravelMarks} from './FieldSigns';
import {CLOSE_SCALE,frameExchange,wholeBoard,zoomAt,panBy,wheelFactor,type Lens,type Subject} from '../../lib/tactical-camera';
import {useBoardCamera,useWheel} from './useBoardCamera';
import {useLayoutEffect,useImperativeHandle,type Ref,useEffect,useId,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import type {PlaybackClockV44} from '../../lib/playback-clock-v44';
import usePlaybackAnimationsV44 from './usePlaybackAnimationsV44';
import {getChampion as champion} from '../../lib/roster-v13';
import {combinationFor} from '../../lib/element-rules';
import {fieldCombination,fieldEffects} from '../../lib/tactics-v16';
import {inhabitantIntents} from '../../lib/inhabitants-v16';
import {exposedCliffs,worldProps,WORLD_SURFACES} from '../../lib/living-world-v16';
import {terrainEdges,terrainMaterial,terrainTransition} from '../../lib/reactive-environment-v17';
import {TerrainMaterialArt} from './ReactiveTerrainV17';
import {EndgameTile,EndgameBorders} from './EndgameTerrainV18';
import type {EndgameForecast} from '../../lib/endgame-v18';
import {endgameBoundaries,endgameCellDescription} from '../../lib/endgame-presentation-v18';
import ElementalCreature from './ElementalCreatureV16';
import '../living-world-v13.css';
import {isIce,isFlooded,surfaceTraits,movementPath,spellArea as baseSpellArea,terrainCover,isCellSolid,STATUS_DEFINITIONS,REACTIONS,reactionsFor,cellElements,type Point,type SimState,type SimEvent,type TeamPlan} from '../../lib/tactics-v16';
import {getSpell as baseGetSpell,effectiveSpell as baseEffectiveSpell,availableSpellIds} from '../../lib/spells-v16';
import {castAvailability,validatePlan} from '../../lib/tactics-v16';
import {projectedVolley as baseProjectedVolley} from '../../lib/planned-volley-v16';
import {spellEffectLabel} from '../../lib/battle-guidance-v16';
import {planningCamera} from '../../lib/planning-camera-v16';
import type {PlanningForecast} from '../../lib/planning-forecast-v16';
import {visibleStatusStack,screenFacing as facing,resolutionFacing} from '../../lib/battlefield-clarity-v16';
import {movementPreview,movementRisks} from '../../lib/movement-preview-v16';
import {actualHealthFeedback} from '../../lib/health-feedback-v16';
import {groundContacts} from '../../lib/combat-life-v16';
import './combat-life-v13.css';
import '../experience-v13.css';
import './battlefield-clarity-v13.css';
import {BIOME_NAMES,biomeElement,type Biome} from '../../lib/arena-v7';
import {RESOLUTION_MS,PHASE_MS,CAST_POSE_MS,CAST_ANTICIPATION_MS,EVENT_TEXT_MS,eventDelayMs,projectileMeetingMs,type ResolutionPhase} from '../../lib/feedback-v16';
import PixelChampion,{type PixelAction} from './PixelChampion';
import {provinceForMap,provinceArt,provinceId,peopleOf} from '../../lib/lands';
import {Scenery} from './FolioArt';
import {arrangeFighters,calloutSpace,trackMovingFigures,type Fighter,type Rect} from '../../lib/battlefield-layout';
import ChampionFrames from './ChampionFrames';
import CombatCreature from './CombatCreatureV19';
import {getCreature} from '../../lib/campaign-creatures-v19';
import {PLAYABLE_ANIMATIONS as ANIMATED_CHARACTER_IDS} from '../../lib/playable-animations';
import './pixel-battlefield.css';
import './pixel-battlefield-v7.css';
import './pixel-battlefield-v8.css';
import './combat-pacing-v16.css';
import {ElementImpact,ElementSurface,ElementProjectile,ElementClash,ElementWake,ElementTeamLink} from './ElementEffectsV16';
import {fieldRegions,projectileReadabilityScale} from '../../lib/element-clarity-v22';
import './element-clarity-v22.css';
import {flightProjection,effectAccentCells,healthBarTicks,conditionChanges} from '../../lib/combat-clarity-v23';
import {FieldRune} from './FieldSignal';
import {reactionCue} from '../../lib/turn-counterplay';
import {fieldHint,fieldCounter} from '../../lib/tower-elements';
import CombatCallout from './CombatCalloutV23';
import './combat-clarity-v23.css';
import './terrain-reach.css';
import {rangeBoundaryPath,visibleHex} from '../../lib/range-outline-v16';
import {interceptionFieldArea} from '../../lib/projectile-interception-v16';
import {battlefieldMotion} from '../../lib/battlefield-motion-v16';
import {canonicalMotionSnapshot,movementAdviceText,resolutionActorIds} from '../../lib/battlefield-presentation-v17';
import {formatTile as boardTile} from '../../lib/board-labels-v17';
import {TILE_SCALE,TILE_STEP_X,TILE_STEP_Y,SPRITE_SIZE,ACTION_HEX_PIXELS,groundPoint,surfacePoint,battlefieldBounds,hexPolygon,focusViewSize,clampCamera as clampView,fitEffect,type ScreenPoint} from '../../lib/battlefield-geometry';
import {solidFootprints,terrainEffectDescription,groundEdges,worldFringe,sceneryOpacity} from '../../lib/world-readability-v24';
import {GroundDetailsV24,SolidTerrainV24,CliffArtV24} from './CraftedWorldV24';
import {statusInsight,activeStatusInsights} from '../../lib/battle-inspection-v24';
import {BattleInsight,CombatVitals} from './BattleInsightV24';
import type {EnemyThreatPreview} from '../../lib/enemy-threat-v42';
import EnemyThreatOverlayV42 from './EnemyThreatOverlayV42';
import {enemyRangeSubject} from '../../lib/enemy-range-subject-v42';
import FocusedAreaV42 from './FocusedAreaV42';
import {profileSpell,focusZone,durationGuide,effectOpacity,type FocusedSpell} from '../../lib/spell-profile-v42';
import {fullyBlockedFighters} from '../../lib/protection-feedback-v44';
import {exchangeReaction,reactionOnCooldown,type SpeechRect} from '../../lib/character-reactions-v45';
import {planningMaterialCells} from '../../lib/planning-material-v45';
import CharacterSpeechV45 from './CharacterSpeechV45';
import PlanningElementV45 from './PlanningElementV45';

export type BattlefieldSpellRules={getSpell:typeof baseGetSpell;effectiveSpell:typeof baseEffectiveSpell;spellArea:typeof baseSpellArea;projectedVolley:typeof baseProjectedVolley;spellForCast?:(state:SimState,unitId:string,spellId:string,scroll?:boolean)=>FocusedSpell};
// Tower shares this board with earlier rulesets, whose orders and events
// have no waypoint data. Keep their straight routes as the default.
type Bend={via?:Point;carried?:SpellElement;relayId?:string};
type Props = {bend?:Bend&{picking:boolean};afterFields?:readonly Pick<SimState['cells'][number],'q'|'r'|'ttl'|'terrain'|'ice'>[];onReadMode?:(mode:'terrain'|'enemy'|undefined)=>void;decisionStep?:import('../../lib/tower-decision').DecisionStep;onBack?:()=>void;planning?:import('../../lib/plan-trace').PlanFocus;studying?:boolean;trace?:TraceFocus;traceSelection?:string;rosterHover?:string|null;onFighterHover?:(id:string|null)=>void;knownGuards?:ReadonlySet<string>;covered?:ReadonlyMap<string,Point>;landingAP?:number;guide?:import('../../lib/tower-guidance').BoardGuide;frameEncounter?:boolean;teamCamera?:Ref<(points:Point[])=>void>;sharedMarks?:ReadonlyMap<string,import('../../lib/tower-intent').IntentMark>;onMarkHover?:(p:Point|null)=>void;enemyThreat?:(unitId:string)=>EnemyThreatPreview|null;previewEnemyId?:string|null;spellRules?:BattlefieldSpellRules;state:SimState;plan:TeamPlan;player:0|1;selected:string|null;kind:'move'|'cast';onCell:(q:number,r:number)=>void;onInspectUnit?:(id:string)=>void;interactive:boolean;previousState?:SimState;resolving?:boolean;onReplayChange?:(active:boolean)=>void;playback?:{phase:ResolutionPhase;active:boolean;key:number;clock?:PlaybackClockV44};onReplay?:()=>void;legalTargets?:Point[];showOrders?:boolean;spellId?:string;affectedTargets?:Point[];aimTarget?:Point;forecast?:PlanningForecast|null;onPreviewCell?:(point:Point|null)=>void;focusRequest?:number;unitPresentation?:Readonly<Record<string,{color:string;label:string;name?:string;creatureId?:string}>>;deploymentZones?:readonly {label:string;color:string;tiles:readonly Point[]}[];boardRadius?:number;presentationOnlyRules?:boolean;controllableUnitIds?:readonly string[];sharedAlliedOrders?:boolean;endgameZone?:EndgameForecast;previousEndgameZone?:EndgameForecast};
type Unit = SimState['units'][number];
const key=(point:Point)=>`${point.q},${point.r}`;
const same=(left:Point,right:Point)=>left.q===right.q&&left.r===right.r;
const alive=(unit:Unit)=>unit.hp>0&&unit.respawn===undefined;
const wellValue=(cell:SimState['cells'][number])=>1+(fieldEffects(cell).wellBonus??0);

const teamColors=['#176f76','#a94230'];
const elementColors:Record<string,string>={fire:'#e66a1f',water:'#238dc2',air:'#739c32',earth:'#967039',light:'#e4ab1f',dark:'#8050bb'};
const terrainColors:Record<string,{top:string;shade:string;mark:string;name:string}>={
  ice:{top:'#b5d8d6',shade:'#66919b',mark:'#376b83',name:'Ice'},
  plain:{top:'#718840',shade:'#465e2d',mark:'#30472b',name:'Meadow'},
  water:{top:'#287d86',shade:'#285664',mark:'#d2ebc8',name:'Water'},
  fire:{top:'#ce9b5b',shade:'#a26c37',mark:'#9d3c15',name:'Fire'},
  earth:{top:'#b9965b',shade:'#81623b',mark:'#503c29',name:'Earth'},
  air:{top:'#b9c780',shade:'#8b9e50',mark:'#465e24',name:'Air'},
  light:{top:'#e5ca77',shade:'#bd9b39',mark:'#805510',name:'Light'},
  dark:{top:'#ae99bf',shade:'#7d6894',mark:'#4d286e',name:'Dark'},
  steam:{top:'#b5c9bd',shade:'#819f97',mark:'#315e63',name:'Steam'},
  magma:{top:'#b7834f',shade:'#81513b',mark:'#ffdf7e',name:'Magma'},
  quagmire:{top:'#99a36d',shade:'#6d794c',mark:'#414e28',name:'Quagmire'},
  penumbra:{top:'#baabc5',shade:'#8f789b',mark:'#553c78',name:'Penumbra'},
  sandblast:{top:'#c8b278',shade:'#9f874c',mark:'#6a4d21',name:'Sandblast'},
  crystal_prism:{top:'#c8cab3',shade:'#8eab98',mark:'#496d63',name:'Crystal Prism'},
  blightsoil:{top:'#a69b9d',shade:'#7c697e',mark:'#582f69',name:'Blightsoil'},
  arcstorm:{top:'#c5ab64',shade:'#998246',mark:'#814512',name:'Arcstorm'},
  solar_flare:{top:'#e2bd62',shade:'#b89134',mark:'#8a4f10',name:'Solar Flare'},
  backdraft:{top:'#c28c75',shade:'#975d56',mark:'#6c2f4c',name:'Backdraft'},
  hailcurrent:{top:'#9bc9c6',shade:'#6398a0',mark:'#305e81',name:'Hailcurrent'},
  mirrorwater:{top:'#c0d3bf',shade:'#87aaa0',mark:'#387b83',name:'Mirrorwater'},
  black_ice:{top:'#93adc0',shade:'#657995',mark:'#3c426d',name:'Black Ice'},
  lightbend:{top:'#cad58a',shade:'#98ad51',mark:'#527026',name:'Lightbend'},
  shadowdraft:{top:'#aaa3c5',shade:'#80769e',mark:'#54467a',name:'Shadowdraft'},
};
function terrainStyle(id:string) {if(terrainColors[id])return terrainColors[id];const reaction=REACTIONS.find(entry=>entry.id===id);return reaction?{top:reaction.color,shade:'#9b8050',mark:'#2c2519',name:reaction.name}:terrainColors.plain}
const biomeColors:Record<Biome,{top:string;shade:string;mark:string}>={plain:terrainColors.plain,earth:terrainColors.earth,water:terrainColors.water,forest:{top:'#526d33',shade:'#344c2c',mark:'#9bac59'},marsh:{top:'#587f62',shade:'#365b4b',mark:'#c9dab0'},ruins:{top:'#a59464',shade:'#776746',mark:'#4a452f'}};
const hasField=(cell:SimState['cells'][number])=>cell.ttl!==undefined||cell.terrain!==biomeElement(cell.biome);
function biomeRule(cell:SimState['cells'][number]) {
  if(cell.biome==='ruins'&&isCellSolid(cell))return 'Earth base · blocks movement and sight';
  if(cell.biome==='forest')return 'Earth base · forest absorbs 1 nonpiercing spell damage';
  if(cell.biome==='marsh')return 'Water base · entry costs 2 movement';
  if(cell.height)return 'Earth base · climb costs 2 · +1 spell reach downhill';
  return cell.biome==='water'?'Water base · normal movement':'Normal movement';
}
const fieldName=(cell:SimState['cells'][number])=>(fieldCombination(cell)?.elements.length??0)>1?fieldCombination(cell)!.name:[isIce(cell)?'Ice':isFlooded(cell)?'Flood':null,cell.reactions?.length?cell.reactions.map(id=>terrainStyle(id).name).join(' + '):isIce(cell)||isFlooded(cell)?null:terrainStyle(cell.terrain).name].filter(Boolean).join(' · ');
const ground=groundPoint;
const top=(point:Point,state:SimState):ScreenPoint=>surfacePoint(point,state.cells.find(cell=>same(cell,point))?.height||0);
const silhouette='0,-30 44,-15 44,15 0,30 -44,15 -44,-15';
const eventCell=(event:SimEvent,state:SimState,before?:SimState):Point|undefined=>event.to||(event.q!==undefined&&event.r!==undefined?{q:event.q,r:event.r}:state.units.find(unit=>unit.id===event.unitId)||before?.units.find(unit=>unit.id===event.unitId));
const statusEntries=(unit:Unit)=>Object.entries(unit.statuses||{}).filter(([,status])=>status&&status.turns>0);
function statusInfo(id:string) {const definitions=STATUS_DEFINITIONS as unknown as Record<string,{name:string;color:string;symbol:string}>|{id:string;name:string;color:string;symbol:string}[];return Array.isArray(definitions)?definitions.find(entry=>entry.id===id):definitions[id]}
function spellColor(id:string|undefined,fallback:string) {const element=id?baseGetSpell(id)?.element:undefined;return elementColors[element||'']||elementColors[fallback]||'#f4e6b9'}

function AtlasProp({frame,size=128}:{frame:number;size?:number}) {
 return <Scenery index={[0,1,12,14,5,8,11,0,2,1,3,4,0,14,14,10][frame]??1} size={size}/>;
}
function PixelRune({terrain}:{terrain:string}) {
  const common={fill:'none',stroke:'currentColor',strokeWidth:3,strokeLinejoin:'miter' as const};
  if(terrain==='fire'||terrain==='magma')return <g {...common}><path d="M-8 8h-5V0h5v-7h5v-8h4v9h5v-5h4V1h4v7H8v4H-8Z"/>{terrain==='magma'&&<path d="M-26 7h8v5h7M18-8v5h10v5"/>}</g>;
  if(terrain==='water')return <g {...common}><path d="M-24-4h10v-3H-3v3H9v-3h12M-18 6h10V3H4v3h14"/></g>;
  if(terrain==='earth')return <g {...common}><path d="M-20 9V4h5v-8h5V0h4v9ZM0 9V0h5v-9h5v-6h4v8h5V4h5v5Z"/></g>;
  if(terrain==='air')return <g {...common}><path d="M-22-4H9v-6h8v6h-4M-15 4h32v6H9M-7-12h5"/></g>;
  if(terrain==='light')return <g {...common}><path d="M-3-17h6v10h7v5h9v5H9v5H3v10H-3V8h-7V3h-9v-5h9v-5h7Z"/></g>;
  if(terrain==='dark')return <g {...common}><path d="M8-15H-4v4h-8v8h-4v9h4v6h8v4H8v-5h7V7H3V3H-2V-5H3v-5h5Z"/></g>;
  if(terrain==='steam')return <g {...common}><path d="M-22 8V-1h6v-7h11v-5H5v5h11v7h6v9ZM-8 12v6M6 12v6"/></g>;
  if(terrain==='quagmire')return <g {...common}><path d="M-22 3h7V0H15v3h7v6H15v3H-15V9h-7ZM-6 3V-13m0 6h-6m6-3h7"/></g>;
  if(terrain==='penumbra')return <g {...common}><path d="M-20-2h8v-6h9v-7h6v7h9v6h8v5h-8v6H3v7H-3V9h-9V3h-8ZM-4-4H4v8H-4Z"/></g>;
  if(terrain==='sandblast')return <g {...common}><path d="M-24-8H6v-5h9M-17 2H13v5h9M-24 12h8M-8 11H4"/><path d="M19-8h4M12-2h4M-9-15h4" strokeWidth="4"/></g>;
  if(terrain==='crystal_prism')return <g {...common}><path d="M-12-7 0-16 12-7 12 7 0 16-12 7ZM0-16V16M-12-7 0 2 12-7M-21 7h-5M20-5h6"/></g>;
  if(terrain==='blightsoil')return <g {...common}><path d="M-21 10h42M0 10V-14M0-3h-9v-7h-5M0 3h11v-9h5M-12 14v-4M12 14v-4"/><path d="M-4-18H4v6H-4Z" fill="currentColor" stroke="none"/></g>;
  if(terrain==='arcstorm')return <g {...common}><path d="M-14-11H0v-5H13L4-3H14L-4 15 0 4H-10L-2-7M-25 1h10M15 11h10"/></g>;
  if(terrain==='solar_flare')return <g {...common}><path d="M-7-9H7V-3H13V4H7v6H-7V4h-6V-3h6ZM0-18v5M0 14v5M-23 0h6M17 0h6M-16-14l4 4M12 11l4 4M15-14l-4 4M-12 11l-4 4"/></g>;
  if(terrain==='backdraft')return <g {...common}><path d="M-22-5h12v-7H6v-5h9V-7H8v6h10v10H6v6H-8V9h-9V1h7M-2-1h7v5H-2Z"/></g>;
  if(terrain==='hailcurrent')return <g {...common}><path d="M-24-7h18v-5H9M-15 4h29v-5h9M-21 13h9M5 13h10"/><path d="M-12-18h4M16-12h4M-3 8h4" strokeWidth="5"/></g>;
  if(terrain==='mirrorwater')return <g {...common}><path d="M-22 2H22M-9-3V-8h6v-7H3v7h6v5M-9 7v4h6v5H3v-5h6V7M-25-6h6M19 9h6"/></g>;
  if(terrain==='black_ice')return <g {...common}><path d="M-22 11h44M-17 8V0h4v-7h5V5h5M0 8V-8h5v-10h4V-2h5V8M17 8V1h5"/></g>;
  if(terrain==='lightbend')return <g {...common}><path d="M-25 10h10V4h7V-4H0v-8H9v-5h9M-18 16h10V9H0V1H8v-7h10M19-16v8h7"/></g>;
  if(terrain==='shadowdraft')return <g {...common}><path d="M-25-4h14v-6H10v6h10V6H9v7H-8V7h-7V1H-2V-3H8M18-12h7M-23 13h8"/></g>;
  const reaction=REACTIONS.find(entry=>entry.id===terrain);
  return reaction?<g>{reaction.elements.map((element,index)=>{const angle=(index/reaction.elements.length)*Math.PI*2-Math.PI/2;return <g key={element} transform={`translate(${Math.cos(angle)*15} ${Math.sin(angle)*11}) scale(.3)`} style={{color:elementColors[element]}}><PixelRune terrain={element}/></g>})}</g>:null;
}
function PixelWell({owner,occupied,color}:{owner?:number;occupied:boolean;color?:string}) {return <g shapeRendering="crispEdges">
  <path d="M-27 2v10l12 7H13l14-7V2" fill="#5c4c2f" stroke="#2c2519" strokeWidth="2"/><path d="M-25-5-12-12H12L25-5V6L13 13H-13L-25 6Z" fill="#c6ad76" stroke="#5d4a2a" strokeWidth="2"/>
  <path d="M-25-5-12-12H12L25-5 12 3H-12Z" fill="#e5d39e"/><path d="M-14-5-7-9H7L14-5 7 0H-7Z" fill="#193e42" stroke="#735c32" strokeWidth="2"/>
  <path d="M-11-4-6-7H6L11-4 6-1H-6Z" fill={color||(owner===undefined?'#39a5bf':teamColors[owner])}/><path d="M-25 1l12 7H13l12-7v4l-12 8H-13l-12-8Z" fill="#aa8b54"/>
  <path d="M-14 4v9M1 5v8M14 3v9" stroke="#6b5738" strokeWidth="2"/><path d="M-23-5l10-5H11l10 5" fill="none" stroke="#fff3ce" strokeWidth="2"/>
  {!occupied&&<g className="px-well-flame"><path d="M-3-31H3v8H7v9H3v6H-3v-6H-7v-9H-3Z" fill="#30b5d0" stroke="#214954" strokeWidth="2"/><path d="M-2-28H2v18H-2Z" fill="#bdf5ef"/><rect x="-2" y="-1" width="4" height="2" fill="#fff3ce"/></g>}
</g>}
function StatusAura({unit}:{unit:Unit}) {return <g pointerEvents="none" shapeRendering="crispEdges">
  {unit.statuses.burn&&<g className="px-aura-burn" fill="#ff9e62"><path d="M-20-17h4v-8h3v15h-8v-5M20-11h4v-8h3v14h-8v-4M-4-4h3v-8h3v14h-8v-3Z"/><path d="M-18-13h3v5h-3M22-8h3v5h-3" fill="#ffe2a0"/></g>}
  {unit.statuses.wet&&<g className="px-aura-wet" fill="#81deed"><path d="M-24-36h3v5h-3M23-24h3v5h-3M-14-9h3v4h-3"/><path d="M-19 6h13v2h-13M4 9h15V7H4" opacity=".7"/></g>}
  {unit.statuses.blind&&<g className="px-aura-blind"><path d="M-20-68h8v-3h23v3h9v6h-8v3h-24v-3h-8Z" fill="#685776" fillOpacity=".8"/><path d="M-12-66h7v3h-7M6-66h7v3H6" fill="#d8b6e7"/></g>}
  {unit.statuses.concussed&&<g className="px-aura-concussed" fill="#ffe2a4"><path d="M-21-87h3v-3h3v3h3v3h-3v3h-3v-3h-3M13-91h3v-3h3v3h3v3h-3v3h-3v-3h-3"/></g>}
  {unit.statuses.rooted&&<path d="M-25 9v-5h7v-11h4v9h9v8H7V1h10v-10h4V4h6v5H15v5H-13V9Z" fill="#806c43" stroke="#c1b27a" strokeWidth="1"/>}
  {unit.statuses.chilled&&<g className="px-aura-chilled" fill="#b5ebec"><path d="M-24 4V-6h4v-6h3V3h4v5M13 6V-3h4v-7h4V1h5v7"/><rect x="-2" y="-36" width="3" height="3"/></g>}
  {unit.statuses.ward&&<path className="px-aura-ward" d="M-30-54v-14l30-14 30 14v14M-30-17v16L0 15 30-1v-16" fill="none" stroke="#f0dda2" strokeWidth="2" strokeDasharray="8 4"/>}
  {unit.statuses.haste&&<path className="px-aura-haste" d="M-30-2h-9v3h-8M27 5h10V2h9" fill="none" stroke="#bdeace" strokeWidth="3"/>}
</g>}
export default function PixelBattlefieldV16({bend,afterFields,onReadMode,decisionStep,onBack,planning,studying,trace,traceSelection,rosterHover,onFighterHover,guide,landingAP,knownGuards,covered,frameEncounter=false,state,plan,player,selected,kind,onCell,onInspectUnit,interactive,previousState,resolving=false,onReplayChange,playback,onReplay,legalTargets=[],showOrders=true,spellId,affectedTargets=[],aimTarget,forecast,onPreviewCell,focusRequest=0,unitPresentation,deploymentZones=[],boardRadius=9,presentationOnlyRules=false,controllableUnitIds,sharedAlliedOrders=false,teamCamera,sharedMarks,onMarkHover,endgameZone,previousEndgameZone,spellRules,enemyThreat,previewEnemyId}:Props) {
  const host='campaign' in state?state.units.find(u=>u.owner===1)?.championId:undefined;
  const land=provinceForMap(state.mapId,undefined,host?champion(host).race:undefined);
  const instance=useId().replace(/:/g,'');
  const formatTile=(point:Point)=>boardTile(point,boardRadius);
  const unitColor=(unit:Unit)=>unitPresentation?.[unit.id]?.color||teamColors[unit.owner];
  const unitLabel=(unit:Unit)=>unitPresentation?.[unit.id]?.label||(unit.owner===player?'Your company':'Rival');
  const unitName=(unit:Unit)=>unitPresentation?.[unit.id]?.name||champion(unit.championId).name;
  const unitLineage=(unit:Unit)=>{const creatureId=unitPresentation?.[unit.id]?.creatureId;return creatureId?getCreature(creatureId).family:champion(unit.championId).race};
  const canCommand=(unit:Unit)=>unit.owner===player&&(!controllableUnitIds||controllableUnitIds.includes(unit.id));
  const relation=(u:Unit)=>sideOf(u.owner===player,canCommand(u));
  const ownerName=(u:Unit)=>relation(u)==='mine'?'You':relation(u)==='foe'?'Enemy':unitLabel(u);
  const [teamLock,lockTeam]=useState<Relation|null>(null),[teamFocus,showTeam]=useState<Relation|null>(null);
  const [lastRead,setLastRead]=useState<string|null>(null);
  // Private allied orders remain uncertain. Co-op may explicitly share its drafts
  // for truthful routes and conflicts without granting control of those actors.
  const adviceState=useMemo(()=>controllableUnitIds&&!sharedAlliedOrders?{...state,units:state.units.map(unit=>unit.owner===player&&!controllableUnitIds.includes(unit.id)?{...unit,owner:(player===0?1:0) as 0|1}:unit)}:state,[state,player,controllableUnitIds,sharedAlliedOrders]);
  const motionState=useMemo(()=>canonicalMotionSnapshot(state,presentationOnlyRules),[state,presentationOnlyRules]);
  const previousMotionState=useMemo(()=>previousState?canonicalMotionSnapshot(previousState,presentationOnlyRules):undefined,[previousState,presentationOnlyRules]);
  const movementText=(text:string|undefined,point:Point)=>movementAdviceText(text,point,boardRadius);
  const [focused,setFocused]=useState('0,0');
  const [hovered,setHovered]=useState<string|null>(null);
  const [rangeFocus,setRangeFocus]=useState<string|null>(null),[pinnedEnemy,setPinnedEnemy]=useState<string|null>(null);
  const [inspecting,setInspecting]=useState(false),[inspectedNpc,setInspectedNpc]=useState<string|null>(null);
  const [inspectedUnit,setInspectedUnit]=useState<string|null>(null);
  const inspectedCharacter=state.units.find(unit=>unit.id===inspectedUnit);
  const intents=useMemo(()=>inhabitantIntents(state),[state]);
  const npc=intents.find(intent=>intent.id===inspectedNpc);
  const props=useMemo(()=>frameEncounter?[]:worldProps(state.cells),[state.cells,frameEncounter]);
  const fringe=useMemo(()=>frameEncounter?[]:worldFringe(state.cells),[state.cells,frameEncounter]);
  const groundRims=useMemo(()=>groundEdges(state.cells),[state.cells]);
  const cellIndex=useMemo(()=>new Map(state.cells.map(cell=>[key(cell),cell])),[state.cells]);
  const previousCellIndex=useMemo(()=>new Map(previousState?.cells.map(cell=>[key(cell),cell])||[]),[previousState?.cells]);
  const heightAt=useMemo(()=>(point:Point)=>cellIndex.get(key(point))?.height??0,[cellIndex]);
  const {point:flightPoint,route:flightRoute}=useMemo(()=>flightProjection(state.cells),[state.cells]);
  const faces=useMemo(()=>new Map(state.cells.map(cell=>[key(cell),{
    floor:visibleHex(cell,heightAt),ring:visibleHex(cell,heightAt,7)
  }])),[state.cells,heightAt]);
  const finalEdges=useMemo(()=>terrainEdges(state.cells),[state.cells]);
  const previousEdges=useMemo(()=>terrainEdges(previousState?.cells||state.cells),[previousState?.cells,state.cells]);
  const finalSolids=useMemo(()=>solidFootprints(state.cells),[state.cells]);
  const previousSolids=useMemo(()=>solidFootprints(previousState?.cells||state.cells),[previousState?.cells,state.cells]);
  const finalFields=useMemo(()=>fieldRegions(state.cells),[state.cells]);
  const previousFields=useMemo(()=>fieldRegions(previousState?.cells||state.cells),[previousState?.cells,state.cells]);
  const [zoom,setZoom]=useState(false);
  const [viewport,setViewport]=useState({width:960,height:500});
  const [viewportReady,setViewportReady]=useState(false);
  const [detailScale,setDetailScale]=useState(1);
  const [panControls,setPanControls]=useState(false);
  const [toolsOpen,setToolsOpen]=useState(false);
  const panelRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!toolsOpen)return;
    const dismiss=(e:Event)=>{if(!panelRef.current?.contains(e.target as Node))setToolsOpen(false)};
    const close=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setToolsOpen(false)}};
    document.addEventListener('pointerdown',dismiss,true);window.addEventListener('keydown',close,true);
    return ()=>{document.removeEventListener('pointerdown',dismiss,true);window.removeEventListener('keydown',close,true)};
  },[toolsOpen]);
  const [wide,setWide]=useState(false);
  useEffect(()=>{
    if(!wide)return;
    const restore=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape')setWide(false)};
    window.addEventListener('keydown',restore);
    return ()=>window.removeEventListener('keydown',restore);
  },[wide]);
  const [camera,setCamera]=useState({x:450,y:290});
  const [replay,setReplay]=useState(0);
  const [replaying,setReplaying]=useState(false);
  const [internalPhase,setPhase]=useState<ResolutionPhase>('settle');
  const [revealedClashes,setRevealedClashes]=useState<number[]>([]);
  const speechHistory=useRef(new Map<string,number>());
  const speechRound=useRef(state.round);
  useEffect(()=>{if(state.round<speechRound.current)speechHistory.current.clear();speechRound.current=state.round},[state.round]);
  const replayCallback=useRef(onReplayChange);
  replayCallback.current=onReplayChange;
  const svgRef=useRef<SVGSVGElement|null>(null);
  const refs=useRef(new Map<string,SVGGElement>());
  const drag=useRef<{x:number;y:number;lens:Lens;id:number;moved:boolean}|null>(null);
  const [detached,setDetached]=useState(false);
  const [panning,setPanning]=useState(false);
  const dragged=useRef(false);
  const initialCamera=useRef(false);
  const initialPlanningView=useRef(false);
  const returnCamera=useRef<{camera:ScreenPoint;scale:number;zoom:boolean}|null>(null);
  const pendingFocus=useRef(false);
  const getSpell=spellRules?.getSpell??baseGetSpell,effectiveSpell=spellRules?.effectiveSpell??baseEffectiveSpell,spellArea=spellRules?.spellArea??baseSpellArea,projectedVolley=spellRules?.projectedVolley??baseProjectedVolley;
  const spellForCast=(snapshot:SimState,unitId:string,id:string,scroll?:boolean):FocusedSpell=>{
    if(spellRules?.spellForCast)return spellRules.spellForCast(snapshot,unitId,id,scroll);
    const actor=snapshot.units.find(unit=>unit.id===unitId);
    return profileSpell(actor?effectiveSpell(actor.championId,id,actor.affinities):getSpell(id),snapshot.spellModel);
  };
  const spellColor=(id:string|undefined,fallback:string)=>{const element=id?getSpell(id).element:undefined;return elementColors[element||'']||elementColors[fallback]||'#f4e6b9'};
  const activeResolution=playback?.active??(resolving||replaying);
  const phase=playback?.phase??internalPhase;
  const viewingExchange=activeResolution||!!playback&&resolving;
  const canInteract=interactive&&!viewingExchange;
  useEffect(()=>{setToolsOpen(false);setPanControls(false)},[state.round,viewingExchange]);
  useLayoutEffect(()=>{if(viewingExchange)setWide(false)},[viewingExchange]);
  const spellFootprint=bend?.picking?[]:guide?.field?interceptionFieldArea(state.cells,guide.field):forecast?.clashes?.some(clash=>selected&&clash.participants.includes(selected))?forecast.cells:affectedTargets;
  const legal=new Set(canInteract&&!inspecting&&!studying?legalTargets.map(key):[]);
  const affected=new Set(canInteract?spellFootprint.map(key):[]);
  const ownUnits=state.units.filter(canCommand);
  const livingUnits=state.units.filter(alive);
  const selectedUnit=livingUnits.find(unit=>unit.id===selected);
  const inspectedSpell=kind==='cast'&&selectedUnit&&spellId?spellForCast(state,selectedUnit.id,spellId):null;
  const focusedSpell=!bend?.picking&&canInteract&&!inspecting&&!guide?.meeting&&aimTarget&&inspectedSpell?.focus&&!forecast?.clashes?.some(clash=>selected&&clash.participants.includes(selected))?inspectedSpell:null;
  const events:(SimEvent&Bend)[]=previousState&&previousState.version!==state.version?state.lastResolution||[]:[];
  const health=useMemo(()=>actualHealthFeedback(previousState,state),[previousState,state]);
  const blockedFighters=new Set([...fullyBlockedFighters(events)].filter(id=>!health.has(id)));
  const conditions=useMemo(()=>conditionChanges(previousState,state),[previousState,state]);
  const contacts=useMemo(()=>groundContacts(previousMotionState,motionState),[previousMotionState,motionState]);
  const healthEvents:SimEvent[]=[...health].map(([unitId,change])=>({kind:change.kind,unitId,q:change.point.q,r:change.point.r,amount:Math.abs(change.delta),text:change.label}));
  const healthEventSet=new Set(healthEvents);
  const feedbackEvents:(SimEvent&Bend)[]=[...events.filter(event=>event.kind!=='damage'&&event.kind!=='heal'&&!(event.kind==='surface'&&event.unitId&&event.amount!==undefined)),...healthEvents];
  const clashEvents=events.filter(event=>event.kind==='clash'&&event.meeting);
  const clashAreas=clashEvents.map(event=>({event,cells:interceptionFieldArea(state.cells,{q:event.q!,r:event.r!,radius:event.radius??1})}));
  const clashedUnits=new Set(clashEvents.flatMap(event=>event.participants||[]));
  const castAreas=useMemo(()=>events.filter(event=>event.kind==='cast'&&event.unitId&&event.spellId&&event.to&&!clashedUnits.has(event.unitId)).map(event=>({event,spell:spellForCast(previousState||state,event.unitId!,event.spellId!,(event as SimEvent&{scroll?:boolean}).scroll===true),cells:spellArea(previousState||state,event.unitId!,event.spellId!,event.to!,event.from)})),[state,previousState,spellRules]);
  const castAccents=useMemo(()=>new Map(castAreas.map(({event,cells})=>[event.unitId,effectAccentCells(cells,event.to!,5)])),[castAreas]);
  const visibleUnits=state.units.filter(unit=>!(activeResolution&&phase!=='settle'&&events.some(event=>event.kind==='respawn'&&event.unitId===unit.id))&&(alive(unit)||(viewingExchange&&events.some(event=>event.kind==='defeat'&&event.unitId===unit.id))));
  const totals:Record<Relation,number>={mine:0,ally:0,foe:0};
  for(const u of visibleUnits)if(alive(u))totals[relation(u)]++;
  const highlight=!viewingExchange&&(teamFocus||teamLock);
  useEffect(()=>{lockTeam(null);showTeam(null);setLastRead(null);setInspecting(false);onFighterHover?.(null)},[state.round,selected,viewingExchange,kind]);
  useEffect(()=>{
    if(!teamLock&&!inspecting)return;
    const escape=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();lockTeam(null);showTeam(null);setInspecting(false);setInspectedUnit(null);setInspectedNpc(null);setPinnedEnemy(null)}};
    window.addEventListener('keydown',escape,true);
    return ()=>window.removeEventListener('keydown',escape,true)
  },[teamLock,inspecting]);
  const orders:(TeamPlan['orders'][number]&Bend)[]=showOrders&&!viewingExchange?plan.orders.filter(order=>(!planning||order.unitId===selected||order.unitId===planning.focus||(order as {strike?:string}).strike)&&state.units.some(unit=>unit.id===order.unitId&&unit.owner===player&&(sharedAlliedOrders||canCommand(unit))&&alive(unit))):[];
  const queuedVolley=useMemo(()=>{
    if(!showOrders||viewingExchange)return null;
    try{return projectedVolley(adviceState,player,presentationOnlyRules?{orders}:validatePlan(state,player,{orders}))}catch{return null}
  },[state,adviceState,player,plan,showOrders,viewingExchange,presentationOnlyRules]);
  const bounds=useMemo(()=>battlefieldBounds(state.cells),[state.cells]);
  const full=wholeBoard(bounds,viewport);
  const focusSize=focusViewSize(viewport,detailScale);
  const clampCamera=(at:ScreenPoint)=>clampView(at,bounds,focusSize);
  const safeCamera=clampCamera(camera);
  const lens=zoom?{center:safeCamera,scale:detailScale}:full;
  const extent=focusViewSize(viewport,lens.scale);
  const view=zoom?[lens.center.x-extent.width/2,lens.center.y-extent.height/2,extent.width,extent.height].join(' '):
    [bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top].join(' ');
  const [manualPlan,setManualPlan]=useState(false);
  const currentLens=useBoardCamera(svgRef,view,viewingExchange?!detached:!!guide&&!manualPlan&&kind==='cast',viewingExchange?playback?.clock:undefined);
  const towerMix=frameEncounter&&!!(state as {tower?:{fixed?:boolean}}).tower?.fixed;
  const impacts=useMemo(()=>impactArt(castAreas,events,state.units,towerMix?finalFields:undefined),[castAreas,events,state.units,towerMix,finalFields]);
  const screenScale=Math.max((zoom?focusSize.width:bounds.right-bounds.left)/viewport.width,(zoom?focusSize.height:bounds.bottom-bounds.top)/viewport.height);
  const viewCenter=zoom?safeCamera:{x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2};
  const liveMaterials=useMemo(()=>zoom&&!viewingExchange?planningMaterialCells(state.cells,{...viewCenter,width:focusSize.width,height:focusSize.height}):new Set<string>(),[state.cells,zoom,viewingExchange,viewCenter.x,viewCenter.y,focusSize.width,focusSize.height]);
  const reaction=useMemo(()=>exchangeReaction(previousState,state,player,Object.fromEntries(Object.entries(unitPresentation??{}).flatMap(([id,entry])=>entry.creatureId?[[id,getCreature(entry.creatureId).family]]:[]))),[previousState,state,player,unitPresentation]);
  const speechUnit=(!frameEncounter||activeResolution&&visibleUnits.length<6)&&viewingExchange&&phase==='settle'&&reaction&&!reactionOnCooldown(reaction,state.round,speechHistory.current)?state.units.find(unit=>unit.id===reaction.unitId):undefined;
  useEffect(()=>{if(speechUnit&&reaction){speechHistory.current.set(`${reaction.unitId}:${reaction.reason}`,state.round);for(const [key,round] of speechHistory.current)if(state.round-round>=3)speechHistory.current.delete(key)}},[speechUnit?.id,reaction?.reason,state.round]);
  const speechPoint=(unit:Unit)=>{const at=top(unit,state);return {x:(at.x-viewCenter.x)/screenScale+viewport.width/2,y:(at.y-viewCenter.y)/screenScale+viewport.height/2}};
  const speechObstacles:SpeechRect[]=speechUnit?visibleUnits.flatMap(unit=>{
    const at=speechPoint(unit),calloutScale=Math.max(1/screenScale,.7),rectangles:SpeechRect[]=[{x:at.x-SPRITE_SIZE/2/screenScale,y:at.y-SPRITE_SIZE*.8125/screenScale,width:SPRITE_SIZE/screenScale,height:SPRITE_SIZE/screenScale}];
    if(health.has(unit.id)||conditions.has(unit.id)||blockedFighters.has(unit.id))rectangles.push({x:at.x-110*calloutScale,y:at.y-Math.max((frameEncounter?221:148)/screenScale,36)-34*calloutScale,width:220*calloutScale,height:(conditions.has(unit.id)?94:68)*calloutScale});
    return rectangles;
  }):[];
  // Focus keeps the characters and their conditions visible at every readable scale.
  const tacticalOverview=!zoom;
  const compactWorld=viewport.width<=600||viewport.height<250;
  const plannedOrigin=orders.find(order=>order.unitId===selected)?.move||selectedUnit;
  // A suggested move is a destination the player must be able to see.
  // Reframe on focus changes only, never on a pointer preview.
  function planFrame(origin:Point){
    const landing=guide?.cue?.kind==='move'?guide.cue.at:undefined;
    return planningCamera({close:frameEncounter,viewport,origin,landing,legalTargets,cells:state.cells,
      contextTargets:livingUnits,frameEncounter:frameEncounter||viewport.width>=650});
  }
  const forecastCells=new Map((canInteract&&showOrders?forecast?.cells:undefined)?.map(cell=>[key(cell),cell])??[]);
  // Tower simulates revealed enemy actions as well. A projected absence is
  // meaningful (one-shot or consumed field), not a cue to guess from radius.
  const projected=useMemo(()=>new Map(afterFields?.map(c=>[key(c),c])),[afterFields]);
  const forecastAt=(id:string)=>{
    const preview=forecastCells.get(id),after=projected.get(id);
    const selectedMix=planning?.contact;
    const inside=selectedMix?.cells.some(p=>key(p)===id);
    if(!affected.has(id)&&!inside)return preview;
    // A one-shot mixture (or an intercepted spell) may no longer be on
    // the final board. Keep the actual contact, never a cancelled aim.
    if(inside&&selectedMix&&!after?.ttl){
      const f=fieldNote(selectedMix.id,true);
      return {field:f.id,name:f.name,changed:true,rounds:0,ice:false,shortRule:f.rule,color:f.color,symbol:''};
    }
    if(!after)return preview;
    if(!after.ttl)return preview?{...preview,rounds:0}:undefined;
    const field=fieldNote(after.ice&&after.terrain==='water'?'ice':after.terrain,towerMix);
    return {field:after.terrain,name:field.name,changed:preview?.changed??true,rounds:after.ttl,ice:!!after.ice,shortRule:field.rule,color:field.color,symbol:preview?.symbol??''};
  };
  const predictedTime=(rounds?:number)=>rounds===undefined?'':rounds===0?'Impact only':rounds+' turn'+(rounds===1?'':'s');
  const activeCell=state.cells.find(cell=>key(cell)===(hovered||(aimTarget?key(aimTarget):focused)));
  const activeUnit=activeCell?livingUnits.find(unit=>same(unit,activeCell)):undefined;
  const pointed=rosterHover||previewEnemyId||(studying?planning?.focus:undefined)||(hovered?activeUnit?.id:undefined);
  const readCell=frameEncounter?cellIndex.get(hovered??(aimTarget?key(aimTarget):lastRead??(plannedOrigin?key(plannedOrigin):focused)))??activeCell:activeCell;
  const readUnit=readCell?livingUnits.find(u=>same(u,readCell)):undefined;
  const readNote=readCell?groundNote(readCell,towerMix):null;
  const aimedMark=readCell&&!inspecting&&sharedMarks?.get(key(readCell));
  const toBe=readCell&&!inspecting&&forecastAt(key(readCell));
  const toNote=toBe&&(toBe.changed||toBe.rounds!==undefined)?fieldNote(toBe.ice&&toBe.field==='water'?'ice':toBe.field,towerMix):null;
  const focusedCue=toNote&&towerMix&&projected.size?reactionCue(toNote.id,planning?.contact?.id===toNote.id&&planning.contact.refresh):undefined;
  const hoveredEnemy=hovered?livingUnits.find(unit=>unit.owner!==player&&key(unit)===hovered):undefined;
  const threatId=enemyRangeSubject({kind,inspecting,viewingExchange,card:previewEnemyId,hover:hoveredEnemy?.id,focus:rangeFocus,pinned:pinnedEnemy});
  const threatUnit=livingUnits.find(unit=>unit.owner!==player&&unit.id===threatId);
  const enemyRange=useMemo(()=>threatUnit&&enemyThreat?enemyThreat(threatUnit.id):null,[enemyThreat,threatUnit?.id]);
  const selectedMovement=useMemo(()=>showOrders&&!viewingExchange?movementPreview(adviceState,player,plan,selected):null,[adviceState,player,plan,selected,showOrders,viewingExchange]);
  const legalTargetKey=legalTargets.map(key).join('|');
  const readingMode=inspecting?'terrain':enemyRange?'enemy':undefined;
  useEffect(()=>onReadMode?.(readingMode),[onReadMode,readingMode]);
  useEffect(()=>{
    if(!pinnedEnemy)return;
    const dismiss=(e:globalThis.KeyboardEvent)=>{
      if(e.key!=='Escape')return;
      e.preventDefault();e.stopImmediatePropagation();setPinnedEnemy(null);setRangeFocus(null);setHovered(null);
    };
    window.addEventListener('keydown',dismiss,true);
    return ()=>window.removeEventListener('keydown',dismiss,true);
  },[pinnedEnemy]);
  const showReach=legal.size>0&&!enemyRange;
  const showArea=canInteract&&!inspecting&&!studying&&!enemyRange&&spellFootprint.length>0;
  const rangeEdge=showReach?rangeBoundaryPath(legalTargets,heightAt):'';
  const shadeTurns=showArea?spellFootprint.map(c=>forecastAt(key(c))?.rounds)
   :inspecting&&!viewingExchange?state.cells.map(c=>c.ttl):[];
  const shades=[3,2,1].filter(n=>shadeTurns.includes(n));
  const effectEdge=showArea?rangeBoundaryPath(spellFootprint,heightAt):'';
  const tileAction=(point:Point)=>{
    if(inspecting||studying||!canInteract||pinnedEnemy)return;
    const occupant=livingUnits.find(u=>same(u,point));
    if(decisionStep==='review')return occupant?.owner===player&&occupant.id!==selected?'Select fighter':occupant&&occupant.owner!==player&&kind==='move'?'Show enemy reach':'Plan set · Edit to change';
    if(kind==='move'&&occupant){
      if(occupant.owner!==player)return 'Show enemy reach';
      if(occupant.id===selected&&decisionStep==='move')return 'Stay and aim';
      return canCommand(occupant)?'Select fighter':'Inspect ally';
    }
    if(!showReach)return;
    if(bend?.picking)return legal.has(key(point))?'Bend here':'Cannot bend here';
    if(bend?.via&&same(point,bend.via))return bend.carried?'Bend · Carry '+bend.carried:'Bend point';
    if(!legal.has(key(point)))return kind==='cast'?'Outside aim range':'Cannot land here';
    return kind==='cast'?'Aim here':'Move here';
  };
  const movementThreats=useMemo(()=>canInteract&&kind==='move'&&selected?movementRisks(adviceState,player,plan,selected,legalTargets):new Map(),[adviceState,player,plan,selected,canInteract,kind,legalTargetKey]);
  const hoverMovement=showReach&&kind==='move'&&selectedUnit&&activeCell&&legal.has(key(activeCell))?movementPreview(adviceState,player,plan,selectedUnit.id,activeCell):null;
  const movementReadout=hoverMovement?.hasMove?hoverMovement:selectedMovement?.hasMove?selectedMovement:null;
  const tileReferences=new Map<string,{point:Point;active:boolean}>();
  for(const order of orders.filter(order=>order.unitId===selected))for(const point of [order.move,order.cast])if(point)tileReferences.set(key(point),{point,active:false});
  if(activeCell&&!viewingExchange)tileReferences.set(key(activeCell),{point:activeCell,active:true});
  const hoverRoute=hoverMovement?.hasMove?hoverMovement.route.map(point=>state.cells.find(cell=>same(cell,point))!):null;
  const hoverEffort=movementReadout?.effort??null;
  const cuePath=useMemo(()=>{
    const hint=guide?.cue;
    if(!showReach||!selectedUnit||kind!=='move'||hint?.kind!=='move'||!legal.has(key(hint.at)))return;
    if(hovered&&!same(hint.at,activeCell??selectedUnit)&&hoverRoute)return;
    const steps=movementPath(motionState,selectedUnit.id,hint.at);
    return steps?.length?[selectedUnit,...steps].map(p=>top(p,state)):undefined;
  },[guide?.cue,selectedUnit,motionState,kind,showReach,hovered,legalTargetKey]);
  const drawing=canInteract&&frameEncounter&&!inspecting&&!studying&&!enemyRange&&kind==='cast';
  const pickedVia=bend?.picking&&hovered&&activeCell&&legal.has(key(activeCell))?activeCell:bend?.via;
  const lockedShot=orders.find(o=>o.unitId===selected&&o.cast&&aimTarget&&same(o.cast,aimTarget));
  const selectedShot=planning?.actors.find(a=>a.id===selected&&a.kind==='cast'&&a.target&&aimTarget&&same(a.target,aimTarget));
  // An early interception cancels the pickup. A raw waypoint exists on
  // the order, but only a reached waypoint is included on the trace.
  const via=selectedShot?selectedShot.via:bend?pickedVia:!guide?.meeting?lockedShot?.via:undefined;
  const meeting=selectedShot?.meeting??guide?.meeting;
  const castFocus=drawing&&zoom&&!bend?.picking&&plannedOrigin&&aimTarget&&inspectedSpell
    &&(legal.has(key(aimTarget))||lockedShot)?{
     route:flightRoute(selectedShot?.release??forecast?.origin??plannedOrigin,meeting??aimTarget,via,selectedShot?.flightFraction),
     actor:meeting?undefined:livingUnits.find(unit=>same(unit,aimTarget)),
     element:inspectedSpell.element,locked:!!lockedShot
    }:undefined;
  const firstLeg=drawing&&pickedVia&&plannedOrigin&&inspectedSpell&&!castFocus&&!selectedShot
   ?flightRoute(plannedOrigin,pickedVia):undefined;
  // Introduce the entire suggested footprint once when the aiming step opens.
  // Never follow the pointer to a different target or undo a player's framing.
  const lessonView=useRef('');
  useLayoutEffect(()=>{
    if(!guide||viewingExchange||kind!=='cast'){lessonView.current='';return}
    const fixed=!!castFocus?.locked;
    const id=state.version+'-'+selected+'-'+spellId+(via?'-'+key(via):'');
    if(manualPlan||!zoom||!viewportReady||!selectedUnit||studying||(!guide.suggested&&!fixed)||!spellFootprint.length||lessonView.current===id)return;
    lessonView.current=id;
    const subjects:Subject[]=spellFootprint.map(cell=>({...top(cell,state),kind:'ground'}));
    for(const unit of livingUnits)if(unit.id===selected||planning?.actors.some(a=>a.id===unit.id)||spellFootprint.some(at=>same(at,unit)))subjects.push({...top(unit,state),kind:'fighter'});
    if(plannedOrigin)subjects.push({...top(plannedOrigin,state),kind:'ground'});
    if(via)subjects.push({...flightPoint(via),kind:'ground'});
    if(planning?.contact?.meeting){
      // A collision can be several hexes away from either unit. Keep
      // both shooters in frame, even when neither is inside the cloud.
      const anchors=planning.actors.flatMap(a=>[a.origin,a.release,...(a.via?[a.via]:[])]);
      const points=[...anchors,...spellFootprint].map(p=>top(p,state));
      for(const a of anchors){
       const at=top(a,state);points.push({x:at.x-22,y:at.y-110},{x:at.x+22,y:at.y-110});
      }
      const fit=fitEffect(points,viewport,ACTION_HEX_PIXELS);
      setDetailScale(fit.scale);setCamera(fit.center);
      return;
    }
    const frame=frameExchange({moves:[],casts:subjects,hits:[],fallback:[]},viewport,bounds).cast;
    if(frame.scale>lens.scale*1.52){
      // Long lines should keep the caster, impact and focused field in
      // frame. Do not pan on hover or change a manual zoom.
      if(!planning?.contact)return;
      const compact=fitEffect([...planning.points.map(p=>top(p,state)),{x:top(selectedUnit,state).x,y:top(selectedUnit,state).y-105}],viewport,ACTION_HEX_PIXELS);
      if(compact.scale<lens.scale*1.62){setDetailScale(Math.max(lens.scale,compact.scale));setCamera(compact.center)}
      return;
    }
    setDetailScale(Math.max(lens.scale,frame.scale));setCamera(frame.center);
  },[guide?.suggested,castFocus?.locked,kind,selected,spellId,state.version,viewingExchange,viewportReady]);
  useLayoutEffect(()=>{setManualPlan(false)},[selected,focusRequest,viewingExchange]);
  const eventKey=`${state.version}-${playback?.key??replay}`;
  usePlaybackAnimationsV44(svgRef,playback?.clock,activeResolution,eventKey,phase);
  const reviewing=!!trace&&viewingExchange&&!activeResolution;
  const showTraces=!!trace&&viewingExchange&&(reviewing||!!traceSelection&&(phase==='impact'||phase==='cast'));
  // Use exactly the same actors for traces and waypoints. In a crowded
  // exchange hide incidental casts first, keeping collisions and threats.
  const planRays=planning&&!viewingExchange&&!inspecting&&showOrders?planning.actors.filter(a=>
    a.side!=='foe'&&(a.id===planning.focus||planning.actors.length<=3||a.meeting||a.area.some(p=>planning.marks.get(key(p))?.danger))
  ):[];
  const reviewRays=showTraces&&trace&&zoom?trace.actors.filter(a=>trace.actors.length<=3||a.id===trace.focus||a.meeting)
   .sort((a,b)=>Number(a.id===trace.focus)-Number(b.id===trace.focus)):[];
  const turns=new Map<string,Bend&{via:Point}>();
  const markTurn=(turn:Bend)=>{if(turn.via)turns.set(key(turn.via),{via:turn.via,carried:turn.carried,relayId:turn.relayId})};
  for(const a of [...planRays,...reviewRays])if(!bend?.picking||a.id!==selected)markTurn(a);
  if(drawing&&via)markTurn(selectedShot??{...bend,via});
  const liveTurns=new Set<string>();
  if(activeResolution)for(const cast of events){
   if(cast.kind!=='cast'||!cast.via||turns.has(key(cast.via)))continue;
   const clash=clashEvents.find(e=>cast.unitId&&e.participants?.includes(cast.unitId));
   if((clash?.flightFraction??1)<=.5)continue;
   markTurn(cast);liveTurns.add(key(cast.via));
  }
  const tracedTiles=reviewing?(trace?.contact?.cells??trace?.actors[0]?.area??[]):[];
  const beforeImpact=activeResolution&&(phase==='move'||phase==='cast');
  const beforeResults=activeResolution&&phase!=='settle';
  const shownEndgame=beforeResults&&previousEndgameZone?previousEndgameZone:endgameZone;
  const endgameEdges=useMemo(()=>endgameBoundaries(shownEndgame,state.cells),[shownEndgame,state.cells]);
  // Accessible descriptions follow the same discrete snapshots as the visual
  // health bars and reduced-motion figures; they never announce future damage.
  const describedUnits=beforeResults&&previousState?previousState.units.filter(alive).map(unit=>{
    if(phase==='move')return unit;
    const move=events.find(event=>event.kind==='move'&&event.unitId===unit.id),push=events.find(event=>event.kind==='push'&&event.unitId===unit.id);
    const at=move?.to||push?.from||unit;
    return {...unit,q:at.q,r:at.r};
  }):livingUnits;
  const motions=useMemo(()=>new Map(state.units.map(unit=>[unit.id,battlefieldMotion(previousMotionState,motionState,unit.id,instance)])),[previousMotionState,motionState,instance]);
  // Keep both real fighters and their destinations clear. During playback the
  // complete authoritative route is protected, so a canopy cannot hide a walk.
  // Clear a narrow space across canopies for each visible trajectory. This
  // leaves the hex, its terrain footprint and the collision model untouched.
  const sightLines=(planning?.actors??trace?.actors??[]).flatMap(a=>{
    if(!a.stop)return [];
    const points=flightRoute(a.release,a.stop,a.via,a.flightFraction).points;
    return points.slice(1).map((dest,i)=>({src:points[i],dest}));
  });
  if(firstLeg)for(const [i,dest] of firstLeg.points.slice(1).entries())sightLines.push({src:firstLeg.points[i],dest});
  const crossesLine=(x:number,y:number,size:number)=>sightLines.some(({src,dest})=>{
    const dx=dest.x-src.x,dy=dest.y-src.y,cy=y-size*.45;
    const t=Math.max(0,Math.min(1,((x-src.x)*dx+(cy-src.y)*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(src.x+t*dx-x,src.y+t*dy-cy)<size*.46+12;
  });
  const scenerySubjects=[...visibleUnits.map(unit=>top(unit,state)),...orders.flatMap(order=>order.move?[top(order.move,state)]:[]),...intents.map(intent=>top(intent.anchor,state)),...(activeCell&&!viewingExchange?[top(activeCell,state)]:[]),...(activeResolution?[...motions.values()].flatMap(motion=>motion?.frames.map(frame=>top(frame.point,state))??[]):[])];
  useEffect(()=>{const svg=svgRef.current;if(!svg)return;const update=()=>{const box=svg.getBoundingClientRect();if(box.width&&box.height){setViewport({width:box.width,height:box.height});setViewportReady(true)}};update();const observer=new ResizeObserver(update);observer.observe(svg);return()=>observer.disconnect()},[]);
  // Start on the selected character's useful reach on every screen. This is a one-time
  // default: choosing Overview remains respected through later planning edits.
  useEffect(()=>{setPinnedEnemy(null);setRangeFocus(null)},[state.version,selected,viewingExchange,kind]);
  useEffect(()=>{if(!viewportReady||initialPlanningView.current)return;initialPlanningView.current=true;if(!viewingExchange)setZoom(true)},[viewportReady,viewingExchange]);
  useEffect(()=>{if(initialCamera.current)return;initialCamera.current=true;const at=top(selectedUnit||ownUnits[0]||{q:0,r:0},state);setCamera({x:at.x,y:at.y-42})},[state,selectedUnit,ownUnits]);
  // Keep the local encounter stable while choosing a spell, moving a ghost or
  // aiming. Only a new character, deliberate Focus, or resizing reframes it.
  useEffect(()=>{if(!plannedOrigin)return;if(viewingExchange){pendingFocus.current=true;return;}const fitted=planFrame(plannedOrigin);setDetailScale(fitted.scale);setCamera(fitted.center);setFocused(key(plannedOrigin));setHovered(null)},[selected,focusRequest,viewport.width,viewport.height]);
  useEffect(()=>{
    setRevealedClashes([]);if(!activeResolution)return;
    if(playback?.clock){let shown='';const reveal=(elapsed:number)=>{const next=clashEvents.flatMap((event,index)=>projectileMeetingMs(event.flightFraction??1)<=elapsed?[index]:[]),stamp=next.join(',');if(stamp!==shown){shown=stamp;setRevealedClashes(next)}};reveal(playback.clock.read().elapsed);return playback.clock.subscribeFrame(reveal)}
    const timers=clashEvents.map((event,index)=>setTimeout(()=>setRevealedClashes(visible=>[...visible,index]),projectileMeetingMs(event.flightFraction??1)));
    return()=>timers.forEach(clearTimeout);
  },[activeResolution,eventKey,playback?.clock]);
  useEffect(()=>{if(playback||!replaying)return;const timer=setTimeout(()=>{setReplaying(false);replayCallback.current?.(false)},RESOLUTION_MS);return()=>clearTimeout(timer)},[!!playback,replaying,replay,state.version]);
  useEffect(()=>{if(playback)return;if(!activeResolution){setPhase('settle');return}setPhase('move');const cast=setTimeout(()=>setPhase('cast'),PHASE_MS.cast),impact=setTimeout(()=>setPhase('impact'),PHASE_MS.impact),settle=setTimeout(()=>setPhase('settle'),PHASE_MS.settle);return()=>{clearTimeout(cast);clearTimeout(impact);clearTimeout(settle)}},[!!playback,activeResolution,eventKey]);
  const shots=useMemo(()=>{
    if(!viewingExchange)return null;
    const moves:Subject[]=[],casts:Subject[]=[],hits:Subject[]=[],fallback:Subject[]=[];
    const put=(list:Subject[],point:Point|undefined,kind:Subject['kind']='fighter',snapshot=state)=>{
      if(point)list.push({...top(point,snapshot),kind});
    };
    for(const event of events){
      const at=eventCell(event,state,previousState);
      switch(String(event.kind)){
        case 'move':
          put(moves,event.from,'fighter',previousState||state);
          if(event.unitId)for(const step of motions.get(event.unitId)?.movePath||[])put(moves,step);
          put(moves,at);break;
        case 'cast':case 'strike':
          put(casts,event.from);
          if(!event.unitId||!clashedUnits.has(event.unitId))put(casts,at,'ground');
          if(event.kind==='cast'&&event.from&&at){
            const clash=clashEvents.find(c=>event.unitId&&c.participants?.includes(event.unitId));
            for(const p of flightRoute(event.from,clash?.meeting??at,event.via,clash?.flightFraction).points.slice(1,-1))casts.push({...p,kind:'ground'});
          }
          break;
        case 'push':put(casts,event.from);put(casts,at);put(hits,at,'result');break;
        case 'defeat':case 'respawn':case 'heal':case 'damage':case 'block':case 'status':
          put(hits,at,'result');break;
      }
    }
    for(const {event,cells} of [...castAreas,...clashAreas]){
      if(event.meeting)casts.push({...flightPoint(event.meeting),kind:'result'});
      for(const point of cells)put(casts,point,'ground');
    }
    for(const id of new Set([...conditions.keys(),...blockedFighters,...health.keys()]))
      put(hits,state.units.find(unit=>unit.id===id),'result');
    // A Guard is still a participant. Include each release, even if it
    // caused no damage. Otherwise the shot can crop the front or back row.
    if(frameEncounter){
      for(const actor of previousState?.units.filter(alive)??[]){
        const release=events.find(e=>e.kind==='move'&&e.unitId===actor.id)?.to??actor;
        put(casts,release);
        if(visibleUnits.length>4)put(moves,actor);
      }
    }
    const actors=resolutionActorIds(previousState,state,events,ownUnits.map(unit=>unit.id),presentationOnlyRules);
    for(const actor of state.units)if(actors.has(actor.id))put(fallback,actor);
    return frameExchange({moves,casts,hits,fallback},viewport,bounds);
  },[viewingExchange,eventKey,state,previousState,viewport.width,viewport.height]);
  useLayoutEffect(()=>{setDetached(false)},[eventKey,viewingExchange,traceSelection]);
  useLayoutEffect(()=>{
    if(!viewingExchange){const saved=returnCamera.current;if(saved){const fitted=saved.zoom&&pendingFocus.current&&plannedOrigin?planFrame(plannedOrigin):null;setCamera(fitted?.center||saved.camera);setDetailScale(fitted?.scale??saved.scale);setZoom(saved.zoom);if(pendingFocus.current&&plannedOrigin){setFocused(key(plannedOrigin));setHovered(null);}returnCamera.current=null;pendingFocus.current=false;}return;}
    if(!returnCamera.current)returnCamera.current={camera:{...safeCamera},scale:detailScale,zoom};
    if(!shots||detached)return;
    let shot=shots[reviewing?'cast':phase];
    if(reviewing&&trace&&(traceSelection||trace.contact)){
      const focus=trace.actors.find(a=>a.id===trace.focus);
      const points:Subject[]=[];
      for(const a of trace.actors)points.push({...top(a.release,state),kind:'fighter'},{...top(a.landing,state),kind:'fighter'});
      for(const a of trace.actors)if(a.stop&&a.kind==='cast'){
        for(const p of flightRoute(a.release,a.stop,a.via,a.flightFraction).points.slice(1))points.push({...p,kind:'ground'});
      }
      if(focus)points.push({...top(focus.origin,state),kind:'ground'});
      for(const p of tracedTiles)points.push({...top(p,state),kind:'ground'});
      if(focus?.target&&!focus.meeting)points.push({...top(focus.target,state),kind:'fighter'});
      const close=frameExchange({moves:[],casts:points,hits:[],fallback:[]},viewport,bounds).cast;
      if(points.length&&traceSelection&&close.scale<shot.scale*.8)shot=close;
    }
    setDetailScale(shot.scale);setCamera(shot.center);setZoom(true);
  },[viewingExchange,shots,phase,detached,reviewing,trace,traceSelection]);

  function previewCell(point:Point|null) {
    if(frameEncounter){
      if(point)setLastRead(key(point));
      onFighterHover?.(point?livingUnits.find(u=>same(u,point))?.id??null:null);
    }
    onMarkHover?.(point?{q:point.q,r:point.r}:null);setHovered(point?key(point):null);onPreviewCell?.(!inspecting&&!pinnedEnemy&&point&&legal.has(key(point))?{q:point.q,r:point.r}:null)}
  function focusCell(point:Point) {const id=key(point);setFocused(id);refs.current.get(id)?.focus();if(zoom){const at=top(point,state);setCamera(clampCamera({x:at.x,y:at.y-42}))}}
  function onKey(event:KeyboardEvent<SVGGElement>,point:Point) {
    if(event.altKey||event.ctrlKey||event.metaKey||event.nativeEvent.isComposing)return;
    if(event.key==='Escape'){event.preventDefault();setPinnedEnemy(null);setRangeFocus(null);setHovered(null);return}
    if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(point);return}
    if(event.key==='Home'){event.preventDefault();focusCell({q:0,r:0});return}
    const vectors:Record<string,Point>={ArrowRight:{q:1,r:0},ArrowLeft:{q:-1,r:0},ArrowUp:{q:0,r:-1},ArrowDown:{q:0,r:1},q:{q:-1,r:1},e:{q:1,r:-1}};
    const delta=vectors[event.key];if(!delta)return;event.preventDefault();const next=state.cells.find(cell=>cell.q===point.q+delta.q&&cell.r===point.r+delta.r);if(next)focusCell(next);
  }
  function focusView() {setManualPlan(false);const fitted=planFrame(plannedOrigin||selectedUnit||{q:0,r:0});setDetailScale(fitted.scale);setCamera(fitted.center);setZoom(true)}
  useImperativeHandle(teamCamera,()=>points=>{
    const frame=fitEffect(points.flatMap(point=>{const p=top(point,state);return [p,{x:p.x,y:p.y-117}]}),viewport,ACTION_HEX_PIXELS);
    setDetailScale(frame.scale);setCamera(frame.center);setZoom(true);
  },[state,viewport]);
  function showEffect() {const points=[...(forecast?.origin?[forecast.origin]:plannedOrigin?[plannedOrigin]:[]),...(via?[via]:[]),...spellFootprint];const fitted=fitEffect(points.map(point=>top(point,state)),viewport,ACTION_HEX_PIXELS);setDetailScale(fitted.scale);setCamera(fitted.center);setZoom(true)}
  function setLens(next:Lens){
    if(viewingExchange)setDetached(true);else setManualPlan(true);
    setCamera(next.center);setDetailScale(next.scale);setZoom(next.scale<full.scale-.00001);
  }
  function magnify(factor:number,x=viewport.width/2,y=viewport.height/2){
    setLens(zoomAt(currentLens(viewport,lens),factor,{x,y},viewport,bounds));
  }
  useWheel(svgRef,event=>{
    if(drag.current?.moved)return;
    const box=svgRef.current!.getBoundingClientRect();
    magnify(wheelFactor(event.deltaY,event.deltaMode,box.height),event.clientX-box.left,event.clientY-box.top);
  });
  function pointerDown(event:PointerEvent<SVGSVGElement>) {
    if(!event.isPrimary||event.button!==0)return;
    dragged.current=false;
    if(zoom)drag.current={x:event.clientX,y:event.clientY,lens:currentLens(viewport,lens),id:event.pointerId,moved:false};
  }
  function pointerMove(event:PointerEvent<SVGSVGElement>) {
    const start=drag.current;
    if(!start||start.id!==event.pointerId)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;
    if(!start.moved){
      if(Math.hypot(dx,dy)<5)return;
      start.moved=true;dragged.current=true;setPanning(true);previewCell(null);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setLens(panBy(start.lens,dx,dy,viewport,bounds));
  }
  function finishPan(event:PointerEvent<SVGSVGElement>){
    if(drag.current?.id!==event.pointerId)return;
    drag.current=null;setPanning(false);
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function choose(point:Point) {
    if(dragged.current){dragged.current=false;return}
    lockTeam(null);setFocused(key(point));setHovered(key(point));setInspectedNpc(null);
    const enemy=livingUnits.find(unit=>unit.owner!==player&&same(unit,point));
    if(enemyThreat&&enemy&&!viewingExchange&&kind==='move'&&!inspecting){setPinnedEnemy(current=>current===enemy.id?null:enemy.id);setRangeFocus(null);setHovered(null);onPreviewCell?.(null);return}
    if(pinnedEnemy){setPinnedEnemy(null);setRangeFocus(null);previewCell(null);return}
    if(inspecting&&!viewingExchange){const occupant=livingUnits.find(unit=>same(unit,point));setInspectedUnit(onInspectUnit?null:occupant?.id||null);if(occupant)onInspectUnit?.(occupant.id);return;}
    if(canInteract)onCell(point.q,point.r);
  }
  function inspectCreature(id:string){const intent=intents.find(entry=>entry.id===id);if(!intent)return;setInspectedNpc(current=>current===id?null:id);setInspecting(false);onPreviewCell?.(null);const at=top(intent.anchor,state);setCamera({x:at.x,y:at.y-42});setZoom(true);setDetailScale(1);}

  // A diagonal neighbour's head projects into the back fighter's base.
  // Keep the labels on the open half of the hex. Don't anticipate a move
  // during playback by looking at the fighter's destination.
  const fieldsHere=beforeImpact?previousFields:finalFields;
  const accents=useMemo(()=>fieldAccents(fieldsHere),[fieldsHere]);
  const transientMarks=(guide?.steps||[]).concat(guide?.rays||[]);
  const labels=frameEncounter&&!viewingExchange&&inspecting?
    fieldMarks(fieldsHere,visibleUnits.map(u=>top(u,state)),{...viewCenter,width:viewport.width*screenScale,height:viewport.height*screenScale},screenScale,inspecting,towerMix)
      .filter(({at})=>inspecting||!transientMarks.some(({from,to})=>{
        const a=top(from,state),b=top(to,state),dx=b.x-a.x,dy=b.y-a.y;
        const t=Math.max(0,Math.min(1,((at.x-a.x)*dx+(at.y-a.y)*dy)/(dx*dx+dy*dy||1)));
        return Math.hypot(at.x-a.x-dx*t,at.y-a.y-dy*t)<22*screenScale;
      })):[];
  // Lay out the visible phase, never the positions a hidden order will reach.
  const fighters:Fighter[]=visibleUnits.map(unit=>{
    const point=describedUnits.find(actor=>actor.id===unit.id)??unit;
    const at=top(point,phase==='move'&&beforeResults&&previousState?previousState:state);
    const creature=unitPresentation?.[unit.id]?.creatureId;
    const focus=unit.id===(studying?planning?.focus:selected)&&!viewingExchange;
    return {...at,id:unit.id,body:creature?getCreature(creature).strengthClass:champion(unit.championId).body,
      compact:frameEncounter&&visibleUnits.length>4&&!focus&&!guide?.life?.[unit.id]&&!covered?.has(unit.id)&&!knownGuards?.has(unit.id),
      cover:!!covered?.has(unit.id)||!!knownGuards?.has(unit.id)};
  });
  const places=arrangeFighters(fighters,screenScale);
  useLayoutEffect(()=>{
    if(activeResolution&&phase!=='settle'&&svgRef.current?.querySelectorAll){
      return trackMovingFigures(svgRef.current,fighters,places,screenScale);
    }
  },[activeResolution,phase,eventKey,screenScale,state]);
  const frame={left:viewCenter.x-extent.width/2,right:viewCenter.x+extent.width/2,
    top:viewCenter.y-extent.height/2,bottom:viewCenter.y+extent.height/2};
  const obstacles:Rect[]=[...places.values()];
  const book=calloutSpace(frame,obstacles);
  const notices=new Map<string,ScreenPoint>();
  const badgeScale=Math.max(.88,Math.min(2.4,screenScale*.93));
  const resultScale=Math.max(.88,Math.min(2.1,screenScale*.87));
  const reserve=(id:string,label:string,key:string)=>{
    const slot=places.get(id);if(!slot)return;
    const x=(slot.left+slot.right)/2;
    const anchor=book({x,y:slot.top-29*resultScale},Math.max(83,26+label.length*9)*resultScale,57*resultScale);
    if(anchor){notices.set(key+id,{x:anchor.x,y:anchor.y+5*resultScale});obstacles.push(anchor.rect)}
  };
  if(activeResolution&&phase==='settle'){
    for(const [id,value] of health)reserve(id,value.label,'health');
    for(const id of blockedFighters)reserve(id,'Blocked','block');
    for(const [id,change] of conditions)reserve(id,(statusInfo(change.id)?.name??change.id)+(change.added?'':' ended'),'status');
  }
  const cueAt=guide?.cue?.kind==='move'?top(guide.cue.at,state):undefined;
  const cueScale=Math.max(.93,Math.min(1.7,screenScale*.92));
  const cueSlot=cueAt&&!viewingExchange&&kind==='move'?book(cueAt,102*cueScale,107*cueScale):undefined;
  const flags=new Map<string,ScreenPoint>();
  if(!activeResolution&&zoom)for(const unit of visibleUnits){
    const stack=visibleStatusStack(unit.statuses);
    if(!stack.visible.length)continue;
    const box=places.get(unit.id)!;
    const lines=stack.visible.length+Number(!!stack.hidden);
    const tag=book({x:box.right+20*badgeScale,y:(box.top+box.bottom)/2},34*badgeScale,lines*24*badgeScale+4,true);
    if(tag)flags.set(unit.id,{x:tag.x,y:tag.rect.top+13*badgeScale});
  }
  let activeTag:ScreenPoint|undefined;
  const leader=visibleUnits.find(u=>u.id===(studying?planning?.focus:selected));
  if(leader&&!viewingExchange&&castFocus?.actor?.id!==leader.id){
    const box=places.get(leader.id)!;
    const center=(box.left+box.right)/2;
    const behind=fighters.some(other=>other.id!==leader.id&&Math.abs(other.x-center)<TILE_STEP_X*.76&&other.y<box.bottom-64&&other.y>box.top-118);
    if(!behind){
      const size=Math.max(15,13*screenScale);
      const above={x:center,y:box.top-size};
      const anchor=book(above,(unitName(leader).length*.74+1.3)*size,size*1.6);
      if(anchor&&Math.abs(anchor.x-center)<18&&Math.abs(anchor.y-above.y)<30)activeTag=anchor;
    }
  }
  const markers=new Map([...places].map(([id,p])=>[id,{shift:p.dx,side:p.dx>0?1:-1}]));
  function resultPosition(key:string){
    const p=notices.get(key);
    return p?`translate(${p.x} ${p.y}) scale(${resultScale})`:undefined;
  }
  function unitFigure(unit:Unit) {
    const at=top(unit,state),old=previousState?.units.find(entry=>entry.id===unit.id&&alive(entry)),before=old&&previousState?top(old,previousState):at;
    const shown=beforeResults&&old?old:unit;
    const move=events.find(event=>event.kind==='move'&&event.unitId===unit.id),push=events.find(event=>event.kind==='push'&&event.unitId===unit.id),cast=events.find(event=>(event.kind==='cast'||String(event.kind)==='strike')&&event.unitId===unit.id);
    const mid=move?.to?top(move.to,state):push?.from?top(push.from,state):at;
    const damaged=events.some(event=>event.kind==='damage'&&event.unitId===unit.id&&(event.amount??0)>0),healed=health.get(unit.id)?.kind==='heal',bounced=events.some(event=>event.kind==='bounce'&&event.unitId===unit.id);
    const isSelected=unit.id===(studying?planning?.focus:selected)&&!viewingExchange,order=orders.find(entry=>entry.unitId===unit.id),guarding=activeResolution?unit.guard:unit.owner===player&&showOrders&&!!order?.guard;
    const placement=places.get(unit.id)!;
    const creatureId=unitPresentation?.[unit.id]?.creatureId;
    const body=creatureId?getCreature(creatureId).strengthClass:champion(unit.championId).body;
    const figureSize=placement.size,offset=0;
    const flag=flags.get(unit.id);
    const contextualStatus=visibleUnits.length<=4||isSelected||activeUnit?.id===unit.id;
    const number=state.units.filter(entry=>entry.owner===unit.owner).findIndex(entry=>entry.id===unit.id)+1;
    const direction=activeResolution?resolutionFacing(phase,old||unit,motions.get(unit.id)?.movePath||[],cast?.via?{...cast,to:cast.via}:cast,unit.owner===0?2:6):order?.cast?facing(order.move||unit,order.via??order.cast,unit.owner===0?2:6):order?.move?facing(unit,order.move,unit.owner===0?2:6):unit.owner===0?1:7;
    const route=motions.get(unit.id)?.movePath;
    const sliding=!!move&&!!route?.some(at=>{
      const cell=previousCellIndex.get(key(at));
      return cell&&isIce(cell);
    });
    const action:PixelAction=!alive(unit)&&!beforeResults?'defeat':activeResolution&&phase==='move'&&!!move&&!sliding?'walk':activeResolution&&phase==='cast'&&!!cast?'cast':activeResolution&&phase==='impact'&&damaged?'hit':'idle';
    const staticAt=phase==='move'?before:phase==='cast'||phase==='impact'?mid:at;
    const motion={'--px-static-x':`${staticAt.x-at.x}px`,'--px-static-y':`${staticAt.y-at.y}px`,'--px-dx':`${before.x-at.x}px`,'--px-dy':`${before.y-at.y}px`,'--px-mid-dx':`${mid.x-at.x}px`,'--px-mid-dy':`${mid.y-at.y}px`} as CSSProperties;
    if(action==='walk'&&route?.length&&!creatureId){
      const stride=routeGait(unit.championId,route.length,PHASE_MS.cast);
      Object.assign(motion,{'--hex-stride-ms':stride.duration+'ms','--hex-heel-ms':stride.secondFoot+'ms'});
    }
    const side=relation(unit),lit=frameEncounter&&(viewingExchange?!!(traceSelection||reviewing)&&trace?.focus===unit.id:highlight?highlight===side:pointed===unit.id||!!planning?.contact&&planning.actors.some(a=>a.id===unit.id));
    const edge=frameEncounter?{'--trace-edge':SIDES[side].ink,'--trace-width':Math.min(3,Math.max(1.6,screenScale*1.35))+'px'} as CSSProperties:undefined;
    return <g key={unit.id} data-pose={action} data-body={body} style={edge} data-actor-id={frameEncounter?unit.id:undefined} data-relation={frameEncounter?side:undefined} data-lit={lit||undefined} transform={`translate(${at.x},${at.y})`} className={`px-unit${isSelected?' px-unit-selected':''}`} aria-hidden="true" onClick={()=>choose(unit)} onPointerEnter={event=>{if(event.pointerType==='mouse')previewCell(unit)}}>
      <title>{`${unitName(unit)} · ${unitLabel(unit)} · ${shown.hp}/${shown.maxHp} health · ${shown.flux}/${shown.maxFlux} Flux${activeStatusInsights(shown.statuses).map(status=>` · ${status.name}: ${status.effect} ${status.durationLabel}.`).join('')}`}</title>
      <g key={eventKey} className={`px-unit-motion${activeResolution&&(move||push)?' px-unit-moving':''}`} style={activeResolution?{...motion,...motions.get(unit.id)?.style}:undefined}><g data-figure-place={unit.id} transform={`translate(${placement.dx} ${placement.dy})`}><g className={activeResolution&&bounced?'px-unit-bounce':undefined} style={activeResolution&&bounced?{animationDelay:`${eventDelayMs(events.find(event=>event.kind==='bounce'&&event.unitId===unit.id)!,events)}ms`}:undefined}>
        {action==='walk'&&<g transform={'translate('+offset+' 0)'} className="hx-footfalls" data-wet={cellIndex.has(key(unit))&&isFlooded(cellIndex.get(key(unit))!)}>
          <path d="M-30 4h-12l-6-4h13m2-5h-7" /><path d="M27 6h13l6-4H34m-3-6h9"/>
        </g>}
        <ellipse cx={offset} cy="1" rx={figureSize*.27} ry="12" fill="#141308" opacity=".39"/>
        {frameEncounter?<g transform="scale(1 .60)"><Footing side={side} offset={offset} width={figureSize*.30} chosen={isSelected} lit={lit}/></g>:<><ellipse className="folio-groundring" cx={offset} cy="0" rx={figureSize*.257} ry="21" fill="none" stroke={isSelected?'#ffe177':unitColor(unit)} strokeWidth={isSelected?6:4}/>
        <path d="M-28 0v5l12 7M28 0v5l-12 7" fill="none" stroke="#fff3ce" strokeWidth={isSelected?6:4}/>
        <path d="M-28 0v5l12 7M28 0v5l-12 7" fill="none" stroke={unitColor(unit)} strokeWidth={isSelected?3:2}/></>}
        {!frameEncounter&&isSelected&&<><path d="M-31-1-16-11h32l15 10v8l-15 9h-32l-15-9Z" fill="none" stroke="#2c2519" strokeWidth="1.5"/><path className="px-selection-arrow" d="M-7-117H7v5H3v5H-3v-5H-7Z" fill="#efc657" stroke="#2c2519" strokeWidth="1.5"/></>}
        {isSelected&&(!frameEncounter||activeTag)&&castFocus?.actor?.id!==unit.id&&<text className="px-active-name" y={activeTag?activeTag.y-at.y-placement.dy+5:-Math.round(figureSize*.8+9)} style={frameEncounter&&zoom?{fontSize:Math.max(15,13*screenScale),strokeWidth:Math.max(4,3.2*screenScale)}:undefined}>{unitName(unit)}</text>}
        <foreignObject data-folio-size={figureSize} x={offset-figureSize/2} y={-figureSize*.8125} width={figureSize} height={figureSize} pointerEvents="none" className={activeResolution&&healed?'px-heal-glow':''}>{creatureId?<CombatCreature creatureId={creatureId} key={`${unit.id}-${eventKey}-${phase}-${action}`} action={action} facing={direction} releaseMs={CAST_ANTICIPATION_MS} size={figureSize} idleMotion={frameEncounter&&zoom&&!viewingExchange}/>:ANIMATED_CHARACTER_IDS.includes(unit.championId)?<ChampionFrames key={unit.id} id={unit.championId} action={action} facing={direction} size={figureSize} releaseMs={CAST_ANTICIPATION_MS}/>:<PixelChampion id={unit.championId} action={action} facing={direction} size={figureSize} motion="quiet" castLeadMs={CAST_ANTICIPATION_MS}/>}</foreignObject>
        <StatusAura unit={shown}/>
        <rect x="-35" y="-108" width="70" height="116" fill="transparent" className="px-unit-hitbox"/>
        {guarding&&<g transform="translate(29 -23)" className="px-guard"><path d="M-8-12H8V2L4 6v3H-4V6L-8 2Z" fill="#e4ca87" stroke="#2c2519" strokeWidth="2"/><path d="M-4-4v5h4V-6H4" fill="none" stroke="#74531e" strokeWidth="2"/></g>}
        <g className="px-unit-badge" style={frameEncounter?{display:'none'}:undefined} transform="translate(-30 -17)"><path d="M-7-9H7v3h3V6H7v3H-7V6h-3V-6h3Z" fill={unitColor(unit)} stroke={isSelected?'#f8e4a0':'#fff3ce'} strokeWidth="2"/><text className="px-unit-number" y="4" fill="#fff3ce">{number}</text></g>
        {zoom&&!activeResolution&&flag&&(()=>{const all=visibleStatusStack(shown.statuses),stack=contextualStatus?all:{visible:all.visible.slice(0,1),hidden:all.hidden+Math.max(0,all.visible.length-1)};return <g data-contextual={contextualStatus} className="px-status-stack" transform={`translate(${flag.x-at.x-placement.dx} ${flag.y-at.y-placement.dy}) scale(${badgeScale})`} data-status-unit={unit.id}>{stack.visible.map(([id,status],index)=>{const meta=statusInfo(id),insight=statusInsight(id,shown.statuses[id as keyof typeof shown.statuses]);return <g key={id} transform={`translate(0 ${index*24})`} className={`px-status px-status-${id}`} data-status={id} data-turns={status.turns}><title>{`${meta?.name||id}: ${insight?.effect||''} ${status.turns} round${status.turns===1?'':'s'} left.`}</title><rect x="-14" y="-10" width="28" height="22" rx="2" fill="#14202c"/><rect x="-14" y="-10" width="28" height="22" rx="2" fill={meta?.color||'#e5cc9a'} fillOpacity={status.turns===4?.54:effectOpacity(status.turns)*.37} stroke={meta?.color||'#e5cc9a'} strokeWidth="1.2"/><text x="-5" y="5" fill={meta?.color||'#e5cc9a'}>{(meta?.symbol||id.slice(0,1)).slice(0,2)}</text><text className="px-status-duration" x="10" y="9">{status.turns}</text></g>})}{stack.hidden>0&&<g transform={`translate(0 ${stack.visible.length*24})`} className="px-status-overflow"><rect x="-11" y="-8" width="22" height="16" rx="2" fill="#fff3ce" stroke="#2c2519"/><text y="4">+{stack.hidden}</text></g>}</g>})()}
      </g></g></g>
    </g>;
  }

  return <div className={`px-board px-board-v7 px-board-v8 px-board-v13 px-board-v17 px-combat-life px-combat-pacing-v16 px-element-clarity-v22 px-combat-clarity-v23 px-crafted-world-v24${playback?.clock?' px-clock-owned':''}${compactWorld?' px-compact-world':''}${activeResolution?' px-resolving':''}${zoom?' px-focused':''}${tacticalOverview?' px-tactical-overview':''}`} data-read-map={frameEncounter||undefined} data-reach={showReach?kind:undefined} data-preview-area={showArea||undefined} data-decision={decisionStep} data-emphasis={highlight||undefined} data-reading={frameEncounter&&!viewingExchange&&inspecting||undefined} data-expanded={wide||undefined} data-battle-step={viewingExchange?phase:kind} data-guide-order={guide?'true':undefined} data-province={land.name} data-viewing-exchange={viewingExchange||undefined} data-playback-phase={activeResolution?phase:undefined} style={{'--px-text-duration':`${EVENT_TEXT_MS}ms`,'--px-impact-delay':`${PHASE_MS.impact}ms`,'--px-cast-duration':`${CAST_POSE_MS}ms`,'--px-settle-delay':`${PHASE_MS.settle}ms`} as CSSProperties}>
    {activeResolution&&<style>{[...motions.values()].filter(Boolean).map(motion=>motion!.keyframes+motion!.facingKeyframes).join('\n')}</style>}
    <div className="px-board-toolbar" ref={panelRef} data-tools-open={frameEncounter?toolsOpen:undefined}
      onClick={e=>{const b=(e.target as Element).closest('button');if(frameEncounter&&b&&!b.closest('.hx-scale,.ff-view,.ff-reset,.px42-threat-key'))setToolsOpen(false)}}>
    {frameEncounter&&<>
     {(!viewingExchange&&(teamLock||inspecting))&&<button className="ff-reset" onClick={()=>{lockTeam(null);showTeam(null);setInspecting(false);setInspectedUnit(null);setInspectedNpc(null);setToolsOpen(false)}}>Done</button>}
     {wide&&<button className="ff-reset" onClick={()=>setWide(false)}>Orders</button>}
     {viewingExchange&&detached&&!toolsOpen&&<button className="ff-reset" aria-label="Follow the action" onClick={()=>setDetached(false)}>Follow</button>}
     <button type="button" className="ff-view" aria-label="Battlefield view options" aria-expanded={toolsOpen} onClick={()=>setToolsOpen(x=>!x)}>{toolsOpen?'Close':'View'}</button>
    </>}{enemyRange&&threatUnit&&<div className="px42-threat-key" aria-label={`${unitName(threatUnit)} possible movement and spell reach`} data-tip="Possible reach from public movement, terrain, statuses and ready spells. Spell reach includes areas affected after any legal move; it is not a committed attack or guaranteed damage."><strong>{unitName(threatUnit)}</strong><span><i/>Move</span><span className="px42-threat-spell"><i/>{enemyRange.readySpells?'Spell reach':'No ready spell'}</span>{pinnedEnemy&&<span>Click away to close</span>}{pinnedEnemy&&<button type="button" aria-label="Clear enemy range" onClick={()=>{setPinnedEnemy(null);setRangeFocus(null);setHovered(null)}}>×</button>}</div>}{(showReach||showArea||shades.length>0)&&<div className={`px16-range-key is-${kind}`} aria-label="Map key">
       {showReach&&<span className="hx-reach-label"><i/>{kind==='move'?'Move':bend?.picking?'Bend':'Aim'}</span>}
       {showArea&&<span className="hx-area-label"><i/>Area</span>}
       {shades.length>0&&<span className="hx-time-key" data-tip={durationGuide} aria-label="Deeper colour lasts longer">{shades.map(n=><b key={n} style={{backgroundColor:'rgba(105,215,255,'+.66*effectOpacity(n)+')'}}>{n}</b>)} {shades.length===1&&shades[0]===1?'turn':'turns'}</span>}
     </div>}{!viewingExchange&&inspecting&&intents.length>0&&<div className="px-npc-tools" aria-label="Inspect elemental inhabitants">{intents.length===1?<button type="button" aria-pressed={inspectedNpc===intents[0].id} onClick={()=>inspectCreature(intents[0].id)}>{intents[0].phase==='pulse'?'◆':'◇'} {intents[0].name}</button>:<select aria-label="Inspect an elemental inhabitant" value={inspectedNpc||''} onChange={event=>event.target.value?inspectCreature(event.target.value):setInspectedNpc(null)}><option value="">Creatures · {intents.length}</option>{intents.map(intent=><option key={intent.id} value={intent.id}>{intent.name} · {intent.phase==='pulse'?'acts':'rests'}</option>)}</select>}</div>}{frameEncounter&&!viewingExchange&&<>{inspecting&&<strong className="bm-ground-mode">Ground · rounds left</strong>}<TeamKey totals={totals} locked={teamLock} focus={showTeam} toggle={lockTeam}/></>}<div className="px-camera-tools" role="group" aria-label="Battlefield view">
      {!viewingExchange&&<button type="button" aria-pressed={inspecting} className={frameEncounter?'bm-inspect':undefined} aria-label="Inspect terrain and characters without giving orders" data-tip={inspecting?'Return to planning':'Inspect terrain and effects · numbers show rounds left'} onClick={()=>{setInspecting(value=>!value);setInspectedNpc(null);setInspectedUnit(null);setPinnedEnemy(null);previewCell(null)}}>{frameEncounter?<><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.5" d="M1 5 8 1 15 5 8 9Z M1 8 8 12 15 8 M1 11 8 15 15 11"/></svg><b>{inspecting?'Done':'Ground'}</b></>:<>⌕ <span>Inspect</span></>}</button>}
      {frameEncounter&&<div className="hx-scale"><button type="button" aria-label="Smaller hexes" data-tip="Zoom out · Mouse wheel down" disabled={!zoom} onClick={()=>magnify(1.22)}>−</button><button type="button" aria-label="Larger hexes" data-tip="Zoom in · Mouse wheel up" disabled={lens.scale<=CLOSE_SCALE} onClick={()=>magnify(1/1.22)}>+</button></div>}
      {viewingExchange&&detached&&(!frameEncounter||toolsOpen)&&<button type="button" aria-label="Follow the action" data-tip="Resume following the action" onClick={()=>setDetached(false)}>◎ Follow</button>}
      <button type="button" aria-label={zoom?'Overview':'Focus'} data-tip={zoom?'Overview · Drag the field to pan, use the wheel to zoom':'Focus on the action'} onClick={()=>{initialPlanningView.current=true;if(zoom)setLens(full);else if(viewingExchange)setDetached(false);else focusView()}}>{frameEncounter?(zoom?'⊞':'◎'):zoom?'−':'+'} <span>{zoom?'Overview':'Focus'}</span></button>
      {!viewingExchange&&spellFootprint.length>1&&<button type="button" className="px-fit-effect" aria-label="Fit complete spell effect" onClick={showEffect}>⌖ <span>Fit spell</span></button>}
      
      {events.length>0&&(!viewingExchange||!onReplay)&&<button type="button" onClick={()=>{if(onReplay){onReplay();return}if(playback)return;setReplay(value=>value+1);setReplaying(true);onReplayChange?.(true)}} aria-pressed={activeResolution} aria-label="Replay the last exchange" disabled={activeResolution}>↻ <span>Replay</span></button>}
      {!viewingExchange&&<button type="button" className="hx-expand" aria-label={wide?'Show orders':'Expand battlefield'} aria-pressed={wide} data-tip={wide?'Show orders · Esc':'Expand battlefield · Hide side panels'} onClick={()=>setWide(!wide)}>
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" d={wide?'M1 5H5V1M11 1V5H15M15 11H11V15M5 15V11H1':'M1 6V1H6M10 1H15V6M15 10V15H10M6 15H1V10'}/></svg>
      </button>}
      {zoom&&<button type="button" className="px-pan-toggle" aria-label="Show battlefield pan controls" aria-expanded={panControls} data-tip="Pan · Drag the field or use arrow controls" onClick={()=>{if(viewingExchange)setDetached(true);setPanControls(value=>!value)}}>✥ <span>Pan</span></button>}
    </div></div>
    <div className="px-stage">
      <svg ref={svgRef} className="px-battlefield" viewBox={view} role="group" aria-label={`Battlefield. References run left to right and top to bottom across ${boardRadius*2+1} rows. Arrow keys and Q/E move focus; Enter selects a hex. Wheel to zoom. Drag to pan. Overview shows the map; Fit spell shows its full area.`} onContextMenu={event=>{
        if(!frameEncounter||viewingExchange)return;
        if(!inspecting&&!toolsOpen&&!pinnedEnemy&&!onBack)return;
        event.preventDefault();
        if(inspecting||toolsOpen){setInspecting(false);setToolsOpen(false);setInspectedUnit(null);setInspectedNpc(null)}
        else if(pinnedEnemy){setPinnedEnemy(null);setRangeFocus(null);setHovered(null)}
        else onBack?.();
      }} onPointerDown={pointerDown} onPointerMove={pointerMove} data-panning={panning||undefined} data-following={viewingExchange&&!detached||undefined} onPointerUp={finishPan} onPointerCancel={finishPan} onLostPointerCapture={event=>{if(drag.current?.moved)finishPan(event)}} onClickCapture={event=>{if(dragged.current&&event.detail>0){dragged.current=false;event.stopPropagation();event.preventDefault()}}} onPointerLeave={event=>{if(!event.currentTarget.hasPointerCapture(event.pointerId)){drag.current=null;if(event.pointerType==='mouse')previewCell(null)}}}>
        <defs>
          <HighlandPaints uid={instance}/>
          <pattern id={instance+'-blast'} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <path d="M2 0V7" stroke="#142338" strokeOpacity=".44" strokeWidth="1.7"/>
            <path d="M2 0V7" stroke="#fff9dc" strokeOpacity=".74" strokeWidth=".94"/>
          </pattern>
          {!frameEncounter&&Object.entries(WORLD_SURFACES).flatMap(([biome,frame])=>[0,1,2].map(phase=>(
            <pattern key={biome+phase} id={`${instance}-world-${biome}${phase||''}`} width="176" height="120"
              patternTransform={`translate(${phase*27+frame} ${phase*19+frame})`} patternUnits="userSpaceOnUse" overflow="hidden">
              <image className="px-world-surface" href={`/pixel/folio/${biome}.webp`} x="0" y="0" width="176" height="120" preserveAspectRatio="none"/>
            </pattern>
          )))}
          <pattern id={`${instance}-stone`} width="22" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H22M0 12H22M11 0V6M0 6H22M3 6v6M20 6v6" fill="none" stroke="#5b472a" strokeWidth="1" opacity=".35"/></pattern><pattern id={`${instance}-ground`} width="96" height="48" patternUnits="userSpaceOnUse"><path d="M8 16h3v2H8M59 34h2v2h-2M31 39h5M83 11h3" fill="#8c7546" stroke="#8c7546" strokeWidth="1" opacity=".14"/></pattern><pattern id={`${instance}-area`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V11" stroke="#2c2519" strokeWidth="2" opacity=".5"/></pattern></defs>
        <rect x={bounds.left-1000} y={bounds.top-1000} width={bounds.right-bounds.left+2000} height={bounds.bottom-bounds.top+2000} fill="#1b3435"/>
        {!frameEncounter&&<g className="px24-distant-woods" aria-hidden="true" pointerEvents="none">{fringe.map(tree=><g key={tree.id} transform={`translate(${tree.x} ${tree.y})`}><Scenery index={tree.frame} source={provinceArt(land,'tree')} size={tree.size*(compactWorld?.72:1)}/></g>)}</g>}
        <path className="px24-land-shadow" aria-hidden="true" pointerEvents="none" transform="translate(12 24)" d={state.cells.map(cell=>{const at=ground(cell);return `M${hexPolygon(at.x,at.y,0).replaceAll(',','L')}Z`;}).join('')}/>
        {state.cells.slice().sort((a,b)=>ground(a).y-ground(b).y||ground(a).x-ground(b).x).map(finalCell=>{
          const cell=beforeImpact?previousCellIndex.get(key(finalCell))||finalCell:finalCell;
          const at=surfacePoint(cell,cell.height),surface=terrainStyle(isIce(cell)?'ice':cell.terrain),substrate=biomeColors[cell.biome],field=hasField(cell),occupant=describedUnits.find(unit=>same(unit,cell)),isLegal=showReach&&legal.has(key(cell)),risk=kind==='move'?movementThreats.get(key(cell)):undefined;

          const painted=cell.ttl&&cell.ttl>0?groundNote(cell,towerMix):null;
          const blast=showArea&&affected.has(key(cell));
          return <g key={key(cell)} data-floor={key(cell)} data-turns={cell.ttl} data-height={cell.height} data-ground={painted?.stamp} data-biome={cell.biome} data-field={field?cell.terrain:undefined} data-pool={cell.ttl!==undefined&&cell.ttl>0?true:undefined}>
            <g aria-hidden="true" pointerEvents="none" shapeRendering="crispEdges" transform={`translate(${at.x} ${at.y}) scale(${TILE_SCALE})`}>
              {exposedCliffs(cell,state.cells).map(face=><CliffArtV24 key={face.edge} cell={cell} face={face}/>)}
              <g><polygon className="td-substrate" points={silhouette} fill={substrate.top} stroke={substrate.top} strokeWidth=".6"/><HighlandGround uid={instance} at={at} biome={cell.biome} edges={groundRims.get(key(cell))} spell={field} hex={silhouette}/>{!frameEncounter&&<><polygon className="px24-ground-texture" data-quiet={!!(isLegal||occupant||field)} points={silhouette} fill={`url(#${instance}-world-${cell.biome}${Math.abs(cell.q-cell.r*2)%3||''})`} opacity={(cell.biome==='water'?.5:cell.biome==='forest'?.42:.3)*(compactWorld?.55:1)}/>{!field&&<polygon className="hex-soil" points={silhouette} fill={land.wash} fillOpacity={cell.biome==='water'?.08:land.id===6?.35:.18}/>}<GroundDetailsV24 cell={cell} edges={groundRims.get(key(cell))} live={zoom&&!viewingExchange}/></>}<polygon points={silhouette} className="px-world-grid"/>
                {showReach&&!isLegal&&!painted&&!blast&&<polygon className="hx-outside" points={silhouette}/>}
                {cell.height>0&&<path d="M-44 15L0 30L44 15" className="hx-ledge"/>}
                <g className="hx-timed-ground" opacity={cell.ttl?effectOpacity(cell.ttl):1}>
                {field&&<polygon className="px-field-tint" points={silhouette} fill={surface.top} fillOpacity=".38" stroke={surface.mark} strokeWidth="2" strokeDasharray="4 3"/>}
                {painted&&<polygon className="hx-pool" points={silhouette} style={{'--material':painted.color} as CSSProperties}/>}
                <TerrainMaterialArt cell={cell} edges={(beforeImpact?previousEdges:finalEdges).get(key(cell))} change={activeResolution&&!beforeImpact?terrainTransition(previousCellIndex.get(key(cell)),cell):null} animate={zoom&&(activeResolution?phase==='impact'||phase==='settle':liveMaterials.has(key(cell)))}/><ElementSurface cell={cell} occupied={!!occupant} animate={zoom&&(activeResolution?phase==='impact'||phase==='settle':liveMaterials.has(key(cell)))}/>{liveMaterials.has(key(cell))&&<PlanningElementV45 cell={cell}/>}{accents.has(key(cell))&&<FieldAccent cell={cell} occupied={!!occupant} live={zoom&&!tacticalOverview}/>}</g><EndgameTile zone={shownEndgame} point={cell}/>
                {frameEncounter&&cell.biome==='forest'&&(inspecting||isLegal||!!occupant||activeCell&&same(activeCell,cell))&&<g data-forest-cover="1" pointerEvents="none" transform="translate(-29 9)"><path d="M-6-6H6V0L4 4 0 7-4 4-6 0Z" fill="#204036" stroke="#aadbaa" strokeWidth="1.4"/><path d="M-2-2H1V3" stroke="#d4ecc0" fill="none" strokeWidth="1.6"/></g>}
                {cell.well&&(() =>{const holder=(beforeImpact&&previousState?previousState.units:state.units).find(unit=>alive(unit)&&same(unit,cell));if(frameEncounter)return !holder&&!field&&!inspecting&&!(kind==='move'&&legal.has(key(cell)))&&!(activeCell&&same(activeCell,cell))?<path d="M-1 -9H6L1 -2H6L-5 10 -2 2H-7Z" fill="#ffdf91" stroke="#674b27" strokeWidth="1.2"/>:null;
                  return <>{!holder&&!field&&<Scenery source={provinceArt(land,'stone')} index={5} size={44} ground={-8}/>}<PixelWell owner={holder?.owner} color={holder?unitColor(holder):undefined} occupied={!!holder}/></>})()}
                {!viewingExchange&&(inspecting||activeCell&&same(activeCell,cell))&&!isIce(cell)&&cell.terrain!=='plain'&&(field||cell.biome==='earth'||cell.biome==='water')&&<g className="px-field-rune" style={{color:surface.mark}} opacity={occupant||cell.well?0.56:0.85}><PixelRune terrain={isIce(cell)?'black_ice':cell.terrain}/></g>}
                {(!frameEncounter||inspecting)&&cell.terrain!=='plain'&&cell.ttl!==undefined&&Array.from({length:Math.min(4,cell.ttl)},(_,index)=><rect key={index} x={-3*Math.min(4,cell.ttl!)+index*6} y="27" width="4" height="2" fill={surface.mark}/>)}
                {isLegal&&<polygon className={`px-target px-target-${kind}`} data-landing-risk={risk?.blocked?'blocked':risk?.contested?'contested':undefined} points={silhouette}/>}
                {isLegal&&kind==='move'&&(risk?.blocked||risk?.contested)&&!occupant&&<g className="hx-risk" transform="translate(0 -14)">
                  <circle r="5" fill="#351b21" stroke={risk.blocked?'#ff8b79':'#ffe285'} strokeWidth="1"/>
                  <path d={risk.blocked?'M-2-2L2 2M2-2L-2 2':'M0-3V.5M0 2V3'} stroke={risk.blocked?'#ff8b79':'#ffe285'} strokeWidth="1.7"/>
                </g>}
                {!viewingExchange&&!inspecting&&sharedMarks?.has(key(cell))&&(()=>{
                  const mark=sharedMarks.get(key(cell))!;
                  const uncertain=mark.rule==='Scouted target · effect unknown';
                  const lifetime=uncertain?undefined:projected.get(key(cell))?.ttl;
                  const stroke=uncertain?'#784106':mark.danger?'#952b21':mark.mix?'#473c23':'#23464b';
                  return <g pointerEvents="none" data-team-field={mark.name} data-team-danger={mark.danger} data-origin={intentSource(mark)}>
                    <polygon points={silhouette} data-team-rounds={lifetime} opacity={blast&&!mark.danger&&!uncertain?.16:lifetime?effectOpacity(lifetime):1} transform={frameEncounter?undefined:"scale(.89)"} fill={mark.color} fillOpacity={planning?mark.danger?.35:mark.mix?.29:.2:mark.mix?.62:.35} stroke={stroke} strokeWidth={planning&&!mark.danger?1.55:mark.mix||mark.danger?3:1.75} strokeDasharray={uncertain?'7 3':mark.mix||mark.danger?undefined:'6 4'}/>
                    {towerMix&&mark.center&&mark.mix&&mark.ingredients&&combinationFor(mark.ingredients)?<g transform="translate(-36,-7) scale(.43)"><FieldRune mix={combinationFor(mark.ingredients)!}/></g>:mark.center&&<path d="M0 -20 L9 -13 L0 -6 L-9 -13 Z" fill={mark.meeting?'#ffde72':'#fff8df'} stroke={stroke} strokeWidth="2.5"/>}
                    {mark.danger&&(!guide||occupant?.owner===player||mark.center&&!occupant)&&<g className="bm-target-alert" transform="translate(30,-9)"><circle r="10" fill={stroke}/><text textAnchor="middle" y="6" fill="#fff6e2" fontSize="18" fontWeight="bold">{uncertain?'?':'!'}</text></g>}
                  </g>
                })()}
                {blast&&(()=>{const predicted=forecastAt(key(cell)),rounds=predicted?.rounds;return <g data-forecast-tile={formatTile(cell)} data-field-rounds={rounds} data-forecast-field={predicted?.field}><polygon className="px-area-preview" points={silhouette} opacity={rounds===undefined?1:effectOpacity(rounds)} fill={guide?.meeting?"#ffe68a":predicted?.color||spellColor(spellId,selectedUnit?champion(selectedUnit.championId).element:'light')} fillOpacity={rounds!==undefined?.62:focusedSpell&&aimTarget?({centre:.4,inner:.23,rim:.11,precision:.29}[focusZone(focusedSpell,aimTarget,cell)]):.29} data-focus-zone={focusedSpell&&aimTarget?focusZone(focusedSpell,aimTarget,cell):undefined} stroke="#fff3ce" strokeWidth="1.5"/><polygon className="hx-area-hatch" points={silhouette} fill={`url(#${instance}-blast)`} stroke="none"/>{!frameEncounter&&predicted&&zoom&&aimTarget&&same(aimTarget,cell)&&<g className="px-field-forecast-marker" transform={`translate(0 19) scale(${Math.max(1,screenScale/TILE_SCALE)})`}><title>{`Planned ${predicted.name}: ${predicted.shortRule}`}</title><rect x="-10" y="-8" width="20" height="16" rx="2" fill="#fff7e0" stroke="#2c2519" strokeWidth="1"/><text y="4" fill="#2c2519">{predicted.symbol}</text></g>}</g>})()}
                {isLegal&&!(kind==='move'&&(occupant||risk?.blocked||risk?.contested))&&<g className="hx-reach-mark" data-mark={kind}
                  transform={`translate(${occupant?29:0} ${occupant?-9:-19}) scale(${Math.min(1.38,Math.max(.82,screenScale*.58))})`}>
                  {kind==='move'?planning?.crowdedTiles.has(key(cell))?
                    <path data-crowded-tile="" d="M0 -5L5 4H-5Z" style={{fill:'#ffae64',stroke:'#492531',strokeWidth:1.55}}/>:<circle r="3.15"/>:<path d="M0-4.9 5 0 0 4.9-5 0Z"/>}
                </g>}
                {activeResolution&&castAreas.filter(cast=>cast.cells.some(point=>same(point,cell))).map(({event,spell},index)=>
                  <g key={`${event.unitId}-${index}`} className="px-spell-impact" data-playback-effect="impact"
                    data-cast-unit={event.unitId} data-cast-spell={event.spellId} data-effect-cell={key(cell)}
                    style={{'--px-cast-color':spellColor(event.spellId,'light'),'--px-impact-delay':`${PHASE_MS.impact}ms`} as CSSProperties}>
                    <polygon className="px-impact-fill" points={silhouette} fill="var(--px-cast-color)"/>
                    <polygon className="px-impact-edge" points={silhouette} fill="none" stroke="#fff3ce" strokeWidth="3"/>
                    {impacts.centers.get(key(cell))===event
                      ?<ElementImpact element={spell.element} ice={!!spell.freeze} branch={spell.branch}/>
                      :castAccents.get(event.unitId)?.has(key(cell))&&!impacts.centers.has(key(cell))&&!impacts.accents.has(key(cell))?<ElementWake element={spell.element}/>:null}
                  </g>
                )}
                {activeResolution&&clashAreas.filter(clash=>clash.cells.some(point=>same(point,cell))).map(({event},index)=><g key={`clash-${index}`} className="px-spell-impact px-v16-clash-area" data-playback-effect="impact" data-clash-field={event.terrain} data-effect-cell={key(cell)} style={{'--px-cast-color':combinationFor(event.elements||[])?.color||'#d9ead4','--px-impact-delay':`${PHASE_MS.impact}ms`} as CSSProperties}><polygon className="px-impact-fill" points={silhouette} fill="var(--px-cast-color)"/><polygon className="px-impact-edge" points={silhouette} fill="none" stroke="#fff3ce"/></g>)}
              </g>
            </g>

          </g>;
        })}
        {enemyRange&&<EnemyThreatOverlayV42 preview={enemyRange} heightAt={heightAt}/>}
        <g className="px22-field-regions" data-active-fields={fieldsHere.length} aria-hidden="true">
          {fieldsHere.map((region,i)=>{
            const cut=instance+'-pool-'+i,note=fieldNote(region.material,towerMix);
            return <g key={region.id} className="px22-field-region" data-field-material={region.material} data-ground={note.stamp} data-surface={terrainMaterial(region.cells[0])} data-field-cells={region.cells.length} style={{'--field-color':note.color} as CSSProperties}>
              <clipPath id={cut}>{region.cells.map(cell=><polygon key={key(cell)} points={faces.get(key(cell))?.floor}/>)}</clipPath>
              <g clipPath={`url(#${cut})`}>
                <path className="px22-field-outline" d={region.path}/>
                <path className="px22-field-edge" d={region.path}/>
              </g>
            </g>
          })}
        </g>
        {activeResolution&&<g key={`contours-${eventKey}`} className="px22-impact-contours" aria-hidden="true">{[...castAreas,...clashAreas].map(({event,cells},index)=>{const path=rangeBoundaryPath(cells,heightAt);return path?<g key={index} className="px22-impact-contour" data-playback-effect="impact" data-impact-outline={event.kind==='clash'?event.terrain:event.spellId} data-impact-area={cells.length}><path className="px22-field-outline" d={path}/><path className="px22-field-edge" d={path}/></g>:null})}</g>}
        <EndgameBorders current={endgameEdges.current} next={endgameEdges.next}/>{!viewingExchange&&((!frameEncounter&&state.round===1)||inspecting)&&deploymentZones.map(zone=>{const points=zone.tiles.filter(point=>cellIndex.has(key(point)));if(!points.length)return null;const anchor=top(points[Math.floor(points.length/2)],state);return <g key={zone.label} className="px17-deployment" data-deployment-zone={zone.label} aria-hidden="true" pointerEvents="none">{points.map(point=>{const at=top(point,state);return <polygon key={key(point)} points={visibleHex(point,heightAt,8)} fill={zone.color} fillOpacity=".07" stroke={zone.color} strokeWidth="2" strokeDasharray="5 5"/>})}<g transform={`translate(${anchor.x} ${anchor.y+55}) scale(${Math.max(1,screenScale*.85)})`}><text y="4" fill={zone.color}>{zone.label}</text></g></g>})}
        {rangeEdge&&<g className={`px16-range-boundary is-${kind}`} aria-hidden="true" pointerEvents="none" data-range-boundary={kind}><path className="px16-range-shadow" d={rangeEdge}/><path className="px16-range-edge" d={rangeEdge}/></g>}
        {effectEdge&&(!planning?.contact||spellFootprint.length!==planning.cells.length)&&<g className="px16-effect-boundary" aria-hidden="true" pointerEvents="none" data-effect-boundary={spellFootprint.length}><path className="px16-range-shadow" d={effectEdge}/><path className="px16-effect-edge" d={effectEdge}/></g>}
        {showArea&&focusedSpell&&aimTarget&&<FocusedAreaV42 heightAt={heightAt} spell={focusedSpell} aim={aimTarget} cells={spellFootprint.map(point=>({...point,height:cellIndex.get(key(point))?.height??0}))}/>}
        {activeResolution&&<g key={`contacts-${eventKey}`} aria-hidden="true" pointerEvents="none">{contacts.map(contact=>{const at=top(contact.point,state);return <g key={contact.id} className={`px-ground-contact is-${contact.material}`} data-ground-contact={contact.material} data-contact-unit={contact.unitId} data-contact-at={contact.atMs} transform={`translate(${at.x} ${at.y+2}) scale(${contact.weight})`} style={{'--contact-delay':`${contact.atMs}ms`} as CSSProperties}>{contact.material==='water'&&<ellipse className="px-contact-ring" rx="22" ry="8"/>}{[-1,1].flatMap((side)=>[0,1].map(index=><path key={`${side}-${index}`} className="px-contact-particle" d={contact.material==='leaf'?'M-3 0 1-3 4-2 1 2-2 3Z':contact.material==='ice'?'M0-4 2 0 0 3-2 0Z':'M-2-3H2V1H-2Z'} style={{'--contact-x':`${side*(17+index*11)}px`,'--contact-y':`${-7-index*6}px`,'--contact-spin':`${side*(contact.material==='leaf'?45:12)}deg`} as CSSProperties}/>))}</g>;})}</g>}
        {/* Keep spell paths above raised faces, solid walls and canopies,
            but below fighters and their health bars. */}
        <g className="px-world-actors px-world-scenery">{[
          ...props.filter(prop=>prop.cell.biome!=='ruins').map(prop=>{
            const cell=(beforeImpact?previousCellIndex:cellIndex).get(key(prop.cell))||cellIndex.get(key(prop.cell))!,at=top(cell,state),x=at.x+prop.x,y=at.y+prop.y,size=prop.size*(prop.canopy?(frameEncounter?.94:1.03):(frameEncounter?1.08:1.34))*(compactWorld?.9:1),material=terrainMaterial(cell);
            const opacity=crossesLine(x,y,size)?.16:sceneryOpacity({x,y,size,canopy:prop.canopy},scenerySubjects,compactWorld);
            const variation=Math.abs(cell.q*11+cell.r*7);
            const natural=prop.frame===0?[0,11,0,7,9][variation%5]:prop.frame===1?[1,8,10,12][variation%4]:prop.frame===3?[3,13,14][variation%3]:prop.frame;
            return {key:`prop-${key(prop.cell)}`,depth:y,figure:<g transform={`translate(${x} ${y})`} className={`px-world-prop${opacity<1?' is-canopy-hidden':''}`} style={{opacity,'--scenery-alpha':opacity} as CSSProperties} data-world-prop={prop.frame} data-prop-material={material} data-scenery-opacity={opacity}>{prop.canopy&&<path d="M-47 -5h72v7h31v8h22v11H61v9H-4v-8h-33V9h-10Z" fill="#192d31" opacity=".29"/>}<ellipse cy="0" rx={size*.23} ry={size*.07} fill="#293e27" opacity=".16"/>{material==='scorched'&&prop.canopy?<Scenery index={17} size={size}/>:prop.canopy?<Scenery index={natural} source={provinceArt(land,'tree')} size={size}/>:<AtlasProp frame={natural} size={size}/>}{zoom&&!viewingExchange&&prop.canopy&&opacity>.65&&variation%3===0&&<g className="folio-leaffall" style={{animationDelay:-variation%8+'s'}}><path d="M-18 -81h11l-3 6h-8z" fill={land.leaf}/><path d="M23 -122h8l6 8H23z" fill="#f3d87c"/></g>}{(material==='frozen'||material==='scorched')&&<g className={`px17-prop-material is-${material}`}><path d={material==='frozen'?'M-18 0v-8h4v-6h3v12h4v4M14 1v-9h4v-5h3v15Z':'M-17 0h7v-5h4v7H5v-6h5V0h8v3H-17Z'}/></g>}</g>};
          }),
          ...[...(beforeImpact?previousSolids:finalSolids)].map(([id,footprint])=>{const cell=(beforeImpact?previousCellIndex:cellIndex).get(id)||cellIndex.get(id)!,at=top(cell,state);return {key:`solid-${id}`,depth:at.y+TILE_SCALE*15,figure:<g transform={`translate(${at.x} ${at.y}) scale(${TILE_SCALE})`}><polygon points={silhouette} stroke="#322c26" fill="#4a4134" strokeWidth="3.5"/><SolidTerrainV24 cell={cell} footprint={footprint} texture={frameEncounter?`${instance}-floor-rock`:`${instance}-world-ruins`}/>{!frameEncounter&&cell.biome==='ruins'&&<g opacity={Math.max(.25,sceneryOpacity({...at,size:152,canopy:true},scenerySubjects,compactWorld))}><Scenery source={provinceArt(land,'wall')} index={5} size={72} ground={9-footprint.lift}/></g>}</g>};}),
        ].sort((a,b)=>a.depth-b.depth||a.key.localeCompare(b.key)).map(actor=><g key={actor.key}>{actor.figure}</g>)}</g>
        {cuePath&&<TravelMarks route={cuePath}/>}
        {showReach&&hoverRoute&&selectedUnit&&!cuePath&&<g aria-hidden="true" pointerEvents="none" data-route-effort={hoverEffort} data-route-hexes={hoverRoute.length}><polyline className="px-v8-route-hover" points={[selectedUnit,...hoverRoute].map(point=>{const p=top(point,state);return `${p.x},${p.y}`}).join(' ')}/><polyline className="px-v8-route-ink" points={[selectedUnit,...hoverRoute].map(point=>{const p=top(point,state);return `${p.x},${p.y}`}).join(' ')}/>{hoverRoute.some(isIce)&&(()=>{const p=top(hoverRoute[hoverRoute.length-1],state);return <path className="px-v8-slide-stop" transform={`translate(${p.x} ${p.y})`} d="M-9-6H9V6H-9ZM-4-9V9M4-9V9"/>})()}</g>}
        {/* Intent lines are ground ink. A teammate crossing the line must keep a clear silhouette. */}
        <g className="px-orders" data-show-trail={castFocus?.locked||undefined} aria-hidden="true" pointerEvents="none">{orders.map(order=>{const unit=livingUnits.find(entry=>entry.id===order.unitId);if(!unit)return null;const destination=top(order.move||unit,state),number=state.units.filter(entry=>entry.owner===unit.owner).findIndex(entry=>entry.id===unit.id)+1,color=spellColor(order.spellId,champion(unit.championId).element),isSelected=unit.id===selected,related=forecast?.clashes?.some(clash=>!!selected&&clash.participants.includes(selected)&&clash.participants.includes(unit.id));const route=[unit,...(order.move?movementPath(motionState,unit.id,order.move)||[order.move]:[])].map(point=>top(point,state));return <g key={unit.id} className={`px-queued-order${isSelected?' is-selected':related?' is-related':' is-secondary'}${isSelected&&selectedMovement?.blocked?' is-blocked':isSelected&&selectedMovement?.contested?' is-contested':''}`} data-order-unit={unit.id} data-order-control={canCommand(unit)?'local':'ally'}>
          {order.move&&<><polyline className="px-move-path-shadow" points={route.map(point=>`${point.x},${point.y}`).join(' ')}/><polyline className="px-move-path" points={route.map(point=>`${point.x},${point.y}`).join(' ')}/><g transform={`translate(${destination.x} ${destination.y})`}><path d="M-20-4-10-10h20l10 6v8l-10 6h-20l-10-6Z" fill="#fff3ce" fillOpacity=".4" stroke="#1c5e5c" strokeWidth="2" strokeDasharray="4 3"/><text className="px-order-number" y="4">{number}</text></g></>}
          {(() => {
            const id=(order as {strike?:string}).strike,target=id&&livingUnits.find(u=>u.id===id);
            if(!target)return null;
            const end=top(target,state),dx=end.x-destination.x,dy=end.y-destination.y;
            return <g className="hx-melee-plan" transform={`translate(${destination.x} ${destination.y-22}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`}>
              <path d={`M18 0H${Math.hypot(dx,dy)*.64}`} stroke="#241921" strokeWidth="13"/>
              <path d={`M18 0H${Math.hypot(dx,dy)*.64}`} stroke="#ffd484" strokeWidth="6"/>
              <path transform={`translate(${Math.hypot(dx,dy)*.64} 0)`} d="M-5-17L20 0L-5 17Z" fill="#ffb854" stroke="#311922" strokeWidth="4"/>
            </g>
          })()}
          {!planning&&order.cast&&queuedVolley?.casts.some(cast=>cast.unitId===order.unitId)&&(()=>{const clash=forecast?.clashes?.find(entry=>entry.participants.includes(order.unitId))||queuedVolley.clashes.find(entry=>entry.participants.includes(order.unitId)),target=(order.unitId===selected?guide?.meeting:undefined)??clash?.meeting??order.cast!,release=queuedVolley.positions.get(order.unitId)||unit;return <><path className="px-cast-path" data-queued-cast-unit={order.unitId} data-queued-cast-origin={key(release)} d={flightRoute(release,target,order.via,clash?.flightFraction).path()} stroke={color}/>{!(order.unitId===selected&&(guide?.meeting||castFocus))&&<g transform={`translate(${top(order.cast!,state).x} ${top(order.cast!,state).y})`} stroke={color} fill="none" strokeWidth="2"><path d="M-23-5v-7h10M23-5v-7H13M-23 5v7h10M23 5v7H13"/><path d="M-5 0H5M0-4V4"/><text className="px-order-number" x="26" y="-15" stroke="none" fill={color}>{number}</text></g>}</>})()}
        </g>})}</g>
        {firstLeg&&inspectedSpell&&<ShotLine route={firstLeg} element={inspectedSpell.element} locked={false}/>}
        {castFocus&&(castFocus.route.turn||!forecast?.clashes.some(c=>selected&&c.participants.includes(selected)))&&<ShotLine {...castFocus}/>}
        {planning&&!viewingExchange&&!inspecting&&showOrders&&<g data-plan-layer={planning.focus??''} aria-hidden="true" pointerEvents="none">
         {planning.cells.length>0&&(planning.contact||studying||planning.focus!==selected)&&(()=>{
           const c=planning.contact,tint=c?fieldNote(c.id,true).color:planning.card?.actor.spell?groundColors[planning.card.actor.spell.element]:'#c7e9ff';
           const outline=rangeBoundaryPath(planning.cells,heightAt);
           return <g className="hx-field-focus" data-plan-field={c?.id??'aim'} data-plan-cells={planning.cells.length}>
            <path d={outline} fill="none" stroke="#142631" vectorEffect="non-scaling-stroke" strokeWidth="5"/>
            <path data-flow={c?'':undefined} d={outline} fill="none" stroke={tint} vectorEffect="non-scaling-stroke" strokeWidth="2.6" strokeDasharray="9 4" strokeLinejoin="round"/>
           </g>;
         })()}
         {planRays.map(a=>{
           const from=top(a.release,state),main=a.id===planning.focus;
           const team=SIDES[a.side];
           const hue=a.spell?groundColors[a.spell.element]:'#ffdb87';
           const route=a.stop&&a.kind==='cast'?flightRoute(a.release,a.stop,a.via,a.flightFraction):null;
           const end=route?.to,travel=route?.length??0,icon=route?.at(route.turn?route.turn.at/2:.32);
           const walk=!same(a.origin,a.release)&&a.side==='ally';
           const aim=end&&travel>24&&a.kind==='cast'&&!(a.id===selected&&(castFocus||bend?.picking));
           const path=route?.path();
           const release=walk?[a.origin,...(movementPath(motionState,a.id,a.release)??[a.release])].map(p=>{const at=top(p,state);return at.x+','+at.y}).join(' '):'';
           return <g key={a.id} data-plan-from={a.id} opacity={main?1:.89} strokeLinecap="round" fill="none">
            {walk&&<>
             <polyline points={release} stroke="#142839" strokeWidth="6" vectorEffect="non-scaling-stroke"/>
             <polyline points={release} stroke={team.ink} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeDasharray="2 7"/>
             <ellipse cx={from.x} cy={from.y} rx="29" ry="15" fill={team.color} stroke={team.ink} strokeWidth="4"/>
             <path d={team.shape} transform={'translate('+from.x+' '+from.y+')'} fill={team.ink}/>
            </>}
            {aim&&end&&<g data-plan-ray={a.spell?.id} data-stops={a.meeting?'midair':'aim'}>
             <path d={path} stroke="#142431" vectorEffect="non-scaling-stroke" strokeWidth={main?6:5}/>
             <path d={path} stroke={hue} vectorEffect="non-scaling-stroke" strokeWidth={main?3.5:2.5}/>
             <path d={path} className="pt-flow" stroke="#fffcea" strokeDasharray="2 28" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
             {!a.meeting&&<circle cx={end.x} cy={end.y} r="15" fill={hue} stroke="#132432" strokeWidth="4"/>}
             {travel>105&&a.spell&&icon&&(main||planning.actors.length<=3)&&<g transform={'translate('+icon.x+' '+icon.y+') scale('+Math.min(screenScale,2.1)+')'}>
              <path d="M-12 -6 0 -13 12 -6V6L0 13 -12 6Z" fill="#132230" stroke={hue} strokeWidth="1.5"/>
              <g transform="translate(-10 -10)"><ElementIcon spell={a.spell} size={20}/></g>
             </g>}
            </g>}
           </g>;
         })}
        </g>}
        {activeResolution&&phase==='impact'&&<g key={'break'+eventKey} aria-hidden="true">
         {castAreas.map(({event,spell,cells},index)=>event.to?<SpellBreak key={index} at={top(event.to,state)} element={spell.element} large={cells.length>7} dense={castAreas.length>3}/>:null)}
        </g>}
        {trace?.contact&&viewingExchange&&(reviewing||phase==='impact'||phase==='settle')&&(()=>{
         const c=trace.contact,outline=rangeBoundaryPath(c.cells,heightAt);
         const tint=fieldNote(c.id,true).color;
         return <g key={'mix-'+c.id+'-'+key(c.center)} data-landed={true} data-mix-footprint={c.id}
           className="hx-field-focus" aria-hidden="true" fill="none">
          <path d={outline} stroke="#102231" strokeWidth="5" vectorEffect="non-scaling-stroke"/>
          <path d={outline} stroke={tint} strokeWidth="2.8" vectorEffect="non-scaling-stroke"/>
          <polygon points={visibleHex(c.center,heightAt,5)} stroke={tint} strokeWidth="2" vectorEffect="non-scaling-stroke"/>
         </g>;
        })()}
        {showTraces&&trace&&zoom&&<g data-trace-paths={trace.contact?.kind??'single'} aria-hidden="true" pointerEvents="none">
          {!trace.contact&&tracedTiles.map(tile=>{
            const centre=trace.contact?.center??trace.actors[0]?.stop;
            return <polygon key={key(tile)} points={visibleHex(tile,heightAt,5)} fill="#fff5a8" fillOpacity=".08" stroke="#fff4bc" strokeWidth={centre&&same(centre,tile)?5:1.35} vectorEffect="non-scaling-stroke" strokeDasharray={centre&&same(centre,tile)?undefined:'4 5'}/>;
          })}
          {reviewRays.map(actor=>{
            const source=top(actor.release,state),origin=top(actor.origin,state),team=SIDES[actor.side];
            const route=actor.stop&&actor.kind==='cast'?flightRoute(actor.release,actor.stop,actor.via,actor.flightFraction):null;
            const end=route?.to??(actor.stop?top(actor.stop,state):null);
            const hue=actor.spell?groundColors[actor.spell.element]:team.ink;
            const main=actor.id===trace.focus;
            const path=route?.path()??(end?'M'+source.x+' '+(source.y-23)+' L'+end.x+' '+(end.y-14):'');
            return <g key={actor.id} data-caster={actor.id} opacity={main?1:.76} fill="none" strokeLinecap="round">
             {main&&reviewing&&!same(actor.origin,actor.release)&&<g>
              <ellipse cx={origin.x} cy={origin.y} rx="26" ry="15" stroke={team.ink} strokeWidth="4" fill="#172532" fillOpacity=".6"/>
              <path d={'M'+origin.x+' '+origin.y+'L'+source.x+' '+source.y} stroke="#132330" strokeWidth="9" strokeDasharray="4 14"/>
              <path d={'M'+origin.x+' '+origin.y+'L'+source.x+' '+source.y} stroke={team.ink} strokeWidth="5" strokeDasharray="4 14"/>
             </g>}
             {end&&<><path d={path} stroke="#13212c" strokeWidth={main?7:4} vectorEffect="non-scaling-stroke"/>
              <path d={path} stroke={hue} strokeWidth={main?3.5:2} vectorEffect="non-scaling-stroke"/>
              <circle cx={end.x} cy={end.y-(route?0:14)} r="13" fill={hue} stroke="#11212b" strokeWidth="4"/>
             </>}
            </g>
          })}
        </g>}
        {!viewingExchange&&<g aria-hidden="true" pointerEvents="none">{intents.filter(intent=>inspectedNpc?intent.id===inspectedNpc:intent.phase==='pulse').flatMap(intent=>intent.area.map(point=>{const at=top(point,state);return <polygon key={`${intent.id}-${key(point)}`} className={`px-npc-telegraph${intent.phase==='pulse'?' is-pulse':''}`} data-inhabitant-footprint={intent.id} points={visibleHex(point,heightAt,7)}/>;}))}</g>}
        {labels.length>0&&<GroundLabels items={labels} scale={screenScale} inspect={inspecting}/>}
        {planning?.contact?.meeting&&!guide?.meeting&&!inspecting&&(()=>{
          const center=flightPoint(planning.contact.meeting);
          return <g pointerEvents="none" data-collision-preview="true" transform={`translate(${center.x} ${center.y}) scale(${Math.min(screenScale,2.4)})`}>
            <path d="M0 -19L6 -8 17 -13 11 -3 20 1 8 6 12 16 1 10 -10 17 -8 6 -20 2 -10 -4 -16 -14 -5 -8Z" fill="#ffda59" stroke="#432624" strokeWidth="2.7"/>
            <path d="M-5-5 5 5 M-5 5 5-5" stroke="#30231e" strokeWidth="3.5"/>
          </g>;
        })()}
        {reviewing&&trace?.contact?.meeting&&zoom&&(()=>{
          const center=flightPoint(trace.contact.meeting);
          return <g pointerEvents="none" data-actual-meeting={trace.contact.id} transform={`translate(${center.x} ${center.y}) scale(${screenScale})`}>
            <path d="M0 -21 6 -10 19 -14 12 -3 23 3 10 7 11 19 0 12 -12 19 -11 7 -23 2 -12 -3 -18 -14 -6 -10Z" fill="#ffda59" stroke="#30231e" strokeWidth="2.7"/>
            <path d="M-5-5 5 5 M-5 5 5-5" stroke="#30231e" strokeWidth="3.5"/>
          </g>;
        })()}
        {castFocus?.actor&&screenScale<2.8&&(()=>{
          const at=castFocus.route.to,actor=castFocus.actor;
          const box=places.get(actor.id);
          const center=box?{x:(box.left+box.right)/2,y:box.top-22*screenScale}:at;
          const position=book(center,Math.max(108,(unitName(actor).length+9)*8+28)*screenScale,36*screenScale);
          if(!position)return null;
          return <TargetFlag at={position} top={0} scale={screenScale} friend={actor.owner===player} name={unitName(actor)} change={guide?.life?.[actor.id]}/>;
        })()}
        <g className="px-well-values" aria-hidden="true" pointerEvents="none">{state.cells.filter(cell=>cell.well&&(inspecting||activeCell&&same(activeCell,cell)||legal.has(key(cell))&&kind==='move')).map(cell=>{
          const shown=beforeImpact?previousState?.cells.find(entry=>same(entry,cell))||cell:cell,at=top(cell,state),owner=(beforeImpact&&previousState?previousState.units:state.units).find(unit=>alive(unit)&&same(unit,cell))?.owner;
          if(frameEncounter&&owner!==undefined)return null;
          return <g key={key(cell)} className="px-well-badge" data-well={key(cell)} data-owner={owner??'neutral'} transform={`translate(${at.x+(frameEncounter||tacticalOverview?0:48)} ${at.y+(frameEncounter?0:tacticalOverview?13*screenScale:36)}) scale(${screenScale})`}><path d="M-13-9H13v3h3V6h-3v3H-13V6h-3V-6h3Z" fill={owner===undefined?'#fff0bc':teamColors[owner]} stroke={owner===undefined?'#705321':'#fff3ce'} strokeWidth="1.5"/>{frameEncounter?<><path fill="#76520f" d="M-9-6H-3L-7-1H-3L-11 7L-9 1H-13Z"/><text x="5" y="4" fill="#493522">+{wellValue(shown)}</text></>:<text y="4" fill={owner===undefined?'#4c3c22':'#fff3ce'}>+{wellValue(shown)} F</text>}</g>;
        })}</g>
        {tacticalOverview&&<g className="px-overview-units" aria-hidden="true" pointerEvents="none">{visibleUnits.map(unit=>{
          const old=previousState?.units.find(entry=>entry.id===unit.id&&alive(entry)),move=events.find(event=>event.kind==='move'&&event.unitId===unit.id),push=events.find(event=>event.kind==='push'&&event.unitId===unit.id);
          const point=activeResolution&&phase==='move'&&old?old:activeResolution&&phase==='cast'?(move?.to||push?.from||unit):unit,at=top(point,state),number=state.units.filter(entry=>entry.owner===unit.owner).findIndex(entry=>entry.id===unit.id)+1;
          return <g key={unit.id} data-unit-marker={unit.id} data-relation={frameEncounter?relation(unit):undefined} transform={`translate(${at.x+(markers.get(unit.id)?.side??1)*Math.min(56,12*screenScale)} ${at.y+4*screenScale}) scale(${screenScale*.9})`}><path d={frameEncounter?SIDES[relation(unit)].shape:unit.owner===player?'M-6-7H6l2 2V5L6 7H-6l-2-2V-5Z':'M0-9 9 0 0 9-9 0Z'} fill={unitColor(unit)} stroke={unit.id===selected?'#f9d45f':'#fff3ce'} strokeWidth={unit.id===selected?2.5:1.5}/><text y="4" fill="#fff3ce">{frameEncounter?(beforeResults&&old?old:unit).hp:number}</text></g>;
        })}</g>}
        {!activeResolution&&kind==='move'&&<g className="px-movement-risks" aria-hidden="true" pointerEvents="none">{legalTargets.flatMap(point=>{const risk=movementThreats.get(key(point));if(!risk?.blocked&&!risk?.contested)return [];
          const at=top(point,state),occupant=visibleUnits.find(unit=>same(unit,point));
          if(frameEncounter&&occupant&&!same(point,activeCell??{q:Infinity,r:Infinity}))return [];
          const marker=occupant&&markers.get(occupant.id);
          const riskX=marker?-marker.side*Math.min(62,23*screenScale):screenScale*14;
          return <g key={key(point)} className={`px-risk-marker ${risk.blocked?'is-blocked':'is-contested'}`} data-risk-tile={formatTile(point)} data-occupied={occupant?.owner===player&&frameEncounter&&!same(point,activeCell||{q:Infinity,r:Infinity})||undefined} transform={`translate(${at.x+riskX} ${at.y+(marker?3:-4)*screenScale}) scale(${screenScale})`}><rect x="-8" y="-8" width="16" height="16" rx="2"/><text y="5">{risk.blocked?'×':'?'}</text></g>})}</g>}
        {selectedMovement?.hasMove&&(()=>{const at=top(selectedMovement.target,state),blocked=selectedMovement.blocked,contested=selectedMovement.contested;
          const side=markers.get(selectedUnit?.id??'')?.shift??0;
          const conflict=frameEncounter&&livingUnits.some(u=>u.id!==selected&&Math.abs(top(u,state).x-at.x)<100*screenScale&&top(u,state).y>at.y&&top(u,state).y<at.y+164);
          const align=conflict&&side?Math.sign(-side)*24:0;
          return <g className={`px-selected-landing${blocked?' is-blocked':contested?' is-contested':''}`} data-selected-landing={formatTile(selectedMovement.target)} data-movement-effort={selectedMovement.effort} data-movement-budget={selectedMovement.budget} transform={`translate(${at.x+align*screenScale} ${at.y+screenScale*(conflict?-28:23)}) scale(${screenScale})`} aria-hidden="true" pointerEvents="none"><title>{`${formatTile(selectedMovement.target)}: ${selectedMovement.effort}/${selectedMovement.budget} movement${selectedMovement.slide?', includes Ice slide':''}. ${movementText(selectedMovement.reason||selectedMovement.contestedReason,selectedMovement.target)||'Queued landing.'}`}</title><rect x="-46" y="-10" width="92" height="20" rx="3"/><text y="4">{blocked?'× ':contested?'? ':selectedMovement.slide?'↠ ':''}{formatTile(selectedMovement.target)} · {landingAP===undefined?`${selectedMovement.effort}/${selectedMovement.budget}`:`${landingAP} AP`}</text>{selectedMovement.slide&&<path className="px-queued-slide-stop" transform={`translate(0 ${-23+10/screenScale})`} d="M-6-4H6V4H-6ZM-2-7V7M2-7V7"/>}</g>})()}
        {canInteract&&!inspecting&&!guide?.meeting&&forecast?.clashes?.map((clash,index)=>{const center=flightPoint(clash.meeting),compound=combinationFor(clash.elements);return <g key={index} data-planned-clash={compound?.name||clash.terrain} transform={`translate(${center.x} ${center.y})`} className="px16-planned-clash" aria-hidden="true" pointerEvents="none"><title>{`${compound?.name||'Elemental'} collision: these allied spells meet here before their aims.`}</title><path d="M0-20 26 0 0 20-26 0Z"/><path d="M-10-6 10 6M10-6-10 6"/><g transform={`translate(0 ${-27*screenScale}) scale(${screenScale})`}><rect x="-41" y="-10" width="82" height="19" rx="3"/><text y="3">{compound?.name||'Collision'}</text></g></g>})}
        {canInteract&&!inspecting&&kind==='cast'&&plannedOrigin&&(()=>{const at=top(forecast?.origin||plannedOrigin,state),moved=selectedUnit&&!same(selectedUnit,forecast?.origin||plannedOrigin);return <g data-cast-origin={formatTile(forecast?.origin||plannedOrigin)} className={`px16-cast-origin${moved?' is-planned':''}`} transform={`translate(${at.x} ${at.y+8})`} aria-hidden="true" pointerEvents="none"><title>{`Cast from ${formatTile(forecast?.origin||plannedOrigin)}${moved?' after moving':''}`}</title><ellipse rx="35" ry="15"/><path d="M-39 0h8M39 0h-8M0-20v8M0 20v-8"/></g>})()}
        {showArea&&aimTarget&&!guide?.meeting&&(!guide?.cue||!castFocus?.actor)&&!castFocus?.locked&&<g className="px-aim-reticle" aria-hidden="true" pointerEvents="none" transform={`translate(${top(aimTarget,state).x} ${top(aimTarget,state).y})`}><path d="M-31-6v-11h14M31-6v-11H17M-31 6v11h14M31 6v11H17" fill="none" stroke="#fff3ce" strokeWidth="7"/><path d="M-31-6v-11h14M31-6v-11H17M-31 6v11h14M31 6v11H17" fill="none" stroke="#2c2519" strokeWidth="3"/><path d="M-6 0H6M0-5V5" stroke="#2c2519" strokeWidth="2"/></g>}
        {activeResolution&&<g key={`effects-${eventKey}`} className="px-resolution" aria-hidden="true" pointerEvents="none">{feedbackEvents.map((event,index)=>{
          const point=eventCell(event,state,previousState);if(!point)return null;const at=top(point,state),unit=state.units.find(entry=>entry.id===event.unitId),element=event.spellId?getSpell(event.spellId).element:event.elements?.[0]||unit&&champion(unit.championId).element||'light',color=elementColors[element]||'#ead4a0';
          const style={'--px-event-delay':`${healthEventSet.has(event)?0:eventDelayMs(event,events)}ms`,'--px-effect':color} as CSSProperties;
          if(String(event.kind)==='strike'&&event.from&&event.to&&(phase==='cast'||phase==='impact')){
            const from=top(event.from,state);
            return <g key={index} data-playback-effect="strike" transform={`translate(${at.x} ${at.y-59}) scale(${from.x>at.x?-1:1} 1)`} pointerEvents="none">
              <g className="hx-slash">
               <path d="M-108-68L-52-54L-6-34L42-1L70 36L40 19L5-4L-44-35Z" fill="#562433" stroke="#2b182a" strokeWidth="5"/>
               <path d="M-108-68L-40-48L22-16L65 32L-2-9L-53-43Z" fill="#ffd367"/>
               <path d="M-98-63L-40-46L10-21L52 17L-8-22Z" fill="#fff9db"/>
               <path d="M-5-58H5V-20H18V-9H54V0H18V15H5V44H-6V15H-18V0H-48V-9H-18V-20H-5Z" fill="#fffbd7" stroke="#ffc357" strokeWidth="4"/>
              </g>
            </g>;
          }
          if(event.kind==='cast'){
            const start=event.from||unit;if(!start)return null;
            const spell=event.spellId&&event.unitId?spellForCast(previousState||state,event.unitId,event.spellId,(event as SimEvent&{scroll?:boolean}).scroll===true):null;
            const shape=spell?.shape??'single';
            const clash=clashEvents.find(entry=>event.unitId&&entry.participants?.includes(event.unitId));
            const route=flightRoute(start,clash?.meeting??point,event.via,clash?.flightFraction);
            const {from:origin,to:end}=route;
            return <g key={index} className={`px-cast-event px-element-${element}`} data-playback-effect="cast" style={style}>{route.length>0&&<ElementProjectile route={route} carried={event.carried} from={origin} to={end} element={element} shape={shape} branch={spell?.branch} delayMs={eventDelayMs(event,events)} flightFraction={clash?.flightFraction??1} readabilityScale={1}/>}<g transform={`translate(${top(start,state).x} ${top(start,state).y})`}><CastLight element={element} dir={(route.turn??end).x>=origin.x?1:-1} delay={PHASE_MS.cast}/></g></g>;
          }
          if(event.kind==='clash'&&event.meeting){
            const center=flightPoint(event.meeting),combination=combinationFor(event.elements||[]),clashIndex=clashEvents.indexOf(event);
            return <g key={index} data-playback-effect="clash" data-clash-meeting={`${event.meeting.q},${event.meeting.r}`} transform={`translate(${center.x} ${center.y}) scale(${frameEncounter?Math.max(1.2,Math.min(2.5,screenScale*1.08)):1.2})`}><ElementClash elements={event.elements||[]} name={combination?.name||'Spell collision'} color={combination?.color||color} delayMs={projectileMeetingMs(event.flightFraction??1)} revealed={revealedClashes.includes(clashIndex)||phase==='impact'||phase==='settle'}/></g>;
          }
          if(event.kind==='inhabitant')return event.interrupted?null:<g key={index} data-playback-effect="impact" transform={`translate(${at.x} ${at.y-38}) scale(${Math.max(1,screenScale*.75)})`} style={style}><g className="px-reaction-burst"><ellipse rx="36" ry="14" fill="none" stroke={color} strokeWidth="4"/></g></g>;
          if(event.kind==='reaction'&&(event as SimEvent&{cause?:string}).cause==='link')return <g key={index} data-playback-effect="impact" data-link-target={event.unitId} transform={`translate(${at.x} ${at.y-44}) scale(${projectileReadabilityScale(screenScale)})`} style={style}><ElementTeamLink/></g>;
          if(towerMix&&event.kind==='reaction'&&event.elements&&event.elements.length>1){
            const mix=combinationFor(event.elements);
            if(!mix||event.q===undefined||event.r===undefined||impacts.accents.get(event.q+','+event.r)!==event)return null;
            const center=top({q:event.q,r:event.r},state);
            const result=reactionPresentation(mix.elements);
            return <g key={index} data-playback-effect="impact" data-mix={mix.id} transform={`translate(${center.x} ${center.y})`} style={style}>
             <g style={{'--px-impact-delay':PHASE_MS.impact+'ms'} as CSSProperties}>
              <Arcana material={result.family==='mist'?'steam':result.material} stage="burst" size={castAreas.length>3?138:202}/>
             </g>
             <g className="hx-reaction-ring" stroke={mix.color} fill="none" strokeWidth="5"><path d="M-58 0L-29-44H29L58 0L29 44H-29Z"/><path strokeDasharray="9 16" d="M-74 0L-37-56H37L74 0L37 56H-37Z"/></g>
             <g className="px-reaction-burst"><FieldRune mix={mix}/></g>
            </g>;
          }
          if(event.kind==='reaction'&&!clashEvents.some(clash=>clash.terrain===event.terrain)&&events.find(entry=>entry.kind==='reaction'&&entry.terrain===event.terrain)===event)return <g key={index} data-playback-effect="impact" transform={`translate(${at.x} ${at.y})`} style={style}><g className="px-reaction-burst"><path d="M-35-4h12v-12h11v-14H0v10h14v-10h10v20h15V4H24v14H8v12H-5V18H-20V7H-35Z" fill={terrainStyle(event.terrain||'steam').top||color} stroke="#2c2519" strokeWidth="3"/><g style={{color:terrainStyle(event.terrain||'steam').mark}}><PixelRune terrain={event.terrain||'steam'}/></g></g></g>;
          if(healthEventSet.has(event)&&phase==='settle')return <g key={index} data-health-feedback={event.unitId} visibility={notices.has('health'+event.unitId)?undefined:'hidden'} transform={resultPosition('health'+event.unitId)} style={style}><CombatCallout combo={events.some(source=>source.unitId===event.unitId&&source.kind===event.kind&&(source as {breakdown?:{sources:{kind:string}[]}}).breakdown?.sources.some(s=>s.kind==='combo'))} label={event.text} tone={event.kind==='heal'?'heal':'damage'} centered={events.some(source=>source.unitId===event.unitId&&source.kind===event.kind&&(source as {centered?:true}).centered)} critical={events.some(source=>source.unitId===event.unitId&&source.kind===event.kind&&(source.amount??0)>0&&(source as SimEvent&{critical?:boolean}).critical)}/></g>;
          if(event.kind==='push'&&event.from){const origin=top(event.from,state);return <g key={index} className="px-cast-event" data-playback-effect="impact" style={style}><path d={`M${origin.x} ${origin.y}L${at.x} ${at.y}`} fill="none" stroke="#fff3ce" strokeWidth="8" strokeDasharray="4 7"/><path d={`M${origin.x} ${origin.y}L${at.x} ${at.y}`} fill="none" stroke="#53612d" strokeWidth="4" strokeDasharray="4 7"/></g>}
          return null;
        })}</g>}
        {activeResolution&&phase==='settle'&&<g key={`blocked-${eventKey}`} aria-hidden="true" pointerEvents="none">{[...blockedFighters].map(id=>{const unit=state.units.find(unit=>unit.id===id);if(!unit)return null;const at=top(unit,state);return <g key={id} data-protection-feedback={id} visibility={notices.has('block'+id)?undefined:'hidden'} transform={resultPosition('block'+id)}><CombatCallout label="Blocked"/></g>})}</g>}
        {activeResolution&&phase==='settle'&&<g key={`conditions-${eventKey}`} aria-hidden="true" pointerEvents="none">{[...conditions].map(([id,change])=>{const unit=state.units.find(unit=>unit.id===id)!;const at=top(unit,state),name=statusInfo(change.id)?.name??change.id;return <g key={id} data-condition-feedback={id} visibility={notices.has('status'+id)?undefined:'hidden'} transform={resultPosition('status'+id)}><CombatCallout label={change.added?name:`${name} ended`}/></g>})}</g>}
        {reviewing&&trace&&zoom&&trace.actors.filter(a=>a.id===trace.focus).map(actor=>{
          const p=top(actor.landing,state);
          const sz=Math.min(2.6,Math.max(1,screenScale));
          const label=book({x:p.x,y:p.y+80*sz},(actor.label.length*9+22)*sz,26*sz);
          if(!label)return null;
          return <g key={actor.id} pointerEvents="none" data-trace-focus={actor.id} transform={`translate(${label.x} ${label.y}) scale(${sz})`}>
            <text textAnchor="middle" fill={SIDES[actor.side].ink} stroke="#122430" strokeWidth="4" paintOrder="stroke" fontWeight="bold" fontSize="15">{actor.label}</text>
          </g>;
        })}
        <g className="px-tile-references" aria-hidden="true" pointerEvents="none">{[...tileReferences.values()].map(({point,active})=>{
          if(selectedMovement?.hasMove&&same(point,selectedMovement.target))return null;
          const at=top(point,state);
          // The persistent terrain readout already gives the hovered grid reference.
          if(frameEncounter&&active&&visibleUnits.some(unit=>{
            const here=top(unit,state);
            return Math.abs(here.x-at.x)<90+17*screenScale&&here.y>=at.y&&here.y-at.y<200;
          }))return null;
          return <g key={key(point)} data-tile-reference={formatTile(point)} data-active={active||undefined} transform={`translate(${at.x} ${at.y+43}) scale(${screenScale})`}><rect x="-17" y="-8" width="34" height="16" rx="2" fill={active?'#fff3ce':'#ecedd9'} stroke={active?'#2c2519':'#1c5e5c'} strokeWidth="1"/><text y="4" textAnchor="middle" fill="#2c2519" style={{font:'700 11px/1 Arial,sans-serif'}}>{formatTile(point)}</text></g>;
        })}</g>
        {/* Ground targets sit above tall sprite hitboxes so taps select the visible hex. */}
        {guide&&!inspecting&&!viewingExchange&&<g className="tc-board-guide" aria-hidden="true" pointerEvents="none">
          {guide.steps?.map(({from,to},i)=>{
            const a=top(from,state),b=top(to,state);
            return <g key={'step'+i} data-scout-move="true">
             <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#742927" strokeWidth="8" strokeLinecap="round" strokeDasharray="1 13"/>
             <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#ffb38b" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 13"/>
             <g transform={`translate(${b.x} ${b.y})`}><ellipse rx="25" ry="12" fill="#9a3429" fillOpacity=".42" stroke="#ffe0bd" strokeWidth="3" strokeDasharray="8 3"/>
              <path d="M-10 -25H10L0 -12Z" stroke="#49231d" strokeWidth="2" fill="#ff9168"/></g>
            </g>
          })}
          {guide.rays.map((ray,i)=>{
            const {from,to,aid=false,via,flightFraction}=ray as typeof ray&{via?:Point;flightFraction?:number};
            const path=flightRoute(from,to,via,flightFraction).path();
            return <g key={i} data-incoming="true" data-support={aid||undefined}><path d={path} fill="none" stroke="#461615" strokeWidth="7" strokeDasharray="12 10" opacity=".8"/>
             <path className="tc-ray" d={path} fill="none" stroke={aid?'#ffe09a':'#ff9d71'} strokeWidth="4" strokeDasharray="12 10"/></g>;
          })}
          {guide.meeting&&!bend?.picking&&(()=>{
            const meet=flightPoint(guide.meeting),route=plannedOrigin&&flightRoute(selectedShot?.release??plannedOrigin,guide.meeting,via,selectedShot?.flightFraction);
            return <g data-collision-preview="true">
             {route&&!castFocus?.route.turn&&<path d={route.path()} fill="none" stroke="#fae39b" strokeWidth="5" strokeDasharray="8 8"/>}
             <g transform={`translate(${meet.x} ${meet.y}) scale(${Math.min(2.4,screenScale)})`}><path d="M0 -19L6 -8 17 -13 11 -3 20 1 8 6 12 16 1 10 -10 17 -8 6 -20 2 -10 -4 -16 -14 -5 -8Z" fill="#ffda59" stroke="#432624" strokeWidth="2.7"/><path d="M-5 -5L5 5M-5 5L5 -5" stroke="#503320" strokeWidth="4"/></g>
            </g>
          })()}
          {showReach&&!bend?.picking&&guide.cue&&!guide.meeting&&legal.has(key(guide.cue.at))&&(guide.cue.kind!=='move'||(!enemyRange&&(!hoverRoute||!!cuePath)))&&(()=>{
           const cue=guide.cue,at=top(cue.at,state),walk=cue.kind==='move';
           const tone=walk?'#6dffdd':cue.kind==='aid'?'#d8ff80':'#ffdf67';
           const near=walk&&cueSlot&&Math.hypot(cueSlot.x-at.x,cueSlot.y-at.y)<TILE_STEP_X*.26?cueSlot:at;
           return <g data-play-cue={cue.kind} data-occupied={!!castFocus?.actor} data-guide-tile={formatTile(cue.at)} transform={`translate(${near.x} ${near.y}) scale(${walk?cueScale:Math.min(1.7,Math.max(1,screenScale*.86))})`}>
            {walk&&<ellipse rx="39" ry="19" fill="#163a37" opacity=".92"/>}
            <g fill="none" strokeLinecap="square">
             <path d="M-43-9v-12h14M43-9v-12H29M-43 9v12h14M43 9v12H29" stroke="#201e19" strokeWidth="10"/>
             <path d="M-43-9v-12h14M43-9v-12H29M-43 9v12h14M43 9v12H29" stroke={tone} strokeWidth="5"/>
            </g>
            {walk&&<g transform="translate(-14 -16) scale(1.3)" stroke="#132b2c" fill={tone} strokeWidth="2"><path d="M4 10h5v2h2v5H4zm1 9h6v3H5zM14 2h5v2h1v5h-7V4h1zm-1 9h6v3h-6z"/></g>}
            {walk&&<g className="fs-pad" transform="translate(0 41)"><rect x="-23" y="-10" width="46" height="20" rx="3" stroke="#90ffe8" strokeWidth="1.5" fill="#102f2e"/><text y="5" textAnchor="middle">{formatTile(cue.at)}</text></g>}
            <g className="tc-pointer"><path transform={walk?'translate(0 -26)':'translate(0 60) rotate(180)'} d="M-17 -13H-7V-20H7V-13H17L0 1Z" fill={tone} stroke="#21150b" strokeWidth="3.5"/></g>
           </g>
          })()}
        </g>}
        <g className="px-world-actors">{[
          ...visibleUnits.map(unit=>({key:unit.id,depth:top(unit,state).y+1,figure:unitFigure(unit)})),
          ...intents.map(intent=>({key:`npc-${intent.id}`,depth:top(intent.anchor,state).y,figure:<ElementalCreature speciesId={intent.id} x={top(intent.anchor,state).x} y={top(intent.anchor,state).y} size={110} active={viewingExchange?events.some(event=>event.kind==='inhabitant'&&event.speciesId===intent.id&&!event.interrupted):intent.phase==='pulse'} paused={tacticalOverview}/>}))
        ].sort((a,b)=>a.depth-b.depth||a.key.localeCompare(b.key)).map(actor=><g key={actor.key}>{actor.figure}</g>)}</g>
        {[...turns].map(([id,t])=><g key={id+'-'+eventKey} className={liveTurns.has(id)?'px-bend-pulse':undefined}
          style={liveTurns.has(id)?{animationDelay:projectileMeetingMs(.5)-590+'ms'}:undefined}>
         <BendMark at={flightPoint(t.via)} carried={t.carried} relayId={t.relayId}
           occupied={!!t.relayId||describedUnits.some(u=>same(u,t.via))} scale={Math.min(2.2,Math.max(1.45,screenScale))}/>
        </g>)}
        <g className="px-bars" aria-hidden="true" pointerEvents="none">{visibleUnits.map(unit=>{
          const at=top(unit,state),old=previousState?.units.find(entry=>entry.id===unit.id&&alive(entry)),before=old&&previousState?top(old,previousState):at,shown=beforeResults&&old?old:unit;
          const side=relation(unit),team=SIDES[side],slot=places.get(unit.id)!;
          const isFocus=unit.id===(studying?planning?.focus:selected)&&!viewingExchange;
          const dense=slot.compact;
          const lit=viewingExchange?(reviewing||traceSelection)&&trace?.focus===unit.id:highlight?highlight===side:pointed===unit.id||!!planning?.contact&&planning.actors.some(a=>a.id===unit.id);
          const showSpell=frameEncounter&&zoom&&activeResolution&&phase==='cast'&&events.find(e=>e.kind==='cast'&&e.unitId===unit.id);
          const badgeOffset=dense?0:-19;
          const move=events.find(event=>event.kind==='move'&&event.unitId===unit.id),push=events.find(event=>event.kind==='push'&&event.unitId===unit.id),mid=move?.to?top(move.to,state):push?.from?top(push.from,state):at;
          const staticAt=phase==='move'?before:phase==='cast'||phase==='impact'?mid:at;
          const motion={'--px-static-x':`${staticAt.x-at.x}px`,'--px-static-y':`${staticAt.y-at.y}px`,'--px-dx':`${before.x-at.x}px`,'--px-dy':`${before.y-at.y}px`,'--px-mid-dx':`${mid.x-at.x}px`,'--px-mid-dy':`${mid.y-at.y}px`} as CSSProperties;
          return <g key={unit.id} transform={`translate(${at.x+slot.dx} ${at.y})`}><g key={eventKey} className={activeResolution&&(move||push)?'px-unit-moving':''} style={activeResolution?{...motion,...motions.get(unit.id)?.style}:undefined}><g data-badge-place={unit.id} transform={`translate(0 ${slot.dy+slot.bar})`}>{frameEncounter?<g className="hx-life" data-unit={unit.id} data-relation={side} data-lit={lit||undefined} data-compact={dense||undefined} data-side={unit.owner===player?'ally':'enemy'} transform={`scale(${slot.scale})`}>
            {showSpell&&showSpell.spellId?<g data-release={unit.id}><path d={team.shape} transform="scale(1.26)" fill="#112431" stroke={team.ink} strokeWidth="1.5"/><g transform="translate(-10 -10)"><ElementIcon spell={getSpell(showSpell.spellId)} size={20}/></g></g>:<>
            {!dense&&<><rect x="-25" y="-8" width="54" height="16" rx="3" fill="#121d28" stroke={unit.id===selected?'#ffdf78':'#fff3cf'} strokeWidth={unit.id===selected?2:1}/>
            <rect x="-9" y="-5" width="35" height="6" fill="#583d3a"/>
            <rect x="-9" y="-5" width={35*Math.max(0,shown.hp/shown.maxHp)} height="6" fill={team.ink}/>
            {!viewingExchange&&knownGuards?.has(unit.id)&&<g data-rival-guard={unit.id} transform="translate(39 0)" pointerEvents="none">
              <title>{unitName(unit)} Guards here · blocks 1 damage</title>
              <path d="M-9-8L0-11L9-8V2L6 7L0 11L-6 7L-9 2Z" fill="#572130" stroke="#ffca9f" strokeWidth="1.7"/>
              <path d="M-3-3L0-5V5M-3 5H3" fill="none" stroke="#fff4e0" strokeWidth="2.4"/>
            </g>}
            {!viewingExchange&&covered?.has(unit.id)&&<g data-covered={unit.id} transform="translate(39 0)"><title>Ally guards · block 1</title><path d="M-8-7L0-10L8-7V2L5 6L0 10L-5 6L-8 2Z" fill="#123d54" stroke="#92e5ff" strokeWidth="1.7"/><path d="M-4-1H4M0-5V3" stroke="#bdffff" strokeWidth="2.4"/></g>}
            {guide?.life?.[unit.id]&&!inspecting&&(canInteract||planning)&&<HealthPrediction change={guide.life[unit.id]}/>}
            {healthBarTicks(shown.maxHp).map((fraction,i)=><path key={i} d={`M${-9+35*fraction} -5v6`} stroke="#182233" strokeOpacity=".56" strokeWidth=".8"/>)}
            <rect x="-9" y="3" width="35" height="2.5" fill="#463e2b"/><rect x="-9" y="3" width={35*Math.max(0,shown.flux/shown.maxFlux)} height="2.5" fill="#ffda67"/>
            </>}
            <g transform={`translate(${badgeOffset} 0)`}>
             <path d={team.shape} fill={team.color} stroke="#0f1921" strokeWidth="4"/>
             <path d={team.shape} fill="none" stroke={isFocus?'#ffe374':lit?'#fff':team.ink} strokeWidth={isFocus||lit?2.3:1.6}/>
             <text x={side==='ally'?.5:0} y="4">{Math.max(0,shown.hp)}</text>
             {shown.hp>0&&shown.hp<=2&&<path d="M-5 12V10H5V12L0 15Z" fill="#ffb639" stroke="#181923" strokeWidth="1"/>}
             {dense&&<><rect x="-11" y="12" width="22" height="4" fill="#111e2a"/><rect x="-10" y="13" width={20*shown.flux/shown.maxFlux} height="2" fill="#ffda67"/></>}
            </g>
          </>}</g>:<><rect x="-33" y="-5" width="66" height="10" fill="#f8edcf" stroke="#2c2519" strokeWidth="1.5"/><rect x="-30" y="-2" width={Math.max(0,60*shown.hp/shown.maxHp)} height="4" fill={unitColor(unit)}/>{healthBarTicks(shown.maxHp).map((fraction,i)=><path key={i} d={`M${-30+60*fraction} -2v4`} stroke="#f8edcf" strokeWidth="1"/>)}<rect x="-31" y="7" width="62" height="3" fill="#514530"/><rect x="-31" y="7" width={Math.max(0,62*shown.flux/shown.maxFlux)} height="3" fill="#e2ae38"/></>}</g></g></g>;
        })}</g>
        <g className="px-cell-interactions">{state.cells.slice().sort((a,b)=>ground(a).y-ground(b).y||ground(a).x-ground(b).x).map(finalCell=>{
          const cell=beforeImpact?previousCellIndex.get(key(finalCell))||finalCell:finalCell;
          const face=faces.get(key(cell))!,occupant=describedUnits.find(unit=>same(unit,cell)),isLegal=showReach&&legal.has(key(cell)),teamField=sharedMarks?.get(key(cell)),predicted=forecastAt(key(cell)),movementRisk=movementThreats.get(key(cell));
          const cellStatuses=occupant?statusEntries(occupant).map(([id,status])=>`${statusInfo(id)?.name||id}, ${status?.turns} rounds`).join('; '):'';
          const note=groundNote(cell,towerMix);
          // Normal movement already has the route, AP strip and fixed terrain
          // readout. Reserve floating help for actual risks and new effects.
          const simpleTarget=!bend?.picking&&!!decisionStep&&isLegal&&!(kind==='move'&&planning?.crowdedTiles.has(key(cell)))&&!inspecting&&!occupant&&!cell.ttl&&!cell.well&&!teamField&&!movementRisk?.reason&&!movementRisk?.contestedReason&&!endgameCellDescription(shownEndgame,cell);
          const tip=frameEncounter?[
            !simpleTarget&&tileAction(cell),
            occupant&&ownerName(occupant)+' · '+unitName(occupant)+' · '+occupant.hp+'/'+occupant.maxHp+' health · '+occupant.flux+' Flux',
            occupant&&activeStatusInsights(occupant.statuses).map(status=>status.name+' '+status.turns+'r · '+status.effect).join('\n'),
            !simpleTarget&&formatTile(cell)+' · '+note.name+(cell.height&&note.name!=='High ground'?' · High ground':'')+(note.rounds?' · '+duration(note.rounds):'')+(note.rule?' · '+note.rule:''),
            cell.well&&'Spring · +'+wellValue(cell)+' Flux',
            cell.ttl&&towerMix&&fieldCounter(note.id),
            predicted&&['Planned',predicted.name,predictedTime(predicted.rounds),predicted.shortRule].filter(Boolean).join(' · '),
            teamField&&(!predicted||teamField.danger||teamField.meeting||teamField.name!==predicted.name)&&[intentSource(teamField),teamField.name,!predicted&&teamField.rule!=='Scouted target · effect unknown'&&predictedTime(projected.get(key(cell))?.ttl)].filter(Boolean).join(' · '),
            movementRisk?.reason?movementText(movementRisk.reason,cell):movementRisk?.contestedReason?movementText(movementRisk.contestedReason,cell):'',
            endgameCellDescription(shownEndgame,cell)
          ].filter(Boolean).join('\n'):undefined;
          const label=`${formatTile(cell)}. ${kind==='move'&&planning?.crowdedTiles.has(key(cell))?'Crowded. Spells cost 2 health. ':''}${BIOME_NAMES[cell.biome]}. ${frameEncounter&&(cell.ttl||isCellSolid(cell))?note.rule:biomeRule(cell)}.${endgameCellDescription(shownEndgame,cell)?' '+endgameCellDescription(shownEndgame,cell):''}${surfaceTraits(cell).map(trait=>` ${trait.name}: ${trait.description}`).join('')}${hasField(cell)?` Field: ${fieldName(cell)}${cell.ttl?`, ${cell.ttl} round${cell.ttl===1?'':'s'}`:''}.`:''}${towerMix&&cell.ttl&&fieldHint(note.id)?' '+fieldHint(note.id):''}${cell.well?` Flux spring: +${wellValue(cell)} Flux if occupied after the exchange, up to the character's maximum.`:''}${cell.barrier?` Barrier ${cell.barrier}. Blocks movement and sight.`:''}${occupant?` ${unitName(occupant)}, ${unitLabel(occupant)}, ${occupant.hp} of ${occupant.maxHp} health, ${occupant.flux} Flux.${cellStatuses?' '+cellStatuses+'.':''}`:''}${isLegal?` Available ${bend?.picking?'bend':kind} target.`:''}${movementRisk?.reason?` ${movementText(movementRisk.reason,cell)}`:movementRisk?.contestedReason?` ${movementText(movementRisk.contestedReason,cell)}`:''}${guide?.cue&&same(cell,guide.cue.at)?' '+guide.cue.label+'. '+guide.cue.why+'.':''} ${teamField?`${intentSource(teamField)}: ${teamField.name}. ${teamField.rule}.`:''}${predicted?` Planned field: ${predicted.name}. ${predictedTime(predicted.rounds)} ${predicted.shortRule}. Rival orders may change it.`:''}`;
          return <g key={key(cell)} ref={node=>{if(node)refs.current.set(key(cell),node);else refs.current.delete(key(cell))}} role="button" data-hex={key(cell)} data-pick={isLegal?kind:undefined} data-bend-pick={isLegal&&bend?.picking||undefined} data-tile={formatTile(cell)} tabIndex={focused===key(cell)?0:-1} aria-label={label} data-tip={viewingExchange||tip===''?undefined:tip??label} data-effect={note.rounds?note.id:undefined} aria-disabled={viewingExchange||(!canInteract&&!inspecting)} className="px-cell-hit" onKeyDown={event=>onKey(event,cell)} onFocus={event=>{setFocused(key(cell));setRangeFocus(event.currentTarget.matches(':focus-visible')&&occupant&&occupant.owner!==player?occupant.id:null);previewCell(cell)}} onBlur={()=>{setRangeFocus(null);previewCell(null)}} onPointerEnter={event=>{if(event.pointerType==='mouse'&&!drag.current?.moved)previewCell(cell)}} onClick={()=>choose(cell)}><polygon points={face.floor} fill="transparent"/><polygon className="px-focus-ring" pointerEvents="none" points={face.ring} fill="none"/></g>;
        })}</g>
        {frameEncounter&&!viewingExchange&&<g className="hx-body-targets" aria-hidden="true">
          {visibleUnits.map(unit=>{
            const p=places.get(unit.id)!,at=top(unit,state),x=at.x+p.dx,y=at.y+p.dy;
            const action=tileAction(unit);
            const tip=unitName(unit)+' · '+unit.hp+'/'+unit.maxHp+' HP · '+unit.flux+'/'+unit.maxFlux+' Flux'+
              (inspecting?' · Inspect':action?' · '+action:'');
            return <rect key={unit.id} data-pick-fighter={unit.id} x={x-p.size*.29} y={y-p.size*.67}
              width={p.size*.58} height={p.size*.68} rx={p.size*.12} fill="transparent" pointerEvents="all"
              data-tip={tip} onPointerEnter={ev=>{if(ev.pointerType==='mouse'&&!drag.current?.moved)previewCell(unit)}}
              onClick={()=>choose(unit)}/>;
          })}
        </g>}
        {!viewingExchange&&inspecting&&intents.map(intent=>{const at=top(intent.anchor,state);return <g key={intent.id} transform={`translate(${at.x+42} ${at.y-58}) scale(${Math.max(1,screenScale)})`} role="button" tabIndex={0} aria-label={`Inspect ${intent.name}. ${intent.tell}`} aria-pressed={inspectedNpc===intent.id} className="px-npc-inspect" onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();inspectCreature(intent.id)}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();inspectCreature(intent.id)}}}><circle r="12"/><text y="4">i</text></g>})}
        {speechUnit&&reaction&&<CharacterSpeechV45 reaction={reaction} name={unitName(speechUnit)} anchor={{...speechPoint(speechUnit),y:speechPoint(speechUnit).y-128/screenScale}} viewport={viewport} obstacles={speechObstacles.concat(obstacles.map(o=>({x:(o.left-viewCenter.x)/screenScale+viewport.width/2,y:(o.top-viewCenter.y)/screenScale+viewport.height/2,width:(o.right-o.left)/screenScale,height:(o.bottom-o.top)/screenScale})))} viewCenter={viewCenter} screenScale={screenScale}/>}
      </svg>
    </div>
    {zoom&&panControls&&<div className="px-pan" aria-label="Pan the battlefield"><button type="button" aria-label="Pan left" onClick={()=>setCamera(clampCamera({...safeCamera,x:safeCamera.x-TILE_STEP_X}))}>←</button><button type="button" aria-label="Pan up" onClick={()=>setCamera(clampCamera({...safeCamera,y:safeCamera.y-TILE_STEP_Y}))}>↑</button><button type="button" aria-label="Center selected champion" onClick={focusView}>◎</button><button type="button" aria-label="Pan down" onClick={()=>setCamera(clampCamera({...safeCamera,y:safeCamera.y+TILE_STEP_Y}))}>↓</button><button type="button" aria-label="Pan right" onClick={()=>setCamera(clampCamera({...safeCamera,x:safeCamera.x+TILE_STEP_X}))}>→</button></div>}
    {!viewingExchange&&npc&&<div className="px-world-inspection" role="status"><div><strong>{npc.name} · {npc.phase==='pulse'?'Acts this exchange':'Resting this exchange'}</strong><p>{npc.tell}</p><p>{combinationFor(npc.elements)?.shortRule}. Its field can mix with the natural ground.</p></div><button aria-label="Close creature inspection" onClick={()=>setInspectedNpc(null)}>×</button></div>}
    {!viewingExchange&&inspecting&&inspectedCharacter&&!onInspectUnit&&<section className="px-character-inspection" aria-label={`${unitName(inspectedCharacter)} details`}>
      <header><div><strong>{unitName(inspectedCharacter)}</strong><span>{unitLineage(inspectedCharacter)} · {unitLabel(inspectedCharacter)}</span></div><button type="button" aria-label="Close character inspection" onClick={()=>setInspectedUnit(null)}>×</button></header>
      <p>{inspectedCharacter.hp}/{inspectedCharacter.maxHp} HP · {inspectedCharacter.flux}/{inspectedCharacter.maxFlux} Flux{statusEntries(inspectedCharacter).map(([id,status])=>` · ${statusInfo(id)?.name||id} ${status?.turns}`).join('')}</p>
      <div className="px-inspected-spells">{availableSpellIds(inspectedCharacter.championId,inspectedCharacter.loadout,inspectedCharacter.affinities,state.learnedSignatures[inspectedCharacter.owner]).map(id=>{const spell=effectiveSpell(inspectedCharacter.championId,id,inspectedCharacter.affinities),availability=castAvailability(state,inspectedCharacter.id,id);return <article key={id} style={{'--spell-color':elementColors[spell.element]} as CSSProperties}><strong>{spell.name}</strong><span>{spellEffectLabel(spell)}</span><small>{availability.cost} Flux · reach {spell.range} · {availability.available?'Ready':availability.reason}</small></article>})}</div>
    </section>}
    {!viewingExchange&&readCell&&readNote&&<div className="px-board-readout px-terrain-readout px24-readout" data-reading-now={!!hovered||inspecting||!!rangeFocus||undefined} aria-label="Terrain and planned effects">
      <BattleInsight className="px24-tile-insight" color={frameEncounter?readNote.color:undefined} title={`${formatTile(readCell)} · ${frameEncounter?readNote.name:hasField(readCell)?fieldName(readCell):BIOME_NAMES[readCell.biome]}`} label={frameEncounter?<><b>{formatTile(readCell)}</b>
        {(readNote.rounds||readNote.stamp!=='plain')&&<GroundIcon note={readNote}/>}
        <strong style={{color:readNote.color}}>{readNote.name}</strong>
        {!!readCell.height&&readNote.name!=='High ground'&&<small>High ground</small>}
        {readNote.rounds&&<small>{duration(readNote.rounds)}</small>}
        {readCell.well&&<small className="bm-flux">+{wellValue(readCell)} Flux</small>}
        {readNote.rule&&<span className="bm-explain">{readNote.rule}</span>}</>:<><b>{formatTile(readCell)}</b><span>{frameEncounter?readNote.name:hasField(readCell)?fieldName(readCell):BIOME_NAMES[readCell.biome]}</span>{readCell.well&&<small>+{wellValue(readCell)} Flux</small>}{isCellSolid(readCell)&&<small>Blocked</small>}{hasField(readCell)&&readCell.ttl&&<small>{readCell.ttl}r</small>}</>}>
        {frameEncounter&&readNote.rule?<p><strong>{readNote.rule}</strong></p>:<p>{isCellSolid(readCell)?'Blocks movement and sight.':biomeRule(readCell)}</p>}
        {towerMix&&readCell.ttl&&fieldHint(readCell.ice&&readCell.terrain==='water'?'ice':readCell.terrain)?fieldHint(readCell.ice&&readCell.terrain==='water'?'ice':readCell.terrain).split('\n').slice(frameEncounter?1:0).map(line=><p key={line}>{line}</p>):terrainEffectDescription(readCell)&&<p>{terrainEffectDescription(readCell)}</p>}
        {readCell.height>0&&(!frameEncounter||!!readCell.ttl)&&<p>Height {readCell.height} · climb costs 2{readCell.terrain!=='shadowdraft'&&' · +1 spell reach downhill'}.</p>}
        {readCell.barrier&&<p>Barrier · {readCell.barrier} round{readCell.barrier===1?'':'s'} left.</p>}
        {hasField(readCell)&&readCell.ttl&&<p>{readCell.ttl} round{readCell.ttl===1?'':'s'} left.</p>}
        {readCell.well&&<p>Spring · +{wellValue(readCell)} Flux to its occupant after the exchange.</p>}
        {endgameCellDescription(shownEndgame,readCell)&&<p>{endgameCellDescription(shownEndgame,readCell)}</p>}
        {readCell.ttl&&<p>{BIOME_NAMES[readCell.biome]}{readCell.biome==='forest'?' · 1 spell cover':''}</p>}
        {!frameEncounter&&<><p><strong>{land.name}</strong> · {peopleOf(land)}</p><p>{provinceId(state.mapId)===undefined?land.lore:land.ground}</p></>}
      </BattleInsight>
      {hoverEffort!==null&&landingAP===undefined&&<span className="px24-move-cost" data-tip={hoverRoute?.some(isIce)?'Movement effort, including an ice slide':'Movement effort'}>↦ {hoverEffort}</span>}
      {readUnit&&<BattleInsight className="px24-unit-insight" title={unitName(readUnit)} color={unitColor(readUnit)} label={<>
        {frameEncounter&&<><SideBadge side={relation(readUnit)}/><b className="bm-owner" style={{color:SIDES[relation(readUnit)].ink}}>{ownerName(readUnit)}</b></>}
        <span>{unitName(readUnit)}</span><small>{readUnit.hp}/{readUnit.maxHp}{frameEncounter?' HP':''}</small>{frameEncounter?activeStatusInsights(readUnit.statuses).slice(0,1).map(entry=><strong key={entry.id} className="bm-condition">{entry.name} {entry.turns}r{statusEntries(readUnit).length>1?' +'+(statusEntries(readUnit).length-1):''}</strong>):statusEntries(readUnit).length>0&&<i aria-label={`${statusEntries(readUnit).length} conditions`}>●</i>}</>}>
        <CombatVitals unit={readUnit}/><p>{unitLineage(readUnit)} · {unitLabel(readUnit)}</p><ul className="px24-condition-details">{activeStatusInsights(readUnit.statuses).map(status=><li key={status.id}><strong>{status.symbol} {status.name} <small>{status.turns}r</small></strong><p>{status.effect}</p></li>)}</ul>
      </BattleInsight>}
      {aimedMark&&(aimedMark.danger||aimedMark.rule==='Enemy support')&&<span className="bm-incoming" data-risk={aimedMark.danger} data-tip={intentSource(aimedMark)+' · '+aimedMark.name}>{intentSource(aimedMark)} · {aimedMark.name}</span>}
      {canInteract&&!inspecting&&(focusedCue||forecast&&forecast.groups.length>0)&&<BattleInsight className="px24-forecast-insight" title="Planned fields" label={toNote?<><small className="bm-plan">Planned</small><GroundIcon note={toNote}/><strong style={{color:toNote.color}}>{toNote.name}</strong>{toBe&&toBe.rounds!==undefined&&<small>{predictedTime(toBe.rounds)}</small>}<span className="bm-explain">{toNote.rule}</span></>:<><span aria-hidden="true">◇</span><span>{forecast?.groups.map(group=>group.name).join(' + ')}</span></>}>
        {toNote&&<p><b>{formatTile(readCell)} · {readNote.name} → {toNote.name}</b></p>}
        {focusedCue?<><p>{focusedCue.rule}</p><p className="b24-insight-counter">{focusedCue.answer}</p></>:forecast?.groups.map(group=><p key={group.id}><strong>{group.symbol} {group.name}{group.count>1?` ×${group.count}`:''}</strong><br/>{group.shortRule}{towerMix&&group.elements.length>1&&<> · {fieldCounter(combinationFor(group.elements)?.id??group.id)}</>}</p>)}
        <p className="b24-insight-counter">Rival orders can change this result.</p>
      </BattleInsight>}
    </div>}
    <p className="px-sr-only">{frameEncounter?'Teal shields are yours. Blue flags are teammates. Red diamonds are enemies. The number is current health. Ground shows active effects and rounds remaining.':unitPresentation?'Each player has a distinct colour and a named deployment area.':`Your team is ${player===0?'teal':'rust'}; rivals are ${player===0?'rust':'teal'}.`} Team bars show health; gold bars show Flux. Teal dots mark reachable tiles. Gold diamonds mark legal spell targets. Striped hexes are the affected area; brackets mark aim; the ring marks the casting origin after planned movement. Dashed paths show planned moves; flight paths clear raised ground. Spells that meet at the same moment combine at the meeting point. All teams act together: targets can move and landings can be blocked. Champion details show status durations. In Move or Inspect mode, hover or focus an enemy to see amber movement and dashed rose spell reach after moving; these are possibilities, not revealed orders. In Move mode, tap an enemy to keep its range visible; Escape or Clear enemy range dismisses it.</p>
  </div>;
}
