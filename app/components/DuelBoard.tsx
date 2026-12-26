'use client';

import {memo, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent} from 'react';
import {ReactionPulse} from './VolleyArt';
import {reactionPresentation} from '../../lib/reaction-presentation-v44';
import {routePose,hexFacing} from '../../lib/turn-animation';
import {actorClock} from '../../lib/actor-clock';
import type {Element} from '../../lib/game';
import {interceptionFieldArea} from '../../lib/projectile-interception-v16';
import {provinceForMap,type Province} from '../../lib/lands';
import {formation,Magic,sample,FieldProp} from './FolioArt';
import ChampionFrames from './ChampionFrames';
import ElementIcon from './ElementIcon';
import {spellArea,battleSpell, fieldCombination, getCell, isCellSolid, movementPath, type Order, type Seat, type SimCell, type SimState} from '../../lib/tactics-v18';
import {duelImpactReaction, duelPointKey, duelTerrainName} from '../../lib/quick-duel';
import {distance, type Point} from '../../lib/game';
import {combinationFor} from '../../lib/combinations-v16';
import {ELEMENT_PALETTES} from '../../lib/element-presentation';
import {formatTile} from '../../lib/board-labels-v17';
import {isTravellingProjectile} from '../../lib/projectile-interception-v20';
import {CAST_ANTICIPATION_MS, PHASE_MS, projectileMeetingMs, type ResolutionPhase} from '../../lib/feedback-v16';
import type {PlaybackClockV44} from '../../lib/playback-clock-v44';
import {healthForecast, type AimReport} from '../../lib/aim-report';
import type {Volley} from '../../lib/trail-guidance';
import type {FrameAction} from '../../lib/character-animation';

const Sprite = memo(ChampionFrames);
const ROW = .84;
const RISE = .17;
// Choose a supported clock speed so the cast pose releases on the flight frame.
export const DUEL_PLAYBACK_SPEED = 1.5;
const START_FLIGHT = PHASE_MS.cast + CAST_ANTICIPATION_MS;
const DIRECTIONS: Record<string, Point> = {
  ArrowRight: {q: 1, r: 0}, ArrowLeft: {q: -1, r: 0},
  ArrowUp: {q: 0, r: -1}, ArrowDown: {q: 0, r: 1},
  q: {q: 1, r: -1}, e: {q: -1, r: 1},
};
type MapPoint = Point & {height?: number};
export type DuelAim = {from: Point; to: Point; blocked: boolean; blockers: ReadonlySet<string>};
type Props = {
  land?:Province;
  lesson?:{choices:{at:Point;label:string;move:boolean;choose:()=>void}[];hero?:string};
  state: SimState; previous: SimState | null; seat: Seat; selected: string | null;
  phase: ResolutionPhase | null; clock: PlaybackClockV44; playbackKey: number;
  moves: ReadonlySet<string>; targets: ReadonlySet<string>; report?:AimReport; hints?:readonly string[]; showHealth:boolean; focusRival?:string|null;
  landings: ReadonlySet<string>; path: ReadonlySet<string>;
  volley?: Volley; preview?:SimState; planned:Order[]; marks?:(Point|null)[]; slot?:0|1;
  aim?: DuelAim; aimCentre?: Point; expectedClash?: {point: Point; name: string};
  dangerRadius?: number; warningRadius?: number;
  threats: ReadonlySet<string>; destinations: ReadonlyMap<string,number>;
  onHover: (point: Point | null) => void; onTile: (cell: SimCell,signal:boolean) => void;
};

