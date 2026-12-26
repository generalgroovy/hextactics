'use client';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {BEATS,openFight,openingChoices,openingForecast,openingScene,changeOpening,type Opening,type Seat,type OpeningInput} from '../../lib/first-fight';
import {distance} from '../../lib/game';
import {duelPointKey} from '../../lib/quick-duel';
import {getSpell,type SimCell,type SimState} from '../../lib/tactics-v18';
import {readVolley} from '../../lib/trail-guidance';
import {type ResolutionPhase} from '../../lib/feedback-v16';
import {presentArena} from '../../lib/skirmish-client-v18';
import ChampionFrames from './ChampionFrames';
import ElementIcon from './ElementIcon';
import DuelBoard from './DuelBoard';
import useBattlePresentation from './useBattlePresentationV44';
import useBattlePlayback from './useBattlePlaybackV44';

type Shared={seat:Seat;state:Opening;send:(input:OpeningInput)=>void;busy:boolean;notice:string};
const blank=new Set<string>();
const phases={move:'Everyone moves',cast:'Spells fly together',impact:'Spells land',settle:'Result'};
const art=(s:SimState):SimState=>({...s,boardRadius:3,cells:s.cells.filter(c=>distance(c,{q:0,r:0})<=3)});
const names=['Oh Tipi','Steezo'];
function resultLine(s:SimState){
  if(s.round===2)return 'Both safe! You moved before the fire landed.';
  if(s.winner===null)return s.round===3?'Joh is out. The Baron has '+s.units[2].hp+' health left.':'';
  const steam=s.lastResolution.some(e=>e.kind==='clash'&&e.terrain==='steam');
  return (steam?'Water stopped the fireball. The steam halves spell damage.':
    s.units[0].hp<s.units[0].maxHp?'Fire stopped fire, but the flames hurt Oh Tipi.':'The fireballs stopped each other and left burning ground.')+' Steezo landed the final hit.';
}

