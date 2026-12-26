'use client';
import {useState} from 'react';
import {TowerDialog} from './TowerGameV23';
import {supply,supplyHint,supplyName,type TradeSlot} from '../../lib/tower-trade';
import type {TowerRoomSnapshot} from '../../lib/tower-rooms-v23';
import type {TowerActor} from '../../lib/tower-v23';
import {getChampion} from '../../lib/roster-v13';
import {getCreature} from '../../lib/campaign-creatures-v20';

function actorName(actor:TowerActor){
 return actor.displayName??(actor.creatureId?getCreature(actor.creatureId).name:getChampion(actor.championId).name);
}
function Item({id,slot}:{id:string|null;slot:TradeSlot}){
 return <span className="t8-item"><strong>{id?supplyName(id,slot):'Empty slot'}</strong>
 <small>{id?supplyHint(id,slot):'Receives a gift'}</small></span>;
}

export default function TowerExchange({room,blocked,send}:{room:TowerRoomSnapshot;blocked:boolean;send:(action:Record<string,unknown>)=>Promise<boolean>}){
 const [open,setOpen]=useState(false),[partner,setPartner]=useState(-1),[source,setSource]=useState(''),[target,setTarget]=useState('');
 const [message,setMessage]=useState('');
 const {exchange,players,yourSeat}=room;
 if(!exchange?.peers.length)return null;
 const {peers,offers}=exchange,others=offers.filter(o=>o.to===yourSeat);
 const to=peers.includes(partner)?partner:peers[0],peer=players[to]!;
 const options=players[yourSeat]!.party.flatMap(actor=>(['scroll','charm'] as const).flatMap(slot=>{
  const id=supply(actor,slot);
  return id?[{key:actor.id+'-'+slot,actor,slot,id}]:[];
 }));
 const selected=options.find(entry=>entry.key===source)??options[0];
 const slot=selected?.slot??'scroll',give=selected?.id??null;
 const receiver=peer.party.find(a=>a.id===target)??peer.party.find(a=>supply(a,slot)!==give)??peer.party[0];
 const take=supply(receiver,slot);
 async function submit(action:Record<string,unknown>,note:string){
  setMessage('');
  if(await send(action))setMessage(note);
  else setMessage('Check the latest offer and both plans. Clear any orders using these items first.');
 }
 const holder=(seat:number,id:string)=>actorName(players[seat]!.party.find(a=>a.id===id)!);
 return <><button type="button" className="t8-trade" data-incoming={!!others.length} onClick={()=>{setOpen(true);setMessage('')}}>Trade{others.length?' ('+others.length+')':''}</button>
 <TowerDialog open={open} title="Trade supplies" className="t8-dialog" onClose={()=>setOpen(false)}>
 <div className="t8-pack">
 {offers.map(o=>{
  const incoming=o.to===yourSeat;
  return <section className="t8-offer" key={o.id}>
   <strong>{incoming?'From '+players[o.from]!.name:'Offered to '+players[o.to]!.name} · {o.take?'Swap':'Gift'}</strong>
   <div className="t8-pair"><div><small>{incoming?players[o.from]!.name:'You'} · {holder(o.from,o.fromId)}</small><Item id={o.give} slot={o.slot}/></div>
    <b>{o.take?'⇄':'→'}</b><div><small>{incoming?'You':players[o.to]!.name} · {holder(o.to,o.toId)}</small><Item id={o.take} slot={o.slot}/></div></div>
   <div className="t8-commands">{incoming&&<button disabled={blocked} type="button" onClick={()=>void submit({action:'accept',offerId:o.id},'Equipped.')}>Accept</button>}
    <button disabled={blocked} type="button" onClick={()=>void submit({action:'dismiss',offerId:o.id},incoming?'Declined.':'Withdrawn.')}>{incoming?'Decline':'Withdraw'}</button></div>
  </section>;
 })}
 {selected&&receiver?<details open={!offers.length}><summary>{offers.length?'New offer':'Make an offer'}</summary><div className="t8-composer"><label>Partner<select value={to} onChange={e=>{setPartner(+e.target.value);setTarget('')}}>{peers.map(p=><option key={p} value={p}>{players[p]!.name}</option>)}</select></label>
 <div className="t8-pair">
 <label>You give<select value={selected.key} onChange={e=>{setSource(e.target.value);setTarget('')}}>{options.map(entry=><option key={entry.key} value={entry.key}>{actorName(entry.actor)} · {supplyName(entry.id,entry.slot)}</option>)}</select>
 <Item slot={slot} id={give}/></label>
 <b>{take?'⇄':'→'}</b>
 <label>{peer.name} receives<select value={receiver.id} onChange={e=>setTarget(e.target.value)}>{peer.party.map(a=><option key={a.id} value={a.id}>{actorName(a)} · {supply(a,slot)?supplyName(supply(a,slot),slot):'Empty'}</option>)}</select>
 <Item slot={slot} id={take}/></label>
 </div>
 <div className="t8-commands"><small>{room.sharedBattle?'Closes when anyone locks orders.':'Both players must agree.'}</small>
 <button type="button" disabled={blocked||give===take} onClick={()=>void submit({action:'offer',to,fromId:selected.actor.id,toId:receiver.id,slot,give,take},'')}>{give===take?'Same item':offers.some(o=>o.from===yourSeat)?'Replace offer':take?'Offer swap':'Offer gift'}</button></div></div></details>:!others.length&&<p>No supplies to offer. A friend can still send you a gift.</p>}
 <small role="status">{message}</small>
 </div>
 </TowerDialog></>;
}
