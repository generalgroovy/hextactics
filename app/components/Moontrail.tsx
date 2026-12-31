'use client';

import {ChampionStage,SteamLesson} from './ElementShowcase';
import {originTip,provinceForMap,provinceArt} from '../../lib/lands';
import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {battleSpell, getChampion, getSignature, getSpell, spellCost, type Order, type TeamPlan} from '../../lib/tactics-v18';
import {CHAMPIONS,EXTRA_CHAMPIONS} from '../../lib/roster-v13';
import {PLAYABLE_DESIGNS as CHARACTER_DESIGN} from '../../lib/character-design-v13';
import {effectiveSpell} from '../../lib/spells-v16';
import {canonicalBuild} from '../../lib/character-creation-v17';
import {DUEL_STARTERS, duelSeed} from '../../lib/quick-duel';
import {TOWER_SESSION_KEY} from '../../lib/tower-v23';
import {readCampaignStorage} from '../../lib/campaign-storage-v20';
import {CHARMS, STOPS, challengePair, challengePath, campHealth, restoreTrail, startTrail, takeTrail, trailLesson, type StudySlot, trailCharms, trailChoices, trailFinished, trailIntent, trailTurn, validSeed, type Trail} from '../../lib/moontrail';
import {partyCode,partyLink,pathPicker,roundStamp,type TrailRoom} from '../../lib/moontrail-room';
import {sharedField, type Ground} from '../../lib/field-cue';
import {ELEMENT_ORDER} from '../../lib/combinations-v16';
import {elementGuide} from '../../lib/trail-guidance';
import {CURRENT_SPELL_MODEL,profileSpell} from '../../lib/spell-profile-v42';
import {spellLine,spellHint} from '../../lib/duel-planning';
import {generateArena} from '../../lib/arena-v17';
import ChampionFrames from './ChampionFrames';
import ElementIcon from './ElementIcon';
import DuelFight from './DuelFight';
import MoonValley from './MoonValley';
import {Crest,PathIcon,Fireflies} from './Highlands';
import './quick-duel.css';
import './moontrail.css';
import FirstFight from './FirstFight';
import './first-fight.css';


const SAVE = 'hex-moontrail-v1';
const gallery = [...EXTRA_CHAMPIONS,...CHAMPIONS];

