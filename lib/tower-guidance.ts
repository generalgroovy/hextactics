import {fieldCounter,towerRule} from './tower-elements.ts';
import {availableUnitSpellIds,battleSpell,castAvailability,cellElements,combinationById,distance,fieldCombination,getChampion,getSpell,isAlive,isFlooded,isIce,legalCasts,legalMoves,plannedProjectileClashes,towerOpeningIntent,resolveRound,spellArea,surfaceTraits,terrainCover,STATUS_DEFINITIONS,type Element,type Order,type Point,type SimCell,type SimState,type SimUnit,type TeamPlan} from './tactics-v22.ts';
import {formatTile} from './board-labels-v17.ts';

const where=(p:Point)=>p.q+','+p.r;
const point=({q,r}:Point)=>({q,r});
const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;
const name=(unit:SimUnit)=>unit.displayName??getChampion(unit.championId).name;

export type PlayCue={at:Point;kind:'move'|'aim'|'aid';label:string;why:string};
export type BoardGuide={cue?:PlayCue;life?:Record<string,import('./field-reading').LifeChange>;suggested?:boolean;steps?:{from:Point;to:Point}[];rays:{from:Point;to:Point;aid?:boolean}[];meeting?:Point;field?:{q:number;r:number;radius:1|2}};
export type Moment={title:string;effect:string;detail?:string;elements:readonly Element[];meeting?:Point};
export const spellAction:Record<string,string>={
 water_jet:'Soak · put out fire',ember:'Burn the target',gust:'Push away',stone:'Heavy hit',
 wither_bolt:'Weaken healing',radiant_bolt:'Hit rivals · heal allies',mend:'Restore health',
 cleansing_tide:'Heal · clear ailments',clear_sight:'Clear ailments',tailwind:'Help allies move',undertow:'Pull closer',siphon:'Drain health'
};

/** Only suggest a legal action. Unrevealed rival plans never enter the calculation. */
export function towerCue(game:SimState,unit:SimUnit,orders:Order[],danger:ReadonlyMap<string,unknown>,kind:'move'|'cast',spellId:string,revealed?:TeamPlan):PlayCue|undefined{
 if(!game.tower.training||!isAlive(unit)||game.winner!==null)return;
 const queued=orders.find(o=>o.unitId===unit.id);
 if(queued?.cast||queued?.guard)return;
 const ownLane=unit.id.includes(':')?unit.id.split(':')[0]+':':undefined;
 const origin=queued?.move??unit;
 const rivals=game.units.filter(u=>isAlive(u)&&u.owner!==unit.owner).sort((a,b)=>
   (ownLane?Number(b.id.startsWith(ownLane))-Number(a.id.startsWith(ownLane)):0)||distance(a,origin)-distance(b,origin)||a.id.localeCompare(b.id));
 if(!rivals.length)return;
 const options=availableUnitSpellIds(game,unit.id).filter(id=>castAvailability(game,unit.id,id).available);
 const id=kind==='move'?options.find(s=>battleSpell(game,unit.id,s).damage>0)??options[0]:spellId;
 const avoid=new Set([...danger.keys(),...game.units.filter(isAlive).map(where),...orders.filter(o=>o.move&&o.unitId!==unit.id).map(o=>where(o.move!))]);
 if(kind==='move'){
  const direct=rivals[0];
  const desired=Math.max(2,Math.min(4,id?battleSpell(game,unit.id,id).range-1:4));
  const options=legalMoves(game,unit.id).filter(cell=>!avoid.has(where(cell))&&!surfaceTraits(cell).some(t=>t.id==='embers'||t.id==='gloom'));
  const score=(c:SimCell)=>Math.abs(distance(c,direct)-desired)*8+distance(unit,c)*2+Number(isFlooded(c))*2-terrainCover(c)-Number(c.well);
  options.sort((a,b)=>score(a)-score(b)||a.q-b.q||a.r-b.r);
  // A safe landing can still line up the two missiles. Keep that option for
  // deliberate counters, but suggest a clear firing lane first when dodging.
  const volley=[...orders.filter(o=>o.unitId!==unit.id),...(danger.size?(revealed??towerOpeningIntent(game)).orders:[])];
  const shots=volley.some(o=>o.cast);
  let fallback:PlayCue|undefined;
  if(id&&battleSpell(game,unit.id,id).damage>0)for(const at of options.slice(0,8)){
   const legal=legalCasts(game,unit.id,at,id);
   const rival=rivals.find(enemy=>legal.some(p=>same(p,enemy))&&distance(at,enemy)>1);
   if(!rival)continue;
   const move=point(at),label='Move to '+formatTile(move,game.boardRadius);
   if(shots&&plannedProjectileClashes(game,{orders:[...volley,{unitId:unit.id,move,cast:point(rival),spellId:id}]}).some(c=>c.participants.includes(unit.id))){
    fallback??={kind:'move',at:move,label,why:'Shots may meet here'};
    continue;
   }
   return {kind:'move',at:move,label,why:danger.has(where(unit))?'Dodge and get in range':'Then aim at '+name(rival)};
  }
  if(fallback)return fallback;
  const at=options[0];
  if(at)return {kind:'move',at:point(at),label:'Move to '+formatTile(at,game.boardRadius),why:danger.has(where(unit))?'Leave the red area':'Close the distance'};
  return;
 }
 if(!options.includes(id))return;
 const spell=battleSpell(game,unit.id,id),targets=legalCasts(game,unit.id,queued?.move,id);
 const aid=spell.damage===0;
 const friends=game.units.filter(u=>isAlive(u)&&u.owner===unit.owner)
  .sort((a,b)=>(b.maxHp-b.hp)-(a.maxHp-a.hp)||Number(b.id===unit.id)-Number(a.id===unit.id));
 for(const target of aid?friends:rivals){
  const pos=aid?orders.find(o=>o.unitId===target.id)?.move??target:target;
  const near=targets.filter(t=>distance(pos,t)<=Math.max(0,spell.radius??0)).sort((a,b)=>distance(pos,a)-distance(pos,b));
  for(const at of near.slice(0,6)){
   const area=spellArea(game,unit.id,id,at,queued?.move);
   if(!area.some(c=>same(c,pos)))continue;
   const self=target.id===unit.id;
   const label=self?'Aim at self':'Aim at '+name(target);
   return {kind:aid?'aid':'aim',at:point(at),label:same(pos,at)?label:'Aim at '+formatTile(at,game.boardRadius),
    why:!same(pos,at)?name(target)+' in the splash':spellAction[id]??spell.name};
  }
 }
}

