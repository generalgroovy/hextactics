'use client';
import {useEffect,useMemo,useState} from 'react';
import {healingAid,frontOf,liveSeats,canClaim,rescueTarget,chart,savedReward,type Front} from '../../lib/forge/run';
import {points} from '../../lib/forge/points';
import {prepareIslands} from './painting';
import {RallyMark,shieldHelp} from './Rally';
import {Party} from './Party';
import {SignIcon} from './SignIcon';
import {signCue} from './signCues';
import {weapons} from '../../lib/forge/weapons';
import {forms} from '../../lib/forge/forms';
import {heroes,spells} from '../../lib/forge/content';
import {reaction} from '../../lib/forge/engine';
import {Home,Lobby} from './Home';
import {Trail,Payout,SummitPerk} from './Trail';
import {Guide,Keywords,Modal,Face,PowerList,nameOf,Glyph,cap} from './Pieces';
import {useSession,type Session} from './session';
import Arena from './Arena';
import Vista from './Vista';
import './forge.css';

export default function Forge(){
 const session=useSession();
 const [guide,show]=useState(false);
 const help=()=>show(true);
 useEffect(()=>{
  const lookup=(e:KeyboardEvent)=>{
   if((e.key!=='/'&&e.key!=='?')||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.defaultPrevented||
    document.querySelector('dialog[open]')||e.target instanceof HTMLElement&&
    (e.target.isContentEditable||e.target.matches('input,textarea,select')))return;
   e.preventDefault();show(true);
  };
  window.addEventListener('keydown',lookup);return ()=>window.removeEventListener('keydown',lookup);
 },[]);
 return <main className="x-game">
  {session.view?<Expedition session={session} guide={help}/>:<Home session={session} guide={help}/>}
  {guide&&<Guide close={()=>show(false)}/>}
  {session.error&&<button className="x-error" role="alert" onClick={()=>session.setError('')}>{session.error} ×</button>}
 </main>
}
export function Expedition({session,guide}:{session:Session;guide:()=>void}){
 const {run:r,seat,code}=session.view!,me=r.seats[seat];
 const [watch,tune]=useState(seat),[menu,pause]=useState(false),[muted,mute]=useState(false),[speed,rate]=useState(1);
 const [ledger,review]=useState(false);
 const [party,checkParty]=useState(false),[retire,confirmRetire]=useState(false);
 const [phase,label]=useState(''),[manual,replay]=useState('');
 const own=frontOf(r,seat),f=frontOf(r,watch)??own;
 const id=f?.door.id||'',turn=f?.game?.round,stamp=id+'/'+turn;
 const [last,record]=useState(stamp);
 const playing=!!f?.replay&&(manual===stamp||last!==stamp&&last.split('/')[0]===id);
 useEffect(()=>{if(!playing){record(stamp);replay('');label('')}},[playing,stamp]);
 useEffect(()=>{if(watch!==seat&&(r.phase!=='rooms'||!frontOf(r,watch)))tune(seat)},[r,seat,watch]);
 useEffect(()=>{try{mute(localStorage.getItem('hex.quiet')==='1')}catch{}},[]);
 const skip=()=>{record(stamp);replay('');label('')};
 const end=r.phase==='lost'||r.phase==='won',room=r.phase==='rooms';
 const battle=!!f?.game&&(playing||room&&!canClaim(f)),spectate=f!==own;
 // Votes, rescues and draft changes keep the same terrain. Only
 // the participating rooms of this floor qualify for prefetch.
 useEffect(()=>{
  if(!room||r.fronts.length<2)return;
  return prepareIslands(r.fronts.flatMap(g=>g!==own&&g.game&&!g.game.winner?[g.game]:[]));
 },[r.floor,r.seed,room,seat]);
 const leave=()=>{session.home();pause(false)};
 const team=liveSeats(r);
 const multiplayer=!!code&&!end&&!me.retired&&team.length>1;
 const saved=savedReward(r,me);
 const rescue=useMemo(()=>battle&&room&&own&&!spectate&&!playing?rescueTarget(r,own):undefined,[r,battle,room,own,spectate,playing]);
 return <div className="x-stage">
  {!battle&&<><Vista/><div className="x-dim"/></>}
  <header className="x-top">
   <div className="x-line"><strong data-tip={'Seed · '+r.seed}>Floor {r.floor} / 9</strong>
    {battle&&<><span className="x-place" data-tip={f!.door.form?f!.door.title+' · '+f!.door.hint:undefined}>{f!.door.form?forms[f!.door.form].name:f!.door.title}</span><b className="x-round">{playing?({move:'Movement',cast:'Cast',impact:'Impact',field:'Aftermath'}[phase]||'Movement'):'Turn '+turn}</b></>}
    {!battle&&<span className="x-faint">{r.seed}</span>}
    {code&&r.phase!=='lobby'&&(multiplayer?<button className="x-text" aria-haspopup="dialog" data-tip="Party status · cover a disconnected friend" onClick={()=>checkParty(true)}>Party{session.view!.recovery?' •':<small> {code}</small>}</button>:<small>Party {code}</small>)}
   </div>
   {room&&r.fronts.length>1&&<div className="x-line x-watch">
    {rescue&&<button className="x-relief" data-help={rescue.u.id} disabled={session.busy}
      data-tip={'Protect '+rescue.u.name+' ('+points(rescue.u.hp)+' HP) on '+['West','Centre','East'][rescue.f.door.lane]+'. '+shieldHelp(healingAid(r),r.teamwork,rescue.rally)+(rescue.keep?' Protect them now to keep Rally.':'')+(rescue.saved?' Forecast · down → '+points(rescue.saved)+' HP. Hidden orders may change this.':'')+' Once per path. Watch to choose.'}
      onClick={()=>session.send({op:'aid',round:rescue.f.game!.round,door:rescue.f.door.id,target:rescue.u.id})}>{rescue.rally&&<RallyMark/>}{rescue.saved?'Save ':rescue.keep?'Keep Rally · ':'Shield '}{rescue.u.name} · {['West','Centre','East'][rescue.f.door.lane]}</button>}
    <label data-tip={r.rescues&&r.floor>=4?'Defeat a rival to shield another fight. Watch to choose who gets the shield. The first shield from a battle also gives their team Rally.':undefined}>{!rescue&&'Watch '}<select aria-label="Watch a room" value={id} onChange={e=>{skip();tune(r.fronts.find(g=>g.door.id===e.target.value)!.seats[0])}}>{r.fronts.map(g=><option key={g.door.id} value={g.door.id}>{g===own?'My room':r.seats[g.seats[0]].name+' · '+g.door.title}{canClaim(g)?' ✓':''}</option>)}</select></label></div>}
   <div className="x-line">
    {f?.replay&&!playing&&<><button onClick={()=>review(true)} className="x-quiet">Last turn</button><button onClick={()=>replay(stamp)} className="x-quiet">Replay</button></>}
    {playing&&<button onClick={skip}>Skip</button>}
    {battle&&<button onClick={()=>rate(speed===1?1.6:speed===1.6?0.65:1)} className="x-quiet" data-tip="Playback speed">{speed}×</button>}
    <button className="x-quiet" onClick={()=>{try{localStorage.setItem('hex.quiet',muted?'0':'1')}catch{}mute(!muted)}}>{muted?'Unmute':'Sound on'}</button>
    <button className="x-quiet" onClick={guide} aria-keyshortcuts="/ ?" data-tip="/ · Find a term, spell or champion">Field guide</button>
    <button onClick={()=>pause(true)}>Menu</button>
   </div>
  </header>
  {me.retired?<section className="x-centre"><button onClick={leave}>Return to roster</button></section>:
   battle?<Arena key={id} session={session} f={f!} muted={muted} speed={speed} playing={playing} end={skip} onPhase={label}/>:
   end?<section className="x-centre"><div className="x-sheet"><div className="x-finish">{team.map(s=><Face key={s.seat} id={s.hero} size={team.length>4?75:124}/>)}</div>
    <h2>{r.phase==='won'?'Summit reached':'Defeated · '+(r.fronts.find(g=>g.game?.winner==='foes')?.door.title||'Floor '+r.floor)}</h2>
    {(r.partners||r.endurance)&&<p data-climb-result="" className={r.falls?'':'plus'}>{r.falls?r.falls+(r.falls===1?' knockout':' knockouts')+(r.firstFall?' · '+(r.falls>1?'First was ':'')+heroes[r.firstFall.hero].name+' on floor '+r.firstFall.floor:''):r.phase==='won'?'Clean climb · no one went down':'No friendly knockouts'}</p>}
    {r.trail&&team.length>1&&chart(r).extra>0&&<p className="x-return">{!!r.cleanFloors?.length&&<b data-tip="Three fights cleared without a knockout">{r.cleanFloors.length} clean {r.cleanFloors.length===1?'sweep':'sweeps'} · </b>}{chart(r).extra} extra paths · {r.seats.reduce((n,s)=>n+(s.reunions??0),0)} reunion echoes · {r.seats.reduce((n,s)=>n+(s.shields??0),0)} shields sent</p>}
    <p>{r.seed} · {r.rounds} turns across {team.length>1?r.trail?'all rooms':'all rooms · '+chart(r).extra+' extra paths cleared':'the climb'}</p><PowerList list={me.perks}/>
    {r.phase==='won'&&me.sign&&<SummitPerk/>}
    <div className="x-line"><button onClick={leave}>Roster</button>{!code&&<button className="x-primary" onClick={()=>{const seed=r.seed;leave();history.replaceState(null,'','?seed='+seed)}}>Same seed</button>}</div>
   </div></section>:
   r.phase==='lobby'?<Lobby session={session}/>:saved?<Payout key={'saved'+saved.floor} session={session} watch={tune}/>:r.phase==='map'?<Trail key={r.floor} session={session}/>:
   spectate?<section className="x-centre"><div className="x-sheet"><h2>{f?.door.title} cleared</h2><button onClick={()=>tune(seat)}>My room</button></div></section>:
   <Payout key={id} session={session} watch={tune}/>}
  {ledger&&f?.replay&&<RecordBook f={f} close={()=>review(false)}/>}
  {party&&multiplayer&&<Party session={session} close={()=>checkParty(false)}/>}
  {menu&&<Modal close={()=>{pause(false);confirmRetire(false)}} label={'Floor '+r.floor+' · '+r.seed}>
   <div className="x-stack"><PowerList list={me.perks}/>
    {retire&&multiplayer?<><p>Retiring gives up your place for this climb. To come back later, save and return to the roster.</p>
     <button onClick={()=>confirmRetire(false)}>Keep my place</button>
     <button disabled={session.busy} onClick={()=>{session.send({op:'leave'});pause(false);confirmRetire(false)}}>Retire permanently</button></>:<>
     <button className="x-primary" onClick={()=>pause(false)}>Continue</button>
     <button onClick={leave}>{end?'Roster':'Save & return to roster'}</button>
     {multiplayer&&<button disabled={session.busy} onClick={()=>confirmRetire(true)}>Retire from this party</button>}
    </>}
   </div>
  </Modal>}
 </div>
}
function RecordBook({f,close}:{f:Front;close:()=>void}){
 const {before,events,orders,freeReads}=f.replay!;
 const unit=(id?:string)=>before.units.find(u=>u.id===id);
 const acted=(id?:string)=>spells[orders.find(o=>o.unit===id)?.spell??''];
 return <Modal label={'Turn '+before.round+' · '+before.title} close={close}>
  {events.filter(e=>e.kind==='clash').map((e,i)=><div className="x-line" key={i}>
   <strong>{acted(e.actor)?.name} × {acted(e.target)?.name}</strong>
   <span><Keywords text={e.text+' · '+reaction(e.elements!).detail}/></span>
  </div>)}
  <div className="x-ledger">{before.units.filter(u=>u.hp>0).map(u=>{
   const after=f.game!.units.find(a=>a.id===u.id)!;
   const cast=acted(u.id),o=orders.find(a=>a.unit===u.id);
   const cue=signCue(before,u,events,freeReads,true);
   const actions=[o?.move?'Move':'',o?.guard||o?.action==='guard'?'Guard':'',cast?cast.name+(o?.echo&&u.echo?' + '+cap(u.echo):''):(o?.action==='strike'?u.weapon?weapons[u.weapon].name:'Strike':'')].filter(Boolean);
   const changes=events.flatMap(e=>{
    if((e.kind==='miss'||e.kind==='bounce')&&e.actor===u.id)return [e.text];
    if(e.kind==='excess'&&e.actor===u.id)return ['Third hit · no direct damage'];
    if(e.kind==='relay'&&e.actor===u.id)return ['Via '+unit(e.target)?.name];
    if(e.target!==u.id||e.kind==='clash'||e.kind==='strike')return [];
    if(['aid','rally','relay','rune','pickup','steal','echo'].includes(e.kind))return [e.text];
    if(e.kind==='status')return [cap(e.text!)];
    if(e.kind==='hit'||e.kind==='heal')return [(unit(e.actor)?.name??'')+' '+e.text];
    return e.kind==='blocked'?[e.text]:[];
   });
   return <div key={u.id}><Face id={nameOf(u)} size={40} still/><b className={u.seat<0?'minus':'plus'}>{u.name}</b>
    <span>{cast&&<Glyph e={cast.element} size={19}/>} {actions.join(' + ')||(cue?.trigger&&cue.id==='owl'?'Scout':'Wait')}</span>
    <span>{cue?.trigger&&<><SignIcon id={cue.id} size={19}/> </>}<Keywords text={[cue?.trigger,...changes].filter(Boolean).join(' · ')}/></span><strong>{points(u.hp)} → {points(after.hp)||'KO'}</strong></div>
  })}</div>
 </Modal>
}
