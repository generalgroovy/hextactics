import {holdsFast,shotWard,towerEffects,towerReach,towerRule} from './tower-elements.ts';
import {stayingValue,followThrough} from './tower-field-time.ts';
import {crowded,crowdRecoil,singleWard,usesFormation} from './tower-company.ts';
import {comboAt,guardCover} from './tower-reactions.ts';
import {towerCharm,validTowerScroll,towerScrollSpell,openingCharmStatus,type TowerCharmId} from './tower-supplies-v45.ts';
import {friendlyStatusValue} from './support-value-v44.ts';
import {planningGeometry} from './planning-geometry-v44.ts';
import {jointLandings,barrierRouteValue,type ScoredLanding} from './joint-planning-v44.ts';
import {combatBreakdown,validateCombatBreakdown,type CombatBreakdown,type ConsequenceSource} from './combat-consequence-v44.ts';
import {arrivalStatuses,castCentres,timedField,statusTurnLimit,hasCombatLedger,CURRENT_SPELL_MODEL,isFocusedSpellModel,forceOrigin,profileSpell,spellAtCell,focusZone,type SpellModel} from './spell-profile-v42.ts';
import {alliedClashValue} from './clash-choice-v41.ts';
import {countersElementPulse} from './element-counter-v41.ts';
/** Tower rules22: carried wounds, readable overtime, and consensual linked volleys. */
import {staminaLeft,staminaProfile,stepAP,actionAP,spellAP,scoutCost,isScoutMode,clueOnly,type ScoutMode,STRIKE_AP,BEND_AP,staminaNext} from './tower-stamina.ts';
import {paintEncounter,rivalPost,publicGuard} from './tower-encounters.ts';
import { PLAYABLE_CHAMPIONS as CHAMPIONS, getChampion,validateAffinityAllocation,affinityTotal } from './roster-v13.ts';
import {getCreature,teamPerkEffects,CREATURE_PERKS,CREATURE_BOND_RADIUS} from './campaign-creatures-v20.ts';
import type {AffinityAllocation} from './roster-v11.ts';
import {arenaRadius,arenaSize,arenaPlayerCount,validatePlayerCount,arenaHeightAt,arenaWellAt,arenaBiomeAt,baseTerrainAt,generateArena,normalizeArenaMapId,type PlayerCount} from './arena-v17.ts';
import { PLAYABLE_SPELLS as ALL_SPELLS, availableSpellIds, getSignature, SPELLS, STATUS_DEFINITIONS, defaultLoadout, getSpell, spellCost, spellAccess, validateLoadout,validateLearnedSignatures,spellElements,effectiveSpell,describeSpell,spellScalingSummary } from './spells-v20.ts';
import type { Biome } from './arena-v17.ts';
import type { Spell, Status, StatusApplication, StatusId } from './spells-v20.ts';
import { distance } from './game.ts';
import type { Element, Point } from './game.ts';
export type Player=0|1|2|3|4|5;
export type Seat=Player;
export type MatchMode='free-for-all'|'teams';
export type {PlayerCount};
import { ELEMENTS } from './sim.ts';
import {formatTile} from './board-labels-v17.ts';
import {endgameForecast,collapseDamageAt,endgamePositionValue} from './tower-endgame-v22.ts';
export {endgameForecast,collapseDamageAt,isSafe} from './tower-endgame-v22.ts';
import {activeEffects,fieldHealing,forceStrength,hazardHits,hazardName,recoveryName,COMBINATIONS,REACTIONS,ELEMENT_ORDER,combinationFor,combinationById,type CombinationDefinition,type CombinationMechanics,type ReactionId} from './element-rules.ts';
import {inhabitantPulses,validateInhabitants,getInhabitantSpecies,type Inhabitant} from './inhabitants-v16.ts';
import {harmfulStatusValue,effectiveHealing,threatensAlly,availableTheft} from './combat-ai-v16.ts';
import {findProjectileClashes,findLegacyProjectileClashes,interceptionFieldArea,isTravellingProjectile,type Projectile,type ProjectileClash} from './projectile-interception-v20.ts';
export {COMBINATIONS,REACTIONS,combinationFor,combinationById};
export type {ReactionId,CombinationDefinition,CombinationMechanics};
export { CHAMPIONS, getChampion, ALL_SPELLS, availableSpellIds, getSignature, SPELLS, STATUS_DEFINITIONS, getSpell, defaultLoadout, spellCost, spellAccess, validateLoadout,validateLearnedSignatures,spellElements,effectiveSpell,describeSpell,spellScalingSummary, distance, ELEMENTS };
export const MAPS = [{ id: 'confluence', name: 'Wellspring Reach', description: 'Seeded forests, marshes, ruins and high ground with a separate camp and inner spring for each company.' }];
export type { Element, Point, Spell, Status, StatusId };
export const RULES_VERSION = 22;
export const BOARD_RADIUS = 9;
export const BOARD_SIZE = 1 + 3 * BOARD_RADIUS * (BOARD_RADIUS + 1);
export const MOVE_RANGE = 4;
export const VICTORY_RULES = {mode:'elimination',simultaneousWipe:'draw',roundLimit:'collapse',collapseIgnoresProtection:true,springFlux:1} as const;
/** Validation ceiling only: winner is always determined by actual surviving teams. */
export const MAX_ROUNDS = 26;
export const MAX_FLUX = 6;
export const MAX_HP = 8;
export const TERRAIN_DURATION = 2;
/** Public, symmetric pressure: prevents indefinite heal/Guard loops without a timeout winner. */
export const towerHealingTax=(state:Pick<SimState,'round'|'pace'>):number=>state.pace
  ? state.round>=10?3:state.round>=7?2:state.round>=5?1:0
  : state.round>=9?2:state.round>=6?1:0;
export type SimCell = Point & { well: boolean; terrain: string; biome: Biome; height: 0 | 1; ttl?: number; elements?: Element[]; reactions?: ReactionId[]; barrier?: number; ice?: true };
export type Cell = SimCell;
export type SimUnit = Point & {
  id: string; championId: string; displayName?:string; kind:'hero'|'champion'|'creature';creatureId?:string;owner: Player; hp: number; maxHp: number; guard?: boolean; respawn?: number;
  stamina?:number;scouted?:string;scoutMode?:ScoutMode;loadout: string[]; affinities:AffinityAllocation; flux: number; maxFlux: number; charmId?:TowerCharmId;scrollSpellId?:string;spentScroll?:true; cooldowns: Record<string, number>; statuses: Partial<Record<StatusId, Status>>;
};
export type Order = { unitId: string; move?: Point; strike?:string; cast?: Point; via?:Point; spellId?: string; scroll?:true; guard?: boolean };
export type TeamPlan = { orders: Order[]; link?:boolean; training?:{unitId:string;element:Element}[]; loadouts?:{unitId:string;spells:string[]}[] };
export type SimEvent = {
  kind: 'move' | 'bounce' | 'strike' | 'cast' | 'clash' | 'reaction' | 'damage' | 'heal' | 'push' | 'defeat' | 'respawn' | 'score' | 'guard' | 'fizzle' | 'surface' | 'inhabitant';
  text: string; unitId?: string; owner?: Player; from?: Point; to?: Point; q?: number; r?: number; amount?: number;
  via?:Point; carried?:Element; relayId?:string;
  elements?: Element[]; terrain?: string; spellId?: string; status?: StatusId; speciesId?:string; interrupted?:boolean;
  breakdown?:CombatBreakdown;critical?:true;centered?:true;scroll?:true;participants?:string[];meeting?:Point;flightFraction?:number;radius?:1|2;cause?:'collapse'|'link';
};
export type TowerActor = {id:string;championId:string;creatureId?:string;displayName?:string;affinities:AffinityAllocation;loadout:string[];hp:number;maxHp?:number;maxFlux?:number;charmId?:TowerCharmId;scrollSpellId?:string};
// Squads control fighters within one of two combat sides. Keep Arena's
// player count separate from co-op ownership.
export type TowerController=Player|6|7;
export type TowerBattleConfig = {practice?:1;routes?:1;stage?:4|5|7|8|9;formation?:1;variation?:1;fixed?:true;training?:1|2;id:string;mapId:string;allies:TowerActor[];enemies:TowerActor[];learnedSpells:string[];mode?:'solo'|'coop';controllers?:Record<string,TowerController>;encounter?:'combat'|'elite'|'boss';environment?:'plain'|'flooded'|'embers'|'draft'};
export type SimState = { rulesVersion: 22;pace?:1;spellModel?:SpellModel;projectileModel?:'volume';retirements?:{unitId:string;round:number}[];tower:TowerBattleConfig; version: number; mapId: string; playerCount:PlayerCount;mode:MatchMode;teams:number[];boardRadius:number; round: number; scores: number[]; learnedSignatures:string[][]; units: SimUnit[]; cells: SimCell[]; inhabitants?:Inhabitant[]; log: string[]; winner: Player | 'draw' | null; lastResolution: SimEvent[] };
const CONTROL: StatusId[] = ['rooted', 'chilled', 'concussed', 'blind'];
const AILMENTS: StatusId[] = ['burn', 'wither', ...CONTROL];
const DIRS: Point[] = [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }];

const key = (a: Point) => `${a.q},${a.r}`;
const same = (a: Point, b: Point) => a.q === b.q && a.r === b.r;
const point = (a: Point): Point => ({ q: a.q, r: a.r });
const sortedUnits = (units: SimUnit[]) => [...units].sort((a, b) => a.id.localeCompare(b.id));
export const teamForSeat=(state:Pick<SimState,'teams'>,seat:number):number=>state.teams[seat];
export const areAllies=(state:Pick<SimState,'teams'>,a:number,b:number):boolean=>state.teams[a]!==undefined&&state.teams[a]===state.teams[b];
export const activeSeats=(state:SimState):Player[]=>Array.from({length:state.playerCount},(_,seat)=>seat as Player).filter(seat=>state.units.some(unit=>unit.owner===seat&&isAlive(unit)));
export function seatTeams(playerCount:PlayerCount,mode:MatchMode):number[]{if(mode!=='free-for-all'&&mode!=='teams')throw new Error('Choose Free-for-all or Teams.');if(mode==='teams'&&playerCount%2)throw new Error('Teams need an even number of players.');return Array.from({length:playerCount},(_,seat)=>mode==='teams'?seat%2:seat);}
const heightAt = arenaHeightAt;
const wellAt = arenaWellAt;
/** Directional spells use six explicit aim axes, so rotation never needs a biased tie break. */
function aimDirection(from: Point, target: Point): number {
  const length = distance(from, target);
  return length ? DIRS.findIndex((direction) => target.q - from.q === direction.q * length && target.r - from.r === direction.r * length) : -1;
}
export const isAlive = (unit: SimUnit) => unit.hp > 0 && unit.respawn === undefined;
export const getCell = (state: Pick<SimState,'cells'>, q: number, r: number) => state.cells.find((cell) => cell.q === q && cell.r === r);
const occupant = (state: SimState, at: Point) => state.units.find((unit) => isAlive(unit) && same(unit, at));
const emit = (state: SimState, event: SimEvent) => { state.lastResolution.push(event); state.log.push(event.text); };
const name = (unit: SimUnit) => unit.displayName??getChampion(unit.championId).name;
export const reactionsFor = (elements: readonly Element[]): ReactionId[] => {
  const combination=combinationFor(elements);
  return combination&&combination.elements.length>1?[combination.id]:[];
};
/** Natural Earth and Water are ingredients before the first spell, too. */
export const cellElements = (cell: SimCell): Element[] => [...(cell.elements ?? (ELEMENT_ORDER.includes(cell.terrain as Element) ? [cell.terrain as Element] : combinationById(cell.terrain)?.elements ?? []))];
export const fieldCombination=(cell:SimCell):CombinationDefinition|undefined=>cell.ttl===undefined?undefined:combinationFor(cellElements(cell));
export const fieldEffects=(cell:SimCell):Readonly<CombinationMechanics>=>activeEffects(fieldCombination(cell),cell.ice);
const pureElement = (cell: SimCell, element: Element) => fieldCombination(cell)?.id===element;
export const isIce = (cell: SimCell): boolean => cell.ice === true;
export const isFlooded = (cell: SimCell): boolean => fieldEffects(cell).movement==='flood' && !isIce(cell);
/** One shared forecast for the resolver, planning UI and public-state AI. */
export function previewField(cell:SimCell,incomingElements:readonly Element[],freeze=false):SimCell {
  if(!incomingElements.length)return {...cell};
  const present=cellElements(cell);
  const elements=ELEMENT_ORDER.filter(element=>present.includes(element)||incomingElements.includes(element));
  const combination=combinationFor(elements)!;
  const result:SimCell={...cell,elements:[...elements],reactions:reactionsFor(elements),terrain:combination.id,ttl:combination.mechanics.consume?1:TERRAIN_DURATION};
  if(combination.mechanics.movement==='ice'||combination.id==='water'&&(freeze||isIce(cell)))result.ice=true;
  else delete result.ice;
  return result;
}
export type SurfaceTrait = { id: 'ice' | 'flood' | 'embers' | 'rough' | 'current' | 'radiance' | 'gloom'; name: string; description: string };
/** Exact rules shared by inspection, help and the resolver. Base biomes keep their own rules. */
export function surfaceTraits(cell: SimCell): SurfaceTrait[] {
  const traits: SurfaceTrait[] = [];
  if (isIce(cell)) traits.push({ id: 'ice', name: 'Ice', description: 'Entering Ice slides straight to the last connected icy hex. The whole slide costs 1 effort; barriers, ruins and the edge stop it. Finish on the same icy hex you started on and lose 1 HP. Fresh ice is safe.' });
  else if (isFlooded(cell)) traits.push({ id: 'flood', name: 'Flood', description: `Entering or leaving costs 2 effort. Does not stack with rough ground, marsh or climbing.${pureElement(cell,'water')?' Liquid Water grants Wet for 1 round and extinguishes Burn. Start Wet and move here to heal 1.':''}` });
  if (pureElement(cell, 'fire')) traits.push({ id: 'embers', name: 'Embers', description: 'Hurts the final occupant for 1 after displacement. All environmental hazards together deal at most 1 per round.' });
  if (fieldEffects(cell).movement==='rough' && !isIce(cell)) traits.push({ id: 'rough', name: 'Rough ground', description: 'Entering or leaving costs 2 effort. Does not stack with flood, marsh or climbing.'+(pureElement(cell,'earth')?' Guard in place to heal 1.':'') });
  if (fieldEffects(cell).movement==='current') traits.push({ id: 'current', name: 'Current', description: 'Starting here grants 1 extra movement effort, without stacking with Haste. Rooted still prevents movement.' });
  if (pureElement(cell, 'light')) traits.push({ id: 'radiance', name: 'Radiance', description: 'Its occupant gains Clarity, blocking incoming control now and during next planning. Heal 1 if you started Blind, Chilled, Rooted or Concussed.' });
  if (pureElement(cell, 'dark')) traits.push({ id: 'gloom', name: 'Gloom', description: 'Its occupant gains Wither for next planning, reducing future healing by 1. Finish here already Withered and lose 1 HP unless cleansed.' });
  return traits;
}

export type GameConfig=TowerBattleConfig;
export type ActorDefinition=Pick<SimUnit,'id'|'championId'|'displayName'|'kind'|'creatureId'|'owner'|'affinities'|'loadout'|'maxHp'|'maxFlux'|'charmId'|'scrollSpellId'>;
/** Room configuration is the source of actor identity; it cannot grant arbitrary stats or creature kits. */
export function validateTowerBattleConfig(input:unknown):TowerBattleConfig {
 const value=object(input,['id','mapId','allies','enemies','learnedSpells','mode','controllers','encounter','environment','training','fixed','variation','formation','stage','routes','practice'],'Tower room');
 if(value.practice!==undefined&&(value.practice!==1||!value.stage))throw Error('Unknown Tower practice.');
 if(value.routes!==undefined&&(value.routes!==1||!value.stage||value.stage===4))throw Error('Unknown Tower routes.');
 if(value.formation!==undefined&&(value.formation!==1||value.variation!==1||value.fixed!==true))throw Error('Unknown Tower formation.');
 if(value.stage!==undefined&&(value.formation!==1||value.training!==undefined||![4,5,7,8,9].includes(value.stage as number)))throw Error('Unknown encounter stage.');
 if(value.variation!==undefined&&value.variation!==1)throw Error('Unknown encounter rules.');
 if(value.fixed!==undefined&&value.fixed!==true)throw Error('Unknown deployment rules.');
 if(value.training!==undefined&&value.training!==1&&value.training!==2)throw new Error('Invalid opening spell limit.');
 if(typeof value.id!=='string'||!value.id.length||value.id.length>100||/[\x00-\x1f\x7f<>]/.test(value.id))throw new Error('Choose a valid tower room.');
 const mapId=normalizeArenaMapId(value.mapId,value.mode==='coop'?undefined:2),learnedSpells=validateLearnedSignatures(value.learnedSpells);
 const squad=(raw:unknown,owner:0|1):TowerActor[]=>{
  if(!Array.isArray(raw)||raw.length<1||raw.length>(value.mode==='coop'?24:3))throw new Error('This room has too many fighters.');
  return raw.map(input=>{
   const actor=object(input,['id','championId','creatureId','displayName','affinities','loadout','hp','maxHp','maxFlux','charmId','scrollSpellId'],'Tower fighter');
   if(typeof actor.id!=='string'||!/^[a-zA-Z0-9:_-]{1,100}$/.test(actor.id)||typeof actor.championId!=='string')throw new Error('Invalid fighter identity.');
   if(actor.charmId!==undefined&&(typeof actor.charmId!=='string'||!towerCharm(actor.charmId)))throw new Error('Invalid charm.');
   if(actor.scrollSpellId!==undefined&&!validTowerScroll(actor.scrollSpellId))throw new Error('Invalid scroll.');
   if(owner!==0&&(actor.charmId!==undefined||actor.scrollSpellId!==undefined))throw new Error('Enemy supplies are not supported.');
   const champion=getChampion(actor.championId),creature=actor.creatureId===undefined?undefined:typeof actor.creatureId==='string'?getCreature(actor.creatureId):null;
   if(creature===null||creature&&creature.championId!==champion.id)throw new Error('Creature appearance changed.');
   const maxHp=creature?.maxHp??MAX_HP,maxFlux=creature?.maxFlux??MAX_FLUX;
   if(actor.maxHp!==undefined&&actor.maxHp!==maxHp||actor.maxFlux!==undefined&&actor.maxFlux!==maxFlux)throw new Error('Fighter class statistics changed.');
   if(!Number.isInteger(actor.hp)||Number(actor.hp)<1||Number(actor.hp)>maxHp)throw new Error('A fighter must enter with one to its maximum health.');
   let affinities:AffinityAllocation,loadout:string[];
   if(creature){
    if(JSON.stringify(actor.affinities)!==JSON.stringify(creature.affinities)||JSON.stringify(actor.loadout)!==JSON.stringify(creature.loadout))throw new Error('Creature affinities and techniques are fixed.');
    affinities={...creature.affinities};loadout=[...creature.loadout];
   }else{
    affinities=validateAffinityAllocation(actor.affinities,18);const primary=affinities[champion.element]??0;
    if(affinityTotal(affinities)<5||primary<2||Object.values(affinities).some(rank=>(rank??0)>primary))throw new Error('A champion needs five affinity points and its primary element must remain strongest.');
    loadout=validateLoadout(champion.id,actor.loadout,affinities,owner===0?learnedSpells:[]);
   }
   const displayName=actor.displayName??creature?.name??champion.name;
   if(typeof displayName!=='string'||displayName.trim().length<1||displayName.trim().length>48||/[\x00-\x1f\x7f<>]/.test(displayName))throw new Error('Use a short, plain fighter name.');
   return {id:actor.id,championId:champion.id,...(creature?{creatureId:creature.id}:{}),displayName:displayName.trim(),affinities,loadout,hp:Number(actor.hp),maxHp,maxFlux,...(actor.charmId?{charmId:actor.charmId as TowerCharmId}:{}),...(actor.scrollSpellId?{scrollSpellId:actor.scrollSpellId as string}:{})};
  });
 };
 const allies=squad(value.allies,0),enemies=squad(value.enemies,1);
 if(new Set([...allies,...enemies].map(actor=>actor.id)).size!==allies.length+enemies.length)throw new Error('Every fighter needs a unique identity.');
 const mode=value.mode??'solo',encounter=value.encounter??'combat',environment=value.environment??'plain';
 if(!['solo','coop'].includes(mode as string)||!['combat','elite','boss'].includes(encounter as string)||!['plain','flooded','embers','draft'].includes(environment as string))throw new Error('Invalid tower room rules.');
 const rawControllers=value.controllers===undefined?Object.fromEntries(allies.map(actor=>[actor.id,0])):object(value.controllers,allies.map(actor=>actor.id),'Controllers');
 if(allies.some(actor=>![0,1,2,3,4,5,6,7].includes(rawControllers[actor.id] as number))||mode==='solo'&&Object.values(rawControllers).some(seat=>seat!==0)||mode==='coop'&&new Set(Object.values(rawControllers)).size<2)throw new Error('Every ally needs a valid controller.');
 const controllers=Object.fromEntries(allies.map(actor=>[actor.id,rawControllers[actor.id]])) as Record<string,TowerController>;
 if(Object.values(controllers).some(controller=>allies.filter(actor=>controllers[actor.id]===controller).length>3))throw new Error('Each controller can bring at most three fighters.');
 return {...(value.practice?{practice:1 as const}:{}),...(value.routes?{routes:1 as const}:{}),...(value.stage?{stage:value.stage as TowerBattleConfig['stage']}:{}),...(value.formation===1?{formation:1 as const}:{}),...(value.variation===1?{variation:1 as const}:{}),...(value.fixed===true?{fixed:true as const}:{}),...(value.training===1||value.training===2?{training:value.training as 1|2}:{}),id:value.id,mapId,allies,enemies,learnedSpells,mode:mode as 'solo'|'coop',controllers,encounter:encounter as TowerBattleConfig['encounter'],environment:environment as TowerBattleConfig['environment']};
}
export function towerActorDefinitions(input:TowerBattleConfig):ActorDefinition[]{
 const config=validateTowerBattleConfig(input);
 return [config.allies,config.enemies].flatMap((squad,owner)=>squad.map((actor,index):ActorDefinition=>({id:actor.id,championId:actor.championId,displayName:actor.displayName,kind:actor.creatureId?'creature':owner===0&&index===0?'hero':'champion',...(actor.creatureId?{creatureId:actor.creatureId}:{}),owner:owner as 0|1,affinities:{...actor.affinities},loadout:[...actor.loadout],maxHp:actor.maxHp!,maxFlux:actor.maxFlux!,...(actor.charmId?{charmId:actor.charmId}:{}),...(actor.scrollSpellId?{scrollSpellId:actor.scrollSpellId}:{})})));
}
export function createTowerBattle(input:TowerBattleConfig):SimState {
 const tower=validateTowerBattleConfig(input),mapId=tower.mapId,cells:SimCell[]=generateArena(mapId).map(cell=>({...cell})),used=new Set<string>();
 // Keep the large seeded battlefield, but put the first decision within one move.
 // On a full climb, keep each squad in one lane. Offset axial q by
 // half the row so opposite squads are six hexes apart across the field.
 const lanes=[...new Set(Object.values(tower.controllers??{}))].sort((a,b)=>a-b);
 function deploy(sign:number,owner:number,index:number){
  if(tower.fixed){
   if(!tower.training){
    // Leave room between flankers. A radius-two burst should have to
    // choose a wing. Reserves approach behind the founder's lane.
    if(owner)return rivalPost(tower,index);
    const seat=tower.controllers![tower.allies[index].id],lane=lanes.indexOf(seat);
    const depth=tower.allies.slice(0,index).filter(a=>tower.controllers![a.id]===seat).length;
    const r=(lane%2?1:-1)*Math.ceil(lane/2)*2+(lane===0&&depth?(depth===1?-1:1):0);
    // A lone squad starts abreast. Both recruits can reach the same
    // opening as their leader instead of spending Ward just catching up.
    if(tower.stage&&lanes.length===1)return [{q:-3,r:0},{q:-2,r:-1},{q:-3,r:1}][depth];
    const reserve=tower.formation&&lanes.length>1?depth*2:0;
    return {q:-3-depth-reserve-Math.floor(r/2),r};
   }
   if(owner||index===0)return [{q:3*sign,r:0},{q:3*sign,r:-sign},{q:2*sign,r:sign}][index];
   // Leads occupy the front rank. Each squad's recruits form up behind it.
   const seat=tower.controllers![tower.allies[index].id],lane=lanes.indexOf(seat);
   const depth=tower.allies.slice(0,index).filter(a=>tower.controllers![a.id]===seat).length;
   const r=(lane%2?1:-1)*Math.ceil(lane/2);
   return {q:-3-depth-Math.floor(r/2),r};
  }
  if(lanes.length>6){
   const actors=owner?tower.enemies:tower.allies;
   const seat=actors[index].id.split(':')[0];
   const offset=index-actors.findIndex(actor=>actor.id.split(':')[0]===seat);
   const lane=lanes.findIndex(entry=>'seat-'+entry===seat);
   const r=2*lane-(lanes.length-1)+(offset===1?1:0);
   return {q:(offset>=2?4:3)*sign-Math.floor(r/2),r};
  }
  return index<3?[{q:3*sign,r:0},{q:3*sign,r:-sign},{q:2*sign,r:sign}][index]:{q:3*sign-Math.floor((index%2?-1:1)*Math.ceil(index/2)/2),r:(index%2?-1:1)*Math.ceil(index/2)};
 }
 const starts:Point[][]=[[],[]];
 // Reserve the entire opposing formation before placing any allied squad.
 // Reserve hazards before ally deployment so extra seats never relocate them.
 const ingredient=({flooded:'water',embers:'fire',draft:'air'} as const)[tower.environment as 'flooded'|'embers'|'draft'];
 const paint=()=>{
  // The terrain itself sets up a decision. A river divides the approaches,
  // two banks of embers leave a central crossing, wind offers a fast flank.
  if(paintEncounter(tower,cells,used,previewField))return;
  if(tower.fixed&&ingredient){
   const patterns={
    water:[[1,-3],[1,-2],[0,-1],[0,0],[-1,1],[-1,2]],
    fire:[[-1,-1],[0,-1],[1,-1],[-1,1],[0,1],[1,1]],
    air:[[-2,-1],[-1,-1],[0,-1],[1,-1],[2,-1],[3,-1]]
   };
   const clear=cells.filter(c=>c.terrain==='plain'&&c.biome!=='ruins'&&!c.well&&!used.has(key(c)));
   for(const [q,r] of patterns[ingredient]){
    const target={q,r};
    const cell=clear.filter(c=>!c.ttl).sort((a,b)=>distance(a,target)-distance(b,target)||Math.abs(a.q+a.r/2)-Math.abs(b.q+b.r/2)||a.r-b.r)[0];
    if(cell)Object.assign(cell,previewField(cell,[ingredient]));
   }
   return;
  }
  if(ingredient)for(const cell of cells.filter(cell=>cell.terrain==='plain'&&cell.biome!=='ruins'&&!cell.well&&!used.has(key(cell))).sort((a,b)=>distance(a,{q:0,r:0})-distance(b,{q:0,r:0})||a.q-b.q||a.r-b.r).slice(0,6))Object.assign(cell,previewField(cell,[ingredient]));
 };
 const exits=(at:Point)=>cells.reduce((count,c)=>count+Number(!c.barrier&&c.biome!=='ruins'&&distance(c,at)===1),0);
 for(const owner of tower.fixed?[1,0]:[0,1]){
  if(tower.fixed&&owner===0)paint();
  const actors=owner?tower.enemies:tower.allies;
  for(let i=0;i<actors.length;i++){
   const desired=deploy(owner?1:-1,owner,i);
   const candidates=cells.filter(c=>c.biome!=='ruins'&&!used.has(key(c))&&(!tower.fixed||!c.ttl))
    .sort((a,b)=>distance(a,desired)-distance(b,desired)||Number(a.terrain!=='plain')-Number(b.terrain!=='plain')||a.q-b.q||a.r-b.r);
   const cell=tower.fixed?candidates.find(c=>exits(c)>=2&&(owner||c.q+c.r/2<0))??candidates[0]:candidates[0];
   used.add(key(cell));starts[owner].push(point(cell));
  }
 }
 if(!tower.fixed)paint();
 const indexes=[0,0],hp=new Map([...tower.allies,...tower.enemies].map(actor=>[actor.id,actor.hp]));
 const units=towerActorDefinitions(tower).map((actor):SimUnit=>{
  const statuses=openingCharmStatus(actor.charmId);
  if(usesFormation(tower)&&!actor.owner&&lanes.length===1)
   statuses.ward={turns:3,power:singleWard+(statuses.ward?.power??0)};
  return {...actor,...starts[actor.owner][indexes[actor.owner]++],hp:hp.get(actor.id)!,flux:actor.maxFlux,cooldowns:{},statuses,stamina:staminaProfile(actor).max};
 });
 return {rulesVersion:RULES_VERSION,spellModel:CURRENT_SPELL_MODEL,...(tower.fixed&&!tower.training?{pace:1 as const}:{}),projectileModel:'volume',tower,version:1,mapId,playerCount:2,mode:'free-for-all',teams:[0,1],boardRadius:arenaRadius(mapId),round:1,scores:[0,0],learnedSignatures:[[...tower.learnedSpells],[]],cells,units,winner:null,log:[],lastResolution:[]};
}
export const createSimGame=createTowerBattle;
export function availableUnitSpellIds(state:Pick<SimState,'units'|'learnedSignatures'>&Partial<Pick<SimState,'tower'>>,unitId:string):string[]{
 const unit=state.units.find(unit=>unit.id===unitId);if(!unit)return [];
 // Limit both teams, including AI, previews and server validation. The saved
 // loadout stays intact for when the player opens the spellbook upstairs.
 if(state.tower?.training)return unit.loadout.slice(0,state.tower.training);
 return unit.kind==='creature'?[...unit.loadout]:availableSpellIds(unit.championId,unit.loadout,unit.affinities,state.learnedSignatures[unit.owner]);
}

