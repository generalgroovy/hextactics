import type {WeaponId} from './weapons.ts';
import {stature} from './appearance.ts';
import {grips} from './weapon-grips.ts';
import {drawing,address,outline} from './weapon-ink.ts';

// Blade angles in degrees. The release key is always frame 8 of the
// champion's cast. Heavy heads trail the wrist by an extra frame.
const actions={
 saber:   {rest:22,wind: 2,release:43,follow:57,icon:31},
 trident: {rest:16,wind: 2,release:40,follow:29,icon:35},
 maul:    {rest:25,wind: 8,release:34,follow:54,icon:34},
 bow:     {rest:12,wind: 8,release:14,follow: 6,icon:27},
 staff:   {rest:17,wind: 3,release:32,follow:24,icon:32},
 sickle:  {rest:16,wind: 4,release:38,follow:58,icon:20}
};
const held:Record<string,string>={};
const motion=[0,.14,.53,.9,1,.95,.77,.44,0,-.17,-.37,-.43,-.29,-.18,-.09,-.03];
const fold=[0,0,.02,.08,.16,.26,.38,.50,.63,.74,.84,.93,.98,1,1,1];
const wave=(i:number)=>Math.sin(i*Math.PI/8);
const ease=(a:number,b:number,t:number)=>a+(b-a)*t*t*(3-2*t);
export type WeaponPose={
 id:WeaponId;x:number;y:number;side:number;reverse:boolean;behind:boolean;
 tilt:number;scale:number;pull:boolean;flare:number;hole:number;icon:boolean;fallen:boolean;
};
export function wrist(actor:string,row:number,frame:number){
 if(!Object.hasOwn(grips,actor))return;
 const bytes=held[actor]??(held[actor]=atob(grips[actor]));
 const i=32*row+2*frame;
 return {x:bytes.charCodeAt(i),y:bytes.charCodeAt(i+1),raised:bytes.charCodeAt(32*(row%6)+1)<48&&row%6===3};
}
export function armPose(actor:string,id:WeaponId,row:number,frame:number):WeaponPose|undefined{
 if(!Object.hasOwn(actions,id))return;
 const fist=wrist(actor,row,frame);
 if(!fist)return;
 const view=row%6,action=Math.floor(row/6),side=view<3?1:-1;
 // Maar's huge pauldrons sit behind his leading claw even in the rear guard.
 const behind=actor!=='maar_ihk'&&(view===2||view===3)&&!(action===4&&frame>=5);
 const size=stature(actor),arm=actions[id],bow=id==='bow';
 const scale=size.label==='Small'?.84:size.label==='Medium'?.94:1;
 // Northwest is a distinct painting with the fist up by the ear. Reverse
 // the grip for its high guard. The werewolf keeps both paws down.
 const reverse=fist.raised&&(id==='saber'||id==='sickle');
 const rest=arm.rest+[1,5,3,6,6,2][view];
 let angle=rest;
 const swung=arm.follow;
 if(action===0)angle+=wave(frame+view)*1.8;
 if(action===1)angle+=wave(frame+view*.15-3)*(bow?6:9);
 if(action===2){
  angle=frame<=4?ease(rest,arm.wind,frame/4):
   frame<=8?ease(arm.wind,arm.release,(frame-4)/4):
    frame<=10?ease(arm.release,swung,(frame-8)/2):ease(swung,rest,(frame-10)/5);
 }
 if(action===3)angle+=motion[frame]*(bow?13:19);
 if(action===4)angle=ease(rest,bow?-72:-88,fold[frame]);
 return {id,x:fist.x,y:fist.y,side,reverse,behind,tilt:Math.round(angle/2)*2,scale,
  pull:bow&&action===2&&frame>=3&&frame<=7,
  flare:action===2&&frame>4&&frame<=10?[1,1,2,3,2,1][frame-5]:0,
  hole:behind?0:size.label==='Large'?4:3,icon:false,fallen:action===4};
}
export function iconPose(id:WeaponId):WeaponPose{
 return {id,x:0,y:0,side:1,reverse:false,behind:false,tilt:actions[id].icon,
  scale:1,pull:id==='bow',flare:0,hole:0,icon:true,fallen:false};
}

// The face can sit forward of a gauntlet, particularly in side profile.
// Keep the leading eye above the shaft without covering a wing on the far edge.
export function faceMask(p:WeaponPose,row:number){
 if(p.behind||row>=24)return;
 const view=row%6,span=view===1||view===4?78:69;
 return {x:p.side>0?50:100-span,width:span-50,height:Math.min(p.y-8,43)};
}

