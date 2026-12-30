"use client";
import {spellReadout} from '../../lib/spell-readout';

import {definitions,Term} from './GameHints';
import {elementGuide} from '../../lib/trail-guidance';
import {TowerSupplies,TowerSupplyRecipient} from './TowerSuppliesV45';
import {towerCharm,towerScrollSpell,carryTowerSupplies} from '../../lib/tower-supplies-v45';
import {useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import TowerRouteChoices from './TowerRouteMap';
import {TOWER_STARTERS,TOWER_SESSION_KEY,createTowerRun,towerRoomChoices,towerRewardChoices,chooseTowerRoom,towerBattleConfig,finishTowerBattle,claimTowerReward,towerAvailableSpells,updateTowerLoadout,createTowerSession,restoreTowerSession,type TowerRun,type TowerRoom,type TowerReward,type TowerSession,type TowerActor,updateTowerBuild,type TowerBuild,type TowerHeroStart,towerHeroStart,founderFrom,isHeroClimb,towerReplaceableActors,transferTowerSupply} from '../../lib/tower-v23';
import {createTowerBattle,type SimState,type TeamPlan} from '../../lib/tactics-v22';
import {readCampaignStorage,writeCampaignStorage} from '../../lib/campaign-storage-v20';
import {getChampion,affinityTotal} from '../../lib/roster-v13';
import {getCreature,CREATURE_PERKS,CREATURES} from '../../lib/campaign-creatures-v20';
import {effectiveSpell,getSpell,getSignature,spellAccess,type Spell} from '../../lib/spells-v20';
import type {Element} from '../../lib/game';
import ChampionFrames from './ChampionFrames';
import CombatCreature from './CombatCreatureV19';
import ElementIcon from './ElementIcon';
import {prizePair} from '../../lib/tower-prize-pair';
import {quickSwap,spellJob} from '../../lib/tower-prize-draft';
import {reactionCue} from '../../lib/turn-counterplay';
import {towerRule} from '../../lib/tower-elements';
import SpellFootprint,{SHAPE_NAME} from './SpellFootprint';
import TowerBattle from './TowerBattleV23';
import TowerCharacterBuilder from './TowerCharacterBuilderV23';
import '../visual-tokens.css';
import './tower-v22.css';
import './tower-v23.css';
import './tower-resume-context.css';
import TowerHero,{FirstPrize,ClimbHint} from './TowerHero';
import TowerMode from './TowerModeV41';
import {linkedSeed,shareTowerMap} from '../../lib/tower-seed';
import {persistClimb} from '../../lib/tower-checkpoint';
import {TowerSpellPreview,TowerBondPreview} from './TowerKitPreviewV23';
import './tower-menu-v39.css';
import {towerRoomIntel} from '../../lib/tower-scouting';
import {TowerRoomReport} from './TowerScouting';
import {CombatReferenceButton} from './CombatReference';
import {scoutTowerRoom,towerScoutsAvailable,towerScoutReports,towerScoutOptions,type ScoutReport} from '../../lib/tower-scouting-actions';
import {towerRewardPreview,type TowerRewardPreview,type TrainingSpellChange} from '../../lib/tower-reward-preview-v42';
import './tower-reward-v42.css';
import './tower-route-shell-v43.css';
import {CURRENT_SPELL_MODEL,profileSpell,spellProfileLabel,type SpellModel} from '../../lib/spell-profile-v42';
import {profiledEffectLabel} from '../../lib/spell-profile-label-v42';
import SpellProfile from './SpellProfileV42';
import TowerVista from './TowerVista';
import {towerLearningNotice,towerRecruitComparison} from '../../lib/tower-choice-v44';
import './tower-experience-v44.css';
import './tower-dusk.css';

const ELEMENTS:Element[]=['fire','water','earth','air','light','dark'];
const cap=(value:string)=>value.charAt(0).toUpperCase()+value.slice(1);
const actorName=(actor:TowerActor)=>actor.displayName??(actor.creatureId?getCreature(actor.creatureId).name:getChampion(actor.championId).name);
const actorIdentity=(actor:TowerActor)=>actor.creatureId?`${cap(getCreature(actor.creatureId).strengthClass)} · ${cap(getCreature(actor.creatureId).role)}`:getChampion(actor.championId).race;
const roomLabel=(room:TowerRoom)=>room.floor===9?'Boss':({combat:'Battle',elite:'Elite',camp:'Rest',event:'Odd company',recruit:'Recruit'} as const)[room.kind];
const previousKey=TOWER_SESSION_KEY+'-previous';
function ShareMap({seed}:{seed:string}){
 const [copied,setCopied]=useState(false),[manual,setManual]=useState('');
 async function copy(){
  const url=shareTowerMap(location.origin,seed);
  try{await navigator.clipboard.writeText(url);setCopied(true)}
  catch{setManual(url)}
 }
 return manual?<input readOnly aria-label="Map link" autoFocus value={manual} onFocus={e=>e.target.select()}/>:
  <button type="button" aria-live="polite" onClick={copy} data-tip="Same map, fresh climb. The link only contains the seed.">{copied?'Map link copied':'Copy map link'}</button>;
}
const freshSeed=()=>`tower-${Math.random().toString(36).slice(2,8)}`;
function storageRead(key:string){try{return readCampaignStorage(key,localStorage,sessionStorage)}catch{return null}}
function storageWrite(key:string,value:string){try{return writeCampaignStorage(key,value,localStorage,sessionStorage)}catch{return false}}

function Portrait({actor,size=64}:{actor:TowerActor;size?:number}){return actor.creatureId?<CombatCreature creatureId={actor.creatureId} size={size}/>:<ChampionFrames id={actor.championId} size={size}/>;}
function Affinities({actor}:{actor:TowerActor}){return <span className="t22-affinities">{ELEMENTS.filter(element=>actor.affinities[element]).map(element=><span key={element} tabIndex={0} data-tip={`${cap(element)} ${actor.affinities[element]} · ${elementGuide[element]} ${definitions.Affinity}`}><ElementIcon element={element} label={cap(element)} size={18}/><b>{actor.affinities[element]}</b></span>)}</span>;}
function Health({actor}:{actor:TowerActor}){const maxHp=actor.maxHp??8;return <span className="t22-health"><span className="t22-health-track" aria-hidden="true"><i style={{'--health':`${Math.max(0,actor.hp)/maxHp*100}%`} as CSSProperties}/></span><b>{actor.hp}/{maxHp} <small>HP</small></b></span>;}
function CreatureBond({actor}:{actor:TowerActor}){if(!actor.creatureId)return null;const perk=CREATURE_PERKS.find(entry=>entry.id===getCreature(actor.creatureId!).perkId);return perk?<details className="t22-bond"><summary data-tip={perk.description}>{perk.name}</summary><p>{perk.description}</p></details>:null;}
export function RoomMark({kind}:{kind:TowerRoom['kind']|'boss'}){const paths={combat:'M5 3h4v4h4v4h4v4h4v4h-4v-4h-4v-4H9V7H5zM3 17h4v4H3zM5 15h4v4H5zM17 3h4v4h-4v4h-4V7h4z',elite:'M3 3h4v4h4V3h4v4h4V3h3v11h-4v6H7v-6H3zM7 11v3h3v-3zM16 11v3h3v-3z',boss:'M3 3h4v4h4V3h4v4h4V3h3v11h-4v6H7v-6H3zM7 11v3h3v-3zM16 11v3h3v-3z',camp:'M3 18h18v3H3zM6 14h3v-4h3V3h3v7h3v7H6z',event:'M9 2h9v3h3v6h-3v3h-3v3h-3v-6h6V5h-6v3H6V5h3zM12 20h3v3h-3z',recruit:'M9 2h6v7H9zM5 11h14v8h-4v4H9v-4H5zM1 9h3v5H1zM20 9h3v5h-3z'};return <svg className="t22-room-mark" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" shapeRendering="crispEdges"><path d={paths[kind]} fill="currentColor" fillRule="evenodd"/></svg>;}

function BattleResumeContext({battle}:{battle:SimState|null|undefined}){
 if(!battle)return null;
 const enemyIds=new Set(battle.tower.enemies.map(enemy=>enemy.id));
 const foes=battle.units.filter(unit=>enemyIds.has(unit.id)&&unit.hp>0);
 const description=foes.length===0?'No foes remain':`${foes.length} ${foes.length===1?'foe':'foes'} remain`;
 return <div className="t22-pause-context" role="group" aria-label="Saved battle status">
  <div className="td-rivals" aria-hidden="true"><TowerVista/>{[0,1].map(side=><div key={side}>{battle.units.filter(u=>u.owner===side&&u.hp>0).slice(0,3).map(u=>u.creatureId?<CombatCreature creatureId={u.creatureId} key={u.id} size={128} facing={side?6:2}/>:<ChampionFrames key={u.id} id={u.championId} size={128} facing={side?6:2}/>)}</div>)}</div>
  <p className="t22-pause-status"><b>Round {battle.round}</b><span aria-hidden="true">·</span><span>{description}</span></p>
  {foes.length>0&&<div className="t22-pause-foes" role="group" aria-label="Remaining foes">{foes.slice(0,5).map(foe=><span key={foe.id} className="t22-pause-foe" role="img" aria-label={`${actorName(foe)}, ${foe.hp} of ${foe.maxHp} health`} data-tip={`${actorName(foe)} · ${foe.hp}/${foe.maxHp} HP`}>
   <span aria-hidden="true"><Portrait actor={foe} size={48}/></span>
   <span className="t22-pause-foe-health" aria-hidden="true"><i style={{'--health':`${Math.max(0,foe.hp)/foe.maxHp*100}%`} as CSSProperties}/></span>
  </span>)}{foes.length>5&&<span className="t22-pause-overflow" role="img" aria-label={`${foes.length-5} more foes`}>+{foes.length-5}</span>}</div>}
 </div>;
}

export function TowerDialog({open,title,onClose,children,className=''}:{open:boolean;title:string;onClose:()=>void;children:ReactNode;className?:string}){
 const ref=useRef<HTMLDialogElement|null>(null),trigger=useRef<HTMLElement|null>(null);
 useEffect(()=>{const dialog=ref.current;if(open&&!dialog?.open){trigger.current=document.activeElement as HTMLElement;dialog?.showModal()}else if(!open&&dialog?.open){dialog.close();trigger.current?.focus()}},[open]);
 return <dialog ref={ref} className={`t22-dialog ${className}`} aria-label={title} onCancel={event=>{event.preventDefault();onClose()}} onClick={event=>{if(event.target===ref.current){const box=ref.current.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)onClose()}}}><header><h2>{title}</h2><button type="button" className="t22-close" aria-label={`Close ${title}`} onClick={onClose}>×</button></header>{children}</dialog>;
}

export function TowerStarterPicker({starterId,onSelect}:{starterId:string;onSelect:(id:string)=>void}){return <div className="t22-starters" role="group" aria-label="Starting party">{TOWER_STARTERS.map(starter=><button type="button" key={starter.id} className="t22-starter" aria-pressed={starterId===starter.id} onClick={()=>onSelect(starter.id)}><span className="t22-starter-portraits">{starter.party.map(actor=><Portrait actor={actor} key={actor.id} size={84}/>)}</span><span className="t22-starter-name"><strong>{starter.name}</strong><span aria-hidden="true">{starterId===starter.id?'✓':'○'}</span></span><span className="t22-starter-copy">{starter.description}</span><Affinities actor={starter.party[0]}/></button>)}</div>;}

export function TowerRouteProgress({run}:{run:TowerRun}){return <ol className="t22-route-progress" aria-label="Tower floors">{Array.from({length:9},(_,index)=>{const floor=index+1,completed=run.history.find(room=>room.floor===floor),current=run.floor===floor&&run.phase!=='won';return <li key={floor} data-complete={!!completed} data-current={current} aria-current={current?'step':undefined} data-tip={completed?`Floor ${floor}: ${completed.name}`:`Floor ${floor}`}><span aria-hidden="true">{completed?'✓':floor}</span><span className="t22-sr">{completed?`Floor ${floor}, ${completed.name}, complete`:`Floor ${floor}${current?', current':''}`}</span></li>})}</ol>;}

function SpellInfo({spell:base,spellModel=CURRENT_SPELL_MODEL}:{spell:Spell;spellModel?:SpellModel|null}){const spell=profileSpell(base,spellModel??undefined);return <div className="t22-spell-info"><header><ElementIcon element={spell.element} spell={spell} size={28}/><h3>{spell.name}</h3><b>{spell.cost} <small><Term>Flux</Term></small></b></header><div className="t22-spell-stats"><span><SpellFootprint shape={spell.shape}/>{spellProfileLabel(spell)||SHAPE_NAME[spell.shape]}</span><span><Term>Reach</Term> {spell.range}</span><span tabIndex={0} data-tip={definitions.Cooldown}>{spell.cooldown?`${spell.cooldown} round cooldown`:'No cooldown'}</span></div><SpellProfile spell={spell}/><p>{profiledEffectLabel(spell)}</p>{spell.counterplay&&<small>{spell.counterplay}</small>}</div>;}

export function TowerEnemyInspection({actor,spellModel=CURRENT_SPELL_MODEL}:{actor:TowerActor;spellModel?:SpellModel|null}){
 const signature=actor.creatureId?null:getSignature(actor.championId),signatureReady=signature&&spellAccess(actor.championId,signature.id,actor.affinities,[]).unlocked;
 const spells=[...new Set([...actor.loadout,...(signatureReady?[signature.id]:[])])].map(id=>effectiveSpell(actor.championId,id,actor.affinities));
 return <section className="t22-enemy-inspection" aria-label="Enemy details"><div className="t22-loadout-actor"><Portrait actor={actor} size={76}/><div><strong>{actorName(actor)}</strong><small>{actorIdentity(actor)} · {actor.maxFlux??6} maximum Flux</small><Affinities actor={actor}/></div><Health actor={actor}/></div><CreatureBond actor={actor}/><div className="t22-enemy-spells" aria-label="Enemy spell kit">{spells.map(spell=><article key={spell.id} data-spell-id={spell.id}>{signature?.id===spell.id&&<span className="t22-enemy-signature">Creator signature</span>}<SpellInfo spell={spell} spellModel={spellModel}/></article>)}</div></section>;
}

export function TowerLoadout({run,actor,onChange,initialSpellId,spellModel=CURRENT_SPELL_MODEL}:{run:TowerRun;actor:TowerActor;onChange:(loadout:string[])=>void;initialSpellId?:string;spellModel?:SpellModel|null}){
 const [slot,setSlot]=useState(0),[selected,setSelected]=useState(initialSpellId??actor.loadout[0]),[query,setQuery]=useState(''),[page,setPage]=useState(0),[notice,setNotice]=useState('');
 const [reorder,setReorder]=useState(false);
 const book=useMemo(()=>towerAvailableSpells(run,actor.id).map(base=>{
  const spell=effectiveSpell(actor.championId,base.id,actor.affinities);
  const effect=spellReadout(profileSpell(spell,spellModel??undefined)),job=spellJob(spell);
  return {spell,effect,job,search:[spell.name,spell.element,effect,job,spell.description].join(' ').toLowerCase()};
 }),[run,actor.id,actor.championId,actor.affinities,spellModel]);
 const available=book.filter(({spell,search})=>query.trim()?search.includes(query.trim().toLowerCase()):actor.loadout.includes(spell.id)===reorder);
 const pages=Math.max(1,Math.ceil(available.length/6)),shownPage=Math.min(page,pages-1),candidate=effectiveSpell(actor.championId,selected,actor.affinities),equipped=actor.loadout.indexOf(selected),locked=run.phase!=='route'||!!actor.creatureId||isHeroClimb(run)&&run.floor<=2;
 const old=getSpell(actor.loadout[slot]);
 const swap=useMemo(()=>!locked&&equipped<0?prizePair(run,actor.id,selected,old.id):undefined,[run,actor.id,selected,old.id,equipped,locked]);
 const reaction=swap?.link&&reactionCue(swap.link.result.id);
 const signature=effectiveSpell(actor.championId,getSignature(actor.championId).id,actor.affinities),signatureAccess=spellAccess(actor.championId,signature.id,actor.affinities,run.learnedSpells);
 function equip(){const next=[...actor.loadout];if(equipped>=0)next[equipped]=next[slot];next[slot]=selected;onChange(next);setNotice(equipped>=0?`Slots ${slot+1} and ${equipped+1} swapped.`:`${candidate.name} equipped in slot ${slot+1}.`)}
 return <div className="t22-loadout"><div className="t22-loadout-actor"><Portrait actor={actor} size={64}/><div><strong>{actorName(actor)}</strong><small>{actorIdentity(actor)}</small><Affinities actor={actor}/></div><Health actor={actor}/></div>
  <div className="t22-equipped" role="group" aria-label={actor.creatureId?'Creature spells':'Four equipped spells'}>{actor.loadout.map((id,index)=>{const spell=getSpell(id);return <button key={index} type="button" aria-pressed={slot===index} aria-label={`${locked?'Inspect':'Replace'} spell ${index+1}: ${spell.name}`} onClick={()=>{setSlot(index);setNotice('');if(locked||equipped===slot)setSelected(id)}}><small>{index+1}</small><ElementIcon element={spell.element} spell={spell} size={22}/><strong>{spell.name}<span className="hx-effect">{spellReadout(profileSpell(effectiveSpell(actor.championId,id,actor.affinities),spellModel??undefined))}</span></strong></button>})}</div>
  {!actor.creatureId&&<div className="t22-native-signature" data-signature-ready={signatureAccess.unlocked}><ElementIcon spell={signature} size={20}/><span><Term>Signature</Term> · {signature.name} · {signatureAccess.unlocked?`${signature.cost} Flux`:`Requires ${signatureAccess.requiredAffinity} ${cap(signature.element)} · locked`}</span></div>}
  {locked&&<p className="t22-muted">{actor.creatureId?'Creature spells are fixed. Their native technique is always available.':run.phase==='reward'?'Claim a reward to change spells before the next room.':run.phase==='battle'?'Finish this battle to change spells.':'This run has ended.'}</p>}<CreatureBond actor={actor}/>
  <div className="t22-library prize-book">
   {!actor.creatureId&&<section aria-label="Run spell library">
    <div className="prize-book-tools">
     <label className="t22-label">Spellbook
      <input type="search" placeholder="Find spell or effect" value={query} onChange={event=>{setQuery(event.target.value);setPage(0)}}/>
     </label>
     {!locked&&<button type="button" aria-pressed={reorder} onClick={()=>{setReorder(!reorder);setQuery('');setPage(0);setSelected(old.id);setNotice('')}}>{reorder?'Back to book':'Reorder'}</button>}
    </div>
    {!available.length?<p className="t22-muted">{query.trim()?'No spells match.':'All ready spells are equipped.'}</p>:
     <div className="t22-library-grid">{available.slice(shownPage*6,shownPage*6+6).map(({spell,effect,job})=>
      <button type="button" key={spell.id} aria-pressed={selected===spell.id} onClick={()=>{setSelected(spell.id);setNotice('')}}>
       <ElementIcon spell={spell} size={24}/><span><strong>{spell.name}</strong><small className="hx-effect">{effect}</small>
       <small>{actor.loadout.includes(spell.id)?'Slot '+(actor.loadout.indexOf(spell.id)+1):job+' · '+spell.cost+' Flux'}</small></span>
      </button>)}</div>}
    {pages>1&&<nav className="t22-pages" aria-label="Spell pages">
     <button type="button" aria-label="Previous spell page" disabled={shownPage===0} onClick={()=>setPage(shownPage-1)}>←</button>
     <span>{shownPage+1} / {pages}</span>
     <button type="button" aria-label="Next spell page" disabled={shownPage+1>=pages} onClick={()=>setPage(shownPage+1)}>→</button>
    </nav>}
   </section>}
   <section aria-label="Selected spell">
    <SpellInfo spell={candidate} spellModel={spellModel}/>
    {swap?.link&&swap.partner&&<p className="prize-pair-note" tabIndex={0} data-tip={towerRule(swap.link.result.id)}>
     {swap.gained?'New pair · ':''}{actorName(swap.partner)}’s {swap.link.partner.name} → <b>{swap.link.result.name}</b>
     {reaction&&<small>{reaction.effect}</small>}
    </p>}
    {!!swap?.lost.length&&<p className="prize-pair-loss">Pair lost · {swap.lost.map(field=>field.name).join(' · ')}</p>}
    {!locked&&equipped!==slot&&<button type="button" className="t22-primary t22-equip" onClick={equip}>
     {equipped>=0?'Swap '+candidate.name+' with '+old.name:'Replace '+old.name+' with '+candidate.name}
    </button>}
    {notice&&<p role="status" className="t22-saved">{notice}</p>}
   </section>
  </div>
 </div>;
}

export function TowerRoomChoices({rooms,onChoose,leadHp=8,eventAllowed=leadHp>=3,eventCostLabel,run,onScout,scoutReports=[],cooperative=false}:{rooms:TowerRoom[];onChoose:(id:string)=>void;onInspect?:(actor:TowerActor)=>void;leadHp?:number;eventAllowed?:boolean;eventCostLabel?:string;run?:TowerRun;onScout?:(actorId:string,roomId:string)=>void;scoutReports?:readonly ScoutReport[];cooperative?:boolean}){
 const scouts=run?towerScoutsAvailable(run):[],nextScout=scouts[0],champions=run?.party.filter(actor=>!actor.creatureId)??[],canScoutHere=rooms.length>0;
 return <>{run&&onScout&&canScoutHere&&<div className="t23-scout-budget" aria-label="Champion scouts"><strong>{scouts.length} {scouts.length===1?'scout':'scouts'} left</strong><span>One detail per champion</span><div>{champions.map(actor=><span key={actor.id} data-ready={scouts.some(scout=>scout.id===actor.id)}>{actorName(actor)} · {scouts.some(scout=>scout.id===actor.id)?'ready':'used'}</span>)}</div>{!champions.length&&<small>Recruit a champion to scout.</small>}</div>}
 <div className="t22-choices">{rooms.map(room=>{const intel=towerRoomIntel(room),reports=run?towerScoutReports(run,room.id,scoutReports):[],options=run?towerScoutOptions(run,room.id,scoutReports):null;
 if(run&&!reports.length){
  const path='Path '+String.fromCharCode(65+Number(room.id.split('-').at(-1)));
  return <article className="t22-choice t22-room" data-kind="hidden" key={room.id}>
   <h3>{path}</h3>
   {onScout&&<button type="button" className="t23-scout-action" disabled={!nextScout||!options?.canScout} aria-label={`Scout ${path}${nextScout?` with ${actorName(nextScout)}`:''}`} onClick={()=>nextScout&&onScout(nextScout.id,room.id)}>{nextScout?`Scout · ${actorName(nextScout)}`:'No scouts left'}</button>}
   <button type="button" className="t22-primary" onClick={()=>onChoose(room.id)}>Enter blind</button>
  </article>;
 }
 return <article className="t22-choice t22-room" data-kind={room.floor===9?'boss':room.kind} key={room.id}>
  <header><RoomMark kind={room.floor===9?'boss':room.kind}/><span>{roomLabel(room)}</span></header><h3>{room.name}</h3>
  <TowerRoomReport room={room} scoutReports={reports} cooperative={cooperative}/>
  {onScout&&run&&intel.profile!=='service'&&<button type="button" className="t23-scout-action" disabled={!nextScout||!options?.canScout} aria-label={`Scout ${room.name}${nextScout?` with ${actorName(nextScout)}`:''}`} onClick={()=>nextScout&&onScout(nextScout.id,room.id)}>{!options?.remaining?'Remaining details concealed':nextScout?`Scout · ${actorName(nextScout)}`:'No scouts left'}</button>}
  <p className="t22-room-effect t23-room-reward"><strong>{intel.profile==='service'?'Offer':'Reward'}</strong>{intel.reward}</p>
  {room.kind==='event'&&eventCostLabel&&<p className="t22-room-effect">{eventCostLabel}</p>}
  <button type="button" className="t22-primary" disabled={room.kind==='event'&&!eventAllowed} aria-label={`Enter ${room.name}`} onClick={()=>onChoose(room.id)}>{room.kind==='event'&&!eventAllowed?'Requires 3 health':'Enter room'} <span aria-hidden="true">→</span></button>
 </article>})}</div></>;
}

function RewardArt({reward}:{reward:TowerReward}){if(reward.actor)return <Portrait actor={reward.actor} size={94}/>;if(reward.spellId)return <ElementIcon spell={getSpell(reward.spellId)} size={54}/>;if(reward.element)return <ElementIcon element={reward.element} size={54}/>;return <RoomMark kind="camp"/>;}
function TrainingChange({spell}:{spell:TrainingSpellChange}){
 const [main,...other]=spell.changes;
 const detail=spell.changes.map(change=>change.label+' '+change.before+' → '+change.after).join('\n');
 const zones=/^(Centre|Inner|Rim) /;
 const sameChange=other.length&&zones.test(main.label)&&other.every(change=>
  zones.test(change.label)&&change.label.replace(zones,'')===main.label.replace(zones,'')&&change.after-change.before===main.after-main.before);
 return <li className="tr42-spell-change">
  <strong>{spell.name}</strong>
  {!other.length?<span><small>{main.label} <b>{main.before} → {main.after}</b></small></span>:
   <details>
    <summary data-tip={detail}>{sameChange?<><b>+{main.after-main.before}</b> {main.label.replace(zones,'')} · {other.length===2?'all zones':spell.changes.map(c=>c.label.split(' ')[0].toLowerCase()).join(' + ')}</>:
     <>{main.label} <b>{main.before} → {main.after}</b> · +{other.length} more</>}</summary>
    {spell.changes.map(change=><small key={change.label}>{change.label} <b>{change.before} → {change.after}</b></small>)}
   </details>}
 </li>;
}
export function TowerRewardConsequences({preview}:{preview:TowerRewardPreview}){
 if(preview.kind==='heal')return <section className="tr42-consequences" aria-label="Recovery result">
  <strong className="tr42-summary" tabIndex={preview.unused?0:undefined} data-tip={preview.unused?preview.unused+' recovery unused at full health':undefined}>+{preview.total} HP for the party</strong>
  <ul>{preview.fighters.map(actor=><li key={actor.id}><strong>{actor.name}</strong><span><span>{actor.before} → <b>{actor.after}</b>/{actor.maxHp} HP</span><small>{actor.gain?`+${actor.gain}`:'Full health'}</small></span></li>)}</ul>
 </section>;
 if(preview.kind==='train')return <section className="tr42-consequences" aria-label="Affinity result">
  <strong className="tr42-summary">{preview.name}<span><ElementIcon element={preview.element} size={18}/>{cap(preview.element)} {preview.before} → {preview.after}</span></strong>
  {preview.spells.length?<ul aria-label="Equipped spell improvements">{preview.spells.map(spell=><TrainingChange key={spell.id} spell={spell}/>)}</ul>:!preview.unlocks.length&&<small className="tr42-note">No equipped spell changes yet.</small>}
  {preview.unlocks.length>0&&<div className="tr42-unlocks"><strong>Ready now</strong>{preview.unlocks.map(spell=><span key={spell.id}>{spell.name}<small>{spell.signature?'Signature':'Equip from book'} · {spell.cost} Flux</small></span>)}</div>}
  {!!preview.drafts.length&&<details className="tr42-drafts" aria-label="Newly eligible spell drafts">
   <summary>Possible future spells · {preview.drafts.length}</summary>
   <ul>{preview.drafts.map(spell=><li key={spell.id} tabIndex={0} aria-label={`${spell.name}, ${spell.cost} Flux. ${profiledEffectLabel(spell)}`} data-tip={`${spell.cost} Flux · ${profiledEffectLabel(spell)}`}><ElementIcon spell={spell} size={18}/><strong>{spell.name}</strong><small>{spell.cost} Flux</small></li>)}</ul>
  </details>}
 </section>;
 return <section className="tr42-consequences" aria-label="Spell recipients">
  <strong className="tr42-summary">Who can use it</strong>
  <ul>{preview.recipients.map(actor=><li key={actor.id} data-eligible={actor.eligible}><strong>{actor.name}</strong><span>{actor.eligible?<><b>{actor.cost} Flux</b><small>{actor.signature?'Signature slot':'Ready to equip'}</small></>:<small>{actor.reason}</small>}</span></li>)}</ul>
 </section>;
}
function SpellPrize({run,reward,preview,choose}:{run:TowerRun;reward:TowerReward;preview:Extract<TowerRewardPreview,{kind:'spell'}>;choose:(actorId?:string,swap?:string)=>void}){
 const options=preview.recipients.filter(a=>a.eligible&&!a.signature).flatMap(recipient=>{
  const actor=run.party.find(a=>a.id===recipient.id);
  if(!actor||actor.creatureId)return [];
  return actor.loadout.map(id=>({id,actor,label:recipient.name+' · '+getSpell(id).name}));
 });
 const [pick,setPick]=useState('');
 const selected=pick?options[Number(pick)]:undefined;
 const recipient=preview.recipients.find(r=>r.id===selected?.actor.id)??preview.recipients.find(r=>r.eligible);
 const caster=run.party.find(a=>a.id===recipient?.id);
 const found=caster?effectiveSpell(caster.championId,reward.spellId!,caster.affinities):getSpell(reward.spellId!);
 const fast=useMemo(()=>!selected&&caster?quickSwap(run,caster,found.id):undefined,[run,caster,found.id,selected]);
 const pairing=useMemo(()=>caster?prizePair(run,caster.id,found.id,selected?.id):undefined,[run,caster,found.id,selected?.id]);
 const {partnerIds=[],link,partner,gained,lost=[]}=pairing??{};
 const cue=link&&reactionCue(link.result.id);
 const mixHint=partner&&link?[
  selected?'Overlap both casts on clear ground.':'If equipped, overlap both casts on clear ground.',
  (gained?'New pair · ':'')+actorName(partner)+' · '+found.name+' + '+link.partner.name+' = '+link.result.name+' · '+towerRule(link.result.id),
  cue?.answer,
 ].filter(Boolean).join('\n'):undefined;
 const replaces=selected&&effectiveSpell(selected.actor.championId,selected.id,selected.actor.affinities);
 return <>
  <section className="prize-cast" aria-live="polite" aria-label="Spell preview" data-caster={caster?.id}>
   <strong>{recipient?.name??'Base spell'}{partner&&<span className="prize-ally"> with {actorName(partner)}</span>}</strong>
   <TowerSpellPreview spell={found} partnerIds={partnerIds}/>
   {partner&&link&&<div className="prize-link" tabIndex={0} role="group" data-tip={mixHint} aria-label={mixHint}>
    <ElementIcon spell={link.partner} size={18}/> + {link.partner.name} = <b>{link.result.name}</b>
    {gained&&<span className="prize-new">New pair</span>}
    {cue&&<span className="prize-use">{cue.effect}</span>}
   </div>}
   {lost.length>0&&<span className="prize-loss" tabIndex={0} data-tip="This swap removes the last equipped pair for each field shown. You can put the old spell back later.">
    {lost.length===1?'Pair lost':'Pairs lost'} · {lost.map(field=>field.name).join(' · ')}
   </span>}
   {replaces&&<div className="prize-change" aria-label="Swap comparison">
    <span>Flux <b>{replaces.cost} → {found.cost}</b></span><span>Reach <b>{replaces.range} → {found.range}</b></span>
   </div>}
  </section>
  {preview.recipients.length>1&&<details className="prize-casters"><summary>Other champions</summary><TowerRewardConsequences preview={preview}/></details>}
  {options.length>0&&<label className="hx-slot" data-tip="Choose a specific slot. Replaced spells stay in your book.">Replace
   <select value={pick} onChange={event=>setPick(event.target.value)}><option value="">Choose a slot…</option>
    {options.map((o,i)=><option key={o.actor.id+o.id} value={String(i)}>{o.label}</option>)}
   </select>
  </label>}
  <div className="prize-actions">
   {fast&&caster&&<button type="button" className="prize-equip" data-tip={actorName(caster)+' · '+fast.name+' → '+found.name+'\n'+fast.name+' stays in your book. Equipped pairings stay available.'}
    aria-label={'Learn '+found.name+' for '+actorName(caster)+' and replace '+fast.name} onClick={()=>choose(caster.id,fast.id)}>Equip over {fast.name}</button>}
   <button type="button" className="t22-primary" data-tip={selected?'The old spell stays in your book.':'Keep equipped spells. Swap from your book between rooms.'}
    onClick={()=>choose(selected?.actor.id,selected?.id)}>{selected?'Learn & equip':'Learn only'}</button>
  </div>
 </>;
}
export function ReplacementDetails({run,actor,choice}:{run:TowerRun;actor:TowerActor;choice:TowerReward}){
 const option=choice.actor&&towerRecruitComparison(run,choice.actor).find(o=>o.replaceId===actor.id);
 const keep=[actor.charmId&&towerCharm(actor.charmId).name,actor.scrollSpellId&&getSpell(actor.scrollSpellId).name+' scroll'].filter(Boolean);
 if(!option)return null;
 return <span className="hx-replace">
  <strong>Replace {actorName(actor)}</strong>
  <small>{actor.hp}/{actor.maxHp??8} → {choice.actor!.hp}/{choice.actor!.maxHp??8} HP</small>
  {option.lostBonds.length>0&&<small>Lose {option.lostBonds.join(', ')}</small>}
  {option.gainedBonds.length>0&&<small>Gain {option.gainedBonds.join(', ')}</small>}
  {!!keep.length&&<small>Keep {keep.join(' + ')}</small>}
 </span>;
}

export function FinishTrail({run}:{run:TowerRun}){
 const rooms=[...run.history];
 if(run.phase==='lost'&&run.currentRoom&&!rooms.some(r=>r.id===run.currentRoom?.id))rooms.push(run.currentRoom);
 return <section className="hx-run-record" aria-label="Run record">
  <strong>Seed <code>{run.seed}</code></strong>
  <ol aria-label="Your route">{rooms.map(room=>{
   const stopped=run.phase==='lost'&&room.floor===run.floor;
   const lane=String.fromCharCode(65+Number(room.id.split('-').at(-1)));
   const note=['Floor '+room.floor+' · '+room.name,room.kind==='elite'?'Elite':undefined,room.enemies.map(actorName).join(' · '),stopped?'Defeated':undefined].filter(Boolean).join('\n');
   return <li key={room.id} tabIndex={0} data-tip={note} aria-label={note} data-stopped={stopped}>
    <small>{room.floor}</small><b>{room.floor===9?'★':lane}</b>
   </li>;
  })}</ol>
  <span>{run.history.length}/9 cleared · {run.learnedSpells.length} spells</span>
 </section>;
}

export function TowerRewardChoices({run,rewards,onChoose}:{run:TowerRun;rewards:TowerReward[];onChoose:(reward:TowerReward,recipientActorId?:string,swapSpellId?:string)=>void}){
 if(isHeroClimb(run)&&run.floor<=2)return <FirstPrize run={run} rewards={rewards} onChoose={onChoose}/>;
 return <div className="t22-choices">{rewards.map(reward=>{
  const caster=run.party.find(actor=>actor.id===reward.actorId)??run.party[0],actor=reward.actor,creature=actor?.creatureId?getCreature(actor.creatureId):null;
  const signature=actor&&!creature?effectiveSpell(actor.championId,getSignature(actor.championId).id,actor.affinities):null,signatureAccess=actor&&signature?spellAccess(actor.championId,signature.id,actor.affinities):null;
  const consequences=towerRewardPreview(run,reward);
  return <article className="t22-choice t22-reward" data-kind={reward.kind} key={reward.id}>
   <header><span><Term>{{spell:'Spell',train:'Affinity',heal:'Recovery',recruit:'Companion',charm:'Charm',scroll:'Scroll'}[reward.kind]}</Term></span>
    {reward.spellId&&<span className="prize-job">{spellJob(getSpell(reward.spellId))}</span>}
   </header>
   <div className="t22-reward-art"><RewardArt reward={reward}/></div><h3 tabIndex={consequences?undefined:0} data-tip={consequences?undefined:reward.description}>{reward.name}</h3>
   {!consequences&&<p className="t22-room-effect">{reward.kind==='scroll'?'One free cast · any affinity. Replaces your spell for that turn.':reward.description}</p>}
   {reward.spellId&&consequences?.kind!=='spell'&&<TowerSpellPreview spell={reward.kind==='scroll'?towerScrollSpell(reward.spellId,CURRENT_SPELL_MODEL):effectiveSpell(caster.championId,reward.spellId,caster.affinities)}/>}
   {consequences&&consequences.kind!=='spell'&&<TowerRewardConsequences preview={consequences}/>}
   {actor&&<><Affinities actor={actor}/><small className="t22-recruit-stats">{actorIdentity(actor)} · {actor.maxHp??8} <Term>HP</Term> · {actor.maxFlux??6} <Term>Flux</Term>{creature&&<span className="t39-creature-elements">{creature.elements.map(cap).join(' · ')}</span>}</small><div className="t39-recruit-kit" aria-label={`${reward.name} moves`}>{actor.loadout.map(id=><TowerSpellPreview key={id} spell={effectiveSpell(actor.championId,id,actor.affinities)}/>)}{signature&&signatureAccess&&<TowerSpellPreview spell={signature} note={signatureAccess.unlocked?'Signature':`Signature · requires ${signatureAccess.requiredAffinity} ${cap(signature.element)}`}/>}</div>{creature&&<TowerBondPreview perkId={creature.perkId}/>}</>}
   {actor&&<section className="t44-recruit-comparison" aria-label="Recruit comparison">{towerRecruitComparison(run,actor).map(option=><div key={option.replaceId??'add'}><strong>{option.label}</strong><span>{option.healthCapacity>=0?'+':''}{option.healthCapacity} maximum HP · {option.affinity>=0?'+':''}{option.affinity} affinity</span>{option.gainedBonds.length>0&&<small>Enables {option.gainedBonds.join(' · ')}</small>}{option.lostBonds.length>0&&<small>Loses {option.lostBonds.join(' · ')}</small>}</div>)}</section>}
   {reward.flavor&&<details className="t39-flavor"><summary>About {reward.name}</summary><p>{reward.flavor}</p></details>}
   {consequences?.kind==='spell'?<SpellPrize key={reward.id} run={run} reward={reward} preview={consequences} choose={(id,swap)=>onChoose(reward,id,swap)}/>:reward.kind==='charm'||reward.kind==='scroll'?<TowerSupplyRecipient party={run.party} reward={reward} onChoose={id=>onChoose(reward,id)}/>:<button type="button" className="t22-primary" onClick={()=>onChoose(reward)}>{reward.kind==='recruit'&&run.party.length===3?'Choose who leaves':reward.kind==='spell'?'Learn spell':reward.kind==='recruit'?'Recruit':reward.kind==='heal'?'Recover':'Train'} <span aria-hidden="true">→</span></button>}
  </article>;
 })}</div>;
}

export default function TowerGameV23(){
 const [session,setSession]=useState<TowerSession|null>(null),[loaded,setLoaded]=useState(false),[screen,setScreen]=useState<'route'|'battle'>('route'),[seed,setSeed]=useState(''),[startTeam,setStartTeam]=useState<TowerHeroStart>(()=>towerHeroStart()),[error,setError]=useState(''),[saveWarning,setSaveWarning]=useState(''),[notice,setNotice]=useState(''),[actorId,setActorId]=useState<string|null>(null),[enemyInspection,setEnemyInspection]=useState<TowerActor|null>(null),[initialSpellId,setInitialSpellId]=useState<string>(),[recruit,setRecruit]=useState<TowerReward|null>(null),[confirmRestart,setConfirmRestart]=useState(false),[rules,setRules]=useState(false),[importDraft,setImportDraft]=useState<TowerSession|null>(null),[backupError,setBackupError]=useState('');
 const [buildActorId,setBuildActorId]=useState<string|null>(null),[legacyAvailable,setLegacyAvailable]=useState(false);
 const importVersion=useRef(0),saveAllowed=useRef(true),heading=useRef<HTMLHeadingElement|null>(null),run=session?.run,partyDisplay=run?.party.map(member=>{const current=session?.battle?.units.find(unit=>unit.owner===0&&unit.id===member.id);return current?{...carryTowerSupplies(member,current.spentScroll),hp:current.hp}:member})??[],actor=partyDisplay.find(member=>member.id===actorId),active=!!run&&run.phase!=='won'&&run.phase!=='lost';
 const savedText=useRef<string|null>(null);
 const [hasPrevious,setHasPrevious]=useState(false),[mapLink,setMapLink]=useState('');
 useEffect(()=>{
  let linked:string|undefined;
  try{linked=linkedSeed(location.search)}catch(problem){setError((problem as Error).message)}
  setSeed(linked??freshSeed());setMapLink(linked??'');
  setHasPrevious(!!storageRead(previousKey));
  setLegacyAvailable(!!storageRead('hex-confluence-tower-v22'));
  const raw=storageRead(TOWER_SESSION_KEY);
  savedText.current=raw;
  if(raw)try{
   const saved=restoreTowerSession(raw);
   setSession(saved);setStartTeam(founderFrom(saved.run.starts[0]));
   if(linked&&linked!==saved.run.seed)setConfirmRestart(true);
   else{
    setSeed(saved.run.seed);
    if(saved.battle&&saved.run.phase==='battle')setScreen('battle');
   }
  }catch{
   const kept=storageWrite(`${TOWER_SESSION_KEY}-recovery-${Date.now()}`,raw);
   saveAllowed.current=kept;
   setSaveWarning(kept?'The unreadable save was kept for recovery.':'Unreadable save preserved. This tab will not overwrite it.');
  }
  setLoaded(true);
 },[]);
 function clearMapLink(){
  setMapLink('');
  const url=new URL(location.href);
  if(url.searchParams.has('seed')){
   url.searchParams.delete('seed');
   history.replaceState(history.state,'',url);
  }
 }
 function closeRestart(){
  setConfirmRestart(false);
  if(mapLink&&run){
   clearMapLink();setSeed(run.seed);setStartTeam(founderFrom(run.starts[0]));
   if(session?.battle)setScreen('battle');
  }
 }
 function save(next:TowerSession,replace=false){
  if(saveAllowed.current){
   const text=JSON.stringify(next),prior=replace&&session?JSON.stringify(session):undefined;
   const result=persistClimb({read:storageRead,write:storageWrite},TOWER_SESSION_KEY,savedText.current,text,prior);
   if(result==='backup')throw new Error('Cannot keep the previous climb. Export it and free storage before starting over.');
   if(result==='changed'){
    const warning='Another tab changed this climb. Export your turn under Rules or reload to use the saved turn.';
    if(replace)throw new Error(warning);
    saveAllowed.current=false;setSaveWarning(warning);
   }else if(result==='saved'){
    savedText.current=text;
    if(prior)setHasPrevious(true);
    try{
     setSaveWarning(sessionStorage.getItem(TOWER_SESSION_KEY)!==null||sessionStorage.getItem(previousKey)!==null
      ?'A climb is saved for this tab only. Export it under Rules before closing.':'');
    }catch{}
   }else{
    if(replace&&session)throw new Error('Storage is full. Your current climb is still open.');
    setSaveWarning('Progress cannot be saved. Keep this tab open or export a backup under Rules.');
   }
  }else if(replace&&session)throw new Error('Export this climb under Rules before reloading. The saved version has changed.');
  setSession(next);setError('');
 }
 function previewPrevious(){
  importVersion.current++;setImportDraft(null);setBackupError('');
  try{
   const raw=storageRead(previousKey);
   if(!raw)throw new Error('The previous climb is no longer available.');
   setImportDraft(restoreTowerSession(raw));
  }catch(problem){setBackupError((problem as Error).message)}
 }
 function closeRules(){importVersion.current++;setImportDraft(null);setBackupError('');setRules(false)}
 function exportBackup(){if(!session)return;try{const text=JSON.stringify(createTowerSession(session.run,session.battle,session.plan,session.previous),null,2),url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=`hex-tower-${session.run.seed.toLowerCase().replaceAll(' ','-')}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setBackupError('')}catch(problem){setBackupError((problem as Error).message)}}
 async function readBackup(file?:File){const version=++importVersion.current;setImportDraft(null);setBackupError('');if(!file)return;try{if(file.size>8000000)throw new Error('Choose a tower save smaller than 8 MB.');const saved=restoreTowerSession(await file.text());if(saved.run.mode!=='solo')throw new Error('Rejoin cooperative climbs with their room code.');if(version===importVersion.current)setImportDraft(saved)}catch(problem){if(version===importVersion.current)setBackupError((problem as Error).message)}}
 function importBackup(){if(!importDraft)return;try{const prior=session?JSON.stringify(session):storageRead(TOWER_SESSION_KEY);if(prior&&!storageWrite(`${TOWER_SESSION_KEY}-before-import`,prior))throw new Error('The current save could not be preserved. Export it before importing.');saveAllowed.current=true;save(importDraft,true);clearMapLink();setSeed(importDraft.run.seed);setStartTeam(founderFrom(importDraft.run.starts[0]));setScreen('route');setActorId(null);setRecruit(null);setNotice('Climb loaded.');closeRules();moveFocus()}catch(problem){setBackupError((problem as Error).message)}}
 function safely(action:()=>void){try{action()}catch(problem){setError((problem as Error).message)}}
 function moveFocus(){requestAnimationFrame(()=>heading.current?.focus())}
 function start(sameSeed=false){safely(()=>{const first=createTowerRun(sameSeed&&run?run.seed:seed,sameSeed&&run?founderFrom(run.starts[0]):startTeam);
 const next=chooseTowerRoom(first,towerRoomChoices(first)[0].id);save(createTowerSession(next),true);clearMapLink();setScreen('battle');setActorId(null);setInitialSpellId(undefined);setConfirmRestart(false);setNotice('');moveFocus()})}
 function scout(actorId:string,roomId:string){if(!run)return;safely(()=>{const next=scoutTowerRoom(run,actorId,roomId);save(createTowerSession(next));setNotice('')})}
 function enter(id:string){if(!run)return;safely(()=>{const next=chooseTowerRoom(run,id),battle=next.phase==='battle'?createTowerBattle(towerBattleConfig(next)):null;save(createTowerSession(next,battle));setNotice('');if(battle)setScreen('battle');else moveFocus()})}
 function battleChange(battle:SimState,plan:TeamPlan,previous?:SimState){if(!run)return;safely(()=>save(createTowerSession(run,battle,plan,previous)))}
 function finishBattle(){if(!run||!session?.battle)return;safely(()=>{const next=finishTowerBattle(run,session.battle);save(createTowerSession(next));setNotice(isHeroClimb(run)&&run.floor<=2?'':towerLearningNotice(next,run.learnedSpells));setScreen('route');moveFocus()})}
 function claim(reward:TowerReward,replaceActorId?:string,recipientActorId?:string,swapSpellId?:string){if(!run)return;safely(()=>{if(reward.kind==='recruit'&&run.party.length===3&&!replaceActorId){setRecruit(reward);return}const next=claimTowerReward(run,reward.id,replaceActorId,recipientActorId,swapSpellId);save(createTowerSession(next));setRecruit(null);setNotice(isHeroClimb(run)&&run.floor<=2?'':swapSpellId?`${reward.name} equipped.`:reward.kind==='spell'?`${reward.name} learned.`:reward.kind==='recruit'?`${reward.name} joined the party.`:reward.description);moveFocus()})}
 function editLoadout(loadout:string[]){if(!run||!actor)return;safely(()=>save(createTowerSession(updateTowerLoadout(run,actor.id,loadout),session?.battle??null,session?.plan,session?.previous)))}
 const rooms=run?.phase==='route'?towerRoomChoices(run):[],rewards=run?.phase==='reward'?towerRewardChoices(run):[],configuredActor=run?.party.find(member=>member.id===buildActorId);
 function saveBuild(build:TowerBuild){if(run&&configuredActor)safely(()=>{save(createTowerSession(updateTowerBuild(run,configuredActor.id,build)));setBuildActorId(null);setNotice(`${build.name} updated.`)})}
 const configuration=<TowerHero value={startTeam} onChange={setStartTeam}/>;
 if(screen==='battle'&&session?.battle&&run)return <><TowerBattle battle={session.battle} plan={session.plan} previous={session.previous} onChange={battleChange} onFinish={finishBattle} onExit={()=>setScreen('route')} finalRoom={run.floor===9} title={`Floor ${run.floor} · ${run.currentRoom?.name??'Battle'}`}/>{saveWarning&&<p className="t22-battle-save" role="status">{saveWarning}</p>}{error&&<p className="t22-battle-save t22-error" role="alert">{error}</p>}</>;
 return <main className={`t22-game tactics t39-menu td-night${run?.phase==='route'?' t43-route-screen':run?' td-between':''}`}><header className="t22-header"><a href="/" aria-label="HEX Tactics home">← Home</a><strong><svg className="td-turret" viewBox="0 0 16 18" aria-hidden="true"><path fill="currentColor" d="M7 0h1v5H7ZM8 1h6v2h-4v1H8Z M2 5h3v2h2V5h2v2h2V5h3v5h-1v1h-1v4h2v2H2v-2h2v-4H3v-1H2Z"/><path d="M7 12h2v5H7Z" fill="#16293a"/></svg>Tower</strong><TowerMode seed={mapLink||undefined}/><nav aria-label="Tower options"><CombatReferenceButton spellModel={run?.phase==='battle'?session?.battle?.spellModel:CURRENT_SPELL_MODEL} tower/><button type="button" onClick={()=>setRules(true)}>Rules</button>{run&&<button type="button" onClick={()=>setConfirmRestart(true)}>New run</button>}</nav></header>
  {saveWarning&&<p className="t22-banner t22-warning" role="status">{saveWarning}</p>}{error&&<p className="t22-banner t22-error" role="alert">{error}</p>}
  {!loaded?<div className="t22-loading" role="status">Opening tower…</div>:!run?<section className="th-setup"><h1 className="td-sr">Choose your champion</h1>{configuration}<div className="th-start"><form onSubmit={event=>{event.preventDefault();start()}}><details><summary>{mapLink?`Map · ${seed}`:'Map seed'}</summary><label className="t22-label">Seed<input aria-label="Tower seed" value={seed} onChange={event=>setSeed(event.target.value)} maxLength={24} autoCapitalize="none" autoComplete="off" spellCheck={false}/></label><button type="button" className="t22-seed-shuffle" aria-label="Choose a new seed" onClick={()=>setSeed(freshSeed())}>↻</button></details><button type="submit" className="t22-primary" disabled={!seed.trim()}>Start climb</button></form></div>{legacyAvailable&&<p><a className="t22-legacy-link" href="/tower/legacy-v22">Continue your previous tower run</a></p>}</section>:<>
   {run.phase!=='route'&&<TowerVista chart/>}<section className="t22-run-heading"><div><span className="t22-floor-label">{run.phase==='won'?'Floor 9':run.phase==='lost'?`Stopped on floor ${run.floor}`:`Floor ${run.floor} of 9`}</span><h1 ref={heading} tabIndex={-1}>{run.phase==='won'?'Tower complete':run.phase==='lost'?'Defeat':run.phase==='battle'?run.currentRoom?.name:run.phase==='reward'?isHeroClimb(run)&&run.floor===2?'Choose your first ally':run.currentRoom?.kind==='combat'||run.currentRoom?.kind==='elite'?'Choose a reward':run.currentRoom?.name:'Choose a room'}</h1></div><div className="t22-seed-readout"><span>Seed</span><code>{run.seed}</code></div>{run.phase!=='route'&&<TowerRouteProgress run={run}/>}</section>
   <div className="t22-run-layout"><aside className="t22-party" aria-label="Your party"><header><h2>{run.party.length===1?'Your champion':'Party'}</h2>{run.party.length>1&&<span>{run.party.length}/3</span>}</header><ClimbHint run={run}/><div className="t22-party-members">{partyDisplay.map(member=><button type="button" key={member.id} className="t22-party-member" disabled={isHeroClimb(run)&&run.floor<=2} onClick={()=>{setInitialSpellId(undefined);setActorId(member.id)}} aria-label={`${actorName(member)}, ${member.hp} of ${member.maxHp} health.${isHeroClimb(run)&&run.floor<=2?'':member.creatureId?' View techniques.':' View and change spells.'}`}><Portrait actor={member} size={70}/><span className="t22-party-copy"><strong>{actorName(member)}</strong><small>{actorIdentity(member)}</small><Health actor={member}/>{isHeroClimb(run)&&run.floor<=2?<small>{getSpell(member.loadout[0]).name}</small>:<Affinities actor={member}/>} </span><span className="t22-party-open" aria-hidden="true">›</span></button>)}</div>{!!run.history.length&&<details className="t22-run-history"><summary>{run.history.length} {run.history.length===1?'room':'rooms'} cleared</summary><ol>{run.history.map(room=><li key={room.id}><b>{room.floor}</b><span>{room.name}</span><small>{roomLabel(room)}</small></li>)}</ol></details>}</aside>
    <section className="t22-floor-content" aria-label="Current floor">{notice&&<div className="t22-notice" role="status"><span>{notice}</span><button type="button" aria-label="Dismiss update" onClick={()=>setNotice('')}>×</button></div>}
     {run.phase==='route'&&<><TowerRouteChoices run={run} onScout={scout} onChoose={enter}/></>}
     {run.phase==='reward'&&<><TowerRewardChoices run={run} rewards={rewards} onChoose={(reward,recipient,swap)=>claim(reward,undefined,recipient,swap)}/></>}
     {run.phase==='battle'&&<article className="t22-pause"><RoomMark kind={run.currentRoom?.kind??'combat'}/><h2>Battle paused</h2><p className="td-sr">Your orders and the latest round are saved.</p><BattleResumeContext battle={session?.battle}/><button type="button" className="t22-primary" onClick={()=>setScreen('battle')}>Resume battle</button></article>}
     {(run.phase==='won'||run.phase==='lost')&&<article className="t22-summary"><div className="t22-summary-portraits">{run.party.map(member=><Portrait key={member.id} actor={member} size={100}/>)}</div><h2>{run.phase==='won'?'Tower cleared':'Party defeated'}</h2><FinishTrail run={run}/><div className="t22-summary-actions"><button type="button" className="t22-primary" onClick={()=>start(true)}>Retry this seed</button><button type="button" onClick={()=>{setSeed(freshSeed());setConfirmRestart(true)}}>New climb</button><ShareMap key={run.seed} seed={run.seed}/></div></article>}
    </section></div>
  </>}
  <TowerDialog open={!!actor} title={actor?`${actorName(actor)} · spells`:'Spells'} onClose={()=>{setActorId(null);setInitialSpellId(undefined)}} className="t22-spell-dialog">{actor&&run&&run.phase==='route'&&!actor.creatureId&&<button type="button" className="t22-secondary" onClick={()=>{setBuildActorId(actor.id);setActorId(null)}}>Reassign affinities & spells</button>}{actor&&run&&<TowerSupplies actor={actor} party={run.party} editable={run.phase==='route'} onTransfer={(target,slot)=>safely(()=>save(createTowerSession(transferTowerSupply(run,actor.id,target,slot))))}/>} {actor&&run&&<TowerLoadout key={`${actor.id}:${initialSpellId??''}`} initialSpellId={initialSpellId} run={run} actor={actor} spellModel={run.phase==='battle'?session?.battle?.spellModel??null:CURRENT_SPELL_MODEL} onChange={editLoadout}/>}</TowerDialog>
  <TowerDialog open={!!buildActorId} title="Reconfigure champion" onClose={()=>setBuildActorId(null)} className="t22-build-dialog">{configuredActor&&<TowerCharacterBuilder key={configuredActor.id} initial={{championId:configuredActor.championId,name:actorName(configuredActor),affinities:configuredActor.affinities,loadout:configuredActor.loadout}} budget={affinityTotal(configuredActor.affinities)} learnedSpells={run?.learnedSpells??[]} allowIdentity={false} onSave={saveBuild} onCancel={()=>setBuildActorId(null)}/>}</TowerDialog>
  <TowerDialog open={!!enemyInspection} title={enemyInspection?`${actorName(enemyInspection)} · enemy`:"Enemy"} onClose={()=>setEnemyInspection(null)} className="t22-enemy-dialog">{enemyInspection&&<TowerEnemyInspection actor={enemyInspection} spellModel={run?.phase==='battle'?session?.battle?.spellModel??null:CURRENT_SPELL_MODEL}/>}</TowerDialog>
  <TowerDialog open={!!recruit} title="Make room in the party" onClose={()=>setRecruit(null)}><p>{recruit?.name} can join if a companion leaves. Your starting champions stay.</p><div className="t22-replacements">{(run?towerReplaceableActors(run):[]).map(member=><button type="button" key={member.id} onClick={()=>recruit&&claim(recruit,member.id)}><Portrait actor={member} size={64}/><ReplacementDetails run={run!} actor={member} choice={recruit!}/></button>)}</div><button type="button" className="t22-secondary" onClick={()=>setRecruit(null)}>Keep the party · choose another reward</button></TowerDialog>
  <TowerDialog open={confirmRestart} title={mapLink?`Play ${mapLink}?`:active?'Start a new climb?':'Choose your next climb'} onClose={closeRestart} className="t22-restart-dialog"><p>{active?`Your current climb (${run?.seed}) will be kept under Rules as the previous climb.`:'A new seed changes the rooms, enemies and rewards.'}</p>{error&&<p role="alert">{error}</p>}{configuration}<label className="t22-label">Seed<input aria-label="New tower seed" value={seed} onChange={event=>setSeed(event.target.value)} maxLength={24} autoCapitalize="none" autoComplete="off" spellCheck={false}/></label><div className="t22-dialog-actions">{mapLink?<button type="button" onClick={closeRestart}>Keep my climb</button>:<button type="button" onClick={()=>setSeed(freshSeed())}>Different seed</button>}<button type="button" className="t22-primary" disabled={!seed.trim()} onClick={()=>start()}>Start climb</button></div></TowerDialog>
  <TowerDialog open={rules} title="Rules & saves" onClose={closeRules}><ol className="t22-rules"><li>Start with one champion and one spell. Learn a second spell after your first win. Recruit an ally after your second.</li><li><strong>Scout or enter blind.</strong> Each living champion scouts once per floor. Friends see the same discovery. An event costs your first fighter 2 HP and requires 3 HP to enter.</li><li><strong>Health carries over.</strong> {session?.run.fixedRooms?'Heal 1 HP after each opening duel. Later victories restore 2 HP and bring fallen or badly hurt allies back to at least 3 HP.':'Everyone recovers 1 HP after a win.'}</li><li><strong>Gear.</strong> Each fighter carries one <Term>Charm</Term> and one <Term>Scroll</Term>. Replacing either discards the old one.</li><li><strong>Combat.</strong> Everyone moves first, then spells fly together. Defeat the enemy team.</li><li><strong>Seed and saves.</strong> Room and reward choices stay fixed when you reload. Tower progress is separate from the story.</li></ol>{legacyAvailable&&<p><a href="/tower/legacy-v22">Continue your previous tower run</a></p>}<section className="t22-backups" aria-label="Tower saves"><h3>Tower saves</h3><p>Progress stays in this browser. Export a backup to continue on another device.</p><p><a href="/saves">All saves &amp; seats</a></p>{backupError&&<p className="t22-error" role="alert">{backupError}</p>}{run&&<ShareMap key={run.seed} seed={run.seed}/>}{hasPrevious&&<button type="button" onClick={previewPrevious}>Previous climb</button>}<button type="button" onClick={exportBackup} disabled={!session}>Export tower save</button><label className="t22-label">Import tower save<input type="file" accept=".json,application/json" onChange={event=>{const file=event.target.files?.[0];event.target.value='';void readBackup(file)}}/></label>{importDraft&&<div className="t22-import-preview"><strong>{importDraft.run.seed} · Floor {importDraft.run.floor}</strong><p>{importDraft.run.party.map(actorName).join(' · ')}<br/>{importDraft.run.phase==='battle'?`Round ${importDraft.battle?.round} battle` : cap(importDraft.run.phase)} · {importDraft.run.learnedSpells.length} known spells</p><button type="button" className="t22-primary" onClick={importBackup}>Load this climb</button><button type="button" onClick={()=>{importVersion.current++;setImportDraft(null)}}>Cancel</button></div>}</section><button type="button" className="t22-primary" onClick={closeRules}>Close</button></TowerDialog>
 </main>;
}
