import {animationFrames,type FrameAction} from './character-animation.ts';

export const ACTOR_COLUMNS=16;
export const RELEASE_COLUMN=8;
export function actorClock(id:string,action:FrameAction,releaseMs=360){
 const {duration:source,loop}=animationFrames(id,action,releaseMs);
 const duration=action==='idle'?Math.round(source*.41):source;
 const frames=Array.from({length:ACTOR_COLUMNS},(_,i)=>{
  const at=action!=='cast'?duration*i/ACTOR_COLUMNS:i<=RELEASE_COLUMN?releaseMs*i/RELEASE_COLUMN:
    releaseMs+(duration-releaseMs)*(i-RELEASE_COLUMN)/(ACTOR_COLUMNS-RELEASE_COLUMN);
  return {at,position:i*100/(ACTOR_COLUMNS-1)};
 });
 const name='ink-'+id+'-'+action+'-'+Math.round(releaseMs);
 const css='@keyframes '+name+'{'+frames.map(f=>(100*f.at/duration).toFixed(5)+'%{background-position-x:'+f.position.toFixed(5)+'%}').join('')+'100%{background-position-x:'+(loop?0:100)+'%}}';
 return {frames,name,duration,loop,css};
}