export default function FirstFight({shared,leave,finish,saved}:{shared?:Shared;saved?:boolean;leave:()=>void;finish:()=>void}){
  const [local,setLocal]=useState(openFight);
  const state=shared?.state??local;
  const {picks,played,ready}=state;
  const beat=played.length, complete=beat===BEATS.length;
  const [choosing,prompt]=useState<{beat:number;slot:Seat;spell?:number;note?:string}>();
  const [phase,setPhase]=useState<ResolutionPhase|null>(null);
  const [playId,setPlayId]=useState(0);
  const {audio,sound,audioReady,toggleSound,instant}=useBattlePresentation();
  const {clock,startReplay}=useBattlePlayback({audio,sound:sound&&audioReady,onPhase:setPhase,onComplete:()=>setPhase(null)});
  // Draft revisions never replay a turn. A reconnect starts at the latest decision.
  const transcript=JSON.stringify(played);
  const scene=useMemo(()=>openingScene(JSON.parse(transcript)),[transcript]);
  const {board,previous}=scene;
  const field=useMemo(()=>art(board),[board]);
  const prior=useMemo(()=>previous?art(previous):null,[previous]);
  const observed=useRef(beat);
  const [quiet,setQuiet]=useState(false);
  useEffect(()=>{setQuiet(matchMedia('(prefers-reduced-motion: reduce)').matches)},[]);
  function watch(){
    if(!previous)return;
    setPlayId(i=>i+1);
    clock.setSpeed(1.5);
    startReplay(presentArena(board,0).lastResolution);
  }
  useLayoutEffect(()=>{
    if(beat===observed.current)return;
    observed.current=beat;
    if(!instant&&!quiet)watch();
  },[beat,instant,quiet,board]);
  const config=choosing?.beat===beat?choosing:undefined;
  const slot:Seat=shared?.seat??config?.slot??(picks[0]===null?0:1);
  const friend=1-slot as Seat;
  const chosen=picks[slot];
  const waiting=!!shared&&ready[slot];
  const busy=!!phase||shared?.busy||waiting;
  const skip=shared&&state.leave[slot],otherSkip=shared&&state.leave[friend];
  const options=openingChoices(board,slot);
  const preparing=!complete&&(chosen===null||!!config);
  const selectedSpell=config?.spell;
  const aimed=selectedSpell===undefined?undefined:options[selectedSpell];
  const editable=preparing&&!busy&&!skip;
  const shown=useMemo(()=>{
    const draft:Opening['picks']=[...picks];
    if(aimed)draft[slot]=selectedSpell!;
    return complete?undefined:openingForecast(board,draft);
  },[board,complete,picks,slot,selectedSpell,!!aimed]);
  const volley=shown?readVolley(board,shown.after):undefined;
  const safe=editable&&beat===0;
  const target=beat===1&&slot===1?'Joh Haynes':'the Red Baron';
  const notice=config?.note;
  const stage=phase==='move'&&beat>1?'Holding position':phase?phases[phase]:'';
  const title=phase?stage:complete?'Victory!':skip?'Skip requested':waiting?'You’re ready':!preparing?'Plan ready':beat===0?'Move '+names[slot]:aimed?'Aim at '+target:beat===1?'Pick a spell':slot===0?'Stop the fireball':'Finish the fight';
  const answer=shown?.after.lastResolution.find(e=>e.kind==='clash');
  const danger=phase||answer?blank:new Set(shown?.danger.map(duelPointKey)??[]);
  const reaction=answer?.terrain==='steam'?'Water + Fire → Steam':answer?.terrain==='fire'?'Fire + Fire → Flames':null;
  const details=phase?['The fireball was aimed at your old positions.','Both heroes cast at once.','Watch where the shots meet.'][Math.min(beat-1,2)]:
    complete?resultLine(board):skip?'Your friend can join you or keep learning.':
    waiting?'Your friend can see your plan. The turn plays when you’re both ready.':
    notice??(!preparing?shared?'Ready when you like. Both plans play at once.':'Both heroes act together. Play the turn or change a plan.':
    beat===0?'Red stripes mark the blast. Pick a green check to dodge.':
    aimed?'Click the rival under the gold arrow.':
    beat===1?'Choose '+getSpell(options[0].spellId!).name+', then aim at '+target+'.':
    slot===0?'Choose a spell to meet the Baron’s fireball in the air.':
    'Oh Tipi can block the fireball. Choose your shot at the Baron.');
  function pick(value:number){
    if(!editable)return;
    if(shared){shared.send({kind:'pick',pick:value});prompt(undefined)}
    else{
      setLocal(changeOpening(state,slot,{kind:'pick',pick:value})!);
      prompt(picks[friend]===null?{beat,slot:friend}:undefined);
    }
  }
  function change(who:Seat){
    if(busy||complete||skip||(shared&&slot!==who))return;
    if(shared){if(picks[who]!==null)shared.send({kind:'pick',pick:null})}
    else setLocal(changeOpening(state,who,{kind:'pick',pick:null})!);
    prompt({beat,slot:who});
  }
  function play(){
    if(shared){shared.send({kind:waiting?'edit':'lock'});return}
    const one=changeOpening(state,0,{kind:'lock'})!;
    setLocal(changeOpening(one,1,{kind:'lock'})!);
    prompt(undefined);
  }
  function wrong(cell:SimCell){
    if(!editable)return;
    const hint=beat===0?shown?.danger.some(c=>!distance(c,cell))?'That tile will burn. Pick a green check.':'Choose one of the two green checks.':
      aimed?'Aim at the gold arrow above '+target+'.':'Choose a spell on the left first.';
    prompt({beat,slot,spell:selectedSpell,note:hint});
  }
  const choices=safe?options.map((o,i)=>({at:o.move!,move:true,choose:()=>pick(i),label:'Move '+names[slot]+' to the '+(i?'right':'left')+' safe tile'})):
    editable&&aimed?[{at:aimed.cast!,move:false,choose:()=>pick(selectedSpell!),label:'Aim '+getSpell(aimed.spellId!).name+' at '+target}]:[];
  const outer=shown?.orders??[];
  const launch=()=>shared?shared.send({kind:skip?'stay':'skip'}):finish();
  return <main className="qd-shell qd-match mt-battle ff-root">
    <header className="ff-top">
      <button onClick={leave}>‹ Menu</button>
      <ol aria-label="First battle">{BEATS.map((name,i)=><li key={name} data-done={beat>i} aria-current={i===beat?'step':undefined}><b>{beat>i?'✓':i+1}</b>{name}</li>)}</ol>
      <button aria-pressed={sound} onClick={()=>void toggleSound()}>Sound {sound?'on':'off'}</button>
    </header>
    <div className="ff-stage">
      <aside className="ff-guide" aria-label="Your turn">
        <div className="ff-goal">{complete?'First battle · Both rivals defeated':'First battle · Defeat both rivals'}</div>
        <div className="ff-pair">
          {([0,1] as const).map(i=>{
            const hero=board.units[i],pick=picks[i],mine=!shared||shared.seat===i;
            const planned=pick!==null?openingChoices(board,i)[pick]:undefined;
            const summary=complete?'Survived':phase?'':planned?.move?'Moving':planned?.spellId?getSpell(planned.spellId).name:'Planning';
            return <button key={i} disabled={!!busy||!mine||complete||!!skip} aria-pressed={preparing&&slot===i}
              aria-label={names[i]+(mine?' · Change plan':' · Friend')+(summary?' · '+summary:'')} onClick={()=>change(i)}>
              <ChampionFrames id={hero.championId} size={65}/><span><b>{names[i]}</b>
              <small>{shared?(mine?'You':'Friend')+' · ':''}{ready[i]?'Ready':summary}</small></span>
            </button>;
          })}
        </div>
        <div className="ff-ask" aria-live="polite">
          <h1>{title}</h1>
          <p>{details}</p>
        </div>
        {editable&&beat>0&&<div className="ff-kit">{options.map((order,i)=>{
          const spell=getSpell(order.spellId!);
          const effect=beat===1?'3 damage to '+target:slot===0?i===0?'Make protective steam':'Leave burning ground':i===0?'Deal 2 damage':'Deal 3 damage';
          return <button key={spell.id} aria-pressed={i===selectedSpell} onClick={()=>prompt({beat,slot,spell:i})}>
            <ElementIcon spell={spell} size={27}/><span><b>{spell.name}</b><small>{effect}</small></span>
          </button>
        })}</div>}
        {beat===2&&!!reaction&&!phase&&<div className="ff-mix" role="status">{reaction}
          <small>{answer?.terrain==='steam'?'Both shots stop. Steam halves spell damage.':
            shown!.after.units[0].hp<board.units[0].hp?'Both shots stop. Oh Tipi loses 1 health to fire.':'Both shots stop. The ground burns.'}</small></div>}
        {shared?.notice&&<p role="alert">{shared.notice}</p>}
        {otherSkip&&!skip&&!complete&&<button className="ff-action" onClick={launch} disabled={shared?.busy}>Join friend in adventure</button>}
        {!phase&&(!preparing||waiting)&&!skip&&<button className="ff-action" disabled={shared?.busy} onClick={complete?launch:play}>
          {complete?saved?'Back to my game':'Start adventure':shared?waiting?'Change plan':'Ready':'Play turn'}
        </button>}
        {skip&&<button className="ff-action" onClick={launch} disabled={shared?.busy}>Cancel</button>}
        {!phase&&!skip&&!complete&&!waiting&&!preparing&&<button className="ff-text" onClick={()=>change(slot)}>Change plan</button>}
        {!phase&&!skip&&!complete&&!otherSkip&&<button className="ff-text" disabled={shared?.busy} onClick={launch}>{shared?'Ask to skip':saved?'Back to my game':'Skip to adventure'}</button>}
      </aside>
      <section className="ff-scene" aria-label="Training meadow">
        <DuelBoard state={field} previous={prior} seat={0} selected={preparing?board.units[slot].id:null} phase={phase} clock={clock} playbackKey={playId}
          lesson={{choices,hero:preparing?board.units[slot].id:undefined}} moves={safe?new Set(choices.map(c=>duelPointKey(c.at))):blank}
          targets={aimed?new Set([duelPointKey(aimed.cast!)]):blank} path={blank} planned={outer} showHealth={!!beat&&!complete}
          threats={danger} destinations={new Map()} volley={volley} preview={shown?.after}
          landings={new Set(outer.flatMap(o=>o.move?[duelPointKey(o.move)]:[]))} onHover={()=>{}} onTile={wrong}/>
        <div className="ff-result" role="status">
          <span>{phase?phase==='settle'?resultLine(board):'Turn '+beat+' of 3':complete?shared&&skip?'Waiting for your friend.':shared&&otherSkip?'Your friend is ready. Choose Start adventure to go together.':saved?'Your saved adventure is unchanged.':'Next up · Five battles on the road to Moonkeep':
            beat?resultLine(board):'Everyone moves before spells fly.'}</span>
          {previous&&(!instant&&!quiet||phase)&&<button onClick={phase?clock.finish:watch}>{phase?'Skip animation':'Replay'}</button>}
        </div>
      </section>
    </div>
  </main>;
}