function project(radius: number, point: MapPoint) {
  return {x: (point.q + point.r / 2 + radius + 1.05) * 100 / (2 * radius + 2.1), y: (point.r * ROW + radius * ROW + 1.1 - (point.height ?? 0) * RISE) * 100 / (2 * radius * ROW + 2.2)};
}
function place(radius: number, point: MapPoint): CSSProperties {
  const {x, y} = project(radius, point);
  return {left: x + '%', top: y + '%'};
}
// A four-caster volley has at most two meetings. Give the northern
// meeting the upper lane and the southern one the lower lane in both
// the draft and playback, even when they happen in the reverse order.
type Pin={point:MapPoint;name:string;color:string;show?:boolean};
function BattlePins({radius,pins}:{radius:number;pins:Pin[]}){
  const aspect=(2*radius*ROW+2.2)/(2*radius+2.1);
  const projected=pins.map(pin=>({...pin,...project(radius,pin.point)})).sort((a,b)=>a.y-b.y||a.x-b.x);
  return <>{projected.map(({x,y,name,color,show},i)=>{
    if(show===false)return null;
    const above=pins.length===1 ? y>45 : i===0;
    const top=above ? Math.max(5,y-13) : Math.min(95,y+13);
    return <span key={i} className="mt-pin" aria-hidden="true" style={{
      left:Math.max(14,Math.min(86,x))+'%',top:top+'%',
      '--pin':color,'--stem':Math.abs(top-y)*aspect+'cqw','--side':above?'100%':'auto',
    } as CSSProperties} data-above={above}>{name}</span>;
  })}</>;
}
const ratio = (at: number, from: number, to: number) => Math.max(0, Math.min(1, (at - from) / (to - from)));
function between(from: MapPoint, to: MapPoint, progress: number): MapPoint {
  return {q: from.q + (to.q - from.q) * progress, r: from.r + (to.r - from.r) * progress, height: (from.height ?? 0) + ((to.height ?? 0) - (from.height ?? 0)) * progress};
}
function along(path: MapPoint[], progress: number) {
  const edge = Math.min(path.length - 2, Math.floor(progress * (path.length - 1)));
  return between(path[edge], path[edge + 1], progress * (path.length - 1) - edge);
}
function Release({elements}:{elements:readonly Element[]}){
 const recipe=reactionPresentation(elements);
 return <><Magic material={recipe.family==='mist'?'steam':recipe.material} impact/>
  <svg className="hex-reaction" viewBox="-80 -80 160 160" aria-hidden="true"><ReactionPulse elements={elements}/></svg></>;
}
function frameAt(id:string,action:FrameAction,time:number){
 const beat=actorClock(id,action,CAST_ANTICIPATION_MS);
 return beat.frames.findLastIndex(f=>f.at<=Math.max(0,time));
}

function useTime(clock: PlaybackClockV44, active: boolean) {
  const [time, setTime] = useState(() => clock.read().elapsed);
  useEffect(() => {
    if (active) {setTime(clock.read().elapsed);return clock.subscribeFrame(setTime)}
  }, [clock, active]);
  return active ? time : 0;
}