export function battleSpell(state:Pick<SimState,'spellModel'|'units'>,unitId:string,spellId:string,scroll=false):Spell {const unit=state.units.find(unit=>unit.id===unitId);if(!unit)throw new Error('Unknown champion.');return scroll?towerScrollSpell(spellId,state.spellModel):profileSpell(effectiveSpell(unit.championId,spellId,unit.affinities),state.spellModel);}

export const isCellSolid = (cell: SimCell): boolean => Boolean(cell.barrier) || cell.biome === 'ruins';
export const terrainCover = (cell: SimCell): number => Math.max(cell.biome === 'forest' ? 1 : 0,towerEffects(cell,fieldEffects(cell)).cover??0);
/** Aggregate once: a coordinated volley crosses protection together. */
export function mitigatedSpellDamage(cell:SimCell,ordinary:number,piercing:number,ward=0,guard=false):number {
  const total=ordinary+piercing,covered=fieldEffects(cell).damageScale==='half'?Math.ceil(total/2):total;
  const afterPiercing=total?Math.floor(covered*piercing/total):0;
  return Math.max(0,Math.max(0,covered-afterPiercing-terrainCover(cell)-ward)+afterPiercing-(guard?1:0));
}
/** Net vector first, then Guard resistance, then the ordinary two-step limit.
 * A step can become a longer slide on Ice. Anchored blocks the vector entirely. */
export function displacementSteps(vector:Point,guard=false,anchored=false):number {
  if(anchored)return 0;
  const strength=Math.max(Math.abs(vector.q),Math.abs(vector.r),Math.abs(vector.q+vector.r));
  return Math.min(2,Math.max(0,Math.ceil(strength-(guard?1:0)-1e-9)));
}
function displacementDirection(vector:Point):Point|undefined {
  const orientation=Math.sign(vector.q||vector.r);
  const ranked=DIRS.map(direction=>({direction,value:2*direction.q*vector.q+direction.q*vector.r+direction.r*vector.q+2*direction.r*vector.r})).sort((a,b)=>b.value-a.value||orientation*(b.direction.q-a.direction.q||b.direction.r-a.direction.r));
  return ranked[0].value>0?ranked[0].direction:undefined;
}
export type DisplacementPreview={landing:Point;path:Point[];impact:boolean};
/** Public geometry only: other units may move or block this route when sealed orders resolve. */
export function previewDisplacement(state:SimState,unitId:string,vector:Point,guard=false):DisplacementPreview {
  const unit=state.units.find(candidate=>candidate.id===unitId);
  if(!unit)throw new Error('Unknown champion.');
  const result:DisplacementPreview={landing:point(unit),path:[],impact:false};
  if(!isAlive(unit))return result;
  const direction=displacementDirection(vector),steps=displacementSteps(vector,guard,Boolean(unit.statuses.anchored));
  if(!direction||!steps)return result;
  const cells=new Map(state.cells.map(cell=>[key(cell),cell]));
  for(let step=0;step<steps;step++){
    const adjacent=cells.get(key({q:result.landing.q+direction.q,r:result.landing.r+direction.r}));
    if(!adjacent)break;
    if(isCellSolid(adjacent)){result.impact=true;break;}
    const crossed=slideStep(result.landing,direction,cells);
    result.path.push(...crossed.map(point));result.landing=point(crossed.at(-1)!);
  }
  return result;
}
// The same rule on both sides, independent of how many players came through the door.
export const limitedVolley=(state:SimState)=>!!state.tower.fixed&&state.tower.variation===1&&!state.tower.training;
type HitTarget=Pick<SimUnit,'hp'|'maxHp'|'statuses'>;
function hitPower(spell:Spell,victim:HitTarget){
  const bonus=spell.bonus&&(spell.bonus==='wounded'?victim.hp<victim.maxHp:Boolean(victim.statuses[spell.bonus]))?spell.bonusDamage??0:0;
  return spell.damage+bonus;
}
// Rank on each affected hex after falloff. At equal strength keep piercing
// shots first, then a stable identity so plan edits cannot win a tie.
function strongest<T>(items:readonly T[],victim:HitTarget,read:(item:T)=>Spell,tag:(item:T)=>string,mix=false){
  if(items.length<2||!mix&&items.length===2)return items;
  const ranked=[...items].sort((a,b)=>{
    const x=read(a),y=read(b);
    return hitPower(y,victim)-hitPower(x,victim)||Number(!!y.pierce)-Number(!!x.pierce)||(tag(a)<tag(b)?-1:tag(a)>tag(b)?1:0);
  });
  if(!mix)return ranked.slice(0,2);
  const second=ranked.find(item=>read(item).element!==read(ranked[0]).element);
  return second?[ranked[0],second]:[ranked[0]];
}
/** Damage estimates read existing marks only, never a mark promised by this volley. */
export function volleyDamage(cell:SimCell,victim:HitTarget,spells:readonly Spell[],guard=false,focused=false,mix=false):number {
  let ordinary=0,piercing=0;
  for(const spell of focused?strongest(spells,victim,s=>s,s=>s.id,mix):spells){
    if(spell.pierce)piercing+=hitPower(spell,victim);else ordinary+=hitPower(spell,victim);
  }
  return mitigatedSpellDamage(cell,ordinary,piercing,shotWard(cell,victim.statuses.ward?.power??0),guard);
}
function spellForce(victim:Point,caster:Point,spell:Spell,target:Point):Point {
  if(!spell.push)return {q:0,r:0};
  const centre=forceOrigin(spell,caster,target);
  const length=distance(victim,centre)||1,strength=forceStrength(spell,victim);
  return {q:(victim.q-centre.q)/length*strength,r:(victim.r-centre.r)/length*strength};
}
const addForce=(left:Point,right:Point):Point=>({q:left.q+right.q,r:left.r+right.r});
export function movementCost(from: SimCell, to: SimCell): number {
  if (isIce(to)) return 1;
  const rough = (cell: SimCell) => !isIce(cell) && fieldEffects(cell).movement==='rough';
  return to.biome === 'marsh' || isFlooded(from) || isFlooded(to) || rough(from) || rough(to) || to.height > from.height ? 2 : 1;
}
export function movementBudget(unit: SimUnit, state?: SimState): number {
  const startingCell = state && getCell(state, unit.q, unit.r);
  return unit.statuses.rooted ? 0 : (unit.statuses.chilled ? MOVE_RANGE - 1 : MOVE_RANGE) + (unit.statuses.haste || (startingCell && fieldEffects(startingCell).movement==='current') ? 1 : 0);
}
type MovementRoute = { path: SimCell[]; cost: number };
/** A straight slide stops on the last Ice cell, before dry ground or an obstacle. */
function slideStep(from: Point, direction: Point, cells: Map<string, SimCell>): SimCell[] {
  let cell = cells.get(`${from.q + direction.q},${from.r + direction.r}`);
  if (!cell || isCellSolid(cell)) return [];
  const crossed = [cell];
  if (isIce(cell)) while (true) {
    const further = cells.get(`${cell.q + direction.q},${cell.r + direction.r}`);
    if (!further || isCellSolid(further) || !isIce(further)) break;
    crossed.push(further); cell = further;
  }
  return crossed;
}
/** Ice edges are whole straight slides. Preview and resolution use the same reachable landings. */
function movementPaths(state: SimState, unit: SimUnit): Map<string, MovementRoute> {
  const paths = new Map<string, MovementRoute>(); const budget = movementBudget(unit, state);
  const cells = new Map(state.cells.map((cell) => [key(cell), cell])); const start = cells.get(key(unit));
  if (!start || !budget) return paths;
  const queue = [{ cell: start, cost: 0, path: [] as SimCell[] }]; const costs = new Map([[key(start), 0]]);
  const sign = 1;
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost || sign * (a.cell.q - b.cell.q || a.cell.r - b.cell.r));
    const current = queue.shift()!;
    if (current.cost !== costs.get(key(current.cell))) continue;
    if (current.path.length) paths.set(key(current.cell), { path: current.path, cost: current.cost });
    for (const direction of DIRS) {
      const crossed = slideStep(current.cell, direction, cells), cell = crossed.at(-1);
      if (!cell) continue;
      const cost = current.cost + movementCost(current.cell, crossed[0]);
      if (cost > budget) continue;
      if (cost >= (costs.get(key(cell)) ?? Infinity)) continue;
      costs.set(key(cell), cost); queue.push({ cell, cost, path: [...current.path, ...crossed] });
    }
  }
  return paths;
}
export function movementPath(state: SimState, unitId: string, target: Point): SimCell[] | null {
  const unit = state.units.find((entry) => entry.id === unitId);
  if (!unit || !isAlive(unit) || same(unit, target)) return null;
  return movementPaths(state, unit).get(key(target))?.path ?? null;
}
export function movementEffort(state: SimState, unitId: string, target: Point): number | null {
  const unit = state.units.find((entry) => entry.id === unitId);
  if (!unit || !isAlive(unit)) return null;
  if (same(unit, target)) return 0;
  return movementPaths(state, unit).get(key(target))?.cost ?? null;
}
// Charge movement by path effort, so a slide and a flooded step keep their
// existing terrain rules. Staying in place never spends stamina.
export function movementAP(state:SimState,unit:SimUnit,to?:Point){
 if(!to||same(unit,to))return 0;
 return stepAP(unit,movementEffort(state,unit.id,to)??Infinity);
}
export function orderAP(state:SimState,unit:SimUnit,order?:Order){
 return movementAP(state,unit,order?.move)+actionAP(order);
}
// Scouting is immediate. Its cost and target survive draft edits, saves,
// reconnects and unlocking. The target's actual order stays with the server.
export function scoutEnemy(state:SimState,actorId:string,enemyId:string,plan:TeamPlan,mode?:ScoutMode):SimState{
 if(publicGuard(state)?.unitId===enemyId)throw Error('Guard is already visible. Scout the other rival.');
 if(mode!==undefined&&!isScoutMode(mode))throw Error('Choose a scouting option.');
 // The introductory encounters already show every order. Accept their old single-AP requests.
 const kind=mode??(state.tower.training?undefined:'full'),cost=scoutCost(kind);
 const actor=state.units.find(u=>u.id===actorId&&u.owner===0&&isAlive(u));
 if(state.winner!==null||!actor||!state.units.some(u=>u.id===enemyId&&u.owner===1&&isAlive(u)))throw Error('Choose a living fighter and a living enemy.');
 const seat=(u:SimUnit)=>state.tower.controllers?.[u.id]??0;
 if(state.units.some(u=>u.owner===0&&u.scouted&&seat(u)===seat(actor)))throw Error('One scout per player each round.');
 const first=state.units.find(u=>u.scouted===enemyId);
 if(kind==='assist'){
  if(!clueOnly(first?.scoutMode)||state.units.some(u=>u.scouted===enemyId&&u.scoutMode==='assist'))throw Error('Choose a partial report from another player.');
 }else if(first)throw Error('An ally has already revealed that plan.');
 const reserved=orderAP(state,actor,plan.orders.find(o=>o.unitId===actor.id));
 if(staminaLeft(actor)<reserved+cost)throw Error('Keep '+cost+' AP free to scout. Shorten the move or change the action.');
 return {...state,units:state.units.map(u=>u===actor?{...u,stamina:staminaLeft(u)-cost,scouted:enemyId,...(kind?{scoutMode:kind}:{})}:u)};
}

/** Preserve board order and the actual path cost, including climbs and slides.
 * A caller comparing landings should only need one path search. */
export function legalMoveCosts(state: SimState, unitId: string): {cell:SimCell;ap:number}[] {
  if (state.rulesVersion !== RULES_VERSION || state.winner !== null) return [];
  const unit = state.units.find((entry) => entry.id === unitId); if (!unit || !isAlive(unit)) return [];
  const paths = movementPaths(state, unit);
  const reserve=staminaLeft(unit),moves:{cell:SimCell;ap:number}[]=[];
  for(const cell of state.cells){
    const route=paths.get(key(cell));
    if(!route)continue;
    const ap=stepAP(unit,route.cost);
    if(ap<=reserve)moves.push({cell,ap});
  }
  return moves;
}
export function legalMoves(state: SimState, unitId: string): SimCell[] {
  return legalMoveCosts(state,unitId).map(move=>move.cell);
}
function clearSight(state: Pick<SimState,'cells'|'tower'>, from: SimCell, target: SimCell, cells?:ReadonlyMap<string,SimCell>): boolean {
  const range = distance(from, target); if (range <= 1) return true;
  const queue = [from]; const seen = new Set([key(from)]);
  for (let i = 0; i < queue.length; i++) for (const direction of DIRS) {
    const current = queue[i]; const next = cells?cells.get(`${current.q+direction.q},${current.r+direction.r}`):getCell(state, current.q + direction.q, current.r + direction.r);
    if (!next || seen.has(key(next)) || distance(from, next) + distance(next, target) !== range || distance(from, next) <= distance(from, current)) continue;
    if (same(next, target)) return true;
    if (isCellSolid(next) || state.tower.fixed&&next.ttl&&next.terrain==='steam' || next.height > Math.max(from.height, target.height)) continue;
    seen.add(key(next)); queue.push(next);
  }
  return false;
}
export function castAvailability(state: SimState, unitId: string, spellId: string, scroll=false,from?:Point): { available: boolean; reason?: string; cost: number } {
  const unit = state.units.find((entry) => entry.id === unitId);
  if (!unit || !isAlive(unit)) return { available: false, cost: 0, reason: 'Champion is returning.' };
  // Threat hovers query every possible landing. A fighter with five AP
  // can always afford the longest move and the most costly spell.
  const reserve=staminaLeft(unit);
  if(scroll&&reserve<3&&reserve-movementAP(state,unit,from)<1)return {available:false,cost:0,reason:'Keep 1 AP to use the scroll.'};
  if(scroll){if(state.winner!==null)return {available:false,cost:0,reason:'Match is finished.'};return unit.scrollSpellId===spellId&&!unit.spentScroll&&validTowerScroll(spellId)?{available:true,cost:0}:{available:false,cost:0,reason:'No unused scroll of this spell.'};}
  const spell = ALL_SPELLS.find((entry) => entry.id === spellId);
  if (!spell || !availableUnitSpellIds(state,unitId).includes(spellId)) return { available: false, cost: 0, reason: 'Spell is not equipped.' };
  const cost = spellCost(unit.championId, spellId,unit.affinities) + (unit.statuses.concussed ? 1 : 0);
  const access=spellAccess(unit.championId,spellId,unit.affinities,unit.kind==='creature'?[...state.learnedSignatures[unit.owner],...unit.loadout]:state.learnedSignatures[unit.owner]);
  if(!access.unlocked)return {available:false,cost,reason:access.reason};
  if (state.rulesVersion !== RULES_VERSION || state.winner !== null) return { available: false, cost, reason: 'Match is finished.' };
  if ((unit.cooldowns[spellId] ?? 0) > 0) return { available: false, cost, reason: `Ready after ${unit.cooldowns[spellId]} resolution(s).` };
  if (unit.flux < cost) return { available: false, cost, reason: `Needs ${cost} Flux; ${unit.flux} available.` };
  const ap=reserve>=5?reserve:reserve-movementAP(state,unit,from);
  if(ap<spellAP(spellId))return {available:false,cost,reason:'Needs '+spellAP(spellId)+' AP · '+ap+' left. '+(from?'Move less or Guard.':'Guard to recover.')};
  return { available: true, cost };
}
/** Effective centre reach; the footprint may extend beyond its aimed centre. */
const resolvedSpellRange=(unit:SimUnit,spell:Spell,origin:SimCell,target:SimCell):number=>spell.range===0?0:Math.max(1,spell.range-(unit.statuses.blind?1:0))+towerReach(origin,origin.height>target.height);
export function spellRange(unit: SimUnit, spell: Spell, origin: SimCell, target: SimCell): number {
  spell=effectiveSpell(unit.championId,spell.id,unit.affinities);
  return resolvedSpellRange(unit,spell,origin,target);
}
/** One target predicate for validation, the aim overlay and rejection feedback.
 * A spell's radius is separate from the legal position of its centre. */
function aimIssue(state:SimState,unit:SimUnit,spell:Spell,origin:SimCell,cell:SimCell,cells?:ReadonlyMap<string,SimCell>){
  if(spell.range===0)return same(origin,cell)?undefined:'Cast on your own tile.';
  if(spell.shape==='line'&&same(origin,cell))return 'Aim away from your tile.';
  if((spell.shape==='sweep'||spell.shape==='wall')&&aimDirection(origin,cell)<0)return 'Aim along a straight row of hexes.';
  const reach=resolvedSpellRange(unit,spell,origin,cell);
  if(distance(origin,cell)>reach)return 'Out of reach · '+distance(origin,cell)+' tiles away, range '+reach+'.';
  if(!clearSight(state,origin,cell,cells))return 'Sight blocked. Aim from a different tile.';
}
const bendEligible=(tower:TowerBattleConfig,spell:Spell)=>tower.fixed&&tower.formation&&tower.stage&&!tower.training&&spell.damage>0&&spell.range>0&&(spell.shape==='hex'||spell.shape==='burst');
/** Sight is local to each leg. Range bonuses and penalties always belong to
 * the caster's landing, never the height or field of the chosen corner. */
