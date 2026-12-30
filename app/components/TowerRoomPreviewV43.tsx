"use client";
import {towerEncounter} from '../../lib/tower-encounters';

import {SideBadge} from './BoardMarks';
import {ink} from './CombatText';
import type {TowerActor,TowerRoom,TowerRun} from '../../lib/tower-v23';
import {towerTuitionActor,isHeroClimb,towerSupplyReward} from '../../lib/tower-v23';
import {towerRoomIntel} from '../../lib/tower-scouting';
import {singleWard} from '../../lib/tower-company';
import {routeClues,campOffer,type RouteClues} from '../../lib/tower-route-view';
import {towerScoutsAvailable,type ScoutNote,type ScoutReport} from '../../lib/tower-scouting-actions';
import {getChampion} from '../../lib/roster-v13';
import {getCreature} from '../../lib/campaign-creatures-v20';
import {getSpell} from '../../lib/spells-v20';
import {provinceForMap,peopleOf,provinceId} from '../../lib/lands';
import {Term} from './GameHints';
import {elementGuide} from '../../lib/trail-guidance';
import ElementIcon from './ElementIcon';
import PixelChampion from './PixelChampion';
import CombatCreature from './CombatCreatureV19';
import {StepIcon} from './TowerSteps';
import './tower-room-preview-v43.css';

export type TowerRoomPreviewProps={
 room:TowerRoom;
 clues?:RouteClues;
 doubleScout?:boolean;regroup?:boolean;splitOption?:boolean;
 run:TowerRun;
 onChoose:(roomId:string)=>void;
 onScout?:(actorId:string,roomId:string)=>void;
 scoutReports?:readonly ScoutReport[];
 scoutFeed?:readonly ScoutNote[];
 cooperative?:boolean;
 actionLabel?:string;
 disabled?:boolean;
 chosen?:boolean;
 scoutingLocked?:boolean;
 encounterCount?:number;
 partyNames?:readonly string[];
};
const actorName=(actor:TowerActor)=>actor.displayName??(actor.creatureId?getCreature(actor.creatureId).name:getChampion(actor.championId).name);
function Portrait({actor,size=40}:{actor:Pick<TowerActor,'championId'|'creatureId'>;size?:number}){
 return actor.creatureId?<CombatCreature creatureId={actor.creatureId} size={size}/>:<PixelChampion id={actor.championId} size={size} paused/>;
}
function KnownFact({report}:{report:ScoutReport}){
 return <span className="trp43-fact" data-fact={report.kind} tabIndex={0} data-tip={report.spellId?getSpell(report.spellId).description:report.label}>
  {report.element&&<ElementIcon element={report.element} size={16}/>}
  {report.detail}
 </span>;
}