function DuelPieces({state, previous, seat, selected, phase, clock, spriteSize, preview, planned}: Pick<Props, 'planned' | 'preview' | 'state' | 'previous' | 'seat' | 'selected' | 'phase' | 'clock'> & {spriteSize: number}) {
  const time = useTime(clock, phase !== null);
  const items = useMemo(() => {
    const cell = (at: Point): MapPoint => ({...at, height: getCell(state, at.q, at.r)?.height});
    const actors = state.units.map(unit => {
      const events = state.lastResolution.filter(event => event.unitId === unit.id);
      const move = events.find(event => event.kind === 'move');
      const pushes = events.filter(event => event.kind === 'push' && event.from && event.to);
      const cast = events.find(event => event.kind === 'cast');
      const landing = pushes[0]?.from ?? move?.to ?? unit;
      const start = move?.from ?? previous?.units.find(actor => actor.id === unit.id) ?? landing;
      const path = move?.to && previous ? movementPath(previous, unit.id, move.to) : null;
      const route = path?.length ? [cell(start), ...path.filter(step => distance(start, step) > 0).map(cell)] : [cell(start), cell(landing)];
      if (route.length < 2) route.push(cell(landing));
      const force = [cell(landing), ...pushes.map(push => cell(push.to!))];
      return {unit, start, landing: cell(landing), route, force, casts: cast, moved: !!move, damaged: events.some(event => event.kind === 'damage' && event.amount), falls: events.some(event => event.kind === 'defeat'), hp: previous?.units.find(actor => actor.id === unit.id)?.hp ?? unit.hp};
    });
    const shots = actors.flatMap(actor => {
      const cast = actor.casts;
      if (!cast?.from || !cast.to || !cast.spellId) return [];
      const spell = battleSpell(state, actor.unit.id, cast.spellId);
      const friendly = actors.some(other => (other.unit.hp > 0 || other.falls) && other.unit.owner === actor.unit.owner && distance(other.landing, cast.to!) === 0);
      const flies = isTravellingProjectile(spell, cast.from, cast.to, friendly);
      const contact = state.lastResolution.find(event => event.kind === 'clash' && event.participants?.includes(actor.unit.id));
      // Both trails must hit exactly the same projected point, even when the
      // casters and their original targets are on different elevations.
      const end=contact?.meeting?{...contact.meeting,height:getCell(state,contact.q!,contact.r!)?.height}:cell(cast.to);
      const area=contact?[]:spellArea(previous??state,actor.unit.id,cast.spellId,cast.to,cast.from);
      return [{id: actor.unit.id, spell, from: cell(cast.from), to:end, area, flies, intercepted: contact?.flightFraction ?? null}];
    });
    const clashes = state.lastResolution.flatMap((event, index) => {
      if (event.kind !== 'clash' || !event.meeting || event.flightFraction === undefined) return [];
      const tile = event.q !== undefined && event.r !== undefined ? getCell(state, event.q, event.r) : null;
      const area=tile?interceptionFieldArea(state.cells,{q:tile.q,r:tile.r,radius:event.radius??1}):[];
      return [{index, area,at: {...event.meeting, height: tile?.height}, field: combinationFor(event.elements ?? []), ms: projectileMeetingMs(event.flightFraction)}];
    });
    const reaction = duelImpactReaction(state);
    // Keep even a late interception legible before naming its resulting field.
    const revealAt=Math.max(PHASE_MS.impact,...clashes.map(c=>c.ms+560));
    // Each affected hex flashes once. Overlap takes the resolved field colour.
    const wakes=new Map<string,{point:MapPoint;color:string;lag:number}>();
    for(const shot of shots)for(const p of shot.area){
      const field=fieldCombination(getCell(state,p.q,p.r)??p);
      const color=field?.color??ELEMENT_PALETTES[shot.spell.element].light;
      const lag=Math.min(245,distance(p,shot.to)*62);
      const key=duelPointKey(p);
      if(!wakes.has(key)||wakes.get(key)!.lag>lag)wakes.set(key,{point:p,color,lag});
    }
    return {actors, shots, clashes, wakes:[...wakes.values()], revealAt, reaction: reaction && {...reaction, point: cell(reaction.point)}};
  }, [state, previous]);
  const radius = state.boardRadius;
  const flight = ratio(time, START_FLIGHT, PHASE_MS.impact);
  const reveal = items.reaction && time >= items.revealAt && time < PHASE_MS.settle ? items.reaction : null;
  const contacts = items.clashes.map(c=>({
    point:c.at, ingredients:c.field?.elements??[], area:c.area,name:c.field?.name ?? 'Clash', color:c.field?.color ?? '#f5edca',
    show:time>=c.ms && time<Math.min(c.ms+1450,items.reaction?items.revealAt:PHASE_MS.settle),
  }));

  return <>
    {phase&&<div className="qd-tiles hex-ripples" aria-hidden="true">
     {phase==='impact'&&items.wakes.map(({point,color,lag})=><span key={duelPointKey(point)} className="hex-ripple" style={{...place(radius,point),'--energy':color,'--lag':lag+'ms'} as CSSProperties}/>)}
     {contacts.map((c,i)=>c.show&&c.area.map(p=><span key={i+':'+duelPointKey(p)} className="hex-ripple" style={{...place(radius,p),'--energy':c.color,'--lag':'32ms'} as CSSProperties}/>))}
    </div>}
    <div className="qd-actors" aria-hidden="true">
      {items.actors.map(({unit, start, landing, route, force, casts, moved, damaged, falls, hp}) => {
        if (!unit.hp && !(falls && phase)) return null;
        const moving = phase === 'move' && moved;
        const hits = phase === 'impact' && damaged;
        const defeat = phase === 'settle' && falls;
        const action: FrameAction = moving ? 'walk' : phase === 'cast' && casts ? 'cast' : hits ? 'hit' : defeat ? 'defeat' : 'idle';
        const home = unit.owner===0?2:6;
        const travel=routePose(route,ratio(time,55,PHASE_MS.cast-75),home);
        const at = phase === 'move' ? between(route[travel.edge],route[travel.edge+1],travel.fraction)
          : phase === 'cast' ? landing
          : phase === 'impact' && force.length > 1 ? along(force, ratio(time, PHASE_MS.impact + 90, PHASE_MS.settle - 120))
          : {...unit, height: getCell(state, unit.q, unit.r)?.height};
        const order=!phase?planned.find(o=>o.unitId===unit.id):undefined;
        const arrival=hexFacing(route.at(-2)!,landing,home);
        const final=casts?.to?hexFacing(landing,casts.to,arrival):arrival;
        const facing=order?.cast?hexFacing(order.move||unit,order.cast,home)
          :order?.move?hexFacing(unit,order.move,home):moving?travel.facing:phase==='move'?home:final;
        const frame=moving?Math.floor(travel.travel*8)%16
          :action==='cast'?frameAt(unit.championId,action,time-PHASE_MS.cast)
          :hits?frameAt(unit.championId,action,time-PHASE_MS.impact)
          :defeat?frameAt(unit.championId,action,time-PHASE_MS.settle):undefined;
        const change=!phase && healthForecast(unit,preview?.units.find(u=>u.id===unit.id));
        const others=items.actors.filter(a=>a.unit.id!==unit.id&&a.unit.hp).map(a=>phase==='move'?a.start:a.unit);
        const fit=formation(phase==='move'?start:unit,others);
        const shownHp = phase === 'move' || phase === 'cast' ? hp : unit.hp;
        return <span key={unit.id} className="qd-actor" data-team={unit.owner === seat ? 'ally' : 'rival'} data-selected={unit.id === selected && !phase} style={{...place(radius, at), zIndex: Math.round(20 + at.r * 2)}}>
          <span className="qd-actor-ring"/>
          <span className="qd-actor-sprite" style={{marginLeft:fit.nudge*100+'%'}}><Sprite frame={frame} id={unit.championId} action={action} facing={facing} size={Math.round(spriteSize*fit.factor)} releaseMs={CAST_ANTICIPATION_MS}/></span>
          {change?<b className="mt-hp-delta" data-loss={change.loss}>{change.text}</b>:!defeat && <span className="qd-actor-health"><i style={{width: shownHp / unit.maxHp * 100 + '%'}}/></span>}
        </span>;
      })}
    </div>
    {phase && <div className="qd-effects" aria-hidden="true">
      {phase==='cast'&&time<START_FLIGHT&&items.shots.map(shot=>{
        const color=ELEMENT_PALETTES[shot.spell.element];
        return <span key={shot.id} className="hex-windup" style={{...place(radius,shot.from),'--build':ratio(time,PHASE_MS.cast,START_FLIGHT),'--energy':color.light,'--shade':color.shadow} as CSSProperties}>
         {Array.from({length:6},(_,i)=><b key={i} style={{'--n':i} as CSSProperties}/>)}<span className="hex-spark"/>
        </span>;
      })}
      {phase === 'cast' && time >= START_FLIGHT && items.shots.filter(shot => shot.flies && (shot.intercepted === null || flight < shot.intercepted)).map(shot => {
        const at = between(shot.from, shot.to, flight/(shot.intercepted??1));
        const angle = Math.atan2((shot.to.r - shot.from.r) * ROW-((shot.to.height??0)-(shot.from.height??0))*RISE, shot.to.q - shot.from.q + (shot.to.r - shot.from.r) / 2);
        const style = {...place(radius, at), '--energy': ELEMENT_PALETTES[shot.spell.element].bright, '--shade':ELEMENT_PALETTES[shot.spell.element].shadow,'--travel-angle': angle + 'rad'} as CSSProperties;
        return <span className="qd-shot" data-energy={shot.spell.element} key={shot.id} style={style}><span className="hex-tail">{Array.from({length:5},(_,i)=><b key={i} style={{'--n':i+1} as CSSProperties}/>)}</span><Magic spell={shot.spell}/><ElementIcon spell={shot.spell} size={26}/></span>;
      })}
      {contacts.map((c,i)=>c.show && <span key={i} className="qd-recipe" style={{...place(radius,c.point),'--energy':c.color} as CSSProperties}><Release elements={c.ingredients}/></span>)}
      <BattlePins radius={radius} pins={reveal?[{point:reveal.point,name:reveal.field.name,color:reveal.field.color}]:contacts}/>
      {phase === 'impact' && items.shots.filter(shot => shot.intercepted === null).map(shot => <span key={shot.id} className="qd-impact-burst" data-energy={shot.spell.element} style={{...place(radius, shot.to), '--energy': ELEMENT_PALETTES[shot.spell.element].bright} as CSSProperties}>
        <Magic spell={shot.spell} impact/><i className="qd-impact"/>{Array.from({length:6},(_,i)=><i key={i} style={{'--angle':i*60+'deg'} as CSSProperties}/>)}
      </span>)}
      {reveal && <span className="qd-recipe" style={{...place(radius,reveal.point),'--energy':reveal.field.color} as CSSProperties}><Release elements={reveal.field.elements}/></span>}
      {phase === 'settle' && items.actors.map(({unit, hp}) => {
        const delta = unit.hp - hp;
        return delta ? <span key={unit.id} className="qd-delta" data-heal={delta > 0} style={place(radius, {...unit, height: getCell(state, unit.q, unit.r)?.height})}>{delta > 0 ? '+' : '−'}{Math.abs(delta)}</span> : null;
      })}
    </div>}
  </>;
}

