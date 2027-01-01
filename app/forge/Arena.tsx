import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {readHabit} from '../../lib/forge/habits';
import {points} from '../../lib/forge/points';
import {trailCue} from '../../lib/forge/trail-cue';
import {counterplay} from '../../lib/forge/counterplay';
import {moveBill,moveTip} from './movement';
import {countershot} from '../../lib/forge/countershot';
import {firstShot} from '../../lib/forge/first-shot';
import {preview,matchTargets,compareEcho,relayCredit} from '../../lib/forge/planning';
import {matches,matchLabel} from '../../lib/forge/matches';
import {chamber,otherRing} from '../../lib/forge/rings';
import {spellGlints,nextPlay,pairAims,pairCorners} from '../../lib/forge/field-plays';
import {protectBlock,terrainLoan,walks,tileMap} from '../../lib/forge/geometry';
import {guardLink,protectFriend,replan,holdFire} from '../../lib/forge/replan';
import {RallyMark,rallyLabel,shieldHelp} from './Rally';
import {healingAid,lendsRally} from '../../lib/forge/run';
import {partnerPlay,teamPlays} from '../../lib/forge/team-plays';
import {departureCost,departureStrain,maxStrain} from '../../lib/forge/journey';
import {nextField} from '../../lib/forge/terrain';
import {terrain} from '../../lib/forge/reactions';
import {spells,heroes,perks} from '../../lib/forge/content';
import {moves,targets,danger,cost,area,corners,issue,reaction,statusTips,dusk,bendPrice} from '../../lib/forge/engine';
import {weapons,relaySchool,strikeReach,weaponTip} from '../../lib/forge/weapons';
import {WeaponIcon,ArmedPreview} from './Weapon';
import {Casting,castingBook} from './Casting';
import {echoCue,scoutCue,signCue} from './signCues';
import {heritage} from '../../lib/forge/heritage';
import {SignIcon} from './SignIcon';
import {identity,stature} from '../../lib/forge/appearance';
import {runes} from '../../lib/forge/forms';
import {opportunity,sharedField,type Link} from './pairing';
import {impactHealth} from './volley';
import {fieldCue,fieldDetail,terms,wordTip} from './terms';
import {prepareOpening,publicPreview} from './intent-preview';
import {frontOf,canAssist,alive,type Front} from '../../lib/forge/run';
import {same,at,key,type Fighter,type Hex,type Order} from '../../lib/forge/model';
import type {Session} from './session';
import {Face,Glyph,nameOf,Keywords,description,spellTip,tone,cap} from './Pieces';
import Board,{type BoardProps} from './Board';

import {portraits} from './stage-art';
import {cells} from './cells';

const fieldNames:Record<string,string>={'The Red Baron':'Red Baron','Treevor the Mason':'Treevor','Spai Si Meetboll':'Spai Si','Leaf the Hidden':'Leaf','Kirtap Reburg':'Kirtap','Waka Aren Si':'Waka','Hesus Christo':'Hesus','Don Doko Don':'Don Doko','Djonah Thaan':'Djonah','Juul I Yaina':'Juul','Faab I Yaina':'Faab'};
const statusHues:Record<string,string>={burn:'#ff7249',wet:'#5ccfff',root:'#dbab67',blind:'#df9dff',ward:'#ffe481',haste:'#c0ea7e',shield:'#a3f7ea'};
function LinkCue({link,friend,apply,inspect}:{link:Link;friend:string;apply?:()=>void;inspect:(active:boolean)=>void}){
 const result=reaction(link.mix),spell=spells[link.order.spell!];
 const title='You · '+spell.name+'\n'+friend+' · '+spells[link.other].name+'\n'+result.name+' · '+fieldDetail(result.detail);
 const label=<><Glyph e={link.mix[0]} size={18}/><Glyph e={link.mix[1]} size={18}/>
  <b>{apply?'Plan ':''}{result.name}</b> <span>with {friend}</span> <small>{fieldCue(link.mix)}</small></>;
 return apply?<button type="button" className="x-link-cue" data-team-plan={result.name}
   onPointerEnter={()=>inspect(true)} onPointerLeave={()=>inspect(false)} onFocus={()=>inspect(true)} onBlur={()=>inspect(false)}
   data-tip={title+'\nSet this aim. You can undo it before Ready.'} onClick={apply}>{label}</button>:
  <span className="x-link-cue" tabIndex={0} data-paired={result.name} data-tip={title}>{label}</span>;
}
function Portrait({id,number,effects}:{id:string;number?:number;effects?:string[]}){
 const at=cells.indexOf(id);
 if(at<0)return <Face id={id} size={38} still/>;
 return <span className="x-portrait" aria-hidden="true" style={{
  backgroundImage:'url('+portraits+')',backgroundSize:'1600% '+(Math.ceil(cells.length/16)*100)+'%',
  backgroundPosition:(at%16)*100/15+'% '+Math.floor(at/16)*100/(Math.ceil(cells.length/16)-1)+'%'
 }}>{number&&<i>{number}</i>}{!!effects?.length&&<span className="x-condition">{effects.map(k=><i key={k} style={{background:statusHues[k]??'#fff'}}/>)}</span>}</span>;
}
type Mode=BoardProps['mode'];
type Props={session:Session;f:Front;muted:boolean;speed:number;playing:boolean;end:()=>void;onPhase:(name:string)=>void};
const contains=(a:Hex[],v:Hex)=>a.some(t=>same(t,v));

const conditionTip=(u:Fighter,k:string)=>cap(k)+' · '+u.status[k]+(u.status[k]===1?' turn':' turns')+' · '+statusTips[k];
const caption=(o?:Order)=>!o?'':[(o.move?'Move':''),(o.spell?spells[o.spell]?.name:o.action==='strike'?'Strike':''),o.protect?'Protect':o.guard||o.action==='guard'?'Guard':''].filter(Boolean).join(' + ')||'Wait';

