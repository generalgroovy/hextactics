import {memo,useEffect,useLayoutEffect,useRef} from 'react';
import {heroes} from '../../lib/forge/content';
import {carve,shimmer} from './affinity-art';
import ChampionFrames from '../components/ChampionFrames';
import {stature} from '../../lib/forge/appearance';
import {actorClock} from '../../lib/actor-clock';
import {rosterArt} from './roster-art';
import {footing} from './footing';

const release=400;
const usePaint=typeof window==='undefined'?useEffect:useLayoutEffect;

export const AffinityHex=memo(function AffinityHex({id,small=false,casting=false}:{id:string;small?:boolean;casting?:boolean}){
 const stone=useRef<HTMLCanvasElement>(null),fx=useRef<HTMLCanvasElement>(null);
 const elements=heroes[id].elements;
 usePaint(()=>{
  const c=stone.current?.getContext('2d',{willReadFrequently:true});
  if(c)carve(c,elements,small);
 },[elements,small]);
 usePaint(()=>{
  const c=fx.current?.getContext('2d',{willReadFrequently:true});
  if(!c)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const start=performance.now();
  let raf=0;
  const draw=(now:number)=>{
   shimmer(c,elements,reduced.matches?0:now,casting?(reduced.matches?0:now-start-release):undefined);
   if(!reduced.matches)raf=requestAnimationFrame(draw);
  };
  const reset=()=>{cancelAnimationFrame(raf);draw(performance.now())};
  reset();reduced.addEventListener('change',reset);
  return ()=>{cancelAnimationFrame(raf);reduced.removeEventListener('change',reset)};
 },[elements,casting]);
 return <span aria-hidden="true" className={small?'x-plinth small':'x-plinth'} data-affinities={elements.join(' ')}>
  <canvas ref={stone} width={small?64:200} height={small?24:88}/>
  {!small&&<canvas className="x-shimmer" ref={fx} width={200} height={172}/>}
 </span>
});

export function RosterPose({id,size}:{id:string;size?:number}){
 const {ids,cols,rows}=rosterArt,index=ids.indexOf(id);
 return <span className={size?'x-party-pose':'x-mini-pose'} aria-hidden="true" style={{
  width:size,height:size,backgroundImage:'url("/pixel/field/roster.webp")',backgroundSize:cols*100+'% '+rows*100+'%',
  backgroundPosition:index%cols*100/(cols-1)+'% '+Math.floor(index/cols)*100/(rows-1)+'%'
 }}/>;
}
export function Miniature({id}:{id:string}){
 return <span className="x-miniature" data-scale={stature(id).label}>
  <AffinityHex id={id} small/>
  <RosterPose id={id}/>
 </span>
}

export function Showcase({id,casting,onCast,settle}:{id:string;casting:boolean;onCast:()=>void;settle:()=>void}){
 useEffect(()=>{
  if(!casting)return;
  const timer=window.setTimeout(settle,actorClock(id,'cast',release).duration);
  return ()=>clearTimeout(timer);
 },[casting,id,settle]);
 return <button className="x-spot" type="button" onClick={onCast} data-casting={casting} aria-label={heroes[id].name+' cast animation'}>
  <span className="x-halo"/>
  <AffinityHex id={id} casting={casting}/>
  <span className="x-model" data-scale={stature(id).label}>
   <ChampionFrames id={id} size={200} action={casting?'cast':'idle'} idleRegistration={footing[id]} releaseMs={release}/>
  </span>
 </button>
}