export default function DuelBoard(props: Props) {
  const land=props.land??provinceForMap(props.state.mapId);
  const {state, previous, phase, moves, targets, report, landings, path, aim, aimCentre, expectedClash, dangerRadius, warningRadius, onHover, onTile} = props;
  const board = useRef<HTMLDivElement>(null);
  const [focusCell, setFocusCell] = useState('0,0');
  const [spriteSize, setSpriteSize] = useState(75);
  const radius = state.boardRadius, width = 2 * radius + 2.1, height = 2 * radius * ROW + 2.2;
  const visible = previous && (phase === 'move' || phase === 'cast') ? previous : state;
  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSpriteSize(Math.round(entry.contentRect.width / width * 2.10)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [width]);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, cell: SimCell) {
    const direction = DIRECTIONS[event.key];
    if (!direction && event.key !== 'Home') return;
    event.preventDefault();
    const next = event.key === 'Home' ? '0,0' : duelPointKey({q: cell.q + direction.q, r: cell.r + direction.r});
    board.current?.querySelector<HTMLButtonElement>('[data-hex="' + next + '"]')?.focus({preventScroll: true});
  }
  let aimStyle: CSSProperties | undefined;
  if (aim) {
    const a = project(radius, {...aim.from, height: getCell(state, aim.from.q, aim.from.r)?.height});
    const b = project(radius, {...aim.to, height: getCell(state, aim.to.q, aim.to.r)?.height});
    const x = b.x - a.x, y = (b.y - a.y) * height / width;
    aimStyle = {left: a.x + '%', top: a.y + '%', width: Math.hypot(x, y) + '%', transform: 'rotate(' + Math.atan2(y, x) + 'rad)'};
  }
  const screen = (p:Point) => project(radius, {...p,height:getCell(state,p.q,p.r)?.height});
  const family=report&&ELEMENT_PALETTES[report.element];
  const steps=phase?[]:props.planned.flatMap(order=>{
    if(!order.move)return [];
    const hero=state.units.find(u=>u.id===order.unitId);
    if(!hero||!hero.hp)return [];
    const accepted=!props.preview||props.preview.lastResolution.some(e=>e.kind==='move'&&e.unitId===hero.id);
    return [{hero,to:order.move,accepted,path:movementPath(state,hero.id,order.move)??[]}];
  });
  const forced=phase?[]:props.preview?.lastResolution.filter(e=>e.kind==='push'&&e.from&&e.to)??[];
  return <div className="qd-board" data-province={land.name} ref={board} role="group" aria-label="Battlefield. Use arrows to explore, Q and E for diagonals." style={{'--land-wash':land.wash+(land.id===6?'54':'35'),aspectRatio: width + ' / ' + height, '--aim-lit':family?.light,'--aim-bright':family?.bright,'--tile-w': 100 / width + '%', '--tile-h': 100 * (ROW / .75) / height + '%'} as CSSProperties} onPointerLeave={() => onHover(null)}>
    <div className="qd-tiles">
      {[...visible.cells].sort((a, b) => a.r - b.r || a.q - b.q).map(cell => {
        const id = duelPointKey(cell), field = fieldCombination(cell), solid = isCellSolid(cell), range = distance(cell, {q: 0, r: 0});
        const actor = !phase ? state.units.find(unit => unit.hp > 0 && distance(unit, cell) === 0) : undefined;
        const mark=props.marks?.findIndex(p=>p&&distance(p,cell)===0)??-1;
        const requested=steps.find(s=>!distance(s.to,cell));
        const danger = dangerRadius !== undefined && range > dangerRadius ? 'now' : warningRadius !== undefined && range > warningRadius ? 'soon' : undefined;
        const zone=report?.zones.get(id);
        const risk=report?.risk.find(u=>!distance(u.at,cell));
        const coordinate=formatTile(cell,radius);
        const label = [coordinate, props.hints?.includes(coordinate)?'example target':'',danger==='now'?'ring damage':danger==='soon'?'ring closes next round':'',mark<0?'':mark===props.slot?'your marker':'friend marker',requested?(requested.accepted?requested.hero.displayName+' landing':'blocked landing'):'', duelTerrainName(cell), cell.height ? 'raised' : '', actor?.displayName, moves.has(id) ? 'can move' : '', targets.has(id) ? 'can aim' : '', zone ? zone+' effect' : '', risk?'friendly fire '+risk.name:'', props.volley?.fields.has(id) ? 'collision area' : '', props.threats.has(id) ? 'enemy attack' : '', props.destinations.has(id) ? 'rival landing '+props.destinations.get(id) : ''].filter(Boolean).join(', ');
        const terrainSeed=sample(cell);
        const position = place(radius, cell);
        const terrain=(cell.height===1&&cell.biome==='plain')?'earth':cell.biome;
        const surface={'--folio-tile':'url("/pixel/folio/'+terrain+'.webp")','--soil-x':terrainSeed%93+'%','--soil-y':(terrainSeed*17)%97+'%','--delay':-(terrainSeed%20)*.4+'s'};
        const flags = {biome: cell.biome, solid, field: field?.id, raised: cell.height === 1, ice: !!cell.ice, move: moves.has(id), target: targets.has(id), area: !!zone, path: path.has(id), landing: landings.has(id), centre: !!aimCentre && distance(aimCentre, cell) === 0, blocked: aim?.blockers.has(id), danger};
        return <div className="qd-cell-slot" key={id}>
          {cell.height === 1 && <i className="qd-ledge" style={place(radius, {...cell, height: .08})} aria-hidden="true"/>}
          <button type="button" className="qd-tile" style={{...position,...surface, '--field-ink': cell.ice ? '#86d3e0' : field?.color ?? 'transparent'} as CSSProperties} aria-label={label} data-hex={id} data-biome={flags.biome} data-solid={flags.solid} data-raised={flags.raised} data-field={flags.field} data-ice={flags.ice} data-move={flags.move} data-target={flags.target} data-area={flags.area} data-zone={zone} data-risk={!!risk} data-path={flags.path} data-landing={flags.landing} data-centre={flags.centre} data-blocked={flags.blocked} data-danger={flags.danger} tabIndex={!props.lesson && focusCell === id ? 0 : -1} disabled={!!phase} onPointerEnter={event => {if (event.pointerType !== 'touch') onHover(cell)}} onFocus={() => {setFocusCell(id);onHover(cell)}} onKeyDown={event => navigate(event, cell)} onClick={event => {setFocusCell(id);onTile(cell,event.shiftKey)}}>
            <i className="qd-tile-mark" aria-hidden="true">{cell.well ? '✦' : flags.raised ? '▲' : solid ? '▦' : ''}</i>
            {!!field && !solid && <i className="qd-glints" data-surface={field.id} aria-hidden="true" style={{animationDelay: ((cell.q*13 + cell.r*5)%9-9)*110+'ms'}}/>}
            {props.volley?.fields.has(id) && <i className="mt-contact-area"/>}
            {props.threats.has(id) && <i className="mt-threat"/>}
            {props.destinations.has(id) && <b className="mt-destination">{props.destinations.get(id)}</b>}
          </button>
          <FieldProp land={land} cell={cell} position={position} solid={solid} busy={!!actor||!!zone||!!requested||flags.landing||flags.path}/>
          {!phase&&!actor&&!solid&&(terrainSeed%17===2||cell.biome==='water'&&terrainSeed%4===0)&&<span className={'folio-mote'+(cell.biome==='water'?' ripple':'')} aria-hidden="true" style={{...position,...surface} as CSSProperties}/>}
        </div>;
      })}
    </div>
    {!phase && props.lesson && <>
      {props.lesson.choices.map(({at,label,move,choose})=><button type="button" className="ff-pick" key={label} aria-label={label}
        data-move={move} style={place(radius,at)} onClick={choose}><i aria-hidden="true">{move?'✓':'▼'}</i></button>)}
      {props.lesson.hero&&visible.units.filter(u=>u.id===props.lesson?.hero).map(u=>
        <span key={u.id} style={place(radius,u)} className="ff-who" aria-hidden="true">{u.displayName}</span>)}
    </>}
    {props.hints && visible.cells.map(cell=>{
      const label=formatTile(cell,radius);
      return props.hints?.includes(label) ? <span key={label} aria-hidden="true" className="mt-example" style={place(radius,cell)}>{label}</span> : null;
    })}
    {!phase && report?.risk.map(u=><i key={u.id} aria-hidden="true" className="mt-friendly"
      style={place(radius,{...u.at,height:getCell(state,u.at.q,u.at.r)?.height})}>×</i>)}
    <div className="mt-banks" aria-hidden="true"><i/><i/><i/><i/><i/><i/></div>
    {(steps.length>0 || forced.length>0) && <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-lines mt-routes" aria-hidden="true">
      {steps.map(({hero,path,accepted})=><polyline key={hero.id} data-ok={accepted} points={[hero,...path].map(p=>{const s=screen(p);return s.x+','+s.y}).join(' ')} vectorEffect="non-scaling-stroke"/>)}
      {forced.map(({from,to},i)=>{
        const a=screen(from!),b=screen(to!);
        return <g key={i}>
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth=".56" stroke="#ffc965"/>
          <path fill="#ffc965" stroke="#544039" strokeWidth=".23" d="M0 0 -2 -1.35 -1.55 0 -2 1.35Z" transform={'translate('+b.x+' '+b.y+') rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')'}/>
        </g>;
      })}
    </svg>}
    {steps.map(({hero,to,accepted})=><span key={hero.id} className="mt-landing" data-blocked={!accepted} style={place(radius,{...to,height:getCell(state,to.q,to.r)?.height})} aria-hidden="true">
      {accepted?<ChampionFrames id={hero.championId} size={Math.round(spriteSize*.67)} facing={hexFacing(hero,to,props.seat===0?2:6)} paused/>:'×'}
    </span>)}
    {props.volley && !phase && <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-lines" aria-hidden="true">
      {props.volley.lines.map(line=>{
        const a=screen(line.from),b=screen(line.to),end=line.meeting?screen(line.meeting):b;
        const palette=ELEMENT_PALETTES[line.element];
        return <g key={line.unit} data-foe={line.enemy} opacity={line.enemy&&props.focusRival&&line.unit!==props.focusRival ? .18 : 1}>
          {line.meeting && <line x1={end.x} y1={end.y} x2={b.x} y2={b.y} strokeDasharray="2 6" stroke="#f7edd1" opacity=".6" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>}
          <line x1={a.x} y1={a.y} x2={end.x} y2={end.y} stroke={palette.shadow} strokeWidth="4" vectorEffect="non-scaling-stroke"/>
          <line className="mt-flight" x1={a.x} y1={a.y} x2={end.x} y2={end.y} stroke={palette.light} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
          {!line.meeting && <circle cx={end.x} cy={end.y} r=".65" fill={palette.light} stroke={palette.shadow} strokeWidth=".3"/>}
        </g>;
      })}
    </svg>}
    {!phase && props.volley && <BattlePins radius={radius} pins={props.volley.labels}/>}
    {aimStyle && (!props.volley || aim?.blocked || !props.volley.lines.some(l=>l.unit===props.selected)) && <span className="qd-aim-line" data-blocked={aim?.blocked} style={aimStyle} aria-hidden="true"/>}
    <DuelPieces planned={props.planned} key={props.playbackKey} preview={props.showHealth ? props.preview : undefined} state={state} previous={previous} seat={props.seat} selected={props.selected} phase={phase} clock={props.clock} spriteSize={spriteSize}/>
    {!phase && props.marks?.map((mark,i)=>mark&&<i key={i} className="mt-signal" data-friend={props.slot!==i} aria-hidden="true"
      style={place(radius,{...mark,height:getCell(state,mark.q,mark.r)?.height})}/>)}
    {!phase && expectedClash && <span className="qd-forecast-clash" style={place(radius, {...expectedClash.point, height: getCell(state, expectedClash.point.q, expectedClash.point.r)?.height})} aria-hidden="true">◇ {expectedClash.name}?</span>}
  </div>;
}