export default function Arena({session,f,muted,speed,playing,end,onPhase}:Props){
 const {run,seat}=session.view!;
 const b=f.game!,stage=playing?f.replay!.before:b;
 // Freeze only the height of the previous control bar for playback.
 // Nothing underneath the pointer should jump when orders resolve.
 const root=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const arena=root.current,bar=arena?.querySelector<HTMLElement>('.x-dock,.x-aid');
  if(playing||!bar||!arena)return;
  const sync=()=>arena.style.setProperty('--last-dock',bar.offsetHeight+'px');
  sync();
  const watch=new ResizeObserver(sync);watch.observe(bar);
  return ()=>watch.disconnect();
 },[playing,seat]);
 const mine=alive(b,seat),owned=(o:Order)=>mine.some(u=>u.id===o.unit);
 const [round,change]=useState(b.round),[draft,set]=useState(()=>f.draft.filter(owned)),[undo,stack]=useState<Order[][]>([]);
 const [select,pick]=useState(''),[mode,tool]=useState<Mode>('move'),[spell,arm]=useState(''),[via,bend]=useState<Hex>();
 const [hover,look]=useState<Hex>(),[peek,inspect]=useState(''),[reset,fit]=useState(0),[note,say]=useState('');
 const locked=f.ready.includes(seat),watch=!f.seats.includes(seat);
 const blocked=playing||locked||watch||!mine.length||session.busy;
 const unit=mine.find(u=>u.id===select)??mine[0],id=unit?.id??'';
 const plan=draft.find(o=>o.unit===id)??{unit:id};
 const spent=f.spent[id]??0,free=unit?4-cost(b,plan)-spent:0;
 const base:Order={unit:id,move:plan.move,guard:plan.guard,protect:plan.protect};
 const [paused,freeze]=useState(false);
 const [phase,showPhase]=useState('move');
 useEffect(()=>{freeze(false);if(!playing)showPhase('move')},[playing,b.round]);
 const [infused,infuse]=useState(false);
 const shot:Order={...base,spell,action:'cast',via,...(infused?{echo:true}:{})};
 const {groups,page,signature}=castingBook(unit,spell||plan.spell||'');
 const echo=unit&&echoCue(unit,b);
 const armament=unit?.weapon&&weapons[unit.weapon];
 const chosen=spells[spell],canPay=(n:number)=>!!unit&&n+cost(b,base)+spent<=4;
 const ready=!!unit&&!blocked,price=unit?bendPrice(b,unit):1;
 const own=frontOf(run,seat);
 const support=watch&&own&&canAssist(run,own)&&!playing;
 const giveRally=!!support&&lendsRally(run,own!,b);
 const canBend=!!chosen?.damage&&!!chosen.range&&b.floor>1;
 const route=useMemo(()=>ready&&canBend&&canPay(chosen.ap+price)?corners(b,shot):[],
  [ready,canBend,b,id,spell,plan.move,plan.guard,plan.protect,spent,price]);
 const teammates=[...f.draft.filter(a=>!owned(a)),...draft];
 const relays=b.units.flatMap(u=>{
  if(u.id===id||u.hp<=0||u.seat<0)return [];
  const o=teammates.find(a=>a.unit===u.id);
  if(!o?.guard&&o?.action!=='guard')return [];
  const point=o.move??u;
  return contains(route,point)?[{u,point,e:relaySchool(u)}]:[];
 });
 const cornerAlly=b.pairs&&infused?undefined:relays.find(a=>a.e!==chosen.element)??relays[0];
 const infusion=infused&&unit?.echo?[unit.echo]:[];
 const recipe=cornerAlly&&reaction([chosen.element,cornerAlly.e,...infusion]);
 // The last turn already has its own orders. Spread next-turn hints over
 // the replay instead of delaying movement for an unused forecast.
 useEffect(()=>{if(playing)return prepareOpening(b)},[playing,b.round]);
 const {exact,hints}=useMemo(()=>playing?{exact:[],hints:[]}:publicPreview(f),[f,playing]);
 const partners=b.protect?b.units.filter(v=>v.hp&&v.seat>=0&&v.id!==id):[];
 const canShield=partners.filter(v=>!teammates.some(o=>o.unit!==id&&o.protect===v.id));
 const shieldTip='P · Protect a friend anywhere instead of Guard. Block up to '+points(protectBlock)+' direct damage this turn. Piercing hits and ground effects get through. No charge or knockback resistance.';
 const enemy=b.units.filter(u=>u.seat<0&&u.hp>0);
 const unread=enemy.filter(u=>!exact.some(o=>o.unit===u.id));
 const report=unit&&scoutCue(unit,unread.length),readCost=report?.cost??1;
 const strike:Order={...base,action:'strike'};
 const strikeTip=[unit?.weapon?weaponTip(unit.weapon):'S · Attack a rival adjacent to your destination',
  '20 base damage'+(b.rolls?' · ±1 after protection':''),b.rolls&&wordTip('Crit')].filter(Boolean).join('\n');
 const validStrike=canPay(1)?targets(b,strike):[];
 const ground=useMemo(()=>tileMap(b),[b]);
 const home=unit&&ground.get(key(unit));
 const reachable=useMemo(()=>ready&&mode==='move'?walks(b,unit,4-spent-Number(!!plan.guard||!!plan.protect)):undefined,
  [b,id,ready,mode,spent,plan.guard,plan.protect]);
 const destination=hover&&reachable?.get(key(hover));
 const bill=home&&destination?moveBill(ground,home,destination):undefined;
 const options:Hex[]=!ready?[]:mode==='protect'?canShield:mode==='move'?[...reachable!.values()].map(w=>({...at(w.tile),cost:w.cost})):
   mode==='via'?route:mode==='cast'?targets(b,shot):mode==='strike'?validStrike:mode==='scout'?unread:[];
 const stars=useMemo(()=>ready&&mode==='cast'?matchTargets(b,seat,shot,options,teammates,exact,f.spent):[],
  [b,ready,mode,id,spell,infused,via,seat,f.draft,draft,exact,f.spent]);
 const streams=useMemo(()=>!ready?[]:mode==='cast'?pairAims(b,seat,shot,options,teammates,exact,f.spent):
  mode==='via'?pairCorners(b,shot,options,teammates):[],
  [b,ready,mode,id,spell,infused,via,seat,f.draft,draft,exact,f.spent]);
 const idleGlints=useMemo(()=>ready&&!plan.action&&(mode==='move'||mode==='idle')?
  spellGlints(b,seat,base,teammates,exact,f.spent):undefined,
  [b,ready,mode,id,seat,f.draft,draft,exact,f.spent]);
 const available=stars.length&&chosen?matchLabel(chosen):undefined;
 const lender=via&&!(b.pairs&&infused)&&b.units.find(u=>{
  const o=teammates.find(a=>a.unit===u.id);
  return u.id!==id&&u.hp>0&&u.seat>=0&&(o?.guard||o?.action==='guard')&&same(o.move??u,via);
 });
 const hovered=stage.units.find(u=>u.hp>0&&(peek?u.id===peek:hover&&same(u,hover)));
 const drop=b.find&&hover&&same(hover,b.find)?b.find:undefined;
 const find=drop&&weapons[drop.weapon];
 const tile=hover&&ground.get(key(hover));
 const cornerTile=mode==='via'&&hover&&contains(options,hover)?tile:mode==='cast'&&via?b.tiles.find(h=>same(h,via)):undefined;
 const lenderAtCorner=cornerTile&&relays.find(z=>same(z.point,cornerTile));
 const borrow=chosen&&!infused&&cornerTile&&!lenderAtCorner&&terrainLoan(cornerTile,chosen.element,b.currents);
 const carried=borrow&&borrow!==chosen.element?reaction([borrow,chosen.element]):undefined;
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
 function shieldOrder(friend:Fighter):Order{
  const o={...plan,protect:friend.id};
  delete o.guard;
  return o;
 }
 const guarding=mode==='protect'&&ready&&hovered&&canShield.includes(hovered)?hovered:undefined;
 const trial=guarding?shieldOrder(guarding):hover&&planned(hover);
 const shown=trial??plan;
 const proposed=locked||watch?f.draft:[...f.draft.filter(o=>!owned(o)),...draft.filter(o=>o.unit!==id),...(unit?[shown]:[])];
 const uncertain=unread.length>0||f.seats.some(s=>s!==seat&&!f.ready.includes(s)&&alive(b,s).length);
 const signatureKey=JSON.stringify(proposed);
 const result=useMemo(()=>playing||b.winner?undefined:preview(b,proposed,exact,seat,f.spent,!locked&&!watch),
  [b,playing,exact,signatureKey,seat,locked,watch,f.spent]);
 const party=result?.submitted??proposed,forecast=result?.outcome;
 const follow=useMemo(()=>!watch&&!locked&&forecast&&shown.action==='cast'&&(trial||mode==='idle')?
  nextPlay(b,shown,forecast):undefined,[b,watch,locked,result,mode,!!trial,id]);
 const comparison=useMemo(()=>forecast&&!watch&&unit?.echo?compareEcho(b,[...party,...exact],forecast,id):undefined,[result,id]);
 const effective=party.find(o=>o.unit===id)??shown;
 const automatic=!!effective.guard&&!shown.guard&&!locked;
 const compare=comparison&&(!spell||trial||spell===plan.spell)?comparison:undefined;
 const clash=forecast?.events.find(e=>e.kind==='clash'&&(e.actor===id||e.target===id))??forecast?.events.find(e=>e.kind==='clash');
 // Field events precede end-of-turn expiry. Even a one-turn edge must preview correctly.
 const landing=shown.aim&&forecast?.events.find(e=>e.kind==='field'&&e.area?.some(h=>same(h,shown.aim!)));
 const mix=landing?.elements&&landing.elements.length>1?reaction(landing.elements):undefined;
 const shared=forecast&&b.pairs&&f.seats.length>1&&!watch?sharedField(b,party,forecast.events,seat,shown):undefined;
 // Pointer movement already runs the hover preview. Never search all the other
 // possible aims on that path, or consult inaccessible enemy orders.
 const partner=peek&&teammates.some(o=>o.unit===peek&&o.action==='cast')&&b.units.some(u=>u.id===peek&&u.seat>=0&&u.seat!==seat)?peek:undefined;
 const suggestion=useMemo(()=>{
  if(!b.pairs||!ready||f.seats.length<2||plan.action&&mode!=='cast'||!['cast','move','idle'].includes(mode))return;
  return opportunity(b,teammates,exact,seat,f.spent,mode==='cast'?shot:base,partner);
 },[b,ready,f.draft,draft,mode,spell,infused,via,id,exact,seat,f.spent,partner]);
 const rescue=useMemo(()=>ready&&result&&!trial&&!note&&!peek&&(mode==='move'||mode==='idle')?
  protectFriend(b,result,exact,seat,f.spent,plan):undefined,[b,id,ready,result,exact,seat,f.spent,mode,!!trial,note,peek,plan.guard,plan.protect]);
 const receive=useMemo(()=>ready&&result&&b.rings&&!note&&!trial&&!shared&&!peek&&(mode==='move'||mode==='idle')?
  guardLink(b,result,exact,seat,f.spent,plan):undefined,[b,id,ready,result,exact,seat,f.spent,mode,!!trial,!!shared,note,peek]);
 // Evaluate a public counter only on spell, report or draft changes. Moving
 // the pointer to a legal target always shows the player's own aim instead.
 const counter=useMemo(()=>ready&&mode==='cast'&&!plan.action?
  countershot(b,seat,shot,options,teammates,exact,f.spent):undefined,
  [b,ready,mode,seat,id,spell,infused,via,f.draft,draft,exact,f.spent]);
 // Give a rescue priority. Otherwise keep an existing safe team plan
 // in place as its contributor selects the matching spell.
 const showCounter=!note&&!trial&&!shared&&!peek&&(!suggestion||counter?.before===0)?counter:undefined;
 const [checked,checkCounter]=useState<typeof counter>();
 const intercept=checked===showCounter?showCounter:undefined;
 const terrainSave=useMemo(()=>!counter&&ready&&mode==='cast'&&!plan.action?
  counterplay(b,seat,shot,options,teammates,exact,f.spent):undefined,
  [b,ready,mode,seat,id,spell,infused,via,f.draft,draft,exact,f.spent,counter]);
 const showSave=!note&&!trial&&!shared&&!peek&&(!suggestion||terrainSave?.before===0)?terrainSave:undefined;
 const [saveHover,inspectSave]=useState<typeof terrainSave>();
 const saved=saveHover===showSave?showSave:undefined;
 const offer=!showCounter&&!showSave&&!receive&&!note&&!trial&&!shared&&(!peek||partner)?suggestion:undefined;
 const link=note||rescue?undefined:shared??offer;
 const [checkLink,showLink]=useState(false);
 const correction=useMemo(()=>ready&&(mode==='idle'||mode==='move'&&plan.action)&&result&&!link&&!trial&&!note&&!peek?
  replan(b,result,exact,seat,f.spent,plan)??holdFire(run,f.strain??0,b,result,exact,seat,f.spent,plan):undefined,
  [ready,mode,result,id,!!link,!!trial,note,peek,plan,run,f.strain,b,exact,seat,f.spent]);
 const edit=rescue??receive??correction;
 const [inspected,inspectEdit]=useState<typeof edit>();
 const alternative=edit&&inspected===edit?edit:undefined;
 const examples=useMemo(()=>ready&&mode==='cast'&&!plan.action&&!plan.move&&b.floor===1?
  firstShot(b,seat,shot,exact,f.spent):undefined,[b,ready,mode,id,spell,plan.action,plan.move,plan.guard,f.spent,exact,seat]);
 const [sample,study]=useState<'stop'|'hit'>();
 const example=!trial&&examples&&sample?examples[sample]:undefined;
 const extend=useMemo(()=>ready&&mode==='cast'&&!infused&&chosen?
  trailCue(b,seat,shot,options,teammates,exact,f.spent):undefined,
  [b,ready,mode,id,spell,infused,via,seat,f.draft,draft,exact,f.spent]);
 const [checking,checkTrail]=useState<typeof extend>();
 const showTrail=extend&&!showCounter&&!showSave&&!note&&!trial&&!link&&!edit&&!peek?extend:undefined;
 const pathPreview=checking===showTrail?showTrail:undefined;
 const inspectPlan=example??intercept??saved??pathPreview??alternative;
 const visible=inspectPlan?.result.outcome??forecast;
 const previous=playing?f.replay!.events:f.replay?.events;
 const cueFor=(u:Fighter)=>signCue(stage,u,playing?previous:forecast?.events,playing?f.replay!.freeReads:f.freeReads,playing);
 const playback=playing?{battle:b,events:previous!}:undefined;
 const marks=inspectPlan?.order.aim?area(b,inspectPlan.order):ready&&shown.aim&&(trial||mode==='idle')?area(b,shown):[];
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
  if(mode==='protect'){
   if(target&&canShield.includes(target))commit(shieldOrder(target));
   else say(target&&partners.includes(target)?'Already protected':'Choose a teammate on blue');
   return;
  }
  if(mode==='via'&&contains(options,h)){bend(at(h));tool('cast');return}
  if(mode==='scout'&&target?.seat===-1){scout(target);return}
  const o=planned(h);
  if(o){
   const next=mode==='move'&&!o.action&&unit.spells.find(k=>!spells[k].signature&&spells[k].ap+cost(b,o)+spent<=4);
   commit(o,next?'cast':'idle');
   if(next)arm(next);
   if(mode==='move'&&plan.action&&!o.action)say('New position · choose a new attack');
  }else if(target?.seat===seat)selectUnit(target);
  else if(mode==='idle'&&contains(moves(b,id,4-spent-Number(!!plan.guard||!!plan.protect)),h))commit(moving(h));
  else say(mode==='scout'?'Pick a rival without a report':mode==='move'?'Choose a teal hex or pick an element':'Choose a marked hex in sight');
 }
 function guard(){if(ready&&(plan.guard||plan.protect||free>0))commit({...plan,protect:undefined,guard:!plan.guard})}
 function protect(){
  if(!ready)return;
  if(plan.protect){commit({...plan,protect:undefined});return}
  if(canShield.length&&(plan.guard||free>0))resetTool(mode==='protect'?'idle':'protect');
 }
 function submit(){
  if(playing||session.busy||watch||!mine.length)return;
  session.send(locked?{op:'unlock',round:b.round}:{op:'ready',round:b.round,orders:draft});resetTool();
 }
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.altKey||e.repeat||document.querySelector('dialog[open]')||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;
   if(e.key===' '){if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;e.preventDefault();if(playing)end();else submit();return}
   if(!ready)return;
   const k=e.key.toLowerCase();
   if(k==='escape')resetTool();
   else if(k==='z'&&(e.ctrlKey||e.metaKey)){e.preventDefault();back()}
   else if(k==='m')resetTool('move');
   else if(k==='g')guard();
   else if(k==='p')protect();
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
 const numbered=stage.units.filter(u=>u.seat>=0).length>2;
 const orders=playing?f.replay!.orders.filter(o=>units.some(u=>u.id===o.unit&&u.seat>=0)):inspectPlan?.result.submitted??party;
 const revealed=playing?f.replay!.orders.filter(o=>!orders.includes(o)):exact;
 const landed=playing&&(phase==='impact'||phase==='field');
 const critical=(landed?previous:visible?.events)?.filter(e=>e.kind==='hit'&&e.crit)??[];
 function critTip(actor:string){
  const hits=critical.filter(e=>e.actor===actor);
  if(hits.length>2)return 'Crit · '+hits.length+' rivals · '+points(hits.reduce((n,e)=>n+e.amount!,0))+' damage';
  return hits.map(e=>'Crit on '+replayNames(e.target!)+' · '+points(e.amount!)+' damage').join('\n');
 }
 function rail(u:Fighter){
  const ally=u.seat>=0,owner=run.seats[u.seat];
  const o=(ally?orders:revealed).find(a=>a.unit===u.id),hint=hints.find(h=>h.unit===u.id);
  const known=o?.spell?spells[o.spell].element:hint?.element;
  const action=o?(!playing&&ally&&u.seat===seat&&o.guard&&!o.action&&!alternative?.order.guard&&!draft.find(v=>v.unit===u.id)?.guard&&!locked?(o.move?'Move + ':'')+'Auto Guard':caption(o)):ally?owner.retired?'Auto':f.ready.includes(u.seat)?'Ready':'Planning':hint?.element?cap(hint.element):hint?.action==='strike'?'Strike':hint?.move?'Move':'Guard';
  const brief=action.replace(/^Move \+ /,'› ').replace('Auto Guard','Guard');
  const after=visible?.battle.units.find(a=>a.id===u.id);
  const hp=!landed?u.hp:phase==='impact'?impactHealth(u,previous!):b.units.find(a=>a.id===u.id)!.hp;
  const diff=points((after?.hp??hp)-u.hp);
  const incoming=critical.filter(e=>e.target===u.id);
  const effects=Object.keys(u.status);
  const shield=stage.aid?.find(a=>a.unit===u.id);
  const source=orders.find(o=>o.protect===u.id);
  const canSend=ready&&mode==='protect'&&canShield.includes(u);
  const canRead=!ally&&ready&&!o&&free>=readCost&&b.floor>2;
  const cue=cueFor(u);
  const habitCard=readHabit(stage,u);
  const text=[u.name+' · '+points(hp)+' / '+points(u.maxHp)+' HP',habitCard&&habitCard.name+' · '+habitCard.tip,u.creature?'':identity(u.hero)+' · '+heroes[u.hero].race,ally&&owner.name!==u.name?'Player · '+owner.name:'',heroes[u.hero]?.passive&&!u.creature?heroes[u.hero].passive:'',action,
   u.sign?heritage(u.hero).name+' · '+heritage(u.hero).detail:'',
   incoming.map(e=>'Crit from '+replayNames(e.actor!)+' · '+points(e.amount!)+' damage').join('\n'),critTip(u.id),
   canSend?'Click to protect · 1 AP':undefined,
   o?.protect?'Protecting '+replayNames(o.protect):source?'Protected by '+replayNames(source.unit):undefined,
   cue?.tip,
   u.echo?(o?.echo?'Blending ':'')+cap(u.echo)+' echo':'',
   u.weapon?weaponTip(u.weapon):'',...effects.map(k=>conditionTip(u,k)),...u.perks.map(k=>perks[k]?.detail),
   shield?'Shield from '+run.seats[shield.from].name+' · '+shieldHelp(shield.heal,shield.reserve):'',
   !playing&&o&&f.surveyReport===u.id?'Plan revealed by the party’s survey.':'',
   canRead?'Click to scout · '+report.price:''].filter(Boolean).join('\n');
  return <button key={u.id} data-tip={text} data-habit={habitCard?habitCard.name:undefined} className="x-combatant" data-shield={canSend?'target':source?'protected':undefined} data-partner={link?.mate===u.seat||undefined} data-side={!ally?'foe':u.seat===seat?'own':'ally'} data-inspect={hovered?.id===u.id||undefined} aria-pressed={id===u.id}
    onFocus={()=>inspect(u.id)} onBlur={()=>inspect('')} onPointerEnter={()=>inspect(u.id)} onPointerLeave={()=>inspect('')} onClick={()=>mode==='protect'?canSend&&commit(shieldOrder(u)):ally?selectUnit(u):canRead?scout(u):undefined}>
   <Portrait id={nameOf(u)} number={numbered&&ally?u.seat+1:undefined} effects={shield||source?['shield',...effects]:effects}/><span><b>{ally&&owner.name!==heroes[owner.hero]?.name?owner.name:fieldNames[u.name]??u.name}</b>
    <strong aria-label={points(hp)+' of '+points(u.maxHp)+' HP'+(diff?' · '+(diff>0?'+':'')+diff+' HP':'')+(incoming.length?' · Crit':'')}>
     {points(hp)||'KO'}{!diff&&<small>/{points(u.maxHp)}</small>}
     <span className="x-life" aria-hidden="true"><span style={{width:100*hp/u.maxHp+'%'}}/></span>
     {!!diff&&<em className={diff>0?'plus':'minus'} data-crit={!!incoming.length||undefined} style={incoming.length&&diff<0?{color:'#ffd774'}:undefined}>{!playing&&uncertain?'~':''}{diff>0?'+':''}{diff}</em>}
    </strong>
    <small aria-label={action} data-brief={brief}>{u.weapon&&<span className="x-in-hand"><WeaponIcon weapon={u.weapon} size={14}/></span>}{known&&<Glyph e={known} size={15}/>} {o?.echo&&u.echo&&<Glyph e={u.echo} size={15}/>}{ally&&f.ready.includes(u.seat)&&'✓ '}<span className="x-order-name">{action.replace('Move + ','→ ')}</span></small>
    {shield&&<small className="plus">Shield +20{shield.heal?' · heal':''}</small>}{!!effects.length&&<small>{effects.map((k,i)=><span key={k} data-tip={conditionTip(u,k)}>{i?' · ':''}{cap(k)}</span>)}</small>}</span>
  </button>
 }
 const progress=f.seats.filter(s=>alive(b,s).length&&!run.seats[s].retired);
 const left=mine.filter(u=>!draft.some(o=>o.unit===u.id&&(o.action||o.guard||o.protect)));
 const field=tile&&terrain(tile).length?reaction(terrain(tile)):undefined;
 const ingredients=b.currents&&tile&&terrain(tile).length===2?terrain(tile):undefined;
 const fieldHint=ingredients&&field?' From floor 4, use '+cap(ingredients[0])+' or '+cap(ingredients[1])+' to spread '+field.name+'. Bend through it to carry both.':'';
 const next=tile&&nextField(tile);
 const rune=tile?.rune?runes[tile.rune]:undefined;
 const rings=b.rings&&chamber(b.form);
 // Teach a counter when the player inspects the affected fighter, before
 // they need to know which spell card to open. Never predict a secret aim.
 const inspectedCell=hovered&&ground.get(key(hovered));
 const learn=ready&&hovered&&hovered.seat>=0&&!plan.action&&!trial&&b.floor>=2&&(mode==='move'||mode==='idle')?
  hovered.status.burn?'Water or Cleanse stops Burn before it hurts.':
  inspectedCell?.rune==='ember'&&!terrain(inspectedCell).includes('water')?'Water cools the vent.':
  inspectedCell&&terrain(inspectedCell).includes('fire')&&!terrain(inspectedCell).includes('water')?'Add Water to turn Fire into Steam.':
  hovered.status.root?'Root stops movement. You can still cast.':
  hovered.status.blind?'Blind cuts reach by 2. Try an adjacent target.':undefined:undefined;
 const reading=hovered&&!peek&&!trial?.action&&readHabit(stage,hovered);
 const trail=visible?.events.find(e=>e.kind==='wake'&&e.actor===id)??visible?.events.find(e=>e.kind==='wake'&&
  (e.actor===hovered?.id||hover&&e.area?.some(h=>same(h,hover))));
 const surge=visible?.events.find(e=>e.kind==='surge'&&e.actor===id&&(trial?.action==='cast'||mode==='idle'||!!inspectPlan))??
  visible?.events.find(e=>e.kind==='surge'&&(hovered?.id===e.actor||!!hover&&e.area?.some(h=>same(h,hover))));
 const element=surge?.elements?.[0],effect=element&&matches[element];
 const continued=b.currents&&trail?.from&&b.tiles.some(t=>same(t,trail.from!)&&terrain(t).length===2);
 const paired=rings&&otherRing(b,hover);
 const pulse=visible?.events.find(e=>e.kind==='ring'&&(e.actors?.includes(id)||!!hover&&(same(e.to,hover)||!!e.from&&same(e.from,hover))));
 const linked=visible?.events.find(e=>e.kind==='ringCharge'&&e.target===id);
 const ringTip=rings?'Centre a spell on either gold ring. The other spreads '+cap(rings.element)+' and your spell’s element. Both sides can use it. Guard the far ring for an ally to gain 1 charge each.':'';
 const demonstration=b.floor===3&&b.round===1&&visible?.events.find(e=>e.kind==='ring'&&e.actors?.some(w=>exact.some(o=>o.unit===w)));
 const ringLabel=rings&&b.round===1?(demonstration?'Aim at one gold ring to reach the other':'Cast on a ring · '+rings.action):undefined;
 const relay=forecast?.events.find(e=>e.kind==='relay'&&e.actor===id);
 const extra=forecast?.events.find(e=>e.kind==='excess'&&e.actor===id)??forecast?.events.find(e=>e.kind==='excess'&&orders.some(o=>o.unit===e.actor));
 const penalty=run.endurance&&forecast?departureCost(run,b,f.strain??0,departureStrain(run,f.strain??0,b,forecast.events),forecast.events):0;
 const collected=forecast?.events.find(e=>e.kind==='pickup');
 const warning=f.warning?.round===stage.round?f.warning:undefined;
 const aboutShield=visible?.events.find(e=>e.kind==='protect'&&(e.actor===id||e.target===id||hovered?.id===e.target));
 const guidance=watch?'Watching '+run.seats[f.seats[0]].name:!unit?'Your team is still fighting':locked?'Waiting for allies':note||
  (mode==='protect'?(guarding?'Protect '+guarding.name+' · block '+points(protectBlock):'Protect · pick a blue ally or portrait'):
   trial?.aim?'Click to set '+(shown.spell?spells[shown.spell].name:'Strike'):
   collected&&collected.target===id?collected.text+' on landing':
   mode==='via'&&streams.length?'Twin marks · Bend here to carry a pair':
   mode==='via'?(cornerAlly?'Bend through a guard to borrow their element':'Pick a corner, then aim'):
   mode==='cast'&&lender?'Via '+lender.name+' · '+reaction([chosen.element,relaySchool(lender),...infusion]).name+' · pick a gold hex':
   mode==='cast'&&carried?'Carrying '+carried.name+' · choose where it lands':
   mode==='cast'&&cornerAlly&&recipe&&!via?'Relay via '+cornerAlly.u.name+' → '+recipe.name:
   mode==='cast'&&infused&&unit?.echo?'Blend · '+reaction([unit.echo,chosen.element]).name+' · aim at gold':
   mode==='cast'&&available?'Aim at a star · '+available.name+' · '+available.cue:
   mode==='cast'&&streams.length?'Twin marks · spread a pair forward':
   examples?'Aim at the rival or compare two plans':
   mode==='cast'?'Aim '+chosen!.name+' at a gold hex':mode==='strike'?(armament?'Strike · reach '+strikeReach(unit)+' · '+armament.detail:'Pick an adjacent rival'):
   mode==='scout'?(unread.length?'Pick a rival · '+report.price:'All rival plans visible'):mode==='move'?(unit.status.root?'Root · stay here and cast':ringLabel??(b.form==='crown'&&b.round===1?f.door.hint:echo?echo.prompt:
    !price&&b.floor>1?(b.reunion&&b.round===1?'Reunited · free Bend this turn':'Comet · first Bend is free'):b.form&&b.round===1?f.door.hint:'Teal dots show AP cost · move or choose a spell')):left.length&&mine.length>1?'Choose '+left[0].name+' or let them guard':plan.protect?'Protecting '+replayNames(plan.protect)+' · block '+points(protectBlock):plan.action||plan.guard?'Ready to resolve':automatic?'Guard on Ready':'No AP for Guard');
 const warn=forecast?.events.find(e=>(e.kind==='miss'||e.kind==='bounce')&&e.actor===id);
 const when=unit?cost(b,inspectPlan?.order??shown)+spent:0;
 function replayNames(k:string){return stage.units.find(u=>u.id===k)?.name??run.seats[Number(k.slice(1))]?.name??'Ally'}
 const rally=b.rally&&!b.rally.spent?b.rally:undefined;
 const savedBy=rally&&(rally.from==='reunion'?'Won separate fights':run.seats[rally.from]?.name);
 const useRally=rally&&visible?.events.find(e=>e.kind==='rally');
 const finished=playing&&previous;
 const credits=finished?relayCredit(stage,finished,replayNames,k=>run.seats[k]?.name??'Ally'):[];
 // Reveal a team play only when it involves the selected champion. Use
 // the same public volley as the board, including unresolved enemy orders.
 const earned=f.plays&&!watch&&unit?partnerPlay(f.plays,id):undefined;
 const pending=f.plays&&unit&&!watch&&!earned&&visible?partnerPlay(teamPlays(b,visible.events),id):undefined;
 const play=earned||pending;
 const teachPlay=f.plays&&!watch&&unit&&!play&&b.round===1&&b.floor===3;
 if(f.plays&&finished)for(const p of f.plays){
  if(p.round!==stage.round)continue;
  credits.unshift(p.play+' · '+replayNames(p.a)+' + '+replayNames(p.b)+' · no travel cost');
 }
 const cue=unit&&cueFor(unit);
 const guardingSeat=left.filter(u=>!issue(b,{...(draft.find(o=>o.unit===u.id)??{unit:u.id}),guard:true},f.spent[u.id]??0));
 const threat=forecast?.battle.units.find(u=>u.id===id&&!u.hp);
 const landingChanged=!!trial?.move&&plan.action&&!trial.action;
 const conflict=warn?.kind==='bounce'?forecast?.events.find(e=>e.kind==='bounce'&&e.actor!==id&&same(e.to,warn.to)):undefined;
 const caution=conflict?.actor?'Same hex as '+replayNames(conflict.actor):edit?.reason==='lead'?edit.name+' moves clear':warn?.text||(threat?unit.name+(uncertain?' may fall':' will fall')+' · change the plan':landingChanged?'Moving here clears your attack':undefined);
 const hazard=uncertain?(unread.length?'Unscouted rivals may move or attack':'Allies are still planning'):'All plans known';
 return <div ref={root} className="x-arena" data-hex-arena="" data-early={b.floor<3&&f.seats.length===1||undefined}>
  <div className="x-field">
   <Board battle={stage} inspect={hovered?.id} seat={seat} selected={id} orders={orders} revealed={revealed}
    corner={ready&&via&&!trial?via:undefined} matches={stars} streams={streams} options={options} mode={ready?mode:'idle'} hover={hover} onHover={h=>{look(h);if(h)say('')}} onPick={tap}
    forecast={visible} uncertain={uncertain} playback={playback} onEnd={end} onPhase={name=>{showPhase(name);onPhase(name)}} muted={muted} speed={speed} paused={paused} reset={reset} threats={threats} marks={marks} link={link} suggest={!!offer&&!partner&&!checkLink} skipRelay={!!b.pairs&&infused}/>
   <aside className="x-rail friends">{units.filter(u=>u.seat>=0).map(rail)}</aside>
   <aside className="x-rail foes">{units.filter(u=>u.seat<0).map(rail)}
    {!playing&&<button className="x-fit" onClick={()=>fit(reset+1)} data-tip="Wheel to zoom · drag to pan · Home to reset">Fit map</button>}</aside>
   {!playing&&<div className="x-float" aria-live="polite">
    {rally&&<span className="x-rally" tabIndex={0} data-rally={useRally?.target??'ready'} data-tip={savedBy+' · '+terms.Rally}>
     <RallyMark/>{useRally?.target?(uncertain?'~':'')+'Rally saves '+replayNames(useRally.target)+' · '+points(useRally.amount!)+' HP':rallyLabel}
    </span>}
    {play?<span tabIndex={0} data-team-play={play.play} data-banked={!!earned} className={earned?'plus':'x-draft'}
     data-tip={(earned?'Earned. ':hazard+'. ')+terms['Team play']+(run.relay?' Extra hits still cost fatigue.':'')}>
     {earned?'✓':uncertain?'~':'Planned'} {pending&&play.play==='Protect'&&aboutShield?null:play.play+' · '+replayNames(play.a===id?play.b:play.a)+' · '}No travel cost
    </span>:teachPlay?<span tabIndex={0} data-team-lesson="" data-tip={terms['Team play']}>Team play · <b>Strike + spell</b> on one rival saves 20 max HP each</span>:null}
    {dusk(b.round)>0&&<b className="minus">Dusk · −{points(dusk(b.round))} HP · half healing</b>}
    {example?<span data-shot-preview={sample} className="plus">{example.loss?'Step out of red → '+points(example.loss)+' damage':'Both shots stop'+(example.caught?' · keep '+cap(example.caught):'')}</span>:
     intercept?<span className="plus" data-counter-preview={intercept.enemy}>{intercept.elements.map(e=><Glyph key={e} e={e}/>)}<b>{intercept.mix}</b> · shots stop{intercept.caught?' · keep '+cap(intercept.caught):''}</span>:
     saved?<span className="plus" data-save-preview={saved.label}>{saved.elements.map(e=><Glyph key={e} e={e}/>)}<b>{saved.mix}</b> · {saved.detail}</span>:
     alternative?<span className="plus">Preview · {alternative.reason==='rest'?'Guard instead · save up to '+points(alternative.gain)+' max HP':alternative.reason==='protect'?alternative.name+' · prevent '+points(alternative.gain)+' HP loss':alternative.reason==='guardLink'?'Guard with '+alternative.name+' · +1 charge each':alternative.reason==='collision'?'Your path is clear':'+'+points(alternative.gain)+' damage'}</span>:caution?<span className="minus">{caution}</span>:extra?<span tabIndex={0} data-tip={'Only two direct hits count. Other shots still push and change the ground.'+(run.fatigue&&!run.linked?(run.relay?' Each extra attacker costs up to 10 max HP on departure. Up to 30 per floor.'+(run.seats[seat]?.travelMin?' Max HP stays at least 40.':''):' Extra hits lower max HP by 20 once per floor. Rest, camp or reunite after separate fights.'):run.endurance&&!run.linked?' Extra hits cost your room 20 HP on departure, up to '+points(maxStrain)+' per floor.':'')}>{replayNames(extra.actor!)} · {penalty?<b className="minus">{run.fatigue?'Up to ':''}−{points(penalty)} {run.fatigue?'max ':''}HP on departure · </b>:null}{replayNames(extra.target!)} gains Ward + charge. {!edit&&(enemy.some(v=>v.id!==extra.target)?'Switch targets':'Try Guard')}</span>:
     mode==='via'&&carried&&borrow?<span data-corner-mix={carried.name} tabIndex={0} data-tip={fieldDetail(carried.detail)}><Glyph e={chosen.element}/><Glyph e={borrow}/><b>{carried.name}</b> · borrow {cap(borrow)} here</span>:
     learn&&hovered?<span data-inspect-counter={hovered.id}><b>{fieldNames[hovered.name]??hovered.name}</b> · {learn}</span>:
     reading?<span data-rival-habit={reading.name}><b>{reading.name}</b> · {reading.tip}</span>:
     aboutShield?<span className="plus" data-protecting={aboutShield.target} data-tip={shieldTip}>{replayNames(aboutShield.actor!)} protects {replayNames(aboutShield.target!)} · {aboutShield.amount?'block '+points(aboutShield.amount):unread.length?'up to '+points(protectBlock):'no hit blocked'}</span>:
     effect&&surge&&element?<span className="x-match-label" style={tone(element)} data-match={effect.name} tabIndex={0} data-tip={replayNames(surge.actor!)+' · '+effect.detail}><Glyph e={element}/><b>{effect.name}</b> · {effect.cue}</span>:
     linked?<span className="plus" data-ring-linked="" data-tip={ringTip}>Guard link · +1 charge</span>:
     trail?.elements&&trail.area?<span data-trail={trail.text} tabIndex={0} data-carry={continued||undefined} data-tip={(continued?'Aim either element at this pair to spread it. Bend through it to carry it elsewhere.':'A spell on a different element sends the pair straight ahead. Bend to steer it.')+' No extra spell hit. '+fieldDetail(reaction(trail.elements).detail)}>{trail.elements.map(e=><Glyph key={e} e={e}/>)}<b>{continued?'Spread ':''}{trail.text}</b> · {trail.area.length} {trail.area.length===1?'hex':'hexes'} · {fieldCue(trail.elements).split(' · ')[0]}</span>:
     pulse?.elements?.length?<span tabIndex={0} data-ring-wave={pulse.text} data-tip={ringTip+' '+fieldDetail(reaction(pulse.elements).detail)}>Far ring {pulse.elements.map(e=><Glyph key={e} e={e}/>)}<b>{pulse.text}</b> · {b.form==='ford'&&pulse.text!=='Vortex'?'Push 1 · ':''}{fieldCue(pulse.elements).split(' · ')[0]}</span>:
     demonstration&&demonstration.elements&&!hover?<span tabIndex={0} data-tip={ringTip}>Rival’s shot → <b>{demonstration.text}</b> · {b.form==='ford'&&demonstration.text!=='Vortex'?'Push 1':fieldCue(demonstration.elements).split(' · ')[0]}</span>:
     warning&&!trial&&!hover&&!plan.action&&!plan.move&&mode==='move'?<span data-escape="" tabIndex={0} data-tip="Once per fight, a rival who wounds a champion to half HP or less reveals their next order. Move, intercept or Protect."><b>{replayNames(warning.fighter)} hurt</b> · {replayNames(warning.rival)}’s plan revealed</span>:
     compare&&(!shared||compare.score!==0)?<span tabIndex={0} data-tip={compare.detail} data-echo-compare=""><b>{compare.target}</b> Plain {compare.plain} · <strong className={compare.score<0?'minus':compare.score>0?'plus':''}>Blend {compare.blend}</strong></span>:
     drop&&find?<span data-tip={weaponTip(drop.weapon)}><WeaponIcon weapon={drop.weapon}/><b>{find.name} · +1 {cap(find.element)}</b> {drop.ineligible.includes(seat)?'Already owned':unit?.weapon?'Finish here to pack':'Finish here to equip'} · {find.detail}</span>:
     clash?<span tabIndex={0} data-tip={'Both shots stop. '+fieldDetail(reaction(clash.elements!).detail)}>{clash.elements!.map(e=><Glyph key={e} e={e}/>)}<b>{clash.text}</b> · shots stop</span>:
     relay?<span data-tip="The shot borrows the guard’s element. The guard gains Ward next turn."><Glyph e={relay.elements![0]}/>{b.units.find(u=>u.id===relay.target)?.name} · Ward{mix?' · '+mix.name:''}</span>:
     paired&&rune?<span tabIndex={0} data-tip={ringTip} data-ring-inspect=""><b style={{color:rune.color}}>{rune.name}</b> · {rune.detail} Guard here for a partner’s cast.</span>:
     rune?<span><b style={{color:rune.color}}>{rune.name}</b> {tile?.field?.includes('water')&&tile.rune==='ember'?'Cooled':rune.detail}{field?' · '+field.name+' '+tile?.ttl:''}</span>:
     shared?null:
     mix?<span data-tip={fieldDetail(mix.detail)}><b>{mix.name}</b> · {follow?.kind==='trail'?fieldCue(landing!.elements!).split(' · ')[0]:fieldCue(landing!.elements!)}{follow?.kind==='trail'&&<b data-follow={follow.effect}> · Next turn · spread with {follow.spell}</b>}</span>:
     follow&&follow.kind==='star'?<span tabIndex={0} data-follow={follow.effect} data-tip={'This cast leaves '+follow.name+'. Aim '+follow.spell+' here next turn to trigger '+follow.effect+'.'}><b>{follow.name}</b> · Next turn · {follow.spell} here for <b>{follow.effect}</b></span>:
     tile?.ground==='ice'?<span data-ice="" tabIndex={0} data-tip="Cross the ice in one step. The slide stops at a bank, a body or a cliff. Fire melts it."><b>Ice{tile.surfaceTurns?' · '+tile.surfaceTurns+(tile.surfaceTurns===1?' turn':' turns'):''}</b> · Slide to the edge{tile.field?.includes('light')?' · Heal 20 HP':tile.field?.includes('dark')?' · Lose 1 charge':tile.field?.includes('earth')?' · Block 10 spell damage':tile.field?.includes('air')?' · Move here to heal 10 HP':''}</span>:
     tile&&field?<span tabIndex={0} data-tip={fieldDetail(field.detail)+fieldHint}>{field.name}{tile.ttl?' · '+tile.ttl+(tile.ttl===1?' turn':' turns'):''}{next?' then '+next:''} · {fieldCue(terrain(tile),!!bill)}</span>:
     tile&&<span>{cap(tile.ground)} · height {tile.height}</span>}
    {forecast&&uncertain&&(orders.some(o=>o.move||o.aim)||forecast.events.some(e=>e.kind==='hit'))&&<span tabIndex={0} data-tip={hazard+' · striped health assumes unscouted rivals wait and teammates keep their plans.'} className="x-draft">~ {unread.length?'Estimate':'Team draft'}</span>}
   </div>}
  </div>
  {playing?<div className="x-play x-sequence"><button onClick={()=>freeze(!paused)} aria-pressed={paused}>{paused?'Resume turn':'Pause'}</button>
   <div><div className="x-cast-list">{units.filter(u=>u.seat>=0).map(actor=>{
    const o=orders.find(o=>o.unit===actor.id),fired=cueFor(actor);
    if(!o?.action&&!o?.guard&&!o?.move&&!fired?.trigger)return null;
    const label=o?.action||o?.guard||o?.protect||o?.move?caption(o):fired?.id==='owl'?'Scout':'Wait';
    const enhanced=previous?.find(e=>e.kind==='surge'&&e.actor===actor.id);
    const action=enhanced?.text??(orders.length<=4?label:o?.spell?spells[o.spell].name:o?.action==='strike'?'Strike':o?.guard||o?.action==='guard'?'Guard':o?.move?'Move':label);
    const crit=critTip(actor.id);
    return <span key={actor.id} tabIndex={0} data-tip={actor.name+' · '+label+(enhanced?' · '+enhanced.text:'')+(crit?'\n'+crit:'')+(fired?.trigger?'\n'+fired.trigger:'')}><Portrait id={nameOf(actor)} number={numbered?actor.seat+1:undefined}/>{o?.spell&&<Glyph e={spells[o.spell].element} size={19}/>}{action}{crit&&<sup style={{color:'#ffd774'}} data-crit="">Crit</sup>}{fired?.trigger&&<SignIcon id={fired.id} size={20}/>}</span>
   })}</div>
   {credits.length>0&&<b data-tip={credits.join('\n')}>{credits.slice(0,2).join('   ·   ')}{credits.length>2?'  +'+(credits.length-2):''}</b>}</div>
   </div>:!unit||watch?<div className="x-play x-aid">
    {support?<><div><b>{giveRally?<><RallyMark/>Shield + Rally</>:'Send a shield'}</b><small>{healingAid(run)?'Block 20 and heal 20 · once per path':'Block 20 this turn · once per room'}</small></div>
     {units.filter(u=>u.seat>=0).map(u=><button key={u.id} disabled={session.busy||!!b.aid?.some(a=>a.unit===u.id)} data-tip={run.seats[u.seat].name+' · '+u.name+' · '+points(u.hp)+' / '+points(u.maxHp)+' HP\n'+shieldHelp(healingAid(run),run.teamwork,giveRally)} onPointerEnter={()=>inspect(u.id)} onPointerLeave={()=>inspect('')} onClick={()=>{inspect('');session.send({op:'aid',round:b.round,door:f.door.id,target:u.id})}}>
       {u.weapon?<ArmedPreview size={Math.round(stature(u.hero).cell*.45)} still id={u.hero} weapon={u.weapon} facing={1}/>:<Face id={nameOf(u)} size={40} still/>}<span>{run.seats[u.seat].name}<small>{points(u.hp)} HP</small></span></button>)}</>:watch&&own?.sent?'Shield sent by '+run.seats[own.sent.by].name:guidance}
   </div>:
  <section className="x-dock">
   <div className="x-spread x-help"><div className="x-line">
    <strong>{unit.name}</strong>{cue&&<span className={unit.signUsed?'x-used':cue.trigger?'x-trigger':''} tabIndex={0} aria-label={cue.tip} data-tip={cue.tip}><SignIcon id={cue.id} size={23}/></span>}{unit.weapon&&<span className="x-grip" tabIndex={0} data-tip={weaponTip(unit.weapon)}><WeaponIcon weapon={unit.weapon} size={22}/>{cap(weapons[unit.weapon].element)} +1 reach</span>}<b className="x-ap" tabIndex={0} data-tip={automatic?'1 action point goes to Guard if you end the turn without attacking. Select a spell to spend it instead.':'Each fighter gets 4 action points per turn.'}>{Math.max(0,4-when)} / 4 AP</b>
    {mine.length>1&&mine.filter(u=>u!==unit).map(u=><button key={u.id} disabled={blocked} className="x-text" onClick={()=>selectUnit(u)}>Switch · {u.name}</button>)}
   </div>{bill&&!note?<span data-move-bill="" aria-live="polite" className="plus">{bill}</span>:showCounter?<button type="button" className="x-link-cue" data-countershot={showCounter.enemy}
    onPointerEnter={()=>checkCounter(showCounter)} onPointerLeave={()=>checkCounter(undefined)} onFocus={()=>checkCounter(showCounter)} onBlur={()=>checkCounter(undefined)}
    data-tip={chosen.name+' meets '+replayNames(showCounter.enemy)+'’s '+showCounter.incoming.name+'. Both shots stop.\n'+showCounter.mix+' · '+fieldDetail(reaction(showCounter.elements).detail)+'\n'+(uncertain?hazard+'. ':'')+'Click to aim. Undo before Ready.'}
    onClick={()=>{checkCounter(undefined);commit(showCounter.order)}}>
    <Glyph e={showCounter.incoming.element} size={18}/><b>Intercept</b><span>{showCounter.incoming.name}</span>
    <small>{replayNames(showCounter.defender)} · {uncertain?'~':''}{points(showCounter.before)||'KO'} → {points(showCounter.after)} HP</small>
   </button>:showSave?<button type="button" className="x-link-cue" data-counterplay={showSave.label}
    onPointerEnter={()=>inspectSave(showSave)} onPointerLeave={()=>inspectSave(undefined)} onFocus={()=>inspectSave(showSave)} onBlur={()=>inspectSave(undefined)}
    data-tip={chosen.name+' · '+showSave.detail+'\n'+(uncertain?hazard+'. ':'')+'Click to aim. Undo before Ready.'}
    onClick={()=>{inspectSave(undefined);commit(showSave.order)}}>
    {showSave.elements.map(e=><Glyph key={e} e={e} size={18}/>)}<b>{showSave.label}</b>
    <small>{replayNames(showSave.defender)} · {uncertain?'~':''}{points(showSave.before)||'KO'} → {points(showSave.after)} HP</small>
   </button>:showTrail?<button type="button" className="x-link-cue" data-trail-choice={showTrail.text}
    onPointerEnter={()=>checkTrail(showTrail)} onPointerLeave={()=>checkTrail(undefined)} onFocus={()=>checkTrail(showTrail)} onBlur={()=>checkTrail(undefined)}
    data-tip={(showTrail.repeat?'Aim either element at '+showTrail.text+' to spread it. ':'Aim at '+cap(showTrail.source)+' for a trail. ')+fieldDetail(reaction(showTrail.elements).detail)+' Click to plan. Undo before Ready.'}
    onClick={()=>{checkTrail(undefined);commit(showTrail.order)}}><Glyph e={chosen.element}/><Glyph e={showTrail.source}/><b>{showTrail.repeat?'Spread '+showTrail.text:showTrail.text+' trail'}</b><small>{fieldCue(showTrail.elements).split(' · ')[0]}</small></button>:
    edit?<button className="x-link-cue" type="button" data-replan={edit.reason}
     onPointerEnter={()=>inspectEdit(edit)} onPointerLeave={()=>inspectEdit(undefined)} onFocus={()=>inspectEdit(edit)} onBlur={()=>inspectEdit(undefined)}
     data-tip={edit.reason==='rest'?'Replace '+edit.name+' with Guard. Keep your move. The two strongest hits still land. This drops your attack and any field it would leave. Hidden moves may change the result. Undo before Ready.':edit.reason==='protect'?shieldTip+' Keeps your move and attack. Undo before Ready.':edit.reason==='guardLink'?'Move and Guard on the far ring for '+edit.name+'’s spell. Both gain 1 signature charge. Click to plan, Undo to restore.':(edit.reason==='collision'?'Step one hex to the side.':edit.reason==='lead'?'Aim where the rival lands.':'Only two direct hits count. Aim at another rival instead.')+' Same action, no extra AP. Click to change your plan. Undo before Ready.'}
     onClick={()=>{inspectEdit(undefined);commit(edit.order)}}>{edit.reason==='rest'?<>Guard instead<small>Save up to {points(edit.gain)} max HP</small></>:edit.reason==='protect'?<>Protect <b>{edit.name}</b> · 1 AP<small>Save {points(edit.gain)} HP</small></>:edit.reason==='guardLink'?<>Guard for <b>{edit.name}</b> · {cost(b,edit.order)} AP<small>+1 charge each</small></>:edit.reason==='collision'?'Sidestep':<>{edit.reason==='lead'?'Aim ahead ·':'Target'} <b>{edit.name}</b></>}{edit.reason!=='protect'&&edit.reason!=='rest'&&!!edit.gain&&<small>+{points(edit.gain)} damage</small>}</button>:link?<LinkCue link={link} friend={run.seats[link.mate].name} inspect={showLink} apply={offer?()=>{showLink(false);commit(offer.order)}:undefined}/>:<span data-tip={guidance===ringLabel?ringTip:undefined}><Keywords text={guidance}/></span>}
   <div className="x-line">{b.floor<3?<small>Rival plans visible</small>:<small tabIndex={0} data-tip={report.tip}>{exact.length} / {enemy.length} revealed</small>}
    <button className="x-text" disabled={blocked||!draft.length&&!undo.length} onClick={back} data-tip="Undo last order · Ctrl Z. Scouting is final.">Undo</button>
    <button className="x-text" disabled={blocked} onClick={()=>{stack([...undo,draft]);write(draft.filter(o=>o.unit!==id));resetTool('move')}}>Clear</button></div>
   </div>
   <div className="x-commands">
    <div className="x-minis">
     <button aria-pressed={mode==='move'} disabled={blocked} onClick={()=>resetTool('move')} data-tip={home&&moveTip(unit,home)}>Move <i>{destination?.cost??'1–2'}</i></button>
     <div className="x-brace">
      <button aria-pressed={!!plan.guard} data-auto={automatic||undefined} disabled={blocked||!plan.guard&&!plan.protect&&free<1} onClick={guard} data-tip={"G · Block 20 for yourself and 10 for neighbours. Resist pushes. Carry an element for a friend's Bend."+(partners.length?' P · Protect a distant ally instead.':'')}>Guard <i>1</i></button>
      {partners.length>0&&<button type="button" className="x-protect" aria-label={plan.protect?'Cancel Protect':'Protect an ally · 1 AP'} aria-pressed={mode==='protect'||!!plan.protect} disabled={blocked||!plan.protect&&(!canShield.length||!plan.guard&&free<1)}
       onClick={protect} data-tip={plan.protect?'Cancel Protect · '+replayNames(plan.protect):shieldTip}>
       <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 2 2 4v5c0 3 2 6 6 8 3-2 5-4 5-6M7 7h11m-4-4 4 4-4 4"/></svg></button>}
     </div>
     <button aria-pressed={mode==='strike'} disabled={blocked||!validStrike.length} onClick={()=>resetTool('strike')} data-tip={strikeTip}>{unit.weapon&&<WeaponIcon weapon={unit.weapon} size={21}/>}Strike <i>1</i></button>
     {b.floor>2&&<button aria-pressed={mode==='scout'} disabled={blocked||!unread.length||free<readCost} onClick={()=>resetTool('scout')} data-tip={report.tip}>Scout <i>{readCost||'Free'}</i></button>}
    </div>
    <div className="x-book"><Casting actor={unit} glints={idleGlints} match={available?.name} plan={plan} selected={spell} busy={blocked} infused={infused} cast={useSpell} blend={blend} canPay={canPay}/>
    {b.floor<3&&(!unit.sign||page.forms.length<3)&&<div className="x-lesson">
     {examples&&!trial&&!link?<div className="x-two-plans" role="group" aria-label="Compare the first shot">
      {(['stop','hit'] as const).map(k=>{
       const a=examples[k];
       return <button type="button" key={k} data-shot={k}
        onPointerEnter={()=>study(k)} onPointerLeave={()=>study(undefined)} onFocus={()=>study(k)} onBlur={()=>study(undefined)}
        onClick={()=>{study(undefined);commit(a.order)}}>
        <b>{k==='stop'?'Intercept':'Move + hit'}</b>
        <span>{k==='stop'?a.mix+' · safe':points(a.loss)+' damage'} · {cost(b,a.order)} AP</span></button>;
      })}</div>:link&&!clash?<><b>{spells[link.order.spell!].name} + {spells[link.other].name}</b><span>{offer?'Overlap the two spells. You can change your aim until Ready.':trial?'Click to set your aim. Both teams feel the field.':'Spells overlap on '+link.tiles.length+' '+(link.tiles.length===1?'hex':'hexes')+'. Both teams feel the field.'}</span></>:unit.echo&&!clash?<><b>{compare?compare.name:cap(unit.echo)+' echo'}</b><span><Keywords text={compare?compare.score<0?'A plain cast helps here. Check the health change.':compare.score>0?shown.echo?'Blend helps here. You can still change your aim.':'Blend helps here. Select Blend to switch.':compare.detail:infused&&chosen?reaction([unit.echo,chosen.element]).detail:'Aim first to compare. You can save the echo.'}/></span></>:clash?<><b>Intercept</b><span><Keywords text={forecast?.events.some(e=>e.kind==='echo'&&e.actor===id)?'Catch their element as an echo. Aim beside the rival to hit instead.':'Aim beside the rival to avoid the collision.'}/></span></>:b.floor===1?
      <><b>{plan.action?'Move → cast → impact':'Defeat the rival'}</b><span>{trial?.action?'Check the health change. Click to set your aim.':plan.action?'You can change your order until you end the turn.':b.round===1&&!plan.move?'Red shows where the spell will land. Pick a spell to aim.':'Everyone moves before spells land.'}</span></>:
      <><b>Bend · {price?'+1 AP':'Free'}</b><span>{b.find?'Finish on the glowing weapon to equip it. Bend a shot around cover.':'Bend around cover or pass through an element to borrow it.'}</span></>}
    </div>}</div>
    {canBend&&<div className="x-bend">
     <button aria-pressed={mode==='via'||!!via} disabled={blocked||!canPay(chosen.ap+price)} onClick={corner} data-tip="B · Turn a shot around cover. A guard lends their element. From floor 4, Bend through a pair with either element to carry both.">Bend <i>{price?'+1':'Free'}</i></button>
     {cornerAlly&&recipe&&!via&&<button data-tip={'Bend through '+cornerAlly.u.name+' to add '+cap(cornerAlly.e)+'. They gain Ward if the shot reaches them.\n'+recipe.name+' · '+recipe.detail} onClick={()=>{bend(at(cornerAlly.point));tool('cast');say('')}}><Glyph e={cornerAlly.e} size={16}/>Relay</button>}
    </div>}
    <button className="x-primary x-ready" data-hex-ready="" disabled={session.busy} onClick={submit}>{locked?'Undo ready':progress.length>1?'Ready':'End turn'}<small>{trial?'Preview only':progress.length>1?progress.filter(s=>f.ready.includes(s)).length+' / '+progress.length+' ready':left.length?guardingSeat.length===left.length?left.length===1?'Auto Guard':'Auto Guard ×'+left.length:guardingSeat.length?'1 Guard · 1 wait':'Wait':'Space'}</small></button>
   </div>
  </section>}
 </div>
}
