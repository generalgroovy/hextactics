import {identity} from '../../lib/forge/appearance';
import {Miniature,Showcase} from './AffinityHex';
import {crossingGoal} from '../../lib/forge/crossing';
import {preparePortraits} from './stage-art';
import {useCallback,useEffect,useState,useSyncExternalStore} from 'react';
import {heroes,spells} from '../../lib/forge/content';
import {liveSeats} from '../../lib/forge/run';
import {reaction} from '../../lib/forge/reactions';
import {fieldCue,fieldDetail} from './terms';
import type {Sign,Element} from '../../lib/forge/model';
import {heritage} from '../../lib/forge/heritage';
import {defaultSign,isSign,repertoire,signs} from '../../lib/forge/schools';
import {ChosenSign,StarChoice,ProfileBook} from './Traditions';
import {SignIcon} from './SignIcon';
import type {Session} from './session';
import {Face,Glyph,Modal,description,spellTip,tone,cap,Keywords,wordTip} from './Pieces';
import Vista from './Vista';
type Panel='solo'|'host'|'join'|'tune'|'replace'|'modes'|'sign';
export const randomSeed=()=>Math.random().toString(36).slice(2,8).toUpperCase();

// Keep the familiar eight in reading order. Their short labels describe a tactic.
const starters:Record<string,string>={
 oh_tipi:'Flood lanes',s_wayne:'Hunt marked foes',red_baron:'Guard by fire',steezo:'Bend shots',
 treevor_mason:'Hold cover',oll_i:'Strike harder',nico_lai:'Cast by crystals',wa_bidi:'Fight up close',
};
const roster=[...Object.keys(starters),...Object.keys(heroes).filter(k=>!starters[k])].map(k=>heroes[k]);
const legacyModes=[
 {label:'Classic Tower · original saved climbs',href:'/tower?classic=1'},
 {label:'Story, Arena and Duels',href:'/?classic=1'},
];
const codeFrom=(value:string)=>(value.match(/[?&]join=([^&#]*)/i)?.[1]??value).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);
const from=(v:string)=>v.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,14);
const serverSetup={nickname:'',custom:{} as Record<string,Sign>,seed:'FIRE',invite:'',panel:'solo' as Panel};
// Read the URL and personal defaults only when the roster opens. The server
// and the hydration pass share one snapshot before browser preferences apply.
const listen=()=>()=>{};
function readSetup(){
 if(typeof window==='undefined')return serverSetup;
 const q=new URLSearchParams(location.search);
 const setup={...serverSetup,seed:from(q.get('seed')||'')||randomSeed()};
 try{
  setup.nickname=localStorage.getItem('hex.call')?.slice(0,16)??'';
  const saved:Record<string,Sign>=JSON.parse(localStorage.getItem('hex.signs.1')??'{}');
  setup.custom=Object.fromEntries(Object.entries(saved).filter(([heroId,s])=>Object.hasOwn(heroes,heroId)&&isSign(s)));
 }catch{}
 if(q.has('join')){setup.invite=codeFrom(q.get('join')||'');setup.panel='join'}
 else if(q.get('play')==='friends')setup.panel='host';
 return setup;
}
function useChoice<T,>(initial:T){
 const [selected,set]=useState<T>();
 return [selected??initial,set] as const;
}

function Gallery({id,pick}:{id:string;pick:(id:string)=>void}){
 const [all,browse]=useState(false);
 const visible=all?roster:roster.filter(h=>starters[h.id]);
 const focus=visible.some(h=>h.id===id)?id:visible[0].id;
 return <>
  <div className="x-spread">
   <h2>Choose a champion</h2>
   <div className="x-tabs x-filter" role="group" aria-label="Show champions">
    <button aria-pressed={!all} onClick={()=>{if(!starters[id])pick(visible[0].id);browse(false)}}>First picks</button>
    <button aria-pressed={all} onClick={()=>browse(true)}>All {roster.length}</button>
   </div>
  </div>
  <div className={'x-gallery '+(all?'x-all':'x-picks')} role="group" aria-label="Champions" onKeyDown={e=>{
    const columns=all?Math.ceil(roster.length/3):4;
    const steps:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns};
    const step=steps[e.key];
    if(!step)return;
    const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
    const at=buttons.indexOf(e.target as HTMLButtonElement);
    if(at<0)return;
    e.preventDefault();
    let dest=at+step;
    if(Math.abs(step)>1){
     if(dest>=buttons.length)dest=at%columns;
     else if(dest<0)dest=at+columns*Math.floor((buttons.length-1-at)/columns);
    }
    const next=buttons[(dest+buttons.length)%buttons.length];
    next.focus();next.click();
   }} style={{'--portraits':Math.ceil(roster.length/3)} as React.CSSProperties}>
   {visible.map(h=><button key={h.id} style={tone(h.elements[0])} tabIndex={focus===h.id?0:-1}
     aria-label={h.name} aria-description={h.elements.map(cap).join(', ')} data-tip={id===h.id?undefined:h.name+' · '+h.race+' · '+h.hp+' HP\n'+h.elements.map(cap).join(' + ')+' → '+reaction(h.elements).name+'\n'+h.passive} aria-pressed={id===h.id} onClick={()=>pick(h.id)}>
     <Miniature id={h.id}/>
     {!all&&starters[h.id]&&<span><b>{h.id==='treevor_mason'?'Treevor':h.name}</b><small>{starters[h.id]}</small></span>}
    </button>)}
  </div>
 </>;
}

function Affinities({elements}:{elements:Element[]}){
 const [open,explain]=useState(false);
 const pairs=elements.flatMap((e,i)=>elements.slice(i+1).map(f=>[e,f]));
 const mixes=elements.length>2?[...pairs,elements]:pairs;
 const trio=elements.length>2;
 const formula=(es:Element[])=>es.map(cap).join(' + ');
 function result(es:Element[],full=false){
  const mix=reaction(es),label=formula(es)+' → '+mix.name;
  return <button type="button" className="x-mix" key={es.join()} data-mix={es.join(' ')}
    aria-label={label} data-tip={label+'\n'+fieldDetail(mix.detail)} onClick={()=>explain(true)}>
    {!full&&<span aria-hidden="true">{es.map(e=><Glyph key={e} e={e} size={16}/>)}</span>}
    {mix.name}
   </button>;
 }
 return <div className="x-recipes" role="group" aria-label="Affinity combinations">
  <div className="x-line x-affinities">
   {elements.map(e=><span key={e} style={tone(e)} tabIndex={0} data-tip={wordTip(e)}><Glyph e={e} size={20}/>{cap(e)}</span>)}
   <i aria-hidden="true">→</i>{result(elements,true)}
  </div>
  <div className="x-pairs">{trio?pairs.map(es=>result(es)):<span>{fieldCue(elements)}</span>}</div>
  {open&&<Modal label="Affinity combinations" close={()=>explain(false)}>
   <div className="x-stack x-mixbook">
    <p>Overlap spells or cast onto an existing field. Allies and enemies can add to the mix.</p>
    {mixes.map(es=>{
     const m=reaction(es);
     return <div key={es.join()} className="x-mixrow"><div className="x-line x-affinities">
      {es.map(e=><span key={e} style={tone(e)}><Glyph e={e} size={19}/>{cap(e)}</span>)} → <b>{m.name}</b></div>
      <p><Keywords text={fieldDetail(m.detail)}/></p></div>;
    })}
   </div>
  </Modal>}
 </div>;
}

export function Home({session,guide}:{session:Session;guide:()=>void}){
 const {start,local,busy,resume}=session;
 const [browser]=useState(readSetup);
 const initial=useSyncExternalStore(listen,()=>browser,()=>serverSetup);
 const [id,who]=useState('oh_tipi'),[custom,setCustom]=useChoice(initial.custom);
 useEffect(()=>{
  const timer=window.setTimeout(preparePortraits,160);
  return ()=>clearTimeout(timer);
 },[]);
 const suggested=defaultSign(id),sign=custom[id]??suggested;
 function choose(value:Sign){
  const next={...custom};
  if(value===suggested)delete next[id];else next[id]=value;
  setCustom(next);
  try{localStorage.setItem('hex.signs.1',JSON.stringify(next))}catch{}
  set('solo');
 }
 const [seed,change]=useChoice(initial.seed),[nickname,name]=useChoice(initial.nickname),[invite,join]=useChoice(initial.invite);
 const [panel,set]=useChoice<Panel>(initial.panel),[press,cast]=useState(false),[returnTo,back]=useState<'join'|'host'>();
 const settle=useCallback(()=>cast(false),[]);
 const hero=heroes[id],opener=spells[repertoire(id)[0]],race=heritage(id);
 const solo=local.view?.run;
 function launch(mode:'solo'|'host'|'join'|'resume',code=''){
  try{localStorage.setItem('hex.call',nickname)}catch{}
  void start({hero:id,name:nickname,sign},seed||'FIRE',mode,code);
 }
 const world=()=> <div className="x-input"><label>Map seed <input maxLength={14} onChange={e=>change(from(e.target.value))} value={seed} placeholder="FIRE" data-tip={wordTip('seed')}/></label>
  <button type="button" onClick={()=>change(randomSeed())} aria-label="Roll a new seed" data-tip="Roll a different map">↻</button></div>;
 return <div className="x-home" data-hex-home="">
  <Vista/><div className="x-veil"/>
  <header className="x-top">
   <h1 className="x-wordmark">HEX <span>Tactics</span></h1>
   <div className="x-line">{solo&&<button className="x-quiet" onClick={resume}>Resume · {solo.floor}/9</button>}
    {local.recent&&<button onClick={()=>launch('resume',local.recent!)} disabled={busy}>Rejoin {local.recent}</button>}
    <button className="x-quiet" onClick={()=>set('modes')}>More modes</button>
    <button onClick={guide}>Field guide</button></div>
  </header>
  <div className="x-homewrap">
   <section className="x-showcase" style={tone(hero.elements[0])}>
    <Showcase id={id} casting={press} onCast={()=>cast(true)} settle={settle}/>
    <div className="x-identity">
     <div className="x-line"><span data-tip={identity(id)+' · Every champion occupies one hex.'} tabIndex={0}>{hero.race}</span>
      <strong><Keywords text={hero.hp+' HP'}/></strong></div>
     <h2>{hero.name}</h2>
     <Affinities key={id} elements={hero.elements}/>
     <p><Keywords text={hero.passive}/></p>
     <div className="x-heritage" data-tip={hero.race+' · '+race.name}><Keywords text={race.detail}/></div>
    </div>
   </section>
   <section className="x-roster">
    <Gallery id={id} pick={key=>{who(key);cast(false)}}/>
    <div className="x-opening" style={tone(opener.element)}>
     <Glyph e={opener.element} size={33}/>
     <div><b data-tip={spellTip(opener)} tabIndex={0}>{opener.name}</b> <span>· First spell</span>
      <p><Keywords text={description(opener)+' · '+opener.ap+' AP'}/></p>
     </div>
     <button className="x-text" onClick={()=>set('tune')}>Spellbook →</button>
    </div>
    <ChosenSign value={sign} choose={()=>set('sign')}/>
    <div className="x-start">
     {returnTo?<div className="x-spread"><button className="x-text" onClick={()=>back(undefined)}>Cancel</button>
      <button className="x-coop" onClick={()=>set(returnTo)}>{returnTo==='join'?'Back to invite '+invite:'Back to party'} →</button></div>:
     <><div className="x-spread">{world()}<button className="x-text" onClick={()=>set('join')}>Join by code</button></div>
     <div className="x-grid-two"><button className="x-primary" disabled={busy} data-hex-solo="" onClick={()=>solo?set('replace'):launch('solo')}>Play solo</button>
     <button className="x-coop" onClick={()=>set('host')}>With friends <small>2–8</small></button></div></>}
    </div>
   </section>
  </div>
  {panel==='modes'&&<Modal label="More modes" close={()=>set('solo')}><div className="x-stack">
   {legacyModes.map(({label,href})=><a key={href} className="x-link" href={href}>{label} →</a>)}
  </div></Modal>}
  {panel==='replace'&&<Modal label="Start over?" close={()=>set('solo')}><p>Your solo climb on {solo?.seed} is on floor {solo?.floor}. A fresh start replaces that climb.</p><div className="x-grid-two"><button onClick={resume}>Resume</button><button className="x-primary" onClick={()=>launch('solo')}>New climb</button></div></Modal>}
  {(panel==='join'||panel==='host')&&<Modal label={panel==='join'?'Join friends':'Create a party'} close={()=>{back(undefined);set('solo')}}>
    <form className="x-stack x-connect" onSubmit={e=>{e.preventDefault();if(!busy&&(panel==='host'||invite.length===7))launch(panel,panel==='join'?invite:'')}}>
     <div className="x-line"><Face id={id} size={72}/><div><h3>{hero.name} · {signs[sign].name}</h3>
      <button type="button" className="x-text" onClick={()=>{back(panel);set('solo')}}>Change champion or sign</button></div></div>
     <label className="x-input">Name<input maxLength={16} placeholder={hero.name} value={nickname} onChange={e=>name(e.target.value)}/></label>
     {panel==='host'?world():<label className="x-input">Invite<input placeholder="7 characters or link" spellCheck={false} value={invite} onChange={e=>join(codeFrom(e.target.value))}/></label>}
     {session.error&&<p role="alert">{session.error}</p>}
     <button type="submit" className="x-primary" disabled={busy||panel==='join'&&invite.length!==7}>{busy?'Connecting…':panel==='join'?'Join party':'Create invite'}</button>
     <button type="button" className="x-text" onClick={()=>set(panel==='host'?'join':'host')}>{panel==='host'?'I have an invite':'Host a new party'}</button>
    </form></Modal>}
  {panel==='sign'&&<Modal label={'Sign for '+hero.name} close={()=>set('solo')}>
   <p>One bonus per fight. Your choice is saved for this champion on this device.</p>
   <StarChoice value={sign} onChange={choose} suggested={suggested}/>
  </Modal>}
  {panel==='tune'&&<ProfileBook hero={id} close={()=>set('solo')}/>}
 </div>
}
export function Lobby({session}:{session:Session}){
 const {run,seat,code}=session.view!;
 const [copied,mark]=useState(false),[fallback,show]=useState(false);
 const href=location.origin+'/tower?join='+code;
 const active=liveSeats(run),host=seat===(run.host??0);
 return <section className="x-centre"><div className="x-sheet x-lobby"><h2>Party · {code}</h2>
  <div className="x-people">{active.map(s=><div key={s.seat} tabIndex={0} data-tip={heroes[s.hero].name+' · '+heroes[s.hero].passive+(s.sign?'\n'+signs[s.sign].name+' · '+signs[s.sign].detail:'')}>
   <Face id={s.hero} size={82}/><b>{s.name}{s.seat===seat?' · You':''}</b>
   <small>{s.sign&&<SignIcon id={s.sign} size={18}/>} {s.name===heroes[s.hero].name?s.sign&&signs[s.sign].name:heroes[s.hero].name}</small>
  </div>)}</div>
  <button className="x-coop" onClick={async()=>{try{await navigator.clipboard.writeText(href);mark(true)}catch{show(true)}}}>{copied?'Link copied':'Copy invite link'}</button>
  {fallback&&<input aria-label="Invite link" readOnly value={href} onFocus={e=>e.target.select()}/>}
  {active.length>=3&&<div className="x-route-mode">
   <div className="x-tabs">{[true,false].map(on=><button key={String(on)} disabled={!host||session.busy} aria-pressed={!!run.linked===on} onClick={()=>session.send({op:'mode',linked:on})}>{on?'Crossings':'Free climb'}</button>)}</div>
   <p>{run.linked?'Clear '+[2,4,6].map(f=>crossingGoal(active.length,f,run.trail)).join(' / ')+' rooms across floor pairs 2–3, 4–5 and 6–7. Camps count.':run.guided&&active.length>=6?'Any route. Wounds carry after floor 3. Extra hits cost 2 max HP. Swap, camp or regroup after separate fights.':run.trail?'Any route. After floor 3, wounds carry over. Camp, rest a fighter or regroup to heal.':'Stay together or split up. Everyone advances together.'}</p>
  </div>}
  {host?<button className="x-primary" disabled={active.length<2||session.busy} onClick={()=>session.send({op:'start'})}>{active.length<2?'Waiting for a friend':'Start with '+active.length+' players'}</button>:<p>Waiting for {run.seats[run.host??0]?.name} to start</p>}
 </div></section>
}