export type Stamp={pixels:Uint32Array;width:number;height:number;left:number;top:number};
type Form={key:string;horizontal:number;downward:number;upward:number;co:number;si:number;scale:number;};

// Fit the weapon within the cel. Foreshorten a swing toward the viewer when
// the arm is fully extended. Keep the tail above the health gauge, except
// during the last collapse when that gauge has already gone.
export function form(p:WeaponPose):Form{
 const img=drawing(p.id,p.pull),rad=p.tilt*Math.PI/180;
 const co=Math.cos(rad),si=Math.sin(rad);
 const scale=p.scale;
 const facing=p.side>0?p.x:99-p.x;
 const dx=(co*img.maxX-si*(si<0?img.maxY:img.minY))*scale;
 const horizontal=p.icon?1:Math.min(1,(97-facing)/Math.max(dx,1));
 const top=(Math.max(si*img.minX,si*img.maxX)+co*img.maxY)*scale;
 const bottom=-(Math.min(si*img.minX,si*img.maxX)+co*img.minY)*scale;
 const downward=p.icon?1:Math.min(1,((p.fallen?95:83)-p.y)/Math.max(1,p.reverse?bottom:top));
 const upward=p.icon?1:Math.min(1,(p.y-3)/Math.max(1,p.reverse?top:bottom));
 const key=[p.id,p.side,+p.reverse,+p.behind,p.tilt,scale,+p.pull,p.flare,p.hole,horizontal,downward,upward].join('/');
 return {key,horizontal,downward,upward,co,si,scale};
}

// Sample into physical pixels at the same density as the 100×100 hero cell.
// A freshly inked contour joins the curves after rotation. The hand itself
// passes over the grip, with the whole forearm in front on rear facings.
export function rasterWeapon(p:WeaponPose,f:Form=form(p)):Stamp{
 const a=drawing(p.id,p.pull,p.behind&&!p.flare);
 const {scale,horizontal,upward,downward,si,co}=f;
 let x0=0,x1=0,y0=0,y1=0;
 for(const x of [a.minX-1,a.maxX+1])for(const y of [a.minY-1,a.maxY+1]){
  const i=(co*x-si*y)*p.side*horizontal*scale;
  const dy=(si*x+co*y)*scale*(p.reverse?-1:1);
  const j=dy*(dy<0?upward:downward);
  x0=Math.min(x0,Math.floor(i)-1);x1=Math.max(x1,Math.ceil(i)+1);
  y0=Math.min(y0,Math.floor(j)-1);y1=Math.max(y1,Math.ceil(j)+1);
 }
 const w=x1-x0+1,h=y1-y0+1,paint=new Uint32Array(w*h);
 const N=scale*horizontal;
 let left=w,right=0,top=h,bottom=0;
 for(let y=y0+1;y<y1;y++){
  const ry=y*(p.reverse?-1:1)/(scale*(y<0?upward:downward));
  for(let x=x0+1;x<x1;x++){
   const rx=x*p.side/N;
   const xx=Math.round(co*rx+si*ry),yy=Math.round(co*ry-si*rx);
   if(xx<a.minX||xx>a.maxX||yy<a.minY||yy>a.maxY)continue;
   const color=a.pixels[address(xx,yy)];
   if(!color)continue;
   const j=y-y0,i=x-x0;
   const gleam=p.flare&&yy<-7?Math.max(0,1.3*p.flare-Math.abs(yy-a.minY-8+xx*.36)):0;
   if(gleam){
    const glow=Math.floor(gleam*47);
    paint[j*w+i]=0xff000000|(Math.min(255,(color&255)+glow))|(Math.min(255,(color>>8&255)+glow)<<8)|(Math.min(255,(color>>16&255)+glow)<<16);
   }else paint[j*w+i]=color;
   left=Math.min(i,left);right=Math.max(i,right);top=Math.min(j,top);bottom=Math.max(j,bottom);
  }
 }
 const width=right-left+3,height=bottom-top+3,pixels=new Uint32Array(width*height);
 for(let y=top-1;y<=bottom+1;y++)for(let x=left-1;x<=right+1;x++){
  if(p.hole&&(x+x0)**2+(y+y0)**2<p.hole**2)continue;
  const i=y*w+x,color=paint[i];
  const edge=paint[i-1]||paint[i+1]||paint[i-w]||paint[i+w];
  pixels[(y-top+1)*width+x-left+1]=color||(edge?outline:0);
 }
 return {pixels,left:x0+left-1,top:y0+top-1,width,height};
}