export type CounterShot={spellId:string;cue:PlayCue;result:string};
/** Show the alternative to dodging only when the incoming shot really is intercepted. */
export function counterShot(game:SimState,unit:SimUnit,orders:Order[],rival:TeamPlan):CounterShot|undefined{
 if(!game.tower.training||!isAlive(unit)||game.winner!==null||orders.some(o=>o.unitId===unit.id&&(o.move||o.cast||o.guard)))return;
 const [ray]=incomingRay(game,unit,rival);
 if(!ray)return;
 const enemy=game.units.find(u=>u.owner!==unit.owner&&isAlive(u)&&same(u,ray.from));
 if(!enemy)return;
 for(const id of availableUnitSpellIds(game,unit.id)){
  if(!castAvailability(game,unit.id,id).available||!battleSpell(game,unit.id,id).damage||!legalCasts(game,unit.id,undefined,id).some(c=>same(c,enemy)))continue;
  const cast=point(enemy),trial={unitId:unit.id,spellId:id,cast};
  const after=resolveRound(game,[{orders:[...orders.filter(o=>o.unitId!==unit.id),trial]},rival]);
  const clash=after.lastResolution.find(e=>e.kind==='clash'&&e.participants?.includes(unit.id)&&e.participants.includes(enemy.id));
  const mix=clash?.terrain&&combinationById(clash.terrain);
  if(mix&&clash?.meeting)return {spellId:id,result:mix.name,cue:{kind:'aim',at:cast,label:'Aim at '+name(enemy),why:'Shots meet → '+mix.name}};
 }
}

/** Draw the single most relevant incoming line. Danger cells for every shot stay visible. */
export function incomingRay(state:SimState,unit:SimUnit,rival:TeamPlan,after?:SimState):BoardGuide['rays']{
 const relevant=rival.orders.filter(o=>o.cast&&o.spellId&&spellArea(state,o.unitId,o.spellId,o.cast).some(c=>same(c,unit)));
 const shot=relevant.find(o=>o.unitId.split(':')[0]===unit.id.split(':')[0])??relevant[0];
 if(!shot?.cast)return [];
 const from=state.units.find(u=>u.id===shot.unitId);
 const meet=after?.lastResolution.find(e=>e.kind==='clash'&&e.participants?.includes(shot.unitId))?.meeting;
 return from?[{from:point(from),to:meet??point(shot.cast)}]:[];
}