function bendRoute(state:SimState,unit:SimUnit,spell:Spell,origin:SimCell,from?:Point){
  if(!bendEligible(state.tower,spell))return;
  const cost=spellAP(spell.id)+BEND_AP,reserve=staminaLeft(unit);
  if(reserve<cost+2&&reserve<cost+movementAP(state,unit,from))return;
  const cells=new Map(state.cells.map(cell=>[key(cell),cell]));
  return (via:Point)=>{
    const corner=cells.get(key(via)),first=distance(origin,via);
    if(!corner||!first||first>3||isCellSolid(corner)||!clearSight(state,origin,corner,cells))return;
    return (target:SimCell)=>!same(target,origin)&&!same(target,corner)
      &&first+distance(corner,target)<=resolvedSpellRange(unit,spell,origin,target)+1
      &&clearSight(state,corner,target,cells);
  };
}
export function bendPoints(state:SimState,unitId:string,from:Point|undefined,spellId:string):Point[]{
  const unit=state.units.find(u=>u.id===unitId);
  if(!unit||!castAvailability(state,unitId,spellId,false,from).available)return [];
  const start=from??unit,origin=getCell(state,start.q,start.r);
  if(!origin)return [];
  const route=bendRoute(state,unit,battleSpell(state,unitId,spellId),origin,from);
  return route?state.cells.filter(via=>{const canReach=route(via);return canReach&&state.cells.some(canReach);}).map(point):[];
}
export function bendTargets(state:SimState,unitId:string,from:Point|undefined,spellId:string,via:Point):Point[]{
  return legalCasts(state,unitId,from,spellId,false,via).map(point);
}
export function castIssue(state:SimState,unit:SimUnit,id:string,scroll:boolean,from:Point|undefined,at:Point,via?:Point){
  const access=castAvailability(state,unit.id,id,scroll,from);
  if(!access.available)return access.reason??'Choose a ready spell.';
  const start=from??unit,origin=getCell(state,start.q,start.r),cell=getCell(state,at.q,at.r);
  if(!origin||!cell)return 'Choose a tile on the field.';
  const spell=battleSpell(state,unit.id,id,scroll);
  if(via){
    if(scroll||!bendEligible(state.tower,spell))return 'Bend a damaging bolt or burst from your kit.';
    const route=bendRoute(state,unit,spell,origin,from);
    if(!route)return 'Keep 1 extra AP to Bend.';
    const canReach=route(via);
    if(!canReach)return 'Choose a visible open corner within 3 hexes.';
    if(same(origin,cell)||same(via,cell))return 'Aim beyond the corner, away from your tile.';
    return canReach(cell)?undefined:'Both legs need sight and share range + 1.';
  }
  return aimIssue(state,unit,spell,origin,cell);
}
export function legalCasts(state: SimState, unitId: string, from?: Point, spellId?: string, scroll=false,via?:Point): SimCell[] {
  const unit = state.units.find((entry) => entry.id === unitId); if (!unit || !isAlive(unit)) return [];
  const id = spellId ?? unit.loadout[0]; if (!castAvailability(state, unitId, id,scroll,from).available) return [];
  const spell = battleSpell(state,unitId,id,scroll); const origin = getCell(state, from?.q ?? unit.q, from?.r ?? unit.r); if (!origin) return [];
  if(via){
    const canReach=scroll?undefined:bendRoute(state,unit,spell,origin,from)?.(via);
    return canReach?state.cells.filter(canReach):[];
  }
  const cells=new Map(state.cells.map(cell=>[key(cell),cell]));
  return state.cells.filter(cell=>!aimIssue(state,unit,spell,origin,cell,cells));
}
/** A line includes every tied shortest ray cell, never an arbitrary left/right tie. */
export function spellArea(state: SimState, unitId: string, spellId: string, target: Point, from?: Point, scroll=false): SimCell[] {
  const unit = state.units.find((entry) => entry.id === unitId); if (!unit) return [];
  const origin = from ?? unit; const spell = battleSpell(state,unitId,spellId,scroll);
  if (spell.shape === 'sweep' || spell.shape === 'wall') {
    const direction = aimDirection(origin, target); if (direction < 0) return [];
    const forward = DIRS[direction]; const across = DIRS[(direction + 2) % 6];
    const points = spell.shape === 'wall'
      ? Array.from({length:1+2*Math.max(1,spell.radius)},(_,index)=>({q:target.q+across.q*(index-Math.max(1,spell.radius)),r:target.r+across.r*(index-Math.max(1,spell.radius))}))
      : [target, ...[-1, 1].flatMap((offset) => { const side = DIRS[(direction + offset + 6) % 6]; return Array.from({ length: spell.radius || 1 }, (_, index) => ({ q: target.q + (side.q - forward.q) * (index + 1), r: target.r + (side.r - forward.r) * (index + 1) })); })];
    return state.cells.filter((cell) => points.some((entry) => same(entry, cell)));
  }
  if (spell.shape === 'line') {
    const cells=new Map(state.cells.map(cell=>[key(cell),cell]));
    const start = getCell(state, origin.q, origin.r); const end = getCell(state, target.q, target.r);
    if (!start || !end || same(start, end)) return [];
    const length = distance(start, end); const limit = Math.max(start.height, end.height); const included = new Set<string>();
    const visit = (cell: SimCell, path: SimCell[]) => {
      if (same(cell, end)) { path.forEach((entry) => included.add(key(entry))); return; }
      for (const direction of DIRS) {
        const next = cells.get(`${cell.q+direction.q},${cell.r+direction.r}`);
        if (!next || distance(start, next) + distance(next, end) !== length || distance(start, next) <= distance(start, cell)) continue;
        if (!same(next, end) && (isCellSolid(next) || next.height > limit)) continue;
        visit(next, [...path, next]);
      }
    };
    visit(start, []); return state.cells.filter((cell) => included.has(key(cell)));
  }
  return state.cells.filter((cell) => spell.shape === 'ring' ? distance(cell, target) === spell.radius
    : distance(cell, target) <= (spell.shape === 'burst' ? spell.radius : 0));
}
function object(input: unknown, allowed: string[], label: string): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error(`${label} must be an object.`);
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some((field) => !allowed.includes(field))) throw new Error(`${label} contains an unknown field.`);
  return value;
}
function readPoint(input: unknown): Point {
  const value = object(input, ['q', 'r'], 'Hex');
  if (!Number.isSafeInteger(value.q) || !Number.isSafeInteger(value.r)) throw new Error('Hex coordinates must be whole numbers.');
  return { q: value.q as number, r: value.r as number };
}
function preparation(state:SimState,player:Player,input:unknown):{projected:SimState} {
  if(state.rulesVersion!==RULES_VERSION||state.winner!==null||(!Number.isInteger(player)||player<0||player>=state.playerCount))throw new Error('This tactics match is not active.');
  const value=object(input,['orders','training','loadouts','link'],'Plan');
  if(value.link===true&&state.tower.training)throw new Error('Link spells after recruiting your first ally.');
  if(value.link!==undefined&&(typeof value.link!=='boolean'||state.tower.mode!=='coop'||player!==0))throw new Error('Link is a cooperative ally choice.');
  if(!Array.isArray(value.orders)||value.orders.length>state.units.filter(unit=>unit.owner===player).length)throw new Error('Send at most one order per fighter.');
  if(value.training!==undefined&&(!Array.isArray(value.training)||value.training.length))throw new Error('Choose affinity rewards between rooms.');
  if(value.loadouts!==undefined&&(!Array.isArray(value.loadouts)||value.loadouts.length))throw new Error('Your four spells are fixed for this match. Change your kit in camp.');
  return {projected:structuredClone(state)};
}
/** Planning never changes the fixed affinity allocation or the four-spell kit. */
export function prepareTeam(state:SimState,player:Player,plan:TeamPlan):SimState {
  return preparation(state,player,plan).projected;
}
export const STRIKE_DAMAGE=2,CRIT_PERCENT=5;
/** Per attacker and victim, independent of order submission, aim retries and frame rate. */
export function criticalHit(state:Pick<SimState,'mapId'|'round'>,attacker:string,victim:string){
 let h=2166136261;
 for(const c of [state.mapId,state.round,attacker,victim].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)%100<CRIT_PERCENT;
}
function withinReach(state:SimState,a:Point,b:Point){
 const from=getCell(state,a.q,a.r),to=getCell(state,b.q,b.r);
 return !!from&&!!to&&distance(a,b)===1&&Math.abs(from.height-to.height)<=1;
}
/** Choose a target, never a ground tile. If either fighter moves, check again at release. */
export function strikeChoices(state:SimState,id:string,move?:Point){
 const unit=state.units.find(u=>u.id===id&&isAlive(u));
 if(!unit||staminaLeft(unit)<movementAP(state,unit,move)+STRIKE_AP)return [];
 return state.units.filter(u=>isAlive(u)&&!areAllies(state,u.owner,unit.owner)&&withinReach(state,move??unit,u));
}
export function validatePlan(state: SimState, player: Player, input: unknown): TeamPlan {
  const prepared=preparation(state,player,input);state=prepared.projected;
  const value = input as {orders:unknown[];link?:boolean};
  const orders = new Map<string, Order>();
  for (const raw of value.orders) {
    const entry = object(raw, ['unitId', 'move', 'cast', 'via', 'spellId', 'guard','scroll','strike'], 'Order');
    if (typeof entry.unitId !== 'string' || orders.has(entry.unitId)) throw new Error('Each champion may have one order.');
    const unit = state.units.find((candidate) => candidate.id === entry.unitId);
    if (!unit || unit.owner !== player || !isAlive(unit)) throw new Error('Order only your living champions.');
    const order: Order = { unitId: unit.id };
    if (entry.move !== undefined) { order.move = readPoint(entry.move); if (!movementPath(state, unit.id, order.move)) throw new Error('Movement is blocked or exceeds available effort.'); }
    if (staminaLeft(unit)<2&&movementAP(state,unit,order.move)>staminaLeft(unit))throw Error('Insufficient AP to move.');
    if (entry.guard !== undefined && entry.guard !== true) throw new Error('Guard must be true when included.');
    if(entry.scroll!==undefined&&entry.scroll!==true)throw new Error('Scroll must be true when included.');
    if(entry.via!==undefined){
      if(entry.cast===undefined||entry.scroll)throw Error('Only equipped spells can Bend.');
      order.via=readPoint(entry.via);
    }
    if(entry.strike!==undefined){
      if(entry.cast!==undefined||entry.guard||entry.spellId!==undefined||entry.scroll)throw Error('Choose a single action.');
      if(typeof entry.strike!=='string'||!strikeChoices(state,unit.id,order.move).some(u=>u.id===entry.strike))throw Error('Strike an adjacent enemy within one elevation step.');
      order.strike=entry.strike;
    }else if (entry.cast !== undefined) {
      if (entry.guard) throw new Error('Choose a spell or Guard, not both.');
      const id = entry.spellId ?? unit.loadout[0];
      if (typeof id !== 'string') throw new Error('Spell must be an equipped identifier.');
      const availability = castAvailability(state, unit.id, id,entry.scroll===true,order.move); if (!availability.available) throw new Error(availability.reason);
      order.spellId = id; order.cast = readPoint(entry.cast);if(entry.scroll)order.scroll=true;
      if(order.via){
        const issue=castIssue(state,unit,id,false,order.move,order.cast,order.via);
        if(issue)throw Error(issue);
      }else if (!legalCasts(state, unit.id, order.move, id,order.scroll).some((cell) => same(cell, order.cast!))) throw new Error('Aim within range and sight from the planned landing.');
    } else { if (entry.spellId !== undefined||entry.scroll!==undefined) throw new Error('A spell needs a ground target.'); order.guard = true; }
    orders.set(unit.id, order);
  }
  return { orders: sortedUnits(state.units.filter((unit) => unit.owner === player && isAlive(unit))).map((unit) => orders.get(unit.id) ?? { unitId: unit.id, guard: true }),...(value.link!==undefined?{link:value.link}:{}) };
}
// Resolution supplies Guard for omissions. A draft can be halfway through
// selecting an action, so preserve only the moves and guards actually chosen.
export function validateTowerDraft(state:SimState,input:unknown):TeamPlan{
 const checked=validatePlan(state,0,input);
 const original=new Map((input as TeamPlan).orders.map(order=>[order.unitId,order]));
 const orders=checked.orders.filter(order=>original.has(order.unitId));
 for(const order of orders)if(!original.get(order.unitId)?.guard)delete order.guard;
 return {...checked,orders};
}
/** A controller may draft only their living actors; omitted actors default to Guard at resolution. */
export function validateCoopPlan(state:SimState,controller:0|1,input:unknown):TeamPlan {
 if(state.tower.mode!=='coop'||![0,1].includes(controller))throw new Error('This is not a cooperative room.');
 const checked=validatePlan(state,0,input),supplied=new Set((input as TeamPlan).orders.map(order=>order.unitId));
 if([...supplied].some(id=>state.tower.controllers?.[id]!==controller))throw new Error('Order only the fighters you control.');
 return {...checked,orders:checked.orders.filter(order=>supplied.has(order.unitId))};
}
export function resolveCoopRound(state:SimState,plans:[TeamPlan,TeamPlan],enemyPlan:TeamPlan):SimState {
 if(!Array.isArray(plans)||plans.length!==2)throw new Error('Both controllers must lock a plan.');
 const checked=plans.map((plan,seat)=>validateCoopPlan(state,seat as 0|1,plan));
 return resolveRound(state,[{orders:checked.flatMap(plan=>plan.orders),link:checked.every(plan=>plan.link===true)},enemyPlan]);
}
function openDestinations(state:SimState,units:SimUnit[],requests:Map<string,Point>){
  const active = new Set(requests.keys()); const counts = new Map<string, number>();
  for (const target of requests.values()) counts.set(key(target), (counts.get(key(target)) ?? 0) + 1);
  for (const [id, target] of requests) if (counts.get(key(target))! > 1 || !getCell(state, target.q, target.r) || isCellSolid(getCell(state, target.q, target.r)!)) active.delete(id);
  let changed = true;
  while (changed) { changed = false; for (const unit of units) if (active.has(unit.id)) { const blocker = units.find((entry) => same(entry, requests.get(unit.id)!)); if (blocker && !active.has(blocker.id)) { active.delete(unit.id); changed = true; } } }
  return active;
}
function destinations(state: SimState, requests: Map<string, Point>, kind: 'move' | 'push'): void {
  const units = sortedUnits(state.units.filter(isAlive)),active=openDestinations(state,units,requests);
  const before = new Map(units.map((unit) => [unit.id, point(unit)]));
  for (const unit of units) { const target = requests.get(unit.id); if (!target) continue; if (active.has(unit.id)) { unit.q = target.q; unit.r = target.r; emit(state, { kind, unitId: unit.id, owner: unit.owner, from: before.get(unit.id), to: point(unit), text: `${name(unit)} ${kind === 'move' ? 'moves' : 'is displaced'} to ${formatTile(unit,state.boardRadius)}.` }); } else emit(state, { kind: 'bounce', unitId: unit.id, owner: unit.owner, from: before.get(unit.id), to: target, text: `${name(unit)} stays: simultaneous ${kind} blocked.` }); }
}
type Pickup={carried?:Element;relayId?:string};
export const guardElement=(unit:SimUnit)=>unit.creatureId?getCreature(unit.creatureId).elements[0]:getChampion(unit.championId).element;
export function alliedLandings(state:SimState,caster:SimUnit|undefined,orders:readonly Order[]){
  const allies=state.units.filter(u=>isAlive(u)&&(!caster||areAllies(state,u.owner,caster.owner)));
  const requests=new Map(orders.filter(o=>o.move&&allies.some(u=>u.id===o.unitId)).map(o=>[o.unitId,o.move!]));
  const moved=openDestinations(state,allies,requests);
  return new Map(allies.map(u=>[u.id,moved.has(u.id)?requests.get(u.id)!:point(u)]));
}
/** Only explicit allied guards are public in a draft. At release, pass the
 * resolved landings to account for simultaneous opposition and bounces. */
export function bendSource(state:SimState,unitId:string,via:Point,orders:readonly Order[],positions?:ReadonlyMap<string,Point>):Pickup{
  const caster=state.units.find(u=>u.id===unitId&&isAlive(u));
  const cell=getCell(state,via.q,via.r);
  if(!caster||!cell||isCellSolid(cell))return {};
  const guards=orders.filter(o=>o.guard&&o.unitId!==unitId);
  if(guards.length){
    const landings=positions??alliedLandings(state,caster,orders);
    const ally=state.units.find(u=>isAlive(u)&&areAllies(state,u.owner,caster.owner)&&guards.some(o=>o.unitId===u.id)&&same(landings.get(u.id)??u,via));
    if(ally)return {carried:guardElement(ally),relayId:ally.id};
  }
  const elements=cell.ttl?cellElements(cell):[];
  return elements.length===1?{carried:elements[0]}:{};
}
type Cast = { caster: SimUnit; spell: Spell; target: Point; area: SimCell[]; via?:Point }&Pickup;
function mergeStatus(statuses: SimUnit['statuses'], application: StatusApplication): void {
  const previous = statuses[application.id]; statuses[application.id] = { turns: Math.max(previous?.turns ?? 0, application.turns), power: Math.max(previous?.power ?? 0, application.power ?? 1) };
}
function defeat(state: SimState, unit: SimUnit, previous:SimState): void {
  if(unit.hp>0||!previous.units.some(old=>old.id===unit.id&&isAlive(old))||state.lastResolution.some(event=>event.kind==='defeat'&&event.unitId===unit.id))return;
  unit.hp=0;unit.flux=0;unit.statuses={};unit.cooldowns={};delete unit.guard;delete unit.respawn;
  emit(state,{kind:'defeat',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,text:`${name(unit)} is defeated for this battle.`});
}

/** Victory reads the final shared result, after both teams and all terrain effects. */
export function eliminationWinner(units:readonly SimUnit[],round:number,teams:readonly number[]=Array.from({length:6},(_,seat)=>seat)):Player|'draw'|null {
  const survivors=new Set(units.filter(isAlive).map(unit=>teams[unit.owner]));
  if(!survivors.size)return 'draw';
  if(survivors.size===1)return [...survivors][0] as Player;
  return null;
}

