import {useMemo,useState} from 'react';
import {heroes,spells,perks,supportPerk} from '../../lib/forge/content';
import {stature} from '../../lib/forge/appearance';
import {Pack,Pending,Found} from './Pack';
import {WeaponIcon,ArmedPreview} from './Weapon';
import {weaponTip,weapons,keepsake,wielder} from '../../lib/forge/weapons';
import {doors,cache} from '../../lib/forge/world';
import {forms,runes} from '../../lib/forge/forms';
import {reunionGift,trailHealth} from '../../lib/forge/journey';
import {canLock,crossing,rendezvous,suggestions} from '../../lib/forge/crossing';
import type {Door} from '../../lib/forge/model';
import {StarChoice,ProfileBook} from './Traditions';
import {SignIcon} from './SignIcon';
import {signs,learned,repertoire,chapters} from '../../lib/forge/schools';
import {heritage} from '../../lib/forge/heritage';
import {canRetune,healingAid,frontOf,chart,facts,rewards,savedReward,liveSeats,type Seat} from '../../lib/forge/run';
import {Face,PowerList,KitRow,Badges,Glyph,Modal,description,spellTip,tone,Keywords,cap} from './Pieces';
import {loans} from './loadout';
import type {Session} from './session';

const laneName=['West','Centre','East'];
function Sketch({door}:{door:Door}){
 if(!door.form)return null;
 const form=forms[door.form],color=runes[form.rune].color;
 return <svg className="x-sketch" viewBox="0 0 58 38" role="img" aria-label={form.name}>
  {form.icon.map((row,y)=>row.split('').map((cell,x)=>cell==='0'?null:
   <path key={x+8*y} d="M4,0 7.5,2 7.5,6 4,8 .5,6 .5,2Z" transform={'translate('+(x*7.6+3.8*(y%2))+' '+(1+y*7)+')'} fill={cell==='2'?color:'#496777'}/>))}
 </svg>
}
function Banners({members}:{members:Seat[]}){
 return <span className="x-flags">{members.map(m=><span key={m.seat} title={m.name+(m.locked?' · Ready':'')} className={m.locked?'lit':''}><Face id={m.hero} size={33} still/>{m.locked&&<b>✓</b>}</span>)}</span>
}
export function Trail({session}:{session:Session}){
 const {run:r,seat}=session.view!,me=r.seats[seat],active=liveSeats(r),friends=active.length>1;
 const [give,pick]=useState(false),[pack,toggle]=useState<boolean|'bond'>(false),[bio,read]=useState(false),[stars,see]=useState(false);
 const camp=canRetune(r,me);
 const equipped=me.hands?.[me.hero],deal=r.deals?.find(d=>d.to===seat||d.from===seat);
 const bond=keepsake(me.hero),upgrade=me.sign&&me.weapons?.includes(bond.weapon)&&!wielder(me,bond.weapon)&&!me.kit.includes(bond.spell);
 const path=Array.from({length:9},(_,i)=>doors(r.seed,i+1,r.rules)),now=path[r.floor-1],choice=me.lane??(friends&&r.floor<9?-1:1);
 const {completed,extra}=chart(r);
 const leg=crossing(r);
 const open=me.paths.filter(l=>canLock(r,seat,l));
 const coverage=new Set(active.filter(s=>s.locked).map(s=>s.lane)).size;
 const reunited=choice>=0&&rendezvous(active.filter(s=>s.lane===choice||s===me));
 const combatKnown=r.floor===9||(r.scouts[choice]??[]).some(i=>i>0)&&now.find(d=>d.lane===choice)?.kind!=='camp';
 const availableClues=now.reduce((n,d)=>n+(me.paths.includes(d.lane)?3-(r.scouts[d.lane]?.length??0):0),0);
 const layout=useMemo(()=>r.trail?suggestions(r):undefined,[r]);
 const advised=layout?.[seat];
 const counts=now.map(d=>layout?.filter(l=>l===d.lane).length??0);
 const routePlan=now.filter(d=>counts[d.lane]).map(d=>laneName[d.lane]+' '+counts[d.lane]).join(' · ');
 const groupAt=(lane:number)=>active.filter(a=>a.lane===lane||a===me);
 const gift=r.trail&&r.floor>=3&&choice>=0?reunionGift(me,groupAt(choice)):undefined;
 const masked=(lane:number)=>r.floor!==9&&!(r.scouts[lane]??[]).some(i=>i>0);
 const knownCamp=(lane:number)=>!masked(lane)&&now.some(d=>d.lane===lane&&d.kind==='camp');
 const health=trailHealth(me,me.hero,reunited||knownCamp(choice));
 const weak=now.find(d=>{
  if(!r.scouts[d.lane]?.includes(1)||d.kind!=='elite')return false;
  const n=active.filter(s=>s.lane===d.lane).length;
  return n>0&&n<d.enemies.length&&(me.lane===d.lane||active.some(s=>!s.locked&&s.lane!==d.lane&&s.paths.includes(d.lane)&&canLock(r,s.seat,d.lane)));
 });
 const warning=weak?laneName[weak.lane]+' · '+active.filter(s=>s.lane===weak.lane).length+' vs '+weak.enemies.length+' rivals. Send backup.':'';
 const preview=gift&&!knownCamp(choice)?<span className="x-return" tabIndex={0} data-tip={'Rejoin '+gift.from.name+' from another path. Their weapon or first element gives you one echo. Bend for free on turn one.'}>
   <Glyph e={gift.element} size={19}/>{cap(gift.element)} echo · free Bend{r.endurance?' · full HP':''}{masked(choice)?' in combat':''}</span>:undefined;
 const hint=warning||preview||(new Set(active.map(a=>a.lane).filter(l=>l!==undefined)).size===3&&r.trail?'Three paths · shields also heal 2 HP.':'')||(!leg?'':leg.next?
  (leg.goal===5?'Clear three rooms now and two next, or the reverse.':
   leg.goal===4?'Two rooms per floor, or three now and reunite.':'Split now or next floor. Reunite for a free Bend.'):
  leg.remaining?'Choose '+leg.remaining+' more '+(leg.remaining===1?'path':'paths')+' on this floor.':'Covered. Join a friend or explore another door.');
 const nextClues=Math.max(0,new Set(active.flatMap(s=>s.lane===undefined?[]:[s.lane])).size-1);
 const x=(l:number)=>20+l*30,y=(f:number)=>94-(f-1)*11;
 const reserve=me.allies[0],support=perks[supportPerk(reserve||me.hero)];
 const busy=me.locked||session.busy;
 const others=active.filter(s=>s!==me&&!s.locked&&(s.lane!==undefined&&s.lane===me.lane||me.routes.length&&s.routes.at(-1)===me.routes.at(-1)));
 return <div className="x-route">
  <section className="x-map" aria-label="Nine floors">
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{path.flat().map(d=>d.paths.map(l=>{
    const current=d.floor===r.floor&&d.lane===choice,travelled=d.floor<r.floor&&me.routes[d.floor-1]===d.lane&&(d.floor===r.floor-1?choice:me.routes[d.floor])===l;
    return <line key={d.id+l} x1={x(d.lane)} y1={y(d.floor)} x2={x(l)} y2={y(d.floor+1)} vectorEffect="non-scaling-stroke" className={travelled?'walked':current?'next':''}/>
   }))}</svg>
   {path.flat().map(d=>{
    const here=d.floor===r.floor,visited=completed[d.floor-1]?.has(d.lane);
    const group=here?active.filter(s=>s.lane===d.lane):[];
    return <button key={d.id} aria-label={'Floor '+d.floor+' · '+laneName[d.lane]}
     data-tip={group.length?group.map(s=>s.name+(s.locked?' ✓':'')).join(' · '):undefined} className={'x-node '+(here?'now':visited?'visited':'')}
     style={{left:x(d.lane)+'%',top:y(d.floor)+'%'}} aria-pressed={here&&d.lane===choice}
     disabled={busy||!here||!me.paths.includes(d.lane)} onClick={()=>session.send({op:'pick',lane:d.lane})}>
     {here&&d.lane===choice?<Face id={me.hero} size={52} still/>:d.floor===9?'♛':visited?'✓':d.floor}
     {friends&&!!group.length&&<span className="x-headcount">{group.length}</span>}</button>
   })}
  </section>
  <section className="x-sheet x-routepanel">
   <div className="x-spread"><div>{friends&&!leg&&r.floor>1&&<small>{r.endurance?<span data-tip="Optional goal · finish with everyone standing in every fight. A fallen champion can still return next room.">{r.falls?'Free climb · '+r.falls+' down so far':'Free climb · no one down'}</span>:extra+' extra paths cleared'}</small>}<h2>{me.locked?'Waiting for friends':r.floor===9?'The summit':'Choose a path'}</h2></div>{friends&&<Banners members={active.filter(s=>s.lane===undefined)}/>}</div>
   {leg?<div className="x-route-goal" data-tip="Each door counts once. Camps count too. Gold means cleared or ready, teal means planned. Each extra path reveals a rival’s first move next floor.">
    <b>Floors {leg.start}–{leg.start+1}</b><span className="x-count" aria-label={leg.earned+leg.planned+' of '+leg.goal+' paths'}>{Array.from({length:leg.goal},(_,i)=><i key={i} className={i<leg.earned+coverage?'done':i<leg.earned+leg.planned?'planned':''}/>)}</span>
    <span>{leg.earned+leg.planned} / {leg.goal} rooms</span>
    {layout&&<small className="x-split" tabIndex={0} data-tip="Suggested player counts use revealed rivals and active picks. You can choose another route.">{'Suggested · '+routePlan}</small>}
    <p>{choice>=0&&!open.includes(choice)&&!me.locked?'Choose '+open.map(l=>laneName[l]).join(' or ')+' so the team can cross.':hint}</p>
   </div>:friends?<p>{warning||preview||(r.floor===9?'All paths lead to the summit.':r.floor===1?'Choose the same path to fight together.':nextClues?
    'Each fight next floor starts with '+nextClues+' rival '+(nextClues===1?'plan':'plans')+' revealed.':
    r.endurance&&r.floor>=3?'Camp, sit out a fight or reunite to heal.':r.floor===8?'Scout a side path for camp.':'Split for extra weapons and a rival’s plan next floor.')}</p>:r.floor===8?<p>Scout a side path for camp.</p>:null}
   <div className="x-doors">{now.map(d=>{
    const allowed=me.paths.includes(d.lane),scouts=r.scouts[d.lane]??[],group=active.filter(s=>s.lane===d.lane);
    const known=d.form&&scouts.includes(2)?forms[d.form]:undefined;
    const joins=rendezvous(groupAt(d.lane))&&allowed&&!knownCamp(d.lane),find=scouts.includes(2)?cache(r.seed,d):undefined;
    return <div key={d.id} className={'x-door '+(choice===d.lane?'chosen ':'')+(!allowed?'closed':'')}>
     <button className="x-pick" aria-pressed={choice===d.lane} disabled={!allowed||busy} onClick={()=>session.send({op:'pick',lane:d.lane})}>
      {known&&<Sketch door={d}/>}{find&&<span data-tip={weaponTip(find)} aria-label={weapons[find].name}><WeaponIcon weapon={find} size={29}/></span>}
      <span className="x-door-info"><b>{laneName[d.lane]}{advised===d.lane&&choice<0&&<em className="x-suggestion" data-tip="This route fits the group. You can still choose another.">For you</em>}{known?' · '+known.name:scouts.includes(0)?' · '+d.title:''}</b>
      <small><Keywords inline text={!allowed?'No path':!open.includes(d.lane)&&!me.locked?'Another path needed':scouts.length?facts(d).filter((_,i)=>(i||known)&&scouts.includes(i)).join(' · ')||'No more details':'Unexplored'}/></small></span>
      {friends&&!!group.length&&<span className="x-cluster"><Banners members={group}/><small>{!group.includes(me)&&allowed?(joins?'Reunite · ':'Join · '):''}{group.length<=3?group.map(m=>m.seat===seat?'You':m.name).join(' · '):group.filter(m=>m.locked).length+' of '+group.length+' ready'}{group.includes(me)&&joins?' · Reunited':''}</small></span>}
     </button>
     {allowed&&scouts.length<3&&me.clues>0&&<button className="x-scout" disabled={busy} onClick={()=>session.send({op:'scout',lane:d.lane})} data-tip={'Reveal one clue to everyone. '+availableClues+' left on your paths. Each champion can scout once per floor.'}>Scout · {Math.min(me.clues,availableClues)}</button>}
    </div>
   })}</div>
   <div className="x-line x-party">{equipped?<ArmedPreview id={me.hero} weapon={equipped} size={62} facing={1}/>:<Face id={me.hero} size={54}/>} {me.sign?<><button className="x-text x-bio-link" onClick={()=>read(true)} data-tip="Spells, traits and keepsake">
     <b>{heroes[me.hero].name}</b>{r.endurance&&r.floor>3&&<span className={health.hp<=health.max/2?'minus':'plus'}> {health.hp}/{health.max} HP</span>}<Badges list={chapters(learned(me.kit,r.floor)).map(g=>g.element)}/></button>
     {camp?<button className="x-retune" disabled={busy} onClick={()=>see(true)} data-tip="You rested at camp. Choose a new sign before entering."><SignIcon id={me.sign} size={24}/>Change sign</button>:<span tabIndex={0} data-tip={signs[me.sign].name+' · '+signs[me.sign].detail}><SignIcon id={me.sign} size={28}/></span>}
    </>:<div><b>{heroes[me.hero].name}</b><KitRow ids={r.floor<3?me.kit.slice(0,r.floor):me.kit}/></div>}
    {!!me.weapons?.length&&<button className="x-open-pack" disabled={busy} onClick={()=>toggle(true)} data-tip={equipped?weaponTip(equipped)+'\nEquip or trade before ready.':'Equip or trade before ready.'}>
     {equipped&&<WeaponIcon weapon={equipped} size={24}/>}Weapons · {me.weapons.length}{equipped&&me.weapons.length>=3&&<small className="plus">+2 HP</small>}</button>}
    {upgrade&&<button className="x-fav" disabled={busy} onClick={()=>toggle('bond')} data-tip={'Equip '+weapons[bond.weapon].name+' to borrow '+spells[bond.spell].name+'. Compare your current weapon before switching.'}>Borrow {spells[bond.spell].name}</button>}
    {reserve&&<button className="x-swap" disabled={busy} data-tip={'Swap with '+heroes[reserve].name+'\nFights beside you when alone. In a group, lends '+support.name+' · '+support.detail} onClick={()=>session.send({op:'switch'})}><Face id={reserve} size={40}/>Swap{r.endurance&&r.floor>3?' · '+trailHealth(me,reserve,reunited||knownCamp(choice)).hp+' HP':''}</button>}</div>
   <PowerList list={me.perks}/>
   {deal&&<Pending session={session} deal={deal}/>}
   {bio&&<ProfileBook hero={me.hero} list={me.kit} floor={r.floor} weapon={equipped} close={()=>read(false)}/>}
   {camp&&stars&&me.sign&&<Modal label="Camp · choose a sign" close={()=>see(false)}>
    <StarChoice value={me.sign} onChange={sign=>{session.send({op:'sign',sign});see(false)}}/>
   </Modal>}
   {pack&&<Pack session={session} initial={pack==='bond'?bond.weapon:undefined} close={()=>toggle(false)}/>}
   {r.offers.filter(o=>o.to===seat||o.from===seat).slice(0,1).map(o=><div key={o.from} className="x-line"><button disabled={busy} onClick={()=>session.send(o.from===seat?{op:'cancel'}:{op:'take',from:o.from,perk:o.perk})} data-tip={perks[o.perk].detail}>{o.from===seat?'Cancel gift':'Accept from '+r.seats[o.from].name} · {perks[o.perk].name}</button>{o.from!==seat&&<button disabled={busy} onClick={()=>session.send({op:'decline',from:o.from,perk:o.perk})}>Decline</button>}</div>)}
   <div className="x-line">{friends&&!!me.perks.length&&<button disabled={busy||!others.length} data-tip="Give a perk to someone on your route before you both lock in" onClick={()=>pick(true)}>Give perk</button>}
    <button className="x-primary" disabled={session.busy||!!deal||!me.locked&&!open.includes(choice)} data-hex-enter="" onClick={()=>session.send(me.locked?{op:'unlock'}:{op:'lock',lane:choice})}>{me.locked?'Undo ready':choice<0?'Pick a path':!open.includes(choice)?'Choose another path':(friends?'Ready':'Enter')+' · '+laneName[choice]+(reunited&&!preview&&!knownCamp(choice)?combatKnown?' · Free opening Bend':' · Reunite':'')}</button></div>
  </section>
  {give&&<Modal close={()=>pick(false)} label="Give one perk">{others.map(s=><div key={s.seat}><h3>{s.name}</h3><div className="x-tabs">{me.perks.filter(k=>!s.perks.includes(k)).map(k=><button key={k} data-tip={perks[k].detail} onClick={()=>{session.send({op:'offer',to:s.seat,perk:k});pick(false)}}>{perks[k].name}</button>)}</div></div>)}</Modal>}
 </div>
}
export function Payout({session,watch}:{session:Session;watch:(seat:number)=>void}){
 const {run:r,seat}=session.view!,s=r.seats[seat],picks=rewards(r,s);
 const saved=savedReward(r,s)?.floor,floor=saved??r.floor;
 const [swap,choose]=useState('');
 const p=picks.find(i=>i.id===swap);
 const pending=liveSeats(r).filter(m=>!m.claimed);
 const own=frontOf(r,seat);
 const rescue=r.fronts.flatMap(f=>f.game&&!f.game.winner?f.game.units
  .filter(u=>u.hp>0&&u.seat>=0&&!f.game!.aid?.some(a=>a.unit===u.id))
  .map(u=>({u,f})):[]).sort((a,b)=>a.u.hp-b.u.hp)[0];
 const equipped=s.hands?.[s.hero];
 const borrowed=loans(s.hero,s.kit,equipped,!!s.sign);
 const helpline=!saved&&own&&!own.sent&&r.fronts.some(f=>f.game&&!f.game.winner)?<div className="x-line x-rescue">
   {r.fronts.filter(f=>f.game&&!f.game.winner).map(f=><button key={f.door.id} onClick={()=>watch(f.seats[0])} data-tip="Watch this fight to pick anyone. Each cleared room can send one shield.">Watch {laneName[f.door.lane]}</button>)}
   {rescue&&<button className="x-primary" disabled={session.busy} data-tip={'Block up to 2 damage this turn for '+rescue.u.name+'. Once per cleared room.'+(healingAid(r)?' All three paths taken · also heal 2 HP.':'')} onClick={()=>session.send({op:'aid',round:rescue.f.game!.round,door:rescue.f.door.id,target:rescue.u.id})}>{healingAid(r)?'Shield + heal ':'Shield '}{rescue.u.name} · {rescue.u.hp} HP</button>}
  </div>:null;
 if(!saved&&s.claimed)return <section className="x-centre"><div className="x-sheet"><Face id={s.hero} size={108}/><h2>{s.claimed}</h2><p>Waiting for {pending.map(m=>m.name).join(', ')}</p><Banners members={pending}/>{helpline}</div></section>;
 return <div className="x-centre"><div className="x-sheet x-prizes">
  {saved?<b>Saved from floor {saved}</b>:<Found session={session}/>}
  <h2>{floor===2?'Recruit a companion':'Choose a reward'}</h2>
  {!saved&&r.endurance&&floor>=3&&<p>{!own?.game?'Camp · both champions fully healed':(own.strain?'Extra hits · −'+own.strain+' HP on departure. ':'')+'Wounds carry. Camp, rest a fighter or reunite to heal.'}</p>}
  {floor===2&&<p>Fights beside you when alone. Lends a perk in a group.</p>}
  <div className="x-cards">{picks.map(a=>{
   const hero=a.kind==='hero'&&heroes[a.value],spell=a.kind==='spell'&&spells[a.value];
   return <button disabled={session.busy} key={a.id} onClick={()=>spell&&!s.sign?choose(a.id):session.send({op:'prize',id:a.id,saved})} data-tip={spell?spellTip(spell):hero?heritage(hero.id).detail:undefined}>
    {hero?<><Face id={hero.id} size={128}/><Badges list={hero.elements}/></>:spell?<Glyph e={spell.element} size={58}/>:<span className={'x-gem gem-'+picks.indexOf(a)}/>}
    <small>{spell&&s.sign?cap(spell.element)+' spell':a.kind==='perk'?'Perk':a.kind==='hero'?hero&&hero.role:a.kind}</small><h3>{a.name}</h3>
    {hero?<><p>{stature(hero.id).label} {hero.race} · {hero.hp} HP<br/><Keywords text={hero.passive} inline/></p><KitRow ids={s.sign?repertoire(hero.id):hero.kit}/><p><b>With friends</b> <Keywords text={perks[supportPerk(hero.id)].detail} inline/></p></>:spell?<><p><Keywords inline text={description(spell)+' · '+spell.ap+' AP'}/></p><p><Keywords text={spell.description} inline/></p><b>{s.sign?borrowed.includes(spell.id)?'Keep after changing weapons':'Learn for '+heroes[s.hero].name:'Replace a spell'}</b></>:<p><Keywords text={a.detail} inline/></p>}
   </button>
  })}</div>
  <PowerList list={s.perks}/>{helpline}
  {p&&<Modal label={'Replace with '+p.name} close={()=>choose('')}><div className="x-grid-two">{s.kit.map((k,slot)=>{
   const sp=spells[k],keep=!s.kit.some((v,i)=>i!==slot&&spells[v].damage&&!spells[v].effect?.includes('wall'))&&(!spells[p.value].damage||spells[p.value].effect?.includes('wall'));
   return <button key={k} className="x-tech" style={tone(sp.element)} data-tip={keep?'Keep one attack':spellTip(sp)} disabled={keep||session.busy} onClick={()=>session.send({op:'prize',id:p.id,slot,saved})}><Glyph e={sp.element}/><span><b>{sp.name}</b><small>{description(sp)}</small></span></button>
  })}</div></Modal>}
 </div></div>
}
