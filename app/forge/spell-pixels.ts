import type {Element} from '../../lib/forge/model.ts';
import {clamp,ease,type Point} from './projection.ts';

type Brush=CanvasRenderingContext2D;
const tau=Math.PI*2;
const colours:Record<Element,string[]>={
 water:['#071932','#0c4283','#1273d7','#13affc','#7deeff','#f1ffff'],
 fire:['#481121','#9b1f18','#ed3611','#ff7910','#ffcf38','#fffad7'],
 air:['#082834','#125649','#1b9665','#78dc7f','#c4ffac','#f6fff1'],
 earth:['#241827','#693620','#985033','#d78741','#ffc96e','#fff2c2'],
 dark:['#100d2b','#271346','#6531ad','#a650f1','#e688ff','#fff2ff'],
 light:['#572535','#ab4a1f','#e9841c','#ffbe26','#fff882','#ffffff']
};
type Kind=Element|'steam'|'mud'|'ice';
const palettes:Record<Kind,string[]>={...colours,
 steam:['#172d55','#385883','#638db4','#97c6dc','#d6f1f3','#fffdf3'],
 mud:['#2c2025','#543022','#915033','#c08a4d','#edbf72','#ffefb4'],
 ice:['#102042','#29518e','#357ec4','#69d9ff','#acfaff','#ffffff']
};
// Draw the head on a tiny integer grid. Shape carries the element even
// against the wrong coloured ground. The shielded core survives downscaling.
export function pixels(kind:Kind,index:number){
 const cells=new Int8Array(32*32).fill(-1);
 const set=(x:number,y:number,n:number)=>{
  const a=16+Math.round(x),b=16+Math.round(y);
  if(a>=0&&a<32&&b>=0&&b<32)cells[b*32+a]=n;
 };
 const disk=(x:number,y:number,r:number,n:number)=>{
  const w=Math.ceil(r);
  for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++)if(i*i+j*j<=r*r)set(x+i,y+j,n);
 };
 const a=index*tau/12;
 if(kind==='fire'){
  for(let j=0;j<3;j++){
   const x=j*5-5,h=j===1?17:j===2?12:9;
   for(let i=0;i<h;i++){
    const t=i/h,dx=x+Math.sin(a*2+t*5+j)*t*3;
    disk(dx,4-i,4.7*(1-t),2);
    disk(dx,5-i,3.8*(1-t),3);
   }
  }
  disk(0,5,7,3);disk(0,5,5,4);disk(0,6,3,5);
  for(let i=0;i<6;i++)disk(Math.cos(a+i*.6),4-i,2-i*.31,5);
  set(8,-10+2*Math.cos(a),4);set(-6,-11+2*Math.sin(a),3);
 }else if(kind==='water'||kind==='mud'){
  disk(0,0,10,1);disk(0,-1,9,2);disk(-1,-2,7,3);
  for(let i=0;i<35;i++){
   const angle=i*.13+a;
   disk(7*Math.cos(angle),7*Math.sin(angle),1.2+i*.058,i<24?4:5);
  }
  disk(1,1,5,2);disk(0,2,4,3);
  disk(-2,-3,2,5);disk(2,5,1.35,4);
  for(let i=0;i<3;i++)disk(Math.cos(i*2-a)*13,Math.sin(i*2-a)*12,i===0?1.6:1,4);
 }else if(kind==='earth'||kind==='ice'){
  for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){
   if(Math.abs(x)+Math.abs(y)>14||y< -9||x===10||x+y< -12)continue;
   set(x,y,y<-6?5:x< -5||y< -3&&x<6?4:y>7||x>6?1:x>4||y>4?2:3);
   if(x===Math.round(Math.sin(y*.55)*2+y*.53))set(x,y,1);
   if((x===-4||x===-2)&&y===-3)set(x,y,5);
  }
  for(let i=0;i<3;i++)disk(13*Math.cos(a+i*2.1),12*Math.sin(a+i*2.1),i===2?2:1,4);
 }else if(kind==='light'){
  for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){
   const u=Math.abs(x),v=Math.abs(y);
   if(u*v>12&&u+v>10)continue;
   set(x,y,u+v<7?5:u+v<11?4:3);
  }
  for(let i=0;i<4;i++){const phi=a+i*tau/4;disk(12*Math.cos(phi),12*Math.sin(phi),1.25,5)}
 }else if(kind==='steam'){
  for(const [x,y,r] of [[-7,1,6],[1,-3,8],[8,2,5],[0,4,7]]){
   const h=Math.sin(a+x)*1.3;
   disk(x,y+h,r,2);disk(x,y-1+h,r-1,3);disk(x-1,y-2+h,r-2,4);disk(x-2,y-3+h,r-3,5);
  }
 }else{
  if(kind==='dark'){disk(0,0,9,2);disk(1,-1,7,0)}
  for(let j=0;j<3;j++)for(let i=0;i<24;i++){
   const phi=j*tau/3+a+i*.093,r=3+i*.45;
   const x=r*Math.cos(phi),y=r*Math.sin(phi)*(kind==='air'?.76:1);
   disk(x,y,2.9-i*.11,2);disk(x,y-1,2.3-i*.09,i<9?5:4);
  }
  if(kind==='dark'){disk(0,0,5,0);set(0,-1,4);disk(-2,1,1,5)}
 }
 const rim=cells.slice();
 for(let i=0;i<1024;i++)if(cells[i]>=0){
  for(const j of [i-1,i+1,i+32,i-32])if(cells[j]===-1)rim[j]=0;
 }
 return rim;
}
const sheets=new Map<Kind,HTMLCanvasElement>();
function strip(kind:Kind){
 let sheet=sheets.get(kind);
 if(sheet)return sheet;
 sheet=document.createElement('canvas');sheet.width=384;sheet.height=32;
 const c=sheet.getContext('2d',{willReadFrequently:true})!;
 const bitmap=c.createImageData(384,32);
 const rgb=palettes[kind].map(col=>parseInt(col.slice(1),16));
 for(let k=0;k<12;k++){
  const src=pixels(kind,k);
  for(let i=0;i<src.length;i++)if(src[i]>=0){
   const n=rgb[src[i]],j=4*(i%32+k*32+(i>>5)*384);
   bitmap.data[j]=n>>16;bitmap.data[j+1]=(n>>8)&255;bitmap.data[j+2]=n&255;bitmap.data[j+3]=255;
  }
 }
 c.putImageData(bitmap,0,0);sheets.set(kind,sheet);
 return sheet;
}
export function readySpell(kind:Kind){strip(kind)}
export function emblem(c:Brush,p:Point,kind:Kind,t:number,size:number){
 const k=((Math.floor(t*12)%12)+12)%12;
 c.drawImage(strip(kind),32*k,0,32,32,p.x-size/2,p.y-size/2,size,size);
}
export function radiance(kind:Element){return colours[kind][4]}
// Each school has a different trajectory. The rim expands on the hit hex,
// then the secondary material falls, spirals in, or rises over the imprint.
export function spray(c:Brush,p:Point,kind:Element,t:number,size:number,full:boolean){
 if(t<=0||t>=1)return;
 const ink=colours[kind],reach=size*clamp(1-(1-t)**3),fade=c.globalAlpha;
 const n=full?10:6;
 for(let i=0;i<n;i++){
  const a=tau*i/n+.19,weight=.65+(i*13%9)*.043;
  let phi=a,r=reach*weight,z=4*Math.sin(Math.PI*t);
  if(kind==='water'||kind==='earth'||kind==='fire')z*=kind==='water'?6.6:kind==='earth'?3:7.5;
  if(kind==='dark'){phi-=t*2.45;r=size*(1-ease(t))*.93}
  if(kind==='air'){phi+=t*3.1;z*=4}
  const x=p.x+Math.cos(phi)*r,y=p.y+Math.sin(phi)*r*.58-z*weight;
  c.globalAlpha=fade*Math.min(1,(1-t)*3);
  if(kind==='earth'){
   const w=(1-t)*8+3;
   c.fillStyle=ink[0];c.fillRect(x-w*.5,y-w,w,w);
   c.fillStyle=ink[3];c.fillRect(x-w*.5+1,y-w,w-2,w*.68);
   c.fillStyle=ink[5];c.fillRect(x-w*.5,y-w,w-2,1.5);
  }else if(kind==='light'){
   c.fillStyle=ink[4];c.fillRect(x-1,y-7,2,14);c.fillRect(x-5,y-1,10,2);
   c.fillStyle='#fff';c.fillRect(x-2,y-2,4,4);
  }else{
   const sweep=kind==='dark'||kind==='air';
   for(let j=sweep?7:3;j>=0;j--){
    const angle=phi+(sweep?j*.055*(kind==='dark'?1:-1):0),length=r-(sweep?0:j*2);
    const side=j>=3?2:j?3:4;
    c.fillStyle=ink[j>=4?2:j?4:5];
    c.fillRect(Math.round(p.x+Math.cos(angle)*length),Math.round(p.y+Math.sin(angle)*length*.58-z*weight-j*(sweep?0:t*2-1)),side,side);
   }
  }
 }
 c.globalAlpha=fade;
}