export function resolveRound(state:SimState,plans:TeamPlan[],options:{preview?:boolean|'draft'}={}):SimState {
  if(!Array.isArray(plans)||plans.length!==state.playerCount)throw new Error('One sealed plan per player is required.');
  const normalized=plans.map((plan,seat)=>{
    const checked=validatePlan(state,seat as Player,plan);
    // A public draft carries only known choices. Do not invent shields or
    // adjacent cover for undecided allies and unseen opponents. Locked
    // omissions are made explicit by the preview caller. Sealed turns and
    // the existing preview API retain their ordinary default Guard.
    if(options.preview==='draft'){
      const guards=new Set(plan.orders.filter(o=>o.guard).map(o=>o.unitId));
      for(const o of checked.orders)if(!guards.has(o.unitId))delete o.guard;
    }
    return checked;
  });
  const next=structuredClone(state);next.version++;next.lastResolution=[];next.projectileModel='volume';
  const orders = new Map(normalized.flatMap((plan) => plan.orders).map((order) => [order.unitId, order]));
  for (const unit of sortedUnits(next.units.filter(isAlive))) { unit.guard = orders.get(unit.id)!.guard === true; if (unit.guard) emit(next, { kind: 'guard', unitId: unit.id, owner: unit.owner, q: unit.q, r: unit.r, text: `${name(unit)} Guards: absorb 1 damage, resist 1 push/pull strength, recover +1 Flux.` }); }
  destinations(next, new Map([...orders.values()].filter((order) => order.move).map((order) => [order.unitId, order.move!])), 'move');
  const landings=[...orders.values()].some(o=>o.via)?new Map(next.units.map(u=>[u.id,point(u)])):undefined;
  const releasedCasts: Cast[] = [],pressed=new Set<string>();
  // Every legality check reads the same post-move, pre-effect snapshot. No new effect cancels a sealed spell.
  for (const unit of sortedUnits(next.units.filter(isAlive))) {
    const order = orders.get(unit.id)!; if (!order.cast) continue;
    const spell = battleSpell(state,unit.id,order.spellId!,order.scroll);
    if (!legalCasts(next, unit.id, undefined, spell.id,order.scroll,order.via).some((cell) => same(cell, order.cast!))) { emit(next, { kind: 'fizzle', unitId: unit.id, owner: unit.owner, spellId: spell.id, to: order.cast, text: `${name(unit)}'s ${spell.name} fizzles after a blocked landing. No Flux or cooldown spent.` }); continue; }
    const packed=usesFormation(state.tower)&&crowded(unit,next.units);
    if(packed)pressed.add(unit.id);
    const launched=packed?{...spell,selfDamage:(spell.selfDamage??0)+crowdRecoil}:spell;
    const bend=order.via?{via:order.via,...bendSource(next,unit.id,order.via,[...orders.values()],landings)}:{};
    releasedCasts.push({ caster: structuredClone(unit), spell:launched, target: order.cast, ...bend, area: spellArea(next, unit.id, spell.id, order.cast,undefined,order.scroll) });
  }
  const snapshot = structuredClone(next);
  const hits=new Map<string,SimUnit[]>();
  for(const attacker of sortedUnits(snapshot.units.filter(isAlive))){
    const target=orders.get(attacker.id)?.strike;
    if(!target)continue;
    const victim=snapshot.units.find(u=>u.id===target)!;
    if(!withinReach(snapshot,attacker,victim)){
      emit(next,{kind:'fizzle',unitId:attacker.id,owner:attacker.owner,...point(attacker),text:name(attacker)+' misses. '+name(victim)+' moved out of reach.'});
      continue;
    }
    hits.set(target,[...(hits.get(target)??[]),attacker]);
    emit(next,{kind:'strike',unitId:attacker.id,owner:attacker.owner,from:point(attacker),to:point(victim),...point(victim),text:name(attacker)+' strikes '+name(victim)+'.'});
  }
  for (const unit of next.units) {
    for (const [id, turns] of Object.entries(unit.cooldowns)) if (turns > 1) unit.cooldowns[id] = turns - 1; else delete unit.cooldowns[id];
    unit.statuses = Object.fromEntries(Object.entries(unit.statuses).filter(([, value]) => value!.turns > 1).map(([id, value]) => [id, { ...value!, turns: value!.turns - 1 }]));
  }
  const clashes=findProjectileClashes(releasedCasts.filter(cast=>cast.via||isTravellingProjectile(cast.spell,cast.caster,cast.target,snapshot.units.some(unit=>isAlive(unit)&&areAllies(snapshot,unit.owner,cast.caster.owner)&&same(unit,cast.target))))
    .map(cast=>({unitId:cast.caster.id,from:point(cast.caster),to:cast.target,via:cast.via,carried:cast.carried,element:cast.spell.element,elements:spellElements(cast.spell)})),next.cells);
  const early=new Set(clashes.filter(clash=>clash.flightFraction<=.5).flatMap(clash=>clash.participants));
  for (const cast of releasedCasts) {
    const unit = next.units.find((entry) => entry.id === cast.caster.id)!;
    const scroll=orders.get(unit.id)!.scroll;
    unit.flux -= castAvailability(snapshot, unit.id, cast.spell.id,scroll).cost;
    if(scroll)unit.spentScroll=true;
    if (cast.spell.cooldown) unit.cooldowns[cast.spell.id] = cast.spell.cooldown;
    const pickup:Pickup=cast.carried&&!early.has(unit.id)?{carried:cast.carried,...(cast.relayId?{relayId:cast.relayId}:{})}:{};
    const relay=pickup.relayId&&snapshot.units.find(u=>u.id===pickup.relayId);
    const text=cast.via?`${name(unit)} bends ${cast.spell.name} via ${relay?name(relay):formatTile(cast.via,state.boardRadius)}${pickup.carried?' · '+pickup.carried:''}.`
      :`${name(unit)} casts ${cast.spell.name}${scroll?' from a scroll':''}.`;
    emit(next, { kind: 'cast', unitId: unit.id, owner: unit.owner, spellId: cast.spell.id,...(scroll?{scroll:true as const}:{}),...(cast.via?{via:cast.via,...pickup}:{}), from: point(cast.caster), to: cast.target, q: cast.target.q, r: cast.target.r, elements: spellElements(cast.spell), text });
  }
  const intercepted=new Set(clashes.flatMap(clash=>clash.participants)),casts=releasedCasts.filter(cast=>!intercepted.has(cast.caster.id));
  // Preserve the paid Link only in earlier variable-squad climbs.
  let linkedTarget:string|undefined;
  if(!next.tower.fixed&&next.tower.mode==='coop'&&normalized[0].link){
    const allied=casts.filter(cast=>cast.caster.owner===0&&next.units.find(unit=>unit.id===cast.caster.id)!.flux>=1);
    outer:for(let a=0;a<allied.length;a++)for(let b=a+1;b<allied.length;b++){
      const first=allied[a],second=allied[b],target=snapshot.units.find(unit=>unit.owner===1&&isAlive(unit)&&same(unit,first.target));
      if(!target||!same(first.target,second.target)||first.spell.element===second.spell.element||next.tower.controllers![first.caster.id]===next.tower.controllers![second.caster.id])continue;
      linkedTarget=target.id;for(const cast of [first,second])next.units.find(unit=>unit.id===cast.caster.id)!.flux--;
      emit(next,{kind:'reaction',cause:'link',unitId:target.id,owner:target.owner,q:target.q,r:target.r,amount:1,participants:[first.caster.id,second.caster.id],elements:[first.spell.element,second.spell.element],text:`${name(first.caster)} and ${name(second.caster)} link their spells: 1 Flux each, 1 bonus damage to ${name(target)}.`});break outer;
    }
  }
  const clashFields=clashes.map(clash=>({...clash,area:interceptionFieldArea(next.cells,clash),freeze:releasedCasts.some(cast=>clash.participants.includes(cast.caster.id)&&cast.spell.freeze)}));
  for(const clash of clashes){const mixture=combinationFor(clash.elements)!;emit(next,{kind:'clash',...clash,terrain:mixture.id,text:`${clash.participants.length} spells meet in flight: ${mixture.name} spreads across ${interceptionFieldArea(next.cells,clash).length} hexes at ${formatTile(clash,state.boardRadius)}. Their original target hits are canceled.`});}
  // Public inhabitants contribute to the same batch. An announced counter at
  // their perch suppresses the pulse before any field is formed, for either team.
  const pulses=inhabitantPulses(snapshot).filter(pulse=>{
    const interrupted=casts.some(cast=>countersElementPulse(spellElements(cast.spell),cast.area,pulse)||cast.carried===pulse.counterElement&&same(cast.target,pulse.anchor));
    emit(next,{kind:'inhabitant',speciesId:pulse.id,interrupted,q:pulse.anchor.q,r:pulse.anchor.r,elements:[...pulse.elements],terrain:combinationFor(pulse.elements)!.id,text:interrupted?`${pulse.name}'s release is interrupted by ${pulse.counterElement}.`:`${pulse.name} releases ${combinationFor(pulse.elements)!.name} across ${pulse.area.length} hexes.`});
    return !interrupted;
  });
  // Natural substrate, surviving field, player casts and creatures form one set.
  // Exactly one named phenomenon resolves; no contained pair runs underneath it.
  const formedFields = new Set<string>();
  for (const cell of next.cells) {
    const arrivals = casts.filter(cast=>cast.area.some(area=>same(area,cell)));
    const clashArrivals=clashFields.filter(clash=>clash.area.some(area=>same(area,cell)));
    const creatureArrivals=pulses.filter(pulse=>pulse.area.some(area=>same(area,cell)));
    if(!arrivals.length&&!creatureArrivals.length&&!clashArrivals.length)continue;
    const previous=fieldCombination(cell),previouslyIce=isIce(cell),previouslyFlooded=isFlooded(cell);
    const formed=previewField(cell,[...arrivals.flatMap(cast=>cast.carried&&same(cast.target,cell)?[...spellElements(cast.spell),cast.carried]:spellElements(cast.spell)),...creatureArrivals.flatMap(pulse=>pulse.elements),...clashArrivals.flatMap(clash=>clash.elements)],arrivals.some(cast=>cast.spell.freeze)||clashArrivals.some(clash=>clash.freeze));
    Object.assign(cell,state.spellModel===CURRENT_SPELL_MODEL?timedField(cell,formed,castCentres(arrivals,clashArrivals)):formed);
    // Object.assign cannot remove an old icy property when a transformation thaws it.
    const combination=fieldCombination(cell)!;
    if(combination.mechanics.movement!=='ice'&&combination.id!=='water')delete cell.ice;
    if(previous?.id!==combination.id)formedFields.add(key(cell));
    if(isIce(cell)&&!previouslyIce)emit(next,{kind:'surface',q:cell.q,r:cell.r,terrain:'ice',text:`Ice forms at ${formatTile(cell,state.boardRadius)}: slide to the end. Stay on the same icy hex and lose 1 HP.`});
    else if(isFlooded(cell)&&(!previouslyFlooded||previouslyIce))emit(next,{kind:'surface',q:cell.q,r:cell.r,terrain:'water',text:`Water floods ${formatTile(cell,state.boardRadius)}: entering or leaving costs 2 effort.`});
    if(cell.reactions!.length)emit(next,{kind:'reaction',q:cell.q,r:cell.r,terrain:combination.id,elements:[...cell.elements!],text:`${combination.name} forms at ${formatTile(cell,state.boardRadius)}. ${next.tower.fixed?towerRule(combination.id):combination.shortRule}.`});
    if(next.tower.fixed&&combination.id==='magma'){
      if(cell.barrier||arrivals.some(c=>c.spell.wall))emit(next,{kind:'surface',...point(cell),terrain:'magma',text:'Magma melts the wall at '+formatTile(cell,state.boardRadius)+'.'});
      delete cell.barrier;
    }else if(arrivals.some(cast=>cast.spell.dispel))delete cell.barrier;
    else if(arrivals.some(cast=>cast.spell.wall)&&!occupant(snapshot,cell)&&!cell.well&&cell.biome!=='ruins'){cell.barrier=2;emit(next,{kind:'surface',q:cell.q,r:cell.r,terrain:'earth',text:`A cairn blocks ${formatTile(cell,state.boardRadius)} through next resolution.`});}
  }
  const cover=snapshot.tower.fixed?guardCover(snapshot.units,new Set(snapshot.units.filter(u=>u.guard).map(u=>u.id))):undefined;
  const centered=new Set<string>(),criticalDamage=new Set<string>(),criticalHealing=new Set<string>();
  const effectsOnly=new Map<string,string[]>();
  // An isolated squad can keep its footing by making contact. Determine
  // eligibility from the room, never from who remains alive this turn.
  const alone=state.tower.practice&&new Set(Object.values(state.tower.controllers??{})).size===1;
  const momentum=new Set<string>();
  const damageSources=new Map<string,ConsequenceSource[]>(),healingSources=new Map<string,ConsequenceSource[]>();
  const damages = new Map<string, number>(); const spellDamages = new Map<string, number>(); const heals = new Map<string, number>(); const gains = new Map<string, number>();
  const purged=new Set<string>();
  const incoming = new Map<string, StatusApplication[]>(); const cleansed = new Set<string>(); const wet = new Set<string>();
  const stealRequests: { source: string; victim: string; amount: number }[] = [];
  for (const unit of snapshot.units.filter(isAlive)) {
    // Cap each direct contribution after falloff. The shot still carries
    // force, statuses, the full footprint and its ingredient for combos.
    const relevant = casts.filter((cast) => cast.area.some((cell) => same(cell, unit))).map(cast=>{
      const local=spellAtCell(cast.spell,cast.target,unit);
      return {...cast,spell:pressed.has(cast.caster.id)?{...local,damage:Math.min(1,local.damage),heal:Math.min(1,local.heal),bonusDamage:0}:local};
    });
    const friendly = relevant.filter((cast) => areAllies(snapshot,cast.caster.owner,unit.owner));
    const field = getCell(next, unit.q, unit.r)!;
    const effects=towerEffects(field,fieldEffects(field),!!state.tower.fixed);
    const cleanse = effects.cleanse===true || friendly.some((cast) => cast.spell.cleanse);
    if (cleanse) cleansed.add(unit.id);
    const applications = relevant.flatMap((cast) => [
      ...(areAllies(snapshot,cast.caster.owner,unit.owner) ? cast.spell.friendly ?? [] : []),
      ...(cast.spell.harm === 'all' || !areAllies(snapshot,cast.caster.owner,unit.owner) ? cast.spell.harmful ?? [] : []),
    ]);
    applications.push(...arrivalStatuses(effects.statuses,field.terrain,getCell(snapshot,unit.q,unit.r)!.terrain,relevant,friendly));
    for (const cast of releasedCasts.filter((entry) => entry.caster.id === unit.id)) applications.push(...(cast.spell.self ?? []));
    incoming.set(unit.id, applications);
    if (unit.statuses.wet || applications.some((application) => application.id === 'wet')) wet.add(unit.id);
    const ward = shotWard(field,unit.statuses.ward?.power??0);
    if(!ward&&unit.statuses.ward&&relevant.some(c=>c.spell.damage>0))emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,...point(unit),terrain:'sandblast',text:'Sandblast bypasses '+name(unit)+'’s Ward.'});
    const harmful = relevant.filter((cast) => cast.spell.harm === 'all' || !areAllies(snapshot,cast.caster.owner,unit.owner));
    const hit=(cast:Cast)=>hitPower(cast.spell,unit);
    // Friendly fire never displaces a hostile hit. All casts already contributed to
    // terrain and statuses, and still participate in push, siphon and combo rules.
    const offensive=harmful.filter(c=>c.caster.owner!==unit.owner&&hit(c)>0);
    let damaging=harmful;
    if(limitedVolley(state)&&offensive.length>(state.tower.practice?1:2)){
      const counted=strongest(offensive,unit,c=>c.spell,c=>c.spell.id+'/'+c.caster.id,!!state.tower.practice);
      const extras=offensive.filter(c=>!counted.includes(c));
      if(extras.length)effectsOnly.set(unit.id,extras.map(c=>c.caster.id).sort());
      damaging=harmful.filter(c=>!extras.includes(c));
    }
    const crit=(id:string)=>!!state.tower.fixed&&!options.preview&&criticalHit(state,id,unit.id);
    // Keep melee's small critical chance. Spell bonuses are earned by aim.
    const combo=state.tower.fixed&&comboAt(getCell(snapshot,unit.q,unit.r)!,harmful.filter(c=>c.caster.owner!==unit.owner));
    const coverer=cover?.get(unit.id),guarded=!!unit.guard||!!coverer;
    const melee=(hits.get(unit.id)??[]).map(u=>({kind:'melee' as const,unitId:u.id,amount:STRIKE_DAMAGE+Number(crit(u.id))}));
    const ordinary = damaging.filter((cast) => !cast.spell.pierce).reduce((sum, cast) => sum + hit(cast), 0);
    const piercing = damaging.filter((cast) => cast.spell.pierce).reduce((sum, cast) => sum + hit(cast), 0);
    const total = ordinary + piercing;
    const spellDamage = mitigatedSpellDamage(field,ordinary,piercing,ward,guarded);
    spellDamages.set(unit.id, spellDamage);
    if(alone&&unit.owner===1)for(const cast of damaging)if(!cast.caster.owner&&hit(cast)>0)momentum.add(cast.caster.id);
    // Guard and Ward are volley budgets. Spells spend them first. Forest,
    // projectile cover and steam never shield a fighter at arm's length.
    const spent=mitigatedSpellDamage(field,ordinary,piercing,0,false)-spellDamage;
    const shield=Math.max(0,ward+Number(guarded)-spent);
    const rawStrike=melee.reduce((n,m)=>n+m.amount,0);
    const strikeDamage=Math.max(0,rawStrike-shield);
    if(coverer){
      const exposed=mitigatedSpellDamage(field,ordinary,piercing,ward,false);
      const left=Math.max(0,ward-(mitigatedSpellDamage(field,ordinary,piercing,0,false)-exposed));
      if(exposed+Math.max(0,rawStrike-left)>spellDamage+strikeDamage)
        emit(next,{kind:'guard',unitId:coverer.id,owner:unit.owner,from:point(coverer),to:point(unit),amount:1,text:name(coverer)+' shields '+name(unit)+' · 1 blocked'});
    }
    if(alone&&unit.owner===1)for(const strike of melee)momentum.add(strike.unitId);
    if(strikeDamage>Math.max(0,melee.length*STRIKE_DAMAGE-shield))criticalDamage.add(unit.id);
    const withoutCritical=damaging.map(cast=>({...cast.spell,damage:cast.spell.damage-Number(!pressed.has(cast.caster.id)&&cast.spell.damage>0&&focusZone(cast.spell,cast.target,unit)==='centre')}));
    if(spellDamage>volleyDamage(field,unit,withoutCritical,guarded))centered.add(unit.id);
    const burn = !cleanse && !wet.has(unit.id) ? unit.statuses.burn?.power ?? 0 : 0;
    const recoil = releasedCasts.filter((cast) => cast.caster.id === unit.id).reduce((sum, cast) => sum + (cast.spell.selfDamage ?? 0), 0);
    damages.set(unit.id, spellDamage + strikeDamage + burn + recoil + Number(linkedTarget===unit.id) + Number(!!combo));
    if ((total > 0||melee.length)&&unit.statuses.ward) {
      // Guard covers the first point. Unspent Ward survives chip damage
      // until its normal expiry. Sandblast bypasses it without consuming it.
      const current=next.units.find(entry=>entry.id===unit.id)!.statuses;
      const left=ward?Math.min(ward,Math.max(0,shield-rawStrike)):unit.statuses.ward.power;
      if(state.tower.stage&&left&&current.ward)current.ward.power=left;
      else delete current.ward;
    }
    const recovery=fieldHealing(effects,state.units.find(u=>u.id===unit.id)!,unit,unit.guard);
    const healers=friendly.filter(c=>c.spell.heal>0);
    const mending=usesFormation(state.tower)&&healers.length>1
      ?healers.sort((a,b)=>b.spell.heal-a.spell.heal||a.caster.id.localeCompare(b.caster.id)).slice(0,1):healers;
    if(mending.some(cast=>!pressed.has(cast.caster.id)&&focusZone(cast.spell,cast.target,unit)==='centre'))criticalHealing.add(unit.id);
    heals.set(unit.id, mending.reduce((sum, cast) => sum + cast.spell.heal, 0) + recovery);
    const clustered=state.tower.fixed&&field.terrain==='arcstorm'&&formedFields.has(key(field))&&snapshot.units.some(other=>isAlive(other)&&unit.owner===other.owner&&distance(unit,other)===1);
    if(clustered)emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,...point(unit),terrain:'arcstorm',text:name(unit)+' loses 1 Flux recovery beside an ally.'});
    gains.set(unit.id, friendly.reduce((sum, cast) => sum + (cast.spell.recharge ?? 0), 0)+(effects.flux??0)-Number(!!clustered));
    if(hasCombatLedger(state.spellModel)){
      damageSources.set(unit.id,[...melee,...damaging.map(cast=>({kind:'spell' as const,unitId:cast.caster.id,spellId:cast.spell.id,amount:hit(cast)})),{kind:'burn',amount:burn},...releasedCasts.filter(cast=>cast.caster.id===unit.id&&cast.spell.selfDamage).map(cast=>({kind:'recoil' as const,unitId:unit.id,spellId:cast.spell.id,amount:cast.spell.selfDamage!})),{kind:'link',amount:Number(linkedTarget===unit.id)},{kind:'combo',amount:Number(!!combo)}]);
      healingSources.set(unit.id,[...mending.map(cast=>({kind:'spell' as const,unitId:cast.caster.id,spellId:cast.spell.id,amount:cast.spell.heal})),{kind:'field',amount:recovery}]);
    }
    for (const cast of harmful) if (!areAllies(snapshot,cast.caster.owner,unit.owner)) {
      if (cast.spell.steal) stealRequests.push({ source: cast.caster.id, victim: unit.id, amount: cast.spell.steal });
    }
  }
  // Accumulate all siphons only after target mitigation is known, then apply Wither once.
  for (const cast of casts.filter((entry) => entry.spell.drain)) {
    const victims = snapshot.units.filter((unit) => isAlive(unit) && !areAllies(snapshot,unit.owner,cast.caster.owner) && cast.area.some((cell) => same(cell, unit)) && (spellDamages.get(unit.id) ?? 0) > 0 && !effectsOnly.get(unit.id)?.includes(cast.caster.id));
    heals.set(cast.caster.id, (heals.get(cast.caster.id) ?? 0) + victims.length * cast.spell.drain!);
    if(hasCombatLedger(state.spellModel))healingSources.get(cast.caster.id)?.push({kind:'drain',unitId:cast.caster.id,spellId:cast.spell.id,amount:victims.length*cast.spell.drain!});
  }
  const remainingHealingTax=new Map<string,number>();
  for(const unit of snapshot.units.filter(isAlive)){
    const flare=state.tower.fixed&&getCell(next,unit.q,unit.r)?.terrain==='solar_flare';
    const amount=heals.get(unit.id)??0,tax=(cleansed.has(unit.id)||flare?0:unit.statuses.wither?.power??0)+towerHealingTax(state);
    // A crowded cast trades health for tempo. Cap total recovery once,
    // including terrain, drain and later bonds. Guard or Strike to recover.
    const gain=Math.max(0,amount-tax);
    heals.set(unit.id,state.tower.stage&&pressed.has(unit.id)?Math.min(1,gain):gain);
    remainingHealingTax.set(unit.id,Math.max(0,tax-amount));
  }
  // Equal competing theft requests share only the Flux available after all spell costs; remainder stays.
  for (const victim of next.units.filter(isAlive)) {
    const requests = stealRequests.filter((request) => request.victim === victim.id); if (!requests.length) continue;
    const total = requests.reduce((sum, request) => sum + request.amount, 0); const available = Math.min(victim.flux, total);
    for (const request of requests) { const transfer = Math.floor(available * request.amount / total); victim.flux -= transfer; gains.set(request.source, (gains.get(request.source) ?? 0) + transfer); }
  }
  for (const unit of sortedUnits(next.units.filter(isAlive))) {
    const before = snapshot.units.find((entry) => entry.id === unit.id)!; const hurt = damages.get(unit.id) ?? 0; const heal = heals.get(unit.id) ?? 0;
    const damageDetail=hasCombatLedger(state.spellModel)?combatBreakdown(damageSources.get(unit.id)??[],hurt):undefined;
    if(damageDetail&&effectsOnly.has(unit.id))damageDetail.effectsOnly=effectsOnly.get(unit.id);
    const healingDetail=hasCombatLedger(state.spellModel)?combatBreakdown(healingSources.get(unit.id)??[],heal):undefined;
    unit.hp = Math.max(0, Math.min(unit.maxHp, unit.hp + heal - hurt));
    if (hurt||damageDetail?.sources.length) emit(next, { kind: 'damage',...(damageDetail?{breakdown:damageDetail}:{}), unitId: unit.id, owner: unit.owner, q: unit.q, r: unit.r, amount: hurt, ...(criticalDamage.has(unit.id)||!state.tower.fixed&&centered.has(unit.id)?{critical:true as const}:{}),...(state.tower.fixed&&centered.has(unit.id)?{centered:true as const}:{}), text: `${name(unit)} takes ${hurt} damage${damageDetail?.sources.some(s=>s.kind==='combo')?' · Combo +1':''}${criticalDamage.has(unit.id)?' · Critical hit!':'.'}` });
    const source=healingDetail?.sources.some(s=>s.kind==='field')?getCell(next,unit.q,unit.r)!.terrain:undefined;
    if (heal||healingDetail?.sources.length) emit(next, { kind: 'heal',...(source?{terrain:source}:{}),...(healingDetail?{breakdown:healingDetail}:{}), unitId: unit.id, owner: unit.owner, q: unit.q, r: unit.r, amount: heal, ...(heal>0&&criticalHealing.has(unit.id)?state.tower.fixed?{centered:true as const}:{critical:true as const}:{}), text: `${name(unit)} receives ${heal} healing${source?' · '+recoveryName(source):''}.` });
    if (cleansed.has(unit.id)) for (const id of AILMENTS) delete unit.statuses[id];
    const applications = incoming.get(unit.id) ?? [];
    const freshClarity = applications.some((application) => application.id === 'clarity');
    for (const application of applications) {
      if (CONTROL.includes(application.id) && (before.statuses.resolve || before.statuses.clarity || freshClarity || cleansed.has(unit.id))) continue;
      if (AILMENTS.includes(application.id) && cleansed.has(unit.id) && !(application.id === 'burn' && casts.some((cast) => areAllies(snapshot,cast.caster.owner,unit.owner) && cast.spell.id === 'cauterize' && cast.area.some((cell) => same(cell, unit))))) continue;
      if (application.id === 'burn' && wet.has(unit.id)) continue;
      mergeStatus(unit.statuses, application);
      if (CONTROL.includes(application.id)) mergeStatus(unit.statuses, { id: 'resolve', turns: 2, power: 1 });
    }
    if(state.tower.fixed&&getCell(next,unit.q,unit.r)?.terrain==='solar_flare'){
      purged.add(unit.id);
      if(unit.statuses.wither||before.statuses.wither)emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,...point(unit),terrain:'solar_flare',text:'Solar Flare clears Wither on '+name(unit)+'.'});
      delete unit.statuses.wither;
    }
    if (wet.has(unit.id)) delete unit.statuses.burn;
    for (const id of Object.keys(unit.statuses) as StatusId[]) if ((incoming.get(unit.id) ?? []).some((application) => application.id === id)) emit(next, { kind: 'surface', unitId: unit.id, owner: unit.owner, q: unit.q, r: unit.r, status: id, text: `${name(unit)} gains ${STATUS_DEFINITIONS.find((definition) => definition.id === id)!.name} for ${unit.statuses[id]!.turns} round${unit.statuses[id]!.turns===1?'':'s'}.` });
  }
  if(alone)for(const unit of sortedUnits(next.units.filter(isAlive))){
    if(!momentum.has(unit.id)||unit.statuses.ward)continue;
    unit.statuses.ward={turns:1,power:1};
    emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,...point(unit),status:'ward',text:name(unit)+' lands a hit · 1 Ward next turn.'});
  }
  sortedUnits(next.units).forEach((unit) => defeat(next, unit, state));
  // Vectors are summed from the common spell snapshot, then resolved one step at a time.
  const vectors = new Map<string, Point>();
  const displaced=new Set<string>(),impacts=new Set<string>();
  for (const unit of next.units.filter(isAlive)) {
    const old = snapshot.units.find((entry) => entry.id === unit.id)!;
    if (old.statuses.anchored) continue;
    const vector = casts.filter((cast) => cast.spell.push && cast.area.some((cell) => same(cell, old))).reduce((sum, cast) => addForce(sum,spellForce(old,cast.caster,cast.spell,cast.target)), { q: 0, r: 0 });
    if(displacementSteps(vector,old.guard)){
      if(state.tower.fixed&&holdsFast(getCell(next,old.q,old.r)))emit(next,{kind:'surface',unitId:old.id,owner:old.owner,...point(old),terrain:'quagmire',text:'Quagmire holds '+name(old)+' in place.'});
      else vectors.set(unit.id,vector);
    }
  }
  for (let step = 0; step < 2; step++) {
    const requests = new Map<string, Point>();
    const cells = new Map(next.cells.map((cell) => [key(cell), cell]));
    for (const [id, vector] of vectors) {
      const old=snapshot.units.find(unit=>unit.id===id)!;
      if(displacementSteps(vector,old.guard,Boolean(old.statuses.anchored))<=step)continue;
      const direction=displacementDirection(vector);
      if(!direction)continue;
      const unit = next.units.find((entry) => entry.id === id)!;
      const target = slideStep(unit, direction, cells).at(-1) ?? { q: unit.q + direction.q, r: unit.r + direction.r };
      const targetCell=getCell(next,target.q,target.r);
      if(targetCell){
        requests.set(id,point(target));
        if(isCellSolid(targetCell))impacts.add(id);
      }
    }
    const before = new Map(next.units.map((unit) => [unit.id, point(unit)])); destinations(next, requests, 'push');
    for (const id of requests.keys()) {
      if(same(next.units.find(unit=>unit.id===id)!,before.get(id)!))vectors.delete(id);
      else displaced.add(id);
    }
  }
  // Contact after forced movement is a second, bounded status opportunity.
  // Spell-phase healing, Flux and mitigation remain at the exchange position.
  // No contact creates another spell, force or field, so reactions cannot recurse.
  for(const unit of sortedUnits(next.units.filter(isAlive))){
    const before=snapshot.units.find(candidate=>candidate.id===unit.id)!;
    const applyContact=(application:StatusApplication)=>{
      if(CONTROL.includes(application.id)&&(before.statuses.resolve||before.statuses.clarity||unit.statuses.resolve||unit.statuses.clarity||cleansed.has(unit.id)))return;
      if(AILMENTS.includes(application.id)&&cleansed.has(unit.id))return;
      if(application.id==='burn'&&(wet.has(unit.id)||unit.statuses.wet))return;
      const previous=unit.statuses[application.id];
      mergeStatus(unit.statuses,application);
      if(CONTROL.includes(application.id))mergeStatus(unit.statuses,{id:'resolve',turns:2,power:1});
      if(application.id==='wet'){wet.add(unit.id);delete unit.statuses.burn;}
      const current=unit.statuses[application.id]!;
      if(!previous||current.turns!==previous.turns||current.power!==previous.power)emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,status:application.id,text:`${name(unit)} gains ${STATUS_DEFINITIONS.find(definition=>definition.id===application.id)!.name} for ${current.turns} round${current.turns===1?'':'s'}.`});
    };
    if(displaced.has(unit.id)){
      const landing=getCell(next,unit.q,unit.r)!;
      const effects=towerEffects(landing,fieldEffects(landing),!!state.tower.fixed);
      if(state.tower.fixed&&landing.terrain==='solar_flare')delete unit.statuses.wither;
      if(effects.cleanse){
        const removed=AILMENTS.some(id=>unit.statuses[id]);
        cleansed.add(unit.id);for(const id of AILMENTS)delete unit.statuses[id];
        if(removed)emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,text:`${name(unit)} sheds ailments on landing.`});
      }
      // Immediate Clarity protects against all contact control, irrespective of descriptor order.
      for(const application of effects.statuses??[])if(application.id==='clarity')applyContact(application);
      for(const application of effects.statuses??[])if(application.id!=='clarity')applyContact(application);
    }
    if(impacts.has(unit.id)){
      unit.hp=Math.max(0,unit.hp-1);
      emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,amount:1,terrain:'earth',text:`${name(unit)} strikes solid terrain for 1 damage (environmental cap).`});
      applyContact({id:'concussed',turns:1,power:1});
    }
  }
  sortedUnits(next.units).forEach(unit=>defeat(next,unit,state));
  for (const unit of sortedUnits(next.units.filter(isAlive))) {
    const cell = getCell(next, unit.q, unit.r)!;
    const effects=towerEffects(cell,fieldEffects(cell),!!state.tower.fixed),old=state.units.find(previous=>previous.id===unit.id)!;
    const hurt=hazardHits(effects,old,unit,formedFields.has(key(cell)),!!getCell(state,unit.q,unit.r)?.ice,
      cleansed.has(unit.id)||purged.has(unit.id));
    if(hurt&&!impacts.has(unit.id)){
      const combination=fieldCombination(cell)!;
      unit.hp=Math.max(0,unit.hp-1);emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,amount:1,terrain:cell.ice&&combination.id==='water'?'ice':combination.id,text:`${hazardName(effects,combination.name,old,unit)} hurts ${name(unit)} for 1 (environmental cap).`});
    }
  }
  sortedUnits(next.units).forEach((unit) => defeat(next, unit, state));
  // All spells, healing, force and ordinary hazards finish before the border is checked.
  // Both living bond sources must be close to this recipient. Clustering earns
  // support but exposes the company to broad spells; fallen sources grant none.
  for(const unit of sortedUnits(next.units.filter(isAlive))){
    const sources=next.units.filter(source=>isAlive(source)&&areAllies(next,source.owner,unit.owner)&&source.kind==='creature'&&source.creatureId&&distance(source,unit)<=CREATURE_BOND_RADIUS);
    const effects=teamPerkEffects(sources.map(source=>source.creatureId!));if(!effects.perkIds.length)continue;
    const label=effects.perkIds.map(id=>CREATURE_PERKS.find(perk=>perk.id===id)!.name).join(' + ');
    // Wither taxes aggregate recovery once, even though bonds happen after ordinary deaths.
    const roomForHealing=state.tower.stage&&pressed.has(unit.id)?1-(heals.get(unit.id)??0):unit.maxHp;
    const healing=Math.min(roomForHealing,unit.maxHp-unit.hp,Math.max(0,effects.heal-(remainingHealingTax.get(unit.id)??0)));
    if(healing){unit.hp+=healing;emit(next,{kind:'heal',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,amount:healing,text:`${label}: ${name(unit)} recovers ${healing} health.`});}
    if(effects.flux){const gain=Math.min(effects.flux,unit.maxFlux-unit.flux);unit.flux+=gain;if(gain)emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,text:`${label}: ${name(unit)} recovers ${gain} Flux.`});}
    for(const [id,enabled] of [['ward',effects.ward],['haste',effects.haste],['clarity',effects.clarity]] as const)if(enabled){mergeStatus(unit.statuses,{id,turns:1,power:1});emit(next,{kind:'surface',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,status:id,text:`${label}: ${name(unit)} gains ${id} for the next exchange.`});}
  }
  // Collapse is one simultaneous unmitigated batch at final positions, not another field.
  // The last safe area is the unwallable centre hex. Unique occupancy and 8 maximum HP
  // prove that its final 8-damage outer band leaves at most one champion alive.
  for(const unit of sortedUnits(next.units.filter(isAlive))){
    const harm=collapseDamageAt(state,unit);if(!harm)continue;
    unit.hp=Math.max(0,unit.hp-harm);
    emit(next,{kind:'damage',cause:'collapse',unitId:unit.id,owner:unit.owner,q:unit.q,r:unit.r,amount:harm,text:`Collapse strikes ${name(unit)} for ${harm} damage outside the safe boundary. Guard and Ward cannot block it.`});
  }
  sortedUnits(next.units).forEach(unit=>defeat(next,unit,state));
  // Springs are optional tactical resources, never an alternate victory track.
  const twilight=new Set(next.units.filter(u=>next.tower.fixed&&isAlive(u)&&getCell(next,u.q,u.r)?.terrain==='penumbra').map(u=>u.id));
  const springGains=new Map(next.units.filter(isAlive).map(unit=>{
    const cell=getCell(next,unit.q,unit.r)!;
    return [unit.id,cell.well?1+(fieldEffects(cell).wellBonus??0):0] as const;
  }));
  for (const cell of next.cells) {
    if (cell.ttl !== undefined && --cell.ttl <= 0) { cell.terrain = baseTerrainAt(cell.q, cell.r, next.mapId); delete cell.ttl; delete cell.elements; delete cell.reactions; delete cell.ice; }
    if (cell.barrier !== undefined && --cell.barrier <= 0) delete cell.barrier;
  }
  for (const unit of next.units.filter(isAlive)) unit.flux = Math.min(unit.maxFlux, unit.flux + 2 + (unit.guard ? 1 : 0) + (gains.get(unit.id) ?? 0) + (springGains.get(unit.id) ?? 0));
  // Pay for committed attempts even on a bounce or interruption. A draft
  // never spends stamina. Every surviving fighter recovers exactly once.
  for(const u of next.units){
    const original=state.units.find(a=>a.id===u.id)!;
    const cost=orderAP(state,original,orders.get(u.id));
    u.stamina=isAlive(u)?staminaNext(original,cost):0;
    if(twilight.has(u.id)&&u.stamina<staminaProfile(u).max){
      u.stamina++;
      emit(next,{kind:'surface',unitId:u.id,owner:u.owner,...point(u),terrain:'penumbra',text:name(u)+' recovers 1 extra AP in Penumbra.'});
    }
    delete u.scouted;delete u.scoutMode;
  }
  next.winner=eliminationWinner(next.units,next.round,next.teams);
  if(next.winner!==null)next.log.push(next.winner==='draw'?'Every remaining company falls in the same exchange. The battle is a draw.':`${next.mode==='teams'?'Team':'Player'} ${next.winner+1} wins.`);
  else next.round++;
  next.log = next.log.slice(-150); return next;
}

