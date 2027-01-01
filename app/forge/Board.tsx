'use client';
import {useLayoutEffect,useRef} from 'react';
import {beginPresentation} from './stage-art';
import {key,same,type Battle,type Hex,type Order,type Outcome} from '../../lib/forge/model.ts';
import {points} from '../../lib/forge/points';
import {cameraAt,clamp,focus,frame,geometry,sameScene,keyboardStep,panClamp,timeline,viewToWorld,zoomAt,type Camera,type Point,type Viewport} from './projection.ts';
import {paint,scene} from './painting.ts';
import {battleSound} from './board-sound.ts';

export type BoardProps={
 link?:import('./pairing').Link;suggest?:boolean;skipRelay?:boolean;
 battle:Battle;seat:number;selected:string;orders:Order[];revealed:Order[];options:Hex[];
 mode:'move'|'cast'|'via'|'strike'|'scout'|'protect'|'idle';
 inspect?:string;corner?:Hex;hover?:Hex;onHover:(h?:Hex,client?:Point)=>void;onPick:(h:Hex)=>void;
 uncertain?:boolean;paused?:boolean;forecast?:Outcome;playback?:Outcome;onEnd:()=>void;onPhase:(phase:string)=>void;
 muted:boolean;speed:number;reset:number;threats?:Hex[];marks?:Hex[];matches?:Hex[];streams?:import('../../lib/forge/field-plays').Stream[];
};

/** Camera and playback live outside React. A changed teammate draft updates
 * only the overlay; it must never move the camera or restart their round. */
