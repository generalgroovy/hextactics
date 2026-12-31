import {useState} from 'react';
import {heroes,spells} from '../../lib/forge/content';
import {stature} from '../../lib/forge/appearance';
import {together,liveSeats,type Deal,type Seat} from '../../lib/forge/run';
import {weapons,stockBonus,carrying,wielder,weaponTip,keepsake,type WeaponId} from '../../lib/forge/weapons';
import {WeaponIcon,ArmedPreview} from './Weapon';
import {Modal,Glyph,cap,tone,spellTip} from './Pieces';
import type {Session} from './session';

export function ArmName({id}:{id:WeaponId}){
 const w=weapons[id];
 return <span className="x-arm-name" data-tip={weaponTip(id)} style={tone(w.element)}><WeaponIcon weapon={id}/>{w.name}</span>
}
export function Found({session}:{session:Session}){
 const {run,seat}=session.view!;
 const found=run.fronts.find(f=>f.seats.includes(seat))?.found;
 if(!found)return null;
 const w=weapons[found.weapon];
 return <div className="x-find">
  <span>{found.seat===seat?found.hero?heroes[found.hero].name+' equipped':'In your pack':run.seats[found.seat].name+' took'}</span>
  <ArmName id={found.weapon}/><b>+1 {cap(w.element)}</b>
  {found.seat===seat&&<small>{w.detail}</small>}
 </div>
}
export function Pending({session,deal}:{session:Session;deal:Deal}){
 const {run,seat}=session.view!,{from,to,weapon,want}=deal;
 const sent=seat===from;
 return <div className="x-line x-deal" role="status">
  <span>{sent?'To '+run.seats[to].name:run.seats[from].name+' offers'}</span>
  <ArmName id={weapon}/>{want&&<>for <ArmName id={want}/></>}
  {sent?<button disabled={session.busy} onClick={()=>session.send({op:'withdraw'})}>Cancel</button>:
   <><button disabled={session.busy} onClick={()=>session.send({op:'accept',from,weapon,want})}>{want?'Swap':'Accept'}</button>
    <button className="x-quiet" disabled={session.busy} onClick={()=>session.send({op:'pass',from,weapon,want})}>Decline</button></>}
 </div>
}
function Exchange({session,me,w,close}:{session:Session;me:Seat;w:WeaponId;close:()=>void}){
 const {run}=session.view!,deals=run.deals??[];
 const friends=liveSeats(run).filter(s=>together(me,s)&&!carrying(s,w)&&!deals.some(d=>[d.from,d.to].includes(s.seat)));
 const [choose,pick]=useState(-1),[want,ask]=useState<WeaponId>();
 const other=friends.find(s=>s.seat===choose)??friends[0];
 const list=other?.weapons?.filter(k=>!carrying(me,k))??[];
 const request=want&&list.includes(want)?want:undefined;
 const match=(s:Seat)=>s.sign&&[s.hero,...s.allies].find(id=>keepsake(id).weapon===w&&!(s.hero===id?s.kit:s.reserves[id]).includes(keepsake(id).spell));
 const recipient=other&&match(other);
 if(!other)return <p>Choose the same path as an unlocked friend who needs this weapon, or trade after a shared room.</p>;
 return <div className="x-stack x-propose">
  <div className="x-line"><b>Offer</b><ArmName id={w}/><label>to <select aria-label="Trade with" value={other.seat} onChange={e=>{pick(+e.target.value);ask(undefined)}}>
   {friends.map(s=><option key={s.seat} value={s.seat}>{match(s)?'✦ ':''}{s.name}{s.name===heroes[s.hero].name?'':' · '+heroes[s.hero].name} · P{s.seat+1}</option>)}
  </select></label></div>
  {recipient&&<span className="plus" data-tip={spellTip(spells[keepsake(recipient).spell])}>{heroes[recipient].name} gains {spells[keepsake(recipient).spell].name} while equipped.</span>}
  {!!list.length&&<div className="x-tabs"><b>In return</b><button aria-pressed={!request} onClick={()=>ask(undefined)}>Gift</button>
   {list.map(k=><button key={k} aria-pressed={request===k} onClick={()=>ask(k)}><ArmName id={k}/></button>)}</div>}
  {request&&<p>{weapons[request].detail}</p>}
  {!request&&me.weapons?.length===3&&<p>Giving this away costs your armed champions 2 starting HP.</p>}
  <button className="x-primary" disabled={session.busy} onClick={()=>{session.send({op:'deal',to:other.seat,weapon:w,want:request});close()}}>{request?'Offer swap':'Offer gift'} to {other.name}</button>
 </div>
}
export function Pack({session,close}:{session:Session;close:()=>void}){
 const {run,seat}=session.view!,me=run.seats[seat],bag=me.weapons??[];
 const [hero,choose]=useState(me.hero),[item,select]=useState<WeaponId>(),[swap,trading]=useState(false),[turn,rotate]=useState(0);
 const worn=me.hands?.[hero],id=item&&bag.includes(item)?item:worn??bag[0];
 const w=id&&weapons[id],current=id&&wielder(me,id);
 const kit=(hero===me.hero?me.kit:me.reserves[hero])??[];
 const attuned=w&&kit.some(k=>!spells[k].signature&&spells[k].element===w.element);
 const bond=me.sign?keepsake(hero):undefined;
 const bonus=bond&&spells[bond.spell];
 const known=bonus&&kit.includes(bonus.id);
 const tip=bonus&&heroes[hero].name+'’s keepsake · '+(known?'Already learned':'While equipped')+'\n'+spellTip({...bonus,range:bonus.range+1});
 const trade=liveSeats(run).length>1&&!run.deals?.some(d=>[d.from,d.to].includes(seat));
 const busy=me.locked||session.busy;
 return <Modal close={close} label="Weapons">
  <div className="x-tabs">{[me.hero,...me.allies].map(k=><button key={k} aria-pressed={hero===k} onClick={()=>{choose(k);select(undefined);trading(false)}}>
    {me.hands?.[k]&&<WeaponIcon weapon={me.hands[k]} size={23}/>}{heroes[k].name}</button>)}
   {me.allies.includes(hero)&&<small>Fights in solo rooms</small>}</div>
  <div className="x-armory">
   <div className="x-rack">{bag.map(k=><button key={k} aria-pressed={id===k} onClick={()=>{select(k);trading(false)}} style={tone(weapons[k].element)} data-tip={bond?.weapon===k?tip:undefined}>
    <WeaponIcon weapon={k} size={36}/><span><b>{weapons[k].name}{bond?.weapon===k&&<span style={{color:'var(--gold)'}} aria-label="Keepsake"> ✦</span>}</b><small>{heroes[wielder(me,k)??'']?.name??'In pack'}</small></span>
   </button>)}</div>
   {w&&id&&<div className="x-stack">
    <div className="x-line">
     <button className="x-quiet x-turn" aria-label="Rotate preview" title="Rotate preview" onClick={()=>rotate((turn+1)%6)}>
      <ArmedPreview id={hero} weapon={id} size={Math.round(stature(hero).cell*1.52)} facing={[1,2,3,5,6,7][turn]}/>
      <small>Rotate</small>
     </button>
     <div><h3>{w.name}</h3><span className="x-arm-name" style={tone(w.element)}><Glyph e={w.element}/>+1 {cap(w.element)} affinity</span>
      <p>Strike · 1 AP · reach {w.reach}</p><p>{w.detail}</p></div>
    </div>
    <p>{cap(w.element)} spells reach 1 farther. Guard lends {cap(w.element)}.
     {!attuned&&<> Grants <b tabIndex={0} data-tip={spellTip(spells[w.spell])}>{spells[w.spell].name}</b> while equipped.</>}
     {bonus&&bond?.weapon===id&&<><br/><b tabIndex={0} style={{color:'var(--gold)'}} data-tip={tip}>✦ Keepsake · {bonus.name}</b> {known?'already learned':'while equipped'}</>}</p>
    <div className="x-line">
     <button className={id===worn?'':'x-primary'} disabled={busy} onClick={()=>{session.send({op:'equip',hero,weapon:id===worn?null:id});close()}}>
      {id===worn?'Unequip':current&&worn?'Swap weapons':'Equip on '+heroes[hero].name}</button>
     {trade&&<button disabled={busy} onClick={()=>trading(!swap)} aria-pressed={swap}>Trade</button>}
    </div>
   </div>}
  </div>
  {!swap&&<p className="x-stock" data-tip="The bonus applies at the start of each fight. A swap keeps your count. A gift can change it.">{stockBonus(me)?'Arsenal · +2 HP for each equipped champion next fight':'Collect 3 different weapons for +2 HP per equipped champion · '+bag.length+'/3'}</p>}
  {trade&&swap&&id&&<Exchange key={id} w={id} session={session} me={me} close={close}/>}
 </Modal>
}
