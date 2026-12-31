import {stature,identity} from '../../lib/forge/appearance';
import {crossingGoal} from '../../lib/forge/crossing';
import {useEffect,useState} from 'react';
import {heroes,spells,options} from '../../lib/forge/content';
import {playableKit,liveSeats} from '../../lib/forge/run';
import type {Session} from './session';
import {Face,Glyph,Badges,Modal,description,spellTip,tone} from './Pieces';
import Vista from './Vista';
type Panel='solo'|'host'|'join'|'tune'|'replace';
export const randomSeed=()=>Math.random().toString(36).slice(2,8).toUpperCase();
export function Home({session,guide}:{session:Session;guide:()=>void}){
 const {start,local,busy,resume}=session;
 const [id,who]=useState('oh_tipi'),[kit,edit]=useState(heroes.oh_tipi.kit);
 const [seed,change]=useState('FIRE'),[nickname,name]=useState(''),[invite,join]=useState('');
 const [panel,set]=useState<Panel>('solo'),[slot,choose]=useState(0),[press,cast]=useState(false);
 const hero=heroes[id],sig=spells[hero.signature];
 const solo=local.view?.run;
 const from=(v:string)=>v.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,14);
 useEffect(()=>{
  const q=new URLSearchParams(location.search);
  let old='';try{old=localStorage.getItem('hex.call')??''}catch{}
  name(old.slice(0,16));
  change(from(q.get('seed')||'')||randomSeed());
  if(q.has('join')){join(from(q.get('join')||'').slice(0,7));set('join')}
  else if(q.get('play')==='friends')set('host');
 },[]);
 function launch(mode:'solo'|'host'|'join'|'resume',code=''){
  try{localStorage.setItem('hex.call',nickname)}catch{}
  void start({hero:id,name:nickname,kit},seed||'FIRE',mode,code);
 }
 const world=()=> <label className="x-input">Seed <input maxLength={14} onChange={e=>change(from(e.target.value))} value={seed} placeholder="FIRE"/><button onClick={()=>change(randomSeed())} aria-label="Roll a new seed" data-tip="Same seed, same map">↻</button></label>;
 const r=Object.values(heroes);
 return <div className="x-home" data-hex-home="">
  <Vista/><div className="x-veil"/>
  <header className="x-top">
   <h1 className="x-wordmark">HEX <span>Tactics</span></h1>
   <div className="x-line">{solo&&<button className="x-quiet" onClick={resume}>Resume · {solo.floor}/9</button>}
    {local.recent&&<button onClick={()=>launch('resume',local.recent!)} disabled={busy}>Rejoin {local.recent}</button>}
    <a className="x-link" href="/tower?classic=1" data-tip="Version 86 · original Tower and saved climbs">Classic Tower</a>
    <a className="x-link" href="/?classic=1" data-tip="Story, Arena, Duels and the original menu">More modes</a>
    <button className="x-quiet" onClick={guide}>Field guide</button></div>
  </header>
  <div className="x-homewrap">
   <section className="x-showcase" style={tone(hero.elements[0])}>
    <button className="x-spot" key={id} onClick={()=>{cast(true);window.setTimeout(()=>cast(false),960)}} aria-label={hero.name+' cast animation'}>
     <span className="x-stone"/><span className="x-runes"/><span className="x-halo"/>
     <span className="x-model" data-scale={stature(hero.id).label}><Portrait id={hero.id} casting={press}/></span>
    </button>
    <div className="x-identity"><div className="x-line"><Badges list={hero.elements}/><span data-tip={identity(id)+' · All champions occupy one hex.'}>{stature(id).label} {hero.race} · {hero.role}</span></div>
     <h2>{hero.name}</h2><p><strong>{hero.hp} HP</strong> · {hero.passive}</p>
    </div>
   </section>
   <section className="x-roster">
    <div className="x-spread"><h2>Choose your champion</h2><span className="x-faint">{r.indexOf(hero)+1} / {r.length}</span></div>
    <div className="x-gallery">{r.map(h=><button key={h.id} style={tone(h.elements[0])}
     aria-label={h.name} data-tip={h.name+' · '+h.race+'\n'+identity(h.id)+'\n'+h.passive} aria-pressed={id===h.id} onClick={()=>{who(h.id);edit(h.kit);cast(false)}}>
     <Face id={h.id} size={64} still/></button>)}</div>
    <div className="x-spread x-brief"><h3>Spellbook</h3><button className="x-text" onClick={()=>{choose(0);set('tune')}}>Edit spells</button></div>
    <div className="x-grid-two">{kit.map((k,i)=>{
     const s=spells[k];return <button key={k} className="x-tech" style={tone(s.element)} onClick={()=>{choose(i);set('tune')}} data-tip={spellTip(s)}>
     <Glyph e={s.element} size={30}/><span><b>{s.name}</b><small>{description(s)}</small></span><i>{s.ap} AP</i></button>
    })}</div>
    <div className="x-sign" style={tone(sig.element)} data-tip={spellTip(sig)+'\nEarn three charge to release.'} tabIndex={0}><Glyph e={sig.element}/><b>{sig.name}</b><span>{description(sig)}</span><small>Signature</small></div>
    <div className="x-start"><div className="x-spread">{world()}<button className="x-text" onClick={()=>set('join')}>Enter invite</button></div>
     <div className="x-grid-two"><button className="x-primary" disabled={busy} data-hex-solo="" onClick={()=>solo?set('replace'):launch('solo')}>Play solo</button>
     <button className="x-coop" onClick={()=>set('host')}>With friends <small>2–8</small></button></div>
    </div>
   </section>
  </div>
  {panel==='replace'&&<Modal label="Start over?" close={()=>set('solo')}><p>Your solo climb on {solo?.seed} is on floor {solo?.floor}. A fresh start replaces that climb.</p><div className="x-grid-two"><button onClick={resume}>Resume</button><button className="x-primary" onClick={()=>launch('solo')}>New climb</button></div></Modal>}
  {(panel==='join'||panel==='host')&&<Modal label={panel==='join'?'Join friends':'Create a party'} close={()=>set('solo')}>
    <div className="x-stack"><div className="x-line"><Face id={id} size={72}/><div><h3>{hero.name}</h3><button className="x-text" onClick={()=>set('solo')}>Change champion</button></div></div>
    <label className="x-input">Name<input maxLength={16} placeholder={hero.name} value={nickname} onChange={e=>name(e.target.value)}/></label>
    {panel==='host'?world():<label className="x-input">Invite<input maxLength={7} placeholder="7 characters" value={invite} onChange={e=>join(from(e.target.value).slice(0,7))}/></label>}
    {session.error&&<p role="alert">{session.error}</p>}
    <button className="x-primary" disabled={busy||panel==='join'&&invite.length!==7} onClick={()=>launch(panel,panel==='join'?invite:'')}>{busy?'Connecting…':panel==='join'?'Join party':'Create invite'}</button>
    <button className="x-text" onClick={()=>set(panel==='host'?'join':'host')}>{panel==='host'?'I have an invite':'Host a new party'}</button></div></Modal>}
  {panel==='tune'&&<Modal label={hero.name+' · Spellbook'} close={()=>set('solo')}>
   <div className="x-tabs">{kit.map((k,i)=><button key={k} aria-pressed={slot===i} onClick={()=>choose(i)}>{i+1} · {spells[k].name}</button>)}</div>
   <p>{slot===0?'Your opening attack.':slot===1?'Available from floor two.':'Available from floor three.'} Pick a spell to equip or swap.</p>
   <div className="x-grid-two">{options(id).map(k=>{
    const a=kit.slice(),old=kit.indexOf(k),sp=spells[k];if(old>=0)a[old]=a[slot];a[slot]=k;
    return <button key={k} style={tone(sp.element)} className="x-tech" disabled={!playableKit(id,a)} aria-pressed={k===kit[slot]} data-tip={spellTip(sp)} onClick={()=>edit(a)}><Glyph e={sp.element}/><span><b>{sp.name}</b><small>{description(sp)} · {sp.ap} AP</small></span></button>
   })}</div><div className="x-spread"><button className="x-text" onClick={()=>edit(hero.kit)}>Restore defaults</button><button className="x-primary" onClick={()=>set('solo')}>Done</button></div></Modal>}
 </div>
}
import ChampionFrames from '../components/ChampionFrames';
function Portrait({id,casting}:{id:string;casting:boolean}){
 return <ChampionFrames key={id+Number(casting)} id={id} size={280} action={casting?'cast':'idle'}/>;
}
export function Lobby({session}:{session:Session}){
 const {run,seat,code}=session.view!;
 const [copied,mark]=useState(false),[fallback,show]=useState(false);
 const href=location.origin+'/tower?join='+code;
 const active=liveSeats(run),host=seat===(run.host??0);
 return <section className="x-centre"><div className="x-sheet"><h2>Party · {code}</h2>
  <div className="x-people">{active.map(s=><div key={s.seat}><Face id={s.hero} size={82}/><b>{s.name}</b><small>{heroes[s.hero].name}{s.seat===seat?' · You':''}</small></div>)}</div>
  <button className="x-coop" onClick={async()=>{try{await navigator.clipboard.writeText(href);mark(true)}catch{show(true)}}}>{copied?'Link copied':'Copy invite link'}</button>
  {fallback&&<input readOnly value={href} onFocus={e=>e.target.select()}/>}
  {active.length>=3&&<div className="x-route-mode">
   <div className="x-tabs">{[true,false].map(on=><button key={String(on)} disabled={!host||session.busy} aria-pressed={!!run.linked===on} onClick={()=>session.send({op:'mode',linked:on})}>{on?'Crossings':'Free climb'}</button>)}</div>
   <p>{run.linked?'Clear '+crossingGoal(active.length)+' rooms per two floors from floor 2.'+(active.length>=7?' Floors 4–5 need five.':' Choose when to split.'):'Choose any connected path. You can stay together the whole climb.'}</p>
  </div>}
  {host?<button className="x-primary" disabled={active.length<2||session.busy} onClick={()=>session.send({op:'start'})}>Start with {active.length} / 8</button>:<p>Waiting for {run.seats[run.host??0]?.name} to start</p>}
 </div></section>
}
