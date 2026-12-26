import {useLayoutEffect,useRef,type RefObject} from 'react';
import {FOCUS_HEX_PIXELS,TILE_STEP_X,type ViewSize} from '../../lib/battlefield-geometry';
import type {Lens} from '../../lib/tactical-camera';
import type {PlaybackClockV44} from '../../lib/playback-clock-v44';

export function useWheel<T extends Element>(target:RefObject<T|null>,handler:(event:WheelEvent)=>void){
 const current=useRef(handler);
 useLayoutEffect(()=>{current.current=handler});
 useLayoutEffect(()=>{
  const el=target.current;
  if(!el)return;
  function wheel(e:Event){
   const event=e as WheelEvent;
   if(event.ctrlKey||event.metaKey||!event.deltaY)return;
   event.preventDefault();
   current.current(event);
  }
  el.addEventListener('wheel',wheel,{passive:false});
  return ()=>el.removeEventListener('wheel',wheel);
 },[target]);
}

/** Animate the SVG lens only. The thousands of map nodes keep their poses and
 * the exchange clock also owns the camera, so pausing freezes both together. */
export function useBoardCamera(ref:RefObject<SVGSVGElement|null>,view:string,follow:boolean,clock:PlaybackClockV44|undefined){
 const last=useRef<number[]|null>(null);
 useLayoutEffect(()=>{
  const svg=ref.current;
  if(!svg)return;
  const from=last.current,to=view.split(' ').map(Number);
  const draw=(rect:number[])=>{
   last.current=rect;
   svg.setAttribute('viewBox',rect.join(' '));
  };
  if(!follow||!from||from.every((value,i)=>Math.abs(value-to[i])<.2)||
    matchMedia('(prefers-reduced-motion: reduce)').matches||clock&&(!clock.read().active||clock.read().paused)){
   draw(to);return;
  }
  const elapsed=clock?.read().elapsed??performance.now();
  function tick(now:number){
   const t=Math.max(0,Math.min(1,(now-elapsed)/245));
   if(t>=1){draw(to);return true}
   const ease=1-(1-t)**3;
   draw(from!.map((value,i)=>value+(to[i]-value)*ease));
   return false;
  }
  draw(from);
  if(clock){
   const stop=clock.subscribeFrame(now=>{if(tick(now))stop()});
   return stop;
  }
  let handle=0;
  function animate(now:number){if(!tick(now))handle=requestAnimationFrame(animate)}
  handle=requestAnimationFrame(animate);
  return ()=>cancelAnimationFrame(handle);
 },[ref,view,follow,clock]);
 return (viewport:ViewSize,fallback:Lens):Lens=>{
  const box=last.current;
  if(!box)return fallback;
  const [x,y,w,h]=box;
  return {center:{x:x+w/2,y:y+h/2},scale:Math.max(w/viewport.width,h/viewport.height)*FOCUS_HEX_PIXELS/TILE_STEP_X};
 };
}