export default function Board(props:BoardProps){
 const node=useRef<HTMLCanvasElement>(null),latest=useRef(props);
 const redraw=useRef(()=>{});
 useLayoutEffect(()=>{latest.current=props;redraw.current()});
 useLayoutEffect(()=>{
  if(!node.current)return;
  const canvas=node.current,c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  if(!c)return;
  let v:Viewport={w:1,h:1},ratio=1,dirty=true;
  const sound=battleSound(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let battle=latest.current.battle,view=geometry(battle);
  beginPresentation();
  let art=scene(battle,view,()=>dirty=true),after:typeof art|undefined;
  let cam=frame(v,view.bounds);
  let raf=0,previous=0,elapsed=0,ambient=0,measure=true;
  let playing='',phase='',ended=false,returnTo=cam;
  let travel:{from:Camera;to:Camera;ms:number;duration:number;wheel:boolean}|undefined;
  const go=(to:Camera,duration=255,wheel=false)=>{
   dirty=true;
   if(reduced.matches||!duration||cam.x===to.x&&cam.y===to.y&&cam.scale===to.scale){
    cam=to;travel=undefined;return;
   }
   travel={from:cam,to,ms:0,duration,wheel};
  };
  let trigger=latest.current.reset,lastPicked=latest.current.selected;
  let drag:{id:number;down:Point;cam:Camera;moved:boolean}|undefined;
  const resize=(p:BoardProps)=>{
   measure=false;
   const r=canvas.getBoundingClientRect();
   if(r.width<2||r.height<2)return;
   const old=v,oldFit=frame(v,view.bounds);
   if(old.w===r.width&&old.h===r.height&&ratio===Math.min(2,window.devicePixelRatio||1))return;
   v={w:r.width,h:r.height};ratio=Math.min(2,window.devicePixelRatio||1);
   canvas.width=Math.round(v.w*ratio);canvas.height=Math.round(v.h*ratio);
   const fit=frame(v,view.bounds);
   if(old.w===1){cam=returnTo=fit;return}
   // The dock changes height on the planning / replay boundary. Keep
   // the old scene in place while easing the new margins into view.
   const adapt=(a:Camera)=>a.scale<=oldFit.scale+.0001?fit:panClamp({...a,scale:Math.max(fit.scale,a.scale)},view,v);
   const dest=adapt(travel?.to??cam);
   if(playing)returnTo=adapt(returnTo);
   cam={...cam,y:cam.y+(v.h-old.h)/(2*cam.scale)};
   if(p.playback&&!playing)returnTo=dest;
   go(playing&&p.playback&&phase!=='field'?focus(view,v,p.playback.events):dest);
  };
  // Clear the backing buffer only in the same frame that repaints it.
  const observer=new ResizeObserver(()=>{measure=dirty=true});observer.observe(canvas);
  const fit=()=>go(frame(v,view.bounds));
  const local=(e:MouseEvent)=>{const a=canvas.getBoundingClientRect();return {x:e.clientX-a.left,y:e.clientY-a.top}};
  const pick=(at:Point)=>view.hit(viewToWorld(cam,at,v));
  // Guard, ready and keyboard orders can all be issued without touching the map.
  const wake=()=>{if(!latest.current.muted)sound.unlock()};
  const held=(e:PointerEvent)=>{
   if(latest.current.playback||e.button>1)return;
   travel=undefined;canvas.focus({preventScroll:true});
   const down=local(e);drag={id:e.pointerId,down,cam,moved:false};canvas.setPointerCapture(e.pointerId);
  };
  const move=(e:PointerEvent)=>{
   if(latest.current.playback)return;
   const p=local(e);
   if(drag&&e.pointerId===drag.id){
    if(Math.hypot(p.x-drag.down.x,p.y-drag.down.y)<5&&!drag.moved)return;
    if(!drag.moved)latest.current.onHover();
    drag.moved=true;
    cam=panClamp({x:drag.cam.x+(drag.down.x-p.x)/cam.scale,y:drag.cam.y+(drag.down.y-p.y)/cam.scale,scale:cam.scale},view,v);
    canvas.style.cursor='grabbing';dirty=true;return;
   }
   const cell=pick(p);canvas.style.cursor=cell?'pointer':'grab';
   const old=latest.current.hover;
   if((old||cell)&&(!cell||!old||!same(old,cell)))latest.current.onHover(cell,{x:e.clientX,y:e.clientY});
  };
  const up=(e:PointerEvent)=>{
   if(!drag||drag.id!==e.pointerId)return;
   const tap=!drag.moved&&e.type==='pointerup'&&e.button===0;
   drag=undefined;canvas.style.cursor='grab';
   if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
   if(!tap||latest.current.playback)return;
   const t=pick(local(e));if(t)latest.current.onPick({q:t.q,r:t.r});
  };
  const leave=()=>{if(!drag)latest.current.onHover()};
  function zoom(p:Point,by:number){
   const min=frame(v,view.bounds).scale;
   const scale=(travel?.wheel?travel.to:cam).scale;
   go(panClamp(zoomAt(cam,p,v,clamp(scale*by,min,Math.max(min*2.7,1.9))),view,v),165,true);
  }
  const wheel=(e:WheelEvent)=>{
   e.preventDefault();if(latest.current.playback||drag)return;
   const p=local(e);zoom(p,Math.exp(clamp(-e.deltaY*(e.deltaMode?.04:.0018),-.4,.4)));
   latest.current.onHover(pick(p),{x:e.clientX,y:e.clientY});
  };
  const keys=(e:KeyboardEvent)=>{
   const p=latest.current;if(p.playback||e.altKey||e.ctrlKey||e.metaKey)return;
   const origin=p.hover??p.battle.units.find(u=>u.id===p.selected)??{q:0,r:0};
   const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
   if(dx||dy){
    const t=keyboardStep(battle.tiles,origin,dx,dy);if(t){
     const point=view.place(t);
     if(Math.abs(point.x-cam.x)*cam.scale>v.w*.33||Math.abs(point.y-cam.y)*cam.scale>v.h*.38)go(panClamp({...point,scale:cam.scale},view,v));
     p.onHover(t);
    }
   }else if(e.key==='Enter'&&p.hover){if(!p.muted)sound.unlock();p.onPick({q:origin.q,r:origin.r})}
   else if(e.key==='+'||e.key==='='||e.key==='-')zoom({x:v.w/2,y:v.h/2},e.key==='-'?.83:1.2);
   else if(e.key==='Home')fit();else return;
   e.preventDefault();e.stopPropagation();dirty=true;
  };
  redraw.current=()=>{dirty=true};
  function render(now:number){
   raf=requestAnimationFrame(render);
   const p=latest.current;
   const dt=previous?clamp(now-previous,0,48):0;
   previous=now;
   if(!dirty&&!p.playback&&!travel&&reduced.matches)return;
   if(!dirty&&ended&&p.playback)return;
   if(!dirty&&p.paused&&p.playback)return;
   dirty=false;
   if(measure)resize(p);
   const ticking=!(p.paused&&p.playback);
   if(ticking)ambient+=dt;
   if(p.battle!==battle){
    const fresh=p.battle.seed!==battle.seed||p.battle.floor!==battle.floor||p.battle.title!==battle.title;
    const update=!sameScene(battle,p.battle);
    battle=p.battle;
    if(update){
     view=geometry(battle);art=scene(battle,view,()=>dirty=true,after??art);
    }
    if(fresh){go(frame(v,view.bounds),0);playing='';phase='';after=undefined;ended=false;returnTo=cam}
   }
   if(trigger!==p.reset){trigger=p.reset;fit()}
   const outcome=p.playback;
   const id=outcome?[battle.seed,battle.floor,battle.title,battle.round,outcome.battle.round].join('/'):'';
   if(playing!==id){
    sound.silence();
    if(outcome){
     drag=undefined;canvas.style.cursor='default';elapsed=0;
     returnTo=travel?.to??cam;
     go(reduced.matches?frame(v,view.bounds):focus(view,v,outcome.events),290);
    }else{
     if(phase!=='field'||travel?.to!==returnTo)go(returnTo);
     canvas.style.cursor='grab';
    }
    phase='';playing=id;ended=false;after=undefined;
   }else if(outcome&&ticking)elapsed+=dt*clamp(p.speed||1,.25,6);
   if(!p.playback&&lastPicked!==p.selected){
    lastPicked=p.selected;
    const u=battle.units.find(u=>u.id===lastPicked);
    if(u){
     const pos=view.place(u);
     if(Math.abs(pos.x-cam.x)*cam.scale>v.w*.5-160||Math.abs(pos.y-cam.y)*cam.scale>v.h*.5-44)
      go(panClamp({...pos,scale:cam.scale},view,v));
    }
   }
   const time=outcome?timeline(outcome.events,elapsed):undefined;
   if(outcome&&!time){if(!ended){ended=true;p.onEnd()}return}
   if(time&&phase!==time.phase){
    phase=time.phase;p.onPhase(phase);
    if(phase==='field'&&!reduced.matches)go(returnTo,330);
    if(!p.muted&&!p.paused)sound.cue(time.phase,outcome!.events,p.speed,p.selected,time.offset);
   }else if(time?.phase==='cast'&&!p.muted&&!p.paused){
    sound.followCast(outcome!.events,p.speed,p.selected,time.offset);
   }
   if(travel&&ticking){
    travel.ms+=dt;
    cam=cameraAt(travel.from,travel.to,reduced.matches?1:travel.ms/travel.duration,travel.wheel);
    if(cam===travel.to)travel=undefined;
   }
   if(p.muted||p.paused)sound.silence();
   if(outcome&&!after)after=scene(outcome.battle,geometry(outcome.battle),()=>dirty=true,art);
   paint(c!,ratio,v,cam,time?.phase==='field'&&after?after:art,p,reduced.matches?0:ambient,time);
  }
  window.addEventListener('pointerdown',wake,true);window.addEventListener('keydown',wake,true);
  canvas.addEventListener('pointerdown',held);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('pointerleave',leave);
  canvas.addEventListener('wheel',wheel,{passive:false});
  canvas.addEventListener('keydown',keys);
  // Paint into the actual playfield before the browser presents this
  // screen. Waiting for an effect and then another frame showed a blank
  // board between the map and its first interactive frame.
  render(performance.now());
  return ()=>{
   cancelAnimationFrame(raf);observer.disconnect();sound.close();
   window.removeEventListener('pointerdown',wake,true);window.removeEventListener('keydown',wake,true);
   canvas.removeEventListener('pointerdown',held);canvas.removeEventListener('pointermove',move);
   canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);
   canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('pointerleave',leave);
   canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('keydown',keys);
  };
 },[]);
 const selected=props.battle.units.find(u=>u.id===props.selected);
 return <canvas ref={node} className="forge-field" data-mode={props.mode}
  tabIndex={0} role="application" aria-label={props.battle.title+' · '+(selected?.name??'Battle')+'. Arrow keys to look around, Enter to choose. Wheel to zoom, drag to pan, Home to fit.'}
  style={{position:'absolute',inset:0,width:'100%',height:'100%',display:'block',touchAction:'none',cursor:'grab',background:'#081824'}}>
  {props.battle.units.filter(u=>u.hp>0).map(u=><span key={u.id}>{u.name} {points(u.hp)} HP at {key(u)}</span>)}
 </canvas>;
}
