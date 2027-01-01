import './paths.css';
import {prepareOpening} from './intent-preview';
import {prepareRoom} from './painting';
import {prepareActors,preparePortraits} from './stage-art';
import {useEffect,useMemo,useState} from 'react';
import {keepGift} from './session';
import {heroes,spells,perks,supportPerk,summitGifts,type SummitGift} from '../../lib/forge/content';
import {points} from '../../lib/forge/points';
import {stature} from '../../lib/forge/appearance';
import {Pack,Pending,Found} from './Pack';
import {WeaponIcon,ArmedPreview} from './Weapon';
import {weaponTip,weapons,keepsake,wielder} from '../../lib/forge/weapons';
import {doors,cache} from '../../lib/forge/world';
import {chamber} from '../../lib/forge/rings';
import {approach} from '../../lib/forge/encounters';
import {forms,runes} from '../../lib/forge/forms';
import {reaction} from '../../lib/forge/reactions';
import {trailHealth,wideHealth,strainFloor} from '../../lib/forge/travel-health';
import {terms} from './terms';
import {RallyMark,shieldHelp} from './Rally';
import {partnerPlay} from '../../lib/forge/team-plays';
import {bringsRally,comparePath,ownPath,finalSupport,reserveBonus,chosenEcho,echoChoices,swept,cleanSweep,entryHealth,foughtApart,partialRally,departureHealth,recovery,campAid} from '../../lib/forge/journey';
import {canLock,crossing,rendezvous,suggestions,routeAdvice,splitOptions,threePathBonus,splitBonus,routeOutlook} from '../../lib/forge/crossing';
import type {Door} from '../../lib/forge/model';
import {StarChoice,ProfileBook} from './Traditions';
import {SignIcon} from './SignIcon';
import {signs,learned,repertoire,chapters} from '../../lib/forge/schools';
import {heritage} from '../../lib/forge/heritage';
import {canCall,openingBattle,rescueTarget,scoutSteps,surveyGain,surveyed,sharedScouting,canRetune,healingAid,frontOf,chart,facts,rewards,savedReward,liveSeats,type Seat} from '../../lib/forge/run';
import {Face,PowerList,KitRow,Badges,Glyph,Modal,description,spellTip,tone,Keywords,cap} from './Pieces';
import {loans} from './loadout';
import type {Session} from './session';

