import {useEffect,useState} from 'react';
import {canLock} from '../../lib/forge/crossing';
import {points} from '../../lib/forge/points';
import {entryHealth} from '../../lib/forge/journey';
import {doors} from '../../lib/forge/world';
import {grace,waiting} from '../../lib/forge/recovery';
import {frontOf,liveSeats} from '../../lib/forge/run';
import {Face,Modal} from './Pieces';
import type {Session} from './session';

const paths=['West','Centre','East'];
export function Party({session,close}:{session:Session;close:()=>void}){
 const {run:r,code,seat,recovery,version}=session.view!;
 const [clock,setClock]=useState(Date.now);
 const [checked,remember]=useState<number[]>([]);
 useEffect(()=>{
  if(!recovery)return;
  remember(p=>[...new Set([...p,...Object.keys(recovery.checks).map(Number)])]);
  const timer=window.setInterval(()=>setClock(Date.now()),500);
  return ()=>clearInterval(timer);
 },[recovery]);
 // Anchor the countdown to the room clock, even on a mis-set computer.
 const now=recovery?recovery.now+Math.max(0,clock-(recovery.received??clock)):0;
 return <Modal label={'Party · '+code} close={close}>
  <p>Missing a friend? Check their connection. After {grace/1000} seconds without a reply, you can cover one choice at a time. Rejoining ends cover.</p>
  {liveSeats(r).map(s=>{
   const gate=waiting(r,s),target=s.seat,deadline=recovery?.checks[target];
   const left=deadline?Math.ceil((deadline-now)/1000):0;
   const f=frontOf(r,target);
   const active=f?.game?.units.find(u=>u.seat===target&&u.hero===s.hero);
   const group=r.floor===9?liveSeats(r):s.lane===undefined?[s]:liveSeats(r).filter(a=>a.lane===s.lane);
   const rest=s.lane!==undefined&&r.scouts[s.lane]?.includes(1)&&doors(r.seed,r.floor,r.rules).some(d=>d.lane===s.lane&&d.kind==='camp');
   const next=r.endurance&&r.phase==='map'&&r.floor>3?entryHealth(r,s,s.hero,group,rest):undefined;
   const state=gate==='path'?(s.lane===undefined?'Choosing a path':'Planning'):gate==='turn'?'Turn '+f!.game!.round:
    gate==='reward'?'Choosing a reward':s.claimed?'Prize taken':active&&!active.hp?'Down':'Ready';
   const label=s.lane===undefined?state:paths[s.lane]+' · '+state;
   const cover=(lane?:number)=>session.send({op:'cover',target,revision:version,lane});
   return <div key={target} className="x-spread">
    <div className="x-line"><Face id={s.hero} size={42} still/>
     {(active||next)&&<small className={(active?active.hp*2<=active.maxHp:next!.hp*2<=next!.max)?'minus':'plus'}>{points(active?.hp??next!.hp)}/{points(active?.maxHp??next!.max)} HP</small>}
     <b>{s.name}{target===seat?' · You':''}</b><small>{label}</small>
    </div>
    {target!==seat&&gate&&<div className="x-line">
     {!deadline?<>{checked.includes(target)&&<span className="plus" role="status">Connected</span>}
      <button disabled={session.busy} onClick={()=>session.send({op:'ping',target})}>Check connection</button></>:
      left>0?<span>Waiting for a reply · {left}s</span>:
      gate==='path'?<>Send to {s.paths.map(lane=><button key={lane} disabled={session.busy||!canLock(r,target,lane)} onClick={()=>cover(lane)}>{paths[lane]}</button>)}</>:
      gate==='reward'?<button disabled={session.busy} onClick={()=>cover()}>Save reward for later</button>:
      <button disabled={session.busy} onClick={()=>cover()} data-tip="Use their plan and fill missing orders automatically">Play turn {f!.game!.round} for them</button>}
    </div>}
   </div>
  })}
  {recovery&&<p>Cover keeps their plans and fills in missing moves. They keep their gear and choose saved rewards between fights.</p>}
  {session.error&&<p className="minus" role="alert">{session.error}</p>}
 </Modal>
}
