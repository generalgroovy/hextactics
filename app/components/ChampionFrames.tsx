"use client";
import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {characterAnimationDelay,type FrameAction} from '../../lib/character-animation';
import {characterMotion} from '../../lib/character-motion';
import {actorClock,ACTOR_COLUMNS} from '../../lib/actor-clock';
import {HEX_BEARINGS,turnView,TURN_ACTIONS,TURN_ROWS} from '../../lib/turn-animation';
import {stature} from '../../lib/forge/appearance';
import './champion-frames.css';

type Props={
 id:string;action?:FrameAction;facing?:number;size?:number;paused?:boolean;releaseMs?:number;
 frame?:number;duration?:number;companion?:{name:string;phase:number};className?:string;
 idleRegistration?:readonly number[];
};
const portraitRows={idle:0,walk:8,cast:3,hit:6,defeat:7};
/** Portraits retain the straight-on roster illustrations. Every combat action
 * and every direction of a given actor live in one continuously mounted sheet. */
export default function ChampionFrames({id,action='idle',facing,size=128,paused=false,releaseMs=400,frame,duration,companion,className='',idleRegistration}:Props){
 const directional=facing!==undefined;
 const view=turnView(facing??0);
 const [failed,setFailed]=useState('');
 const closeUp=!directional&&!companion&&size>=148&&(action==='idle'||action==='cast')&&failed!==id;
 const art=directional?'/pixel/turns/'+id+'.webp?v='+(companion?'six2':'spritegen107'):closeUp?'/pixel/showcase/'+id+'.webp?v=spritegen107':'/pixel/pocket/'+id+'.png?v='+(companion?'folio2':'spritegen107');
 const rows=directional?TURN_ROWS:closeUp?2:11;
 const cell=closeUp?200:100;
 const offsets=closeUp&&size===200&&action==='idle'?idleRegistration:undefined;
 const timing=useMemo(()=>actorClock(id,action,releaseMs,offsets),[id,action,releaseMs,offsets]);
 const [loaded,setLoaded]=useState('');
 const image=useRef<HTMLImageElement>(null);
 useEffect(()=>{
  const el=image.current;
  if(el?.complete&&el.naturalWidth===cell*ACTOR_COLUMNS&&el.naturalHeight===cell*rows)setLoaded(art);
 },[art,rows,cell]);
 const position=timing.frames[Math.max(0,Math.min(ACTOR_COLUMNS-1,Math.trunc(frame??0)))]?.position??0;
 const base=directional?6*TURN_ACTIONS.indexOf(action):portraitRows[action];
 const delay=companion?(action==='idle'?-companion.phase:0):characterAnimationDelay(id,action);
 const style={'--pf-size':size+'px','--pf-view':view,'--pf-base-row':base,
  '--pf-duration':(duration??timing.duration)+'ms','--pf-animation':timing.name,
  '--pf-delay':delay+'ms','--pf-iterations':timing.loop?'infinite':'1',width:size,height:size} as CSSProperties;
 return <span className={`pf-champion pf-${action}${directional?' pf-turn':''}${paused?' pf-paused':''}${frame!==undefined?' pf-manual':''} ${className}`}
   data-character={companion?undefined:id} data-creature-id={companion?id:undefined} data-creature-action={companion?action:undefined}
   data-stature={companion?undefined:stature(id).label} data-weight={characterMotion(id).mass} data-facing={directional?HEX_BEARINGS[view]:undefined} data-cell-size={cell} data-frame-action={action} data-frame-count={ACTOR_COLUMNS}
   data-animation-ready={loaded===art} data-cast-release={action==='cast'?releaseMs:undefined} style={style}
   role={companion?'img':undefined} aria-label={companion?.name} aria-hidden={companion?undefined:true}>
   <style>{timing.css}</style>
   <img ref={image} className="pf-preload" src={art} alt="" onError={()=>{if(closeUp)setFailed(id)}} onLoad={({currentTarget:el})=>{
    if(el.naturalWidth===cell*ACTOR_COLUMNS&&el.naturalHeight===cell*rows)setLoaded(art);
   }}/>
   {loaded!==art&&!companion&&(directional||closeUp)&&<span className="pf-fallback" style={{background:'url("/pixel/pocket/'+id+'.png?v=spritegen107") 0 0 / 1600% 1100% no-repeat'}}/>}
   <span className="pf-direction"><span className="pf-paint" style={{backgroundImage:`url("${art}")`,...(closeUp?{backgroundSize:'1600% 200%',backgroundPositionY:action==='cast'?'100%':'0%'}:{}),...(frame!==undefined?{backgroundPositionX:position+'%'}:{})}}/></span>
 </span>;
}
