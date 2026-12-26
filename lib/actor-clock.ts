import {characterMotion} from './character-motion.ts';
import {animationFrames,type FrameAction} from './character-animation.ts';

export const ACTOR_COLUMNS=16;
export const RELEASE_COLUMN=8;
export function actorClock(id:string,action:FrameAction,releaseMs=360){
 const {duration:source,loop}=animationFrames(id,action,releaseMs);
 const {mass,voice}=characterMotion(id);
 // Short anticipation, sharp contact and a readable recovery. Timing changes
 // the spacing of cels, never the beat at which a projectile leaves the hand.
 const weight=mass==='heavy'?1:mass==='light'?0:.5;
 const duration=action==='idle'?Math.round(source*(voice==='flutter'?.37:.55)):
  action==='hit'?Math.round(source*1.14):source;
 const beats=action==='cast'?[0,.16,.30,.45,.62,.77,.89,.95,1,1.08,1.16,1.28,1.41,1.59,1.77,1.91]:
  action==='hit'?[0,.035,.076,.114,.16,.23,.33,.41,.51,.59,.65,.71,.76,.83,.88,.94]:
  action==='defeat'?[0,.07,.155,.235,.32,.40,.48,.56,.63,.675,.71,.74,.78,.85,.90,.96]:null;
 const frames=Array.from({length:ACTOR_COLUMNS},(_,i)=>{
  const step=i/ACTOR_COLUMNS;
  const beat=beats?.[i]??step;
  const loopBeat=action==='walk'?step+.012*(.5+weight)*Math.sin(4*Math.PI*step):
   action==='idle'?step+.025*Math.sin(2*Math.PI*step):beat;
  const at=action==='cast'?(beat<=1?releaseMs*beat:releaseMs+(duration-releaseMs)*(beat-1)):
   duration*loopBeat;
  return {at,position:i*100/(ACTOR_COLUMNS-1)};
 });
 const name='ink-'+id+'-'+action+'-'+Math.round(releaseMs);
 const css='@keyframes '+name+'{'+frames.map(f=>(100*f.at/duration).toFixed(5)+'%{background-position-x:'+f.position.toFixed(5)+'%}').join('')+'100%{background-position-x:'+(loop?0:100)+'%}}';
 return {frames,name,duration,loop,css};
}