export function previewPlan(state: SimState, player: Player, input: TeamPlan): string[] {
  const plan = validatePlan(state, player, input);state=prepareTeam(state,player,plan); const lines: string[] = [];
  const {shots,clashes}=plannedShots(state,plan),intercepted=new Set(clashes.flatMap(clash=>clash.participants));
  for(const clash of clashes)lines.push(`In-flight meeting at ${formatTile(clash,state.boardRadius)}: ${clash.participants.map(id=>name(state.units.find(unit=>unit.id===id)!)).join(' + ')} form ${combinationFor(clash.elements)!.name} across ${interceptionFieldArea(state.cells,clash).length} hexes. Their original target effects are replaced; hidden enemy spells can change this.`);
  for (const order of plan.orders) {
    const unit = state.units.find((entry) => entry.id === order.unitId)!;
    const shot=shots.find(s=>s.unitId===unit.id);
    lines.push(`${name(unit)}: ${order.move ? `move ${formatTile(order.move,state.boardRadius)} (${movementEffort(state, unit.id, order.move)} effort)` : 'hold'}; ${order.cast ? `${getSpell(order.spellId!).name} at ${formatTile(order.cast,state.boardRadius)} (${castAvailability(state, unit.id, order.spellId!,order.scroll).cost} Flux)` : order.strike?'Strike · 2 damage if adjacent':'Guard and recover +1 Flux'}.`);
    if(order.cast&&!shot)lines.push(`${name(unit)}: blocked landing. Cast fizzles.`);
    if (order.cast&&shot) {
      const {spell,area}=shot;
      if(shot.via)lines.push(`Bend via ${formatTile(shot.via,state.boardRadius)} (+1 AP)${shot.carried&&!clashes.some(c=>c.flightFraction<=.5&&c.participants.includes(shot.unitId))?' · '+shot.carried:''}.`);
      if (!intercepted.has(unit.id)&&spell.damage && spell.harm === 'all' && plan.orders.some((ally) => area.some((cell) => same(cell, ally.move ?? state.units.find((entry) => entry.id === ally.unitId)!)))) lines.push(`${spell.name}: friendly fire risk inside its ${area.length}-hex footprint.`);
      if (order.move && !legalCasts(state, unit.id, undefined, spell.id,order.scroll,order.via).some((cell) => same(cell, order.cast!))) lines.push(`${spell.name} depends on the landing: a collision can make it fizzle without spending Flux.`);
    }
  }
  for (const cell of state.cells) {
    const incoming = [...shots.filter(s=>!intercepted.has(s.unitId)&&s.area.some(p=>same(p,cell))).flatMap(s=>s.carried&&same(s.to,cell)?[...s.elements,s.carried]:s.elements),...clashes.filter(clash=>interceptionFieldArea([cell],clash).length).flatMap(clash=>clash.elements)];
    if (!incoming.length) continue; const reactions = reactionsFor([...cellElements(cell), ...incoming]);
    if (reactions.length) lines.push(`${formatTile(cell,state.boardRadius)}: ${reactions.map((id) => combinationById(id)!.name).join('')}. The complete mixture is one field; hidden enemy spells can change it.`);
  }
  const zone=endgameForecast(state);
  if(towerHealingTax(state))lines.push(`Overtime: total healing per fighter is reduced by ${towerHealingTax(state)} this exchange (minimum 0). This affects both teams, including terrain and creature bonds.`);
  if(zone.phase!=='calm')lines.push(zone.damage?`Outside radius ${zone.safeRadius}: ${zone.damage} Collapse damage after all movement, spells and displacement. Guard and Ward do not block it.`:`The outer boundary closes in ${zone.firstClosureRound-state.round} rounds. Move inside radius ${zone.nextSafeRadius} before then.`);
  lines.push('Aim is fixed to ground. New statuses affect next planning; incoming enemy plans remain hidden.');
  return lines;
}

/** Own sealed trajectories only; this never reads another team's hidden orders. */
function plannedShots(state:SimState,plan:TeamPlan,includeArea=true){
  // Training can include an already revealed rival volley. Otherwise
  // movement only sees allies, never assumes a hidden enemy will stay.
  const known=state.units.filter(u=>plan.orders.some(o=>o.unitId===u.id));
  const positions=alliedLandings(state,known.every(u=>u.owner===known[0].owner)?known[0]:undefined,plan.orders);
  const shots=plan.orders.flatMap(order=>{
    if(!order.cast||!order.spellId)return [];
    const unit=state.units.find(unit=>unit.id===order.unitId);if(!unit||!isAlive(unit))return [];
    const from=positions.get(unit.id);if(!from)return [];
    if(order.move&&!same(from,order.move)&&castIssue(state,unit,order.spellId,!!order.scroll,from,order.cast,order.via))return [];
    const spell=battleSpell(state,unit.id,order.spellId,order.scroll);
    const area=includeArea?spellArea(state,unit.id,spell.id,order.cast,from,order.scroll):[];
    const pickup=order.via?bendSource(state,unit.id,order.via,plan.orders,positions):{};
    return [{unitId:unit.id,owner:unit.owner,from,to:order.cast,via:order.via,...pickup,element:spell.element,elements:spellElements(spell),spell,area}];
  });
  const projectiles=shots.filter(s=>s.via||isTravellingProjectile(s.spell,s.from,s.to,state.units.some(u=>isAlive(u)&&areAllies(state,s.owner,u.owner)&&same(positions.get(u.id)??u,s.to))));
  return {shots,clashes:findProjectileClashes(projectiles,state.cells)};
}
export function plannedProjectileClashes(state:SimState,plan:TeamPlan):ProjectileClash[] {
  return plannedShots(state,plan,false).clashes;
}

/** A bounded positional estimate, using the same exact field descriptor as combat. */
export function fieldValue(cell:SimCell,unit:SimUnit,origin:Point=unit,previous?:SimCell,includeHealing=true,healingTax=0):number {
  const effects=towerEffects(cell,fieldEffects(cell));
  let score=(includeHealing?effectiveHealing(unit,Math.max(0,fieldHealing(effects,{...origin,statuses:unit.statuses},cell)-healingTax),Boolean(effects.cleanse))*2:0)+(effects.flux??0)*.7+(effects.cover??0)*.6;
  if(effects.damageScale)score+=.6;
  if(effects.cleanse)score+=AILMENTS.filter(id=>unit.statuses[id]).length*1.5;
  if(effects.movement==='current')score+=.3;
  if(effects.movement==='rough'||effects.movement==='flood')score-=.3;
  if(cell.well)score+=Math.min(unit.maxFlux-unit.flux,effects.wellBonus??0)*.6;
  for(const status of effects.statuses??[]){
    if(CONTROL.includes(status.id)&&!unit.statuses.resolve&&!unit.statuses.clarity&&!effects.cleanse)score-=1.4;
    if(status.id==='burn'&&!unit.statuses.wet&&!effects.cleanse)score-=1.5;
    if(status.id==='wither'&&!effects.cleanse)score-=.4;
    if(status.id==='ward')score+=(status.power??1)*.5;
    if(status.id==='wet'&&unit.statuses.burn&&!unit.statuses.wet)score+=1.5;
    if(status.id==='haste'||status.id==='clarity'||status.id==='anchored')score+=.4;
  }
  const hazard=hazardHits(effects,{q:origin.q,r:origin.r,statuses:unit.statuses},cell,
    fieldCombination(previous??cell)?.id!==fieldCombination(cell)?.id,!!(previous??cell).ice);
  if(hazard)score-=unit.hp<=1?100:3;
  return score;
}
/** Bounded public-state bot. It never receives the opponent's sealed plan. */
// The first two floors teach timing. A rival stays put and telegraphs the
// current target. The recovery turn gives a clear opening for a return shot.
export function towerOpeningIntent(state:SimState):TeamPlan{
 const allies=state.units.filter(u=>u.owner===0&&isAlive(u));
 const enemies=state.units.filter(u=>u.owner===1&&isAlive(u));
 const orders:Order[]=enemies.map((u,i)=>{
  const guard:Order={unitId:u.id,guard:true};
  // The second duel opens with the answerable shot. A coordinated party
  // otherwise often leaves both duels without seeing a single incoming cast.
  // Short, single-hex attacks still need the approach turn.
  const volley=state.tower.fixed&&state.tower.training===2&&battleSpell(state,u.id,u.loadout[0]).shape==='burst';
  const beat=state.round+(volley?1:0);
  if(!allies.length||!state.tower.training||beat%2===1)return guard;
  const target=state.tower.fixed?allies[(Math.floor(beat/2)-1+i)%allies.length]:allies.find(a=>a.id.includes(':')&&a.id.split(':')[0]===u.id.split(':')[0])??allies[i%allies.length];
  const options=availableUnitSpellIds(state,u.id);
  if(options.length>1&&beat%4===(volley?2:0))options.reverse();
  for(const id of options){
   const spell=battleSpell(state,u.id,id);
   if(!spell.damage||!castAvailability(state,u.id,id).available)continue;
   const cell=legalCasts(state,u.id,undefined,id).sort((a,b)=>distance(a,target)-distance(b,target))[0];
   if(cell&&spellArea(state,u.id,id,cell).some(c=>same(c,target)))return {unitId:u.id,spellId:id,cast:point(cell)};
  }
  return guard;
 });
 return {orders};
}
// Compare the actual fields under the intended victim, including the other
// shots in this volley. Keep the chosen destination, and never deliberately
// cross an ally's shot for a small improvement in field value.
function chooseFieldBend(game:SimState,orders:Order[]){
 const shots=orders.flatMap(order=>{
  const {cast,spellId}=order;
  const unit=game.units.find(u=>u.id===order.unitId);
  if(!unit||!cast||!spellId||order.scroll)return [];
  const spell=battleSpell(game,unit.id,spellId);
  return [{unit,order,spell,cast,area:spellArea(game,unit.id,spellId,cast,order.move)}];
 });
 if(!shots.length)return;
 const tax=towerHealingTax(game);
 let best:{order:Order;via:Point;gain:number}|undefined;
 for(const {order,cast,unit,spell} of shots){
  if(!bendEligible(game.tower,spell)||orderAP(game,unit,order)+BEND_AP>staminaLeft(unit))continue;
  const target=game.units.find(u=>isAlive(u)&&!areAllies(game,u.owner,unit.owner)&&same(u,cast));
  const tile=getCell(game,cast.q,cast.r);
  if(!target||!tile)continue;
  const arrivals=shots.filter(s=>s.area.some(p=>same(p,cast))).flatMap(s=>spellElements(s.spell));
  const straight=previewField(tile,arrivals,!!spell.freeze);
  const utility=(field:SimCell)=>fieldValue(field,target,target,tile,true,tax);
  const baseline=utility(straight);
  const positions=alliedLandings(game,unit,orders);
  const seen=new Set<Element>();
  for(const via of bendPoints(game,unit.id,order.move,spell.id)){
   const {carried}=bendSource(game,unit.id,via,orders,positions);
   if(!carried||seen.has(carried)||straight.elements?.includes(carried))continue;
   if(castIssue(game,unit,spell.id,false,order.move,cast,via))continue;
   const mixed=previewField(tile,[...arrivals,carried],!!spell.freeze);
   const gain=baseline-utility(mixed);
   if(gain<1||gain<=(best?.gain??0)){seen.add(carried);continue}
   if(shots.length>1&&plannedProjectileClashes(game,{orders:orders.map(o=>o===order?{...o,via}:o)})
     .some(hit=>hit.participants.includes(unit.id)))continue;
   best={order,via,gain};seen.add(carried);
  }
 }
 if(best)best.order.via=best.via;
}

/** A short horizon holds the pilot constant for comparisons. The live
 * opponent sees the full public field clock. */
