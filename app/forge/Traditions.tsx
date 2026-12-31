import type {Sign} from '../../lib/forge/model';
import {heroes,spells} from '../../lib/forge/content';
import {learned,repertoire,signs,signIds} from '../../lib/forge/schools';
import {heritage} from '../../lib/forge/heritage';
import {keepsake,weapons} from '../../lib/forge/weapons';
import {description,Glyph,spellTip,tone,Modal} from './Pieces';
import {SignIcon} from './SignIcon';
import {WeaponIcon} from './Weapon';

export function StarChoice({value,onChange}:{value:Sign;onChange:(k:Sign)=>void}){
 return <div className="x-signs">
  <div role="group" aria-label="Choose a sign">{signIds.map(id=><button type="button" key={id} data-star={id}
   aria-pressed={id===value} data-tip={signs[id].detail} onClick={()=>onChange(id)}>
   <SignIcon id={id}/><b>{signs[id].name}</b>
  </button>)}</div>
  <div aria-live="polite">{signs[value].detail}</div>
 </div>
}

export function ProfileBook({hero,close,list}:{hero:string;close:()=>void;list?:string[]}){
 const h=heroes[hero],book=list??repertoire(hero),house=heritage(hero),bond=keepsake(hero);
 const first=learned(book,2);
 return <Modal label={h.name} close={close}>
  <div className="x-stack x-bio">
   <div><b>{h.race} · {house.name}</b> {house.detail}</div>
   <div><b>{h.role}</b> {h.passive}</div>
   <div className="x-grid-two">{[...book,h.signature].map(k=>{
    const s=spells[k],floor=k===book[0]?1:first.includes(k)?2:3;
    return <div key={k} className="x-tech" tabIndex={0} style={tone(s.element)} data-tip={spellTip(s)}>
     <Glyph e={s.element} size={29}/><span><b>{s.name}</b><small>{description(s)} · {s.ap} AP</small></span>
     {s.signature?<small>3 charge</small>:!list&&<small>Floor {floor}</small>}
    </div>
   })}</div>
   <div className="x-line" data-tip={spellTip(spells[bond.spell])} tabIndex={0}><WeaponIcon weapon={bond.weapon} size={46}/>
    <div><b>{weapons[bond.weapon].name}</b> · {book.includes(bond.spell)?'Already learned':'While equipped'} · {spells[bond.spell].name}
    <p>{spells[bond.spell].description}</p></div></div>
  </div>
 </Modal>
}
