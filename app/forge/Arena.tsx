import {useEffect,useMemo,useState} from 'react';
import {spells,heroes,perks} from '../../lib/forge/content';
import {moves,targets,danger,cost,area,corners,issue,resolve,reaction,statusTips,dusk,bendPrice} from '../../lib/forge/engine';
import {weapons,affinity,relaySchool,strikeReach,weaponTip} from '../../lib/forge/weapons';
import {WeaponIcon,ArmedPreview} from './Weapon';
import {Casting,castingBook} from './Casting';
import {scoutPrice,signs} from '../../lib/forge/schools';
import {heritage} from '../../lib/forge/heritage';
import {SignIcon} from './SignIcon';
import {identity,stature} from '../../lib/forge/appearance';
import {runes,forms} from '../../lib/forge/forms';
import {frontOf,canClaim,alive,knownOrders,intents,type Front} from '../../lib/forge/run';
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
 const [infused,infuse]=useState(false);
 const shot:Order={...base,spell,action:'cast',via,...(infused?{echo:true}:{})};
 const {groups,page,signature}=castingBook(unit,spell||plan.spell||'');
 const readCost=unit?scoutPrice(unit):1;
 const armament=unit?.weapon&&weapons[unit.weapon];
 const chosen=spells[spell],canPay=(n:number)=>!!unit&&n+cost(b,base)+spent<=4;
 const ready=!!unit&&!blocked,price=unit?bendPrice(b,unit):1;
 const own=frontOf(run,seat);
 const support=watch&&own&&canClaim(own)&&!own.sent&&!playing;
 const canBend=!!chosen?.damage&&!!chosen.range&&b.floor>1;
 const route=useMemo(()=>ready&&canBend&&canPay(chosen.ap+price)?corners(b,shot):[],
  [ready,canBend,b,id,spell,plan.move,plan.guard,spent,price]);
 const teammates=[...f.draft.filter(a=>!owned(a)),...draft];
 const relays=b.units.flatMap(u=>{
  if(u.id===id||u.hp<=0||u.seat<0)return [];
  const o=teammates.find(a=>a.unit===u.id);
  if(!o?.guard&&o?.action!=='guard')return [];
  const point=o.move??u;
  return contains(route,point)?[{u,point,e:relaySchool(u)}]:[];
 });
 const cornerAlly=relays.find(a=>a.e!==chosen.element)??relays[0];
 const infusion=infused&&unit?.echo?[unit.echo]:[];
 const recipe=cornerAlly&&reaction([chosen.element,cornerAlly.e,...infusion]);
 const exact=useMemo(()=>knownOrders(f),[f]);
 const hints=useMemo(()=>b.floor>2&&!b.winner?intents(b):[],[b]);
 const enemy=b.units.filter(u=>u.seat<0&&u.hp>0);
 const unread=enemy.filter(u=>!exact.some(o=>o.unit===u.id));
 const strike:Order={...base,action:'strike'};
 const validStrike=canPay(1)?targets(b,strike):[];
 const options:Hex[]=!ready?[]:mode==='move'?moves(b,id,4-spent-Number(!!plan.guard)):
   mode==='via'?route:mode==='cast'?targets(b,shot):mode==='strike'?validStrike:mode==='scout'?unread:[];
 const lender=via&&b.units.find(u=>{
  const o=teammates.find(a=>a.unit===u.id);
  return u.id!==id&&u.hp>0&&u.seat>=0&&(o?.guard||o?.action==='guard')&&same(o.move??u,via);
 });
 const hovered=stage.units.find(u=>u.hp>0&&(peek?u.id===peek:hover&&same(u,hover)));
 const drop=b.find&&hover&&same(hover,b.find)?b.find:undefined;
 const find=drop&&weapons[drop.weapon];
 const tile=hover&&b.tiles.find(t=>same(t,hover));
 const threatId=hovered?.seat===-1&&!playing?hovered.id:'';
 const threats=useMemo(()=>threatId?danger(b,threatId):[],[b,threatId]);
 function resetTool(m:Mode='idle'){tool(m);infuse(false);arm('');bend(undefined);say('')}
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
 function blend(){
  if(!ready||!unit.echo)return;
  const k=spell||plan.spell||page.forms[0];
  if(unit.echo===spells[k].element||!canPay(spells[k].ap))return;
  if(spell){infuse(!infused);return}
  if(plan.spell){commit({...plan,echo:!plan.echo});return}
  useSpell(k);infuse(true);
 }
 function useSpell(k:string){
  const s=spells[k];if(!ready||!s||!canPay(s.ap)||s.signature&&unit.charge<3)return;
  if(mode==='cast'&&spell===k){resetTool();return}
  resetTool('cast');arm(k);
 }
 function corner(){
  if(!ready||!chosen||!chosen.damage||!chosen.range||!canPay(chosen.ap+price)||b.floor<2)return;
  tool(mode==='via'||via?'cast':'via');bend(undefined);say('');
 }
 function scout(u:Fighter){
  if(!ready||free<readCost||!unread.includes(u))return;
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
  else say(mode==='scout'?'Pick a rival without a report':mode==='move'?'Choose a teal hex or pick an element':'Choose a marked hex in sight');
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
   else if(k==='e')blend();
   else if(k==='r'&&signature)useSpell(signature);
   else if(k==='q'&&unit.sign){
    const cards=page.forms.filter(key=>canPay(spells[key].ap));
    if(cards.length>1)useSpell(cards[(cards.indexOf(spell||plan.spell||'')+1)%cards.length]);
   }
   else if(/^[1-6]$/.test(k)){
    const card=unit.sign?groups[Number(k)-1]?.forms[0]:unit.spells[Number(k)-1];
    if(card)useSpell(card);
   }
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
  const shield=stage.aid?.find(a=>a.unit===u.id);
  const canRead=!ally&&ready&&!o&&free>=readCost&&b.floor>2;
  const text=[u.name+' · '+u.hp+' / '+u.maxHp+' HP',u.creature?'':identity(u.hero)+' · '+heroes[u.hero].race,ally&&owner.name!==u.name?'Player · '+owner.name:'',heroes[u.hero]?.passive&&!u.creature?heroes[u.hero].passive:'',action,
   u.sign?heritage(u.hero).name+' · '+heritage(u.hero).detail:'',
   u.sign?signs[u.sign].name+' · '+(u.signUsed?'Used':signs[u.sign].detail):'',
   u.echo?(o?.echo?'Blending ':'Caught ')+cap(u.echo):'',
   u.weapon?weaponTip(u.weapon):'',...effects.map(k=>cap(k)+' · '+statusTips[k as keyof typeof statusTips]),...u.perks.map(k=>perks[k]?.detail),
   shield?'Shield from '+run.seats[shield.from].name+' · blocks 2 this turn':'',canRead?'Click to scout · '+(readCost?'1 AP':'Free'):''].filter(Boolean).join('\n');
  return <button key={u.id} data-tip={text} className="x-combatant" aria-pressed={id===u.id||peek===u.id}
    onPointerEnter={()=>inspect(u.id)} onPointerLeave={()=>inspect('')} onClick={()=>ally?selectUnit(u):canRead?scout(u):undefined}>
   {u.weapon?<ArmedPreview size={Math.round(stature(u.hero).cell*.45)} still id={u.hero} weapon={u.weapon} facing={1}/>:<Face id={nameOf(u)} size={40} still/>}<span><b>{ally&&owner.name!==heroes[owner.hero]?.name?owner.name:u.name}</b>
    <strong>{u.hp}<small>/{u.maxHp}</small>{!!diff&&<em className={diff>0?'plus':'minus'}>{diff>0?'+':''}{diff}</em>}</strong>
    <small>{known&&<Glyph e={known} size={15}/>}{o?.echo&&u.echo&&<Glyph e={u.echo} size={15}/>}{ally&&f.ready.includes(u.seat)&&'✓ '}{action}</small>
    {shield&&<small className="plus">Shield +2</small>}{!!effects.length&&<small>{effects.map(cap).join(' · ')}</small>}</span>
  </button>
 }
 const progress=f.seats.filter(s=>alive(b,s).length&&!run.seats[s].retired);
 const left=mine.filter(u=>!draft.some(o=>o.unit===u.id&&(o.action||o.guard)));
 const field=tile?.field?.length?reaction(tile.field):undefined;
 const rune=tile?.rune?runes[tile.rune]:undefined;
 const relay=forecast?.events.find(e=>e.kind==='relay'&&e.actor===id);
 const extra=forecast?.events.find(e=>e.kind==='excess'&&e.actor===id)??forecast?.events.find(e=>e.kind==='excess'&&orders.some(o=>o.unit===e.actor));
 const collected=forecast?.events.find(e=>e.kind==='pickup');
 const guidance=watch?'Watching '+run.seats[f.seats[0]].name:!unit?'Your team is still fighting':locked?'Waiting for allies':note||
  (collected&&collected.target===id?collected.text+' on landing':
   mode==='via'?(cornerAlly?'Bend through a guard to borrow their element':'Pick a corner, then aim'):
   mode==='cast'&&lender?'Via '+lender.name+' · '+reaction([chosen.element,relaySchool(lender),...infusion]).name+' · pick a gold hex':
   mode==='cast'&&cornerAlly&&!via?'Relay via '+cornerAlly.u.name+' → '+recipe.name:
   mode==='cast'&&infused&&unit?.echo?'Blend · '+reaction([unit.echo,chosen.element]).name+' · aim at gold':
   mode==='cast'?'Aim '+chosen!.name+' at a gold hex':mode==='strike'?(armament?'Strike · reach '+strikeReach(unit)+' · '+armament.detail:'Pick an adjacent rival'):
   mode==='scout'?'Pick a rival to reveal their exact plan':mode==='move'?(unit.echo?'Caught '+cap(unit.echo)+' · blend it into a different element':
    !price&&b.floor>1?(b.reunion&&b.round===1?'Reunited · free Bend this turn':'Comet · first Bend is free'):b.form&&b.round===1?forms[b.form].tip:'Move on teal or pick a spell'):left.length&&mine.length>1?'Choose '+left[0].name+' or let them guard':plan.action?'Plan set · end turn when ready':'No attack · guard if able');
 const warn=forecast?.events.find(e=>(e.kind==='miss'||e.kind==='bounce')&&e.actor===id);
 const delta=forecast?.battle.units.filter(u=>b.units.find(a=>a.id===u.id)!.hp!==u.hp);
 const when=trial?cost(b,trial)+spent:4-free;
 return <div className="x-arena" data-hex-arena="">
  <div className="x-field">
   <Board battle={stage} seat={seat} selected={id} orders={orders} revealed={revealed}
    corner={ready&&via&&!trial?via:undefined} options={options} mode={ready?mode:'idle'} hover={hover} onHover={h=>{look(h);if(h)say('')}} onPick={tap}
    forecast={forecast} playback={playback} onEnd={end} onPhase={onPhase} muted={muted} speed={speed} reset={reset} threats={threats} marks={marks}/>
   <aside className="x-rail friends">{units.filter(u=>u.seat>=0).map(rail)}</aside>
   <aside className="x-rail foes">{units.filter(u=>u.seat<0).map(rail)}
    {!playing&&<button className="x-fit" onClick={()=>fit(reset+1)} data-tip="Wheel to zoom · drag to pan · Home to reset">Fit map</button>}</aside>
   {!playing&&<div className="x-float" aria-live="polite">
    {dusk(b.round)>0&&<b className="minus">Dusk · −{dusk(b.round)} HP · half healing</b>}
    {drop&&find?<span data-tip={weaponTip(drop.weapon)}><WeaponIcon weapon={drop.weapon}/><b>{find.name} · +1 {cap(find.element)}</b> {drop.ineligible.includes(seat)?'Already owned':unit?.weapon?'Finish here to pack':'Finish here to equip'} · {find.detail}</span>:
     warn?<span>{warn.text}</span>:extra?<span data-tip="Two strongest hits count. A third gives the target Ward and a charge. Try another target or Guard.">{b.units.find(u=>u.id===extra.target)?.name} · third hit gives Ward and charge</span>:clash?<span data-tip={reaction(clash.elements!).detail}>{clash.elements!.map(e=><Glyph key={e} e={e}/>)}<b>{clash.text}</b> · shots stop</span>:
     relay?<span data-tip="The shot borrows the guard’s element. The guard gains Ward next turn."><Glyph e={relay.elements![0]}/>{b.units.find(u=>u.id===relay.target)?.name} · Ward{mix?' · '+mix.name:''}</span>:
     rune?<span><b style={{color:rune.color}}>{rune.name}</b> {tile?.field?.includes('water')&&tile.rune==='ember'?'Cooled':rune.detail}{field?' · '+field.name+' '+tile?.ttl:''}</span>:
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
  })}</div>:!unit||watch?<div className="x-play x-aid">
    {support?<><div><b>Send a shield</b><small>Block 2 this turn · once per room</small></div>
     {units.filter(u=>u.seat>=0).map(u=><button key={u.id} disabled={session.busy||!!b.aid?.some(a=>a.unit===u.id)} data-tip={run.seats[u.seat].name+' · '+u.name+' · '+u.hp+' / '+u.maxHp+' HP'} onPointerEnter={()=>inspect(u.id)} onPointerLeave={()=>inspect('')} onClick={()=>{inspect('');session.send({op:'aid',round:b.round,door:f.door.id,target:u.id})}}>
       {u.weapon?<ArmedPreview size={Math.round(stature(u.hero).cell*.45)} still id={u.hero} weapon={u.weapon} facing={1}/>:<Face id={nameOf(u)} size={40} still/>}<span>{run.seats[u.seat].name}<small>{u.hp} HP</small></span></button>)}</>:watch&&own?.sent?'Shield sent by '+run.seats[own.sent.by].name:guidance}
   </div>:
  <section className="x-dock">
   <div className="x-spread x-help"><div className="x-line">
    <strong>{unit.name}</strong>{unit.sign&&<span className={unit.signUsed?'x-used':''} tabIndex={0} data-tip={signs[unit.sign].name+' · '+signs[unit.sign].detail+(unit.signUsed?' · Used':'')}><SignIcon id={unit.sign} size={23}/></span>}{unit.weapon&&<span className="x-grip" tabIndex={0} data-tip={weaponTip(unit.weapon)}><WeaponIcon weapon={unit.weapon} size={22}/>{cap(weapons[unit.weapon].element)} +1 reach</span>}<b className="x-ap" data-tip="Action points refresh each turn">{Math.max(0,4-when)} / 4 AP</b>
    {mine.length>1&&mine.filter(u=>u!==unit).map(u=><button key={u.id} disabled={blocked} className="x-text" onClick={()=>selectUnit(u)}>Switch · {u.name}</button>)}
   </div><span>{guidance}</span>
   <div className="x-line">{b.floor<3?<small>Rival plans visible</small>:<small data-tip={b.round===1&&exact.length?'Each extra room cleared reveals one opening plan. Further reports cost 1 AP.':'Spend 1 AP to reveal an exact plan for everyone.'}>{exact.length} / {enemy.length} scouted</small>}
    <button className="x-text" disabled={blocked||!draft.length&&!undo.length} onClick={back} data-tip="Undo last order · Ctrl Z. Scouting is final.">Undo</button>
    <button className="x-text" disabled={blocked} onClick={()=>{stack([...undo,draft]);write(draft.filter(o=>o.unit!==id));resetTool('move')}}>Clear</button></div>
   </div>
   <div className="x-commands">
    <div className="x-minis">
     <button aria-pressed={mode==='move'} disabled={blocked} onClick={()=>resetTool('move')} data-tip="M · Plan movement first. Uphill and water cost extra.">Move <i>1–2</i></button>
     <button aria-pressed={!!plan.guard} disabled={blocked||!plan.guard&&free<1} onClick={guard} data-tip="G · Protect yourself and nearby allies. Carry an element for a friend's Bend.">Guard <i>1</i></button>
     <button aria-pressed={mode==='strike'} disabled={blocked||!validStrike.length} onClick={()=>resetTool('strike')} data-tip={unit.weapon?weaponTip(unit.weapon):"S · Attack a rival adjacent to your destination"}>{unit.weapon&&<WeaponIcon weapon={unit.weapon} size={21}/>}Strike <i>1</i></button>
     {b.floor>2&&<button aria-pressed={mode==='scout'} disabled={blocked||!unread.length||free<readCost} onClick={()=>resetTool('scout')} data-tip={(readCost?'Spend 1 AP':'Owl · free')+' to reveal a rival’s move and aim to your party.'}>Scout <i>{readCost||'Free'}</i></button>}
    </div>
    <div className="x-book"><Casting actor={unit} plan={plan} selected={spell} busy={blocked} infused={infused} cast={useSpell} blend={blend} canPay={canPay}/>
    {b.floor<3&&(!unit.sign||page.forms.length<3)&&<div className="x-lesson">
     {unit.echo&&!clash?<><b>{cap(unit.echo)} echo</b><span>{infused?reaction([unit.echo,chosen.element]).detail:'Blend once for free. Intercept again to catch another.'}</span></>:clash?<><b>{clash.text}</b><span>{reaction(clash.elements!).detail} {forecast?.events.some(e=>e.kind==='echo'&&e.actor===id)?'Catch their element for your next cast.':'Aim beside the rival to avoid the collision.'}</span></>:b.floor===1?
      <><b>{plan.action?'Move → cast → impact':'Defeat the rival'}</b><span>{trial?.action?'Check the health change. Click to set your aim.':plan.action?'You can change your order until you end the turn.':'Spells land after everyone moves. The red line shows the rival’s plan.'}</span></>:
      <><b>Bend · {price?'+1 AP':'Free'}</b><span>{b.find?'Finish on the glowing weapon to equip it. Bend a shot around cover.':'Bend around cover or pass through an element to borrow it.'}</span></>}
    </div>}</div>
    {canBend&&<div className="x-bend">
     <button aria-pressed={mode==='via'||!!via} disabled={blocked||!canPay(chosen.ap+price)} onClick={corner} data-tip="B · Take a corner around cover. Bend through a field or a guard to borrow its element.">Bend <i>{price?'+1':'Free'}</i></button>
     {cornerAlly&&!via&&<button data-tip={'Bend through '+cornerAlly.u.name+' to add '+cap(cornerAlly.e)+'. They gain Ward if the shot reaches them.\n'+recipe.name+' · '+recipe.detail} onClick={()=>{bend(at(cornerAlly.point));tool('cast');say('')}}><Glyph e={cornerAlly.e} size={16}/>Relay</button>}
    </div>}
    <button className="x-primary x-ready" data-hex-ready="" disabled={session.busy} onClick={submit}>{locked?'Undo ready':progress.length>1?'Ready':'End turn'}<small>{progress.length>1?progress.filter(s=>f.ready.includes(s)).length+' / '+progress.length+' ready':left.length?left.every(u=>!issue(b,{...(draft.find(o=>o.unit===u.id)??{unit:u.id}),guard:true},f.spent[u.id]??0))?'Auto-guard ×'+left.length:'No attack':'Space'}</small></button>
   </div>
  </section>}
 </div>
}