export function chooseAIPlan(state: SimState, player: Player, horizon:'impact'|'field'='field'): TeamPlan {
  // Solo reconstructs the enemy plan from the board at round start, before any AP purchases.
  if(player===1&&state.units.some(u=>u.scouted))state={...state,units:state.units.map(u=>{
    if(!u.scouted)return u;
    const copy={...u,stamina:staminaLeft(u)+scoutCost(u.scoutMode)};
    delete copy.scouted;delete copy.scoutMode;return copy;
  })};
  if(player===1&&state.tower?.training&&state.winner===null)return towerOpeningIntent(state);
  const openingGuard=player===1?publicGuard(state):undefined;
  const tax=towerHealingTax(state);
  const readsClock=horizon==='field'&&state.spellModel===CURRENT_SPELL_MODEL;
  const future=(cell:SimCell,unit:SimUnit)=>!readsClock||!cell.ttl||cell.ttl<=1?0:
    stayingValue(cell,towerEffects(cell,fieldEffects(cell)),unit,towerHealingTax({round:state.round+1,pace:state.pace}));
  const scoreField=(cell:SimCell,unit:SimUnit,origin:Point=unit,previous?:SimCell,includeHealing=true)=>
    fieldValue(cell,unit,origin,previous,includeHealing,tax)+future(cell,unit);
  const scoreHealing=(unit:SimUnit,amount:number,cleanse=false)=>effectiveHealing(unit,Math.max(0,amount-tax),cleanse);
  if (state.rulesVersion !== RULES_VERSION || state.winner !== null) return { orders: [] };
  const original=state;
  const joint=hasCombatLedger(state.spellModel),landingScores=new Map<string,ScoredLanding<SimCell>[]>();
  const geometry=planningGeometry(state.cells,state.units,(unit,id)=>profileSpell(effectiveSpell(unit.championId,id,unit.affinities),state.spellModel),(id,spell,target,from)=>spellArea(state,id,spell,target,from),(id,spell,from)=>legalCasts(state,id,from,spell));
  const aiSpell=geometry.spell;
  const aiClashes=(plan:TeamPlan):ProjectileClash[]=>{
    if(!joint)return plannedProjectileClashes(state,plan);
    const projectiles:Projectile[]=plan.orders.flatMap(order=>{
      if(!order.cast||!order.spellId)return [];const actor=state.units.find(unit=>unit.id===order.unitId);if(!actor||!isAlive(actor))return [];
      const spell=aiSpell(actor,order.spellId),from=order.move??actor;
      const friendlyTarget=state.units.some(ally=>isAlive(ally)&&areAllies(state,ally.owner,actor.owner)&&same(plan.orders.find(planned=>planned.unitId===ally.id)?.move??ally,order.cast!));
      return isTravellingProjectile(spell,from,order.cast,friendlyTarget)?[{unitId:actor.id,from:point(from),to:order.cast,element:spell.element,elements:spellElements(spell)}]:[];
    });return findProjectileClashes(projectiles,state.cells);
  };
  const aiArea=(id:string,spell:string,target:Point,from?:Point)=>joint?geometry.area(id,spell,target,from):spellArea(state,id,spell,target,from);
  const aiAims=(id:string,from?:Point,spell?:string)=>joint?geometry.aims(id,spell??state.units.find(unit=>unit.id===id)!.loadout[0],from):legalCasts(state,id,from,spell);
  const sightCells=new Map(state.cells.map(cell=>[key(cell),cell])),sightCache=new Map<string,boolean>();
  const aiSight=(from:SimCell,target:SimCell)=>{const id=key(from)+':'+key(target);let result=sightCache.get(id);if(result===undefined){result=clearSight(state,from,target,sightCells);sightCache.set(id,result);}return result;};
  const own = sortedUnits(state.units.filter((unit) => unit.owner === player && isAlive(unit))); const enemies = sortedUnits(state.units.filter((unit) => !areAllies(state,unit.owner,player) && isAlive(unit)));
  if(!own.length||!enemies.length)return {orders:[]};
  const focused=limitedVolley(state),mix=!!state.tower.practice;
  const tactical=joint&&!state.tower.training&&(!state.tower.fixed||player===1);
  // Compare integer outcomes after mitigation, in each Guard scenario. A
  // second caster can finish a survivor or switch targets. Damage below
  // zero and control of a defeated opponent have no tactical value.
  const volleyGain=(hp:number,before:number,after:number)=>tactical
    ?(Math.min(hp,after)-Math.min(hp,before))*3+(Number(after>=hp)-Number(before>=hp))*5
    :(after-before)*3+(before<hp&&after>=hp?5:0);
  // Evaluate the recovery that lands WITH the volley, even at full health.
  // Read only planning marks and the Guard branch currently being priced.
  const netHit=(hpLoss:number,cell:SimCell,from:SimUnit,guard:boolean)=>{
    if(!readsClock)return hpLoss;
    const fx=fieldEffects(cell);
    const heal=fieldHealing(fx,from,cell,guard);
    if(!heal)return hpLoss;
    const wither=fx.cleanse?0:from.statuses.wither?.power??0;
    return Math.max(from.hp-from.maxHp,hpLoss-Math.max(0,heal-tax-wither));
  };
  const publicDamageThreats=joint?enemies.flatMap(enemy=>availableUnitSpellIds(state,enemy.id).filter(id=>castAvailability(state,enemy.id,id).available).map(id=>({enemy,spell:aiSpell(enemy,id)})).filter(entry=>entry.spell.damage>0)):[];
  // A ready spell makes both casting and Guard public possibilities. Assuming
  // every rival Guards forever makes chip damage into healers look worthless.
  // These weights read only current resources, equipped spells and cooldowns;
  // last round's Guard flag and the sealed rival plan are never consulted.
  const enemyReadySpells=new Map(enemies.map(enemy=>[enemy.id,availableUnitSpellIds(state,enemy.id).filter(id=>castAvailability(state,enemy.id,id).available)]));
  const enemyGuardWeight=new Map(enemies.map(enemy=>[enemy.id,enemyReadySpells.get(enemy.id)!.length ? 0.35 : 1]));
  // A different element can cash in a prepared tile immediately, even
  // on its final turn. Only consider visible, affordable lines of fire.
  const exposed=(cell:SimCell)=>readsClock&&!!cell.ttl&&!!cell.elements?.length&&publicDamageThreats.some(({enemy,spell})=>{
    if(cell.elements!.includes(spell.element)||spell.shape==='ring'||!spell.range)return false;
    const origin=sightCells.get(key(enemy))!;
    return distance(cell,enemy)<=resolvedSpellRange(enemy,spell,origin,cell)
      &&(!['sweep','wall'].includes(spell.shape)||aimDirection(enemy,cell)>=0)&&aiSight(origin,cell);
  });
  // A line covered by four different casters is riskier than four spells
  // on one staff. Price the *extra* firing lanes, never a hidden order.
  // Leave room to attack and stop yielding ground as the arena closes.
  const sightLines=new Map<string,number>();
  const crossfire=(cell:SimCell)=>{
    if(!tactical||enemies.length<4||zone.phase==='closing')return 0;
    const id=key(cell),cached=sightLines.get(id);
    if(cached!==undefined)return cached;
    const shooters=new Set<string>();
    for(const {enemy,spell} of publicDamageThreats){
      if(shooters.has(enemy.id)||!spell.range||spell.shape==='ring')continue;
      const origin=sightCells.get(key(enemy))!;
      if(distance(cell,enemy)>resolvedSpellRange(enemy,spell,origin,cell))continue;
      if((spell.shape==='wall'||spell.shape==='sweep')&&aimDirection(enemy,cell)<0)continue;
      if(aiSight(origin,cell))shooters.add(enemy.id);
    }
    const cost=Math.min(6,Math.max(0,shooters.size-1)*1.8)*(zone.phase==='calm'?1:.45);
    sightLines.set(id,cost);
    return cost;
  };
  const publicPulses=inhabitantPulses(state);
  const forecast=new Map(state.cells.map(cell=>[key(cell),previewField(cell,publicPulses.filter(pulse=>pulse.area.some(point=>same(point,cell))).flatMap(pulse=>pulse.elements))]));
  type LandingForecast={cell:SimCell;weight:number};
  const forecastCache=new Map<string,Map<string,LandingForecast[]>>();
  // A bounded estimate from public movement, current ready spells, terrain and
  // allied positions. It never reads sealed rival orders or treats a forecast
  // as certainty. The current hex always keeps a meaningful share of the weight.
  const forecastEnemyLandings=(allies:SimUnit[])=>{
    const signature=[...allies].sort((a,b)=>a.id.localeCompare(b.id)).map(ally=>`${ally.id}:${key(ally)}`).join('|');
    const cached=forecastCache.get(signature);if(cached)return cached;
    const forecasts=new Map<string,LandingForecast[]>();
    for(const enemy of enemies){
      const start=getCell(state,enemy.q,enemy.r)!;
      const attacks=(enemyReadySpells.get(enemy.id)??[]).map(id=>aiSpell(enemy,id)).filter(spell=>spell.damage>0||spell.push||spell.harmful?.length);
      const desiredRange=attacks.length?Math.max(1,Math.min(3,Math.max(...attacks.map(spell=>spell.range)))):2;
      const value=(cell:SimCell)=>{
        const nearest=Math.min(...allies.map(ally=>distance(cell,ally)));
        const proximity=nearest>desiredRange?-(nearest-desiredRange)*2.2:-(desiredRange-nearest)*.4;
        const attackLane=attacks.some(spell=>allies.some(ally=>{
          const target=getCell(state,ally.q,ally.r)!;
          return spell.range>0&&distance(cell,target)<=resolvedSpellRange(enemy,spell,cell,target)+spell.radius
            &&((spell.shape!=='sweep'&&spell.shape!=='wall')||aimDirection(cell,target)>=0)&&aiSight(cell,target);
        }));
        return proximity+(attackLane?4:0)+endgamePositionValue(state,cell,enemy.hp)+cell.height*.2+scoreField(forecast.get(key(cell))!,enemy,enemy,cell)*.2;
      };
      const stayScore=value(start),moves=legalMoves(state,enemy.id).filter(cell=>!state.units.some(other=>other.id!==enemy.id&&isAlive(other)&&same(other,cell))).map(cell=>({cell,score:value(cell)}));
      if(!moves.length){forecasts.set(enemy.id,[{cell:start,weight:1}]);continue;}
      const best=Math.max(...moves.map(candidate=>candidate.score));
      if(best<stayScore-.8){forecasts.set(enemy.id,[{cell:start,weight:1}]);continue;}
      const plausible=moves.filter(candidate=>candidate.score>=best-2.5);
      const candidates=state.tower.fixed?plausible.sort((a,b)=>b.score-a.score).slice(0,4):plausible,weights=candidates.map(candidate=>Math.exp(candidate.score-best)),total=weights.reduce((sum,weight)=>sum+weight,0);
      const moveWeight=best>stayScore+.75 ? .62 : .4;
      forecasts.set(enemy.id,[{cell:start,weight:1-moveWeight},...candidates.map((candidate,index)=>({cell:candidate.cell,weight:moveWeight*weights[index]/total}))]);
    }
    forecastCache.set(signature,forecasts);return forecasts;
  };
  // Reachability is public information, not a prediction of the sealed enemy plan.
  const contested = new Set(enemies.flatMap((enemy) => legalMoves(state, enemy.id).map(key)));
  const sign = 1; const reserved = new Set<string>(); const orders: Order[] = [];
  const alliedOtherSeats=state.units.filter(unit=>unit.owner!==player&&areAllies(state,unit.owner,player)&&isAlive(unit));
  const broadThreats=enemies.flatMap(enemy=>enemyReadySpells.get(enemy.id)!.map(id=>({enemy,spell:aiSpell(enemy,id)})).filter(({spell})=>spell.damage>0&&['burst','sweep','ring','line'].includes(spell.shape)));
  // Engage living opponents. Springs can improve a useful combat position, but
  // occupying one is never a reason to stop pursuing the elimination objective.
  // A revealed failed move is evidence, not a prediction of sealed orders. Approach from a different hex
  // for one round rather than repeating a collision that leaves both casters outside their useful reach.
  const firstCast = state.lastResolution.findIndex((event) => event.kind === 'cast');
  const movementEvents = state.lastResolution.slice(0, firstCast < 0 ? state.lastResolution.length : firstCast);
  const zone=endgameForecast(state);
  const recentContests=new Set(movementEvents.filter(event=>event.kind==='bounce'&&event.to&&movementEvents.filter(other=>other.kind==='bounce'&&other.to&&same(other.to,event.to!)).length>1).map(event=>key(event.to!)));
  const retryPriority=(unit:SimUnit)=>{let hash=2166136261;for(const character of `${state.mapId}:${state.round}:${unit.id}`){hash^=character.charCodeAt(0);hash=Math.imul(hash,16777619)>>>0;}return hash;};
  const retryContenders=new Map<string,string>();
  if(zone.phase==='closing')for(const contestedKey of recentContests){
    const cell=state.cells.find(cell=>key(cell)===contestedKey)!;
    const contenders=state.units.filter(unit=>isAlive(unit)&&legalMoves(state,unit.id).some(landing=>same(landing,cell))).sort((a,b)=>retryPriority(a)-retryPriority(b)||a.id.localeCompare(b.id));
    if(contenders[0])retryContenders.set(contestedKey,contenders[0].id);
  }
  // Allied seats can agree on one centre contender using only public positions.
  // Their sealed plans remain private; the same choice is computed independently.
  const centreContender=state.mode==='teams'&&zone.nextSafeRadius===0&&zone.phase!=='calm'?state.units.filter(unit=>isAlive(unit)&&areAllies(state,unit.owner,player)&&(same(unit,zone.centre)||legalMoves(state,unit.id).some(cell=>same(cell,zone.centre)))).sort((a,b)=>Number(same(b,zone.centre))-Number(same(a,zone.centre))||b.hp-a.hp||distance(a,zone.centre)-distance(b,zone.centre)||a.id.localeCompare(b.id))[0]?.id:undefined;
  for (const unit of own) {
    if(openingGuard?.unitId===unit.id){orders.push(openingGuard);reserved.add(key(unit));continue;}
    const bouncedLanding = movementEvents.find((event) => event.kind === 'bounce' && event.unitId === unit.id && event.to && !occupant(state, event.to))?.to;
    // A revealed interception is evidence that repeating this firing line can
    // waste another exchange. Only consider still-living opposing casters that
    // remain at their revealed release point; allied combinations are deliberate.
    const lastRelease=state.lastResolution.find(event=>event.kind==='cast'&&event.unitId===unit.id)?.from;
    const interceptedBy=lastRelease&&same(lastRelease,unit)?enemies.filter(enemy=>{
      const enemyRelease=state.lastResolution.find(event=>event.kind==='cast'&&event.unitId===enemy.id)?.from;
      return enemyRelease&&same(enemyRelease,enemy)&&state.lastResolution.some(event=>event.kind==='clash'&&event.participants?.includes(unit.id)&&event.participants.includes(enemy.id));
    }):[];
    const attacks=availableUnitSpellIds(state,unit.id).filter(id=>castAvailability(state,unit.id,id).available).map(id=>aiSpell(unit,id)).filter(spell=>spell.damage>0||spell.push||spell.harmful?.length);
    const desiredRange=attacks.length?Math.max(1,Math.min(3,Math.max(...attacks.map(spell=>spell.range)))):tactical?1:2;
    // Recover each candidate's real path cost once. Terrain, ice and
    // character stride can change whether a landing leaves enough AP.
    const stamina=staminaLeft(unit),paths=tactical&&stamina<5?movementPaths(state,unit):undefined;
    const moves=paths?state.cells.filter(c=>{const path=paths.get(key(c));return path&&stepAP(unit,path.cost)<=stamina}):legalMoves(state,unit.id);
    const candidates = [getCell(state, unit.q, unit.r)!, ...moves].sort((a, b) => sign * (a.q - b.q || a.r - b.r)); let landing = candidates[0]; let best = -Infinity;
    const supportSpells=joint?availableUnitSpellIds(state,unit.id).filter(id=>castAvailability(state,unit.id,id).available).map(id=>aiSpell(unit,id)).filter(spell=>spell.heal>0):[];
    const scored:ScoredLanding<SimCell>[]=[];landingScores.set(unit.id,scored);
    for (const cell of candidates) {
      if (reserved.has(key(cell)) || enemies.some((enemy) => same(enemy, cell)) || alliedOtherSeats.some(ally=>same(ally,cell))) continue;
      if(centreContender&&unit.id!==centreContender&&same(cell,zone.centre))continue;
      const nearest=Math.min(...enemies.map(enemy=>distance(cell,enemy)));
      const remaining=stamina-(paths&&!same(cell,unit)?stepAP(unit,paths.get(key(cell))!.cost):0);
      const ready=paths?attacks.filter(spell=>spellAP(spell.id)<=remaining):attacks;
      const targets=enemies.filter(enemy=>ready.some(spell=>{
        const target=getCell(state,enemy.q,enemy.r)!;
        return spell.range>0&&distance(cell,target)<=resolvedSpellRange(unit,spell,cell,target)&&((spell.shape!=='sweep'&&spell.shape!=='wall')||aimDirection(cell,target)>=0)&&aiSight(cell,target);
      }));
      // In a dry turn, close for a Strike instead of circling just
      // outside reach. A burst can still catch someone beyond direct range.
      const melee=tactical&&nearest===1&&remaining>=STRIKE_AP;
      const splash=tactical&&!targets.length&&ready.some(spell=>spell.shape==='burst'&&enemies.some(enemy=>{
        const target=sightCells.get(key(enemy))!;
        return distance(cell,target)<=resolvedSpellRange(unit,spell,cell,target)+spell.radius&&aiSight(cell,target);
      }));
      const pressure=targets.length?8+Math.max(...targets.map(enemy=>(enemy.maxHp-enemy.hp)*.35)):melee?7:splash?6:0;
      // Focused areas need a clean firing position: range alone may leave the
      // caster inside its own burst. Reward a legal centre aim without guessing
      // rival movement, and keep this bounded below urgent endgame safety.
      const cleanCentre=isFocusedSpellModel(state.spellModel)&&targets.some(enemy=>ready.some(spell=>{
        if(focusZone(spell,enemy,enemy)!=='centre'||!threatensAlly(spell))return false;
        const target=getCell(state,enemy.q,enemy.r)!;
        if(distance(cell,target)>resolvedSpellRange(unit,spell,cell,target)||!aiSight(cell,target))return false;
        const area=aiArea(unit.id,spell.id,target,cell);
        return !state.units.filter(ally=>isAlive(ally)&&areAllies(state,ally.owner,player)).some(ally=>{
          const landing=ally.id===unit.id?cell:orders.find(order=>order.unitId===ally.id)?.move??ally;
          return area.some(point=>same(point,landing));
        });
      }))?2:0;
      const proximity=nearest>desiredRange?-(nearest-desiredRange)*2.2:-(desiredRange-nearest)*.4;
      const spring=cell.well?Math.min(unit.maxFlux-unit.flux,1+(fieldEffects(forecast.get(key(cell))!).wellBonus??0))*.6:0;
      const allies=state.units.filter(ally=>isAlive(ally)&&areAllies(state,ally.owner,player)).map(ally=>({...ally,...(ally.id===unit.id?point(cell):orders.find(order=>order.unitId===ally.id)?.move??point(ally))}));
      let bondValue=0;
      for(const ally of allies){
        const effects=teamPerkEffects(allies.filter(source=>source.kind==='creature'&&source.creatureId&&distance(source,ally)<=CREATURE_BOND_RADIUS).map(source=>source.creatureId!));
        bondValue+=scoreHealing(ally,effects.heal)*1.8+Math.min(ally.maxFlux-ally.flux,effects.flux)*.6+(effects.ward&&!ally.statuses.ward?1.4:0)+(effects.haste&&!ally.statuses.haste?.turns? .35:0)+(effects.clarity&&!ally.statuses.clarity? .35:0);
      }
      const clusterRisk=broadThreats.some(({enemy,spell})=>distance(enemy,cell)<=spell.range+spell.radius)?allies.filter(ally=>ally.id!==unit.id&&distance(ally,cell)<=1).length*1.4:0;
      // Prefer a new angle only while retaining a reachable target, staying in
      // today's safe area and never moving farther outside the next boundary.
      // This uses the previous public exchange, never an opponent's sealed aim.
      const safeAngle=distance(cell,zone.centre)<=zone.safeRadius&&distance(cell,zone.centre)<=Math.max(zone.nextSafeRadius,distance(unit,zone.centre));
      const flank=interceptedBy.some(enemy=>{
        const revealed=state.lastResolution.find(event=>event.kind==='cast'&&event.unitId===enemy.id);
        return targets.some(target=>target.id===enemy.id)&&revealed?.to&&!findProjectileClashes([
          {unitId:unit.id,from:point(cell),to:point(enemy),element:attacks[0]?.element??'water'},
          {unitId:enemy.id,from:point(enemy),to:revealed.to,element:revealed.elements?.[0]??'water'},
        ],state.cells).length;
      });
      // After a visible interception a close attacker can break the duel
      // with a Strike. Ranged fighters can instead fire from a new angle.
      const close=original.tower.fixed&&!original.tower.training&&interceptedBy.some(e=>withinReach(state,cell,e)&&(e.hp<=STRIKE_DAMAGE||zone.phase!=='calm'));
      const angleValue=safeAngle&&close?11:safeAngle&&flank?(original.tower.fixed?7:3):0;
      let retryPenalty=bouncedLanding&&same(cell,bouncedLanding)?20:0;
      if(zone.phase==='closing'&&collapseDamageAt(state,unit)===0&&recentContests.has(key(cell))){
        // A revealed collision should not synchronize identical retries forever.
        // One public, seed/round-varying contender retries; the others can flank
        // or attack. This is bot preference, never a movement-rule privilege.
        retryPenalty=retryContenders.get(key(cell))===unit.id?0:72;
      }
      // Forest cover is separate from elemental terrain. Spend a step
      // for it when a non-piercing shot can reach an injured fighter.
      const shelter=tactical&&cell.biome==='forest'&&publicDamageThreats.some(({enemy,spell})=>
        !spell.pierce&&distance(enemy,cell)<=spell.range+spell.radius&&aiSight(sightCells.get(key(enemy))!,cell))
        ?unit.hp<=3?3.5:1:0;
      const score=endgamePositionValue(state,cell,unit.hp)-(exposed(cell)?unit.hp<=2?2.3:.85:0)+pressure+cleanCentre+proximity+spring+shelter+bondValue+angleValue-clusterRisk-crossfire(cell)+cell.height*.5+scoreField(forecast.get(key(cell))!,unit,unit,cell)+(same(unit,cell)&&targets.length&&(!isFocusedSpellModel(state.spellModel)||cleanCentre||ready.some(spell=>focusZone(spell,cell,cell)!=='centre')) ? 1.75 : 0)
        - (!same(unit, cell) && contested.has(key(cell)) ? 1.5 : 0) - retryPenalty;
      if(joint){
        const support=Math.max(0,...state.units.filter(ally=>isAlive(ally)&&areAllies(state,ally.owner,player)&&ally.hp<ally.maxHp).flatMap(ally=>supportSpells.map(spell=>distance(cell,ally)<=spell.range+spell.radius?Math.min(ally.maxHp-ally.hp,spellAtCell(spell,{q:0,r:0},{q:Math.max(0,distance(cell,ally)-spell.range),r:0}).heal)*3:0)));
        scored.push({cell,score,support});
      }
      if (score > best) { best = score; landing = cell; }
    }
    reserved.add(key(landing)); orders.push({ unitId: unit.id, ...(same(unit, landing) ? {} : { move: point(landing) }), guard: true });
  }
  const projected = structuredClone(state); destinations(projected, new Map(orders.filter((order) => order.move).map((order) => [order.unitId, order.move!])), 'move');
  for (const order of orders) if (order.move && !same(projected.units.find((unit) => unit.id === order.unitId)!, order.move)) delete order.move;
  let landings = sortedUnits(state.units.filter(unit=>isAlive(unit)&&areAllies(state,unit.owner,player))).map((unit) => ({ ...unit, ...(orders.find((order) => order.unitId === unit.id)?.move ?? point(unit)) }));
  let possibleAllies = [...landings, ...own.filter((unit) => { const landing = landings.find((entry) => entry.id === unit.id)!; return !same(unit, landing) && contested.has(key(landing)); })];
  for (const order of orders) {
    if(openingGuard?.unitId===order.unitId)continue;
    const unit = own.find((entry) => entry.id === order.unitId)!; let best = 0; let choice: { spell: Spell; target: Point; move?:Point } | undefined;
    const initialMove=order.move,baseline=initialMove??point(unit),scored=landingScores.get(unit.id)??[];
    const blocked=new Set([...orders.filter(other=>other.unitId!==unit.id).map(other=>key(other.move??own.find(ally=>ally.id===other.unitId)!)),...alliedOtherSeats.map(key)]);
    const ranked=joint?jointLandings(scored,baseline,unit,blocked,own.length):[];
    const positions=state.tower.fixed?ranked.slice(0,own.length>3?1:2):ranked;
    const baselineScore=scored.find(candidate=>same(candidate.cell,baseline))?.score??0;
    for(const candidate of positions.length?positions:[{cell:getCell(state,baseline.q,baseline.r)!,score:baselineScore,support:0}]){
      // A promising angle must not send a one-HP caster onto lethal embers
      // when the selected safe landing exists. Formation-only damage is spent.
      if(readsClock&&unit.hp<=1&&hazardHits(towerEffects(candidate.cell,fieldEffects(candidate.cell)),unit,candidate.cell)
         &&!hazardHits(towerEffects(sightCells.get(key(baseline))!,fieldEffects(sightCells.get(key(baseline))!)),unit,baseline))continue;
      if(joint&&collapseDamageAt(state,candidate.cell)>=unit.hp&&collapseDamageAt(state,baseline)<unit.hp)continue;
      if(joint&&orders.some(other=>other.unitId!==unit.id&&other.spellId&&other.cast&&threatensAlly(aiSpell(own.find(ally=>ally.id===other.unitId)!,other.spellId))&&aiArea(other.unitId,other.spellId,other.cast,other.move).some(cell=>same(cell,candidate.cell))))continue;
      if(same(candidate.cell,unit))delete order.move;else order.move=point(candidate.cell);
      landings = sortedUnits(state.units.filter(actor=>isAlive(actor)&&areAllies(state,actor.owner,player))).map(actor=>({...actor,...(orders.find(other=>other.unitId===actor.id)?.move??point(actor))}));
      possibleAllies=[...landings,...own.filter(actor=>{const landing=landings.find(other=>other.id===actor.id)!;return !same(actor,landing)&&contested.has(key(landing));})];
      const predictedEnemyLandings=joint?forecastEnemyLandings(landings):new Map<string,LandingForecast[]>();
      const movementAdjustment=joint?Math.min(0,(candidate.score-baselineScore)*.2):0;
    const priorReleases=orders.filter(other=>other.unitId!==unit.id&&other.cast&&other.spellId).map(other=>{
      const caster=own.find(ally=>ally.id===other.unitId)!,spell=aiSpell(caster,other.spellId!);
      return {unitId:caster.id,spell,origin:other.move??caster,target:other.cast!,element:spell.element,elements:spellElements(spell),freeze:spell.freeze,area:aiArea(other.unitId,other.spellId!,other.cast!,other.move)};
    });
    const priorClashes=aiClashes({orders:orders.filter(other=>other.unitId!==unit.id)});
    const priorConsumed=new Set(priorClashes.flatMap(clash=>clash.participants));
    const priorCasts=priorReleases.filter(cast=>!priorConsumed.has(cast.unitId));
    const priorClashFields=priorClashes.map(clash=>({...clash,area:interceptionFieldArea(state.cells,clash),freeze:priorReleases.some(cast=>clash.participants.includes(cast.unitId)&&cast.freeze)}));
    const pendingPulses=publicPulses.filter(pulse=>!priorCasts.some(cast=>countersElementPulse(cast.elements,cast.area,pulse)));
    const priorFields=new Map<typeof pendingPulses,Map<string,SimCell>>();
    const priorField=(point:Point,pulses= pendingPulses)=>{
      let fields=priorFields.get(pulses);if(!fields){fields=new Map();priorFields.set(pulses,fields);}const cached=fields.get(key(point));if(cached)return cached;
      const arrivals=priorCasts.filter(cast=>cast.area.some(cell=>same(cell,point)));
      const base=sightCells.get(key(point))!,meetings=priorClashFields.filter(clash=>clash.area.some(c=>same(c,point)));
      const raw=previewField(base,[...pulses.filter(pulse=>pulse.area.some(cell=>same(cell,point))).flatMap(pulse=>pulse.elements),...arrivals.flatMap(c=>c.elements),...meetings.flatMap(c=>c.elements)],arrivals.some(c=>c.freeze)||meetings.some(c=>c.freeze));
      const result=readsClock?timedField(base,raw,castCentres(arrivals,meetings)):raw;
      fields.set(key(point),result);return result;
    };
    const remainingAP=staminaLeft(unit)-(staminaLeft(unit)<5?movementAP(state,unit,order.move):0);
    for (const spellId of availableUnitSpellIds(state,unit.id)) {
      if(spellAP(spellId)>remainingAP)continue;
      const availability = castAvailability(state, unit.id, spellId); if (!availability.available) continue;
      const spell = aiSpell(unit,spellId);
      // Take a useful move-and-cast unless a recent collision makes this landing
      // suspect. Mere enemy reachability is not evidence that every approach fails.
      const fallback = order.move && recentContests.has(key(order.move)) ? new Set(aiAims( unit.id, undefined, spellId).map(key)) : null;
      let aims=aiAims(unit.id,order.move,spellId).sort((a,b)=>sign*(a.q-b.q||a.r-b.r));
      if(state.tower.fixed&&aims.length>10){
        // Keep the best groups, direct hits, predicted landings and aid.
        // Price projectile collisions and actual footprints only for the shortlist.
        const harm=spell.damage||spell.push||spell.harmful?.length;
        const aid=spell.heal||spell.friendly?.length||spell.cleanse;
        // The ten-aim budget should not be consumed by unsafe centres.
        // For a burst this cheap distance check is its exact footprint.
        if(tactical&&spell.shape==='burst'&&threatensAlly(spell))
          aims=aims.filter(cell=>!possibleAllies.some(ally=>distance(cell,ally)<=spell.radius));
        const ranked=aims.map(cell=>{
          let value=0;
          if(harm||!aid)for(const e of enemies){
            const d=distance(cell,e);
            value+=Math.max(0,3-d)+(d===0?2+Number(e.hp<=spell.damage)*2:0);
            for(const landing of predictedEnemyLandings.get(e.id)??[])
              if(!same(e,landing.cell))value+=landing.weight*Math.max(0,3-distance(cell,landing.cell))*2;
          }
          if(aid)for(const f of landings)value+=Math.max(0,3-distance(cell,f))*(spell.heal&&f.hp<f.maxHp?2:1);
          return {cell,value};
        });
        aims=ranked.sort((a,b)=>b.value-a.value).slice(0,own.length>3?5:10).map(item=>item.cell);
      }
      for (const target of aims) {
        if (fallback && !fallback.has(key(target))) continue;
        const candidateClashes=!priorReleases.length?[]:aiClashes({orders:[...orders.filter(other=>other.unitId!==unit.id),{...order,spellId,cast:target}]});
        if(candidateClashes.some(clash=>clash.participants.includes(unit.id))){
          // Meeting spells lose their original hits. Score the resulting field
          // and those lost hits together, rather than banning the game's hook.
          const candidate={unitId:unit.id,spell,target,area:aiArea(unit.id,spellId,target,order.move)};
          const clashScore=alliedClashValue({cells:state.cells,allies:landings,enemies,origins:state.units,before:priorReleases,after:[...priorReleases,candidate],beforeClashes:priorClashes,afterClashes:candidateClashes,guards:new Set(orders.filter(other=>other.unitId!==unit.id&&other.guard).map(other=>other.unitId)),cost:availability.cost,selfDamage:spell.selfDamage??0},{field:previewField,damage:volleyDamage,fieldValue:scoreField,healing:scoreHealing,effects:fieldEffects});
          if(clashScore+movementAdjustment>best){best=clashScore+movementAdjustment;choice={spell,target,move:order.move};}
          continue;
        }
        const area = aiArea( unit.id, spellId, target, order.move); let score = movementAdjustment-availability.cost * 0.35 - (spell.selfDamage ?? 0) * 2;
        let drainPotential=0;
        if(joint&&spell.wall)score+=barrierRouteValue(state.cells,area,landings,enemies);
        if (threatensAlly(spell) && possibleAllies.some((ally) => area.some((cell) => same(cell, ally)))) continue;
        if (fallback && threatensAlly(spell) && possibleAllies.some((ally) => aiArea( unit.id, spellId, target).some((cell) => same(cell, ally)))) continue;
        const countered=pendingPulses.filter(pulse=>countersElementPulse(spellElements(spell),area,pulse));
        const survivingPulses=countered.length?pendingPulses.filter(pulse=>!countered.includes(pulse)):pendingPulses;
        const resultAt=(point:Point)=>{
          const base=priorField(point,survivingPulses);
          const raw=previewField(base,spellElements(spell),spell.freeze);
          if(!readsClock)return raw;
          // Recompute lifespan from the original terrain and every arrival.
          // Adding an element to an ally's shot must not discard their centre.
          const arrivals=priorCasts.filter(c=>c.area.some(p=>same(point,p)));
          const meetings=priorClashFields.filter(c=>c.area.some(p=>same(point,p)));
          return timedField(sightCells.get(key(point))!,raw,castCentres([...arrivals,{target,spell}],meetings));
        };
        if(countered.length){
          // Score a release once, only where interrupting it protects a planned
          // ally. Inside the spell area the ordinary field score below already
          // includes the full transformation, so do not reward it twice here.
          const outside=landings.filter(ally=>!area.some(cell=>same(cell,ally)));
          const delta=(occupant:SimUnit,origin:Point)=>{
            const previous=getCell(state,occupant.q,occupant.r)!;
            return scoreField(priorField(occupant,survivingPulses),occupant,origin,previous)-scoreField(priorField(occupant),occupant,origin,previous);
          };
          const ownChanges=outside.map(ally=>delta(ally,state.units.find(original=>original.id===ally.id)!));
          if(ownChanges.some(change=>change>0)){
            const enemyBenefit=enemies.filter(enemy=>!area.some(cell=>same(cell,enemy))).reduce((sum,enemy)=>sum+delta(enemy,enemy),0);
            score+=Math.max(-12,Math.min(12,ownChanges.reduce((sum,change)=>sum+change,0)-enemyBenefit*.75));
          }
        }
        for (const enemy of enemies.filter((entry) => area.some((cell) => same(cell, entry)))) {
          const targetSpell=spellAtCell(spell,target,enemy);
          // Follow up an already-visible mark. A mark another mage plans this round
          // is not in this snapshot and cannot enable a simultaneous bonus.
          const field=resultAt(enemy),prior=priorCasts.filter(cast=>cast.area.some(cell=>same(cell,enemy))),earlier=prior.map(cast=>spellAtCell(cast.spell,cast.target,enemy));
          // Aggregate the coordinated volley within each scenario before taking
          // its marginal contribution. Lethality is an integer HP comparison in
          // each scenario, never a comparison against fractional expected damage.
          const beforeCombo=!!state.tower.fixed&&!!comboAt(getCell(state,enemy.q,enemy.r)!,prior);
          const afterCombo=beforeCombo||!!state.tower.fixed&&same(target,enemy)&&!!comboAt(getCell(state,enemy.q,enemy.r)!,[...prior,{target,spell}]);
          const guardWeight=enemyGuardWeight.get(enemy.id)!;
          let surviving=0;
          for(const [guard,weight] of [[false,1-guardWeight],[true,guardWeight]] as const){
            if(!weight)continue;
            const beforeDamage=volleyDamage(priorField(enemy),enemy,earlier,guard,focused,mix)+Number(beforeCombo),afterDamage=volleyDamage(field,enemy,[...earlier,targetSpell],guard,focused,mix)+Number(afterCombo);
            const net=netHit(afterDamage,field,enemy,guard);
            score+=weight*volleyGain(enemy.hp,netHit(beforeDamage,priorField(enemy),enemy,guard),net);
            if(net<enemy.hp)surviving+=weight;
            if(joint&&afterDamage>0)drainPotential+=weight*(spell.drain??0);
          }
          if(tactical&&!surviving)continue;
          score += (tactical?surviving:1)*harmfulStatusValue(enemy,targetSpell,fieldEffects(field),earlier) + availableTheft(enemy,spell.steal??0,earlier);
          if(readsClock)score+=surviving*followThrough(enemy,targetSpell,towerEffects(field,fieldEffects(field)),earlier);
          if(spell.push&&!enemy.statuses.anchored){
            const beforeForce=prior.reduce((sum,cast)=>addForce(sum,spellForce(enemy,cast.origin,cast.spell,cast.target)),{q:0,r:0});
            const afterForce=addForce(beforeForce,spellForce(enemy,order.move??unit,spell,target));
            // A caster may choose to cast instead of Guard. Give both public
            // possibilities bounded weight; no old Guard flag predicts this turn.
            if(getCell(state,enemy.q,enemy.r)?.well)score+=displacementSteps(afterForce)-displacementSteps(beforeForce)
              +2*(displacementSteps(afterForce,true)-displacementSteps(beforeForce,true));
            const impactValue=(force:Point,guard:boolean)=>{
              const route=previewDisplacement(state,enemy.id,force,guard);
              if(!route.impact||route.path.some(cell=>state.units.some(other=>other.id!==enemy.id&&isAlive(other)&&same(other,cell))))return 0;
              return 3+harmfulStatusValue(enemy,{...spell,harmful:[{id:'concussed',turns:1,power:1}]},fieldEffects(field),earlier);
            };
            score+=(impactValue(afterForce,true)-impactValue(beforeForce,true))*.7+(impactValue(afterForce,false)-impactValue(beforeForce,false))*.3;
            const collapseDelta=(force:Point,guard:boolean)=>collapseDamageAt(state,previewDisplacement(state,enemy.id,force,guard).landing);
            score+=3*((collapseDelta(afterForce,true)-collapseDelta(beforeForce,true))*.7+(collapseDelta(afterForce,false)-collapseDelta(beforeForce,false))*.3);
            if(readsClock){
              // A push resolves after casting. Price the *final* contact,
              // including newly painted ground, only if the route stays clear.
              const landingRisk=(force:Point,guard:boolean,after:boolean)=>{
                const route=previewDisplacement(state,enemy.id,force,guard);
                if(route.impact||same(route.landing,enemy)||route.path.some(p=>state.units.some(u=>u.hp&&u.id!==enemy.id&&same(u,p))))return 0;
                const cell=after&&area.some(p=>same(p,route.landing))?resultAt(route.landing):priorField(route.landing);
                const fx=towerEffects(cell,fieldEffects(cell));
                return (hazardHits(fx,enemy,cell,cell.terrain!==sightCells.get(key(cell))?.terrain)?3:0)-future(cell,enemy);
              };
              const gain=(guard:boolean)=>landingRisk(afterForce,guard,true)-landingRisk(beforeForce,guard,false);
              score+=surviving*(gain(true)*guardWeight+gain(false)*(1-guardWeight));
            }
            // Breaking a protective pocket is useful even when a ward blocks this volley.
            const shelter=(force:Point,guard:boolean)=>{
              const landing=previewDisplacement(state,enemy.id,force,guard).landing,cell=getCell(state,landing.q,landing.r)!;
              const effects=fieldEffects(cell);return terrainCover(cell)+(effects.damageScale==='half'?1.5:0)+(effects.heal??0)*1.5;
            };
            score+=2*((shelter(beforeForce,false)-shelter(afterForce,false))*(1-guardWeight)+(shelter(beforeForce,true)-shelter(afterForce,true))*guardWeight);
          }
          const originalCell=sightCells.get(key(enemy))!;
          score-=scoreField(field,enemy,enemy,originalCell,!readsClock)-scoreField(priorField(enemy),enemy,enemy,originalCell,!readsClock);
        }
        if(joint)for(const enemy of enemies){
          for(const landing of predictedEnemyLandings.get(enemy.id)??[]){
            if(landing.weight<=0||same(landing.cell,enemy)||!area.some(cell=>same(cell,landing.cell)))continue;
            const forecastEnemy={...enemy,q:landing.cell.q,r:landing.cell.r},targetSpell=spellAtCell(spell,target,landing.cell);
            const field=resultAt(landing.cell),prior=priorCasts.filter(cast=>cast.area.some(cell=>same(cell,landing.cell))),earlier=prior.map(cast=>spellAtCell(cast.spell,cast.target,landing.cell));
            let value=0;
            const beforeCombo=!!state.tower.fixed&&!!comboAt(landing.cell,prior);
            const afterCombo=beforeCombo||!!state.tower.fixed&&same(target,landing.cell)&&!!comboAt(landing.cell,[...prior,{target,spell}]);
            const guardWeight=enemyGuardWeight.get(enemy.id)!;
            for(const [guard,weight] of [[false,1-guardWeight],[true,guardWeight]] as const){
              if(!weight)continue;
              const beforeDamage=volleyDamage(priorField(landing.cell),forecastEnemy,earlier,guard,focused,mix)+Number(beforeCombo),afterDamage=volleyDamage(field,forecastEnemy,[...earlier,targetSpell],guard,focused,mix)+Number(afterCombo);
              value+=weight*volleyGain(forecastEnemy.hp,netHit(beforeDamage,priorField(landing.cell),enemy,guard),netHit(afterDamage,field,enemy,guard));
              if(spell.drain&&afterDamage>0)drainPotential+=landing.weight*weight*spell.drain;
            }
            if(readsClock)value+=followThrough(forecastEnemy,targetSpell,towerEffects(field,fieldEffects(field)),earlier);
            value+=harmfulStatusValue(forecastEnemy,targetSpell,fieldEffects(field),earlier)+availableTheft(forecastEnemy,spell.steal??0,earlier);
            const previous=getCell(state,landing.cell.q,landing.cell.r)!;
            value-=scoreField(field,forecastEnemy,enemy,previous,!readsClock)-scoreField(priorField(landing.cell),forecastEnemy,enemy,previous,!readsClock);
            // Reward a well-placed lead without letting one guessed landing
            // outweigh an attack that already connects on the visible board.
            score+=landing.weight*value*.7;
          }
        }
        if(joint&&drainPotential)score+=scoreHealing(unit,drainPotential)*3;
        for (const ally of landings.filter((entry) => area.some((cell) => same(cell, entry)))) {
          const targetSpell=spellAtCell(spell,target,ally);
          const earlier=priorCasts.filter(cast=>cast.area.some(cell=>same(cell,ally))).map(cast=>spellAtCell(cast.spell,cast.target,ally));
          const prior=priorField(ally),field=resultAt(ally),beforeEffects=fieldEffects(prior),afterEffects=fieldEffects(field);
          const from=state.units.find(u=>u.id===ally.id)!,braced=ally.id!==unit.id&&orders.some(o=>o.unitId===ally.id&&o.guard);
          const limited=usesFormation(state.tower);
          const existingHeal=limited?Math.max(0,...earlier.map(s=>s.heal)):earlier.reduce((sum,cast)=>sum+cast.heal,0),alreadyCleansed=earlier.some(cast=>cast.cleanse);
          const newHeal=limited?Math.max(existingHeal,targetSpell.heal):existingHeal+targetSpell.heal;
          score += (scoreHealing(ally,newHeal+fieldHealing(afterEffects,from,ally,braced),Boolean(alreadyCleansed||targetSpell.cleanse||afterEffects.cleanse))
            -scoreHealing(ally,existingHeal+fieldHealing(beforeEffects,from,ally,braced),Boolean(alreadyCleansed||beforeEffects.cleanse)))*3;
          if (targetSpell.cleanse) score += AILMENTS.filter((id) => ally.statuses[id]).length * 2;
          if(joint&&targetSpell.recharge){
            const queued=orders.find(other=>other.unitId===ally.id),cost=queued?.spellId?castAvailability(state,ally.id,queued.spellId).cost:ally.id===unit.id?availability.cost:0;
            const priorFlux=earlier.reduce((sum,cast)=>sum+(cast.recharge??0),0),capacity=Math.max(0,ally.maxFlux-ally.flux+cost-2-priorFlux);
            score+=Math.min(capacity,targetSpell.recharge)*1.1;
          }
          if (enemies.some((enemy) => distance(enemy, ally) <= 3)) score += joint?friendlyStatusValue(ally,targetSpell,afterEffects,earlier,publicDamageThreats.some(({enemy,spell})=>distance(enemy,ally)<=spell.range+spell.radius+1)):targetSpell.friendly?.reduce((sum, effect) => sum + (effect.id === 'ward' ? effect.power ?? 1 : 0.5), 0) ?? 0;
          score+=scoreField(field,ally,state.units.find(original=>original.id===ally.id)!,getCell(state,ally.q,ally.r)!,false)-scoreField(prior,ally,state.units.find(original=>original.id===ally.id)!,getCell(state,ally.q,ally.r)!,false);
        }
        if (score > best) { best = score; choice = { spell, target, move:order.move }; }
      }
    }
    }
    if(initialMove)order.move=initialMove;else delete order.move;
    if (choice) { if(choice.move)order.move=choice.move;else delete order.move;delete order.guard; order.spellId = choice.spell.id; order.cast = point(choice.target); }
  }
  // Divide Strikes only when an earlier hit would finish its target
  // even through Guard and Ward. Never plan around an unseen critical.
  const strikes=new Map<string,number>();
  const alreadyFinished=(u:SimUnit)=>Number(tactical&&(strikes.get(u.id)??0)>=u.hp+1+shotWard(sightCells.get(key(u))!,u.statuses.ward?.power??0));
  if(!original.tower.training)for(const order of orders){
    if(openingGuard?.unitId===order.unitId)continue;
    const clashed=original.lastResolution.some(e=>e.kind==='clash'&&e.participants?.includes(order.unitId));
    // In the open company format every extra spell can feed a healing field.
    // Prefer a clean finish or a low-cost adjacent hit in a shrinking arena.
    if(original.tower.fixed&&order.cast&&!clashed)continue;
    const target=strikeChoices(original,order.unitId,order.move).sort((a,b)=>alreadyFinished(a)-alreadyFinished(b)||a.hp-b.hp||a.id.localeCompare(b.id))[0];
    if(target&&(!order.cast||target.hp<=STRIKE_DAMAGE||zone.phase!=='calm')){
      delete order.guard;delete order.cast;delete order.spellId;order.strike=target.id;
      strikes.set(target.id,(strikes.get(target.id)??0)+STRIKE_DAMAGE);
    }
  }
  // Evaluate one route after the normal attack, move and Strike choices.
  // Never search over unknown orders. The same choice is reconstructible
  // from a solo save after buying a clue, and on the shared room host.
  if(original.tower.routes&&horizon==='field')
    chooseFieldBend(original,orders);
  return validatePlan(original, player, { orders });
}

