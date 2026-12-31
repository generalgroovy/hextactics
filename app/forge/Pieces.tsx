import type {CSSProperties,ReactNode} from 'react';
import {useEffect,useRef,useState} from 'react';
import {weapons,weaponIds} from '../../lib/forge/weapons';
import {signs,signIds} from '../../lib/forge/schools';
import {SignIcon} from './SignIcon';
import {WeaponIcon} from './Weapon';
import ElementIcon from '../components/ElementIcon';
import ChampionFrames from '../components/ChampionFrames';
import CombatCreature from '../components/CombatCreatureV19';
import type {Element,Fighter,Spell} from '../../lib/forge/model';
import {elements} from '../../lib/forge/model';
import {reaction,statusTips} from '../../lib/forge/engine';
import {heroes,perks,spells} from '../../lib/forge/content';

export const colors={fire:'#ff9468',water:'#79d5ff',earth:'#eab16d',air:'#b5ed83',light:'#ffdf77',dark:'#dfabff'};
export function tone(element:Element):CSSProperties{return {'--accent':colors[element]} as CSSProperties}
export function Glyph({e,size=23}:{e:Element;size?:number}){
 return <ElementIcon element={e} size={size} label={e}/>;
}
export function Face({id,size=64,still=false}:{id:string;size?:number;still?:boolean}){
 return id.startsWith('creature-')?<CombatCreature creatureId={id} size={size} paused={still}/>:<ChampionFrames id={id} size={size} frame={still?0:undefined} paused={still}/>;
}
export function nameOf(u:Fighter){return u.creature??u.hero}
export const cap=(s:string)=>s[0].toUpperCase()+s.slice(1);
export function description(s:Spell){
 return [s.damage?s.damage+' hit':'',s.heal?'+'+s.heal+' HP':'',s.push?(s.push>0?'Push ':'Pull ')+Math.abs(s.push):'',s.effect?.replaceAll(' ',' · ')].filter(Boolean).join(' · ');
}
export function spellTip(s:Spell){
 return [s.name+' · '+cap(s.element)+' · '+s.ap+' AP',description(s),s.description,'Reach '+s.range+' · '+(s.radius?'Radius '+s.radius+' · weaker at the edge':'One hex')].filter(Boolean).join('\n');
}
export function Badges({list}:{list:Element[]}){
 return <span className="x-badges">{list.map(e=><span key={e} data-tip={cap(e)+' · '+reaction([e]).detail}><Glyph e={e}/></span>)}</span>
}
export function PowerList({list}:{list:string[]}){
 return <div className="x-powers">{list.map(p=><span key={p} tabIndex={0} data-tip={perks[p]?.detail}>{perks[p]?.name}</span>)}</div>
}
export function Modal({close,children,label}:{close:()=>void;children:ReactNode;label:string}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
 return <dialog className="x-modal" ref={ref} aria-label={label} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
  <section><header><h2>{label}</h2><button className="x-quiet" onClick={close}>Close</button></header>{children}</section>
 </dialog>;
}
export function Guide({close}:{close:()=>void}){
 const [page,set]=useState(0),[school,pick]=useState<Element>('fire');
 return <Modal close={close} label="Field guide">
  <div className="x-tabs">{['Turns','Elements','Spells','Effects','Weapons','Builds'].map((p,i)=><button key={p} aria-pressed={i===page} onClick={()=>set(i)}>{p}</button>)}</div>
  {page===0&&<div className="x-rules">
   {[
    ['Defeat every rival','Choose a move and a spell or Strike for each fighter. End turn when ready. Everyone moves first, then all shots launch together.'],
    ['4 AP each turn','Move 1–2 · Strike 1 · Guard 1 · Scout 1 · Spell 2–3 · Bend +1. Unspent points reset. A fighter without an attack guards if able.'],
    ['Watch the landing','Teal marks movement. Gold marks legal aim. The striped splash reaches beyond it. High ground adds range. Trees, walls and ridges interrupt sight.'],
    ['Read a rival','First two rooms show enemy plans. Later, spend an AP to share one exact plan. Without a report, the forecast assumes the rival waits.'],
    ['Intercept or combine','Cross flights at the same time to stop both shots. Land different elements on the same ground to transform it. A centred hit is strongest.'],
    ['Bend a shot','Select a damaging spell, Bend, then its corner and aim. Bend through a single field or guarding ally to carry their element. The guard gains Ward next turn.'],
    ['Take another path','Players can split into separate battles. Each player takes one prize. The party advances together. Conquer floor nine to win.'],
    ['Focus fire','The two strongest direct hits count on each target. A third hit gives the target Ward and one charge. Extra spells still shape the terrain and apply conditions.'],
    ['Split & regroup','In Crossings, clear the paths shown over two floors. Camps count. Extra routes reveal enemy plans next floor. Reuniting makes Bend free on your first turn.'],
    ['Send a shield','Clear your room, then watch a friend. Your group can shield one ally for 2 damage this turn.'],
    ['Marked ground','Finish on a spring for 2 HP, a beacon for charge, a slipway for Haste or a bulwark for Ward. Vents deal 2 unless cooled with water.'],
    ['Controls','1–4 elements · Q cycle forms · E blend · R signature · M move · G guard · B bend · S strike · Esc cancel · Ctrl Z undo · Space ready.']
   ].map(([n,t])=><article key={n}><strong>{n}</strong><p>{t}</p></article>)}
  </div>}
  {page===4&&<>
   <p>Finish a turn on a weapon to take it. Empty hands equip it immediately. Any unclaimed weapon goes to the teammate with the fewest weapons after a win.</p>
   <p>+1 affinity gives matching spells +1 reach. Guard lends the weapon’s element. Missing that element? Borrow its spell while equipped.</p>
   <div className="x-table">{weaponIds.map(k=>{
    const w=weapons[k];return <div key={k}><strong style={tone(w.element)}><WeaponIcon weapon={k} size={30}/>{w.name}</strong>
     <p><b>{cap(w.element)} · {spells[w.spell].name} · reach {w.reach}</b> · {w.detail}</p></div>
   })}</div>
   <p>Three different weapons give each equipped champion +2 starting HP. Use Weapons on the map to equip either champion. Trade with a friend who shared your last room or picked the same next path.</p>
  </>}
  {page===5&&<div className="x-table">
   <div><strong>Forms</strong><p>Choose an element, then a spell. New forms stay with the champion who learned them.</p></div>
   <div><strong>Echo</strong><p>Intercept a different element to catch it. Blend it into a later cast for free. You can hold one until the fight ends.</p></div>
   <div><strong>Keepsake</strong><p>Each champion has a favourite weapon. Equipping it lends a special form. Check the spellbook on the roster or map.</p></div>
   <div><strong>Signs</strong><p>Choose one for your party before a climb. You can change it on the map after resting at camp.</p></div>
   {signIds.map(id=><div key={id}><strong><SignIcon id={id} size={26}/>{signs[id].name}</strong><p>{signs[id].detail}</p></div>)}
  </div>}
  {(page===1||page===2)&&<div className="x-tabs">{elements.map(e=><button key={e} onClick={()=>pick(e)} aria-pressed={e===school}><Glyph e={e} size={19}/>{cap(e)}</button>)}</div>}
  {page===1&&<div className="x-table">{[school,...elements.filter(e=>e!==school)].map(e=>{
   const field=reaction(e===school?[e]:[school,e]);
   return <div key={e}><strong><Glyph e={e}/>{field.name}</strong><p>{field.detail}</p></div>
  })}</div>}
  {page===2&&<div className="x-table">{Object.values(spells).filter(s=>!s.signature&&s.element===school).map(s=><div key={s.id}><strong><Glyph e={school}/>{s.name}</strong><p>{description(s)} · {s.ap} AP · reach {s.range} · radius {s.radius}<br/>{s.description}</p></div>)}</div>}
  {page===3&&<div className="x-table">{Object.entries(statusTips).map(([k,d])=><div key={k}><strong>{cap(k)}</strong><p>{d}</p></div>)}<div><strong>Signature</strong><p>Charge three pips in combat, then use your champion’s special spell.</p></div><div><strong>Dusk</strong><p>From turn nine, healing is halved and everyone takes increasing damage.</p></div></div>}
 </Modal>
}
export function KitRow({ids}:{ids:string[]}){
 return <div className="x-kitrow">{ids.map(k=>{const s=spells[k];return <span key={k} tabIndex={0} data-tip={spellTip(s)} style={tone(s.element)}><Glyph e={s.element} size={19}/>{s.name}</span>})}</div>
}
export function HeroInfo({id}:{id:string}){
 const h=heroes[id];
 return <><div className="x-line"><Badges list={h.elements}/><span>{h.race} · {h.hp} HP</span></div><h2>{h.name}</h2><p>{h.passive}</p></>
}
