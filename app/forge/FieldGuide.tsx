import {useState,type ReactNode} from 'react';
import {heroes,perks,spells} from '../../lib/forge/content';
import {elements,type Element} from '../../lib/forge/model';
import {reaction,statusTips} from '../../lib/forge/reactions';
import {runes} from '../../lib/forge/forms';
import {baseCast,signIds,signs} from '../../lib/forge/schools';
import {matches} from '../../lib/forge/matches';
import {MatchCard} from './MatchCard';
import {weaponIds,weapons,keepsake} from '../../lib/forge/weapons';
import {heritage} from '../../lib/forge/heritage';
import {cap,description,fieldDetail,guideTerms,searchGuide,terms,wordTip} from './terms';
import {Glyph,Keywords,Modal,tone} from './Pieces';
import {SignIcon,signColors} from './SignIcon';
import {WeaponIcon} from './Weapon';

const topics=['First turn','Actions','Elements','Spells','Effects','Signs','Equipment','The climb','Controls'] as const;
type Page=typeof topics[number];
type Row=[name:string,detail:string,icon?:ReactNode];
function List({rows}:{rows:Row[]}){
 return <dl className="x-reference">{rows.map(([name,detail,icon])=>
  <div key={name+detail}><dt>{icon}{name}</dt><dd><Keywords text={detail}/></dd></div>)}</dl>;
}

const actionRows:Row[]=[
 ['Move · 1–2',guideTerms.Move],
 ['Spell · 2–3','Pick an element and spell, then aim at a gold hex. The striped area shows the splash. Aim where rivals will land.'],
 ['Strike · 1',terms.Strike],
 ['Damage roll',terms['Damage roll']],['Crit',terms.Crit],
 ['Guard · 1',terms.Guard],
 ['Protect · 1',terms.Protect],
 ['Bend · +1',terms.Bend],
 ['Scout · 1','From floor 3, reveal a rival’s move and aim for everyone. Owl scouts once per fight for free. Scouting is final.'],
];
const keys:Row[]=[
 ['Move / Guard / Protect','M / G / P'],['Strike / Bend','S / B'],['Element','Number keys 1–6'],['Next spell','Q'],
 ['Blend / Signature','E / R'],['Cancel aim','Esc'],['Undo','Ctrl + Z'],['Ready / Skip','Space'],
 ['Zoom / Pan','Mouse wheel / Drag'],['Fit map','Home'],['Find a term','/ or ?'],
];

function Start({open}:{open:(p:Page)=>void}){
 return <>
  <h3>Defeat the rival team</h3>
  <p>Each fighter gets 4 action points (<Keywords text="AP"/>) per turn. Try this plan.</p>
  <ol className="x-turn-demo">
   <li><span>1</span><div><b>Move</b><p>Pick a teal hex with one dot. Keep 3 points for your spell and Guard.</p></div><i>1 AP</i></li>
   <li><span>2</span><div><b>Cast</b><p>Choose your spell. Point at the rival to preview the hit. Click to aim.</p></div><i>2 AP</i></li>
   <li><span>3</span><div><b>Guard</b><p>Use your last point to block 20 damage. You can still attack.</p></div><i>1 AP</i></li>
  </ol>
  <p>Choose <b>End turn</b> when ready. Everyone moves first, then all shots fly together. Aim where your rival will be.</p>
  <button className="x-demo" onClick={()=>open('Elements')}>
   <span><Glyph e="water"/> + <Glyph e="fire"/> = Steam</span>
   <small>Opposing shots stop when they meet. Try mixing their elements →</small>
  </button>
 </>;
}

function Schools({selected,pick}:{selected:Element;pick:(e:Element)=>void}){
 return <div className="x-scholar" role="group" aria-label="Element">{elements.map(e=>
  <button key={e} onClick={()=>pick(e)} aria-pressed={e===selected} style={tone(e)}><Glyph e={e} size={22}/>{cap(e)}</button>)}</div>;
}

