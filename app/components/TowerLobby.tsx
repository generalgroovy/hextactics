'use client';
import {useEffect,useState} from 'react';
import {spellReadout} from '../../lib/spell-readout';
import {openingPairs} from '../../lib/tower-pairing';
import type {TowerPlayerSummary} from '../../lib/tower-rooms-v23';
import type {TowerHeroStart} from '../../lib/tower-v23';
import ChampionFrames from './ChampionFrames';
import CombatCreature from './CombatCreatureV19';
import ElementIcon from './ElementIcon';
import TowerHero from './TowerHero';
import {SideBadge} from './BoardMarks';
import './tower-lobby.css';

type Guest=Pick<TowerPlayerSummary,'seat'|'ready'|'name'|'start'>;
type Props={players:Guest[];seat:number;host:number;capacity:number;code:string;busy:boolean;blocked:boolean;
 draft:TowerHeroStart;editing:boolean;onDraft:(hero:TowerHeroStart)=>void;onEdit:()=>void;onCancel:()=>void;
 onSave:()=>void;onReady:()=>void;onBegin:()=>void};

export default function TowerLobby({players,seat,host,capacity,code,busy,blocked,draft,editing,onDraft,onEdit,onCancel,onSave,onReady,onBegin}:Props){
 const [pinned,pin]=useState<number>(),[hover,peek]=useState<number>();
 const [copied,mark]=useState<'copied'|'manual'>();
 useEffect(()=>{if(copied==='copied'){const id=setTimeout(()=>mark(undefined),2800);return ()=>clearTimeout(id)}},[copied]);
 const rows=openingPairs(players,seat,editing?draft:undefined);
 const own=rows.find(p=>p.own);
 const partner=rows.find(p=>!p.own&&p.seat===(hover??pinned))??rows.find(p=>p.pair)??rows.find(p=>!p.own);
 const pair=partner?.pair;
 const ownMember=own?.start.members[0];
 const changed=ownMember?.kind==='champion'&&ownMember.build.championId!==draft.members[0].build.championId;
 const ready=players.filter(p=>p.ready).length;
 const start=seat===host&&players.length>=2&&ready===players.length;
 const url=typeof location!=='undefined'?location.origin+'/tower?play=friends&code='+encodeURIComponent(code):'';
 async function copy(){
  try{await navigator.clipboard.writeText(url);mark('copied')}catch{mark('manual')}
 }
 const pairing=partner&&<aside className="party-recipe" role="status" aria-label="Opening combination">
  {pair?<><div><span>With {partner.name}</span><strong>
    <ElementIcon spell={pair.ours} size={22}/>{pair.ours.name} + <ElementIcon spell={pair.theirs} size={22}/>{pair.theirs.name} = <em>{pair.field}</em>
   </strong></div><div><b>Aim at the same hex</b><span>{pair.rule}</span></div></>:
   <div><b>With {partner.name}</b><span>Same element. Choose a different element to mix spells.</span></div>}
 </aside>;
 if(editing)return <section className="c23-lobby party-lobby">
  <section className="c23-lobby-editor td-setup">
   <TowerHero value={draft} onChange={onDraft} disabled={busy}/>
   {pairing}
   <div className="t22-dialog-actions">
    {changed&&ready>0&&<span className="party-reset" role="status">Everyone will need to ready up again.</span>}
    <button type="button" disabled={busy} onClick={onCancel}>Cancel</button><button type="button" className="t22-primary" disabled={blocked||!changed} onClick={onSave}>Save champion</button></div>
  </section>
 </section>;
 return <section className="party-lobby" aria-label="Tower lobby" data-count={players.length}>
  <header><div><h1>Party</h1><span>{players.length} / {capacity} players · {ready} ready</span></div>
   {copied==='manual'?<input aria-label="Invite link" readOnly value={url} autoFocus onFocus={e=>e.currentTarget.select()} onClick={e=>e.currentTarget.select()}/>:
    <button className={players.length===1?'party-invite party-primary':'party-invite'} type="button" onClick={copy} aria-live="polite">{copied?'Link copied':'Copy invite link'}</button>}
  </header>
  <div className="party-players" data-size={Math.min(4,players.length)} onPointerLeave={()=>peek(undefined)}>
   {rows.map(p=>{
    const chosen=partner?.seat===p.seat;
    const label=p.name+(p.own?' · you':p.seat===host?' · host':'');
    return <button key={p.seat} type="button" disabled={p.own&&blocked} data-ready={p.ready} data-me={p.own}
     aria-label={label+' · '+(p.spell?.name??'')+' · '+(p.ready?'Ready':'Choosing')+(p.own?' · Change champion':' · Compare spells')}
     aria-pressed={p.own?undefined:chosen} onPointerEnter={()=>peek(p.own?undefined:p.seat)}
     onFocus={()=>peek(p.own?undefined:p.seat)} onBlur={()=>peek(undefined)} onClick={p.own?onEdit:()=>pin(p.seat)}>
     <span className="party-art">{p.start.members.map((m,i)=>m.kind==='champion'?<ChampionFrames key={i} id={m.build.championId} size={104}/>:<CombatCreature key={i} creatureId={m.creatureId} size={74}/>)}</span>
     <strong title={label}><SideBadge side={p.own?'mine':'ally'}/><span>{label}</span></strong>
     {p.spell&&<span className="party-spell"><ElementIcon spell={p.spell} size={21}/><span>{p.spell.name}<small className="hx-effect">{spellReadout(p.spell)}</small></span></span>}
     <span className="party-ready">{p.ready?'✓ Ready':'Choosing'}</span>
    </button>
   })}
  </div>
  {pairing??<p className="party-wait">Send the link to a friend to join this climb.</p>}
  <footer>
   <button type="button" disabled={blocked} onClick={onEdit}>Change champion</button>
   {own?.ready&&seat!==host&&ready===players.length&&<span>Waiting for the host</span>}
   {players.length>1&&<button type="button" className={own?.ready?'':'party-primary'} disabled={blocked} onClick={onReady}>{own?.ready?'Not ready':'Ready'}</button>}
   {start&&<button type="button" className="party-primary" disabled={blocked} onClick={onBegin}>Start climb</button>}
  </footer>
 </section>;
}
