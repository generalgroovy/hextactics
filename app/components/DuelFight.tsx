'use client';

import {STEP_PREF,playStep,firstSpells,changeSummary} from '../../lib/trail-steps';
import {provinceForMap,peopleOf} from '../../lib/lands';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import ChampionFrames from './ChampionFrames';
import DuelBoard, {DUEL_PLAYBACK_SPEED, type DuelAim} from './DuelBoard';
import ElementIcon from './ElementIcon';
import useBattlePlayback from './useBattlePlaybackV44';
import useBattlePresentation from './useBattlePresentationV44';
import {battleSpell, castAvailability, castSight, endgameForecast, getCell, legalCasts, legalMoves, movementBudget, movementEffort, movementPath, plannedProjectileClashes, previewField, spellArea, spellRange, STATUS_DEFINITIONS, type Order, type Seat, type SimCell, type SimState, type SimUnit, type TeamPlan} from '../../lib/tactics-v18';
import {getSignature, getSpell} from '../../lib/spells-v16';
import {duelPointKey, duelRecap, duelTerrainName, duelTerrainNote} from '../../lib/quick-duel';
import {distance, type Point} from '../../lib/game';
import {presentArena} from '../../lib/skirmish-client-v18';
import type {ResolutionPhase} from '../../lib/feedback-v16';
import {CHARMS, interceptedRivals, type Trail, type Charm} from '../../lib/moontrail';
import {editOrder, newDraft, planLanding, previewStep, restoreEdit, statusGains, ringWarning, spellHint, spellLine, type Edit} from '../../lib/duel-planning';
import {aimReport} from '../../lib/aim-report';
import {LESSONS, practiceScore, type PracticeScore} from '../../lib/moontrail-practice';
import type {SharedDraft} from '../../lib/moontrail-room';
import {formatTile} from '../../lib/board-labels-v17';
import {elementGuide, focusEffect, phaseOrder, reactionLine, previewTrail, duetExample, interceptExample, readVolley, shotSummary} from '../../lib/trail-guidance';

type Action = 'move' | 'choose' | {spellId: string};
type Practice={index:number;result?:PracticeScore;go:(index:number)=>void};

function PracticeCard({practice,score,heroes,reveal,setReveal}:{
  practice:Practice;score?:PracticeScore;heroes:SimUnit[];reveal:boolean;setReveal:(open:boolean)=>void;
}){
  const {index,result,go}=practice;
  const task=LESSONS[index];
  return <section className="mt-drill" aria-label="Practice turn">
    <nav aria-label="Choose a practice turn">{LESSONS.map((item,i)=>
      <button key={item.title} type="button" onClick={()=>go(i)} aria-current={index===i?'step':undefined}
        aria-label={item.title} title={item.title}>{i+1}</button>
    )}</nav>
    <p>{task.goal}</p>
    {!result && score && <strong data-solved={score.solved}>{score.solved?'✓ ':''}{score.label}</strong>}
    {!result && <details onToggle={event=>{if(!event.currentTarget.open)setReveal(false)}}>
      <summary>Hint</summary><p>{task.hint}</p>
      <button className="mt-reveal" type="button" aria-expanded={reveal} onClick={()=>setReveal(!reveal)}>
        {reveal?'Hide example':'Show one solution'}
      </button>
      {reveal && <ol>{task.example.map(([id,label],i)=>
        <li key={label}>{id?getSpell(id).name:name(heroes[i])} → <b>{label}</b></li>
      )}</ol>}
    </details>}
  </section>;
}

type Props = {
  practice?:Practice;
  state: SimState; matchId: string; seat: Seat; online: boolean; locked: boolean;
  busy: boolean; rematchReady: boolean; onCommit: (plan: TeamPlan) => void;
  onRematch: () => void; onLeave: () => void; notice: string;
  coop?: {slot:0|1; plans:(Order|null)[]; drafts?:SharedDraft[]; shareDraft?:(order?:Order)=>void; undo:()=>void; marks?:(Point|null)[]; mark?:(q:number,r:number)=>void};
  expedition?: {trail:Trail; intent: TeamPlan; label:string; seed:string; charms:Charm[]; finished:boolean};
};
const PHASE_LABEL: Record<ResolutionPhase, string> = {move: 'Moving', cast: 'Casting', impact: 'Impact', settle: 'Results'};
const point = ({q, r}: Point): Point => ({q, r});
const empty = new Set<string>();
const name = (unit: SimUnit) => unit.displayName ?? unit.championId;
const rounds = (n:number) => n+' round'+(n===1?'':'s');
const armed = (order?: Order) => !!(order?.cast || order?.guard);