function Mixtures(){
 const [first,select]=useState<Element>('water');
 const [others,set]=useState<Element[]>(['fire']);
 const mix=reaction([first,...others]);
 return <>
  <p>Mix two elements on one hex. The <Keywords text="field"/> affects both teams.</p>
  <Schools selected={first} pick={e=>{select(e);set([])}}/>
  <div className="x-formula" aria-live="polite">
   <b>{[first,...others].map(e=><Glyph key={e} e={e} size={21}/>)} {mix.name}</b>
   <p><Keywords text={fieldDetail(mix.detail)}/></p>
  </div>
  <strong>Mix with {cap(first)}</strong>
  <div className="x-mixtures">{elements.filter(e=>e!==first).map(e=>{
   const checked=others.includes(e),pair=reaction([first,e]);
   return <button key={e} style={tone(e)} data-tip={pair.name+' · '+fieldDetail(pair.detail)} aria-pressed={checked}
    onClick={()=>set(checked?[]:[e])}>
    <Glyph e={e} size={22}/><span>{cap(e)}<small>{pair.name}</small></span><i>{checked?'✓':'+'}</i></button>;
  })}<small>Water and crystal count first. Fresh casts replace older effects. Centres beat edges.</small></div>
  {others.length?<p><b>Floor 4 · {mix.name}</b> · Land {cap(first)} or {cap(others[0])} on it to spread it ahead. Bend through it to carry it elsewhere.</p>:
   <p><b>Ground effects</b> last 3 turns in the centre. Each ring lasts one turn less. Dots show when the mix changes.</p>}
 </>;
}
function Book(){
 const [school,pick]=useState<Element>('water');
 const list=Object.values(spells).filter(s=>!s.signature&&s.element===school);
 return <>
  <Schools selected={school} pick={pick}/>
  <div className="x-school-list" style={tone(school)}>{list.map(s=>
   <article key={s.id}>
    <strong>{s.name}</strong><span><Keywords text={s.ap+' AP · Reach '+s.range+' · '+(s.radius?'Radius '+s.radius:'One hex')}/></span>
    <p><Keywords text={description(s)+' · '+s.description}/></p>
   </article>)}</div>
  <MatchCard element={school}/>
  <p>Floor 2 · Stars mark a match. Floor 4 · Twin marks let you spread a pair.</p>
 </>;
}
function Effects(){
 const [view,set]=useState('Fighters');
 const rows:Record<string,Row[]>={
  Fighters:[...Object.keys(statusTips).map((k):Row=>[cap(k),terms[cap(k)]]),['Cleanse',terms.Cleanse],['Dusk',terms.Dusk]],
  Ground:[
   ['Height','Cast downhill for +1 reach, uphill for −1. Tall ridges, trees and walls block sight. Fire clears trees.'],
   ['Ice','Slide to the far edge. Add Fire to melt it.'],
   ['Collision','Push into a wall, tree or map edge for 20 more damage. A blocked landing against another fighter costs 10.'],
   ['Trails','From floor 4, hit a different element to spread the pair up to 3 hexes ahead. Hit a pair with either element to spread it again. Ground only.'],
   ['Gold rings','Aim at one. Its partner spreads the room element and yours nearby. A stopped shot never arrives.'],
   ...Object.values(runes).map((r):Row=>[r.name,r.detail,<span key={r.name} className="x-rune-dot" style={{background:r.color}}/>]),
  ],
  Combos:[
   ['Intercept',terms.Intercept],['Echo',terms.Echo],['Blend',terms.Blend],
   ['Bend','Turn within 3 hexes. From floor 4, Bend Fire or Water through Steam to carry both. Works with every pair. A chosen echo takes priority.'],
   ['Relay',terms.Relay],
   ['Counterplay','Choose a spell. If it can save HP, point at the suggestion to compare plans. Intercept incoming shots, cool a vent with Water or put Earth under an ally for cover.'],
   ['Wounded','Once per room, a hit that leaves a friend at half HP or less reveals the attacker’s next order. Move, intercept or Protect.'],
   ['Guard link','Guard the far ring as a friend casts directly on its partner. Both gain 1 signature charge, once per turn.'],
   ['Focus fire','Only the two strongest direct hits count. A third gives the target Ward and charge. Aim elsewhere or Guard.'],
   ['Charge',terms.Charge],
  ]
 };
 return <>
  <div className="x-tabs">{Object.keys(rows).map(k=><button key={k} aria-pressed={view===k} onClick={()=>set(k)}>{k}</button>)}</div>
  <List rows={rows[view]}/>
 </>;
}

