'use client';
import {spellReadout} from '../../lib/spell-readout';
import {ChampionStage,TechniqueMap} from './ElementShowcase';
import {staminaProfile,spellAP} from '../../lib/tower-stamina';
import {profileSpell,CURRENT_SPELL_MODEL} from '../../lib/spell-profile-v42';
import {firstTechnique} from '../../lib/field-reading';
import {ink} from './CombatText';
import {useRef,useState} from 'react';
import {PLAYABLE_CHAMPIONS,getChampion} from '../../lib/roster-v13';
import {towerHeroStart,TOWER_SOLO_STARTERS,type TowerHeroStart,type TowerRun,type TowerReward} from '../../lib/tower-v23';
import {getSpell,effectiveSpell} from '../../lib/spells-v20';
import {getCreature} from '../../lib/campaign-creatures-v20';
import ChampionFrames from './ChampionFrames';
import CombatCreature from './CombatCreatureV19';
import ElementIcon from './ElementIcon';
import TowerVista from './TowerVista';
import {TowerSpellPreview,TowerBondPreview} from './TowerKitPreviewV23';
import {towerRewardPreview} from '../../lib/tower-reward-preview-v42';
import {recruitCombo,towerRecruitLink} from '../../lib/tower-recipes';
import {towerRule} from '../../lib/tower-elements';
import './tower-steps.css';