const fieldDescription=(terrain:string)=>towerRule(terrain);
export function towerMoment(state:SimState,actors:readonly string[]):Moment|undefined{
 const events=state.lastResolution,local=new Set(actors);
 const related=events.filter(e=>e.participants?.some(id=>local.has(id))||(e.unitId&&local.has(e.unitId)));
 const clash=related.find(e=>e.kind==='clash');
 if(clash?.terrain){
  const mix=combinationById(clash.terrain);
  if(mix)return {title:mix.name,meeting:clash.meeting,elements:mix.elements,effect:'Shots cancel · '+fieldDescription(mix.id)};
 }
 const problem=related.find(e=>e.kind==='bounce'||e.kind==='fizzle');
 if(problem)return {title:problem.kind==='bounce'?'Move blocked':'Spell lost',elements:[],effect:problem.kind==='bounce'?'Choose different landings':'Check range after moving'};
 if(related.some(e=>e.cause==='link'))return {title:'Linked hit',elements:related.find(e=>e.cause==='link')?.elements??[],effect:'1 Flux each · +1 damage'};
 const shield=related.find(e=>e.kind==='guard'&&e.to&&e.amount);
 if(shield)return {title:'Guard',elements:[],effect:shield.text};
 const bonus=events.find(e=>e.kind==='damage'&&e.breakdown?.sources.some(s=>s.kind==='combo')&&related.some(shot=>shot.kind==='cast'&&shot.to&&shot.to.q===e.q&&shot.to.r===e.r&&shot.owner!==e.owner));
 if(bonus){
  const field=state.cells.find(c=>c.q===bonus.q&&c.r===bonus.r);
  const reaction=combinationById(events.find(e=>e.kind==='reaction'&&e.q===bonus.q&&e.r===bonus.r)?.terrain??'')??(field&&fieldCombination(field));
  const record=bonus.breakdown!;
  const raw=record.sources.filter(s=>s.kind!=='combo').reduce((n,s)=>n+s.amount,0);
  const detail=raw+' damage − '+record.prevented+' blocked + 1 combo = '+record.total+'. A combo lands once per rival, after protection.';
  return {title:reaction?.name??'Combo',elements:reaction?.elements??[],detail:detail+(reaction?' '+fieldCounter(reaction.id):''),effect:(reaction?fieldDescription(reaction.id)+' · ':'')+'Combo +1'};
 }
 const shot=related.find(e=>e.kind==='cast');
 const field=shot?.to&&state.cells.find(c=>same(c,shot.to!));
 if(field){
  const mix=fieldCombination(field);
  if(mix&&mix.elements.length>1)return {title:mix.name,elements:mix.elements,effect:fieldDescription(mix.id)??mix.shortRule};
  const trait=surfaceLine(field);
  if(trait&&field.ttl)return {title:trait[0],effect:trait[1],elements:cellElements(field)};
 }
 const status=related.find(e=>e.status&&e.unitId&&state.units.some(u=>u.id===e.unitId&&u.hp>0&&u.statuses[e.status!]));
 const info=STATUS_DEFINITIONS.find(s=>s.id===status?.status);
 if(info)return {title:info.name,elements:[],effect:info.description.split('.')[0]};
 if(related.some(e=>e.kind==='guard'))return {title:'Guard',elements:[],effect:'Block 1 damage · recover 1 extra Flux'};
 if(shot?.spellId&&spellAction[shot.spellId])return {title:getSpell(shot.spellId).name,elements:[getSpell(shot.spellId).element],effect:spellAction[shot.spellId]};
}

export function surfaceLine(cell:SimCell):[string,string]|undefined{
 if(cell.biome==='ruins'||cell.barrier)return ['Wall','Blocks movement and sight'];
 const mix=fieldCombination(cell);
 if(mix&&mix.elements.length>1)return [mix.name,fieldDescription(mix.id)??mix.shortRule];
 if(isIce(cell))return ['Ice','Slide to the far edge'];
 if(isFlooded(cell))return ['Flood','2 movement to enter or leave'];
 const trait=surfaceTraits(cell)[0];
 if(trait)return [trait.name,({rough:'2 movement to enter or leave',current:'Start here for +1 movement',embers:'End here and take 1 damage',gloom:'Healing reduced by 1',radiance:'Blocks control effects'} as Record<string,string>)[trait.id]??trait.description.split('.')[0]];
 if(cell.well)return ['Spring','Recover extra Flux here'];
 if(cell.height)return ['High ground','+1 reach against lower targets'];
 if(terrainCover(cell))return ['Cover','Absorbs spell damage'];
}