function FighterRow({unit, current, owner, tag, summary, onChoose, onPeek, after}: {onPeek?:(id:string|null)=>void; unit: SimUnit; current: boolean; owner?: string; tag?: 'Preview'|'Draft'; summary?: string; onChoose: () => void; after?:SimUnit}) {
  const statuses = STATUS_DEFINITIONS.filter(status => unit.statuses[status.id]);
  const gains = after?.hp ? statusGains(unit,after) : [];
  const delta = after ? after.hp-unit.hp : 0;
  return <button type="button" className="qd-fighter-row" aria-pressed={current} onClick={onChoose} onPointerEnter={()=>onPeek?.(unit.id)} onPointerLeave={()=>onPeek?.(null)} onFocus={()=>onPeek?.(unit.id)} onBlur={()=>onPeek?.(null)}>
    <ChampionFrames id={unit.championId} size={43} paused/>
    <span className="mt-life" aria-hidden="true" data-gain={delta>0}><i style={{width:100*Math.min(unit.hp,after?.hp??unit.hp)/unit.maxHp+'%'}}/><b style={{width:100*Math.abs(delta)/unit.maxHp+'%'}}/></span>
    <span className="qd-fighter-detail">
      <span className="mt-fighter-name"><strong>{name(unit)}{after?.hp===0 && unit.hp>0 && <em className="mt-change">KO</em>}</strong>{owner && <span>{owner}</span>}</span>
      <small data-tip="HP keeps you alive. Spend Flux on spells. Guard to recover more.">{unit.hp ? <>{unit.hp}{after && delta!==0 && <b className="mt-forecast" data-loss={delta<0}> → {after.hp}</b>} HP · {unit.flux}{after && after.hp>0 && after.flux!==unit.flux && <b className="mt-flux"> → {after.flux}</b>} Flux</> : 'Defeated'}</small>
      {unit.hp > 0 && summary && <span className="mt-fighter-order" data-tag={tag}>{tag && <b>{tag} </b>}{summary}</span>}
      {(statuses.length>0 || gains.length>0) && <span className="qd-status-list">
        {statuses.map(status => {
          const value=unit.statuses[status.id]!,next=after?.statuses[status.id];
          const ward=status.id==='ward';
          const changed=next && (ward?next.power!==value.power:next.turns>value.turns);
          const title=status.description+' · '+rounds(value.turns)+(next?' → '+rounds(next.turns):'');
          return <span key={status.id} data-tip={title} data-fading={!!after&&!next}>{status.name} {ward?value.power:value.turns}{changed && next && ' → '+(ward?next.power:next.turns)}</span>
        })}
        {gains.filter(s=>!unit.statuses[s.id]).map(s=><span className="mt-status-gain" key={s.id} data-tip={s.description+' · '+rounds(after!.statuses[s.id]!.turns)}>+{s.name} {s.id==='ward'?after!.statuses[s.id]!.power:after!.statuses[s.id]!.turns}</span>)}
      </span>}
    </span>
  </button>;
}

