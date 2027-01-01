import type {Fighter,Order} from '../../lib/forge/model';
import type {Glints} from '../../lib/forge/field-plays';
import {spells} from '../../lib/forge/content';
import {chapters,signs} from '../../lib/forge/schools';
import {affinity,weapons} from '../../lib/forge/weapons';
import {reaction} from '../../lib/forge/reactions';
import {Glyph,Keywords,cap,description,spellTip,tone} from './Pieces';
import {echoCue} from './signCues';
import {SignIcon} from './SignIcon';

export function castingBook(u:Fighter|undefined,selected:string){
 const groups=chapters(u?.spells??[]);
 const page=groups.find(g=>g.element===spells[selected]?.element)??groups[0];
 return {groups,page,signature:u?.spells.find(k=>spells[k].signature)};
}

type Props={
 actor:Fighter;glints?:Glints;match?:string;plan:Order;selected:string;busy:boolean;infused:boolean;
 cast:(id:string)=>void;blend:()=>void;canPay:(ap:number)=>boolean;
};
export function Casting({actor:u,glints,match,plan,selected,busy,infused,cast,blend,canPay}:Props){
 const focus=selected||plan.spell||'';
 const {groups,page,signature}=castingBook(u,focus);
 const visible=u.sign?page.forms:u.spells;
 const mix=spells[focus]??spells[page.forms[0]],echo=u.echo,cue=echoCue(u);
 const combo=echo&&mix.element!==echo?reaction([echo,mix.element]):undefined;
 function card(k:string){
  const s=spells[k],charging=s.signature&&u.charge<3,bonus=!!affinity(u,s.element)&&!!s.range;
  const reach=Number(bonus)+(s.range&&u.sign==='lantern'&&!u.signUsed?2:0);
  const hint=glints?.[k];
  const tip=(hint?(hint.kind==='star'?hint.name+' available · aim at a star.':'Spread '+hint.name+' · aim at twin marks.')+'\n':'')+spellTip(reach?{...s,range:s.range+reach}:s)+(reach>1?'\nLantern · '+signs.lantern.detail:'')+(bonus?'\n'+weapons[u.weapon!].name+' · +1 reach':'');
  return <button key={k} className={'x-ability'+(s.signature?' x-finale':'')} style={tone(s.element)}
   data-hex-spell={k} data-glint={hint?.kind} aria-description={hint?(hint.kind==='star'?hint.name+' available':'Spread '+hint.name):undefined} data-match-ready={match&&k===focus?match:undefined} aria-pressed={k===focus} data-tip={tip+(s.signature?'\nSignature · R · Guard, hit or intercept to charge.':'')}
   disabled={busy||!canPay(s.ap)||charging} onClick={()=>cast(k)}>
   <span><Glyph e={s.element} size={22}/><b>{s.name}{!!reach&&<sup aria-label={'+'+reach+' reach'}> +{reach}</sup>}</b><i>{s.ap}</i></span>
   {charging?<small className="x-charge" aria-label={u.charge+' of 3 charge'}>{[0,1,2].map(n=><span key={n} className={n<u.charge?'full':''}/>)} Signature</small>:
     <small><Keywords text={description(s)} inline/></small>}
  </button>
 }
 return <>
  {u.sign&&groups.length>1&&<div className="x-schools" data-count={groups.length} role="group" aria-label="Elements">{groups.map(({element,forms},i)=>
   <button key={element} data-element={element} data-glint={element!==page.element?glints?.[forms[0]]?.kind:undefined} style={tone(element)}
    aria-pressed={element===page.element} aria-label={cap(element)+' · '+forms.length+' forms'}
    data-tip={(i+1)+' · '+cap(element)+'\n'+forms.map(k=>spells[k].name+' · '+description(spells[k])).join('\n')}
    disabled={busy} onClick={()=>cast(forms.find(k=>canPay(spells[k].ap))??forms[0])}>
    <Glyph e={element} size={24}/><span>{cap(element)}</span>
   </button>)}</div>}
  {visible.map(card)}
  {u.sign&&signature&&card(signature)}
  {echo&&cue&&<button className="x-weave" data-hex-blend="" style={tone(echo)}
   disabled={busy||!combo||!canPay(mix.ap)} aria-pressed={selected?infused:!!plan.echo} onClick={blend}
   data-tip={cue.tip+'\n'+(combo?combo.name+' · '+combo.detail:'Choose another element first.')}>
    <span><Glyph e={echo} size={21}/>Blend{cue.keep&&<SignIcon id="moth" size={18}/>}</span>
    <b>{combo?combo.name:'Switch element'}</b>
  </button>}
 </>
}
