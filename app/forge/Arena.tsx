import {useEffect,useMemo,useState} from 'react';
import {spells,heroes,perks} from '../../lib/forge/content';
import {moves,targets,danger,cost,area,corners,issue,resolve,reaction,statusTips,dusk} from '../../lib/forge/engine';
import {alive,knownOrders,intents,type Front} from '../../lib/forge/run';
import {same,at,type Fighter,type Hex,type Order} from '../../lib/forge/model';
import type {Session} from './session';
import {Face,Glyph,nameOf,description,spellTip,tone,cap} from './Pieces';
import Board,{type BoardProps} from './Board';

type Mode=BoardProps['mode'];
type Props={session:Session;f:Front;muted:boolean;speed:number;playing:boolean;end:()=>void;onPhase:(name:string)=>void};
const contains=(a:Hex[],v:Hex)=>a.some(t=>same(t,v));
const caption=(o?:Order)=>!o?'':[(o.move?'Move':''),(o.spell?spells[o.spell]?.name:o.action==='strike'?'Strike':''),o.guard||o.action==='guard'?'Guard':''].filter(Boolean).join(' + ')||'Wait';

export default function Arena({session,f,muted,speed,playing,end,onPhase}:Props){
 const {run,seat}=session.view!;
 const b=f.game!,stage=playing?f.replay!.before:b;
 const mine=alive(b,seat),owned=(o:Order)=>mine.some(u=>u.id===o.unit);
 const [round,change]=useState(b.round),[draft,set]=useState(()=>f.draft.filter(owned)),[undo,stack]=useState<Order[][]>([]);
 const [select,pick]=useState(''),[mode,tool]=useState<Mode>('move'),[spell,arm]=useState(''),[via,bend]=useState<Hex>();
 const [hover,look]=useState<Hex>(),[peek,inspect]=useState(''),[reset,fit]=useState(0),[note,say]=useState('');
 const locked=f.ready.includes(seat),watch=!f.seats.includes(seat);
 const blocked=playing||locked||watch||!mine.length||session.busy;
 const unit=mine.find(u=>u.id===select)??mine[0],id=unit?.id??'';
 const plan=draft.find(o=>o.unit===id)??{unit:id};
 const spent=f.spent[id]??0,free=unit?4-cost(b,plan)-spent:0;
 const base:Order={unit:id,move:plan.move,guard:plan.guard};
 const shot:Order={...base,spell,action:'cast',via};
 const chosen=spells[spell],canPay=(n:number)=>!!unit&&n+cost(b,base)+spent<=4;
 const ready=!!unit&&!blocked;
 const exact=useMemo(()=>knownOrders(f),[f]);
 const hints=useMemo(()=>b.floor>2&&!b.winner?intents(b):[],[b]);
 const enemy=b.units.filter(u=>u.seat<0&&u.hp>0);
 const unread=enemy.filter(u=>!exact.some(o=>o.unit===u.id));
 const strike:Order={...base,action:'strike'};
 const validStrike=canPay(1)?targets(b,strike):[];
 const options:Hex[]=!ready?[]:mode==='move'?moves(b,id,4-spent-Number(!!plan.guard)):
   mode==='via'?corners(b,shot):mode==='cast'?targets(b,shot):mode==='strike'?validStrike:mode==='scout'?unread:[];
 const hovered=stage.units.find(u=>u.hp>0&&(peek?u.id===peek:hover&&same(u,hover)));
 const tile=hover&&b.tiles.find(t=>same(t,hover));
 const threatId=hovered?.seat===-1&&!playing?hovered.id:'';
 const threats=useMemo(()=>threatId?danger(b,threatId):[],[b,threatId]);
 function resetTool(m:Mode='idle'){tool(m);arm('');bend(undefined);say('')}
 if(round!==b.round){
  change(b.round);set(f.draft.filter(owned));stack([]);pick('');look(undefined);inspect('');resetTool('move');
 }
 function selectUnit(u:Fighter){
  if(!ready||u.seat!==seat)return;
  pick(u.id);resetTool(draft.find(o=>o.unit===u.id)?.action?'idle':'move');
 }
 function moving(to:Hex):Order{
  const o={...plan,move:at(to)};
  return issue(b,o,spent)?{...base,move:at(to)}:o;
 }
 function planned(h:Hex):Order|undefined{
  if(!contains(options,h))return;
  if(mode==='cast'||mode==='strike')return {...(mode==='cast'?shot:strike),aim:at(h)};
  if(mode==='move')return moving(h);
 }
 const trial=hover&&planned(hover);
 const shown=trial??plan;
 const party=locked||watch?f.draft:[...f.draft.filter(o=>!owned(o)),...draft.filter(o=>o.unit!==id),...(unit?[shown]:[])];
 const forecast=playing||b.winner?undefined:resolve(b,[...party,...exact]);
 const clash=forecast?.events.find(e=>e.kind==='clash'&&(e.actor===id||e.target===id))??forecast?.events.find(e=>e.kind==='clash');
 const landing=shown.aim&&forecast?.battle.tiles.find(t=>same(t,shown.aim!));
 const mix=landing?.field&&landing.field.length>1?reaction(landing.field):undefined;
 const previous=playing?f.replay!.events:f.replay?.events;
 const playback=playing?{battle:b,events:previous!}:undefined;
 const marks=ready&&shown.aim&&(trial||mode==='idle')?area(b,shown):[];
 function write(orders:Order[]){
  set(orders);session.send({op:'plan',round:b.round,orders});
 }
 function commit(o:Order,next:Mode='idle'){
  const problem=issue(b,o,spent);
  if(problem){say(problem);return}
  stack([...undo,draft]);write([...draft.filter(a=>a.unit!==id),o]);
  resetTool(next);
 }
 function back(){
  if(!ready)return;
  if(undo.length){write(undo[undo.length-1]);stack(undo.slice(0,-1))}
  else if(draft.length)write(draft.filter(a=>a.unit!==id));
  resetTool('move');
 }
 function useSpell(k:string){
  const s=spells[k];if(!ready||!s||!canPay(s.ap)||s.signature&&unit.charge<3)return;
  if(mode==='cast'&&spell===k){resetTool();return}
  resetTool('cast');arm(k);
 }
 function corner(){
  if(!ready||!chosen||!chosen.damage||!chosen.range||!canPay(chosen.ap+1)||b.floor<2)return;
  tool(mode==='via'||via?'cast':'via');bend(undefined);say('');
 }
 function scout(u:Fighter){
  if(!ready||free<1||!unread.includes(u))return;
  session.send({op:'read',round:b.round,unit:id,target:u.id});resetTool();
 }
 function tap(h:Hex){
  if(!ready)return;
  say('');
  const target=b.units.find(u=>u.hp>0&&same(u,h));
  if(mode==='via'&&contains(options,h)){bend(at(h));tool('cast');return}
  if(mode==='scout'&&target?.seat===-1){scout(target);return}
  const o=planned(h);
  if(o){
   const next=mode==='move'&&!o.action&&unit.spells.find(k=>!spells[k].signature&&spells[k].ap+cost(b,o)+spent<=4);
   commit(o,next?'cast':'idle');
   if(next)arm(next);
   if(mode==='move'&&plan.action&&!o.action)say('New position · choose a new attack');
  }else if(target?.seat===seat)selectUnit(target);
  else if(mode==='idle'&&contains(moves(b,id,4-spent-Number(!!plan.guard)),h))commit(moving(h));
  else say(mode==='scout'?'Pick a rival without a report':mode==='move'?'Choose a teal hex or select a spell':'Choose a marked hex in sight');
 }
 function guard(){if(ready&&(plan.guard||free>0))commit({...plan,guard:!plan.guard})}
 function submit(){
  if(playing||session.busy||watch||!mine.length)return;
  session.send(locked?{op:'unlock',round:b.round}:{op:'ready',round:b.round,orders:draft});resetTool();
 }
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.altKey||e.repeat||document.querySelector('dialog[open]')||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;
   if(e.key===' '){e.preventDefault();if(playing)end();else submit();return}
   if(!ready)return;
   const k=e.key.toLowerCase();
   if(k==='escape')resetTool();
   else if(k==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();back()}
   else if(k==='m')resetTool('move');
   else if(k==='g')guard();
   else if(k==='b')corner();
   else if(k==='s'&&validStrike.length)resetTool('strike');
   else if(/^[1-5]$/.test(k))useSpell(unit.spells[Number(k)-1]);
  };
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
 });
 const units=stage.units.filter(u=>u.hp>0);
 const orders=playing?f.replay!.orders.filter(o=>units.some(u=>u.id===o.unit&&u.seat>=0)):party;
 const revealed=playing?f.replay!.orders.filter(o=>!orders.includes(o)):exact;
 function rail(u:Fighter){
  const ally=u.seat>=0,owner=run.seats[u.seat];
  const o=(ally?orders:revealed).find(a=>a.unit===u.id),hint=hints.find(h=>h.unit===u.id);
  const known=o?.spell?spells[o.spell].element:hint?.element;
  const action=o?caption(o):ally?owner.retired?'Auto':f.ready.includes(u.seat)?'Ready':'Planning':hint?.element?cap(hint.element):hint?.action==='strike'?'Strike':hint?.move?'Move':'Guard';
  const after=forecast?.battle.units.find(a=>a.id===u.id),diff=after?after.hp-u.hp:0;
  const effects=Object.keys(u.status);
  const canRead=!ally&&ready&&!o&&free>0&&b.floor>2;
  const text=[u.name+' · '+u.hp+' / '+u.maxHp+' HP',ally&&owner.name!==u.name?'Player · '+owner.name:'',heroes[u.hero]?.passive&&!u.creature?heroes[u.hero].passive:'',action,
   ...effects.map(k=>cap(k)+' · '+statusTips[k as keyof typeof statusTips]),...u.perks.map(k=>perks[k]?.detail),
   canRead?'Click to scout · 1 AP':''].filter(Boolean).join('\n');
  return <button key={u.id} data-tip={text} className="x-combatant" aria-pressed={id===u.id||peek===u.id}
    onPointerEnter={()=>inspect(u.id)} onPointerLeave={()=>inspect('')} onClick={()=>ally?selectUnit(u):canRead?scout(u):undefined}>
   <Face id={nameOf(u)} size={40} still/><span><b>{ally&&owner.name!==heroes[owner.hero]?.name?owner.name:u.name}</b>
    <strong>{u.hp}<small>/{u.maxHp}</small>{!!diff&&<em className={diff>0?'plus':'minus'}>{diff>0?'+':''}{diff}</em>}</strong>
    <small>{known&&<Glyph e={known} size={15}/>}{ally&&f.ready.includes(u.seat)&&'✓ '}{action}</small>
    {!!effects.length&&<small>{effects.map(cap).join(' · ')}</small>}</span>
  </button>
 }
 const progress=f.seats.filter(s=>alive(b,s).length&&!run.seats[s].retired);
 const left=mine.filter(u=>!draft.some(o=>o.unit===u.id&&(o.action||o.guard)));
 const field=tile?.field?.length?reaction(tile.field):undefined;
 const guidance=watch?'Watching '+run.seats[f.seats[0]].name:!unit?'Your team is still fighting':locked?'Waiting for allies':note||
  (mode==='via'?'Pick a corner, then aim':mode==='cast'?'Aim '+chosen!.name+' at a gold hex':mode==='strike'?'Pick an adjacent rival':
   mode==='scout'?'Pick a rival to reveal their exact plan':mode==='move'?'Move on teal or pick a spell':left.length&&mine.length>1?'Choose '+left[0].name+' or let them guard':plan.action?'Plan set · end turn when ready':'No attack · guard if able');
 const warn=forecast?.events.find(e=>(e.kind==='miss'||e.kind==='bounce')&&e.actor===id);
 const delta=forecast?.battle.units.filter(u=>b.units.find(a=>a.id===u.id)!.hp!==u.hp);
 const when=trial?cost(b,trial)+spent:4-free;
 return <div className="x-arena" data-hex-arena="">
  <div className="x-field">
   <Board battle={stage} seat={seat} selected={id} orders={orders} revealed={revealed}
    options={options} mode={ready?mode:'idle'} hover={hover} onHover={h=>{look(h);if(h)say('')}} onPick={tap}
    forecast={forecast} playback={playback} onEnd={end} onPhase={onPhase} muted={muted} speed={speed} reset={reset} threats={threats} marks={marks}/>
   <aside className="x-rail friends">{units.filter(u=>u.seat>=0).map(rail)}</aside>
   <aside className="x-rail foes">{units.filter(u=>u.seat<0).map(rail)}
    {!playing&&<button className="x-fit" onClick={()=>fit(reset+1)} data-tip="Wheel to zoom · drag to pan · Home to reset">Fit map</button>}</aside>
   {!playing&&<div className="x-float" aria-live="polite">
    {dusk(b.round)>0&&<b className="minus">Dusk · −{dusk(b.round)} HP · half healing</b>}
    {warn?<span>{warn.text}</span>:clash?<span data-tip={reaction(clash.elements!).detail}>{clash.elements!.map(e=><Glyph key={e} e={e}/>)}<b>{clash.text}</b> · shots stop</span>:
     mix?<span data-tip={mix.detail}>{mix.name} · mixed ground</span>:
     tile&&field?<span data-tip={field.detail}>{field.name} · {tile.ttl} {tile.ttl===1?'turn':'turns'}</span>:
     tile&&<span>{cap(tile.ground)} · height {tile.height}{mode==='move'&&trial?' · '+(cost(b,trial)-cost(b,{...trial,move:undefined}))+' AP':''}</span>}
    {!!delta?.length&&<span data-tip={exact.length===enemy.length?'All enemy plans known':'Unscouted rivals are assumed to wait'}>{exact.length<enemy.length?'If rivals hold':'Forecast'} {delta.slice(0,3).map(u=>{
     const diff=u.hp-b.units.find(a=>a.id===u.id)!.hp;return <b key={u.id} className={diff>0?'plus':'minus'}>{u.name} {diff>0?'+':''}{diff}</b>
    })}</span>}
   </div>}
  </div>
  {playing?<div className="x-play"><strong>Turn {stage.round}</strong>{orders.filter(o=>o.action||o.guard).slice(0,5).map(o=>{
   const actor=stage.units.find(u=>u.id===o.unit)!;
   return <span key={o.unit}><Face id={nameOf(actor)} size={40} still/>{o.spell&&<Glyph e={spells[o.spell].element}/>}{caption(o)}</span>
  })}</div>:!unit||watch?<div className="x-play">{guidance}</div>:
  <section className="x-dock">
   <div className="x-spread x-help"><div className="x-line">
    <strong>{unit.name}</strong><b className="x-ap" data-tip="Action points refresh each turn">{Math.max(0,4-when)} / 4 AP</b>
    {mine.length>1&&mine.filter(u=>u!==unit).map(u=><button key={u.id} disabled={blocked} className="x-text" onClick={()=>selectUnit(u)}>Switch · {u.name}</button>)}
   </div><span>{guidance}</span>
   <div className="x-line">{b.floor<3?<small>Rival plans visible</small>:<small>{exact.length} / {enemy.length} scouted</small>}
    <button className="x-text" disabled={blocked||!draft.length&&!undo.length} onClick={back} data-tip="Undo last order · Ctrl Z. Scouting is final.">Undo</button>
    <button className="x-text" disabled={blocked} onClick={()=>{stack([...undo,draft]);write(draft.filter(o=>o.unit!==id));resetTool('move')}}>Clear</button></div>
   </div>
   <div className="x-commands">
    <div className="x-minis">
     <button aria-pressed={mode==='move'} disabled={blocked} onClick={()=>resetTool('move')} data-tip="M · Plan movement first. Uphill and water cost extra.">Move <i>1–2</i></button>
     <button aria-pressed={!!plan.guard} disabled={blocked||!plan.guard&&free<1} onClick={guard} data-tip="G · Protect yourself and nearby allies. Carry an element for a friend's Bend.">Guard <i>1</i></button>
     <button aria-pressed={mode==='strike'} disabled={blocked||!validStrike.length} onClick={()=>resetTool('strike')} data-tip="S · Attack a rival adjacent to your destination">Strike <i>1</i></button>
     {b.floor>2&&<button aria-pressed={mode==='scout'} disabled={blocked||!unread.length||!free} onClick={()=>resetTool('scout')} data-tip="Spend 1 AP for a rival’s move and exact aim. Shared with allies.">Scout <i>1</i></button>}
    </div>
    <div className="x-book">{unit.spells.map((k,i)=>{
     const s=spells[k],charging=s.signature&&unit.charge<3;
     return <button key={k} className="x-ability" style={tone(s.element)} data-hex-spell={k} aria-pressed={k===spell||!spell&&plan.spell===k}
      data-tip={spellTip(s)+(charging?'\nGuard or land a spell to charge.':'')} disabled={blocked||!canPay(s.ap)||charging} onClick={()=>useSpell(k)}>
      <span><Glyph e={s.element} size={25}/><b>{s.name}</b><i>{s.ap}</i></span>
      <small>{charging?'Charge '+unit.charge+'/3':description(s)}</small>
     </button>
    })}{b.floor<3&&<div className="x-lesson">
     {clash?<><b>{clash.text}</b><span>{reaction(clash.elements!).detail} Try aiming beside the rival to avoid the collision.</span></>:b.floor===1?
      <><b>{plan.action?'Move → cast → impact':'Defeat the rival'}</b><span>{trial?.action?'Check the health change. Click to set your aim.':plan.action?'You can change your order until you end the turn.':'Spells land after everyone moves. The red line shows the rival’s plan.'}</span></>:
      <><b>Bend · +1 AP</b><span>Choose a spell, then Bend. Aim around cover or pass through an element to borrow it.</span></>}
    </div>}</div>
    {!!chosen?.damage&&!!chosen.range&&b.floor>1&&<button aria-pressed={mode==='via'||!!via} disabled={blocked||!canPay(chosen.ap+1)} onClick={corner} data-tip="B · Pick a corner to steer around cover. Fly through a field to carry its element.">Bend <i>+1</i></button>}
    <button className="x-primary x-ready" data-hex-ready="" disabled={session.busy} onClick={submit}>{locked?'Undo ready':progress.length>1?'Ready':'End turn'}<small>{progress.length>1?progress.filter(s=>f.ready.includes(s)).length+' / '+progress.length+' ready':left.length?left.every(u=>!issue(b,{...(draft.find(o=>o.unit===u.id)??{unit:u.id}),guard:true},f.spent[u.id]??0))?'Auto-guard ×'+left.length:'No attack':'Space'}</small></button>
   </div>
  </section>}
 </div>
}