function Signs(){
 const [id,pick]=useState(signIds[0]);
 return <>
  <p>Each of your fighters gets the same sign bonus once per fight. Choose one before starting. You can change it after a camp.</p>
  <div className="x-guide-stars" role="group" aria-label="Inspect signs">{signIds.map(k=>
   <button key={k} style={{'--accent':signColors[k]} as React.CSSProperties} aria-pressed={k===id} onClick={()=>pick(k)}>
    <SignIcon id={k} size={34}/>{signs[k].name}</button>)}</div>
  <div aria-live="polite" className="x-formula"><b style={{color:signColors[id]}}>{signs[id].name}</b>
   <p><Keywords text={signs[id].detail}/></p></div>
 </>;
}
function Gear(){
 return <>
  <p>Finish on a weapon to take it. Empty hands equip it right away. After a win, an unclaimed weapon goes to a player in that room with the fewest weapons.</p>
  <List rows={weaponIds.map(k=>{
   const w=weapons[k];
   return [w.name,w.detail,<WeaponIcon key={k} weapon={k} size={27}/>];
  })}/>
  <p><b>While equipped</b> · +1 <Keywords text="reach"/> for matching spells. Missing the element? Borrow its basic spell. Your <Keywords text="keepsake"/> lends another spell.</p>
  <p>Collect 3 different weapons for +20 <Keywords text="HP"/> on each armed champion.</p>
 </>;
}
function Climb(){
 const [friends,set]=useState(false);
 const party:Row[]=[
  ['Invite','Choose With friends → Create invite. Pick a friend’s portrait to compare spells.'],
  ['Plan together','Take the same path. Choose a suggested pair to set your aim. Hover a friend’s portrait to check their cast.'],
  ['Reunite','Pick an echo from friends arriving by another path. Blend it into one spell. Win three fights on a floor to borrow their other affinities too.'],
  ['Scout a path','From floor 3, Scout shows everyone who’s there. A name suggests who can look. Survey reveals the terrain, weapon and one enemy plan, on turn 2 if turn 1 is known.'],
  ['Clean climb','Reach the summit without losing a champion in any fight, including companions. A knockout costs the distinction. You can still win the climb.'],
  ['Split up','Choose the same path to fight together. Each extra path reveals a rival’s plan next floor. Win every room to advance.'],
  ['Ask for help','With 6–8 players, pick a scouted fight on floors 3–8. Call one friend. The first volunteer joins without locking in.'],
  ['Reinforce','Show plan reveals suggested routes in large parties. Faded portraits show suggestions. Solid portraits show picks. A check means ready. Reinforce changes only your pick. A lone player brings their recruit.'],
  ['Crossings',terms.Crossings+' Go from one room to all three on floors 3–7 for +20 HP each. With 6–8 players, any three-way split on floors 4–7 grants +20 HP.'],
  ['Free climb','Choose any path. With 3+ players, wounds carry after floor 3. Rest a fighter or camp to heal.'],
  ['Free climb · 4+','From floor 3, fight in two rooms. Each team can shield and heal the other after its first knockout. Reunite for healing. With 4–5 players this heals all wounds. Returning campers restore 20 HP.'],
  ['Extra hits','Only the top two direct hits count. In Free climb on floors 3–8 with 3–5 players, each extra hit costs 20 HP on departure, up to 40.'],
  ['6–8 players','Both modes carry wounds from floors 3–8. Each fight costs 20 max HP. In Free climb, each extra attacker costs another 10 max HP, up to 30 per floor. Max HP stays at least 40.'],
  ['Team play',terms['Team play']],
  ['Recovery','In a large party, reuniting heals up to 20 HP. Meet after two fights to also regain 10 max HP. Meet after three fights, rest a fighter or visit camp for full health.'],
  ['Help','Each path sends one shield. Block 20 damage this turn. An unused shield grants Ward. With 4+ players from floor 4, defeat one rival to help another fight early and heal 20 HP too.'],
  ['Rally',terms.Rally+' From floor 4 with 4+ players, win separate fights and regroup, or receive a shield from a fighting team. Camp grants no Rally.'],
  ['Trade','Before you both ready up, share a path or have cleared the last room together. Open Weapons to offer a gift or swap.'],
  ['Regroup','Reunite for a free Bend and, from floor 3, a teammate’s echo. If you both fought with recruits on different paths, each lead gets +20 HP for this fight.'],
  ['Floor 7',terms['Summit support']],
  ['Missing friend','Open Party → Check connection. After a minute without a reply, cover their turn or save their prize. They can rejoin.'],
 ];
 const solo:Row[]=[
  ['Your goal','Win on floor 9. On the map, Scout a room for a clue, then choose a path. You get one clue per champion each floor.'],
  ['First fight','Start with one spell. Rival plans are visible for the first two floors.'],
  ['Floor 2','Learn two more spells and Bend. Specialists stay in one element. Recruit a companion after the fight.'],
  ['Floor 3 onward','Use your full spellbook. At 3 charge you can cast your signature. Scout in battle to see hidden plans.'],
  ['Rewards','When you take a path alone, both champions share earned perks. Learned spells stay with their champion.'],
  ['Camp','Take a reward without a fight. On the next map, you can change your sign.'],
  ['Floor 7',terms['Summit support']],
  ['Summit','Sentries fire at the sides on odd turns and the centre on even turns. Wet a vent or push a sentry off its post to silence it.'],
 ];
 return <>
  <div className="x-tabs"><button aria-pressed={!friends} onClick={()=>set(false)}>Nine floors</button><button aria-pressed={friends} onClick={()=>set(true)}>With friends</button></div>
  <List rows={friends?party:solo}/>
 </>;
}

