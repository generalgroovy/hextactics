'use client';
import {useEffect,useRef} from 'react';
import {turnRow} from '../../lib/turn-animation';
import {actorClock} from '../../lib/actor-clock';
import type {FrameAction} from '../../lib/character-animation';
import type {WeaponId} from '../../lib/forge/weapons';
import {drawArmed,drawWeaponIcon} from './weapon-paint';

const pixel={imageRendering:'pixelated',flexShrink:0,verticalAlign:'middle'} as const;

export function WeaponIcon({weapon,size=28}:{weapon:WeaponId;size?:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const c=ref.current?.getContext('2d');
  if(!c)return;
  c.clearRect(0,0,48,48);
  drawWeaponIcon(c,weapon,24,24,48);
 },[weapon]);
 return <canvas aria-hidden="true" ref={ref} data-weapon={weapon} width={48} height={48} style={{...pixel,width:size,height:size}}/>;
}

/** Same cells, grip and timing as the battlefield. No animation work while
 * the image is loading. Keep a paused pose for reduced motion. */
export function ArmedPreview({id,weapon,size=120,facing=2,action='idle',still=false}:{
 id:string;weapon?:WeaponId;size?:number;facing?:number;action?:FrameAction;still?:boolean;
}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const c=ref.current?.getContext('2d');
  if(!c)return;
  const sprite=new Image();
  const clock=actorClock(id,action),row=turnRow(action,facing);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=true,timer=0,start=0;
  function paint(){
   if(!active||!c)return;
   const now=performance.now();
   if(!start)start=now;
   const ms=(now-start)%clock.duration;
   const after=clock.frames.findIndex(key=>key.at>ms);
   const frame=still||reduced.matches?0:after<0?15:Math.max(0,after-1);
   c.clearRect(0,0,100,100);
   drawArmed(c,sprite,id,weapon,row,frame,0,0,100);
   if(!still&&!reduced.matches){
    const until=after<0?clock.duration:clock.frames[after].at;
    timer=window.setTimeout(paint,Math.max(16,Math.ceil(until-ms)));
   }
  }
  sprite.onload=paint;
  sprite.src='/pixel/turns/'+id+'.webp?v=spritegen109';
  return ()=>{active=false;sprite.onload=null;window.clearTimeout(timer)};
 },[id,weapon,facing,action,still]);
 return <canvas aria-hidden="true" ref={ref} data-hero={id} data-weapon={weapon} width={100} height={100} style={{...pixel,width:size,height:size}}/>;
}
