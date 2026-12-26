import sharp from 'sharp';
import {random,paint,canvas,palette} from './ink.mjs';
import {fileURLToPath} from 'node:url';
import {writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dest=fileURLToPath(new URL('../public/pixel/pocket/',import.meta.url));
const dice=random(46278),int=n=>Math.floor(dice()*n),round=Math.round;
const width=640,height=412;
const raw=Buffer.alloc(width*height*4);
const colors=new Map();
function pixel(x,y,color){
 x=round(x);y=round(y);
 if(x<0||x>=width||y<0||y>=height)return;
 if(!colors.has(color))colors.set(color,Buffer.from(color+'ff','hex'));
 colors.get(color).copy(raw,(y*width+x)*4);
}
function block(x,y,w,h,col){for(let i=0;i<w;i++)for(let j=0;j<h;j++)pixel(x+i,y+j,col)}
function hash(x,y){
 let a=Math.imul(x,737113)^Math.imul(y,713623);
 a=Math.imul(a^(a>>>11),61783);return ((a^(a>>>16))>>>0)/4294967296;
}
function noise(x,y,n){
 const a=Math.floor(x/n),b=Math.floor(y/n),dx=x/n-a,dy=y/n-b;
 const lerp=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
 return lerp(lerp(hash(a,b),hash(a+1,b),dx),lerp(hash(a,b+1),hash(a+1,b+1),dx),dy);
}
function relief(x,y){
 return noise(x,y,51)*.49+noise(x,y,19)*.26+noise(x,y,7)*.14+noise(x,y,3)*.06+noise(x,y,103)*.23;
}
function channel(y){return 240+y*.33+44*Math.sin(y*.049)+12*Math.cos(y*.111)}
function inlet(x,y){
 return Math.abs(x-channel(y))<4+Math.max(0,y-256)*.095+Math.sin(y*.08)*3||
 Math.abs(y-168-Math.sin(x*.036)*22)<(x<channel(y)?3.1:0);
}
function sea(x,y){
 const u=(x-320)/337,v=(y-229)/312;
 return u*u+v*v+.27-relief(x,y)*.52>1;
}
const moor=['273843','354c4f','45625d','526f60','647e62','818958','ac985f'];
const ridge=['262d42','343951','404d64','536478','6c8694','a2b8bb','d3d8c6'];
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const d=relief(x,y);
 const water=sea(x,y),stream=inlet(x,y),tint=y<55+noise(x,y,29)*74?ridge:moor;
 const i=Math.min(6,Math.max(0,Math.floor(d*7-1+(hash(x,y)>.82?.49:0))));
 let col=tint[i];
 if(stream||water){
  const foam=!inlet(x,y+2)&&!sea(x,y+2)||!inlet(x+2,y)&&!sea(x+2,y);
  col=foam?'6d9e9c':noise(x*.34,y,7)>.65?'386881':stream?'295973':'193e58';
  if(hash(Math.floor(x/4),y)>.965)col='638d97';
 }else if(inlet(x,y+3)||sea(x,y+4)){col='171e30'}
 else if(inlet(x,y-2)||sea(x,y-2))col='a08e63';
 pixel(x,y,col);
}
function peak(x,y,h){
 for(let j=0;j<h;j++){
  const shape=j*.84+Math.sin(j*.49)*1.3,span=Math.floor(Math.max(0,shape));
  for(let k=-span;k<=span;k++){
   const fold=Math.sin((k/j||0)*14+y)*2+Math.sin(j*.4)*1.5;
   const snow=j+Math.abs(k)*.22<(.2+hash(x+k,4)*.26)*h;
   pixel(x+k,y-h+j,(k===-span||k===span)?'202d3f':snow?(k<fold?'d2ddd5':'7b97a8'):k<fold?ridge[3+Number(k<-j*.68)]:ridge[1+Number(k>j*.42)]);
  }
 }
}
function pine(x,y,h){
 block(x-2,y,7,2,'233942');
 block(x,y-h,1,h+1,'182837');
 for(let s=0;s<3;s++)for(let j=0;j<h*.41;j++){
  const k=Math.round(j*.68+s*.44),v=y-h+j+s*h*.24;
  block(x-k,v,k*2+1,2,'152b36');block(x-k+1,v,k,1,s===0?'567661':'3b614e');
  if(j>2)pixel(x-k,v,'859052');
 }
}
for(let j=0;j<320;j++){
 const x=int(width),y=8+Math.floor(j/320*122);
 if(!sea(x,y)&&!inlet(x,y)&&noise(x,y,27)>.4)peak(x,y,10+int(35));
}
for(let y=80;y<height;y+=2)for(let x=2;x<width;x+=3){
 if(!sea(x,y+3)&&!inlet(x,y)&&hash(x+151,y)>.69&&noise(x,y,29)>.57)pine(x,y,5+int(10));
}
for(let j=0;j<4;j++){
 const y=114+j*76;const x=channel(y);
 for(let k=-16;k<=16;k++){
  const v=y+round(k*k/90);
  block(x+k,v,1,7,'172534');block(x+k,v-1,1,5,k%4?'b58458':'77554b');
  if(k%6===0){block(x+k,v-4,2,11,'4a3e34');block(x+k,v-4,2,2,'efc175')}
 }
}
// Three bands of stepped relief, with two beacons flanking the mountain pass.
for(const x of [242,395]){
 block(x-8,20,16,24,'182432');block(x-5,20,8,19,'48516a');block(x-3,26,2,4,'ffb961');
 for(let i=0;i<16;i++)block(x-i*.58,6+i,i+1,1,i%4?'713f42':'bc7255');
 block(x-9,21,19,3,'232737');
}
const cell=40;
const atlas=Buffer.alloc(cell*cell*6*4);
function sign(id){
 const g=canvas(cell),{poly,rect,line,mass,oval,taper,spark}=g;
 const {iron:N,steel:S,leather:B,gold:G,air:A,fire:F,dark:D,wood:O,ice:C,wine:W}=paint;
 oval(20,33,16,4,N[0]);oval(19,31,15,4,N[2]);line(7,31,19,29,G[2]);
 if(id===0){
  for(const d of [1,-1]){
   const x=20-10*d,u=20+10*d;
   taper(x,30,2,u,6,0,S[2]);taper(x-1,29,2,u-1,6,0,S[5]);line(x,29,u,6,S[3]);line(x+1,27,u,6,S[6]);
   line(x+1*d,21,x+d*9,29,G[2],1);line(x+d,20,x+d*9,28,G[5]);line(x,30,x-d*2,33,B[4],1);
  }
  poly(S[3],[12,21,19,17,28,21,27,29,20,34,13,28]);line(13,21,20,18,S[5]);line(20,18,27,21,S[5]);line(20,19,20,31,C[5],1);line(15,24,24,24,C[4]);
 }else if(id===1){
  for(const d of [-1,1]){
   poly(W[3],[20,12,20+d*12,7,20+d*15,3,20+d*14,15,20+d*7,24,20+d*12,32,20,28]);
   line(20+d*14,6,20+d*11,14,W[5],1);
  }
  mass(20,20,11,10,W);rect(14,24,13,8,W[3]);rect(13,17,15,4,N[0]);
  line(14,17,18,19,F[5],1);line(26,17,22,19,F[5],1);line(20,12,20,22,G[4],1);
  for(let j=15;j<=26;j+=4)rect(j,25,2,7,N[0]);
 }else if(id===2){
  poly(A[2],[3,30,15,8,25,9,37,30]);poly(A[4],[3,30,15,8,26,30]);poly(N[1],[10,30,15,16,21,30]);
  line(13,5,26,30,G[5]);line(4,28,18,5,A[6]);
  line(25,33,35,31,O[3],1);taper(30,31,4,27,20,0,F[3]);taper(30,31,2,32,24,0,F[5]);
 }else if(id===3){
  rect(10,4,3,30,B[4]);line(11,5,11,32,G[5]);spark(11,5,3,G);
  poly(C[2],[13,7,25,6,36,11,30,15,34,22,23,19,13,22]);line(13,8,25,7,C[5]);
  rect(21,9,3,10,C[6]);rect(17,12,11,3,C[6]);
 }else if(id===4){
  const r=[2,4,5,3,4];for(let j=0;j<5;j++)rect(10+j*4,25-r[j],4,10,D[1]);
  poly(D[2],[20,3,30,15,20,29,9,16]);poly(D[4],[20,4,20,26,10,16]);line(10,16,20,4,D[6]);
  spark(20,15,6,D);spark(32,9,3,G);spark(7,22,2,G);
 }else{
  for(const x of [20,10,30]){
   const y=x===20?4:11;rect(x-5,y+7,11,29-y,N[1]);rect(x-4,y+7,6,26-y,S[3]);rect(x-2,y+12,3,5,G[5]);
   poly(G[3],[x-7,y+8,x,y-2,x+7,y+8]);line(x-6,y+7,x,y-2,G[6]);
  }
  rect(17,23,7,10,N[1]);line(18,23,22,23,G[4]);
 }
 return g.seal();
}
const inks=palette.map(p=>Buffer.from(p,'hex'));
for(let i=0;i<6;i++){
 const data=sign(i);
 for(let j=0;j<cell*cell;j++)inks[data[j]].copy(atlas,4*((j%cell)+i*cell+Math.floor(j/cell)*cell*6));
}
for(const [name,data,w,h] of [['march',raw,width,height],['landmarks',atlas,240,40]]){
 const path=dest+name+'.png';
 if(process.argv.includes('--check'))assert.ok((await sharp(readFileSync(path)).ensureAlpha().raw().toBuffer()).equals(data));
 else writeFileSync(path,await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer());
 console.log(name,w,h);
}