const favorites:string[]=TOWER_SOLO_STARTERS.map(p=>p.heroId);
const roster=[...favorites,...PLAYABLE_CHAMPIONS.map(h=>h.id).filter(id=>!favorites.includes(id))];
const pageSize=7;
const championPage=(id:string)=>Math.max(0,Math.floor(roster.indexOf(id)/pageSize));
const portraits=roster.map(id=>({
 id,name:getChampion(id).name,spell:getSpell(towerHeroStart(id).members[0].build.loadout[0]).name
}));
const championDirectory=[...portraits].sort((a,b)=>a.name.localeCompare(b.name,'en'));
const tips:Record<string,string>={
 water_jet:'Soak targets and put out fire.',ember:'Burn targets and leave embers.',stone:'Hit hard and leave rough ground.',
 wither_bolt:'Reduce the healing a rival receives.',gust:'Push a rival away.',radiant_bolt:'Hurt rivals and heal friends.'
};
export default function TowerHero({value,onChange,disabled}:{value:TowerHeroStart;onChange:(hero:TowerHeroStart)=>void;disabled?:boolean}){
 const hero=value.members[0].build,champion=getChampion(hero.championId),technique=firstTechnique(hero),{spell}=technique,ap=staminaProfile(hero);
 const [page,setPage]=useState(()=>championPage(champion.id));
 const pendingFocus=useRef<string|null>(null);
 const pageStart=page*pageSize;
 const tabStop=championPage(champion.id)===page?champion.id:roster[pageStart];
 const pages=Math.ceil(roster.length/pageSize);
 function selectHero(id:string){
  setPage(championPage(id));
  onChange(towerHeroStart(id));
 }
 return <section className="th-hero" aria-label="Choose a champion">
  <div className="th-scene"><TowerVista/><div className="th-actor"><ChampionStage key={champion.id} id={champion.id} name={champion.name} element={spell.element}/></div></div>
  <div className="th-choice">
   <small>Choose your champion</small><h2>{champion.name}</h2><p style={{textTransform:'capitalize'}}>{champion.race}<span tabIndex={0} className="hx-size" data-tip={'Body size · '+ap.stride+' movement effort for 1 AP. '+(ap.stride===3?'Covers more ground.':ap.refresh===4?'Recovers AP faster.':'Banks more AP.')}>{champion.body==='middle'?'Medium':champion.body}</span><span tabIndex={0} className="fs-profile" data-tip={'Stamina · '+ap.max+' action points. Regain '+ap.refresh+' each round. Move up to '+ap.stride+' effort for 1 AP.'}>{ap.max} AP · +{ap.refresh} per round</span></p>
   <div className="hx-affinities" role="group" aria-label="Starting affinities">
    {Object.entries(hero.affinities).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([element,n])=>
     <span key={element} tabIndex={0} data-tip={element[0].toUpperCase()+element.slice(1)+' affinity · '+n+' of 6. Higher ranks strengthen matching spells.'}>
      <ElementIcon element={element as typeof spell.element} size={22}/>{element} <b>{n}</b>
     </span>)}
   </div>
   <div className="th-basic" key={spell.id}>
     <ElementIcon spell={spell} size={34}/>
     <div><strong>{ink(spell.name)}</strong><span className="hx-effect">{spellReadout(spell)}</span><p>{ink(tips[spell.id]??spell.description)}</p>
      <div className="fs-stats"><span data-tip="Action points used to cast">{spellAP(spell.id)} AP</span><span data-tip="Energy used to cast">{spell.cost} {ink('Flux')}</span><span data-tip="Count hexes from your landing to the target">{spell.range} {ink('reach')}</span><span>{technique.area.length===1?'Single target':'Burst'}</span></div>
     </div>
     <TechniqueMap technique={technique}/>
   </div>
   <div className="th-list" role="toolbar" aria-label="Champions" aria-description="Use left and right arrows to choose. Home and End jump to the first and last champion.">
    {portraits.slice(pageStart,pageStart+pageSize).map(({id,name,spell},offset)=><button type="button" key={id} disabled={disabled} aria-pressed={id===champion.id}
      tabIndex={id===tabStop?0:-1} aria-label={name+' · '+spell} data-tip={name+' · '+spell} onClick={()=>selectHero(id)}
      ref={button=>{
       if(button&&pendingFocus.current===id){
        pendingFocus.current=null;
        button.focus({preventScroll:true});
       }
      }}
      onKeyDown={event=>{
       if(disabled||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
       const current=pageStart+offset;
       let next:number;
       switch(event.key){
        case 'ArrowLeft':next=(current+roster.length-1)%roster.length;break;
        case 'ArrowRight':next=(current+1)%roster.length;break;
        case 'Home':next=0;break;
        case 'End':next=roster.length-1;break;
        default:return;
       }
       event.preventDefault();
       if(next!==current)pendingFocus.current=roster[next];
       selectHero(roster[next]);
      }}><ChampionFrames id={id} size={76}/></button>)}
   </div>
   <div className="th-pages"><button type="button" aria-label="Previous champions" disabled={disabled} onClick={()=>setPage((page+pages-1)%pages)}>‹</button>
    <span aria-live="polite">{page+1} / {pages}</span>
    <button type="button" aria-label="More champions" disabled={disabled} onClick={()=>setPage((page+1)%pages)}>›</button>
    <select aria-label="Champion and starting spell" disabled={disabled}
     value={championPage(champion.id)===page?champion.id:''} onChange={event=>selectHero(event.target.value)}>
     <option value="" disabled>All champions</option>
     {championDirectory.map(({id,name,spell})=><option key={id} value={id}>{name} · {spell}</option>)}
    </select>
   </div>
  </div>
 </section>;
}
export function ClimbHint({run}:{run:TowerRun}){
 if(run.starts[0].members.length!==1)return null;
 const upcoming=run.phase==='reward'&&run.floor===1;
 if(!upcoming&&run.phase!=='route')return null;
 if(upcoming||run.floor===2){
  const actor=run.party[0],spell=profileSpell(effectiveSpell(actor.championId,actor.loadout[1],actor.affinities),CURRENT_SPELL_MODEL);
  return <div className="th-hint tc-new" tabIndex={0} data-tip={spell.description}><ElementIcon spell={spell} size={29}/><div>
   <small>{upcoming?'Learn on floor 2':'New spell'}</small><strong>{spell.name}</strong><span className="hx-effect">{spellReadout(spell)}</span></div></div>;
 }
 if(run.floor===3)return <p className="th-hint">Select a champion to swap spells.</p>;
 if(run.floor===4)return <p className="th-hint">Plan each fighter. Aim where rivals will land.</p>;
 return null;
}
export function FirstPrize({run,rewards,onChoose}:{run:TowerRun;rewards:TowerReward[];onChoose:(r:TowerReward)=>void}){
 const hero=run.party[0];
 return <div className="th-prizes" data-lesson={run.floor}>
  {rewards.map(reward=>{
   const actor=reward.actor,pet=actor?.creatureId?getCreature(actor.creatureId):null;
   const element=reward.element,heal=reward.kind==='heal';
   const preview=towerRewardPreview(run,reward),train=preview?.kind==='train'?preview:undefined;
   const boost=train?.spells.find(s=>hero.loadout.slice(0,2).includes(s.id))??train?.spells[0];
   const gain=boost?.changes[0],unlock=train?.unlocks[0],draft=train?.drafts[0];
   const change=gain?.label.match(/^(Centre|Inner|Rim) (.+)$/);
   const stat=change?change[2]:gain?.label??'';
   const label=stat.replace(/ rounds$/,'').replace(/^./,letter=>letter.toUpperCase());
   const target=change?({Centre:'at centre',Inner:'inside',Rim:'at edge'} as Record<string,string>)[change[1]]:'';
   const effect=unlock?unlock.name+' available on floor 3':draft?draft.name+' can appear as a prize':'Higher '+element+' affinity for future spells';
   const trained=element?element[0].toUpperCase()+element.slice(1):'';
   const useFrom=boost?(hero.loadout.slice(0,2).includes(boost.id)?'Floor 2':'Floor 3'):null;
   const primary=getSpell(hero.loadout[0]);
   const pair=actor&&towerRecruitLink(run,actor),combo=actor&&recruitCombo(pair,actor);
   const partner=combo??pair?.partner,mix=pair?.result;
   return <article key={reward.id}>
    {actor?<>{pet?<CombatCreature creatureId={pet.id} size={118}/>:<ChampionFrames id={actor.championId} size={130}/>}
     <h2>{reward.name}</h2><p><span style={{textTransform:'capitalize'}}>{pet?.role??getChampion(actor.championId).race}</span> · {actor.hp} health</p>
     <div className="th-moves">{actor.loadout.map(id=><span key={id} tabIndex={0} data-tip={getSpell(id).description}><ElementIcon spell={getSpell(id)} size={19}/><span>{getSpell(id).name}<small className="hx-effect">{spellReadout(profileSpell(effectiveSpell(actor.championId,id,actor.affinities),CURRENT_SPELL_MODEL))}</small></span></span>)}</div>
     {mix&&partner&&<div className="tc-pair" tabIndex={0} data-tip={primary.name+' + '+partner.name+' · '+towerRule(mix.id)+(combo?'\nCentre both hits on one rival for +1 damage.':'')+(run.variation?'\nLater spell offers favour this pairing.':'')}>
      <strong><ElementIcon spell={primary} size={21}/> + <ElementIcon spell={partner} size={21}/> {mix.name}{combo?' · Combo +1':''}</strong>
      <small>{towerRule(mix.id)}</small>
     </div>}
     {pet&&<TowerBondPreview perkId={pet.perkId}/>}
     <details><summary>Spell details</summary>
      {actor.loadout.map(id=><TowerSpellPreview key={id} spell={effectiveSpell(actor.championId,id,actor.affinities)}/>)}
     </details>
    </>:heal?<><span className="hx-rest"><ChampionFrames id={hero.championId} size={86}/><span aria-hidden="true">♥</span></span><h2>Rest</h2>
     <div className="tc-gain"><strong>{hero.hp} → {Math.min(hero.maxHp??8,hero.hp+(reward.amount??0))} HP</strong><small>{hero.displayName??getChampion(hero.championId).name}</small></div></>:
    <>{element&&<ElementIcon element={element} size={76}/>}<h2>{trained}</h2>
     {train&&<div className="tc-rank"><p>Affinity {train.before} → {train.after}</p>
      <span aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i} data-point={i<train.before?'owned':i<train.after?'gain':'free'}/>)}</span>
     </div>}
     <div className="tc-gain" tabIndex={train?.spells.length?0:undefined} data-tip={train?.spells.map(spell=>spell.name+' · '+spell.changes.map(c=>c.label+' '+c.before+' → '+c.after).join(', ')).join('\n')||undefined}>
      {gain&&boost?<><strong>{boost.name}{useFrom&&<em>{useFrom}</em>}</strong>
       <small>{stat==='Flux'?'Flux cost':label}{target?' '+target:''} · {gain.before} → {gain.after}{stat.endsWith(' rounds')?' turns':''}</small></>:<small>{effect}</small>}
     </div></>}
    <button type="button" className="t22-primary" onClick={()=>onChoose(reward)}>{actor?'Recruit '+reward.name:heal?'Recover '+Math.min((hero.maxHp??8)-hero.hp,reward.amount??0)+' HP':'Train '+trained}</button>
   </article>;
  })}
 </div>
}
