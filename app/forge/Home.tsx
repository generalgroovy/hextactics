import {preload} from 'react-dom';
import {identity,stature} from '../../lib/forge/appearance';
import {points} from '../../lib/forge/points';
import {Miniature,Showcase,RosterPose} from './AffinityHex';
import {crossingGoal,finalFork} from '../../lib/forge/crossing';
import {preparePortraits} from './stage-art';
import {useCallback,useEffect,useState,useSyncExternalStore} from 'react';
import {heroes,spells} from '../../lib/forge/content';
import {partnerships} from '../../lib/forge/partnership';
import {prepareIslands} from './painting';
import {doors} from '../../lib/forge/world';
import {begin,openingBattle,liveSeats,type Seat} from '../../lib/forge/run';
import {reaction} from '../../lib/forge/reactions';
import {fieldCue,fieldDetail,terms} from './terms';
import type {Sign,Element} from '../../lib/forge/model';
import {elements as elementOrder} from '../../lib/forge/model';
import {heritage} from '../../lib/forge/heritage';
import {baseCast,defaultSign,isSign,repertoire,signs} from '../../lib/forge/schools';
import {matches} from '../../lib/forge/matches';
import {MatchCard} from './MatchCard';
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
const firstPicks=Object.keys(starters).map(k=>heroes[k]);
// Three even rows. Within each, the opening school determines the order.
const roster=Object.values(heroes).sort((a,b)=>a.elements.length-b.elements.length||
 elementOrder.indexOf(a.elements[0])-elementOrder.indexOf(b.elements[0]));
const rows=['1 affinity · Three spells in one element','2 affinities · Two spells in each element','3 affinities · Three possible pairs'];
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
 const [all,browse]=useState(!starters[id]);
 const visible=all?roster:firstPicks;
 const focus=visible.some(h=>h.id===id)?id:visible[0].id;
 return <>
  <div className="x-spread">
   <h2>Choose a champion</h2>
   <div className="x-tabs x-filter" role="group" aria-label="Show champions">
    <button aria-pressed={!all} onClick={()=>{if(!starters[id])pick(firstPicks[0].id);browse(false)}}>First picks</button>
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
   {all&&rows.map((text,i)=><span className="x-affinity-count" key={i} style={{gridRow:i+1}} data-tip={text} aria-label={text}>{i+1}</span>)}
   {visible.map(h=><button key={h.id} style={tone(h.elements[0])} tabIndex={focus===h.id?0:-1}
     aria-label={h.name} aria-description={h.elements.map(cap).join(', ')} data-tip={id===h.id?undefined:h.name+' · '+h.race+' · '+points(h.hp)+' HP\n'+h.elements.map(cap).join(' + ')+(h.elements.length===2?' → '+reaction(h.elements).name:'')+'\n'+h.passive} aria-pressed={id===h.id} onClick={()=>pick(h.id)}>
     <Miniature id={h.id}/>
     {!all&&starters[h.id]&&<span><b>{h.id==='treevor_mason'?'Treevor':h.name}</b><small>{starters[h.id]}</small></span>}
    </button>)}
  </div>
 </>;
}

