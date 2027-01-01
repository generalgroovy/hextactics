import {useState} from 'react';
import {heroes,spells} from '../../lib/forge/content';
import {points} from '../../lib/forge/points';
import {ownPath} from '../../lib/forge/journey';
import {terms} from './terms';
import {stature} from '../../lib/forge/appearance';
import {together,liveSeats,type Deal,type Seat} from '../../lib/forge/run';
import {weapons,stockBonus,carrying,wielder,weaponTip,keepsake,type WeaponId} from '../../lib/forge/weapons';
import {WeaponIcon,ArmedPreview} from './Weapon';
import {Modal,Glyph,cap,tone,spellTip,Keywords} from './Pieces';
import {previewEquip,previewTrade,type Change} from './loadout';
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
  <ArmName id={found.weapon}/><b>+1 {cap(w.element)} reach</b>
  {found.seat===seat&&<small><Keywords text={w.detail}/></small>}
 </div>
}
function Changes({changes}:{changes:Change[]}){
 return <>{changes.map(c=><div key={c.hero} className="x-comparison">
  <b>{heroes[c.hero].name}</b>
  {c.before!==c.after&&<span>{c.before?weapons[c.before].name:'Unarmed'} → {c.after?weapons[c.after].name:'Unarmed'}</span>}
  {!!c.hp&&<strong className={c.hp>0?'plus':'minus'}>{c.hp>0?'+':''}{points(c.hp)} HP</strong>}
  {c.lose.map(k=><span key={k} className="minus" data-tip={spellTip(spells[k])} tabIndex={0}>− {spells[k].name}</span>)}
  {c.learn.map(k=><span key={k} className="plus" data-tip={spellTip({...spells[k],range:spells[k].range+1})} tabIndex={0}>+ {spells[k].name}</span>)}
 </div>)}</>;
}
function Preview({session,deal}:{session:Session;deal:Deal}){
 const {run,seat}=session.view!;
 return <div className="x-trade-preview">
  {previewTrade(run,deal).map(side=>{
   const next=side.seat===deal.to?deal.weapon:deal.want;
   return <div key={side.seat}>
    <h3>{side.seat===seat?'You':run.seats[side.seat].name}</h3>
    {next&&<><ArmName id={next}/><p><Keywords text={weapons[next].detail}/></p></>}
    <Changes changes={side.changes}/>
    {side.packed&&<p>Added to pack</p>}
    {!next&&!side.changes.length&&<p>Removed from pack</p>}
   </div>
  })}
 </div>;
}
export function Pending({session,deal}:{session:Session;deal:Deal}){
 const {run,seat}=session.view!,{from,to,weapon,want}=deal;
 const [details,show]=useState(false);
 const sent=seat===from;
 const actions=sent?<button disabled={session.busy} onClick={()=>session.send({op:'withdraw'})}>Cancel</button>:
  <><button disabled={session.busy} onClick={()=>session.send({op:'accept',from,weapon,want})}>{want?'Swap':'Accept'}</button>
   <button className="x-quiet" disabled={session.busy} onClick={()=>session.send({op:'pass',from,weapon,want})}>Decline</button></>;
 return <div className="x-line x-deal" role="status">
  <span>{sent?'To '+run.seats[to].name:run.seats[from].name+' offers'}</span>
  <ArmName id={weapon}/>{want&&<>for <ArmName id={want}/></>}
  <button className="x-text" onClick={()=>show(true)}>Compare</button>{actions}
  {details&&<Modal close={()=>show(false)} label={want?'Weapon swap':'Weapon gift'}>
   <Preview session={session} deal={deal}/><div className="x-line">{actions}</div>
  </Modal>}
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
 if(!other)return <p>No one can take this weapon yet. Choose the same path as a friend who needs it. Both players must trade before pressing Ready.</p>;
 return <div className="x-stack x-propose">
  <div className="x-line"><b>Offer</b><ArmName id={w}/><label>to <select aria-label="Trade with" value={other.seat} onChange={e=>{pick(+e.target.value);ask(undefined)}}>
   {friends.map(s=><option key={s.seat} value={s.seat}>{match(s)?'✦ ':''}{s.name}{s.name===heroes[s.hero].name?'':' · '+heroes[s.hero].name} · P{s.seat+1}</option>)}
  </select></label></div>
  {recipient&&<span className="plus" tabIndex={0} data-tip={spellTip(spells[keepsake(recipient).spell])}>Keepsake for {heroes[recipient].name} · {spells[keepsake(recipient).spell].name} while equipped</span>}
  {!!list.length&&<div className="x-tabs"><b>In return</b><button aria-pressed={!request} onClick={()=>ask(undefined)}>Gift</button>
   {list.map(k=><button key={k} aria-pressed={request===k} onClick={()=>ask(k)}><ArmName id={k}/></button>)}</div>}
  <Preview session={session} deal={{from:me.seat,to:other.seat,weapon:w,want:request}}/>
  <button className="x-primary" disabled={session.busy} onClick={()=>{session.send({op:'deal',to:other.seat,weapon:w,want:request});close()}}>{request?'Offer swap':'Offer gift'} to {other.name}</button>
 </div>
}
export function Pack({session,close,initial}:{session:Session;close:()=>void;initial?:WeaponId}){
 const {run,seat}=session.view!,me=run.seats[seat],bag=me.weapons??[];
 const [hero,choose]=useState(me.hero),[item,select]=useState<WeaponId|undefined>(initial),[swap,trading]=useState(false),[turn,rotate]=useState(0);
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
 if(trade&&swap&&id)return <Modal close={close} label="Trade weapons">
  <button className="x-text x-trade-back" onClick={()=>trading(false)}>← Back to weapons</button>
  <Exchange key={id} w={id} session={session} me={me} close={close}/>
 </Modal>;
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
     <div><h3>{w.name}</h3><span className="x-arm-name" style={tone(w.element)}><Glyph e={w.element}/>+1 {cap(w.element)} reach</span>
      <p><Keywords text={'1 AP · '+(w.reach===1?'Adjacent rival':'Up to '+w.reach+' hexes')}/></p>
      <p><Keywords text={id==='bow'?'Strike needs a clear line of sight.':id==='trident'?'Strike makes the rival Wet. Pull them closer at full reach.':w.detail}/></p></div>
    </div>
    <p><Keywords text={'Guard lends '+cap(w.element)+' to an ally’s Bend.'}/>
     {id===worn&&!attuned&&<> Grants <b tabIndex={0} data-tip={spellTip({...spells[w.spell],range:spells[w.spell].range+1})}>{spells[w.spell].name}</b> while equipped.</>}
     {bonus&&bond?.weapon===id&&<><br/><b tabIndex={0} style={{color:'var(--gold)'}} data-tip={tip}>✦ Keepsake · {bonus.name}</b> {known?'already learned':'while equipped'}</>}</p>
    <div className="x-equip-preview" aria-live="polite">
     {id===worn&&<small>After removing</small>}
     <Changes changes={previewEquip(run,me,hero,id===worn?null:id)}/>
    </div>
    <div className="x-line">
     <button className={id===worn?'':'x-primary'} disabled={busy} onClick={()=>{session.send({op:'equip',hero,weapon:id===worn?null:id});close()}}>
      {id===worn?'Unequip':current&&worn?'Swap weapons':'Equip on '+heroes[hero].name}</button>
     {trade&&<button disabled={busy} onClick={()=>trading(!swap)} aria-pressed={swap}>Trade</button>}
    </div>
   </div>}
  </div>
  <p className="x-stock" tabIndex={0} data-tip={'A swap keeps your count. A gift can change it.'+(run.foresight?'\n'+terms['Summit support']:'')}>{stockBonus(me)?(ownPath(run,me)?'Summit support · +40 HP total per armed champion':'3 weapons · +20 HP per armed champion'):'Collect 3 different weapons for +'+points(ownPath(run,me)?4:2)+' HP per armed champion · '+bag.length+'/3'}</p>
 </Modal>
}
