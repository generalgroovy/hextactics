import {characterMotion} from './character-motion.ts';
import {animationFrames,type FrameAction} from './character-animation.ts';

export const ACTOR_COLUMNS=16;
export const RELEASE_COLUMN=8;
/** Land on a planted cel at the end of the move. Light, short-striding
 * characters take more steps. Even the longest crossing averages at least
 * 20 ms per cel at the usual 1600 ms move duration. */
export function routeGait(id:string,tiles:number,moveMs:number){
 const {gaitMs}=characterMotion(id);
 const cycles=Math.max(2,Math.min(5,Math.round(.8*tiles+1.25+(350-gaitMs)*.0035)));
 return {cycles,duration:moveMs/cycles,secondFoot:moveMs/(2*cycles)};
}

export function actorClock(id:string,action:FrameAction,releaseMs=360,registration?:readonly number[]){
 const {duration:source,loop}=animationFrames(id,action,releaseMs);
 const {mass,voice,anticipation,release}=characterMotion(id);
 // Short anticipation, sharp contact and a readable recovery. Timing changes
 // the spacing of cels, never the beat at which a projectile leaves the hand.
 const weight=mass==='heavy'?1:mass==='light'?0:.5;
 const duration=action==='idle'?Math.round(source*(voice==='flutter'?.37:.55)):
  action==='hit'?Math.round(source*1.14):source;
 // Read each actor's wind-up and follow-through in the original drawings.
 // Keep the eighth interval free of easing so the release never drifts.
 const brace=Math.min(.09,Math.max(-.08,(anticipation-1.3)*.10));
 const hold=Math.min(.10,Math.max(-.04,(release-1.6)*.08));
 const beats=action==='cast'?[0,.14,.29,.43,.58,.73+brace,.855+brace*.25,.94,1,
  1.17+hold,1.26+hold,1.37+hold*.8,1.48+hold*.5,1.62,1.76,1.89]:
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
 const name='ink-'+id+'-'+action+'-'+Math.round(releaseMs)+(registration?'-planted':'');
 const css='@keyframes '+name+'{'+frames.map((f,i)=>{
  const offset=registration?.[i],x=f.position.toFixed(5)+'%';
  // Position and registration change in a single paint, avoiding a frame
  // where the old drawing is shown at the new drawing's anchor.
  const position=offset?'calc('+x+(offset>0?' - ':' + ')+Math.abs(offset)+'px)':x;
  return (100*f.at/duration).toFixed(5)+'%{background-position-x:'+position+'}';
 }).join('')+'100%{background-position-x:'+(loop?0:100)+'%}}';
 return {frames,name,duration,loop,css};
}