/** Room decisions receive only the baseline projection and canonical earned reports. */
export default function TowerRoomPreviewV43({room,run,clues,doubleScout,regroup,splitOption,onChoose,onScout,scoutReports=[],scoutFeed=[],cooperative=false,actionLabel,disabled=false,chosen=false,scoutingLocked=false,encounterCount,partyNames=[]}:TowerRoomPreviewProps){
 const teaching=isHeroClimb(run)&&run.floor===2;
 const intel=towerRoomIntel(room);
 const {reports,notes,known,remaining}=clues??routeClues(run,room,scoutReports,scoutFeed);
 const scouts=towerScoutsAvailable(run),available=new Set(scouts.map(actor=>actor.id)),champions=run.party.filter(actor=>!actor.creatureId);
 const confirmed=reports.length>0;
 const remote=notes.filter(note=>!reports.some(report=>report.id===note.report.id));
 const tollFloor=run.floor===3||run.floor===6;
 const prize=known&&run.fixedRooms?towerSupplyReward({...run,currentRoom:room}):undefined;
 const pathLetter=String.fromCharCode(65+Number(room.id.split('-').at(-1)));
 const title=known?room.name:room.floor===9?'Final room':'Path '+pathLetter;
 const service=intel.profile==='service',payer=towerTuitionActor(run),event=room.kind==='event',canPay=!known||!event||payer.hp>=3;
 const count=encounterCount??intel.enemyCount;
 const knownEnemies=room.enemies.flatMap((enemy,index)=>{
  const facts=reports.filter(report=>report.enemyId===enemy.id),baseline=confirmed&&intel.knownEnemy?.enemyId===enemy.id;
  const identity=baseline||facts.some(report=>report.kind==='identity');
  return baseline||facts.length?[{enemy,index,identity,facts}]:[];
 });
 const ground=reports.find(report=>report.kind==='environment');
 const layout=ground&&room.floor>2&&room.enemies.length?towerEncounter({mapId:room.mapId,environment:room.environment,variation:run.variation,routes:run.drafts&&run.encounters&&run.formation&&room.floor>=5?1:undefined}):undefined;
 const baselineClues=!confirmed?[]:intel.clues.filter(clue=>clue.label!=='Spotted'&&!(event&&clue.label==='Cost'));
 const land=known&&provinceId(room.mapId)!==undefined?provinceForMap(room.mapId):undefined;
 const routes=cooperative&&run.variation===1&&room.floor>1;
 const withFriends=partyNames.length>Number(chosen);
 const alone=routes&&splitOption&&!withFriends;
 const openingWard=known&&!service&&run.formation&&room.floor>2&&!withFriends;
 const wardHint='One squad starts with '+singleWard+' Ward per fighter for up to 3 turns.'+(run.encounters?' Unused block carries over.':' The first damaging volley spends it.')+(run.practice?' With no Ward left, land an attack to gain 1 Ward next turn.':'')+(cooperative?' Joining a friend gives up this protection.':'');
 const soloWarning=alone&&(!known||!service);
 const fullRecovery=run.fixedRooms&&run.floor>2;
 const recovery=fullRecovery?'After a win everyone heals 2 HP, up to maximum. Anyone still below 3 HP returns at 3 or their maximum.':'After a win everyone recovers 1 HP.';
 const benefit=routes&&(regroup?'Regroup · reveal enemy plan':soloWarning?'Only your squad · extra clues':splitOption?'Split · extra clues next floor':undefined);
 const rule=soloWarning?'No friend has picked this door yet. Join a friend to fight together. Clear different rooms to scout two clues in the next fight.':regroup?'After clearing different paths, fight together to reveal one enemy plan in round 1. Meeting at camp keeps this benefit.':'Clear different rooms. Next floor, the first scout of each fight uncovers two clues. Regroup for one free enemy plan.';
 const offer=known&&room.kind==='camp'?campOffer(run,room):undefined;
 const primaryLabel=chosen?'Chosen':!canPay?'Requires 3 HP':actionLabel??(cooperative?'Choose path':known?'Enter':room.floor===9?'Enter final room':'Enter path '+pathLetter);
 return <article className="trp43" tabIndex={-1} data-kind={!known?'hidden':room.floor===9?'boss':room.kind} data-chosen={chosen} aria-label={`${title} room preview${known?' · '+intel.risk:''}`}>
  <header className="trp43-heading">
   <div><span className="trp43-kind">{known?intel.risk:'Unscouted'}</span><h3>{title}</h3></div>
   {chosen?<strong className="trp43-selection">Your destination</strong>:scoutingLocked?<span className="trp43-selection" data-preview="true">Preview</span>:null}
  </header>
  <div className="td-brief" aria-live="polite">
  {land&&<div className="hex-district">
    <div><Term tip={land.lore}>{peopleOf(land)}</Term>{!service&&<span>{land.ground}</span>}</div>
  </div>}
  {known&&notes.length>0&&<span className="hex-byline" tabIndex={0} data-tip="A scout reveals a detail for the whole party.">Scouted by {[...new Set(notes.map(note=>note.name))].join(', ')}</span>}
  {!!partyNames.length&&<p className="trp43-together bm-travel" data-here={chosen} data-tip={benefit?rule:chosen?'Your chosen path':'Choose this path to enter the same room.'}><strong><SideBadge side={chosen?'mine':'ally'}/>{benefit||(chosen?'Here':'Together')}</strong><span>{partyNames.join(' · ')}</span></p>}
  {remote.map(({name,report})=><p className="trp43-together" key={report.id}><strong><SideBadge side="ally"/>{name}’s squad</strong><KnownFact report={report}/></p>)}
  {known&&!service&&<div className="trp43-threats">
   <div className="trp43-section-label"><strong><SideBadge side="foe"/>{count} {count===1?'enemy':'enemies'}</strong>{openingWard?<span tabIndex={0} className="hx-door-ward" data-tip={wardHint}>+{singleWard} Ward</span>:cooperative&&run.fixedRooms?<span tabIndex={0} data-tip="Same rivals and prizes, however many friends join.">Fixed room</span>:cooperative&&<span data-tip="Squads choosing the same room fight together. Each squad brings its own foes.">{encounterCount===undefined?'Your squad':'Together'}</span>}</div>
   {!!knownEnemies.length&&<div className="trp43-enemies" data-side="foe">{knownEnemies.map(({enemy,index,identity,facts})=>{
    const health=facts.find(report=>report.kind==='health'),affinities=facts.filter(report=>report.kind==='affinity'),spells=facts.filter(report=>report.kind==='spell'),identityReport=facts.find(report=>report.kind==='identity');
    const identityDetail=identityReport?.detail.split(' · ').slice(1).join(' · ')??(enemy.creatureId?'Elemental':'Champion');
    return <section className="trp43-enemy" key={enemy.id} aria-label={`Known details for enemy ${index+1}`}>
     <header>
      {identity?<Portrait actor={enemy} size={64}/>:<span className="trp43-unseen" aria-hidden="true">?</span>}
      <span className="trp43-enemy-copy"><strong>{identity?actorName(enemy):`Enemy ${index+1}`}</strong>{identity&&<small>Enemy {index+1} · {identityDetail}</small>}</span>
      {health&&<b className="trp43-health">{ink(health.detail)}</b>}
     </header>
     {!!affinities.length&&<div className="trp43-facts" aria-label={`Known affinities for enemy ${index+1}`}>{affinities.map(report=><KnownFact key={report.id} report={report}/>)}</div>}
     {!!spells.length&&<div className="trp43-facts trp43-spells" aria-label={`Known spells for enemy ${index+1}`}><small>Spells</small>{spells.map(report=><KnownFact key={report.id} report={report}/>)}</div>}
    </section>;
   })}</div>}
  </div>}
  {!!baselineClues.length&&<dl className="trp43-clues">{baselineClues.map((clue,index)=><div key={`${clue.label}-${index}`}><dt>{clue.elements?'Elements':<Term tip={clue.detail}>{clue.label}</Term>}</dt><dd>{clue.elements?clue.elements.map(element=><span key={element} tabIndex={0} data-tip={element+' · '+elementGuide[element]}><ElementIcon element={element} size={20} label={element}/></span>):null}</dd></div>)}</dl>}
  {ground&&<dl className="trp43-clues"><div><dt>Terrain</dt><dd><Term tip={layout?.hint??ground.detail}>{layout?.name??{plain:'Clear',flooded:run.fixedRooms?'River · slows crossing':'Flood · slower movement',embers:run.fixedRooms?'Ember banks · safe gap':'Embers · burning ground',draft:run.fixedRooms?'Wind lane · extra move':'Current · extra movement'}[room.environment]}</Term></dd></div></dl>}
  {routes&&room.floor<9&&!partyNames.length&&(!doubleScout||splitOption)&&<span className="hx-trail" data-split={!!splitOption} tabIndex={0} data-tip={rule}>
    {benefit||'Split for extra clues next floor'}
   </span>}
   {!known&&<><span className="hex-road-hint">{scouts.length?(doubleScout?'This floor · 2 clues per fight':cooperative?'One shared clue per champion':'One clue per champion this floor'):cooperative?'Wait for a clue or choose a path.':'No scouts left this floor.'}</span>
   {tollFloor&&<small>Some paths cost 2 HP.</small>}</>}
  </div>
  {(!known||!service)&&onScout&&scouts.length>0&&<section className="trp43-scouting" aria-label="Champion scouts">
   <div className="trp43-section-label"><strong><Term tip="Each living champion can scout once per floor. Your whole team sees the discovery.">Scout</Term> <span>{scouts.length} left</span></strong></div>
   <div className="trp43-scouts">{champions.map(actor=>{
    const ready=available.has(actor.id),exhausted=!remaining,blocked=disabled||scoutingLocked||!ready||exhausted;
    const explanation=scoutingLocked?'Withdraw your destination before scouting.':!ready?(actor.hp<=0?'Defeated champions cannot scout.':'Already scouted this floor.'):exhausted?'The remaining details stay hidden until you enter.':doubleScout&&!known?'Split paths earned a second clue when you scout a fight.':`Reveal one random detail with ${actorName(actor)}.`;
    return <button type="button" key={actor.id} data-ready={ready} data-first-scout={teaching&&ready&&!known} disabled={blocked} data-tip={explanation} aria-label={`Scout ${title} with ${actorName(actor)}`} onClick={()=>onScout(actor.id,room.id)}><Portrait actor={actor} size={28}/><span>{actorName(actor)}<small>{ready?(exhausted?'Done':'Scout'):(actor.hp<=0?'Defeated':'Used')}</small></span>{ready&&!blocked&&<StepIcon kind="scout"/>}</button>;
   })}</div>
   {!champions.length&&<small>Champions can scout.</small>}
  </section>}
  {known&&<div className="trp43-reward" tabIndex={0} data-tip={service||room.floor===9?intel.reward:[prize?.description,teaching?room.description:intel.reward,!teaching&&recovery].filter(Boolean).join(' ')}><strong>{service?'Offer':prize?'Choice':'Reward'}</strong> <span>{offer?offer:prize?prize.name+(room.kind==='elite'?' · double training':' · or train'):teaching?run.fixedRooms&&room.kind==='elite'?'3 recruits · pick 1 · +1 HP':'New ally · +1 health':room.kind==='recruit'?'Recruit':event?run.fixedRooms?'Spell or training':'Spell, training or recruit':room.kind==='camp'?'Rest':room.floor===9?'Victory':room.kind==='elite'?'Spell loot · better training':'Spell loot · pick a reward'}{!service&&!teaching&&room.floor<9&&(fullRecovery?' · +2 HP':' · +1 HP')}</span></div>}
  {known&&event&&<p className="trp43-cost" data-blocked={!canPay}><strong>2 HP · {actorName(payer)}</strong><span>{canPay?`${payer.hp} → ${payer.hp-2} HP`:`${payer.hp} HP · needs 3`}</span></p>}
  <button type="button" className="t22-primary trp43-enter" data-together={cooperative&&!chosen&&partyNames.length>0&&canPay} data-tip={known?undefined:tollFloor?'An event costs 2 health.':'Enter without scouting.'} disabled={disabled||chosen||!canPay} aria-label={!known&&!cooperative?primaryLabel:`${primaryLabel} · ${title}`} onClick={()=>onChoose(room.id)}>{primaryLabel}{chosen&&<span aria-hidden="true">✓</span>}</button>
 </article>;
}
