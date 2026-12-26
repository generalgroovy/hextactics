import {motion} from './performances.mjs';
import {canvas,clamp,foot,local,paint,release} from './ink.mjs';
const {ink:I,steel:S,iron:N,gold:G,bone:W}=paint;
const black=I[0];
function sigil(g,x,y,hues){
 const {p,l}=local(g,x,y);
 p(black,[-6,-1,0,-6,6,-1,0,7]);l(G[3],[-5,-1,0,-6,5,-1,0,6,-5,-1]);l(G[5],[-5,-1,0,-6,3,-3]);
 const a=hues.at(-1);
 p(a[3],[-3,0,0,-4,3,0,0,4]);l(a[5],[-2,0,0,-3,1,1]);g.dot(x,y-1,a[6]);
}
function horn(g,x,y,d,h,w,ramp){
 const {p,l}=local(g,x,y,d);
 p(ramp[1],[-3,1,w*.52,0,w,-h*.5,w,-h,w*.66,-h*.58,w*.26,-h*.39,0,-h*.41]);
 p(ramp[3],[-1,-h*.31,w*.31,-h*.33,w*.79,-h*.6,w,-h,w*.9,-h*.4,w*.41,-2,0,-1]);
 l(ramp[5],[0,-h*.41,w*.34,-h*.39,w*.72,-h*.62,w,-h]);
 l(ramp[2],[w*.32,-h*.33,w*.45,-2]);l(ramp[2],[w*.63,-h*.48,w*.73,-h*.29]);
}
function skull(g,pet,x,y){
 const {z,is,A,B,C,big}=pet,{rod,taper,line,dot}=g,{p,l,m}=local(g,x,y);
 const stag=is('stag'),bull=is('bison'),fox=is('fox'),cat=is('cat'),bird=is('heron','bird');
 const reptile=is('serpent','salamander','tortoise'),frog=is('toad');
 if(bull)horn(g,x+3,y-6,1,15,12,S);
 if(stag){
  for(const d of [1,-1]){
   const u=x+d*5;
   rod(u,y-7,2,u-5,y-15,2,W);rod(u-5,y-15,2,u-4+d*3,y-25,0,W);
   rod(u-4,y-15,2,u-12,y-19,1,W);taper(u-12,y-19,1,u-15,y-26,0,W[4]);
   taper(u-8,y-17,1,u-8,y-23,0,W[5]);taper(u-3,y-13,1,u+4,y-19,0,W[4]);
  }
 }
 if(fox||cat){
  const twitch=z.idle&&z.i===4?3:z.trail;
  p(A[0],[1,-7,7,-17+twitch,8,-3]);l(A[4],[1,-6,7,-16+twitch]);
  p(A[2],[-8,-5,-13,-18+twitch,-1,-10,0,-3]);l(A[5],[-9,-5,-13,-18+twitch,-2,-10]);p(A[0],[-10,-14+twitch,-4,-10,-6,-6]);
  l(B[4],[-9,-12+twitch,-8,-8,-7,-6]);
 }
 if(is('otter')){m(-8,-5,4,4,A);m(-8,-5,2,2,N)}
 if(bird||is('salamander','serpent')){
  for(let j=0;j<4;j++){
   const u=-14-j*2;
   p(j%2?B[3]:A[2],[1,-7,u,-16+j*4,-5,0]);l(j%2?B[5]:A[4],[0,-7,u,-16+j*4,-7,-7+j]);
  }
 }
 if(stag||bull)p(B[2],[-4,-3,-16,-11,-12,-4,-6,0]);
 m(0,0,bull?13:10,bull?11:8,A,3);
 if(bull){
  p(A[2],[-13,-7,-5,-11,5,-9,10,-4,6,-5,3,-1,1,-5,-6,0,-5,-5]);
  for(let j=0;j<4;j++)l(B[3+j%2],[-9+j*4,-10,-6+j*4,-6,-7+j*4,-4]);
  horn(g,x-6,y-3,-1,16,16,W);
 }
 if(fox||cat||is('otter')){
  p(A[3],[-9,-1,-3,-6,4,-7,9,-3,10,1,fox?17:13,4,12,8,2,8,-5,5,-12,6]);
  l(A[5],[-4,-7,5,-7,9,-3,10,1,fox?16:12,4]);
  p(W[3],[-12,1,-2,4,4,2,11,4,13,7,5,9,0,8,-5,12,-4,8,-12,8,-8,5]);
  p(W[4],[-9,2,0,5,7,3,10,5,2,7,-6,7,-4,5]);
  p(A[2],[-13,-5,3,-1,-2,4,-15,2,-9,0]);l(A[4],[-13,-5,-3,-2,2,0]);
  const u=fox?17:13;
  p(black,[u-4,4,u,3,u,6,u-4,8,u-5,6]);
  l(S[4],[u-3,4,u-1,4]);l(black,[2,4,6,6,u-4,6]);
  l(W[5],[6,6,7,8,8,6]);l(W[5],[10,6,11,7]);
  if(cat){l(B[1],[-4,-6,-1,-4,-3,-1]);l(B[1],[2,-7,4,-5,2,-3]);l(W[5],[3,4,-4,1])}
 }else if(bird){
  const long=is('heron');
  p(G[2],[3,0,8,-3,14,0,long?22:16,3,14,5,5,4]);
  p(G[4],[4,1,8,-2,14,1,long?22:16,3,8,2]);
  l(G[6],[6,0,9,-2,16,1]);l(black,[4,3,14,3]);
  if(!long)p(G[4],[12,1,16,3,14,8,13,4]);
  p(B[3],[-11,-2,-3,2,3,4,-4,10,-6,6,-11,9]);
  l(B[5],[-12,-2,-2,3,1,3]);
 }else if(bull||stag){
  p(A[2],[-5,-3,7,-7,13,6,8,12,-2,8]);
  p(A[4],[3,-5,6,-6,12,6,7,7]);m(7,8,7,4,bull?N:B,2);
  l(black,[4,6,5,8]);l(black,[11,7,10,8]);
  if(bull){l(G[4],[5,7,4,12,7,15,11,14,12,10,11,8]);l(G[6],[6,14,10,14]);p(A[1],[-8,4,4,11,-2,19,-2,14,-7,16])}
 }else if(reptile||frog){
  if(frog)m(-6,-5,5,6,B);
  p(A[3],[-7,-1,7,-5,13,0,14,5,9,9,-4,7]);p(A[4],[1,-3,6,-6,13,0,14,2,7,0]);
  l(A[1],[9,0,10,1]);l(black,[-5,1,3,4,13,4]);
  l(B[5],[-6,3,4,6,12,5]);
  if(is('serpent'))l(paint.wine[5],[9,5,13,7,16,6,18,8]);
  else for(let j=0;j<3;j++)line(x+j*4,y+3,x+j*4+1,y+5,W[5]);
  if(is('salamander'))for(let j=0;j<3;j++)taper(x-4,y+2,2,x-14,y+j*4-4,0,B[4]);
 }else{
  p(I[0],[-8,-5,0,-2,9,-5,4,5,0,10,-6,5]);l(B[4],[-6,-2,-2,1,0,7,4,1,7,-2]);
  l(B[5],[-5,-1,-2,1]);l(B[5],[2,1,6,-2]);
 }
 if(!is('garden','moth')){
  const u=frog?-5:bull?5:3,v=frog?-5:bull?0:-2;
  const {p,l}=local(g,x+u,y+v);
  p(I[0],[-6,-2,0,0,4,-1,1,2,-2,2]);l(A[5],[-7,-4,-2,-2,2,-2]);
  if(!z.blink){
   l(C[5],[-3,0,0,1,2,0]);dot(x+u,y+v+1,C[6]);dot(x+u-1,y+v,N[0]);
  }
  if(big)l(G[5],[-6,-6,-2,-4,5,-5]);
 }else if(!z.blink){
  for(const d of [-1,1])line(x+d*5,y-2,x+d*2,y,C[5],1);
  sigil(g,x,y-6,pet.hues);
 }
}
function paw(g,u,v,r,ramp,hoof,web){
 const {p,l}=local(g,u,v);
 p(ramp[0],[-r,-4,r,-4,r+4,-1,r+4,0,-r,0]);
 p(ramp[2],[-r,-4,r-1,-5,r+2,-2,0,-1,-r,-2]);
 l(ramp[4],[-r,-4,0,-5,r,-4]);
 for(let j=0;j<3;j++){
  const q=j*2-r+1;
  l(hoof?N[2]:web?ramp[5]:W[4],[q,-3,q+2,-1,q+(web?4:2),0]);
 }
}
// Haunch, elbow and ankle occupy separate joints. Opposite pairs land together.
function runner(g,a,x,y){
 const {z,is,A,B,C,big}=a,{line,oval,mass,taper,rod}=g;
 const bull=is('bison'),stag=is('stag'),fox=is('fox'),long=is('otter','salamander');
 const high=stag||bull,base=foot-(z.cast&&z.i===3?3:0);
 const w=bull?8:stag?4:long?4:5;
 const tail=z.walk?Math.round(6*z.swing):z.trail*2;
 const {p,l}=local(g,x,y);
 if(fox||is('cat')||long){
  const ty=-18-tail;
  if(fox){
   p(A[1],[-6,4,-22,4,-34,-2,-40,-12,-39,ty-6,-30,ty,-25,-10,-19,-6,-12,-4]);
   p(A[3],[-9,1,-22,0,-32,-4,-37,-11,-36,ty,-27,-13,-22,-7,-11,-5]);
   p(B[4],[-36,-10,-40,ty-7,-36,ty-2,-30,ty-8,-30,ty+2,-25,-15,-28,-8,-31,-12,-33,-7]);
   p(A[5],[-36,-10,-38,ty-4,-35,ty+1,-31,ty-4,-32,ty+4,-30,-12]);
   l(A[4],[-31,-8,-25,-3,-18,-2]);
   for(let j=0;j<3;j++)l(B[4+j%2],[-26-j*3,-9-j*3,-29-j*3,-15-j*3-tail]);
  }else{
   rod(x-11,y+2,5,x-30,y+1,3,A);
   rod(x-29,y+1,3,x-36,y-9,3,A);
   rod(x-36,y-8,3,x-35,y+ty,2,B);
   taper(x-35,y+ty,4,x-26,y+ty-5,0,B[4]);
   line(x-38,y-8,x-35,y-7,A[1]);
  }
 }else{
  rod(x-14,y-5,2,x-28,y+1,1,A);
  taper(x-28,y+1,3,x-31,y+10-tail,0,B[2]);
 }
 function leg(d,front){
  const stride=z.step*d*(front?1:-1);
  const u=x+(front?14:-14)+4*d;
  const bottom=Math.min(79,base-(z.walk?7*Math.max(0,z.cycle*d*(front?1:-1)):0));
  const ankle=u+(front?d*2:-3+d*2)+stride*6+z.fold*(front?-2:2);
  const mid=Math.min(y+(high?14:long?6:9),bottom-4);
  const knee=u+(front?-4:5)+stride*4;
  rod(u,y,w,knee,mid,w-1,A,d<0?3:2);
  if(!front){
   rod(knee,mid,w-1,ankle-3,mid+4,w-2,A,d<0?3:2);
   rod(ankle-3,mid+4,w-2,ankle,bottom-1,2,B,d<0?3:2);
  }else rod(knee,mid,w-1,ankle,bottom-1,2,B,d<0?3:2);
  line(ankle-3,bottom-6,ankle+2,bottom-6,A[1]);
  paw(g,ankle,bottom,stag?2:bull?5:3,A,high,long);
 }
 leg(1,false);leg(1,true);
 mass(x-11,y,12,bull?13:8,A,3);mass(x+6,y-1,15,bull?17:9,A,3);
 p(B[2],[-18,2,5,4,13,-1,19,3,9,9,-6,6]);
 p(B[4],[-8,4,4,4,17,-1,9,7]);
 if(!high){
  for(let j=0;j<5;j++){
   const u=-15+j*6;
   p(j%2?A[2]:B[2],[u,-7,u+5,-6,u+3,-2,u+2,1]);
   l(A[4],[u,-7,u+4,-8,u+7,-7]);
  }
 }
 leg(-1,false);leg(-1,true);
 const hx=clamp(x+(high?19:24)+z.lift*.24,20,76);
 const hy=Math.min(68,Math.max(high?28:20,y-(stag?22:bull?7:long?3:8)-Math.trunc(z.lift*.5)+z.fold*3));
 rod(x+10,y-4,bull?12:8,hx-2,hy+2,stag?5:7,A);
 if(high||fox){
  for(let j=0;j<6;j++){
   const dx=x+(bull?2:9)+j*2;
   const h=bull?15:stag?13:8;
   taper(dx,y-5,4,dx-3,y+h-j%2*4,0,j%2?B[2]:A[3]);
   line(dx-1,y-2,dx-3,y+h-5,A[4]);
  }
 }
 if(bull||stag||big){
  const {p,l}=local(g,x+4,y-5);
  p(N[1],[-10,-3,-6,-10,4,-11,11,-3,7,6,-1,9,-9,6]);
  p(B[2],[-8,-4,-4,-9,4,-10,9,-3,4,4,-1,6,-8,3]);l(G[4],[-9,-3,-5,-10,4,-11,11,-3,7,6,-1,9,-9,6]);
  l(B[5],[-6,-5,-2,-8,4,-7]);sigil(g,x+4,y-6,a.hues);
 }else{
  line(hx-9,hy-3,hx-13,hy+6,N[1],1);line(hx-8,hy-3,hx-12,hy+6,G[4]);
 }
 if(fox||is('salamander')){
  for(let j=0;j<4;j++){
   const rise=j%2===0?10:6;
   taper(x+5*j-3,y-7,3,x+5*j-7-z.trail,y-9-rise,0,A[3]);
   taper(x+5*j-3,y-8,2,x+5*j-5-z.trail,y-8-rise,0,C[5]);
  }
 }
 if(stag)for(let i=0;i<4;i++)oval(x-16+i*3,y-4+i%2*2,1,1,C[4]);
 skull(g,a,hx,hy);
}