function index():Row[]{
 const entries:Row[]=Object.entries({...terms,...guideTerms});
 return [
  ...entries.filter(([n])=>!elements.some(e=>matches[e].name===n)),
  ...elements.map((e):Row=>[matches[e].name,spells[baseCast[e]].name+' on '+matches[e].field+' · '+matches[e].detail,<Glyph key={e} e={e}/>]),
  ...actionRows.filter(([k])=>!wordTip(k.split(' · ')[0])&&!guideTerms[k.split(' · ')[0]]),
  ...Object.values(heroes).map((h):Row=>{
   const race=heritage(h.id),w=keepsake(h.id);
   return [h.name,h.race+' · '+h.passive+' '+race.detail+' '+weapons[w.weapon].name+' lends '+spells[w.spell].name+'.'];
  }),
  ...Object.values(spells).map((s):Row=>{
   const h=s.signature&&Object.values(heroes).find(h=>h.signature===s.id);
   return [s.name,(h?h.name+' · ':'')+description(s)+' · '+s.ap+' AP · Reach '+s.range+' · '+(s.radius?'Radius '+s.radius:'One hex'),<Glyph key={s.id} e={s.element}/>];
  }),
  ...weaponIds.map((id):Row=>[weapons[id].name,weapons[id].detail,<WeaponIcon key={id} weapon={id}/>]),
  ...signIds.map((id):Row=>[signs[id].name+' sign',signs[id].detail,<SignIcon key={id} id={id} size={22}/>]),
  ...Object.values(perks).map(p=>[p.name,p.detail] as Row),
 ];
}
function Lookup({text}:{text:string}){
 const [entries]=useState(index),[page,turn]=useState(0);
 const found=searchGuide(entries,text);
 const count=5;
 if(!found.length)return <p>No matches. Try an element, spell or champion name.</p>;
 return <>
  <List rows={found.slice(page*count,page*count+count)}/>
  {found.length>count&&<div className="x-spread">
   <button onClick={()=>turn(page-1)} disabled={!page}>Previous</button>
   <span>{1+page*count}–{Math.min((page+1)*count,found.length)} of {found.length}</span>
   <button onClick={()=>turn(page+1)} disabled={(page+1)*count>=found.length}>Next</button>
  </div>}
 </>;
}
export function Guide({close}:{close:()=>void}){
 const [topic,open]=useState<Page>('First turn'),[query,search]=useState('');
 const contents:Record<Page,ReactNode>={
  'First turn':<Start open={open}/>,
  Actions:<><p><Keywords text="4 AP"/> per fighter. You can move once and make one attack. Use spare AP for Guard or Protect.</p><List rows={actionRows}/><p>Without an attack, fighters Guard automatically if they have a point left.</p></>,
  Elements:<Mixtures/>,Spells:<Book/>,Effects:<Effects/>,Signs:<Signs/>,Equipment:<Gear/>,'The climb':<Climb/>,
  Controls:<div className="x-keys"><List rows={keys}/></div>,
 };
 return <Modal label="Field guide" close={close}>
  <div className="x-guide">
   <nav aria-label="Field guide">
    <input type="search" data-find="" aria-label="Search field guide" value={query} placeholder="Find a term…  /" onChange={e=>search(e.target.value)}/>
    {topics.map(t=><button key={t} aria-pressed={!query.trim()&&topic===t} onClick={()=>{search('');open(t)}}>{t}</button>)}
   </nav>
   <section aria-label={query.trim()?'Search results':topic}>{query.trim()?<Lookup key={query} text={query}/>:contents[topic]}</section>
  </div>
 </Modal>;
}