const laneName=['West','Centre','East'];
function Signal({door}:{door:Door}){
 const camp=door.kind==='camp',elite=door.kind==='elite';
 return <svg className="x-signal" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label={camp?'Camp':elite?'Elite':'Rivals'} shapeRendering="crispEdges">
  {camp?<><path d="M8 3h3v3h2V3h3v3h-2v2h2v3h2v3h2v3h2v4H2v-4h2v-3h2v-3h2V8h2V6H8z"/><path fill="#142e37" d="M11 12h2v3h2v3h2v3H7v-3h2v-3h2z"/></>:
  <><path d="M21 3v5L11 18l2 2-2 2-4-4-3 3-2-2 3-3-3-3 2-2 3 3L17 3zm-4 3-7 8v1l8-8z"/>
   {elite&&<path d="M4 3h4l4 4-4 4-4-4zm11 10 2 2 3-3 2 2-3 3 3 3-2 2-3-3-2 2-2-2 2-2-2-2z"/>}</>}
 </svg>
}
function Sketch({door}:{door:Door}){
 if(!door.form)return null;
 const form=forms[door.form],color=runes[form.rune].color;
 return <svg className="x-sketch" viewBox="0 0 58 38" role="img" aria-label={form.name}>
  {form.icon.map((row,y)=>row.split('').map((cell,x)=>cell==='0'?null:
   <path key={x+8*y} d="M4,0 7.5,2 7.5,6 4,8 .5,6 .5,2Z" transform={'translate('+(x*7.6+3.8*(y%2))+' '+(1+y*7)+')'} fill={cell==='2'?color:'#496777'}/>))}
 </svg>
}
function Banners({members,proposed=[],mine}:{members:Seat[];proposed?:Seat[];mine?:number}){
 const all=[...members,...proposed];
 return <span className="x-flags">{all.map(m=>{
  const ghost=proposed.includes(m),state=ghost?'Suggested':m.locked?'Ready':'Picked';
  return <span key={m.seat} data-seat={m.seat} data-state={state} data-you={m.seat===mine||undefined} data-tip={m.name+' · '+state}
    aria-label={m.name+' · '+state} className={m.locked?'lit':''}><Face id={m.hero} size={33} still/>{m.locked&&<b>✓</b>}</span>
 })}</span>
}
export function Trail({session}:{session:Session}){
 const {run:r,seat}=session.view!,me=r.seats[seat],active=liveSeats(r),friends=active.length>1;
 const [give,pick]=useState(false),[pack,toggle]=useState<boolean|'bond'>(false),[bio,read]=useState(false),[stars,see]=useState(false);
 const camp=canRetune(r,me);
 const equipped=me.hands?.[me.hero],deal=r.deals?.find(d=>d.to===seat||d.from===seat);
 const bond=keepsake(me.hero),upgrade=me.sign&&me.weapons?.includes(bond.weapon)&&!wielder(me,bond.weapon)&&!me.kit.includes(bond.spell);
 const path=useMemo(()=>Array.from({length:9},(_,i)=>doors(r.seed,i+1,r.rules,!!r.tides)),[r.seed,r.rules,r.tides]),now=path[r.floor-1],choice=me.lane??(friends&&r.floor<9?-1:1);
 const teammates=active.filter(s=>s===me||r.floor===9||choice>=0&&s.lane===choice);
 // Readiness and live scouting updates do not change the battle.
 const teamKey=JSON.stringify(teammates.map(({seat,hero,allies,kit,sign,hands,weapons,perks,wounds,fatigue,routes,borrow})=>
  [seat,hero,allies,kit,sign,hands,weapons,perks,wounds,fatigue,routes.at(-1),borrow]));
 const arrivalBonus=splitBonus(r);
 // A party can spend time deciding at a fork. Keep the roster hot, then
 // queue only their chosen island. Scrubbing across rooms cancels the job.
 useEffect(()=>{
  preparePortraits();
  prepareActors(teammates.flatMap(s=>teammates.length===1?[s.hero,...s.allies]:[s.hero]));
  const door=now.find(d=>d.lane===choice);
  if(!door||door.kind==='camp'||!me.paths.includes(choice))return;
  // Start the terrain immediately on the first floor. Later picks are
  // debounced. Never wait for the art or hints before enabling Ready.
  let timer=0,preview=0,stop:ReturnType<typeof prepareOpening>;
  const start=()=>{
   const b=openingBattle(r,door,teammates);
   void prepareRoom(b,seat);
   preview=window.setTimeout(()=>{stop=prepareOpening(b)},115);
  };
  if(r.floor===1)start();
  else timer=window.setTimeout(start,65);
  return ()=>{clearTimeout(timer);clearTimeout(preview);stop?.()};
 },[r.seed,r.floor,choice,teamKey,r.rules,r.pairs,arrivalBonus]);
 const {completed,extra}=chart(r);
 const leg=crossing(r);
 const open=me.paths.filter(l=>canLock(r,seat,l));
 const coverage=new Set(active.filter(s=>s.locked).map(s=>s.lane)).size;
 const reunited=choice>=0&&rendezvous(active.filter(s=>s.lane===choice||s===me));
 const combatKnown=r.floor===9||(r.scouts[choice]??[]).some(i=>i>0)&&now.find(d=>d.lane===choice)?.kind!=='camp';
 const availableClues=now.reduce((n,d)=>n+(me.paths.includes(d.lane)?scoutSteps(r,d):0),0);
 // Suggestions are a local overlay. A proposal from a real player is
 // shared, and is still only a proposal. A hint never changes a pick.
 const [showPlan,revealPlan]=useState(false);
 const plan=useMemo(()=>r.trail?suggestions(r):undefined,[r]);
 const independent=!!r.teamPlays&&r.floor>=3&&r.floor<9;
 const showing=!independent||showPlan||!!r.proposal;
 const layout=showing?plan:undefined;
 const routes=useMemo(()=>splitOptions(r),[r]);
 const advised=layout?.[seat];
 const advice=useMemo(()=>routeAdvice(r,seat,plan),[r,seat,plan]);
 const {counts,here,fighters,reinforce}=advice;
 const unpicked=active.filter(s=>s.lane===undefined);
 const planned=!!layout&&friends&&unpicked.length>0&&r.floor<9;
 const focused=advice.scout??advice.survey;
 const [hover,point]=useState<number>();
 const routePlan=now.filter(d=>counts[d.lane]).map(d=>laneName[d.lane]+' '+counts[d.lane]).join(' · ');
 const groupAt=(lane:number)=>active.filter(a=>a.lane===lane||a===me||r.floor===9);
 const gift=r.trail&&r.floor>=3&&choice>=0?chosenEcho(r,me,groupAt(choice)):undefined;
 const supportHP=finalSupport(r,me);
 const pathTip=!!r.foresight&&(r.floor===7||ownPath(r,me));
 const extraHp=!supportHP&&gift&&reserveBonus(r,me,groupAt(choice)),shield=extraHp?' · +'+points(extraHp)+' HP':'';
 const reserveTip=extraHp?' Both recruits fought last floor. Each returning lead gets +'+points(extraHp)+' HP for this fight.':'';
 const echoes=gift?echoChoices(r,me,groupAt(choice)):[];
 const sweep=gift&&swept(r),clean=r.trail&&cleanSweep(r);
 const cleanGoal=r.craft&&r.trail&&now.length===3&&now.every(d=>r.scouts[d.lane]?.includes(1)&&d.kind!=='camp')&&active.length>=3;
 const sample=gift&&me.kit.map(k=>spells[k]).find(x=>x.element!==gift.element&&x.damage);
 const masked=(lane:number)=>r.floor!==9&&!(r.scouts[lane]??[]).some(i=>i>0);
 const knownCamp=(lane:number)=>!masked(lane)&&now.some(d=>d.lane===lane&&d.kind==='camp');
 const health=entryHealth(r,me,me.hero,groupAt(choice),knownCamp(choice));
 const rallyHere=(lane:number)=>lane>=0&&!knownCamp(lane)&&bringsRally(r,groupAt(lane));
 const rallyHint=choice>=0&&rallyHere(choice)?<span className="x-rally-cue" data-map-rally="" tabIndex={0} data-tip={'Reunited after two wins. '+terms.Rally}><RallyMark/>Rally</span>:null;
 const weak=now.find(d=>{
  if(!r.scouts[d.lane]?.includes(1)||d.kind!=='elite')return false;
  const n=fighters[d.lane];
  return n>0&&n<d.enemies.length;
 });
 const intel=sharedScouting(r),bonus=splitBonus(r),outlook=routeOutlook(r);
 const exhausted=r.fatigue&&active.some(s=>s.fatigue?.[s.hero]);
 const hasSplit=rendezvous(active);
 const returning=foughtApart(r,active);
 const rally=choice>=0&&foughtApart(r,groupAt(choice));
 const relay=r.relay&&r.floor>=3;
 const lasting=!!(r.partners&&r.fatigue);
 const recovering=lasting&&rally&&partialRally(r,groupAt(choice));
 const returnLabel=r.teamPlays?points(health.hp)+'/'+points(health.max)+' HP':!rally?'Camp aid':recovering&&health.missing?'Heal to '+points(health.max)+' HP':'Full HP';
 const recoveryTip=r.teamPlays?'Meeting again heals up to 20 HP. Two fighting paths also restore 10 max HP. Three fighting paths, a bench rest or camp restore all HP.':lasting?'Two fights heal wounds and restore up to '+points(recovery)+' max HP. Reunite all three fighting paths, swap out or camp to clear fatigue.':'Two fighting paths restore full HP on reunion.';
 const tired=lasting&&cleanGoal&&!routes&&active.length>=7&&!hasSplit?
   active.filter(s=>trailHealth(s,s.hero).hp<wideHealth):[];
 const together=layout&&counts.filter(Boolean).length===1,wide=!!(showing&&relay&&counts.filter(Boolean).length===3);
 const spare=advised!==undefined&&choice<0&&open.includes(advised);
 const canHelp=showing&&reinforce!==undefined&&open.includes(reinforce);
 const coveredByPlan=weak&&layout&&advice.projected[weak.lane]>=weak.enemies.length;
 const volunteer=showing&&advice.backup!==undefined?r.seats[advice.backup]:undefined;
 const warning=weak?laneName[weak.lane]+' · '+fighters[weak.lane]+' vs '+weak.enemies.length+' rivals. '+
  (canHelp?'You can reinforce.':volunteer?volunteer.name+' can reinforce.':coveredByPlan?'Send '+(weak.enemies.length-here[weak.lane])+' more.':'Regroup or change paths.'):'';
 const scoutsLeft=Math.min(me.clues,availableClues);
 const preview=gift&&!knownCamp(choice)?echoes.length>1?
  <span className="x-echo-picks" role="group" aria-label="Choose an echo for one cast">
   <b tabIndex={0} data-tip={(clean?'Three fights won without a knockout. All six elements are yours. ':sweep?'Three fights cleared. Borrow innate elements too. ':'')+'One cast. Free Bend on turn one. If a friend moves away, the first available echo takes their place.'+reserveTip}>{clean?'Clean sweep · ':sweep?'Three wins · ':''}Borrow</b>
   {echoes.map(({from,element,wild})=>{
    const a=me.kit.map(k=>spells[k]).find(x=>x.element!==element&&x.damage);
    const mix=a&&reaction([a.element,element]);
    return <button key={element} type="button" aria-label={'Borrow '+cap(element)+(wild?' from clean sweep':' from '+from.name)} aria-pressed={gift.element===element}
     disabled={me.locked||session.busy} data-echo-pick={element} onClick={()=>session.send({op:'borrow',element,lane:choice})}
     data-tip={(wild?'Clean sweep':from.name)+' · '+cap(element)+' for one cast'+(a&&mix?'\n'+a.name+' → '+mix.name+' · '+mix.detail:'')+'\nFree Bend on turn one.'}><Glyph e={element} size={19}/></button>;
   })}
   <span>{cap(gift.element)}{sample&&<> + {cap(sample.element)} → {reaction([sample.element,gift.element]).name}</>}{relay&&r.floor>3?' · '+returnLabel:' · Free Bend'}{shield}</span>{rallyHint}{masked(choice)?' in combat':''}
  </span>:
  <span className="x-return" tabIndex={0} data-tip={'Rejoin '+gift.from.name+'. Borrow their weapon or first element for one cast. Bend for free on turn one.'+reserveTip+(relay&&r.floor>3?(rally?' '+recoveryTip:' A returning camper restores '+points(campAid)+' HP.'):'')}>
   <Glyph e={gift.element} size={19}/>{cap(gift.element)} echo · free Bend{shield}{relay&&r.floor>3?' · '+returnLabel:r.endurance?' · '+points(health.hp)+'/'+points(health.max)+' HP':''}{rallyHint}{masked(choice)?' in combat':''}</span>:undefined;
 const sideSeen=[0,2].every(l=>r.scouts[l]?.includes(1));
 const allThree=leg&&!leg.next&&leg.goal-leg.earned===3;
 const backUp=r.rescues&&r.floor>=4;
 const status=leg?.start===8?
  preview||(showing&&allThree&&sideSeen&&leg.remaining&&now.some(d=>d.kind==='elite'&&counts[d.lane]>=3)?
   'Send one to camp and at least three to the elite.':outlook):
  bonus?'Three paths · +'+points(bonus)+' HP each. '+(backUp?'Defeat a rival to help another room.':'Shields also heal.'):showing&&allThree&&sideSeen&&active.length>=5&&now.some(d=>d.kind==='elite'&&d.enemies.length===3&&r.scouts[d.lane]?.includes(1))?
  (threePathBonus(r)?'All 3 paths · +'+points(threePathBonus(r))+' HP each. ':'')+'Send three to the elite.':outlook;
 const hint=warning||((clean||rallyHint||r.teamPlays)&&preview)||status||preview||(new Set(active.map(a=>a.lane).filter(l=>l!==undefined)).size===3&&r.trail?'Three paths · shields also heal 20 HP.':'')||(!leg?'':leg.next?
  (leg.goal===6?'Cover all three paths on both floors.':leg.goal===5?'Clear three rooms now and two next, or the reverse.':
   leg.goal===4?'Two rooms per floor, or three now and reunite.':'Split now or next floor. Reunite for a free Bend.'):
  leg.remaining?'Choose '+leg.remaining+' more '+(leg.remaining===1?'path':'paths')+' on this floor.':'Covered. Join a friend or explore another door.');
 // Before somebody picks, show the benefit of the proposed reunion
 // using only completed paths, health and the team's public choices.
 const reunionTeam=together&&advised!==undefined?active.filter(s=>(s.lane??advised)===advised):[];
 const regroup=relay&&spare&&together&&foughtApart(r,reunionTeam)&&!knownCamp(advised);
 const regroupHP=regroup?entryHealth(r,me,me.hero,reunionTeam).hp:0;
 const nextClues=Math.max(0,new Set(active.flatMap(s=>s.lane===undefined?[]:[s.lane])).size-1);
 const twoFights=relay&&now.filter(d=>r.scouts[d.lane]?.includes(1)&&d.kind!=='camp'&&active.some(s=>s.lane===d.lane)).length>=2;
 const freeHint=warning||preview||(knownCamp(choice)?'Camp · both champions rest.':
   regroup&&regroupHP>health.hp?<span data-recovery-preview="" tabIndex={0} data-tip={recoveryTip}>Reunite in a fight · <b className="plus">{points(health.hp)} → {points(regroupHP)} HP</b>{r.rescues&&r.floor>=4?' + Rally':''}</span>:
   clean?'Clean sweep · reunite to borrow any element.':
   tired.length?<span tabIndex={0} data-wide-rest="" data-tip={tired.map(s=>s.name+' · '+heroes[s.hero].name+' · '+points(trailHealth(s,s.hero).hp)+' HP').join('\n')+'\nSwap to a rested champion to compare three fights. You can still pick any open path.'}>{tired.length===1?tired[0].name+' · '+points(trailHealth(tired[0],tired[0].hero).hp)+' HP':tired.length+' below '+points(wideHealth)+' HP'} · Swap in a group to rest</span>:
   cleanGoal&&(!routes||wide)?'Win all three without a knockout → borrow any element.':returning?r.teamPlays&&partialRally(r,active)?'Reunite for 20 HP and up to 10 max HP.':lasting&&partialRally(r,active)?'Reunite to heal wounds and recover up to '+points(recovery)+' max HP.':'Reunite for full HP and a borrowed element.':
   relay&&hasSplit&&r.floor>3?'Regroup with campers for '+points(campAid)+' HP and a borrowed element.':
   hasSplit&&r.floor>=3?(r.endurance?'Reunite to heal and borrow an element.':'Reunite for a free Bend and an echo.'):
   r.floor===9?'All paths lead to the summit.':r.floor===1?'Choose the same path to fight together.':
   r.bonds&&wide?'Win all three to borrow more elements on reunion.':
   twoFights?'Defeat a rival to shield and heal the other team.':
   wide?'Three fights · more weapons and 2 opening plans next floor.':
   relay&&layout&&!together?r.teamPlays?'Win two fights. Meet next floor for healing and Rally.':lasting?'Win two fights. Regroup to heal and restore up to '+points(recovery)+' max HP.':'Win two fights, then reunite for full HP.':
   relay&&!nextClues&&(!exhausted||r.floor===3)?'Scout two fights. Win both and regroup to heal.':
   exhausted?'Scout Centre and a side fight to split, or swap to rest.':
   nextClues?'Each fight next floor starts with '+nextClues+' rival '+(nextClues===1?'plan':'plans')+' revealed.':
   r.fatigue&&r.floor>=3?(relay?'Spread shots. Each extra hit costs 10 max HP.':'Spread shots. A third hit costs 20 max HP next floor.'):
   r.endurance&&r.floor>=3?'Camp, sit out a fight or reunite to heal.':r.floor===8?'Scout a side path for camp.':'Split for extra weapons and a rival’s plan next floor.');
 // Reserve more height around the active fork. Neighbouring floors
 // stay visible, and past and future rooms no longer compete with it.
 const x=(l:number)=>20+l*30;
 const y=(f:number)=>50+(5-f)*10+Math.sign(r.floor-f)*4;
 const reserve=me.allies[0],support=perks[supportPerk(reserve||me.hero)];
 const swapHP=reserve&&r.endurance&&r.floor>3?entryHealth(r,me,reserve,groupAt(choice),knownCamp(choice)).hp:0;
 // A swap rests the leader only in a group. Alone, both still deploy.
 const restSwap=lasting&&swapHP>health.hp&&health.hp<wideHealth&&!regroup&&!knownCamp(choice)&&
  (choice>=0?groupAt(choice).length>1:active.some(s=>s!==me&&(s.lane===undefined||open.includes(s.lane))));
 const busy=me.locked||session.busy;
 const others=active.filter(s=>s!==me&&!s.locked&&(s.lane!==undefined&&s.lane===me.lane||me.routes.length&&s.routes.at(-1)===me.routes.at(-1)));
 const caller=(lane:number)=>active.find(s=>s.lane===lane&&s.calling);
 const pickPath=(lane:number)=>{
  const from=caller(lane);
  if(from&&choice!==lane&&open.includes(lane))session.send({op:'pick',lane,answer:from.seat});
  else session.send({op:'pick',lane});
 };
 const hoverLane=(lane:number)=>({
  onPointerEnter:()=>point(lane),onPointerLeave:()=>point(undefined),
  onFocus:()=>point(lane),onBlur:()=>point(undefined)
 });
 const ready=active.filter(s=>s.locked).length;
 const callButton=!me.locked&&(me.calling||canCall(r,me,choice))?
  <button type="button" className="x-call" data-call={choice} aria-pressed={!!me.calling} disabled={busy}
   data-tip="Ask one friend to join you here. The first arrival clears the call. You can still change paths."
   onClick={()=>session.send({op:'call',open:!me.calling,lane:choice})}>{me.calling?'Cancel call':'Ask for help'}</button>:null;
 const planButton=independent&&!r.proposal&&plan&&!me.locked?
  <button type="button" className="x-plan-toggle" data-show-plan="" aria-pressed={showPlan}
   data-tip={'Only you see this overlay. Faded portraits are suggestions. Solid portraits are real picks.\n'+routePlan}
   onClick={()=>revealPlan(!showPlan)}>{showPlan?'Hide plan':'Show plan'}</button>:null;
 const lane=hover!==undefined&&open.includes(hover)&&hover!==choice&&!me.locked?hover:undefined;
 const compare=lane===undefined||!r.teamPlays||r.floor<=3?undefined:comparePath(r,me,lane,knownCamp(lane));
 const foe=lane===undefined||!r.scouts[lane]?.includes(1)?undefined:now.find(d=>d.lane===lane);
 const arrival=compare&&lane!==undefined?<span data-arrival={lane}>
  {laneName[lane]} · {knownCamp(lane)?'Camp':foe?compare.fighters+' vs '+foe.enemies.length:'If you fight'} · <strong className={compare.hp<health.hp?'minus':'plus'}>{points(compare.hp)}/{points(compare.max)} HP</strong>{compare.rally?' + Rally':''}
 </span>:null;
 return <div className="x-route x-paths">
  <section className="x-map" aria-label="Nine floors">
   {path.map((_,i)=><span className="x-floor-index" aria-hidden key={i} data-now={i+1===r.floor||undefined} style={{top:y(i+1)+'%'}}>{i+1}</span>)}
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{path.flat().map(d=>d.paths.map(l=>{
    const current=d.floor===r.floor&&d.lane===(hover??choice),travelled=d.floor<r.floor&&me.routes[d.floor-1]===d.lane&&(d.floor===r.floor-1?choice:me.routes[d.floor])===l;
    return <line key={d.id+l} x1={x(d.lane)} y1={y(d.floor)} x2={x(l)} y2={y(d.floor+1)} vectorEffect="non-scaling-stroke" className={travelled?'walked':current?'next':''}/>
   }))}</svg>
   {path.flat().map(d=>{
    const here=d.floor===r.floor,visited=completed[d.floor-1]?.has(d.lane);
    const group=here?active.filter(s=>s.lane===d.lane):[];
    const scouted=here&&r.scouts[d.lane]?.includes(1);
    return <button key={d.id} aria-label={'Floor '+d.floor+' · '+laneName[d.lane]+(scouted?' · '+d.kind:'')}
     {...here?hoverLane(d.lane):{}} data-preview={here&&d.lane===hover||undefined} data-crown={d.floor===9||undefined}
     data-tip={here?laneName[d.lane]+(group.length?' · '+group.map(s=>s.name+(s.locked?' ✓':'')).join(' · '):''):undefined}
     className={'x-node '+(here?'now':visited?'visited':'')+(scouted?' seen '+d.kind:'')}
     style={{left:x(d.lane)+'%',top:y(d.floor)+'%'}} aria-pressed={here&&d.lane===choice}
     disabled={busy||!here||!me.paths.includes(d.lane)} onClick={()=>pickPath(d.lane)}>
     {here&&d.lane===choice?<Face id={me.hero} size={61} still/>:d.floor===9?<svg width="24" height="22" viewBox="0 0 24 22" fill="currentColor" role="img" aria-label="Summit"><path d="M2 5h2v2h2v2h2V7h2V4h1V2h2v2h1v3h2v2h2V7h2V5h2v4h-1v4h-1v2H4v-2H3V9H2zm2 12h16v3H4z"/></svg>:scouted?<Signal door={d}/>:here?'?':visited?'✓':null}
     {here&&d.floor<9&&<span className="x-lane-tab">{laneName[d.lane]}</span>}
     {friends&&!!group.length&&<span className="x-headcount">{group.length}</span>}</button>
   })}
  </section>
  <section className="x-sheet x-routepanel">
   <div className="x-spread"><div>{friends&&!leg&&r.floor>1&&<small>{r.endurance?<span data-tip="Optional goal · finish with everyone standing in every fight. A fallen champion can still return next room.">{r.falls?'Free climb · '+r.falls+' down so far':'Free climb · no one down'}</span>:extra+' extra paths cleared'}</small>}<h2>{me.locked?'Waiting for friends':r.floor===9?'The summit':'Choose a path'}</h2></div>{intel&&availableClues>0&&me.clues>0&&!me.locked&&<small className="x-clues" tabIndex={0} role="status" data-tip="Each champion can look once per floor. Names suggest who can scout. Anyone with a path can do it. Everyone sees the result.">
     {focused!==undefined?<><b>{advice.scout!==undefined?'Scout':'Survey'} {laneName[focused]}</b> · {scoutsLeft} left</>:scoutsLeft+(scoutsLeft===1?' scout left':' scouts left')}
    </small>}{friends&&(!planned&&unpicked.length?<Banners members={unpicked}/>:<span className="x-party-count" data-tip={active.map(s=>s.name+' · '+(s.locked?'Ready':s.lane!==undefined?laneName[s.lane]:'Choosing')).join('\n')}>{ready} / {active.length} ready</span>)}</div>
   {leg?<div className="x-route-goal" data-tip="Each door counts once. Camps count too. Gold means cleared or ready, teal means planned. Each extra path reveals a rival’s first move next floor.">
    <b>{leg.start===8?'Floor 8':'Floors '+leg.start+'–'+(leg.start+1)}</b><span className="x-count" aria-label={leg.earned+leg.planned+' of '+leg.goal+' paths'}>{Array.from({length:leg.goal},(_,i)=><i key={i} className={i<leg.earned+coverage?'done':i<leg.earned+leg.planned?'planned':''}/>)}</span>
    <span>{leg.earned+leg.planned} / {leg.goal} rooms</span>
    {callButton}{planButton}{!independent&&planned&&<small className="x-split" tabIndex={0} data-tip={'Suggested · '+routePlan+'\nA lone player brings their recruit. Everyone chooses their own room.'}>Faded · suggested</small>}
    <p role="status" data-danger={!!warning||undefined}>{choice>=0&&!open.includes(choice)&&!me.locked?'Choose '+open.map(l=>laneName[l]).join(' or ')+' so the team can cross.':arrival||hint}</p>
   </div>:friends?<div className="x-route-goal">
    {routes&&<div className="x-path-vote" role="group" aria-label="Suggest a split to the party">
     {([2,3] as const).map(n=><button key={n} data-spread={n} aria-pressed={showing&&wide===(n===3)} disabled={me.locked||session.busy}
      data-tip={(n===2?'Larger teams. '+recoveryTip:cleanGoal?'Win three fights to borrow innate elements.'+(lasting?' Regroup all three to clear fatigue.':'')+' Keep everyone standing to choose from all six.':r.bonds?'Win all three fights to borrow innate elements on reunion and reveal two opening plans.':'Smaller teams. Win all three for another weapon chance and two revealed plans next floor.')+' This changes advice for everyone. Each player still picks their own path.'}
      onClick={()=>{if(!showing||wide!==(n===3))session.send({op:'propose',paths:n})}}>{n===2?'2 fights':'3 · risky'}</button>)}
    </div>}
    {callButton}{planButton}{(!independent||r.proposal)&&layout&&r.floor<9&&(planned||together)&&<small className="x-split" tabIndex={0} data-tip={together?'Join a friend from the other path to borrow an element.':relay?'All chosen fights must be won. Defeat a rival to shield and heal a friend on another path.':'Optional split. Clear both fights to recover max HP on reunion.'}>{together?'Regroup · '+laneName[advised!]:'Faded · suggested'}</small>}<p role="status" data-danger={!!warning||undefined}>{routes&&r.proposal&&!warning&&!preview&&!twoFights&&<b>{r.seats[r.proposal.seat].name} · </b>}{arrival||freeHint}</p>
   </div>:r.floor===8?<p>Scout a side path for camp.</p>:null}
   <div className="x-doors">{now.map(d=>{
    const allowed=me.paths.includes(d.lane),scouts=r.scouts[d.lane]??[],group=active.filter(s=>s.lane===d.lane);
    const invited=caller(d.lane);
    const answering=invited&&!me.locked&&choice!==d.lane&&open.includes(d.lane);
    const proposed=planned?unpicked.filter(s=>layout?.[s.seat]===d.lane):[];
    const readyHere=group.filter(m=>m.locked).length;
    const reserveHere=group.length===1&&group[0].allies[0]&&group[0].allies[0]!==group[0].hero;
    const heads=group.length+proposed.length;
    const known=d.form&&scouts.includes(2)?forms[d.form]:undefined;
    const joins=rendezvous(groupAt(d.lane))&&allowed&&!knownCamp(d.lane),find=scouts.includes(2)||intel&&knownCamp(d.lane)?cache(r.seed,d):undefined;
    const offerRally=joins&&open.includes(d.lane)&&rallyHere(d.lane);
    const steps=scoutSteps(r,d),seen=scouts.includes(1),checked=surveyed(r,d.lane);
    const threat=seen?d.kind==='elite'?'Elite':d.kind==='camp'?'Camp':d.kind==='boss'?'Summit':'Rivals':'';
    const detail=!allowed?'No path':!open.includes(d.lane)&&!me.locked?'Another path needed':seen?
      (d.kind==='camp'?r.endurance?'Heal both · choose a reward':friends?'Reward · shield another room':'Rest · choose a reward':facts(d)[1].split(' · ').slice(1).join(' · ')):
      scouts.length?facts(d).filter((_,i)=>(i||known)&&scouts.includes(i)).join(' · ')||'No more details':'Unexplored';
    const survey=intel&&seen,gain=surveyGain(r,d);
    const follow=!!r.teamwork&&survey&&!gain&&d.kind!=='camp';
    const guide=focused===d.lane&&!me.locked;
    const scout=advice.scouts[d.lane];
    const suggestedScout=scout===undefined?undefined:r.seats[scout];
    const reading=suggestedScout?(guide?'You':suggestedScout.name):undefined;
    const matchup=seen&&d.kind!=='camp'&&friends&&heads>0&&r.floor>=3;
    // Show a real shortfall until a volunteer actually accepts.
    const estimate=!group.length&&proposed.length>0;
    const strength=estimate?advice.projected[d.lane]:fighters[d.lane];
    const support=canHelp&&d.lane===reinforce;
    const clue=gain?'+1 plan':follow?'Turn 2 plan':'Layout';
    const prompt=survey?'Survey':'Scout';
    const suggested=advised===d.lane&&choice!==d.lane&&!me.locked&&open.includes(d.lane);
    const help=survey?'Reveal the layout and any weapon.'+(gain?' See an extra opening move.':follow?' Your opening is known. See another enemy plan on turn 2.':' All opening moves are already known.'):intel?
      'Show everyone the rivals or camp. You can still pick any path.':'Reveal one clue to everyone. Each champion can scout once per floor.';
    const ring=r.rings&&known&&chamber(d.form);
    const stance=ring&&approach(r.seed,d);
    const hint=ring?(stance==='wings'?'Rivals on both flanks. ':stance==='guard'?'Rivals open in cover. ':d.floor===3?'One rival aims at a ring. ':'')+'Cast on a gold ring · '+ring.action+'.':'';
    const tip=seen?[checked?d.title+' · '+d.hint:'',hint,d.kind==='camp'?'Rest both champions. Change your sign next floor. If friends fight elsewhere, send one shield.':threat+' · '+detail,matchup?strength+' fighters'+(estimate?' if suggested picks hold':'')+' against '+d.enemies.length+' rivals. A lone player brings their recruit.':'',checked&&gain?'One extra opening plan revealed.':checked&&follow?'Turn 2 · one extra plan.':'',support?'Join this fight to help the outnumbered team.':''].filter(Boolean).join('\n'):undefined;
    return <div key={d.id} {...hoverLane(d.lane)} data-lane={d.lane} data-preview={hover===d.lane||undefined} data-short={weak===d||undefined} data-invited={answering||undefined} className={'x-door '+(choice===d.lane?'chosen ':'')+(!allowed?'closed ':'')+(suggested?'advised ':'')+(seen?'seen '+d.kind:'')}>
     <button className="x-pick" aria-pressed={choice===d.lane} disabled={!allowed||busy} data-rally-path={offerRally||undefined}
      data-tip={offerRally?[tip,'Regroup here for Rally'+(masked(d.lane)?' if this is a fight.':'.')+' '+terms.Rally].filter(Boolean).join('\n'):tip} onClick={()=>pickPath(d.lane)}>
      {known?<span className="x-ring-sketch" data-tip={hint||d.hint}><Sketch door={d}/></span>:seen?<Signal door={d}/>:null}{find&&<span data-tip={weaponTip(find)} aria-label={weapons[find].name}><WeaponIcon weapon={find} size={29}/></span>}
      <span className="x-door-info"><b>{laneName[d.lane]}{offerRally&&<RallyMark/>}{seen?<span className="x-risk"> · {threat}</span>:known?' · '+known.name:scouts.includes(0)?' · '+d.title:''}{answering?<em className="x-invite" data-answer={invited.seat}>Join {invited.name}</em>:suggested&&<em className="x-suggestion">{support?'Reinforce':advice.reason==='rejoin'?'Regroup':'For you'}</em>}{!answering&&checked&&(gain||follow)&&<em className="x-suggestion">{clue}</em>}</b>
      <small><Keywords inline text={detail}/></small></span>
      {friends&&heads>0&&<span className="x-cluster">
       <Banners members={group} proposed={proposed} mine={seat}/>
       <small>{matchup&&<span className="x-matchup" data-under={strength<d.enemies.length||undefined} data-pending={estimate||undefined} title={estimate?'With suggested picks':'Picked fighters'}>{estimate?'~':''}{strength} vs {d.enemies.length}</span>}{!group.length?proposed.length===1?
        (proposed[0]===me?'You':proposed[0].name)+(proposed[0].allies.length&&!knownCamp(d.lane)?' + recruit':''):
        proposed.includes(me)?'You + '+(proposed.length-1):proposed.length+' players':
        proposed.length?group.length+' picked':
        !group.includes(me)&&allowed&&open.includes(d.lane)?(joins?'Regroup':'Join')+(matchup?'':(joins?' with ':' ')+(group.length===1?group[0].name:group.length+' friends')):
        reserveHere&&!knownCamp(d.lane)?(matchup?'With recruit':'With '+heroes[group[0].allies[0]].name):
        !matchup&&group.length<3?group.map(m=>m.seat===seat?'You':m.name).join(' · '):readyHere+' / '+group.length+' ready'}</small>
      </span>}
     </button>
     {steps>0&&(allowed&&me.clues>0||reading)&&<button className="x-scout" data-scout-next={guide||undefined} data-scout-seat={scout}
      aria-label={prompt+' '+laneName[d.lane]} disabled={busy||!allowed||!me.clues} onClick={()=>session.send({op:'scout',lane:d.lane,seen:scouts.length})}
      data-tip={(reading?'Suggested · '+reading+'. ':'')+help}>
      {prompt}{intel?<small>{guide||!reading?survey?clue:'Who’s here?':'For '+reading}</small>:' · '+scoutsLeft}
     </button>}
    </div>
   })}</div>
   <div className="x-line x-party">{equipped?<ArmedPreview id={me.hero} weapon={equipped} size={62} facing={1}/>:<Face id={me.hero} size={54} still/>} {me.sign?<><button className="x-text x-bio-link" onClick={()=>read(true)} data-tip="Spells, traits and keepsake">
     <b>{heroes[me.hero].name}</b>{(bonus>0||supportHP>0&&!knownCamp(choice)||r.endurance&&r.floor>3)&&<span className={health.hp<=health.max/2?'minus':'plus'}> {points(health.hp)}/{points(health.max)} HP{health.missing>0&&<em className="x-fatigue" data-tip={lasting?recoveryTip:'Rest this fighter or reunite after two separate fights to recover max HP.'}> −{points(health.missing)} max</em>}</span>}<Badges list={chapters(learned(me.kit,r.floor)).map(g=>g.element)}/></button>
     {camp?<button className="x-retune" disabled={busy} onClick={()=>see(true)} data-tip="You rested at camp. Choose a new sign before entering."><SignIcon id={me.sign} size={24}/>Change sign</button>:<span tabIndex={0} data-tip={signs[me.sign].name+' · '+signs[me.sign].detail}><SignIcon id={me.sign} size={28}/></span>}
    </>:<div><b>{heroes[me.hero].name}</b><KitRow ids={r.floor<3?me.kit.slice(0,r.floor):me.kit}/></div>}
    {!!me.weapons?.length&&<button className="x-open-pack" disabled={busy} onClick={()=>toggle(true)} data-tip={(equipped?weaponTip(equipped)+'\n':'')+(pathTip?terms['Summit support']:'Equip or trade before ready.')}>
     {equipped&&<WeaponIcon weapon={equipped} size={24}/>}Weapons · {me.weapons.length}{equipped&&me.weapons.length>=3?<small className="plus" data-summit-support={supportHP||undefined}>{supportHP?'+40 HP':pathTip&&r.floor===7?friends?'Own path → +40 HP':'Next floor → +40 HP':'+20 HP'}</small>:pathTip&&me.weapons.length<3?<small>3 → +40 HP</small>:null}</button>}
    {upgrade&&<button className="x-fav" disabled={busy} onClick={()=>toggle('bond')} data-tip={'Equip '+weapons[bond.weapon].name+' to borrow '+spells[bond.spell].name+'. Compare your current weapon before switching.'}>Borrow {spells[bond.spell].name}</button>}
    {reserve&&<button className="x-swap" data-rest-swap={restSwap||undefined} disabled={busy} data-tip={(restSwap?'Fight with friends to rest '+heroes[me.hero].name+' for one room. ':'')+'Swap with '+heroes[reserve].name+(r.partners?'\nFights beside you when alone. Lends ':'\nFights beside you when alone. In a group, lends ')+support.name+' · '+support.detail} onClick={()=>session.send({op:'switch'})}><Face id={reserve} size={40}/>Swap{swapHP?' · '+points(swapHP)+' HP':''}</button>}</div>
   <PowerList list={me.perks}/>
   {deal&&<Pending session={session} deal={deal}/>}
   {bio&&<ProfileBook hero={me.hero} list={me.kit} floor={r.floor} weapon={equipped} close={()=>read(false)}/>}
   {camp&&stars&&me.sign&&<Modal label="Camp · choose a sign" close={()=>see(false)}>
    <StarChoice value={me.sign} onChange={sign=>{session.send({op:'sign',sign});see(false)}}/>
   </Modal>}
   {pack&&<Pack session={session} initial={pack==='bond'?bond.weapon:undefined} close={()=>toggle(false)}/>}
   {r.offers.filter(o=>o.to===seat||o.from===seat).slice(0,1).map(o=><div key={o.from} className="x-line"><button disabled={busy} onClick={()=>session.send(o.from===seat?{op:'cancel'}:{op:'take',from:o.from,perk:o.perk})} data-tip={perks[o.perk].detail}>{o.from===seat?'Cancel gift':'Accept from '+r.seats[o.from].name} · {perks[o.perk].name}</button>{o.from!==seat&&<button disabled={busy} onClick={()=>session.send({op:'decline',from:o.from,perk:o.perk})}>Decline</button>}</div>)}
   <div className="x-line">{friends&&!!me.perks.length&&<button disabled={busy||!others.length} data-tip="Give a perk to someone on your route before you both lock in" onClick={()=>pick(true)}>Give perk</button>}
    {canHelp&&!deal&&<button className="x-reinforce" data-reinforce={reinforce} disabled={busy}
     data-tip={'Move your pick to '+laneName[reinforce]+' and keep planning. No one else moves.'}
     onClick={()=>pickPath(reinforce)}>Reinforce {laneName[reinforce]}{fighters[reinforce]===here[reinforce]?' · '+here[reinforce]+' → '+(here[reinforce]+1):''}</button>}
    <button className="x-primary" disabled={session.busy||!!deal||!me.locked&&!open.includes(choice)&&!spare} data-hex-enter="" hidden={canHelp&&spare&&!deal} onClick={()=>session.send(me.locked?{op:'unlock'}:spare?{op:'pick',lane:advised}:{op:'lock',lane:choice})}>{me.locked?'Undo ready':spare?'Pick '+laneName[advised]:choice<0?'Pick a path':!open.includes(choice)?'Choose another path':(friends?'Ready':'Enter')+' · '+laneName[choice]+(reunited&&!preview&&!knownCamp(choice)?combatKnown?' · Free opening Bend':' · Reunite':'')}</button></div>
  </section>
  {give&&<Modal close={()=>pick(false)} label="Give one perk">{others.map(s=><div key={s.seat}><h3>{s.name}</h3><div className="x-tabs">{me.perks.filter(k=>!s.perks.includes(k)).map(k=><button key={k} data-tip={perks[k].detail} onClick={()=>{session.send({op:'offer',to:s.seat,perk:k});pick(false)}}>{perks[k].name}</button>)}</div></div>)}</Modal>}
 </div>
}
function Spirit({name}:{name:'Ohp Ah'|'Ohm Ah'|'Mah Mah'}){
 return <span className="x-spirit" role="img" aria-label={name} data-spirit={name}/>;
}
export function SummitPerk(){
 const [choice,select]=useState<SummitGift>(),[failed,fail]=useState(false);
 return <section className="x-legacy"><Spirit name="Mah Mah"/><div>
  <h3>Mah Mah</h3>
  <p>{choice?<><b>{perks[choice].name}</b> · offered after floor 1 next climb</>:failed?'Couldn’t save. Allow local storage to keep a gift.':'Reserve one perk for the first reward of your next climb.'}</p>
  <div className="x-line">{summitGifts.map(id=><button type="button" key={id} aria-pressed={choice===id} data-tip={perks[id].detail} onClick={()=>{if(keepGift(id))select(id);else fail(true)}}>{perks[id].name}</button>)}</div>
 </div></section>;
}
export function Payout({session,watch}:{session:Session;watch:(seat:number)=>void}){
 const {run:r,seat}=session.view!,s=r.seats[seat],picks=rewards(r,s);
 const saved=savedReward(r,s)?.floor,floor=saved??r.floor;
 const [swap,choose]=useState('');
 const p=picks.find(i=>i.id===swap);
 const pending=liveSeats(r).filter(m=>!m.claimed);
 const own=frontOf(r,seat);
 const rescue=useMemo(()=>own&&rescueTarget(r,own),[r,own]);
 const fighter=own?.game?.units.find(u=>u.seat===seat&&u.hero===s.hero);
 const earned=fighter&&partnerPlay(own?.plays,fighter.id);
 const leaving=!saved&&r.partners&&r.fatigue&&floor>=3&&own?.game?departureHealth(r,s,own.game,own.strain):undefined;
 const elite=(savedReward(r,s)??own?.door)?.kind==='elite';
 const equipped=s.hands?.[s.hero];
 const borrowed=loans(s.hero,s.kit,equipped,!!s.sign);
 const helpline=!saved&&own&&!own.sent&&r.fronts.some(f=>f.game&&!f.game.winner)?<div className="x-line x-rescue">
   {r.fronts.filter(f=>f.game&&!f.game.winner).map(f=><button key={f.door.id} onClick={()=>watch(f.seats[0])} data-tip="Watch this fight to pick anyone. Each cleared room can send one shield.">Watch {laneName[f.door.lane]}</button>)}
   {rescue&&<button className="x-primary" disabled={session.busy} data-tip={rescue.u.name+' · '+points(rescue.u.hp)+' HP. '+shieldHelp(healingAid(r),r.teamwork,rescue.rally)+(rescue.keep?' Protect them now to keep Rally.':'')+(rescue.saved?' Forecast with aid · '+points(rescue.saved)+' HP. Hidden orders may change this.':'')+' Once per path.'} onClick={()=>session.send({op:'aid',round:rescue.f.game!.round,door:rescue.f.door.id,target:rescue.u.id})}>{rescue.rally&&<RallyMark/>}{rescue.saved?'Save ':rescue.keep?'Keep Rally · ':healingAid(r)?'Shield + heal ':'Shield '}{rescue.u.name} · {laneName[rescue.f.door.lane]}</button>}
  </div>:null;
 if(!saved&&s.claimed)return <section className="x-centre"><div className="x-sheet"><Face id={s.hero} size={108}/><h2>{s.claimed}</h2><p>Waiting for {pending.map(m=>m.name).join(', ')}</p><Banners members={pending}/>{helpline}</div></section>;
 return <div className="x-centre"><div className="x-sheet x-prizes">
  {saved?<b>Saved from floor {saved}</b>:<Found session={session}/>}
  <h2>{picks[0]?.kind==='pass'?'Ready to leave':floor===2?'Recruit a companion':'Choose a reward'}</h2>
  {!saved&&r.endurance&&floor>=3&&<p>{!own?.game?'Camp · both champions fully healed':leaving?<span data-departure="" tabIndex={0} data-tip={own.plays?terms['Team play']+' '+terms.Fatigue:'Before your next pick. Swap leaders to rest, visit camp or meet friends from another fight.'}>{earned?<b className="plus" data-earned={earned.play}>{earned.play} · no travel cost · </b>:'Leaving · '}{points(leaving.hp)}/{points(leaving.max)} HP{leaving.missing>0?' · −'+points(leaving.missing)+' max from fatigue':''}</span>:r.fatigue?(own.strain?'Extra hits · −'+points(own.strain)+' max HP (minimum '+points(s.travelMin??strainFloor)+'). Swap or camp to recover.':'Max HP preserved. Rest or camp to recover.'):(own.strain?'Extra hits · −'+points(own.strain)+' HP on departure. ':'')+(r.relay?'Rest, camp or reunite after two fights for full HP.':'Wounds carry. Camp, rest a fighter or reunite to heal.')}</p>}
  {floor===2&&<p>{r.partners?'Your recruit fights beside you on a solo path. With friends, they lend a perk.':'Fights beside you when alone. Lends a perk in a group.'}</p>}
  <div className="x-cards">{picks.map((a,index)=>{
   const sage=elite?'Mah Mah':index===0?'Ohp Ah':index===picks.length-1?'Ohm Ah':'Both sages';
   const hero=a.kind==='hero'&&heroes[a.value],spell=a.kind==='spell'&&spells[a.value];
   return <button disabled={session.busy} key={a.id} onClick={()=>spell&&!s.sign?choose(a.id):session.send({op:'prize',id:a.id,saved})} data-tip={spell?spellTip(spell):hero?heritage(hero.id).detail:undefined}>
    {hero?<><Face id={hero.id} size={128}/><Badges list={hero.elements}/></>:spell?<Glyph e={spell.element} size={58}/>:<span className="x-offer">{sage==='Both sages'?<><Spirit name="Ohp Ah"/><Spirit name="Ohm Ah"/></>:<Spirit name={sage}/>}</span>}
    <small>{spell&&s.sign?cap(spell.element)+' spell':a.kind==='perk'?sage+' · '+(floor===1&&s.gift===a.value?'Reserved perk':'Perk'):a.kind==='hero'?hero&&hero.role:a.kind==='pass'?'Continue':a.kind}</small><h3>{a.name}</h3>
    {hero?<><p>{stature(hero.id).label} {hero.race} · {points(hero.hp)} HP<br/><Keywords text={hero.passive} inline/></p><KitRow ids={s.sign?repertoire(hero.id):hero.kit}/><p><b>{r.partners?'Lends you':'With friends'}</b> <Keywords text={perks[supportPerk(hero.id)].detail} inline/></p></>:spell?<><p><Keywords inline text={description(spell)+' · '+spell.ap+' AP'}/></p><p><Keywords text={spell.description} inline/></p><b>{s.sign?borrowed.includes(spell.id)?'Keep after changing weapons':'Learn for '+heroes[s.hero].name:'Replace a spell'}</b></>:<p><Keywords text={a.detail} inline/></p>}
   </button>
  })}</div>
  <PowerList list={s.perks}/>{helpline}
  {p&&<Modal label={'Replace with '+p.name} close={()=>choose('')}><div className="x-grid-two">{s.kit.map((k,slot)=>{
   const sp=spells[k],keep=!s.kit.some((v,i)=>i!==slot&&spells[v].damage&&!spells[v].effect?.includes('wall'))&&(!spells[p.value].damage||spells[p.value].effect?.includes('wall'));
   return <button key={k} className="x-tech" style={tone(sp.element)} data-tip={keep?'Keep one attack':spellTip(sp)} disabled={keep||session.busy} onClick={()=>session.send({op:'prize',id:p.id,slot,saved})}><Glyph e={sp.element}/><span><b>{sp.name}</b><small>{description(sp)}</small></span></button>
  })}</div></Modal>}
 </div></div>
}