function Sheet({title, close, children}: {title:string; close:()=>void; children:ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="mt-sheet" aria-label={title} onCancel={close}>
    <header><h2>{title}</h2><button aria-label="Close" onClick={close}>×</button></header>
    {children}
  </dialog>;
}

function previewSpell(champion:string,id:string){
  return profileSpell(effectiveSpell(champion,id,canonicalBuild(champion).affinities),CURRENT_SPELL_MODEL);
}

function starterSpells(id:string){
  const kit=canonicalBuild(id);
  const signature=getSignature(id);
  const unlock=(kit.affinities[signature.element]??0)>=3;
  return [...kit.loadout,...(unlock?[signature.id]:[])].map(spell=>previewSpell(id,spell));
}

function PairField({hero,partner,spells,active,pick}:{
  hero:string; partner:string; spells:ReturnType<typeof starterSpells>; active:number; pick:(slot:number)=>void;
}){
  const [partnerSlot,choosePartner]=useState(0);
  const [ground,setGround]=useState<Ground>('plain');
  const other=starterSpells(partner);
  const result=sharedField(spells[active],other[partnerSlot],ground);
  function ingredient(id:string,kit:typeof spells,slot:number,choose:(index:number)=>void){
    const champion=getChampion(id);
    return <label>{champion.name}
      <span><ElementIcon spell={kit[slot]} size={18} label={kit[slot].element}/>
        <select aria-label={champion.name+' spell'} data-tip={spellHint(kit[slot])} value={slot} onChange={event=>choose(Number(event.target.value))}>
          {kit.map((spell,index)=><option key={spell.id} value={index}>{spell.name}</option>)}
        </select>
      </span>
    </label>;
  }
  return <section className="mt-recipe" aria-label="When spells overlap">
    {ingredient(hero,spells,active,pick)}
    <b aria-hidden="true">+</b>
    {ingredient(partner,other,partnerSlot,choosePartner)}
    <label>Ground<span>
      {ground!=='plain' && <ElementIcon element={ground} size={16}/>}
      <select value={ground} onChange={event=>setGround(event.target.value as Ground)} aria-label="Ground">
        <option value="plain">Clear</option>
        {ELEMENT_ORDER.map(el=><option key={el} value={el}>{el[0].toUpperCase()+el.slice(1)}</option>)}
      </select>
    </span></label>
    <output tabIndex={0} data-tip={result.detail} aria-live="polite">
      <strong style={{color:result.color}}>→ {result.name}</strong> {result.rule}
    </output>
  </section>;
}

function PickHero({pair, slot, choose, close}: {pair:string[]; slot:number; choose:(id:string)=>void; close:()=>void}) {
  const [picked,setPicked] = useState(pair[slot]);
  const [active,pick]=useState(0);
  const spells=starterSpells(picked);
  const hero = getChampion(picked);
  const design = CHARACTER_DESIGN[picked];
  const kit = canonicalBuild(picked);
  const signature = getSignature(picked);
  return <Sheet title="Choose a champion" close={close}>
    <div className="mt-pick-body">
      <div className="mt-choices">
        <div className="mt-gallery">{gallery.map(candidate =>
        <button key={candidate.id} title={candidate.name} aria-label={candidate.name} aria-pressed={candidate.id === picked} disabled={candidate.id === pair[1-slot]} onClick={() => {setPicked(candidate.id);pick(0)}}>
          <ChampionFrames id={candidate.id} size={86} paused={candidate.id!==picked}/>
        </button>)}</div>
        <PairField hero={picked} partner={pair[1-slot]} spells={spells} active={active} pick={pick}/>
      </div>
      <div className="mt-dossier">
        <h3>{hero.name}</h3>
        <small tabIndex={0} data-tip={originTip(hero.race)} style={{textTransform:'capitalize'}}>{hero.race} · {design.role}</small>
        <div className="mt-affinities">{Object.entries(kit.affinities).filter(([,n])=>n).map(([element,n])=>
          <span key={element} tabIndex={0} data-tip={elementGuide[element as keyof typeof elementGuide]}>
            <ElementIcon element={element as keyof typeof elementGuide} size={16}/>{element} {n}
          </span>)}</div>
        <p>{design.description}</p>
        {spells.map((spell,index)=>
          <button type="button" key={spell.id} className="mt-kit" data-tip={spellHint(spell)} aria-pressed={index===active}
            onClick={()=>pick(index)} data-signature={spell.id===signature.id}>
            <ElementIcon spell={spell} size={19}/>{spell.name}
            {spell.id===signature.id && <b aria-label="Signature">★</b>}
            <small>{spell.cost} Flux</small>
          </button>)}
        <button className="mt-start" onClick={() => choose(picked)}>Choose {hero.name}</button>
      </div>
    </div>
  </Sheet>;
}

function LessonSheet({trail,seat,choose,close}:{trail:Trail;seat:number;choose:(slot:StudySlot)=>void;close:()=>void}){
  const hero=trail.battle.units[seat],lesson=trailLesson(trail,seat)!;
  function show(spell:ReturnType<typeof battleSpell>){
    const cost=spellCost(hero.championId,spell.id,hero.affinities);
    return <><ElementIcon spell={spell} size={24}/><span><b>{spell.name}</b> · {cost} Flux · {spell.range?spell.range+' reach':'self'}
      <small>{spellLine(spell)}</small></span></>;
  }
  return <Sheet title={hero.displayName+' · Camp lesson'} close={close}>
    <div className="mt-learning">
      <div data-tip={spellHint(lesson.spell)}>{show(lesson.spell)}</div>
      <p>Optional · Pick a spell to replace until this run ends.</p>
      {hero.loadout.map((id,i)=>{
        const spell=battleSpell(trail.battle,hero.id,id);
        return <button key={id} disabled={!lesson.choices[i]} aria-label={'Replace '+spell.name+' with '+lesson.spell.name} onClick={()=>choose(i)} data-tip={lesson.choices[i]?spellHint(spell):'Keep one attacking spell.'}>
          {show(spell)}<strong>{lesson.choices[i]?'›':'Keep'}</strong>
        </button>
      })}
      <button className="mt-link" onClick={()=>choose(null)}>Keep current spells</button>
    </div>
  </Sheet>;
}

function Journey({trail, advance, retry, home, room, error,busy,reconsider,onScout}: {onScout?:(side:number)=>void;room?:TrailRoom;error?:string;trail:Trail;busy?:boolean;reconsider?:()=>void;advance:(side:number,slots:StudySlot[])=>void; retry:()=>void; home:()=>void}) {
  const [slots,setSlots]=useState<StudySlot[]>([null,null]);
  const [study,setStudy]=useState<number|null>(null);
  const ownVote=room?.votes?.[room.seat];
  const otherVote=room?.votes?.[1-room.seat];
  const shared=!!room?.votes;
  const [share,setShare]=useState('');
  async function shareRun(){
    const url=location.origin+challengePath(trail);
    try{await navigator.clipboard.writeText(url);setShare('Copied ✓')}
    catch{setShare(url)}
  }
  const depth = trail.path.length;
  const won = trail.battle.winner === 0;
  const finished = trailFinished(trail);
  const charms = trailCharms(trail);
  const localKey=[trail.seed,...trail.pair,...trail.path].join('/');
  const [soloScouts,setSoloScouts]=useState<number[]>(()=>{
    if(room||typeof window==='undefined')return [];
    try{const saved=JSON.parse(localStorage.getItem('mt-scouts')??'null');if(saved?.key===localKey&&Array.isArray(saved.sides))return saved.sides.filter((n:number)=>n===0||n===1)}catch{}
    return [];
  });
  const scouts=room?room.scouts??[null,null]:soloScouts;
  const canScout=room?scouts[room.seat]==null:soloScouts.length<2;
  function reveal(side:number){
    if(room){onScout?.(side);return}
    const sides=[...soloScouts,side];setSoloScouts(sides);
    try{localStorage.setItem('mt-scouts',JSON.stringify({key:localKey,sides}))}catch{}
  }
  const partnerLeads=room && !shared && pathPicker(trail)!==room.seat;
  const last=trail.memories?.at(-1)?.split(' · ')[1];
  const party = trail.battle.units.filter(unit => !unit.owner);
  return <main className="mt-screen mt-route">
    <MoonValley/>
    <section className="mt-camp">
      <div className="mt-track" aria-label={String(depth + Number(won))+' of 5 victories'}>{STOPS.map((name,i) =>
        <span key={name} title={i<=depth?name:'Stop '+(i+1)} data-won={i<depth || i===depth && won} data-next={!finished && i===depth+1}>◆</span>)}</div>
      <h1>{finished ? won ? 'Moonkeep is yours' : 'Defeat' : 'Victory · Choose a road'}</h1>
      <p>{finished ? (depth+Number(won)) + ' of 5 battles won · ' + trail.seed :
        <span role="status">{room&&scouts[1-room.seat]!=null?'Your friend scouted '+(scouts[1-room.seat]===0?'left. ':'right. '):''}
          {ownVote?'You chose '+(ownVote.side===0?'left.':'right.'):canScout?'Scout to see the next fight and reward.':'Choose a road to take its reward into battle.'}</span>}</p>
      <div className="mt-survivors" data-tip={finished?undefined:'Health recovers before the next fight. Learning a spell is optional.'}>{party.map((hero,i) => {
        const lesson=(!room||shared)&&!finished?trailLesson(trail,i):undefined;
        const mine=!room||room.seat===i;
        const picked=room?.votes?.[i]?room.votes[i]!.slot:mine?slots[i]:null;
        const hp=campHealth(hero.hp,charms,trail.version);
        return <div key={hero.id} className="mt-student">
          <ChampionFrames id={hero.championId} size={74}/>
          <div>{hero.displayName} · {hero.hp}{!finished && hp!==hero.hp && ' → '+hp} HP
            {lesson&&<button type="button" disabled={!mine||!!ownVote||busy} title={picked!==null?'Replaces '+getSpell(hero.loadout[picked]).name:spellHint(lesson.spell)}
              aria-label={hero.displayName+' · Learn '+lesson.spell.name} onClick={()=>setStudy(i)}>
              <ElementIcon spell={lesson.spell} size={16}/>{picked!==null?'✓ '+lesson.spell.name:mine?'Learn '+lesson.spell.name+' ›':'Offer · '+lesson.spell.name}
            </button>}
          </div>
        </div>;
      })}</div>
      {study!==null&&<LessonSheet trail={trail} seat={study} close={()=>setStudy(null)} choose={slot=>{setSlots(slots.map((previous,i)=>i===study?slot:previous));setStudy(null)}}/>}
      {error&&<small role="alert">{error}</small>}
      {room&&!finished&&<small className="mt-votes" role="status">{shared ? ownVote ? <>Waiting for your friend <button disabled={busy} onClick={()=>{setSlots(slots.map((x,i)=>i===room.seat?ownVote.slot:x));reconsider?.()}}>Change choice</button></> :
          'Vote for a road. '+(pathPicker(trail)===room.seat?'Your vote breaks a tie.':'Your friend breaks a tie.') : partnerLeads?'Your friend chooses the road':'Your turn to choose'}</small>}
      {finished && !!trail.memories?.length && <ol className="mt-journal">{trail.memories.map(line=><li key={line}>{line}</li>)}</ol>}
      {!finished && last && <small className="mt-tale">{last}</small>}
      {!finished ? <div className="mt-fork">{trailChoices(trail.seed,trail.pair,depth+1,trail.version).map(({enemies,charm,mapId,route},side) => {
        const label=side?'Right':'Left',seen=scouts.some(value=>value===side);
        if(!seen)return <section key={side} className="mt-hidden-path" aria-label={label+' road, unscouted'} data-vote={otherVote?.side===side||ownVote?.side===side}>
          <span>{label}</span><b aria-hidden="true">?</b>
          {canScout&&!ownVote&&<button type="button" disabled={busy} onClick={()=>reveal(side)} aria-label={'Scout '+label.toLowerCase()} data-tip="Reveal the charm, terrain and opponents. Each champion scouts one road per stop.">Scout</button>}
          <button type="button" disabled={!!partnerLeads||!!ownVote||busy} onClick={()=>advance(side,slots)}>{ownVote?.side===side?'✓ Your choice':otherVote?.side===side?'Join friend':'Go without scouting'} ›</button>
        </section>;
        const gift = CHARMS[charm!],land=provinceForMap(mapId,depth+1);
        return <button key={side} disabled={!!partnerLeads||!!ownVote||busy} data-vote={otherVote?.side===side||ownVote?.side===side} onClick={()=>advance(side,slots)}>
          <span className="mt-gift" data-tip="Both heroes get this reward when you take this road."><ElementIcon element={gift.element} size={25}/>{gift.name}</span>
          <span>{gift.text}{charm==='tea' && <b> {party.map(h=>campHealth(h.hp,[...charms,'tea'],trail.version)).join(' / ')} HP</b>}</span>
          {route && <span className="mt-road"><MapStamp id={mapId}/><img alt="" width={38} height={38} src={provinceArt(land,'stone')}/><span data-tip={land.lore}>{land.name}<small>{side===0?'Ridges and cover':'Shallows and mud'}</small></span></span>}
          <span className="mt-guests">{enemies.map(id => <span key={id}><ChampionFrames id={id} size={94}/>{getChampion(id).name}<small data-tip={spellHint(previewSpell(id,getSignature(id).id))}><ElementIcon element={getChampion(id).element} size={14}/>{getSignature(id).name}</small></span>)}</span>
          <strong>{partnerLeads?'Waiting for partner':ownVote?.side===side?'✓ Your choice':otherVote?.side===side?'Join your friend ›':shared?'Choose this road ›':'Take this path ›'}</strong>
        </button>;
      })}</div> : <button className="mt-start" disabled={room?.replay[room.seat]} onClick={retry}>{room?.replay[room.seat]?'Waiting for partner':room?.replay.some(Boolean)?'Join replay':'Replay this seed'}</button>}
      <div className="mt-links">
        <button className="mt-link" onClick={home}>Back to camp</button>
        {finished && trail.version===3 && <button className="mt-link" data-tip="Copy a solo challenge with this seed and pair" onClick={shareRun}>{share==='Copied ✓'?share:'Copy challenge'}</button>}
      </div>
      {share.startsWith('http')&&<input aria-label="Challenge link" readOnly value={share} onFocus={e=>e.currentTarget.select()}/>}
    </section>
  </main>;
}

export default function Moontrail({challenge,party,pairCode}: {challenge?:string;party?:string;pairCode?:string}) {
  if(party)return <Party code={party}/>;
  return <Camp challenge={challenge} pairCode={pairCode}/>;
}

function Camp({challenge,pairCode}: {challenge?:string;pairCode?:string}) {
  const [soloFloor,setSoloFloor]=useState<number>();
  const [welcome,setWelcome]=useState(!challenge&&!pairCode);
  const proposed=useMemo(()=>challengePair(pairCode),[pairCode]);
  const [creating,setCreating]=useState(false);
  const [lastParty,setLastParty]=useState('');
  async function invite(){
    if(creating)return;
    setCreating(true);
    try{
      const key=newKey(), room=await requestParty(key,{action:'create',camp:'together',pair,seed:seed||duelSeed().slice(0,6)});
      if(!room)throw new Error('Try creating a fresh link.');
      rememberSeat(room.code,key);
      location.assign(partyLink(room.code));
    }catch(error){setMessage(error instanceof Error?error.message:'Could not create an invitation.');setCreating(false)}
  }
  const [pair,setPair] = useState<string[]>(proposed??[...DUEL_STARTERS]);
  const [saved,setSaved] = useState<Trail | null>(null);
  const [view,setView] = useState<'home'|'battle'|'route'>('home');
  const [panel,setPanel] = useState<number|'new'|'modes'|null>(null);
  const [seed,setSeed] = useState(challenge && validSeed(challenge) ? challenge : '');
  const [message,setMessage] = useState('');
  const [ready,setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        // Use the ordinary save entry. Validation and recovery stay in Tower.
        try{
          const data=readCampaignStorage(TOWER_SESSION_KEY,localStorage,sessionStorage);
          if(data){
            const r=JSON.parse(data)?.run;
            if(['battle','reward','route'].includes(r?.phase)&&Number.isInteger(r.floor)&&r.floor>0&&r.floor<=9)setSoloFloor(r.floor);
          }
        }catch{}
        const currentParty=localStorage.getItem('mt-last-party')??'';
        setLastParty(currentParty);
        const data = localStorage.getItem(SAVE);
        if (data) {
          const run = restoreTrail(JSON.parse(data));
          setSaved(run);
          if(!proposed)setPair(run.pair);
        }
      } catch { setMessage('Could not load this browser’s run.'); }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [proposed]);
  const intent = useMemo(() => view === 'battle' && saved ? trailIntent(saved.battle) : {orders:[]},[saved,view]);

  function save(next: Trail) {
    setSaved(next);
    setPanel(null);
    setView('battle');
    try {
      localStorage.setItem(SAVE,JSON.stringify(next));
      localStorage.removeItem('mt-scouts');
      setMessage('');
    } catch {setMessage('Browser storage is full or disabled. Keep this tab open.')}
  }
  function launch(requestedSeed = seed) {
    save(startTrail(requestedSeed || duelSeed().slice(0,6),pair));
  }
  function commit(orders:TeamPlan) {
    if (!saved) return;
    try { save(trailTurn(saved,orders,intent)); }
    catch (error) {setMessage(error instanceof Error ? error.message : 'Check your orders.')}
  }
  const home = () => setView('home');
  const resume = saved && !trailFinished(saved);
  if(welcome)return <main className="hx-title-screen">
    <Fireflies/>
    <div className="hx-ledger">
      <h1 aria-label="HEX Tactics"><Crest/><span>HEX</span><small>Tactics</small></h1>
      <nav aria-label="Tower">
      <a className="mt-start" href="/tower?classic=1"><PathIcon/>{soloFloor?'Resume solo · Floor '+soloFloor:'Play solo'}</a>
      <a className="mt-secondary" href="/tower?classic=1&play=friends"><PathIcon friends/>With friends <small>2–8 players</small></a>
      {resume&&<button className="mt-link" onClick={()=>{setWelcome(false);setView(saved.battle.winner===null?'battle':'route')}}>Resume Moontrail · {saved.path.length+1}/5</button>}
      {partyCode(lastParty)&&<a className="mt-link" href={partyLink(lastParty)}>Resume Moontrail co-op</a>}
      <div className="mt-links"><a href="/story">Story</a><button type="button" onClick={()=>setPanel('modes')}>More modes</button></div>
      {message&&<small role="alert">{message}</small>}
      </nav>
    </div>
    <div className="hx-outlook">
      {DUEL_STARTERS.map(id=>{
        const hero=getChampion(id);
        return <div key={id} className="hx-traveller" data-hue={hero.element}>
          <ChampionStage id={id} name={hero.name} element={hero.element}/>
          <span><ElementIcon element={hero.element} size={19}/>{hero.name}</span>
        </div>
      })}
      <div className="hx-experiment"><SteamLesson/></div>
    </div>
    {panel==='modes'&&<Sheet title="More games" close={()=>setPanel(null)}>
      <nav className="mt-other">
        <button type="button" onClick={()=>{setPanel(null);setWelcome(false)}}>Moontrail <span>Five rooms</span></button>
        <a href="/fight">Quick duel <span>Solo or friend</span></a>
        <a href="/skirmish">Arena <span>2–6 players</span></a>
        <a href="/practice">Puzzles <span>Four challenges</span></a>
        <a href="/saves">Saves <span>Earlier games</span></a>
      </nav>
    </Sheet>}
  </main>;
  if (saved && view === 'route') return <Journey trail={saved} home={home} advance={(side,study)=>save(takeTrail(saved,side,study))} retry={()=>save(startTrail(saved.seed,saved.pair))}/>;
  if (saved && view === 'battle') {
    const depth = saved.path.length;
    return <DuelFight key={saved.seed+'-'+depth} state={saved.battle} seat={0} matchId={saved.seed+'-'+depth}
      online={false} locked={false} busy={false} rematchReady={false} notice={message}
      onCommit={commit} onLeave={home} onRematch={()=>setView('route')}
      expedition={{trail:saved, intent, label: (depth+1)+'/5 · '+STOPS[depth], seed:saved.seed, charms:trailCharms(saved), finished:trailFinished(saved)}}/>;
  }
  return <main className="mt-screen">
    <div className="mt-title"><h1>HEX Tactics</h1></div>
    <div className="folio-pair">{pair.map((id,i)=>{
      const hero=getChampion(id),affinities=Object.entries(canonicalBuild(id).affinities).filter(([,n])=>n);
      return <button type="button" className="folio-choice" key={id} onClick={()=>setPanel(i)}
        aria-label={'Change '+hero.name} data-tip={CHARACTER_DESIGN[id].role+' · Change champion'} data-hue={hero.element}>
        <strong>{hero.name}</strong><span data-tip={originTip(hero.race)}>{hero.race}</span>
        <span className="folio-actor"><i aria-hidden="true"/><ChampionFrames id={id} size={260}/></span>
        <span className="folio-marks">{affinities.map(([element,n])=><span key={element} data-tip={element+' '+n+' · '+elementGuide[element as keyof typeof elementGuide]}>
          {['fire','water','air','earth','light'].includes(element)?<img src={'/pixel/folio/mark-'+element+'.png?v=2'} width={32} height={32} alt={element}/>:<ElementIcon element={element as typeof hero.element} size={32} label={element}/>}<b>{n}</b></span>)}</span>
        <small>{CHARACTER_DESIGN[id].role}</small>
      </button>;
    })}</div>
    <section className="mt-home"><h2>Moontrail</h2>
      <p className="ff-goal-line">Win five battles. Choose a road after each victory.</p>
      {resume && <button className="mt-start" onClick={()=>{setPair(saved.pair);setView(saved.battle.winner===null?'battle':'route')}}>Continue · {saved.path.length+1}/5 {saved.pair.some((id,i)=>id!==pair[i]) && <small>{saved.pair.map(id=>getChampion(id).name).join(' + ')}</small>}</button>}
      <button disabled={!ready} className={resume?'mt-secondary':'mt-start'} onClick={()=>resume ? setPanel('new') : launch()}>{challenge && seed ? 'Play '+seed : resume ? 'New run' : 'Start run'} <span>›</span></button>
      <button className="mt-secondary" onClick={()=>void invite()} disabled={!ready||creating}>{creating?'Creating link…':'Invite a friend'} <span>2P</span></button>
      <a className="mt-secondary mt-climb" href="/tower?classic=1&play=friends">Co-op Tower <span>2–8P</span></a>
      {partyCode(lastParty)&&<a className="mt-link" href={partyLink(lastParty)}>Resume co-op ›</a>}
      <div className="mt-links"><button onClick={()=>setWelcome(true)}>Home</button>{resume ? <small>Seed · {saved.seed}</small> : <button onClick={()=>setPanel('new')}>Run seed</button>}<button onClick={()=>setPanel('modes')}>More modes</button></div>
      {message && <small role="status">{message}</small>}
    </section>
    {typeof panel === 'number' && <PickHero pair={pair} slot={panel} choose={id=>{setPair(pair.map((hero,i)=>i===panel?id:hero));setPanel(null)}} close={()=>setPanel(null)}/>}
    {panel==='new' && <Sheet title="New run" close={()=>setPanel(null)}>
      <form className="mt-new" onSubmit={event=>{event.preventDefault();launch()}}>
        <label>Seed<input autoFocus placeholder="Random" maxLength={10} value={seed} onChange={event=>setSeed(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/></label>
        <p>Win five battles. Keep your charms and wounds between fights.</p>
        {resume && <p>This replaces your run on {saved.seed} with {pair.map(id=>getChampion(id).name).join(' and ')}.</p>}
        <button className="mt-start">{resume ? 'Replace run' : 'Start run'}</button>
      </form>
    </Sheet>}
    {panel==='modes' && <Sheet title="More modes" close={()=>setPanel(null)}>
      <nav className="mt-other">
        <a href="/practice">Practice <span>Four puzzles</span></a>
        <a href="/fight">Quick duel <span>Solo or friend</span></a>
        <a href="/tower?classic=1">Tower <span>Solo</span></a>
        <a href="/tower?classic=1&play=friends">Co-op Tower <span>2–8 players</span></a>
        <a href="/skirmish">Arena <span>2–6 players</span></a>
        <a href="/story">Story <span>Campaign</span></a>
        <a href="/saves">Saves <span>Legacy modes</span></a>
      </nav>
    </Sheet>}
  </main>;
}

function MapStamp({id}:{id:string}){
  const colors={earth:'#f1ba68',water:'#65c6ea',forest:'#5c995f',marsh:'#488392',plain:'#92b98b',ruins:'#594c50'};
  return <svg viewBox="-58 -50 116 100" aria-label="Battlefield preview" role="img">
    {generateArena(id).map(cell=><path key={cell.q+','+cell.r} transform={'translate('+((cell.q+cell.r/2)*10)+' '+(cell.r*8.6)+')'}
      fill={cell.well?'#fff5b4':colors[cell.biome]} d="M0 -5.2 4.7 -2.6 4.7 2.6 0 5.2 -4.7 2.6 -4.7 -2.6Z"/>)}
  </svg>
}

function newKey(){
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
}
function rememberSeat(code:string,key:string){
  localStorage.setItem('mt-seat-'+code,key);
  localStorage.setItem('mt-last-party',code);
}
async function requestParty(key:string,payload:Record<string,unknown>):Promise<TrailRoom|null>{
  const response=await fetch('/api/moontrail',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
  const data=await response.json() as {error:string}|{unchanged:true}|TrailRoom;
  if(!response.ok||'error' in data)throw new Error('error' in data?data.error:'Try reconnecting.');
  return 'unchanged' in data?null:data;
}
function Party({code}:{code:string}){
  const [room,setRoom]=useState<TrailRoom|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [copied,setCopied]=useState(false);
  const [camp,setCamp]=useState('');
  const revision=useRef(0),key=useRef('');
  const pending=useRef(0),sequence=useRef(0),currentStamp=useRef('');
  useEffect(()=>()=>window.clearTimeout(pending.current),[]);
  const url=typeof window==='undefined'?'':location.origin+partyLink(code);
  const run=room?.trail;
  const intent=useMemo(()=>run&&!room?.opening?trailIntent(run.battle):{orders:[]},[run,!!room?.opening]);
  function accept(result:TrailRoom|null){
    if(!result||result.revision<=revision.current)return;
    revision.current=result.revision;
    const nextStamp=roundStamp(result);
    if(currentStamp.current!==nextStamp){
      window.clearTimeout(pending.current);
      currentStamp.current=nextStamp;
      sequence.current=0;
    }
    sequence.current=Math.max(sequence.current,result.drafts?.[result.seat]?.seq??0);
    setRoom(prev=>prev && roundStamp(prev)===roundStamp(result)?{...result,trail:prev.trail}:result);
    setMessage('');
  }
  useEffect(()=>{
    let active=true,timeout:number;
    async function poll(){
      try{
        if(!partyCode(code))throw new Error('Invalid invitation.');
        if(!key.current){
          key.current=localStorage.getItem('mt-seat-'+code)||newKey();
          localStorage.setItem('mt-seat-'+code,key.current);
        }
        const result=await requestParty(key.current,{code,action:revision.current?'read':'join',revision:revision.current});
        if(!active)return;
        if(!revision.current&&result)rememberSeat(code,key.current);
        accept(result);
        setMessage(prev=>prev==='Reconnecting…'?'':prev);
      }catch(e){
        if(!active)return;
        if(!revision.current){
          setMessage(e instanceof Error?e.message:'Could not join.');
          if(localStorage.getItem('mt-last-party')===code)localStorage.removeItem('mt-last-party');
          return;
        }
        setMessage('Reconnecting…');
      }
      if(active)timeout=window.setTimeout(poll,document.hidden?4600:540);
    }
    void poll();
    return ()=>{active=false;clearTimeout(timeout)};
  },[code]);
  // Broadcast deliberate changes only. A pointer preview remains local.
  // Never gate buttons or play a round on an in-flight draft.
  function shareDraft(order?:Order){
    if(!room?.drafts||room.orders[room.seat])return;
    window.clearTimeout(pending.current);
    const stamp=roundStamp(room),seq=++sequence.current;
    pending.current=window.setTimeout(async()=>{
      try{accept(await requestParty(key.current,{code,action:'draft',stamp,seq,plan:{orders:order?[order]:[]}}))}
      catch{if(currentStamp.current===stamp&&sequence.current===seq)setMessage('Draft not shared. Lock to send your order.')}
    },130);
  }
  async function send(action:string,params:Record<string,unknown>={}){
    if(!room||busy)return;
    if(action==='play' && room.drafts){
      window.clearTimeout(pending.current);
      params={...params,seq:++sequence.current};
    }
    setBusy(true);
    try{accept(await requestParty(key.current,{action,code,stamp:roundStamp(room),...params}));}
    catch(e){setMessage(e instanceof Error?e.message:'Please retry.')}
    finally{setBusy(false)}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(url);setCopied(true)}
    catch{setMessage('Select the link and copy it manually.')}
  }
  const home=()=>window.location.assign('/');
  if(!room||!room.joined||!run)return <main className="mt-screen mt-route"><MoonValley/><section className="mt-camp mt-party">
    <h1>{room?'Invite a friend':message?'Couldn’t join':'Joining…'}</h1>
    {room&&run&&<>
      <div className="mt-guests">{run.pair.map((id,i)=><span key={id}><ChampionFrames id={id} size={116}/>{getChampion(id).name}<small>{i?'Friend':'You'}</small></span>)}</div>
      <input aria-label="Invitation link" readOnly onFocus={e=>e.currentTarget.select()} value={url}/>
      <button className="mt-start" onClick={copy}>{copied?'Copied ✓':'Copy link'}</button>
      <p>{room.opening?'Send the link. Your friend plays Steezo. The three-turn lesson starts when they join.':'Send the link. You each control one hero and can see each other’s plans.'}</p>
    </>}
    {message&&<p role="alert">{message}</p>}
    <button type="button" className="mt-link" onClick={home}>Back to camp</button>
  </section></main>;
  if(room.opening)return <FirstFight leave={home} finish={home} shared={{seat:room.seat,state:room.opening,
    notice:message,busy,send:input=>void send('opening',input)}}/>;
  const stamp=roundStamp(room),depth=run.path.length;
  if(camp===stamp&&run.battle.winner!==null)return <Journey room={room} error={message} trail={run} home={home}
    busy={busy} onScout={side=>void send('scout',{side})} reconsider={()=>void send('reconsider')} advance={(side,study)=>void send('path',{side,slot:study[room.seat]})} retry={()=>void send('replay')}/>;
  return <DuelFight key={room.attempt+'-'+depth} matchId={code+'-'+depth} state={run.battle} seat={0}
    online={true} locked={!!room.orders[room.seat]} busy={busy} rematchReady={false} notice={message}
    onCommit={plan=>void send('play',{plan})} onLeave={home} onRematch={()=>setCamp(stamp)}
    coop={{slot:room.seat,plans:room.orders,drafts:room.drafts,shareDraft:room.drafts?shareDraft:undefined,undo:()=>void send('undo'),marks:room.marks,mark:room.marks?(q,r)=>void send('mark',{q,r}):undefined}}
    expedition={{trail:run,intent,label:(depth+1)+'/5 · '+STOPS[depth],seed:run.seed,charms:trailCharms(run),finished:trailFinished(run)}}/>;
}