export default function DuelFight({state, matchId, seat, online, locked, busy, rematchReady, onCommit, onRematch, onLeave, notice, expedition, coop, practice}: Props) {
  const roundKey = matchId + '/' + state.round;
  const depth=expedition?.trail.path.length??0;
  const [guided,guide]=useState(true);
  const [kitKey,showKit]=useState('');
  const steps=!!expedition&&!practice&&guided;
  useEffect(()=>{
    try{
      const preference=localStorage.getItem(STEP_PREF);
      if(preference)guide(preference==='guided');
    }catch{}
  },[]);
  function toggleGuide(){
    guide(!guided);
    try{localStorage.setItem(STEP_PREF,guided?'full':'guided')}catch{}
  }
  const [stored,setDraft]=useState(()=>{
    const initial=newDraft(roundKey);
    const saved=coop && (coop.plans[coop.slot]??coop.drafts?.[coop.slot]?.order);
    if(saved)initial.orders=[saved];
    return initial;
  });
  const draft=useMemo(()=>stored.key===roundKey?stored:newDraft(roundKey),[stored,roundKey]);
  const [selection, setSelection] = useState<{key: string; id: string | null; action: Action}>({key: '', id: null, action: 'move'});
  const [hovered, setHovered] = useState<Point | null>(null);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [reveal,setReveal]=useState(false);
  const [peek,setPeek]=useState<string|null>(null);
  const [lockPeek,setLockPeek]=useState<string|null>(null);
  const [spellPeek,setSpellPeek]=useState<string|null>(null);
  const [aimMessage, setAimMessage] = useState('');
  const [phase, setPhase] = useState<ResolutionPhase | null>(null);
  const [review, setReview] = useState<{previous: SimState | null; key: number}>({previous: null, key: 0});
  const observed = useRef({state, matchId});
  const {audio, sound, audioReady, toggleSound, instant} = useBattlePresentation();
  const {clock, startReplay} = useBattlePlayback({audio, sound: sound && audioReady, onPhase: setPhase, onComplete: () => setPhase(null)});

  useEffect(() => {window.scrollTo(0, 0)}, []);

  // Start the clock before the browser can paint the next planning state.
  // Draft revisions never replay a turn.
  useLayoutEffect(() => {
    const prior = observed.current;
    observed.current = {state, matchId};
    if (prior.matchId !== matchId) {
      clock.stop();
      setPhase(null);
      setReview({previous: null, key: 0});
      return;
    }
    if (prior.state.version === state.version || !state.lastResolution.length) return;
    setReview(current => ({previous: prior.state.version + 1 === state.version ? prior.state : null, key: current.key + 1}));
    setAimMessage('');
    setHovered(null);
    setInspectId(null);
    if (!instant) {
      clock.setSpeed(DUEL_PLAYBACK_SPEED);
      startReplay(presentArena(state, seat).lastResolution);
    }
  }, [state, matchId, clock, startReplay, seat, instant]);

  const own = state.units.filter(unit => unit.owner === seat);
  const rivals = state.units.filter(unit => unit.owner !== seat);
  const controlled = coop ? [own[coop.slot]] : own;
  const ownOrders = draft.orders;
  const allySeat=coop?1-coop.slot:undefined;
  const allyLock=coop&&coop.plans[1-coop.slot];
  const allyDraft=coop?.drafts?.[1-coop.slot]?.order;
  const mine=coop?.plans[coop.slot];
  const orders = useMemo(() => {
    const local=mine?[mine]:draft.orders;
    const partner=allyLock??allyDraft;
    if(!partner)return local;
    return allySeat===0?[partner,...local]:[...local,partner];
  }, [mine,draft,allyLock,allyDraft,allySeat]);
  const selected = controlled.find(unit => unit.id === selection.id && unit.hp > 0) ?? controlled.find(unit => unit.hp > 0);
  const restored=orders.find(entry=>entry.unitId===selected?.id);
  const action = selection.key === roundKey ? selection.action : steps&&restored?'choose':'move';
  const order = orders.find(entry => entry.unitId === selected?.id);
  const footwork=practice?.index===0;
  const completed=practice?.result;
  const playing = !completed && !phase && state.winner === null && !locked && !busy && !!selected;
  const forecastTurn = useMemo(() => {
    if (completed || phase || state.winner !== null || !expedition) return;
    return previewTrail(expedition.trail,orders,expedition.intent);
  }, [phase,state,expedition,orders,completed]);
  const projection=forecastTurn?.battle;
  // Aiming is private. Keep the lock warning tied to committed draft targets,
  // even when auto-advance has already selected the next teammate.
  const exposed=useMemo(()=>{
    if(phase || completed || locked || state.winner!==null)return [];
    return [...new Set(orders.flatMap(shot=>{
      const caster=state.units.find(u=>u.id===shot.unitId);
      if(!caster||!shot.cast)return [];
      return aimReport(state,caster,shot,orders,projection)?.risk.map(u=>u.name)??[];
    }))];
  },[phase,completed,locked,state,orders,projection]);
  const fatal = practice ? null : projection?.winner === 'draw' ? 'Double KO' : projection?.winner === 1 ? 'Defeat' : null;
  const spellId = playing && typeof action === 'object' ? action.spellId : null;
  const origin = selected && (order?.move ?? selected);
  const spell = selected && spellId ? battleSpell(state, selected.id, spellId) : undefined;
  const hoverCell = hovered ? getCell(state, hovered.q, hovered.r) : undefined;
  const moves = playing && action === 'move' && selected ? new Set(legalMoves(state, selected.id).map(duelPointKey)) : empty;
  const targets = spellId && selected && origin ? new Set(legalCasts(state, selected.id, origin, spellId).map(duelPointKey)) : empty;
  const hoveredLegal = !!hoverCell && targets.has(duelPointKey(hoverCell));
  const landings = new Set(playing ? orders.flatMap(entry => entry.move ? [duelPointKey(entry.move)] : []) : []);
  const path = playing && action === 'move' && selected && hoverCell && moves.has(duelPointKey(hoverCell))
    ? new Set(movementPath(state, selected.id, hoverCell)?.map(duelPointKey)) : empty;
  const range = spell && selected && hoverCell && origin
    ? spellRange(selected, spell, getCell(state, origin.q, origin.r)!, hoverCell) : null;
  const inRange = !!origin && !!hoverCell && range !== null && distance(origin, hoverCell) <= range;
  const sight = inRange && !hoveredLegal && origin && hoverCell && spell?.range ? castSight(state, origin, hoverCell) : undefined;
  const blocker = sight?.blockers.some(item => item.reason === 'wall') ? 'Wall blocks the shot.' : sight?.blockers.length ? 'High ground blocks the shot.' : '';
  const aim: DuelAim | undefined = spell && origin && hoverCell && (hoveredLegal || !!blocker) ? {
    from: origin, to: hoverCell, blocked: !!blocker, blockers: new Set(sight?.blockers.map(item => duelPointKey(item.cell))),
  } : undefined;
  const landing=expedition && playing && selected && hoverCell && action==='move' && moves.has(duelPointKey(hoverCell))
    ? planLanding(state,selected,hoverCell,order) : undefined;
  const trial=selected && spellId && hoverCell && hoveredLegal
    ? {unitId:selected.id,move:order?.move,cast:point(hoverCell),spellId} : landing;
  const intendedOrders=trial?[...orders.filter(entry=>entry.unitId!==trial.unitId),trial]:orders;
  const display=trial && expedition
    ? previewTrail(expedition.trail,intendedOrders,expedition.intent) : forecastTurn;
  const preview=display?.battle;
  const springLabel=formatTile({q:0,r:0},state.boardRadius);
  // Start a fresh round on the actual outcome. The default Guard forecast
  // is available on the lock button before anyone has drafted an order.
  const checkingLock=playing && lockPeek===roundKey;
  const showHealth=!!trial || checkingLock || !!peek || !!inspectId || orders.some(o=>o.cast||o.move||o.guard);
  const projectedUnit = (unit:SimUnit) => showHealth ? preview?.units.find(hero=>hero.id===unit.id) : undefined;
  const volley = preview ? readVolley(state,preview) : undefined;
  // Do not paint the old spell's blast under a new aim. A blocked landing
  // may also have changed the origin or removed the spell entirely.
  const inspectingAim=playing && selected && !landing && (hoveredLegal||!spellId);
  const showing=inspectingAim ? (trial??order) : undefined;
  const report=showing?.cast && selected ? aimReport(state,selected,showing,intendedOrders,preview) : undefined;
  const focused=report?.centre && preview ? focusEffect(state,preview,report.centre) : undefined;
  const immediate=hoveredLegal ? report?.line : undefined;
  const recap=useMemo(()=>duelRecap(state,review.previous).join(' '),[state,review.previous]);
  const response = phase==='settle' ? reactionLine(state) ?? recap : phase==='impact' ? recap : undefined;
  const forecast = intendedOrders;
  const contact = playing && !expedition && forecast.filter(entry => entry.cast).length >= 2 ? plannedProjectileClashes(state, {orders: forecast}).find(clash => intendedOrders.some(entry => clash.participants.includes(entry.unitId))) : undefined;
  const contactCell = contact ? getCell(state, contact.q, contact.r) : undefined;
  const expectedClash = (contact && contactCell ? {point: contactCell, name: duelTerrainName(previewField(contactCell, contact.elements, forecast.some(entry => contact.participants.includes(entry.unitId) && entry.spellId && getSpell(entry.spellId).freeze)))} : undefined);
  const threats = new Set<string>();
  const destinations = new Map<string,number>();
  const marked = expedition && expedition.trail.version>=2 ? interceptedRivals(state) : empty;
  const intentLabel = (unit:SimUnit) => {
    const intent = expedition?.intent.orders.find(entry => entry.unitId === unit.id);
    if (phase) return phaseOrder(state,unit.id,phase,review.previous);
    if(completed)return;
    if (!intent) return;
    if (volley?.blocked.has(unit.id)) return marked.has(unit.id)?'Backlash −1':'Intercepted';
    if (volley && !volley.released.has(unit.id) && intent.cast) return 'Cancelled';
    return (marked.has(unit.id)?'↯ ':'')+shotSummary(intent,state.boardRadius);
  };
  if (volley && expedition) for (const [i, rival] of rivals.entries()) {
    const intent = expedition.intent.orders.find(entry => entry.unitId === rival.id);
    if (!intent) continue;
    const actual=preview?.lastResolution.find(e=>e.kind==='move' && e.unitId===rival.id)?.to ?? rival;
    destinations.set(duelPointKey(actual), i+1);
    if (rivals.some(unit => unit.id === (peek??inspectId) && unit.hp > 0) && (peek??inspectId) !== rival.id) continue;
    if (intent.cast && intent.spellId && getSpell(intent.spellId).damage && volley.released.has(rival.id) && !volley.blocked.has(rival.id)) {
      for (const tile of spellArea(state,rival.id,intent.spellId,intent.cast,actual)) threats.add(duelPointKey(tile));
    }
  }
  const survivors = controlled.filter(unit => unit.hp > 0);
  const encore = endgameForecast(phase && review.previous ? review.previous : state);
  const soon = encore.nextChangeRound === encore.round + 1;
  const warning = state.winner===null && !phase ? ringWarning(encore,state.boardRadius) : '';
  const inspected = rivals.find(unit => unit.id === inspectId && unit.hp > 0);
  const previewText = blocker || (spell && hoverCell && !hoveredLegal ? inRange ? 'Choose a highlighted aim.' : 'Out of reach.' : '');
  const terrainInfo = hoverCell ? duelTerrainNote(hoverCell) : '';
  function cue(kind:'select'|'lock'){
    if(sound && audioReady) audio.current?.playUi(kind);
  }
  function selectFighter(id: string) {
    if (!playing || !controlled.some(unit => unit.id === id && unit.hp > 0)) return;
    cue('select');
    setSelection({key: roundKey, id, action: 'move'});
    setAimMessage('');
    setHovered(null);
  }

  function setAction(next: Action) {
    if (!playing || !selected) return;
    cue('select');
    setSelection({key: roundKey, id: selected.id, action: next});
    setAimMessage('');
    setHovered(null);
  }

  function snapshotEdit(hero:string):Edit{
    return {hero,orders:ownOrders,mode:action==='move'?'move':'choose',spell:spellId??undefined};
  }
  function history(way:'undo'|'redo'){
    if(!playing||!selected)return;
    const change=restoreEdit(draft,snapshotEdit(selected.id),way);
    if(!change)return;
    const prior=change.restored;
    setDraft(change.draft);
    coop?.shareDraft?.(change.draft.orders[0]);
    setSelection({key:roundKey,id:prior.hero,action:prior.spell?{spellId:prior.spell}:prior.mode});
    setHovered(null);
    setAimMessage('');
    cue('select');
  }
  function update(next: Order | null, advance = false) {
    if (!selected) return;
    if(advance)cue('select');
    const nextDraft=editOrder(draft,snapshotEdit(selected.id),next);
    const nextOrders=nextDraft.orders;
    setDraft(nextDraft);
    coop?.shareDraft?.(nextOrders[0]);
    if (advance) {
      const nextId = survivors.find(unit => unit.id !== selected.id && !armed(nextOrders.find(entry => entry.unitId === unit.id)))?.id;
      setSelection({key: roundKey, id: nextId ?? selected.id, action: nextId || footwork ? 'move' : 'choose'});
      setHovered(null);
    }
    setAimMessage('');
  }

  function chooseTile(cell: SimCell,signal=false) {
    if(signal && coop?.mark && !phase && !busy && state.winner===null){
      coop.mark(cell.q,cell.r);
      setHovered(null);
      return;
    }
    setHovered(cell);
    if (!playing || !selected || !origin) return;
    const id = duelPointKey(cell);
    if (spellId) {
      if (targets.has(id)) update({unitId: selected.id, move: order?.move, cast: point(cell), spellId}, true);
      else setAimMessage('');
      return;
    }
    if (action === 'move' && (moves.has(id) || distance(selected, cell) === 0)) {
      const planned=planLanding(state,selected,cell,order);
      if(footwork){update({...planned,guard:true},true);return}
      update(planned);
      if(order?.spellId&&!planned.spellId)setAimMessage(getSpell(order.spellId).name+' no longer reaches. Choose another spell or undo.');
      setSelection({key: roundKey, id: selected.id, action: 'choose'});
      return;
    }
    const actor = state.units.find(unit => unit.hp > 0 && distance(unit, cell) === 0);
    if (actor?.owner === seat) selectFighter(actor.id);
    else if (actor) setInspectId(actor.id);
    else if (action === 'move') setAimMessage(terrainInfo || 'Pick a highlighted landing.');
  }

  function suggestDuet(){
    if(!playing || !expedition || !selected)return;
    const plan=duetExample(expedition.trail,expedition.intent,selected.id,orders,spellId??undefined);
    if(!plan){
      setAimMessage(spellId?'Try a different spell or move closer to '+springLabel+'.':'Try another landing near '+springLabel+'.');
      return;
    }
    update(plan,true);
    setAimMessage(name(selected)+' · '+shotSummary(plan,state.boardRadius)+' · Undo with Z');
  }

  function suggest(){
    if(!playing || !expedition || !selected)return;
    const plan=interceptExample(expedition.trail,expedition.intent,selected.id,orders);
    if(!plan){setAimMessage('No safe intercept here. Try Guard or another landing.');return}
    update(plan);
    setAction('choose');
  }
  function replay() {
    setReview(current => ({...current, key: current.key + 1}));
    clock.setSpeed(DUEL_PLAYBACK_SPEED);
    startReplay(presentArena(state, seat).lastResolution);
  }

  const displayedState = (phase === 'move' || phase === 'cast') && review.previous ? review.previous : state;
  const visibleActor = (unit: SimUnit) => displayedState.units.find(actor => actor.id === unit.id) ?? unit;
  const ready = survivors.filter(unit => armed(orders.find(entry => entry.unitId === unit.id))).length;
  const signature = selected ? getSignature(selected.championId) : null;
  const abilities = selected && !footwork ? [...selected.loadout, ...(signature && (selected.affinities[signature.element] ?? 0) >= 3 ? [signature.id] : [])] : [];
  const stepKey=roundKey+'/'+selected?.id;
  const part=playStep(action==='move',spellId,order);
  const expanded=kitKey===stepKey;
  const simpleMove=steps&&part==='move'&&playing;
  const simpleReady=steps&&part==='ready'&&playing;
  const visibleSpells=steps&&selected
    ?simpleMove||simpleReady||!playing?[]:firstSpells(state,selected,abilities,spellId,depth,expanded)
    :abilities;
  const winner = completed ? completed.solved?'Solved':'Try again' : state.winner === null ? null : state.winner === 'draw' ? 'Draw' : state.winner === seat ? 'Victory' : 'Defeat';
  const unplanned = survivors.find(u=>!armed(orders.find(entry=>entry.unitId===u.id)));
  const examining=playing && selected && spellPeek && abilities.includes(spellPeek) ? battleSpell(state,selected.id,spellPeek) : undefined;
  const guidedPrompt=steps&&playing&&selected ? part==='move'?'Move '+name(selected)+' or stay here':
    part==='cast'?name(selected)+' · Cast or Guard':
    part==='aim'?spell?.name+' · Pick a target':unplanned?'Next · '+name(unplanned):coop?'Ready to play?':'Check your plans':undefined;
  const instruction = phase ? PHASE_LABEL[phase] : winner ?? guidedPrompt ?? (footwork ? unplanned?'Move '+name(action==='move'&&selected?selected:unplanned):'Both ready' : coop && !selected ? 'Watching your partner' : locked ? 'Waiting for your friend' : spell ? spell.name+' · Pick a target' : action === 'move' ? 'Move or cast from here' : armed(order) ? unplanned?'Next · '+name(unplanned):survivors.length===1?'Ready to lock':'Both ready' : 'Choose a spell or Guard');
  const travelCost = hoverCell && path.size && selected ? movementEffort(state, selected.id, hoverCell) : null;
  const step = landing && preview ? previewStep(state,preview,landing,order,travelCost??0) : undefined;
  const reachableRival=[...destinations.keys()].some(at=>targets.has(at));
  const coach=steps&&playing&&selected&&(
    part==='move'?(moves.size<=1&&!movementBudget(selected,state)?'You can’t move. Stay here to choose a spell.':!threats.size?'Choose a green tile, then cast or Guard.':state.round===1?'Move to a green tile. Avoid red stripes if you can.':'Green tiles are in reach. Stripes show incoming attacks.'):
    part==='cast'?(depth===1&&state.round===1?'Try your second spell. You can also Guard to recover energy.':'Flux is energy for spells. Guard takes less damage and restores energy.'):
    part==='aim'?(spell?.range===0?'Click your landing tile to cast on yourself.':spell?.damage?
      (reachableRival?'Aim at a number to hit a rival after it moves.':'Their landings are out of reach. Aim nearby or change your move.'):'Choose a gold tile. Check who it affects before you play.'):
    exposed.length?'Your spell could hit '+exposed.join(' and ')+'. Check the health preview or change the plan.':
    unplanned?'Give '+name(unplanned)+' a plan too.':coop?'Both players must be ready. You can still change your plan.':'Your heroes move first, then everyone casts together.');
  const ping = coop?.marks?.[1-coop.slot];
  const mark=ping&&getCell(state,ping.q,ping.r);
  const markLabel=mark && (state.units.find(u=>u.hp&&!distance(u,mark))?.displayName??(mark.well?'Spring':duelTerrainName(mark)));
  const canAimMark=mark && spellId && targets.has(duelPointKey(mark));
  useEffect(()=>{
    function keyDown(event:KeyboardEvent){
      if(!playing||!selected||event.repeat||event.altKey||event.defaultPrevented)return;
      if(event.target instanceof HTMLElement && (event.target.isContentEditable||['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName)))return;
      const key=event.key.toLowerCase();
      if(key==='z'||(key==='y' && (event.ctrlKey||event.metaKey))){
        event.preventDefault();
        history(event.shiftKey||key==='y'?'redo':'undo');
        return;
      }
      if(event.ctrlKey||event.metaKey||event.shiftKey)return;
      if(key==='escape'){setInspectId(null);setAction(order&&!footwork?'choose':'move');}
      else if(key==='m')setAction('move');
      else if(key==='g' && !footwork)update({unitId:selected.id,move:order?.move,guard:true},true);
      else if(/^[1-5]$/.test(key)){
        const id=abilities[Number(key)-1];
        if(id&&castAvailability(state,selected.id,id).available)setAction({spellId:id});
      }else return;
      event.preventDefault();
    }
    window.addEventListener('keydown',keyDown);
    return ()=>window.removeEventListener('keydown',keyDown);
  });
  const land=provinceForMap(state.mapId,expedition?.trail.path.length);
  return <main className="qd-shell qd-match mt-battle" data-steps={steps||undefined} data-depth={expedition?.trail.path.length}>
    <header className="qd-head">
      <button type="button" className="qd-back" onClick={onLeave}>‹ Menu</button>
      <div className="qd-turn" role="status"><strong>{practice?'Practice '+(practice.index+1)+'/'+LESSONS.length:'Round '+(phase ? review.previous?.round ?? Math.max(1, state.round - (winner ? 0 : 1)) : state.round)}</strong><span tabIndex={0} data-tip={land.name+' · '+peopleOf(land)+'\n'+land.lore}>{expedition?.label ?? land.name}</span></div>
      <div className="mt-control-mode">{expedition&&!practice&&<button type="button" className="qd-button qd-small" onClick={toggleGuide} data-tip={steps?'See all spells and team tactics together.':'Show one decision at a time.'}>{steps?'Full controls':'Step by step'}</button>}
      <button type="button" className="qd-button qd-small" aria-pressed={sound} onClick={() => void toggleSound()}>{sound ? 'Sound on' : 'Sound off'}</button></div>
    </header>
    <div className="qd-stage">
      <aside className="qd-side qd-orders" aria-label="Your champions and actions">
        <h2>{coop ? "Your party" : "Your pair"}</h2>
        <div className="qd-team">{own.map(unit => {
          const local=unit===controlled[0];
          const trying=!!trial && trial.unitId===unit.id;
          const queued = intendedOrders.find(entry => entry.unitId === unit.id);
          const owner=coop && !phase ? local ? locked?'You ✓':'You' : allyLock?'Friend ✓':'Friend' : undefined;
          const mark=trying?'Preview':coop && !local && allyDraft && !allyLock?'Draft':undefined;
          const summary=queued?.guard&&queued.move?formatTile(queued.move,state.boardRadius)+' · Guard':armed(queued)?shotSummary(queued!,state.boardRadius):queued?.move?'Move → '+formatTile(queued.move,state.boardRadius):undefined;
          return <FighterRow key={unit.id} unit={visibleActor(unit)} after={projectedUnit(unit)} current={unit.id === selected?.id && !phase && !winner}
            owner={owner} tag={mark} summary={phase ? phaseOrder(state,unit.id,phase,review.previous) : summary} onChoose={() => selectFighter(unit.id)}/>;
        })}</div>
        {selected && !winner && (!steps||!phase) && <div className="qd-command">
          {steps&&playing&&<div className="ff-order" aria-label="Planning steps">{['Move','Cast','Ready'].map((l,i)=>
            <b key={l} aria-current={(part==='move'?0:part==='ready'?2:1)===i?'step':undefined}>{l}</b>)}</div>}
          {coach&&<p className="ff-tip">{coach}</p>}
          {simpleMove?<button type="button" className="qd-button ff-stay" onClick={()=>{update({unitId:selected.id});setAction('choose')}}>Stay here</button>:
           simpleReady?<button type="button" className="qd-button" onClick={()=>{update(null);setAction('move')}}>Change {name(selected)}’s plan</button>:
           steps&&!playing?null:footwork?<div className="mt-basics">
            <span><i/>Move here</span><span><i/>Incoming attack</span>
            <p>Everyone moves before spells fly.</p>
          </div>:<div className="qd-pair-buttons">
            <button type="button" className="qd-button" disabled={!playing} aria-pressed={action === 'move'} data-tip="Move (M) · Choose your landing. Everyone moves before casting." aria-keyshortcuts="M" onClick={() => setAction('move')}>{steps?'Change move':'Move '+movementBudget(selected,state)}</button>
            <button type="button" className="qd-button" disabled={!playing} aria-pressed={!!order?.guard} aria-keyshortcuts="G" data-tip="Guard (G) · Reduce incoming damage and force. Recover extra Flux." onClick={() => update({unitId: selected.id, move: order?.move, guard: true}, true)}>Guard</button>
          </div>}
          <div className="qd-spells">{visibleSpells.map(id => {
            const index=abilities.indexOf(id);
            const cast = battleSpell(state, selected.id, id), access = castAvailability(state, selected.id, id);
            return <button type="button" key={id} className="qd-spell" onPointerEnter={()=>setSpellPeek(id)} onPointerLeave={()=>setSpellPeek(null)} onFocus={()=>setSpellPeek(id)} onBlur={()=>setSpellPeek(null)} data-key={index+1} aria-keyshortcuts={String(index+1)} data-element={cast.element} aria-pressed={spellId === id} disabled={!playing || !access.available} data-tip={[access.reason,spellHint(cast)].filter(Boolean).join('\n')} onClick={() => setAction(spellId===id ? order?'choose':'move' : {spellId:id})}>
              <ElementIcon spell={cast} size={22}/><span><strong>{cast.name}</strong><small>{access.available ? steps?access.cost+' Flux · '+(cast.damage?cast.damage+' damage':cast.heal?'Heal '+cast.heal:cast.range?'Reach '+cast.range:'Self'):`${access.cost} Flux${cast.range ? ' · ' + cast.range + ' reach' : ' · self'}` : access.reason}</small></span>
            </button>;
          })}</div>
          {steps&&playing&&!simpleMove&&!simpleReady&&depth<2&&(expanded||abilities.length>visibleSpells.length)&&
            <button type="button" className="qd-button qd-small" aria-expanded={expanded} onClick={()=>showKit(expanded?'':stepKey)}>{expanded?'Fewer spells':'All spells ('+abilities.length+')'}</button>}
          {simpleReady&&unplanned&&<button type="button" className="qd-button qd-primary" onClick={()=>selectFighter(unplanned.id)}>Plan for {name(unplanned)}</button>}
          {(!steps||locked||simpleReady&&!unplanned)&&<div className="qd-command-end">
            <button type="button" className="qd-button qd-primary" disabled={!playing && !(locked && coop && !phase && !busy)}
              onPointerEnter={()=>setLockPeek(roundKey)} onPointerLeave={()=>setLockPeek(null)}
              onFocus={()=>setLockPeek(roundKey)} onBlur={()=>setLockPeek(null)}
              data-fatal={!!fatal && !locked} data-risk={!!exposed.length && !fatal} title={exposed.length?'Friendly fire · '+exposed.join(' + '):undefined} onClick={() => {if(locked && coop){coop.undo();return}cue('lock');onCommit({orders:ownOrders})}}>
              {practice ? 'Play turn' : locked ? coop?'Change order':'Orders locked' : steps ? coop?'Ready':'Play turn' : coop?'Lock order':'Lock orders'}
              {footwork ? null : fatal && !locked ? <small role="status">{fatal} · Run ends</small> : exposed.length ? <small role="status">Friendly fire</small> : playing && ready < survivors.length && <small>{coop?'You will Guard':survivors.length - ready+' will Guard'}</small>}
            </button>
            {order && playing && !steps && <button type="button" className="qd-button qd-small" onClick={() => {update(null);setAction('move')}}>Clear</button>}
          </div>}
        </div>}
        {winner && !phase && <div className="qd-result" role="status">
          <strong>{completed?.label??winner}</strong>
          {completed && <p>{completed.detail}</p>}
          <button type="button" className="qd-button qd-primary" disabled={busy || rematchReady} onClick={onRematch}>
            {practice ? !completed?.solved?'Retry':practice.index+1===LESSONS.length?'Back to camp':'Next lesson' : expedition ? expedition.finished ? 'Run results' : 'Choose path' : rematchReady ? 'Waiting for rematch' : 'Rematch'}
          </button>
          {practice && completed?.solved && <button type="button" className="qd-button qd-small" onClick={()=>practice.go(practice.index)}>Try another way</button>}
        </div>}
      </aside>
      <section className="qd-field" aria-label="Duel">
        <div className="qd-field-bar"><strong aria-live="polite">{instruction}</strong>
          <div className="mt-edits">
            {playing&&(draft.undo.length>0||draft.redo.length>0)&&<>
              <button type="button" className="qd-button qd-small" aria-keyshortcuts="Z Control+Z" title="Undo last change (Z)" disabled={!draft.undo.length} onClick={()=>history('undo')}>Undo</button>
              {!!draft.redo.length&&<button type="button" className="qd-button qd-small" aria-keyshortcuts="Shift+Z" title="Redo (Shift+Z)" onClick={()=>history('redo')}>Redo</button>}
            </>}
            {phase ? <button className="qd-button qd-small" type="button" onClick={clock.finish}>Skip</button> : state.lastResolution.length > 0 && !instant ? <button className="qd-button qd-small" type="button" onClick={replay}>Replay</button> : null}</div></div>
        <DuelBoard land={land} hints={practice && reveal && playing ? LESSONS[practice.index].example.map(e=>e[1]) : undefined} planned={intendedOrders} preview={preview} marks={coop?.marks} slot={coop?.slot} volley={volley} state={state} previous={review.previous} seat={seat} selected={selected?.id ?? null} phase={phase} clock={clock} playbackKey={review.key} moves={moves} targets={targets} report={report} showHealth={showHealth} focusRival={peek??inspectId} landings={landings} path={path} aim={aim} aimCentre={report?.centre} expectedClash={expectedClash} dangerRadius={encore.damage ? encore.safeRadius : undefined} warningRadius={soon ? encore.nextSafeRadius : undefined} threats={threats} destinations={destinations} onHover={cell=>{if(cell)setSpellPeek(null);setHovered(cell);if(cell&&aimMessage)setAimMessage('')}} onTile={chooseTile}/>
        <div className="qd-readout">
          {hoverCell && !phase && <b className="mt-coord" title={duelTerrainName(hoverCell)}>{formatTile(hoverCell,state.boardRadius)}</b>}
          {notice || aimMessage ? <p role="status">{notice || aimMessage}</p>
            : response ? <p>{response}</p>
            : checkingLock && preview ? <p role="status">{exposed.length?'Friendly fire · '+exposed.join(' + '):
                fatal?fatal+' · Run ends':orders.length?'Planned turn':own.every(u=>u.hp)?'If both heroes Guard':'If you Guard'} · {own.filter(u=>u.hp).map(u=>name(u)+' '+(projectedUnit(u)?.hp??u.hp)+' HP').join(' · ')}</p>
            : examining ? <p><b>{examining.name}</b> · {spellLine(examining)}</p>
            : previewText ? <p>{previewText}</p>
            : immediate ? <p className="mt-aim-line" data-risk={!!report?.risk.length}>
              <b>{immediate}</b>{!report?.risk.length && focused && ' · '+focused}
            </p>
            : step && hoverCell ? <p data-tip={terrainInfo}><strong>{duelTerrainName(hoverCell)}</strong> · <span className={step.blocked||step.aimLost?'mt-caution':''}>{step.text}</span>{hoverCell.height===1 && !step.blocked && ' · +1 downhill reach'}</p>
            : steps && !phase && part==='ready' && preview ?<p>Health · {changeSummary(state,preview)}</p>
            : (hoverCell && !spell && !phase && terrainInfo) ? <p><strong>{duelTerrainName(hoverCell)}</strong>{travelCost!==null?' · '+travelCost+' movement':''} · {terrainInfo}</p>
            : report?.risk.length ? <p className="mt-aim-line" data-risk><b>{report.line}</b></p>
            : volley?.note ? <p role="status">{volley.note}</p>
            : expectedClash ? <p><strong>{expectedClash.name}?</strong> Shots can meet here if both landings hold.</p>
            : focused ? <p><strong>{focused}</strong></p>
            : spell ? <p>{spellLine(spell)}</p>
            : hoverCell && !phase ? <p><strong>{duelTerrainName(hoverCell)}</strong>{travelCost !== null ? ' · ' + travelCost + ' movement' : ''}{terrainInfo ? ' — ' + terrainInfo : ''}</p>
            : steps && !phase&&review.previous?<p>Last turn · {changeSummary(review.previous,state)}</p>
            : steps&&!phase?<p>{coop?'You play '+name(controlled[0])+'. '+name(own[1-coop!.slot])+' is your friend.':'Defeat both rivals. Give each hero a plan.'}</p>
            : recap && !phase ? <p>{recap}</p> : <p><span tabIndex={0} className="hex-term" data-tip="High ground can block shots between lower tiles.">▲ High ground</span> · <span tabIndex={0} className="hex-term" data-tip="Blocks movement and line of sight.">▦ Wall</span> · <span tabIndex={0} className="hex-term" data-tip="In Moontrail, combine two allied elements here for +1 Flux each.">✦ Spring</span></p>}
        </div>
      </section>
      <aside className="qd-side qd-opposition" aria-label="Rivals and terrain">
        <h2>Rivals</h2>
        <div className="qd-team">{rivals.map(unit => <FighterRow key={unit.id} unit={visibleActor(unit)} after={projectedUnit(unit)} current={inspectId === unit.id} summary={intentLabel(unit)} onPeek={setPeek} onChoose={() => setInspectId(inspectId === unit.id ? null : unit.id)}/>)}</div>
        {practice && !phase && <PracticeCard practice={practice} heroes={own} reveal={reveal} setReveal={setReveal} score={display ? practiceScore(practice.index,display.battle,display.duet) : undefined}/>}
        {expedition && playing && !practice && <div className="mt-key"><p><i/> {inspected||peek ? 'Selected attack' : 'Enemy attacks'}</p><p><b>1</b> {steps?'Rival lands here':'Planned landing'}</p>{allyDraft&&!allyLock&&<p>With friend’s draft</p>}
          {coop?.mark && (!steps||mark||depth>0) && (mark&&canAimMark?
            <button type="button" className="qd-button mt-use-mark" title={'Aim '+spell?.name+' at '+markLabel+' without locking.'} onClick={()=>chooseTile(mark)}>
              Aim at {formatTile(mark,state.boardRadius)} · {markLabel}
            </button>:<p className="mt-mark">{mark?'Friend marks '+formatTile(mark,state.boardRadius)+' · '+markLabel:'Shift + click to mark a hex'}</p>)}
          {marked.size>0 && <p className="mt-mark">↯ Catch again for 1 damage.</p>}
          {(!steps||!simpleMove&&!simpleReady) && expedition.intent.orders.some(o=>o.cast) && <button className="qd-button" type="button" onClick={()=>{suggest();if(steps)setHovered(null)}} data-tip="Aim to intercept an enemy spell in flight. You can still change the order.">{steps?'Try blocking a shot':'Find intercept'}</button>}</div>}
        {inspected && <div className="qd-inspection">
          <strong>{name(inspected)}</strong><p>{movementBudget(inspected, state)} movement</p>
          <ul>{[...inspected.loadout, ...((inspected.affinities[getSignature(inspected.championId).element] ?? 0) >= 3 ? [getSignature(inspected.championId).id] : [])].map(id => <li key={id} tabIndex={0} data-tip={spellHint(battleSpell(state,inspected.id,id))}>{getSpell(id).name}</li>)}</ul>
        </div>}
        {warning && <p className="qd-pressure mt-ring" role="status" tabIndex={0} data-tip="The ring hits after pushes and pulls. Guard and Ward cannot block it.">{warning}</p>}
        {expedition?.trail.path.length === 4 && rivals.every(hero=>hero.hp) && <p className="qd-pressure">2 Ward alternates between keepers.{expedition.trail.version>=2?' A duet cancels the next shield.':''}</p>}
        {expedition && (!steps||depth>0&&!simpleMove||display?.duet) && (!practice||practice.index===2) && expedition.trail.version>=2 && !phase && !winner && !inspected && own.every(hero=>hero.hp>0) && (
          <section className="mt-duet" data-linked={!!display?.duet} aria-label="Spring duet">
            <div className="mt-chord" tabIndex={0} data-tip="Two different allied elements must reach the spring. A collision counts where it lands.">
              {own.map((hero,i)=>{
                const element=display?.spring.get(hero.id);
                return <span key={hero.id} data-lit={!!element} aria-label={name(hero)+(element?' · '+element:' · not on the spring')} role="img">
                  {element?<ElementIcon element={element} size={19}/>:<span aria-hidden="true">{i+1}</span>}
                </span>;
              })}
              <strong>{display?.duet?display.field?.name??'Duet':('Duet · '+springLabel)}</strong>
            </div>
            <small>{display?.duet?'✓ +1 Flux each'+(expedition.trail.path.length===4&&preview?.units.filter(u=>u.owner===1&&u.hp).length===2?' · no next Ward':'')
              :display?.spring.size===2?'Use two different elements.'
              :display?.spring.size?'Add a different element at '+springLabel+'.'
              :'Mix two elements here for +1 Flux each.'}</small>
            {!practice && playing && selected && !simpleMove && !simpleReady && !forecastTurn?.duet && (!forecastTurn?.spring.has(selected.id)||forecastTurn.spring.size===2) &&
              <button type="button" className="qd-button" onClick={suggestDuet} title="Try an editable cast from your chosen landing. Pick a spell first to try just that spell.">
                {forecastTurn?.spring.size?'Join duet':'Set up duet'} <span aria-hidden="true">›</span>
              </button>}
          </section>
        )}
        {expedition && !practice && (!steps||expedition.charms.length>0)&& <div className="mt-charms">{expedition.charms.map(id => <details key={id}><summary data-tip={CHARMS[id].text}><ElementIcon element={CHARMS[id].element} size={16}/>{CHARMS[id].name}{expedition.trail.spent?.includes(id)?' · used':''}</summary>{CHARMS[id].text}</details>)}{!steps&&<small>Seed · {expedition.seed}</small>}</div>}
        {!practice && <details className="qd-help"><summary>How to play</summary><p>Defeat both rivals. Hover a landing, aim or the lock button to see total HP changes. Unassigned heroes Guard.</p><p>Bright centres hit hardest. Faint edges are weaker. A red × marks a friendly fire risk. Hover a rival to isolate its attack.</p><p>M move · G guard · 1–5 spells · Z undo · Shift+Z redo · Esc cancel aim</p><p>Everyone moves first. Spells fly together and can mix in the air or on the ground.</p>{expedition && expedition.trail.version>=2 && <p>Catch the same rival’s spell two rounds running to deal 1 backlash damage. Shared aims hit together.</p>}{coop?.shareDraft && <p>Friends see your chosen moves and spells. Hover privately. Both players lock to resolve. Shift + click marks a hex.</p>}<p>Walls block shots through them. Hills block shots between lower hexes and extend downhill reach.</p>{expedition && <dl className="mt-elements">{(Object.keys(elementGuide) as (keyof typeof elementGuide)[]).map(el=><div key={el}><dt><ElementIcon element={el} size={16}/> {el}</dt><dd>{elementGuide[el]}</dd></div>)}</dl>}</details>}
      </aside>
    </div>
  </main>;
}