export function restoreSimState(input: unknown): SimState {
  const value = object(input, ['rulesVersion','pace','spellModel','projectileModel','retirements', 'tower','version', 'mapId', 'playerCount','mode','teams','boardRadius','round', 'scores', 'learnedSignatures', 'units', 'cells', 'inhabitants', 'log', 'winner', 'lastResolution'], 'Saved match');
  if(value.spellModel!==undefined&&!isFocusedSpellModel(value.spellModel))throw new Error('Unknown spell area rules.');
  if(value.projectileModel!==undefined&&value.projectileModel!=='volume')throw new Error('Unknown projectile rules.');
  const tower=validateTowerBattleConfig(value.tower),expectedActors=towerActorDefinitions(tower);
  if(value.pace!==undefined&&(value.pace!==1||!tower.fixed||tower.training||value.spellModel!==CURRENT_SPELL_MODEL))throw new Error('Unknown overtime rules.');
  const playerCount=validatePlayerCount(value.playerCount),teams=seatTeams(playerCount,value.mode as MatchMode);
  if(playerCount!==2||value.mode!=='free-for-all'||value.mapId!==tower.mapId||value.inhabitants!==undefined)throw new Error('Tower battlefield configuration changed.');
  if(JSON.stringify(value.teams)!==JSON.stringify(teams)||typeof value.mapId!=='string'||tower.mode!=='coop'&&arenaPlayerCount(value.mapId)!==playerCount||value.boardRadius!==arenaRadius(value.mapId))throw new Error('Saved arena configuration changed.');
  const learnedSignatures=[[...tower.learnedSpells],[]];
  if(JSON.stringify(value.learnedSignatures)!==JSON.stringify(learnedSignatures))throw new Error('Tower spell library changed.');
  const boardSize=arenaSize(value.mapId),boardRadius=arenaRadius(value.mapId);
  if (value.rulesVersion !== RULES_VERSION || typeof value.mapId !== 'string' || value.mapId !== normalizeArenaMapId(value.mapId) || !Number.isSafeInteger(value.round) || (value.round as number) < 1 || (value.round as number) > MAX_ROUNDS || ![null,...teams,'draw'].includes(value.winner as never)) throw new Error('Unsupported tactics save.');
  const finalRound=endgameForecast({playerCount,boardRadius,round:1,tower}).finalRound;
  if((value.round as number)>finalRound)throw new Error('Saved match exceeds its collapse schedule.');
  if (value.version !== (value.round as number) + Number(value.winner !== null)) throw new Error('Saved version and round disagree.');
  if (!Array.isArray(value.scores) || value.scores.length !== playerCount || value.scores.some(score=>score!==0)) throw new Error('Elimination battles do not have scores.');
  if (!Array.isArray(value.cells) || value.cells.length !== boardSize || !Array.isArray(value.units) || value.units.length !== expectedActors.length) throw new Error('Invalid battlefield size.');
  const cells = value.cells.map((raw): SimCell => {
    const cell = object(raw, ['q', 'r', 'well', 'terrain', 'biome', 'height', 'ttl', 'elements', 'reactions', 'barrier', 'ice'], 'Saved hex'); const at = readPoint({ q: cell.q, r: cell.r });
    if (distance(at, { q: 0, r: 0 }) > boardRadius || cell.biome !== arenaBiomeAt(at.q, at.r, value.mapId as string) || cell.height !== heightAt(at.q, at.r, value.mapId as string) || cell.well !== wellAt(at.q, at.r, value.mapId as string)) throw new Error('Saved geometry changed.');
    if (cell.barrier !== undefined && (!Number.isInteger(cell.barrier) || (cell.barrier as number) < 1 || (cell.barrier as number) > 2 || cell.well || cell.biome === 'ruins')) throw new Error('Invalid barrier.');
    if (cell.ttl === undefined) { if (cell.terrain !== baseTerrainAt(at.q, at.r, value.mapId as string) || cell.elements !== undefined || cell.reactions !== undefined || cell.ice !== undefined) throw new Error('Base terrain changed.'); }
    else {
      if (!Number.isInteger(cell.ttl) || (cell.ttl as number) < 1 || (cell.ttl as number) > (value.spellModel===CURRENT_SPELL_MODEL?3:2) || !Array.isArray(cell.elements) || !cell.elements.length || new Set(cell.elements).size !== cell.elements.length || cell.elements.some((element) => !ELEMENT_ORDER.includes(element)) || !Array.isArray(cell.reactions)) throw new Error('Invalid chemistry.');
      if (JSON.stringify(cell.elements) !== JSON.stringify(ELEMENT_ORDER.filter((element) => (cell.elements as Element[]).includes(element))) || JSON.stringify(cell.reactions) !== JSON.stringify(reactionsFor(cell.elements as Element[])) || cell.terrain !== (cell.reactions[0] ?? cell.elements[0])) throw new Error('Inconsistent chemistry.');
      const base = baseTerrainAt(at.q, at.r, value.mapId as string);
      if (base !== 'plain' && !(cell.elements as Element[]).includes(base)) throw new Error('Field is missing its natural substrate.');
      const combination=combinationFor(cell.elements as Element[])!;
      if(cell.ice!==undefined&&(cell.ice!==true||combination.id!=='water'&&combination.mechanics.movement!=='ice'))throw new Error('Invalid ice.');
      if(combination.mechanics.movement==='ice'&&cell.ice!==true)throw new Error('Frozen field is missing its ice.');
      if(combination.mechanics.consume)throw new Error('An ephemeral field cannot survive an exchange.');
    }
    return { ...cell } as SimCell;
  });
  if (new Set(cells.map(key)).size !== boardSize) throw new Error('Duplicate board hex.');
  const inhabitants=value.inhabitants===undefined?undefined:validateInhabitants(value.inhabitants,value.mapId as string,value.round as number,cells);
  const units = value.units.map((raw): SimUnit => {
    const unit = object(raw, ['id', 'championId', 'displayName','kind','creatureId','owner', 'q', 'r', 'hp', 'maxHp', 'guard', 'respawn', 'loadout', 'affinities', 'flux', 'maxFlux', 'cooldowns', 'statuses','charmId','scrollSpellId','spentScroll','stamina','scouted','scoutMode'], 'Saved champion');
    const expected=expectedActors.find(actor=>actor.id===unit.id);
    if(!expected||['championId','displayName','kind','creatureId','owner','maxHp','maxFlux','charmId','scrollSpellId'].some(field=>unit[field]!==expected[field as keyof ActorDefinition]))throw new Error('Tower actor identity or class changed.');
    if(unit.spentScroll!==undefined&&(unit.spentScroll!==true||!expected.scrollSpellId||Number(value.version)<2))throw new Error('Invalid spent scroll.');
    const at = readPoint({ q: unit.q, r: unit.r });
    if (!cells.some((cell) => same(cell, at)) || !Number.isInteger(unit.hp) || (unit.hp as number) < 0 || (unit.hp as number) > expected.maxHp || !Number.isInteger(unit.flux) || (unit.flux as number) < 0 || (unit.flux as number) > expected.maxFlux || (unit.guard !== undefined && typeof unit.guard !== 'boolean')) throw new Error('Invalid champion condition.');
    if (unit.respawn !== undefined) throw new Error('Defeated characters do not return in elimination battles.');
    const {affinities,loadout}=expected;
    if(JSON.stringify(unit.affinities)!==JSON.stringify(affinities)||JSON.stringify(unit.loadout)!==JSON.stringify(loadout))throw new Error('Tower affinity or spell kit changed.');
    const ownedSpells=expected.kind==='creature'?loadout:availableSpellIds(expected.championId,loadout,affinities,learnedSignatures[expected.owner]);
    const cooldowns = object(unit.cooldowns, ownedSpells, 'Cooldowns');
    for (const [id, remaining] of Object.entries(cooldowns)) if (!Number.isInteger(remaining) || (remaining as number) < 1 || (remaining as number) > getSpell(id).cooldown) throw new Error('Invalid spell cooldown.');
    const statuses = object(unit.statuses, STATUS_DEFINITIONS.map((status) => status.id), 'Statuses');
    for (const [id,rawStatus] of Object.entries(statuses)) { const status = object(rawStatus, ['turns', 'power'], 'Status'); const maxTurns=statusTurnLimit(value.spellModel,id as StatusId),maxPower=id==='ward'?5:1; if (!Number.isInteger(status.turns) || (status.turns as number) < 1 || (status.turns as number) > maxTurns || !Number.isInteger(status.power) || (status.power as number) < 1 || (status.power as number) > maxPower) throw new Error('Invalid status duration or power.'); }
    if(unit.hp===0&&(unit.flux!==0||unit.guard!==undefined||Object.keys(statuses).length||Object.keys(cooldowns).length))throw new Error('Defeated champion condition is inconsistent.');
    const profile=staminaProfile(expected);
    const stamina=unit.stamina===undefined?(unit.hp===0?0:profile.max):unit.stamina;
    if(unit.scoutMode!==undefined&&(!unit.scouted||!isScoutMode(unit.scoutMode)))throw Error('Invalid scouting option.');
    if(!Number.isInteger(stamina)||Number(stamina)>profile.max||Number(stamina)<(unit.hp===0?0:profile.refresh-(unit.scouted?scoutCost(unit.scoutMode as ScoutMode|undefined):0)))throw Error('Invalid stamina.');
    return { ...unit, affinities,loadout,stamina } as SimUnit;
  });
  const scouts=new Set<number>();
  for(const u of units)if(u.scouted!==undefined){
    const seat=tower.controllers?.[u.id]??0;
    const report=units.filter(a=>a.scouted===u.scouted);
    if((report.length>1||u.scoutMode==='assist')&&!(report.length===2&&report.some(a=>clueOnly(a.scoutMode))&&report.some(a=>a.scoutMode==='assist')))throw Error('Invalid shared scout.');
    if(value.winner!==null||u.owner!==0||!isAlive(u)||!units.some(e=>e.owner===1&&isAlive(e)&&e.id===u.scouted)||scouts.has(seat)||staminaLeft(u)>staminaProfile(u).max-scoutCost(u.scoutMode))throw Error('Invalid scout.');
    scouts.add(seat);
  }
  const expectedWinner=eliminationWinner(units,value.winner===null?(value.round as number)-1:value.round as number,teams);
  if(value.winner!==expectedWinner)throw new Error('Saved elimination victory is inconsistent.');
  const living = units.filter(isAlive);
  if(value.retirements!==undefined&&(!Array.isArray(value.retirements)||value.retirements.length>tower.allies.length||tower.mode!=='coop'))throw new Error('Invalid squad retirements.');
  const retirements=(value.retirements as unknown[]|undefined??[]).map(raw=>{
    const entry=object(raw,['unitId','round'],'Squad retirement');
    if(typeof entry.unitId!=='string'||!Number.isInteger(entry.round)||Number(entry.round)<1||Number(entry.round)>Number(value.round)||!units.some(unit=>unit.id===entry.unitId&&unit.owner===0&&unit.hp===0))throw new Error('Invalid squad retirement.');
    return {unitId:entry.unitId,round:Number(entry.round)};
  });
  if(new Set(retirements.map(entry=>entry.unitId)).size!==retirements.length)throw new Error('A fighter cannot retire twice.');
  if (new Set(units.map((unit) => unit.id)).size !== expectedActors.length || [0,1].some(owner=>units.filter(unit=>unit.owner===owner).length!==expectedActors.filter(actor=>actor.owner===owner).length) || new Set(living.map(key)).size !== living.length || living.some((unit) => isCellSolid(cells.find((cell) => same(cell, unit))!))) throw new Error('Invalid squads or overlapping occupants.');
  if (!Array.isArray(value.log) || value.log.length > 150 || value.log.some((line) => typeof line !== 'string' || line.length > 1000) || !Array.isArray(value.lastResolution) || value.lastResolution.length > 1800) throw new Error('Invalid event history.');
  for (const raw of value.lastResolution) {
    const entry = object(raw, ['kind', 'breakdown', 'critical','centered','scroll', 'text', 'unitId', 'owner', 'from', 'to', 'via','carried','relayId','q', 'r', 'amount', 'elements', 'terrain', 'spellId', 'status', 'speciesId', 'interrupted','participants','meeting','flightFraction','radius','cause'], 'Event');
    if (!['move', 'bounce', 'strike', 'cast', 'clash', 'reaction', 'damage', 'heal', 'push', 'defeat', 'respawn', 'score', 'guard', 'fizzle', 'surface', 'inhabitant'].includes(entry.kind as string) || typeof entry.text !== 'string' || entry.text.length > 1000) throw new Error('Invalid event.');
    if(entry.scroll!==undefined&&(entry.scroll!==true||entry.kind!=='cast'))throw new Error('Invalid scroll event.');
    if(entry.via!==undefined&&(entry.kind!=='cast'||entry.scroll||value.projectileModel!=='volume'))throw Error('Invalid Bend event.');
    if(entry.carried!==undefined&&(!entry.via||!ELEMENT_ORDER.includes(entry.carried as Element)))throw Error('Invalid carried element.');
    if(entry.relayId!==undefined&&(!entry.carried||typeof entry.relayId!=='string'))throw Error('Invalid Bend relay.');
    if(entry.kind==='score'||entry.kind==='respawn')throw new Error('Unsupported elimination event.');
    if(entry.breakdown!==undefined&&!hasCombatLedger(value.spellModel))throw new Error('Combat explanation requires current rules.');
    validateCombatBreakdown(entry.breakdown,entry as {kind:unknown;amount?:unknown},new Set(units.map(unit=>unit.id)),new Set(ALL_SPELLS.map(spell=>spell.id)));
    if (entry.owner !== undefined && (!Number.isInteger(entry.owner)||Number(entry.owner)<0||Number(entry.owner)>=playerCount)) throw new Error('Invalid event owner.');
    if (entry.unitId !== undefined && !units.some((unit) => unit.id === entry.unitId)) throw new Error('Invalid event champion.');
    if (entry.unitId !== undefined && entry.owner !== undefined && !units.some(unit=>unit.id===entry.unitId&&unit.owner===entry.owner)) throw new Error('Event champion and owner disagree.');
    for (const field of ['from', 'to','via']) if (entry[field] !== undefined && !cells.some((cell) => same(cell, readPoint(entry[field])))) throw new Error('Invalid event hex.');
    if ((entry.q !== undefined || entry.r !== undefined) && !cells.some((cell) => same(cell, readPoint({ q: entry.q, r: entry.r })))) throw new Error('Invalid event coordinate.');
    if(entry.kind==='strike'&&(!entry.from||!entry.to||!entry.unitId||entry.spellId!==undefined||distance(readPoint(entry.from),readPoint(entry.to))!==1||!same(readPoint(entry.to),{q:Number(entry.q),r:Number(entry.r)})))throw Error('Invalid melee event.');
    if(entry.centered!==undefined&&(entry.centered!==true||!tower.fixed||!['damage','heal'].includes(String(entry.kind))||!(Number(entry.amount)>0)))throw Error('Invalid center hit.');
    if(entry.critical!==undefined&&(entry.critical!==true||!isFocusedSpellModel(value.spellModel)||!['damage','heal'].includes(entry.kind as string)||!Number.isInteger(entry.amount)||Number(entry.amount)<=0))throw new Error('Invalid centre critical event.');
    if (entry.amount !== undefined && (!Number.isInteger(entry.amount) || (entry.amount as number) < 0 || (entry.amount as number) > 100)) throw new Error('Invalid event amount.');
    if(entry.cause!==undefined&&!['collapse','link'].includes(entry.cause as string))throw new Error('Invalid event cause.');
    if(entry.cause==='collapse'){
      const resolvedRound=value.winner===null?(value.round as number)-1:value.round as number;
      if(entry.cause!=='collapse'||entry.kind!=='damage'||resolvedRound<1||typeof entry.unitId!=='string'||entry.owner===undefined||entry.q===undefined||entry.r===undefined||['from','to','spellId','status','elements','terrain'].some(field=>entry[field]!==undefined))throw new Error('Invalid collapse event.');
      const unit=units.find(unit=>unit.id===entry.unitId)!;
      const expected=collapseDamageAt({playerCount,boardRadius,round:resolvedRound,tower},unit);
      if(!expected||entry.amount!==expected||entry.q!==unit.q||entry.r!==unit.r)throw new Error('Collapse event disagrees with the resolved boundary.');
    }

    if (entry.spellId !== undefined && (typeof entry.spellId !== 'string' || !ALL_SPELLS.some((spell) => spell.id === entry.spellId))) throw new Error('Invalid event spell.');
    if(entry.speciesId!==undefined&&(!inhabitants?.some(inhabitant=>inhabitant.speciesId===entry.speciesId)||entry.kind!=='inhabitant'))throw new Error('Invalid event inhabitant.');
    if(entry.kind==='inhabitant'&&(typeof entry.speciesId!=='string'||!inhabitants?.some(inhabitant=>inhabitant.speciesId===entry.speciesId)))throw new Error('Missing event inhabitant.');
    if(entry.interrupted!==undefined&&(entry.kind!=='inhabitant'||typeof entry.interrupted!=='boolean'))throw new Error('Invalid inhabitant interruption.');
    if(entry.kind==='inhabitant'&&typeof entry.interrupted!=='boolean')throw new Error('Missing inhabitant interruption.');
    if(entry.kind==='inhabitant'){
      const inhabitant=inhabitants!.find(inhabitant=>inhabitant.speciesId===entry.speciesId)!,species=getInhabitantSpecies(inhabitant.speciesId);
      if(entry.q!==inhabitant.q||entry.r!==inhabitant.r||entry.terrain!==combinationFor(species.elements)!.id||JSON.stringify(entry.elements)!==JSON.stringify(species.elements)||entry.unitId!==undefined||entry.owner!==undefined||entry.spellId!==undefined)throw new Error('Inconsistent inhabitant event.');
    }
    if (entry.status !== undefined && !STATUS_DEFINITIONS.some((status) => status.id === entry.status)) throw new Error('Invalid event status.');
    if (entry.elements !== undefined && (!Array.isArray(entry.elements) || entry.elements.some((element) => !ELEMENT_ORDER.includes(element)))) throw new Error('Invalid event elements.');
    if (entry.terrain !== undefined && !['plain', 'ice', ...ELEMENT_ORDER, ...REACTIONS.map((reaction) => reaction.id)].includes(entry.terrain as string)) throw new Error('Invalid event terrain.');
    if(entry.cause==='link'){
      const participants=entry.participants as unknown[];
      if(tower.mode!=='coop'||entry.kind!=='reaction'||entry.amount!==1||entry.owner!==1||!units.some(unit=>unit.id===entry.unitId&&unit.owner===1)||entry.q===undefined||entry.r===undefined||!Array.isArray(participants)||participants.length!==2||participants[0]===participants[1]||participants.some(id=>typeof id!=='string'||tower.controllers?.[id]===undefined)||tower.controllers![participants[0] as string]===tower.controllers![participants[1] as string]||!Array.isArray(entry.elements)||entry.elements.length!==2||entry.elements[0]===entry.elements[1]||['from','to','spellId','status','terrain','meeting','flightFraction','radius'].some(field=>entry[field]!==undefined))throw new Error('Invalid cooperative link.');
    }
    if(entry.kind!=='clash'&&['meeting','flightFraction','radius',...(entry.cause==='link'?[]:['participants'])].some(field=>entry[field]!==undefined))throw new Error('Clash details belong to a clash event.');
    if(entry.kind==='clash'){
      const meeting=object(entry.meeting,['q','r'],'Clash meeting');
      if(!Number.isFinite(meeting.q)||!Number.isFinite(meeting.r)||typeof entry.flightFraction!=='number'||!Number.isFinite(entry.flightFraction)||entry.flightFraction<=0||entry.flightFraction>=1)throw new Error('Invalid in-flight meeting.');
      if(!Array.isArray(entry.participants)||entry.participants.length<2||entry.participants.length>expectedActors.length||new Set(entry.participants).size!==entry.participants.length||entry.participants.some(id=>typeof id!=='string'||!units.some(unit=>unit.id===id)))throw new Error('Invalid clash participants.');
      if(entry.radius!==(entry.participants.length>=3?2:1)||entry.unitId!==undefined||entry.owner!==undefined||entry.spellId!==undefined||entry.from!==undefined||entry.to!==undefined||entry.status!==undefined||entry.amount!==undefined||entry.q===undefined||entry.r===undefined)throw new Error('Inconsistent clash event.');
    }
  }
  // Recompute every meeting from the public cast trajectories. A saved replay cannot
  // invent a collision, reuse a consumed projectile, or change its time/field size.
  const events=value.lastResolution as SimEvent[],projectiles:Projectile[]=[];
  const collapseIds=events.filter(event=>event.cause==='collapse').map(event=>event.unitId);
  if(new Set(collapseIds).size!==collapseIds.length)throw new Error('A champion cannot take the same collapse twice.');
  const resolvedRound=value.winner===null?(value.round as number)-1:value.round as number;
  if(resolvedRound>=1)for(const unit of living){
    const exposure=collapseDamageAt({playerCount,boardRadius,round:resolvedRound,tower},unit);
    if(exposure&&(unit.hp>unit.maxHp-exposure||!collapseIds.includes(unit.id)))throw new Error('A surviving champion skipped the resolved collapse.');
  }
  const scrollCasts=events.filter(event=>event.kind==='cast'&&event.scroll);if(new Set(scrollCasts.map(event=>event.unitId)).size!==scrollCasts.length)throw new Error('A scroll can only be released once.');
  const landingById=new Map(units.map(unit=>[unit.id,point(unit)]));
  for(const event of events.filter(event=>event.kind==='push'&&event.unitId&&event.from).reverse())landingById.set(event.unitId!,event.from!);
  // The field and barriers may have changed since launch. Replay validation
  // can still verify permanent geometry, the maximum reach and actual Guards.
  const permanent=events.some(e=>e.via)?new Map(cells.map(c=>[key(c),{...c,ttl:undefined,barrier:undefined}])):undefined;
  for(const event of events.filter(event=>event.kind==='cast')){
    if(!event.unitId||!event.spellId||!event.from||!event.to)throw new Error('Incomplete cast event.');
    const unit=units.find(unit=>unit.id===event.unitId)!,spell=event.scroll?towerScrollSpell(event.spellId,value.spellModel as SpellModel|undefined):profileSpell(effectiveSpell(unit.championId,event.spellId,unit.affinities),value.spellModel as SpellModel|undefined);
    if(event.scroll?event.scroll!==true||unit.scrollSpellId!==event.spellId||!unit.spentScroll:!availableUnitSpellIds({units,learnedSignatures},unit.id).includes(event.spellId))throw new Error('Saved actor cast an unavailable spell.');
    if(JSON.stringify(event.elements)!==JSON.stringify(spellElements(spell)))throw new Error('Saved cast ingredients disagree with its spell.');
    if(event.via){
      const start=permanent!.get(key(event.from))!,via=permanent!.get(key(event.via))!,end=permanent!.get(key(event.to))!;
      const first=distance(start,via),second=distance(via,end);
      if(!bendEligible(tower,spell)||!same(start,landingById.get(unit.id)!)||event.q!==end.q||event.r!==end.r||!first||first>3||!second||same(start,end)||isCellSolid(via)
        ||first+second>spell.range+2+Number(start.height>end.height)||!clearSight({tower,cells},start,via,permanent)||!clearSight({tower,cells},via,end,permanent))
        throw Error('Invalid saved Bend route.');
    }
    const friendlyTarget=units.some(ally=>(isAlive(ally)||events.some(event=>event.kind==='defeat'&&event.unitId===ally.id)||retirements.some(entry=>entry.unitId===ally.id&&entry.round>resolvedRound))&&teams[ally.owner]===teams[unit.owner]&&same(landingById.get(ally.id)!,event.to!));
    if(event.via||isTravellingProjectile(spell,event.from,event.to,friendlyTarget))projectiles.push({unitId:unit.id,from:event.from,to:event.to,via:event.via,carried:event.carried,element:spell.element,elements:spellElements(spell)});
  }
  const expectedClashes=(value.projectileModel==='volume'?findProjectileClashes:findLegacyProjectileClashes)(projectiles,cells),savedClashes=events.filter(event=>event.kind==='clash');
  for(const event of events){
    if(!event.via)continue;
    const clash=expectedClashes.find(c=>c.participants.includes(event.unitId!));
    if(clash&&clash.flightFraction<=.5){
      if(event.carried)throw Error('A projectile cannot carry an element before the Bend.');
      continue;
    }
    const caster=units.find(u=>u.id===event.unitId)!;
    const relay=units.find(u=>u.id!==caster.id&&teams[u.owner]===teams[caster.owner]&&same(landingById.get(u.id)!,event.via!)
      &&events.some(g=>g.kind==='guard'&&g.unitId===u.id));
    if(event.relayId!==relay?.id||relay&&event.carried!==guardElement(relay))throw Error('Invalid saved Bend relay.');
    if(!clash&&event.carried&&!event.elements?.includes(event.carried)){
      const reaction=events.find(e=>e.kind==='reaction'&&e.q===event.q&&e.r===event.r);
      if(!reaction?.elements?.includes(event.carried))throw Error('Invalid saved Bend mixture.');
    }
  }
  if(expectedClashes.length!==savedClashes.length||expectedClashes.some((clash,index)=>{
    const saved=savedClashes[index];return JSON.stringify(saved.participants)!==JSON.stringify(clash.participants)||saved.flightFraction!==clash.flightFraction||saved.meeting?.q!==clash.meeting.q||saved.meeting?.r!==clash.meeting.r||saved.q!==clash.q||saved.r!==clash.r||saved.radius!==clash.radius||JSON.stringify(saved.elements)!==JSON.stringify(clash.elements)||saved.terrain!==combinationFor(clash.elements)!.id;
  }))throw new Error('Saved projectile meetings are inconsistent.');
  const links=events.filter(event=>event.cause==='link');
  if(links.length>1)throw new Error('A volley can trigger only one cooperative link.');
  for(const link of links){
    const target=landingById.get(link.unitId!)!,casts=link.participants!.map(id=>events.filter(event=>event.kind==='cast'&&event.unitId===id));
    if(link.q!==target.q||link.r!==target.r||casts.some(list=>list.length!==1)||casts.some((list,index)=>!same(list[0].to!,target)||getSpell(list[0].spellId!).element!==link.elements![index])||link.participants!.some(id=>savedClashes.some(clash=>clash.participants!.includes(id)))||!events.some(event=>event.kind==='damage'&&event.unitId===link.unitId&&(event.amount??0)>=1))throw new Error('Saved link disagrees with the surviving casts.');
  }
  if(value.round===1&&value.winner===null){
    const initial=createTowerBattle(tower);
    for(const unit of initial.units.filter(unit=>retirements.some(entry=>entry.unitId===unit.id))){unit.hp=0;unit.flux=0;unit.statuses={};unit.cooldowns={};delete unit.guard;}
    for(const u of initial.units){
      const payer=units.find(actor=>actor.id===u.id);
      if(payer?.scouted){u.stamina=staminaLeft(u)-scoutCost(payer.scoutMode);u.scouted=payer.scouted;if(payer.scoutMode)u.scoutMode=payer.scoutMode;}
    }
    if(JSON.stringify(units)!==JSON.stringify(initial.units)||JSON.stringify(cells)!==JSON.stringify(initial.cells)||events.length||value.log.length)throw new Error('The first exchange must retain its room entry conditions.');
  }
  return structuredClone({ ...value,tower, learnedSignatures, cells, units,...(inhabitants?{inhabitants}:{}) }) as SimState;
}
