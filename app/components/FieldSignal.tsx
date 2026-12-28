import {useState} from 'react';
import {ingredients,combinationById,combinationFor,ELEMENT_ORDER,type CombinationDefinition} from '../../lib/element-rules';
import {basePlays,towerExtra,fieldAnswer,fieldCounter,fieldHint,towerRule} from '../../lib/tower-elements';
import {reactionFamily,REACTION_MOTIFS} from '../../lib/reaction-presentation-v44';
import {referenceMixtureTactics} from '../../lib/combat-reference';
import type {Element} from '../../lib/game';
import ElementIcon from './ElementIcon';
import {ink} from './CombatText';
import './field-signal.css';

// Pixel silhouettes are readable independently of the two ingredients' colours.
const shapes:Record<string,string>={
 steam:'M-24 9H24M-19 0H20M-13-9H11M-5-18H5',
 magma:'M-26 13H26M-20 5H-11V-4H-5V-13H5V-4H11V5H20M0-15V-24M-11-14H-17M12-14H18',
 quagmire:'M-24 12H23M-15 4H-6M6 4H15M0-22V4M-10-6H-6V-2H6V-6H10',
 arcstorm:'M3-20H12L3-6H15L-7 19L-2 3H-14ZM-20-13V-6M18 7V14',
 hailcurrent:'M0-21V19M-17-12L17 11M-17 11L17-12M-8-16L0-9L8-16M-8 15L0 8L8 15',
 sandblast:'M-23-11H6V-17H14V-8H6M-25 1H24M-14 12H16V18H6M-19-4H-15',
 solar_flare:'M-9-9H9V9H-9ZM0-23V-15M0 15V23M-22 0H-15M15 0H22M12-13L17-18M-12 13L-17 18M12 13L17 18M-12-13L-17-18',
 mirrorwater:'M-8-20H8V-13H16V-6H8V1H-8V-6H-16V-13H-8ZM-23 8H23M-12 16H12',
 crystal_prism:'M0-21L17-6L0 18L-17-6ZM-17-6H17M0-21V18',
 lightbend:'M-22 16H-8V4H6V-8H18M6-17H18V-4M-19-10H-6M-13-17V-4',
 backdraft:'M-22-5H11V-13H4M-18 5H-5V14H13V7H21V-4H14M-4-20H2',
 black_ice:'M-15-3H15V16H-15ZM-9-3V-15H9V-3M0 2V9',
 blightsoil:'M-23 13H23M0 12V-8H-16V1H-7M0 0H8V-7H16V-16H6V-9H0',
 shadowdraft:'M-22 0L-9-11H9L22 0L9 11H-9ZM-16 17L16-17',
 penumbra:'M-14-13H8V-7H15V7H8V13H-14V6H-20V-6H-14ZM0-13V13M20-15H26M20 15H26',
};
export function FieldRune({mix}:{mix:CombinationDefinition}){
 const path=shapes[mix.id]??REACTION_MOTIFS[reactionFamily(mix.mechanics)];
 return <g fill="none" strokeLinecap="square" strokeLinejoin="miter" data-field-rune={mix.id}>
  <path d="M-19-27H19V-22H26V-16H30V16H26V22H19V27H-19V22H-26V16H-30V-16H-26V-22H-19Z" fill="#132730" stroke={mix.color} strokeWidth="3"/>
  <path d={path} stroke={mix.color} strokeWidth="4"/>
 </g>;
}
function Seal({mix}:{mix:CombinationDefinition}){
 return <svg viewBox="-35 -32 70 64" aria-hidden="true" width="50" height="46"><FieldRune mix={mix}/></svg>;
}
export function MixSignal({field,before}:{field:string;before?:string}){
 const mix=combinationById(field),old=before&&before!==field&&combinationById(before);
 if(!mix||mix.elements.length<2)return null;
 return <span className="hx-field-signal" tabIndex={0} data-tip={fieldHint(field)}>
  {old&&<span className="hx-prior">{old.name} → </span>}
  <Seal mix={mix}/><b style={{color:mix.color}}>{mix.name}</b>
  <span>{ink(towerRule(field))}</span>
 </span>;
}

export function MixTable({initial}:{initial?:string}){
 const [base,setBase]=useState<readonly Element[]>(combinationById(initial==='ice'?'water':initial||'')?.elements??['fire','water']);
 const [hover,setHover]=useState<Element>();
 const [frost,setFrost]=useState(initial==='ice');
 const change=(e:Element)=>base.includes(e)?base.filter(x=>x!==e):[...base,e];
 const chosen=combinationFor(base),preview=hover?combinationFor(change(hover)):chosen;
 const answer=preview&&fieldAnswer(preview);
 const water=preview?.id==='water',frozen=water&&frost;
 const bonus=preview&&(preview.elements.length===1?towerRule(frozen?'ice':preview.id):towerExtra(preview.id));
 return <section className="hx-mix-table" aria-label="Try a mixture">
  <div className="hx-mix-tools">
   <strong>Mix elements</strong><span>Hover to try a change. Click to keep it.</span>
   <button type="button" onClick={()=>{setBase([]);setFrost(false);setHover(undefined)}}>Clear</button>
  </div>
  <div className="hx-mix-inputs" onPointerLeave={()=>setHover(undefined)}>
   {ELEMENT_ORDER.map(e=>{
    const checked=base.includes(e),next=combinationFor(change(e));
    return <button type="button" key={e} aria-pressed={checked} onPointerEnter={()=>setHover(e)}
      onFocus={()=>setHover(e)} onBlur={()=>setHover(undefined)} onClick={()=>{setBase(change(e));if(e==='water')setFrost(false);setHover(undefined)}}>
      <ElementIcon element={e} size={36}/>
      <strong>{checked?'✓ ':''}{e[0].toUpperCase()+e.slice(1)}</strong>
      <span>{checked?'Remove':next?.name}</span>
    </button>;
   })}
  </div>
  <div className="hx-mix-outcome" aria-live="polite">
   {preview?<><div className="hx-mix-title">{frozen?<ElementIcon element="water" advanced size={46}/>:<Seal mix={preview}/>}<div>
    <h3>{hover&&chosen&&<small>{chosen.name} → </small>}{frozen?'Ice':preview.name}</h3>
    {bonus&&<strong>{ink(bonus)}</strong>}
   </div>{water&&<button type="button" className="hx-frost-switch" onClick={()=>setFrost(v=>!v)}><ElementIcon element="water" advanced={!frozen} size={22}/>{frozen?'Show Flood':'Show Ice'}</button>}</div>
   {preview.elements.length>1&&<div className="hx-mix-parts" data-count={preview.elements.length}>
    {ingredients(preview.id).map(({element,label})=><div key={element}>
     <ElementIcon element={element} size={28}/><div><b>{ink(element[0].toUpperCase()+element.slice(1))}</b><span>{ink(label)}</span></div>
    </div>)}
   </div>}
   {preview.elements.length>1?<><p><b>Use</b><span>{ink(referenceMixtureTactics(preview).pressure)}</span></p>
    <p><b>Counter</b><span>{ink(fieldCounter(preview.id))}</span></p></>:<p><b>Use</b><span>{ink(frozen?'Fresh ice is safe. Slide to the far edge. Finish on your starting ice hex and lose 1 HP.':basePlays[preview.elements[0]])}</span></p>}
   {answer&&<div className="hx-mix-shift"><ElementIcon element={answer.element} size={25}/> Add {answer.element} → <b>{answer.mix.name}</b> · <span>{ink(towerRule(answer.mix.id))}</span></div>}
   </>:<span>Choose an element.</span>}
  </div>
 </section>;
}
