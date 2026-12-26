// Travel and contact are separate strips. Keep the centre on the resolver's ray.
import sharp from 'sharp';
import {canvas,paint,palette,random} from './ink.mjs';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const kinds=['fire','water','air','earth','light','dark','lightning','ice','storm','metal','radiance','void','steam'];
const ramps=[paint.fire,paint.water,paint.air,paint.earth,paint.light,paint.dark,paint.fire,paint.ice,paint.air,paint.steel,paint.light,paint.dark,paint.ice];
const TAU=Math.PI*2,n=80,count=16;
function effect(index,i,burst){
 const name=kinds[index],R=ramps[index],t=i/count,a=t*TAU,g=canvas(n),dice=random(1571+index);
 const {line,oval,poly,dot,rect,spark,taper}=g;
 const is=(...list)=>list.includes(name);
 function arc(cx,cy,w,h,start,end,ink,thick=0){
  let x=cx+w*Math.cos(start),y=cy+h*Math.sin(start);
  for(let j=1;j<=32;j++){
   const k=start+(end-start)*j/32,u=cx+w*Math.cos(k),v=cy+h*Math.sin(k);
   line(x,y,u,v,ink,thick);x=u;y=v;
  }
 }
 function fork(x,y,u,v,s){
  const chain=[x,y];
  for(let j=1;j<=5;j++){
   const q=j/6,b=Math.sin(j*23+s+Math.floor(i/2)*3.3)*5;
   chain.push(x+(u-x)*q+b,y+(v-y)*q-b*.5);
  }
  chain.push(u,v);g.path(R[3],chain,1);g.path(R[6],chain);
 }
 function shard(x,y,h,d,col){
  poly(col[2],[x-4,y,x+d-3,y-h+5,x+d,y-h,x+d+4,y-h+6,x+6,y,x,y+3]);
  poly(col[4],[x-3,y,x+d,y-h+1,x+d+1,y-h+9,x+1,y+1]);
  line(x-4,y-1,x+d,y-h,col[6]);line(x+d,y-h,x+d+4,y-h+6,col[5]);
 }
 function plume(x,y,h,seed){
  const b=Math.sin(a*2+seed)*4;
  for(let k=0;k<3;k++){
   const H=h*(1-k*.27),w=5-k;
   poly(R[2+k],[x-w,y,x-w-1,y-H*.5,x+b,y-H,x+1,y-H*.48,x+w,y-H*.65,x+w+1,y-2,x,y+3]);
  }
  taper(x,y,3,x+b,y-h*.47,0,R[6]);
 }
 function blade(cx,cy,angle,len){
  const u=Math.cos(angle),v=Math.sin(angle),x=cx+len*u,y=cy+len*v;
  poly(R[2],[cx+4*v,cy-4*u,cx+6*u+4*v,cy+6*v-4*u,x,y,cx+6*u-4*v,cy+6*v+4*u,cx-4*v,cy+4*u]);
  poly(R[4],[cx+4*v,cy-4*u,cx+6*u+4*v,cy+6*v-4*u,x,y,cx,cy]);
  line(cx+4*v,cy-4*u,x,y,R[6]);line(cx-3*v,cy+3*u,x,y,R[3]);line(cx,cy,x,y,R[5]);
 }
 function corona(x,y,r,num){
  for(let m=0;m<num;m++){
   const k=m*TAU/num+a*.5,s=Math.sin(k),c=Math.cos(k),l=r*(m%2?.61:1);
   taper(x+c*6,y+s*6,2,x+c*l,y+s*l,0,R[4]);
   line(x+c*7,y+s*7,x+c*l,y+s*l,R[6]);
  }
  arc(x,y,r*.54,r*.54,0,TAU,R[5]);
 }
 if(!burst){
  for(let j=0;j<7;j++){
   const p=(j/7+t)%1,x=33-p*30,y=40+Math.sin(j*7+a)*(8+p*3);
   if(is('light','radiance','dark','void'))line(x,y,x+2,y,R[4+j%3]);
   else if(is('earth','metal'))rect(x,y,2+j%3,2+j%2,R[2+j%3]);
   else taper(x,y,0,x+6,y+Math.cos(a+j)*2,1.3,R[3+j%3]);
  }
  if(is('fire')){
   for(let j=-1;j<2;j++){
    const y=40+j*6;
    taper(37,y,6,9+Math.sin(a+j)*6,y+Math.sin(2*a+j)*6,0,R[3]);
    taper(37,y,4,14+Math.cos(a+j)*7,y+Math.sin(2*a+j)*4,0,R[5]);
   }
  }else if(is('storm')){
   for(let j=0;j<3;j++){
    const k=j*TAU/3+a;
    arc(34,40,19,15,k,k+1.6,R[4],1);arc(34,39,19,15,k,k+1.6,R[6]);
   }
   fork(5,41,33,40,2);
  }else if(is('metal')){
   for(let j=0;j<4;j++)blade(40,40,a+j*TAU/4,18);
  }else if(is('radiance'))corona(40,40,18,8);
  else if(is('lightning')){
   fork(4,38,44,40,1);fork(22,42,38,45,2);
  }else if(is('earth','ice')){
   for(let j=0;j<5;j++){
    const x=38+Math.sin(a+j*1.257)*14,y=40+Math.cos(a+j*1.257)*11;
    if(name==='ice')taper(x,y,2,x-10,y+Math.sin(a+j)*4,0,R[5]);else shard(x,y,7,3,R);
   }
  }else if(is('light')){
   for(const d of [-1,1]){taper(41,40,4,41,40+d*(13+2*Math.cos(a)),0,R[5]);line(6,40+6*d,26,40+6*d,R[4])}
  }else{
   for(let j=0;j<3;j++){
    const k=a+j*TAU/3;
    arc(39,40,19,14,k,k+1.6,R[3],1);arc(39,39,19,14,k,k+1.3,R[5]);
    oval(39+19*Math.cos(k),40+14*Math.sin(k),2,2,R[6]);
   }
  }
  return g.seal();
 }
 const progress=Math.min(1,t*1.8),lift=Math.sin(t*Math.PI)**.72,expand=1-(1-progress)**3,fade=Math.min(1,(1-t)*3);
 const w=6+expand*29;
 for(let j=0;j<6;j++){
  const k=j*TAU/6+t*(index%2?1:-1);
  arc(40,48,w,w*.36,k,k+.94*fade,R[2],1);arc(40,47,w,w*.36,k,k+.91*fade,R[5]);
 }
 for(let j=0;j<11;j++){
  const angle=j*TAU/11+index,rad=(18+17*dice())*expand;
  const x=40+Math.cos(angle)*rad,y=45+Math.sin(angle)*rad*.58-(11+dice()*14)*lift;
  if(j%3===0&&t<.75)spark(x,y,2,R);
  else line(x,y,x+1,y-2,R[4+j%3]);
 }
 for(let j=-2;j<=2;j++){
  const x=40+j*11*expand,y=47+Math.cos(j*2)*4,h=(40-Math.abs(j)*8)*lift;
  if(is('fire'))plume(x,y,h+3,j*4);
  else if(is('earth')){
   const b=y-h*.66,u=x+j*2*lift;
   poly(R[2],[x-7,y,x-6,b+1,u+4,b-4,u+8,b+4,x+7,y-1,x,y+3]);
   poly(R[3],[x-6,b+1,u+2,b+6,x+2,y+2,x-7,y]);
   poly(R[5],[x-6,b+1,u+4,b-4,u+8,b+1,u+2,b+6]);
   line(x-6,b+1,u+4,b-4,R[6]);line(x+2,y,u+2,b+6,R[4]);
   g.path(R[1],[u+2,b+6,u-2,b+8,u,b+12]);
   rect(u+Math.cos(j)*5,b-9,3,3,R[4]);
  }else if(is('metal')){
   if(!j)for(let m=0;m<8;m++){
    const k=a+m*TAU/8,dx=Math.cos(k),dy=Math.sin(k);
    blade(40+dx*14*lift,38+dy*14*lift,k+1.05,19*lift+3);
   }
  }else if(is('ice'))shard(x,y,Math.max(7,h),j*3,R);
  else if(is('storm')){
   const k=a*1.6+j*TAU/5,p=(j+2)*6*lift,b=46-p;
   arc(40,b,10+p*.75,7,k,k+4.4,R[4],1);arc(40,b-1,10+p*.75,7,k,k+4.4,R[6]);
   if(!j&&t<.8)fork(49,b-20,34,52,1);
  }else if(is('radiance')){
   if(!j)corona(40,36,32*lift+2,16);
  }else if(is('lightning')){if(j%2===0&&t<.72)fork(x+Math.cos(j)*4,y-h-5,x,y,j)}
  else if(is('light')){
   taper(x,y,3*fade,x,y-h-5,0,R[4]);line(x,y,x,y-h,R[6]);spark(x,y-h,3,R);
  }else if(is('water')){
   for(const d of [-1,1]){
    const q=lift*Math.abs(j),u=x+d*5*q,v=y-h*.65;
    taper(x,y,5,u,v,2,R[3]);line(x+d*2,y,u,v,R[5],1);oval(u+d*3,v-4,2,3,R[6]);
   }
  }else if(is('steam')){
   for(let k=0;k<3;k++){
    const r=Math.max(2,Math.round((6+2*k)*lift));
    const u=x+Math.sin(a+j+k)*3,v=Math.max(r+4,y-5-t*(21+k*10)+Math.cos(j)*3);
    oval(u,v,r,r-1,R[3]);oval(u-1,v-2,r-1,r-2,R[5]);arc(u,v-1,r-1,r-1,3.8,5.5,R[6]);
   }
  }else if(is('air')){
   const k=a+j*1.1;
   arc(40,45-(j+2)*7*lift,w*.7,6,k,k+4,R[4],1);arc(40,44-(j+2)*7*lift,w*.7,6,k,k+3.8,R[6]);
  }else{
   const k=a*1.5+j*1.25,b=18*lift;
   arc(40,36,b+6,b+3,k,k+.9,R[3],2);arc(40,36,b+6,b+3,k,k+.85,R[5]);
   if(name==='void')oval(40,36,Math.round(b*.9),Math.round(b*.88),R[0]);
   else taper(x,y,3,40+j*5,y-h,0,R[2]);
  }
 }
 if(i<5)spark(40,39,11-i*2,R);
 return g.seal();
}
const width=n*count,height=n*kinds.length*2,raw=Buffer.alloc(width*height*4),colors=palette.map(p=>Buffer.from(p,'hex'));
for(let r=0;r<kinds.length*2;r++){
 const views=new Set();
 for(let i=0;i<count;i++){
  const pixels=effect(r%kinds.length,i,r>=kinds.length);
  views.add(pixels.toString('base64'));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)colors[pixels[y*n+x]].copy(raw,((r*n+y)*width+i*n+x)*4);
 }
 assert.equal(views.size,count,kinds[r%kinds.length]);
}
const target=fileURLToPath(new URL('../public/pixel/pocket/sorcery.png',import.meta.url));
if(process.argv.includes('--check'))assert.ok((await sharp(readFileSync(target)).ensureAlpha().raw().toBuffer()).equals(raw));
else writeFileSync(target,await sharp(raw,{raw:{width,height,channels:4}}).png().toBuffer());
console.log(count*kinds.length*2,'effect frames');
