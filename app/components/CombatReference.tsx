"use client";

import {ink} from './CombatText';
import {formationTip,healTip,wardDetail} from '../../lib/tower-company';
import {PROVINCES,provinceArt,peopleOf} from '../../lib/lands';
import {useEffect,useId,useImperativeHandle,type Ref,useMemo,useRef,useState,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
import type {Element} from '../../lib/game';
import {MixTable} from './FieldSignal';
import {towerRule,fieldCounter,fieldAnswer} from '../../lib/tower-elements';
import {ELEMENT_ORDER,ingredients} from '../../lib/element-rules';
import {REFERENCE_TABS,REFERENCE_ELEMENTS,REFERENCE_STATUSES,REFERENCE_GROUND,REFERENCE_PURPOSES,combinationSummary,elementName,filterReferenceInteractions,filterReferenceSpells,referenceSpellRow,referenceStatusDetail,statusDuration,referenceMixtureTactics,referenceFormRows,type ReferenceCaster,type ReferenceTab,type SpellReferenceFilter,type ReferencePurpose} from '../../lib/combat-reference';
import ElementIcon from './ElementIcon';
import './combat-reference.css';
import {durationGuide,CURRENT_SPELL_MODEL,type SpellModel} from '../../lib/spell-profile-v42';
import SpellProfile from './SpellProfileV42';
import {COMBAT_CLOCK} from '../../lib/combat-consequence-v44';
import {getSpell} from '../../lib/spells-v20';
import {BattleInsight} from './BattleInsightV24';

export type CombatReferenceProps={initialTab?:ReferenceTab;initialField?:string;formation?:boolean;stage?:number;spellIds?:readonly string[];caster?:ReferenceCaster;tower?:boolean;pace?:1;spellModel?:SpellModel};
const LABELS:Record<ReferenceTab,string>={elements:'Elements',interactions:'Mixtures',spells:'Spells',forms:'Map & aim',statuses:'Statuses'};
const PAGE_SIZE=8;

function Recipe({elements}:{elements:readonly Element[]}){return <span className="cr-recipe">{elements.map(element=><span key={element} data-tip={elementName(element)}><ElementIcon element={element} size={20}/><span className="cr-sr">{elementName(element)} </span></span>)}</span>}

/** The same reference is available before a run, between rooms and during combat. */
export function CombatReference({initialTab='elements',spellIds,caster,tower=false,pace,spellModel,stage}:CombatReferenceProps){
 const [tab,setTab]=useState<ReferenceTab>(initialTab),[query,setQuery]=useState(''),[element,setElement]=useState<Element|'all'>('all'),[size,setSize]=useState(0),[purpose,setPurpose]=useState<ReferencePurpose|'all'>('all'),[level,setLevel]=useState(0),[source,setSource]=useState<SpellReferenceFilter['source']>('all'),[scope,setScope]=useState(spellIds?.length?'equipped':'all'),[page,setPage]=useState(0);
 const id=useId(),tabs=useRef<(HTMLButtonElement|null)[]>([]);
 const spellRows=useMemo(()=>filterReferenceSpells({query,element,level,source,...(scope==='equipped'&&spellIds?.length?{spellIds}:{})},spellModel).map(spell=>referenceSpellRow(spell,caster,spellModel)),[query,element,level,source,scope,spellIds,caster,spellModel]);
 const interactions=useMemo(()=>filterReferenceInteractions({query,element,size,purpose}),[query,element,size,purpose]);
 const forms=useMemo(()=>referenceFormRows(spellModel),[spellModel]);
 const count=tab==='spells'?spellRows.length:tab==='interactions'?interactions.length:0,pages=Math.max(1,Math.ceil(count/PAGE_SIZE)),currentPage=Math.min(page,pages-1);
 function changeTab(next:ReferenceTab){setTab(next);setQuery('');setPage(0)}
 function keyTab(event:KeyboardEvent<HTMLButtonElement>,index:number){let next:number|undefined;if(event.key==='ArrowRight')next=(index+1)%REFERENCE_TABS.length;if(event.key==='ArrowLeft')next=(index+REFERENCE_TABS.length-1)%REFERENCE_TABS.length;if(event.key==='Home')next=0;if(event.key==='End')next=REFERENCE_TABS.length-1;if(next!==undefined){event.preventDefault();changeTab(REFERENCE_TABS[next]);tabs.current[next]?.focus()}}
 return <section className="combat-reference" aria-label="Combat reference">
  <nav className="cr-tabs" role="tablist" aria-label="Reference sections">{REFERENCE_TABS.map((section,index)=><button key={section} type="button" role="tab" id={`${id}-${section}-tab`} aria-controls={`${id}-panel`} aria-selected={tab===section} tabIndex={tab===section?0:-1} ref={node=>{tabs.current[index]=node}} onKeyDown={event=>keyTab(event,index)} onClick={()=>changeTab(section)}>{LABELS[section]}</button>)}</nav>
  <div className="cr-panel" id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}-tab`} tabIndex={0}>
   {(tab==='spells'||tab==='interactions')&&<div className="cr-filters">
    <label className="cr-search">Find<input type="search" value={query} placeholder={tab==='spells'?'Spell, effect or teacher':'Recipe, element or effect'} onChange={event=>{setQuery(event.target.value);setPage(0)}}/></label>
    <label>Element<select value={element} onChange={event=>{setElement(event.target.value as Element|'all');setPage(0)}}><option value="all">All elements</option>{ELEMENT_ORDER.map(entry=><option key={entry} value={entry}>{elementName(entry)}</option>)}</select></label>
    {tab==='interactions'?<><label>Recipe<select value={size} onChange={event=>{setSize(Number(event.target.value));setPage(0)}}><option value={0}>2–6 elements</option>{[2,3,4,5,6].map(value=><option key={value} value={value}>{value} elements</option>)}</select></label><label>Purpose<select value={purpose} onChange={event=>{setPurpose(event.target.value as ReferencePurpose|'all');setPage(0)}}><option value="all">Any purpose</option>{REFERENCE_PURPOSES.map(entry=><option key={entry.id} value={entry.id}>{ink(entry.name)}</option>)}</select></label></>:<>
     <label>Level<select value={level} onChange={event=>{setLevel(Number(event.target.value));setPage(0)}}><option value={0}>All levels</option>{[1,2,3,4,5,6].map(value=><option key={value} value={value}>{value}</option>)}</select></label>
     <label>Source<select value={source} onChange={event=>{setSource(event.target.value as SpellReferenceFilter['source']);setPage(0)}}><option value="all">All sources</option><option value="standard">Standard</option><option value="champion">Champions</option><option value="creature">Creatures</option></select></label>
     {!!spellIds?.length&&<label>Show<select value={scope} onChange={event=>{setScope(event.target.value);setPage(0)}}><option value="equipped">Selected spells</option><option value="all">Full catalogue</option></select></label>}
    </>}
   </div>}
   {tab==='elements'&&<>
    <p className="cr-note">Affinity unlocks levels 1–6. Branches open at 3. Start the turn with a mark to use its bonus.</p>
    <div className="cr-table-wrap"><table className="cr-elements"><caption className="cr-sr">Element roles, aggressive setups, risks and magical ground effects</caption><thead><tr><th scope="col">Element</th><th scope="col">Use &amp; pressure</th><th scope="col">Magical ground</th></tr></thead><tbody>{REFERENCE_ELEMENTS.map(entry=><tr key={entry.element}><th scope="row"><BattleInsight className="cr-inspect" title={entry.name} ariaLabel={`Inspect ${entry.name} tactics`} label={<span className="cr-name"><ElementIcon element={entry.element} size={24}/>{ink(entry.name)}<span className="cr-info" aria-hidden="true">i</span></span>}><p><strong>{entry.role}.</strong> {entry.toolkit}.</p><p><strong>Pressure:</strong> {entry.attack}</p><p>{ink(entry.detail)}</p><p><strong>Examples:</strong> {entry.exampleIds.map(id=>getSpell(id).name).join(' · ')}.</p></BattleInsight><span className="cr-branch"><ElementIcon element={entry.element} advanced size={18}/>{ink(entry.advanced)}<small>3+</small></span></th><td>{ink(entry.use)}<small className="cr-pressure"><strong>Pressure:</strong> {entry.attack}</small><small className="cr-caution">{ink(entry.risk)}</small></td><td>{ink(combinationSummary(entry.field))}</td></tr>)}</tbody></table></div>
   </>}
   {tab==='interactions'&&<>
    <div className="cr-principle"><p className="cr-note">Each element adds a trait. A new mix replaces the old field. Fields affect both teams.</p><BattleInsight className="cr-rule-button" title="Mixing rules" label="How mixing works"><p>Adding a third element replaces the pair’s effect; subset effects do not stack. Natural Water and Earth also contribute ingredients.</p><p>Meeting projectiles lose their original hits and form a field at contact. Spells that reach their aim mix with the existing ground there.</p><p>{spellModel===CURRENT_SPELL_MODEL?durationGuide:'Most new fields last this exchange and the next. Worldseed disperses after this exchange.'} Refreshing keeps the longer timer. Formation hazards trigger once.</p><p>Ordinary environmental damage is capped at 1 per exchange; Burn, direct spells and closing-ground damage are separate.</p></BattleInsight></div>
    <div className="cr-table-wrap"><table className="cr-mixtures"><caption className="cr-sr">Elemental mixture recipes, attack setups, complete effects and tradeoffs</caption><thead><tr><th scope="col">Mixture</th><th scope="col">Effect</th><th scope="col">Pressure / risk</th></tr></thead><tbody>{interactions.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE).map(field=>{const tactics=referenceMixtureTactics(field,spellModel),answer=tower&&fieldAnswer(field);return <tr key={field.id}><th scope="row"><BattleInsight className="cr-inspect" title={field.name} ariaLabel={`Inspect ${field.name} mixture`} label={<>{ink(field.name)}<span className="cr-info" aria-hidden="true">i</span></>}>{ingredients(field.id).map(({element,label})=><p key={element}><ElementIcon element={element} size={19}/> {ink(elementName(element)+' → '+label)}</p>)}{answer&&<p>{ink('Add '+answer.element+' → '+answer.mix.name+' · '+towerRule(answer.mix.id))}</p>}<p>{tactics.duration}</p>{tactics.details.length>0&&<p>{tactics.details.join(' ')}</p>}</BattleInsight><Recipe elements={field.elements}/></th><td>{ink(tower?towerRule(field.id):combinationSummary(field))}</td><td><span className="cr-pressure">{ink(tactics.pressure)}</span><small className="cr-caution">{ink(tower?fieldCounter(field.id):tactics.caution)}</small></td></tr>})}</tbody></table>{!count&&<p className="cr-empty">No matching mixtures. Try fewer filters.</p>}</div>
   </>}
   {tab==='spells'&&<>
    <p className="cr-note">{caster?`${caster.name??'Selected character'}’s current affinity and status values.${caster.creatureId?' Creature kits are fixed.':' Learning and equipment determine availability.'}`:'Base values; affinity changes cost, reach and strength.'} High ground can add 1 reach. Inspect a spell for its full rule.</p>
    <div className="cr-table-wrap"><table className="cr-spells"><caption className="cr-sr">Spells, affinity requirements, Flux cost, reach, area and effects</caption><thead><tr><th scope="col">Spell / affinity</th><th scope="col">Flux / reach</th><th scope="col">Effect / area</th></tr></thead><tbody>{spellRows.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE).map(row=><tr key={row.spell.id}><th scope="row"><BattleInsight className="cr-inspect" title={row.spell.name} ariaLabel={`Inspect ${row.spell.name}`} label={<span className="cr-name"><ElementIcon spell={row.spell} size={22}/>{ink(row.spell.name)}<span className="cr-info" aria-hidden="true">i</span></span>}><SpellProfile spell={row.spell}/><p>{ink(row.spell.description)}</p>{row.spell.counterplay&&<p><strong>Counter:</strong> {row.spell.counterplay}</p>}{row.origin&&<p>Learned by defeating {row.origin.name}.{row.spell.signatureChampionId?' Its creator requires 2 less affinity and pays 2 less Flux.':''}</p>}{row.access&&!row.access.unlocked&&<p className="cr-unavailable">{ink(row.access.reason)}</p>}</BattleInsight><small>{row.requiredAffinity} {elementName(row.spell.element)}{row.spell.signatureChampionId&&!caster?' · creator: 3':''}</small>{row.access&&!row.access.unlocked&&<span className="cr-locked">Locked</span>}{row.origin&&<small>{row.origin.name}</small>}</th><td><strong>{row.spell.cost}</strong> Flux<br/><span>{row.spell.range?`${row.spell.range} reach`:'Self'}</span>{row.spell.cooldown>0&&<small>{row.spell.cooldown}r cooldown</small>}</td><td>{ink(row.summary)}<small>{row.area}{row.friendlyFire?' · affects allies':''}</small></td></tr>)}</tbody></table>{!count&&<p className="cr-empty">No matching spells. Try fewer filters or the full catalogue.</p>}</div>
   </>}
   {tab==='forms'&&<>
    <p className="cr-note">Choose a landing, then a fixed aim. Ground and spell shape determine who can move or be hit.</p>
    <div className="cr-table-wrap cr-map-tables">
     <details className="hex-atlas"><summary>Regions</summary><div>{PROVINCES.map(region=><article key={region.id}>
      <img width="58" height="58" alt="" src={provinceArt(region,'stone')}/>
      <div><strong>{region.name}</strong><small>{peopleOf(region)}</small><p>{region.lore}</p><p>{region.ground}</p></div>
     </article>)}</div></details><h3>Natural ground</h3><table><caption className="cr-sr">Natural ground costs and effects, distinct from magical fields</caption><thead><tr><th scope="col">Ground</th><th scope="col">Movement</th><th scope="col">Effect</th></tr></thead><tbody>{REFERENCE_GROUND.map(ground=><tr key={ground.id}><th scope="row"><BattleInsight className="cr-inspect" title={ground.name} label={<>{ground.name}<span className="cr-info" aria-hidden="true">i</span></>}><p>{ink(ground.detail)}</p></BattleInsight></th><td>{ink(ground.movement)}</td><td>{ink(ground.effect)}</td></tr>)}</tbody></table><h3>Spell shapes</h3><table><caption className="cr-sr">Spell targeting shapes and their counters</caption><thead><tr><th scope="col">Shape</th><th scope="col">Hits</th><th scope="col">Watch for</th></tr></thead><tbody>{forms.map(form=><tr key={form.id}><th scope="row"><BattleInsight className="cr-inspect" title={`${form.name} targeting`} label={<>{form.name}<span className="cr-info" aria-hidden="true">i</span></>}><p>{form.detail}</p><p><strong>Example:</strong> {form.example.name} · {form.footprint}.</p></BattleInsight></th><td>{ink(form.use)}</td><td>{ink(form.caution)}</td></tr>)}</tbody></table></div>
   </>}
   {tab==='statuses'&&<>
    <div className="cr-principle"><p className="cr-note">Timers count planning turns. Refreshing keeps the greater strength and longer duration.</p><BattleInsight className="cr-rule-button" title="When effects happen" label="Timing"><ol>{COMBAT_CLOCK.map(beat=><li key={beat.id}><strong>{beat.name}.</strong> {beat.rule}</li>)}</ol></BattleInsight></div>
    <div className="cr-table-wrap"><table><caption className="cr-sr">Combat statuses, timing and counterplay</caption><thead><tr><th scope="col">Status</th><th scope="col">Changes</th><th scope="col">Answer</th></tr></thead><tbody>{REFERENCE_STATUSES.map(status=>{const base=referenceStatusDetail(status.id,spellModel),carry=stage&&status.id==='ward',detail=carry?{...base,...wardDetail}:base;return <tr key={status.id}><th scope="row"><BattleInsight className="cr-inspect" title={status.name} ariaLabel={`Inspect ${status.name} status`} label={<span className="cr-name"><span aria-hidden="true" className="cr-status-icon">{status.symbol}</span>{ink(status.name)}<span className="cr-info" aria-hidden="true">i</span></span>}><p>{ink(carry?detail.effect:status.description)}</p><p><strong>Timing:</strong> {detail.timing}</p><p><strong>Ends / counter:</strong> {carry?detail.answer:status.clearRule}</p>{detail.examples.length>0&&<p><strong>Examples:</strong> {detail.examples.join(' · ')}.</p>}</BattleInsight><small>{statusDuration(status.id,spellModel)}</small></th><td>{ink(detail.effect)}</td><td>{ink(detail.answer)}</td></tr>})}</tbody></table></div>
   </>}
   {(tab==='spells'||tab==='interactions')&&<nav className="cr-pages" aria-label={`${LABELS[tab]} pages`}><BattleInsight className="cr-rule-button" title="Healing modifiers" label="Healing"><p>Wither reduces total healing once per exchange. Cleanse removes Wither.{tower&&<> Tower overtime cuts healing {pace?'by 1 from round 5, 2 from round 7 and 3 from round 10':'by 1 from round 6, then 2 from round 9'} (minimum 0). This applies once per fighter across spells, fields and creature bonds. Cleanse cannot remove overtime.</>}</p></BattleInsight>{tower&&tab==='spells'&&<BattleInsight className="cr-rule-button" title="Tower scrolls" label="Scrolls"><p>A scroll uses the fighter’s normal cast action once. It uses printed spell values, costs no Flux even while Concussed, and bypasses affinity, learning and cooldown requirements.</p><p>Actual release consumes it, including when intercepted. A fizzled cast keeps the scroll. Scrolls do not add a permanent learned spell.</p></BattleInsight>}<span role="status">{count} {tab==='spells'?'spells':'mixtures'} · {currentPage+1}/{pages}</span><button type="button" aria-label="Previous page" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>←</button><button type="button" aria-label="Next page" disabled={currentPage+1===pages} onClick={()=>setPage(currentPage+1)}>→</button></nav>}
  </div>
 </section>;
}

type Entry={name:string;brief:string;detail:string;color:string;symbol?:string;mark?:string};
const keywords:Entry[]=[
 {name:'HP',brief:'Health',color:'#69edc0',symbol:'♥',detail:'The number under a fighter is current health. Shields mark allies, diamonds mark enemies. Teal is yours, blue is a friend.'},
 {name:'Flux',brief:'Spell energy',color:'#ffdc6b',symbol:'ϟ',detail:'The thin gold bar shows Flux. Recover 2 each turn, plus 1 for guarding. Wells also replenish Flux.'},
 {name:'Strike',brief:'2 damage · 1 AP',color:'#ffcf8a',symbol:'⚔',detail:'After moving, hit a neighbouring enemy within one height step. If they leave reach you miss. No cooldown.'},
 {name:'Guard',brief:'Block 1 · +1 Flux',color:'#a7c7ff',symbol:'◆',detail:'Block 1 damage for yourself and each neighbour on your team after moving. Guards do not stack. Only the guard resists a push or pull and gains extra Flux. Guard in place on pure Earth to heal 1.'},
 {name:'Centre',brief:'Aim for full power',color:'#ffc879',symbol:'◎',detail:'Bursts can be stronger at the centre than the rim. The spell preview includes this guaranteed bonus.'},
 {name:'Combo',brief:'Mix elements',color:'#ffd660',symbol:'✦',detail:'Overlap spells to change the ground. A new mix replaces the old effect. Different elements aimed at one enemy add 1 damage once. Try combinations in Mix.'},
 {name:'Critical',brief:'Strike · 5%',color:'#ff9973',symbol:'✦',detail:'A melee strike can deal 1 extra damage before protection. Spell damage depends on aim and elements.'},
 {name:'Flood',brief:'2 movement',color:'#073397',mark:'flooded',detail:'Dark blue edge. Entering or leaving a flood costs 2 movement. Wet stops Burn. Start Wet and move into Flood to heal 1. Natural water is only an ingredient.'},
 {name:'Embers',brief:'1 damage',color:'#ff2921',mark:'scorched',detail:'Broken red edge. Avoid finishing on burning ground. Water and fire together make protective steam.'},
 {name:'Ice',brief:'Slide to the edge',color:'#caffff',mark:'frozen',detail:'Fresh ice is safe. Slide along the direction of entry. Finish on your starting ice hex and lose 1 HP.'},
 {name:'Steam',brief:'Half damage · Wet',color:'#fffaed',mark:'mist',detail:'Dotted white edge. Halves incoming spell damage, rounded up. Applies Wet and blocks sight through it. Strike still works.'},
 {name:'Current',brief:'+1 movement',color:'#aeff7a',mark:'current',detail:'Green edge. Start here for an extra step. Orange marks rough ground, violet weakens recovery and gold marks restorative fields.'},
 {name:'Clash',brief:'Spells meet',color:'#ffdd93',symbol:'✧',detail:'Projectiles meeting in flight form a field at contact. Neither shot reaches its original target. Hover a planned interaction for its effect.'}
];
const briefStatus:Record<string,string>={burn:'Damage next turn',wet:'Extinguishes Burn',chilled:'−1 movement',rooted:'Cannot move',concussed:'+1 spell cost',blind:'−1 reach',ward:'Blocks damage',clarity:'Stops new control',anchored:'Resists displacement',haste:'+1 movement',wither:'Less healing · Gloom',resolve:'Stops repeat control'};
export function QuickGuide({caster,spellModel,formation,stage}:CombatReferenceProps){
 const [chosen,setChosen]=useState<Entry>(keywords[0]),[hover,setHover]=useState<Entry>();
 const detail=hover??chosen;
 const rules=formation?keywords.concat([
  {name:'Crowded',symbol:'▲',color:'#ffb184',brief:'Cast −2 HP',detail:formationTip({stage})},
  {name:'Healing',symbol:'+',color:'#87efbf',brief:'Best spell wins',detail:healTip}
 ]):keywords;
 const status=REFERENCE_STATUSES.map(s=>({name:s.name,brief:briefStatus[s.id],detail:stage&&s.id==='ward'?wardDetail.effect+' '+wardDetail.timing+' '+wardDetail.answer:s.description+' '+s.clearRule,symbol:s.symbol,color:s.color,active:!!caster?.statuses?.[s.id]}));
 const list=(name:string,rows:(Entry&{active?:boolean})[])=><section aria-label={name}><h3>{name}</h3>
  {rows.map(row=><button type="button" key={row.name} data-current={row.active||undefined} aria-pressed={chosen.name===row.name} onPointerEnter={()=>setHover(row)} onPointerLeave={()=>setHover(undefined)} onFocus={()=>setHover(row)} onBlur={()=>setHover(undefined)} onClick={()=>{setChosen(row);setHover(undefined)}} aria-describedby="hx-guide-detail">
    <i data-surface={row.mark} style={{color:row.color}} aria-hidden="true">{row.symbol}</i>
    <b>{ink(row.name)}</b><span>{ink(row.brief)}</span>
  </button>)}
 </section>;
 return <div className="hx-guide">
  <div>{list('Battle',spellModel===CURRENT_SPELL_MODEL?rules.map(row=>row.name==='Centre'?{...row,brief:'3 · 2 · 1 turns',detail:durationGuide}:row):rules)}{list('Status',status)}</div>
  <footer id="hx-guide-detail"><strong>{ink(detail.name)}</strong><span>{ink(detail.detail)}</span></footer>
 </div>;
}
export type MixReader={show:(field:string,from:HTMLElement)=>void};
export function CombatReferenceButton({className='',label='Guide',onOpenChange,reader,...props}:CombatReferenceProps&{reader?:Ref<MixReader>;className?:string;label?:string;onOpenChange?:(open:boolean)=>void}){
 const [startingMix,setStartingMix]=useState<string>(),[mixing,setMixing]=useState(false),[quick,setQuick]=useState(!!props.tower),[open,setOpen]=useState(false),dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId();
 const returnTo=useRef<HTMLElement|null>(null);
 useImperativeHandle(reader,()=>({show(field,from){
  if(open||document.querySelector('dialog[open]'))return;
  returnTo.current=from;
  setStartingMix(field);setQuick(true);setMixing(true);setOpen(true);onOpenChange?.(true);
 }}));
 useEffect(()=>{
  if(!props.tower)return;
  const toggle=(e:globalThis.KeyboardEvent)=>{
   if(e.key!=='F1'||e.repeat||e.defaultPrevented)return;
   if(document.querySelector('dialog[open]')&&!dialog.current?.open)return;
   e.preventDefault();if(dialog.current?.open)dialog.current.close();else trigger.current?.click();
  };
  window.addEventListener('keydown',toggle,true);return()=>window.removeEventListener('keydown',toggle,true);
 },[props.tower]);
 useEffect(()=>{if(open&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[open]);
 function close(){dialog.current?.close()}
 return <><button ref={trigger} type="button" className={`cr-open ${className}`} aria-label="Combat reference" aria-keyshortcuts={props.tower?"F1":undefined} data-tip={props.tower?"Quick guide · F1":undefined} aria-haspopup="dialog" onClick={()=>{returnTo.current=null;setStartingMix(props.initialField);setQuick(!!props.tower);setMixing(false);setOpen(true);onOpenChange?.(true)}}>{label}</button>{open&&createPortal(<dialog ref={dialog} className="cr-dialog" data-quick={quick||mixing} data-mixing={mixing||undefined} aria-labelledby={`${id}-title`} onCancel={event=>event.stopPropagation()} onClose={event=>{event.stopPropagation();setOpen(false);onOpenChange?.(false);(returnTo.current?.isConnected?returnTo.current:trigger.current)?.focus();returnTo.current=null}} onKeyDown={event=>event.stopPropagation()} onClick={event=>{if(event.target===event.currentTarget)close()}}><div className="cr-dialog-head"><h2 id={`${id}-title`}>{mixing?'Elements':quick?'Quick guide':'Combat reference'}</h2>{props.tower&&<><button type="button" className="hx-guide-switch hx-guide-mix" aria-pressed={mixing} onClick={()=>setMixing(m=>!m)}>{mixing?(quick?'Quick guide':'Tables'):'Mix'}</button>
 <button type="button" className="hx-guide-switch" onClick={()=>{setMixing(false);setQuick(q=>!q)}}>{quick?'All tables':'Quick guide'}</button></>}<button type="button" onClick={close} aria-label="Close combat reference">✕</button></div>{mixing?<MixTable initial={startingMix}/>:quick?<QuickGuide {...props}/>:<CombatReference {...props}/>}</dialog>,document.body)}</>;
}