function winged(g,a,x,y){
 const {z,A,B,C,is}=a,{line,taper,rod,mass,oval}=g;
 const moth=is('moth'),heron=is('heron');
 const beat=z.walk||z.cast?Math.round(11*z.cycle):Math.round(4*z.wave);
 const {p,l}=local(g,x,y);
 if(heron)for(const d of [-1,1]){
  const u=x+3*d,v=foot-(z.walk?1+5*Math.max(0,d*z.cycle):1);
  rod(u,y,2,u-5,y+13,1,G);
  line(u-5,y+13,u,v-2,G[3],1);line(u-6,y+12,u-1,v-2,G[5]);
  line(u,v-2,u+8,v-1,G[1],1);line(u,v-2,u+6,v-1,G[4]);
 }
 if(!moth)for(let j=0;j<4;j++){
  const u=-26-j*2;
  p(A[2+j%2],[-7,-1,u,6+j*3,-17,9+j,-3,6]);l(B[4],[u,6+j*3,-12,7]);
 }
 for(const d of [-1,1]){
  const {p,l}=local(g,x,y,d);
  if(moth){
   const h=Math.max(5-y,-29-beat);
   p(N[0],[1,-10,21,h,41,h-3,36,h+14,31,-2,20,7,30,17,31,26,16,16,7,15,2,9]);
   p(B[2],[4,-9,23,h+2,40,h-2,33,h+15,29,-3,12,8]);
   p(A[3],[5,-7,26,h+6,37,h+1,19,-3,10,4]);
   for(let j=0;j<5;j++){
    const u=19+4*j;
    l(B[4],[6,1,u,h+15-j*3]);l(A[1],[7,2,u,h+17-j*3]);
   }
   p(A[2],[4,4,19,4,26,15,30,24,17,13,9,14]);l(C[4],[4,3,20,6,25,15,16,11,9,13]);
   l(C[5],[3,-12,18,h+2,33,h-2]);l(C[4],[6,5,26,0,34,h+14]);
   const u=x+24*d;
   oval(u,y-10,6,6,A[1]);oval(u,y-11,4,5,B[4]);oval(u,y-11,3,4,N[0]);line(u,y-13,u,y-10,C[5]);
   taper(x+d*5,y-12,2,x+d*12,y-27-beat,0,C[5]);
   taper(x+3*d,y+9,2,x+d*7,y+24,0,C[4]);
  }else{
   const h=-16-beat+(d===1?2:0);
   for(let j=0;j<7;j++){
    const u=38-j*3,v=h-10+j*5;
    p(A[1],[3,0,12,h,u,v,u-5,v+6,7,6]);
    p(j%2?B[3]:A[3],[6,0,14,h+3,u-1,v+2,u-8,v+6]);
    l(j%2?B[5]:A[4],[9,-4,u-1,v+1,u-6,v+4]);
   }
   p(A[2],[1,1,7,h+4,18,h-4,32,h-5,18,h+7,9,4]);
   l(B[5],[4,-5,9,h+2,18,h-3,30,h-5]);
   for(let j=0;j<4;j++)p(A[4],[7+j*3,h+6-j*2,16+j*3,h-j,9+j*3,h+12-j*2]);
  }
 }
 mass(x,y,moth?6:10,13,A);
 if(moth){
  for(let j=0;j<4;j++)l(B[5],[-5,j*3,0,j*3+2,5,j*3]);
 }else{
  if(!heron)for(const d of [-1,1]){
   const u=x+5*d,v=y+15;
   rod(u,y+7,3,u+1,v,1,G);for(let j=-1;j<2;j++)line(u,v,u+4+j*3,v+4-Math.abs(j)*2,W[4]);
  }
  for(let j=0;j<4;j++)p(B[4-j%2],[-5,-6+j*4,2,-2+j*4,8,-6+j*4,2,1+j*4]);
 }
 const hx=x+(moth?0:heron?17:11),hy=y-(moth?9:heron?17:8)-Math.trunc(z.lift/3);
 if(heron){rod(x+4,y,5,x+6,y-9,5,B);rod(x+6,y-9,5,hx,hy,4,B)}
 skull(g,a,hx,hy);
}
function crawler(g,a,x,y){
 const {z,A,B,C,is}=a,{line,oval,rod,taper,mass}=g;
 const {p,l}=local(g,x,y);
 if(is('serpent')){
  const h=21+z.trail;
  rod(x-15,y,4,x-29,y-4,3,A);rod(x-29,y-4,4,x-32,y-h,2,A);
  taper(x-32,y-h,4,x-27,y-h-8,0,C[4]);
  for(let j=0;j<2;j++){
   const k=y+3-j*9;
   mass(x,k,27-j*6,7,A);oval(x,k-3,17-j*6,3,I[0]);
   for(let u=-18+j*4;u<=18-j*4;u+=6){
    line(x+u,k,x+u+4,k+4,B[4]);line(x+u+4,k+4,x+u+6,k+2,A[1]);
   }
  }
  const u=x+11+z.lift*.6,v=y-30+z.fold*5;
  rod(x+5,y,8,x+4,y-15,7,A);rod(x+4,y-15,7,u,v,6,A);
  for(let j=0;j<4;j++)line(x+3,y-j*4,x+12,y-2-j*4,B[5]);
  p(A[1],[2,-22,-9,-18,-17,-29,-10,-39,8,-37,17,-29,14,-21]);
  p(B[3],[1,-22,-8,-21,-14,-30,-7,-37,9,-35,7,-31]);l(C[5],[0,-24,-8,-26,-10,-32,-5,-35,3,-32]);
  sigil(g,x-6,y-30,a.hues);skull(g,a,u,v);
 }else if(is('garden')){
  for(const d of [-1,1]){
   const {p,l}=local(g,x,y,d);
   for(let j=0;j<4;j++){
    const t=19+j*6,h=-25+j*6-z.trail;
    p(A[1],[2,1,t,h-10,t-3,h+5,9,7]);p(B[3],[3,0,t,h-9,t-7,h+3,6,4]);
    l(A[5],[3,2,t-6,h+1,t,h-10]);
   }
   rod(x,y+5,7,x+d*19,y+10,4,paint.wood);
   rod(x+d*19,y+10,4,x+22*d,foot-4,3,paint.wood);paw(g,x+22*d,foot-1,4,A,true);
   taper(x+12*d,y-2,3,x+d*31,y+10,0,C[4]);
  }
  mass(x,y,13,14,A);
  for(let j=0;j<7;j++){
   const u=x-12+j*4;
   taper(u,y-3,3,u+2,y+22-Math.abs(j-3)*3,0,j%2?A[2]:B[3]);
  }
  skull(g,a,x,y-8);sigil(g,x,y+5,a.hues);
 }else{
  const rock=is('tortoise'),height=rock?17:10;
  mass(x-6,y-5,23,height,A);
  if(rock){
   for(let j=0;j<5;j++){
    const u=-24+j*9,v=-height+Math.abs(j-2)*3;
    p(A[1],[u-5,-2,u-5,v,u,v-8,u+5,v,u+5,-1]);
    p(B[3],[u-4,-3,u-4,v,u,v-7,u+4,v-1,u+4,-3]);
    l(B[5],[u-4,-4,u-4,v,u,v-7,u+1,v+2]);l(A[2],[u,v+2,u+4,v]);
    if(j%2===0)sigil(g,x+u,y+v+4,a.hues);
   }
   l(G[4],[-28,-5,-9,-1,15,-5],1);l(N[0],[-27,-2,-8,2,15,-2]);
  }else{
   for(let j=0;j<5;j++)taper(x-25+j*7,y-7,4,x-30+j*7,y-14-j%2*4,0,B[4]);
   mass(x-20,y,11,9,B);mass(x-23,y,9,7,A);
  }
  for(const d of [-1,1]){
   const v=foot-(z.walk?5*Math.max(0,d*z.cycle):0)-(rock?0:Math.max(0,z.rise));
   const u=x+(d>0?8:-18);
   rod(u,y-1,6,u+d*6,v-3,4,A);
   paw(g,u+d*7,v,5,B,false,!rock);
  }
  skull(g,a,x+(rock?20:14),y-(rock?5:10)-Math.floor(z.lift*.4));
 }
}
export function creature(c,row,i){
 const is=(...types)=>types.includes(c.family);
 const big=c.strengthClass==='greater',heavy=is('tortoise','bison');
 const gait={fox:'goblin',otter:'imp',tortoise:'basalt',bird:'sylph',moth:'moon',cat:'wolf',heron:'elf',salamander:'fiend',toad:'anuran',stag:'seer',serpent:'weaver',bison:'elder',garden:'druid'};
 const z=motion(gait[c.family],[0,8,3,6,7][row],i,true);
 const accent=(c.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0)%9)/9;
 z.blink=row===0?i===Math.floor(6+accent*9):z.blink;
 z.step*=.78+accent*.34;
 z.rise=Math.round(z.rise*(.76+accent*.2));
 z.lift=Math.round(z.lift*(.74+accent*.28));
 z.trail=clamp(z.trail+Math.round(Math.cos(z.angle+accent*6)),-2,3);
 const hues=c.elements.map(e=>paint[e]);
 const A=hues[0],B=hues[1]||A,C=hues[2]||B;
 const a={is,big,z,A,B,C,hues};
 const g=canvas(),x=47+clamp(z.shift,-4,4);
 const h=is('stag')?33:is('bison')?31:is('moth')?32:is('heron')?28:is('bird')?27:is('garden')?24:is('tortoise')?13:is('serpent','toad')?11:is('otter','salamander')?14:21;
 const y=Math.min(is('garden','moth')?64:heavy?70:71,foot-h-Math.max(-Math.floor(h*.55),z.rise)+(big?-2:0));
 if(is('moth','bird','heron'))winged(g,a,x,y);
 else if(is('serpent','tortoise','garden','toad'))crawler(g,a,x,y);
 else runner(g,a,x,y);
 // A different gem for each actual ingredient, in grimoire order.
 if(c.elements.length>1){
  const u=x-(is('tortoise')?5:0),v=Math.min(75,y+(is('tortoise')?-3:is('stag','bison')?-9:1));
  g.line(u-8,v-1,u+7,v+1,N[0],2);g.line(u-8,v-2,u+7,v,G[3]);
  hues.forEach((h,j)=>{const a=u-7+j*3,b=v+(j>2?1:0);g.rect(a,b-1,2,3,h[3]);g.rect(a,b-1,2,1,h[6])});
 }
 release(g,z,x+25,y-12,C);
 return g.seal();
}