function Affinities({elements}:{elements:Element[]}){
 const [open,explain]=useState(false);
 const pairs=elements.flatMap((e,i)=>elements.slice(i+1).map(f=>[e,f]));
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
   {elements.length===1&&<><small>Specialist</small><button type="button" className="x-mix x-specialist" data-specialist={elements[0]} data-tip={'From floor 2 · '+spells[baseCast[elements[0]]].name+' on '+matches[elements[0]].field+'. '+matches[elements[0]].detail} onClick={()=>explain(true)}><span aria-hidden="true">✦</span>{matches[elements[0]].name}</button></>}
   {elements.length===2&&<><svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M1 7h15m-6-6 6 6-6 6"/></svg>{result(elements,true)}</>}
  </div>
  <div className="x-pairs">{trio?pairs.map(es=>result(es)):<span>{fieldCue(elements)}</span>}</div>
  {open&&<Modal label={elements.length===1?'Match the ground':'Affinity combinations'} close={()=>explain(false)}>
   <div className="x-stack x-mixbook">
    {elements.length===1?<><MatchCard element={elements[0]}/><p>From floor 2, aim at the star on a matching hex. Set it up yourself or use a friend’s field.</p></>:<p>Overlap two elements on one hex. The field affects both teams.</p>}
    {pairs.map(es=>{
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
 // Make the same roster assets discoverable during server rendering and in the shell.
 for(const image of ['roster','valley','steps','plinths'])preload('/pixel/field/'+image+'.webp'+(image==='valley'?'':'?v=spritegen111'),{as:'image'});
 preload('/fonts/source-sans-3-latin-wght-normal.woff2',{as:'font',type:'font/woff2',crossOrigin:'anonymous'});
 preload('/fonts/cinzel-latin-wght-normal.woff2',{as:'font',type:'font/woff2',crossOrigin:'anonymous'});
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
 const solo=local.view?.run;
 // Begin the centre island while the player is choosing their starter.
 // Ground is seed-only. Switching champion or sign must not restart it.
 useEffect(()=>{
  if(panel!=='solo'||solo||!seed)return;
  const r=begin(seed,{hero:id,name:'',sign});
  return prepareIslands([openingBattle(r,doors(seed,1,r.rules)[1],r.seats)]);
 },[seed,panel,!!solo]);
 const settle=useCallback(()=>cast(false),[]);
 const hero=heroes[id],opener=spells[repertoire(id)[0]],race=heritage(id);
 function launch(mode:'solo'|'host'|'join'|'resume',code=''){
  try{localStorage.setItem('hex.call',nickname)}catch{}
  void start({hero:id,name:nickname,sign},seed||'FIRE',mode,code);
 }
 const world=()=> <div className="x-input"><label>Map seed <input maxLength={14} onChange={e=>change(from(e.target.value))} value={seed} placeholder="FIRE" data-tip={wordTip('seed')}/></label>
  <button type="button" onClick={()=>change(randomSeed())} aria-label="Roll a new seed" data-tip="Roll a different map"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 8a7 7 0 1 0-1 5M11 8h5V3"/></svg></button></div>;
 return <div className="x-home" data-hex-home="">
  <Vista/><div className="x-veil"/>
  <header className="x-top">
   <h1 className="x-wordmark">HEX <span>Tactics</span></h1>
   <div className="x-line">{solo&&<button className="x-quiet" onClick={resume}>Resume · {solo.floor}/9</button>}
    {local.recent&&<button onClick={()=>launch('resume',local.recent!)} disabled={busy}>Rejoin {local.recent}</button>}
    <button className="x-quiet" onClick={()=>set('modes')}>More modes</button>
    <button onClick={guide} aria-keyshortcuts="/ ?" data-tip="/ · Find a term, spell or champion">Field guide</button></div>
  </header>
  <div className="x-homewrap">
   <section className="x-showcase" style={tone(hero.elements[0])}>
    <Showcase id={id} casting={press} onCast={()=>cast(true)} settle={settle}/>
    <div className="x-identity">
     <div className="x-line"><span data-tip={identity(id)+' · Every champion occupies one hex.'} tabIndex={0}>{stature(id).label} {hero.race}</span>
      <strong><Keywords text={points(hero.hp)+' HP'}/></strong></div>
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
     <button className="x-text" onClick={()=>set('tune')}>Spellbook</button>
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
function Together({hero,friend}:{hero:string;friend:Seat}){
 const options=partnerships(hero,friend.hero);
 const [selection,choose]=useState('');
 const selected=options.find(p=>p.id===selection)??options[0];
 if(!selected)return <section className="x-together" aria-label={'Combinations with '+friend.name}>
  <strong>{heroes[hero].name} + {friend.name}</strong>
  <div className="x-duet"><Glyph e={heroes[hero].elements[0]} size={20}/>
   Both cast {cap(heroes[hero].elements[0])}. Use a friend’s {matches[heroes[hero].elements[0]].field} for <b>{matches[heroes[hero].elements[0]].name}</b>.</div>
 </section>;
 const name=reaction(selected.mix).name;
 return <section className="x-together" aria-label={'Combinations with '+friend.name}>
  <div className="x-spread">
   <strong>{heroes[hero].name} + {friend.name}</strong>
   <small>{selected.floor===1?'Opening spells':'From floor '+selected.floor}</small>
  </div>
  {options.length>1&&<div className="x-party-pairs" role="group" aria-label="Choose a combination">
   {options.map(p=>{
    const mix=reaction(p.mix);
    return <button key={p.id} data-pair={p.id} aria-pressed={selected.id===p.id}
     aria-label={cap(p.mine.element)+' and '+cap(p.theirs.element)+' make '+mix.name}
     data-tip={'You · '+p.mine.name+' + '+friend.name+' · '+p.theirs.name+'\n'+mix.name+' · '+fieldDetail(mix.detail)}
     onClick={()=>choose(p.id)}>
     <Glyph e={p.mine.element} size={19}/><Glyph e={p.theirs.element} size={19}/>{mix.name}
    </button>;
   })}
  </div>}
  <div className="x-duet" data-pair={options.length===1?selected.id:undefined} aria-live="polite">
   <Glyph e={selected.mine.element} size={20}/>
   <span style={tone(selected.mine.element)} data-tip={spellTip(selected.mine)} tabIndex={0}>{selected.mine.name}</span> +
   <Glyph e={selected.theirs.element} size={20}/><span style={tone(selected.theirs.element)} data-tip={friend.name+' · '+spellTip(selected.theirs)} tabIndex={0}>{selected.theirs.name}</span>
   → <b>{name}</b><span><Keywords text={fieldCue(selected.mix)}/></span>
  </div>
 </section>;
}
export function Lobby({session}:{session:Session}){
 const {run,seat,code}=session.view!;
 const [copied,mark]=useState(false),[fallback,show]=useState(false);
 const href=location.origin+'/tower?join='+code;
 const active=liveSeats(run),host=seat===(run.host??0);
 const goals=[2,4,6].map(f=>crossingGoal(active.length,f,run.trail,run.partners));
 const choice=run.foresight&&run.trail&&run.partners&&(active.length===5||active.length>=7);
 const crossingTip=choice?'Floors 2–3 · '+goals[0]+' rooms. Clear '+goals[1]+' on 4–5 and '+(goals[2]+1)+' on 6–7, or take one extra early to save one later.':
  'Clear '+goals.join(' / ')+' rooms across floors 2–3, 4–5 and 6–7.';
 const me=run.seats[seat];
 const [comparison,compare]=useState<number>();
 const [candidate,pick]=useState<string>();
 const [saved]=useState(()=>readSetup().custom);
 const peers=active.filter(s=>s.seat!==seat);
 const friend=peers.find(s=>s.seat===comparison)??peers[0];
 const hero=candidate??me.hero;
 const sign=hero===me.hero&&me.sign||saved[hero]||defaultSign(hero);
 return <section className="x-centre"><div className={'x-sheet x-lobby'+(candidate?' x-changing':'')}>
  <div className="x-spread x-party-header"><h2>Party · {code}</h2>
  {!candidate&&<button className="x-coop" onClick={async()=>{try{await navigator.clipboard.writeText(href);mark(true)}catch{show(true)}}}>{copied?'Link copied':'Copy invite link'}</button>}
  </div>
  {fallback&&!candidate&&<input aria-label="Invite link" readOnly value={href} onFocus={e=>e.target.select()}/>}
  <div className="x-people" role="group" aria-label="Compare with a friend">
   {[me,...peers].map(s=>{
    const own=s.seat===seat,id=own?hero:s.hero,h=heroes[id];
    const label=own?'You':s.name===h.name&&h.id==='treevor_mason'?'Treevor':s.name;
    return <button type="button" key={s.seat} data-seat={s.seat} data-self={own||undefined}
      aria-label={own?'Change champion':'Pair with '+s.name} aria-pressed={!own&&friend===s} aria-disabled={!run.pairs}
      data-tip={h.name+' · '+h.elements.map(cap).join(' + ')+'\n'+h.passive+(s.sign?'\n'+signs[own?sign:s.sign].name+' · '+signs[own?sign:s.sign].detail:'')}
      onClick={()=>{if(run.pairs){if(own)pick(hero);else compare(s.seat)}}}>
     <RosterPose id={id} size={candidate?44:68}/><b>{label}</b>
     <small>{h.elements.map(e=><Glyph key={e} e={e} size={17}/>)}</small>
    </button>;
   })}
  </div>
  {run.pairs&&friend&&<Together key={hero+'-'+friend.seat+'-'+friend.hero} hero={hero} friend={friend}/>}
  {candidate?<div className="x-party-edit">
   <Gallery id={hero} pick={pick}/>
   <div className="x-spread">
    <button className="x-quiet" onClick={()=>pick(undefined)}>Cancel</button>
    <span className="x-line" data-tip={signs[sign].detail} tabIndex={0}><SignIcon id={sign} size={21}/>{signs[sign].name}</span>
    <button className="x-primary" disabled={session.busy} onClick={()=>{
     if(hero!==me.hero)session.send({op:'champion',hero,sign});
     pick(undefined);
    }}>Choose {heroes[hero].name}</button>
   </div>
  </div>:<>
  {run.pairs&&<button className="x-text" onClick={()=>pick(me.hero)}>Change champion</button>}
  {active.length>=3&&<div className="x-route-mode">
   <div className="x-tabs">{[true,false].map(on=><button key={String(on)} disabled={!host||session.busy} aria-pressed={!!run.linked===on} onClick={()=>session.send({op:'mode',linked:on})}>{on?'Crossings':'Free climb'}</button>)}</div>
   <p>{run.teamPlays&&active.length>=6?<>{run.linked?crossingTip+' Cover every path on 8.':'Any path. Spread attacks to avoid extra fatigue.'} <span tabIndex={0} data-tip={terms['Team play']}>From floor 3, wounds carry. Team plays save 20 max HP.</span></>:run.linked?crossingTip+' '+(finalFork(run)?'Cover all paths on 8. ':'')+'Camps count.':run.partners&&active.length>=6?'Any path. Spread attacks to avoid fatigue. Split up and regroup to heal.':run.relay&&active.length>=4?'Any path. Wounds carry after floor 3. Win separate fights and regroup for full HP.':run.guided&&active.length>=6?'Any route. Wounds carry after floor 3. Extra hits cost 20 max HP. Swap, camp or regroup after separate fights.':run.trail?'Any route. After floor 3, wounds carry over. Camp, rest a fighter or regroup to heal.':'Stay together or split up. Everyone advances together.'}</p>
  </div>}
  {host?<button className="x-primary" disabled={active.length<2||session.busy} onClick={()=>session.send({op:'start'})}>{active.length<2?'Waiting for a friend':'Start with '+active.length+' players'}</button>:<p>Waiting for {run.seats[run.host??0]?.name} to start</p>}
  </>}
 </div></section>
}
