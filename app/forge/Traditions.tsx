import type {Sign} from '../../lib/forge/model';
import {heroes,spells} from '../../lib/forge/content';
import {learned,repertoire,signs,signIds} from '../../lib/forge/schools';
import {heritage} from '../../lib/forge/heritage';
import {keepsake,weapons,type WeaponId} from '../../lib/forge/weapons';
import {description,Glyph,spellTip,tone,Modal,Keywords,wordTip} from './Pieces';
import {loans} from './loadout';
import {SignIcon,signColors} from './SignIcon';
import {WeaponIcon} from './Weapon';

export function StarChoice({value,onChange,suggested}:{value:Sign;onChange:(k:Sign)=>void;suggested?:Sign}){
 return <div className="x-stars" role="group" aria-label="Choose a sign">
  {signIds.map(id=><button type="button" key={id} data-star={id} style={{'--accent':signColors[id]} as React.CSSProperties}
    aria-pressed={id===value} onClick={()=>onChange(id)}>
   <SignIcon id={id} size={38}/>
   <span><b>{signs[id].name}{id===value?' ✓':''}{id===suggested&&<i>Suggested</i>}</b>
    <small><Keywords text={signs[id].detail} inline/></small></span>
  </button>)}
 </div>;
}

export function ChosenSign({value,choose}:{value:Sign;choose:()=>void}){
 return <div className="x-star-current" style={{'--accent':signColors[value]} as React.CSSProperties}>
  <SignIcon id={value} size={34}/>
  <div><b>{signs[value].name}</b> <span>· <Keywords text="Sign"/></span>
   <p><Keywords text={value==='comet'?'From floor 2, Bend one shot around obstacles for free each fight.':signs[value].detail}/></p></div>
  <button className="x-text" data-hex-signs="" onClick={choose}>Change →</button>
 </div>;
}

export function ProfileBook({hero,close,list,floor,weapon}:{
 hero:string;close:()=>void;list?:string[];floor?:number;weapon?:WeaponId;
}){
 const h=heroes[hero],book=list??repertoire(hero),house=heritage(hero),bond=keepsake(hero);
 const first=learned(book,2),open=learned(book,floor??1);
 const borrowed=loans(hero,open,weapon);
 const level=(key:string)=>key===book[0]?1:first.includes(key)?2:3;
 const show=[...new Set([...book].sort((a,b)=>level(a)-level(b)).concat(borrowed,h.signature))];
 return <Modal label={h.name} close={close}>
  <div className="x-stack x-bio">
   <div><b>{h.role}</b> <Keywords text={h.passive}/></div>
   <div><b>{h.race} · {house.name}</b> <Keywords text={house.detail}/></div>
   <div className="x-grid-two">{show.map(k=>{
    const base=spells[k],required=level(k),loan=borrowed.includes(k);
    const s=weapon&&weapons[weapon].element===base.element?{...base,range:base.range+1}:base;
    const label=loan&&weapon?weapons[weapon].name:!floor||floor<required?'Floor '+required:'';
    return <div key={k} className="x-tech" tabIndex={0} style={tone(s.element)} data-tip={spellTip(s)}>
     <Glyph e={s.element} size={28}/><span><b>{s.name} <i>{s.ap} AP</i></b><small><Keywords text={description(s)} inline/></small></span>
     {label&&<small>{label}</small>}
    </div>
   })}</div>
   <p><Keywords text="Signature"/> · <b>{spells[h.signature].name}</b> costs 3 <Keywords text="charge"/>. Gain one each turn you Guard, intercept or land a hit.</p>
   <div className="x-line x-bond"><WeaponIcon weapon={bond.weapon} size={46}/>
    <div><b tabIndex={0} data-tip={wordTip('Keepsake')}>Keepsake</b> · {weapons[bond.weapon].name} {book.includes(bond.spell)?'· You already know':'lends you'} <b tabIndex={0} data-tip={spellTip(spells[bond.spell])}>{spells[bond.spell].name}</b>
    <p>{spells[bond.spell].description}</p></div></div>
  </div>
 </Modal>
}
