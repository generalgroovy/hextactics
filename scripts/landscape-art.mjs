// The cell order is shared with living-world-v16 and reactive-environment-v17.
// A reactive prop keeps its footprint and crown shape as the material changes.
import {canvas,paint,random} from './ink.mjs';
export const tileSize=64;
export function scenery(id,reactive=false){
 const type=reactive?[0,1,3,4][id%4]:id;
 const weather=reactive?Math.floor(id/4):-1;
 const g=canvas(tileSize),{line,rect,oval,taper,rod,mass,poly,dot}=g;
 const dice=random(67071+type*3141),n=k=>Math.floor(dice()*k);
 const {wood:B,iron:N,moss:G,sage:S,steel:M,water:U,ice:C,fire:F,dark:D}=paint;
 const leaf=[N,C,paint.air,D][weather]||({1:S,7:paint.earth,8:G,9:paint.ember,10:paint.sage,11:paint.moss,12:paint.air})[type]||G;
 const wood=weather===0?N:weather===1?M:B;
 function flame(x,y,h){
  taper(x,y,3,x-3,y-h,0,F[2]);taper(x,y-1,2,x+2,y-h+1,0,F[4]);line(x,y-1,x,y-h+5,F[5]);
 }
 if(type===0||type===1||(type>=7&&type<=12)){
  const pine=type===1||type===8||type===10||type===12;
  const stem=pine?3:6;
  for(let i=0;i<5;i++){
   const u=16+i*8;
   rod(32,50,3,u,59-n(4),1,wood);
  }
  rod(32,57,stem,31,21,3,wood);
  line(30,53,33,45,wood[1]);line(29,55,30,44,wood[4]);
  for(let i=0;i<8;i++){
   const d=i%2?1:-1,y=45-i*3;
   rod(32,y,2,32+d*(15-i),y-6,1,wood);line(32+d*(15-i),y-6,32+d*(17-i),y-11,wood[3]);
  }
  if(pine){
   rod(32,45,2,32,5,1,wood);
   for(let j=7;j>=0;j--){
    const r=6+Math.round(j*(type===10?1.5:2.55)),v=11+j*5;
    for(const d of [1,-1]){
     for(let k=0;k<3;k++){
      const end=32+d*(r-n(4)),y=v-5+k*3;
      poly(leaf[1],[32,y-8,end,y+2,end-d*6,y+1,end-d*3,y+4,32,y+1]);
      line(32,y-8,end,y+1,leaf[d<0?4:3]);
      for(let i=1;i<r;i+=2){
       const x=32+i*d,b=y-8+Math.round(i/r*8);
       taper(x,b+1,1,x+d*2,b+3+n(4),0,leaf[1+n(3)]);dot(x,b,leaf[d<0?5:3]);
      }
     }
    }
   }
   taper(32,13,4,32,2,0,leaf[3]);line(31,4,30,12,leaf[5]);
  }else{
   // Lay clusters from the shadow at the foot of the canopy to its upper rim.
   for(const [x,y,w] of [[35,33,14],[16,34,11],[48,34,10],[13,26,10],[51,24,9],[26,29,12],[39,24,13],[20,18,11],[45,16,10],[33,11,11]]){
    mass(x,y,w,8,leaf,2);
    for(let i=0;i<31;i++){
     const a=dice()*6.28,r=dice();
     const u=Math.round(x+Math.sin(a)*r*w),v=Math.round(y+Math.cos(a)*r*7);
     const hue=leaf[Math.min(5,1+n(2)+(v<y?1:0)+(u<x&&v<y?1:0))];
     oval(u,v,1+n(3),1+n(2),hue);
     if(u<x+2&&v<y){line(u-1,v-1,u,v-2,leaf[5]);dot(u+1,v,leaf[3])}
    }
    line(x-4,y+2,x+2,y+5,leaf[1]);
   }
  }
  if(!reactive){
   for(let j=0;j<6;j++){
    const u=n(40)+12,v=n(4)+55;
    taper(u,v,1.8,u+n(6)-3,v-4-n(5),0,G[3]);line(u,v-1,u+2,v-5,G[5]);
    if(j%2===0){rect(u,v-3,3,2,G[2]);rect(u,v-4,2,1,G[5])}
   }
   if(type===11){
    for(let i=0;i<30;i++){
     const x=11+n(40),y=19+n(20);
     taper(x,y,2,x+1,y+7+n(12),0,G[2]);line(x-1,y,x,y+9,G[4]);
    }
   }else if(type===9||type===7)for(let i=0;i<15;i++){
    const x=10+n(44),y=25+n(18);oval(x,y,2,1,paint.wine[3]);dot(x-1,y-1,paint.light[5]);
   }
  }
  if(weather===0)for(let j=0;j<7;j++)flame(14+n(32),22+n(18),7+n(12));
  if(weather===1)for(let j=0;j<9;j++){
   const x=16+n(32),y=32+n(11);taper(x,y,1,x,y+4+n(6),0,C[5]);
  }
 }else if(type===2||type===3){
  for(let j=0;j<24;j++){
   const x=11+n(40),v=53+n(6),h=10+n(type===3?25:14);
   taper(x,v,2,x+n(15)-7,v-h,0,leaf[2+n(3)]);
   if(j%5===0){line(x,v,x-2,v-h,leaf[4]);rect(x-3,v-h-3,3,5,type===3?B[4]:paint.light[5])}
  }
 }else if(type===13||type===14){
  for(const [x,y] of [[13,46],[35,54],[45,36]]){
   oval(x,y,12,5,paint.air[1]);oval(x,y-2,12,4,G[3]);line(x-9,y-4,x+2,y-5,G[5]);
   taper(x+3,y-2,1,x+13,y,3,paint.air[2]);
   if(type===13)for(let j=-1;j<2;j++)taper(x,y-3,3,x+j*6,y-9+(j*j*2),0,j===0?paint.bone[6]:paint.plum[5]);
  }
 }else if(type===4||type===5){
  const m=reactive?leaf:M;
  for(let row=0;row<(type===4?4:3);row++)for(let j=0;j<3;j++){
   const x=4+j*18,y=49-row*10;
   rect(x,y,17,9,m[2]);rect(x,y,17,2,m[4]);rect(x+1,y+2,2,5,m[3]);rect(x+1,y+7,15,2,m[1]);
   line(x+6,y,x+12,y+4,m[1]);rect(x+2,y+1,5,1,m[5]);
  }
 }else{
  for(const [x,y,w] of [[37,48,18],[21,52,10],[47,55,8]]){
   poly(M[1],[x-w,y,x-5,y-12,x+6,y-11,x+w,y+2,x+7,y+6,x-5,y+5]);
   poly(M[3],[x-w,y,x-5,y-12,x+6,y-11,x+3,y,x-6,y+3]);
   line(x-w,y,x-5,y-12,M[5]);line(x-4,y-10,x+6,y-11,M[4]);
  }
 }
 if(weather===2){oval(32,57,23,3,U[2]);line(10,57,24,57,U[5]);line(33,59,46,59,U[4])}
 // Low flowers and reeds are ground cover. Heavy contour ink makes them
 // read like rocks when the camera pulls back.
 return type===2||type===3?g.data:g.seal();
}
export function texture(index){
 const g=canvas(tileSize),{rect,line,poly}=g,dice=random(index*37+771);
 const n=k=>Math.floor(dice()*k);
 const {sage:S,steel:M,moss:G,wood:O,earth:E,ice:C,water:U}=paint;
 if(index!==2){
  const tone=index===8?U:index===9?paint.air:index===6?E:index===5?G:S;
  for(let j=0;j<13;j++){
   const x=n(62),y=n(62),r=3+n(10);
   g.oval(x,y,r,1+n(3),tone[j%3+2]);
   rect(x-r+1,y-2,r,1,tone[4]);
  }
 }
 if(index===2){
  for(let j=0;j<4;j++)for(let k=-1;k<3;k++){
   const x=k*32+(j%2)*16,y=j*16;
   rect(x,y,32,1,M[1]);rect(x,y+1,32,1,M[5]);
   rect(x,y,1,16,M[2]);rect(x+1,y+2,1,13,M[4]);
   for(let i=0;i<5;i++)rect(x+n(29),y+3+n(10),1+n(4),1,i%2?S[3]:M[4]);
   if(n(2))line(x,y,x+5,y+4,M[2]);
  }
 }else if(index===8||index===9){
  for(let j=0;j<19;j++){
   const x=n(56),y=n(63);rect(x,y,3+n(8),1,index===9?S[3]:U[2+n(2)]);
   if(j%3===0)rect(x+1,y-1,4+n(3),1,C[5]);
  }
 }else{
  const c=index===6?E:index===5?G:S;
  // Islands of colour and a few broken rims hold up when the ground is foreshortened.
  for(let i=0;i<6;i++){
   const x=7+n(44),y=4+n(55),wide=n(8);
   poly(c[3],[x-3,y,x+2,y-3,x+6+wide,y-3,x+9+wide,y,x+4,y+2,x-3,y+1]);
   rect(x+1,y-3,6+wide,1,c[4]);
   rect(x+4,y-4,2+wide,1,c[5]);
  }
  for(let i=0;i<24;i++){
   const x=n(58)+1,y=n(57)+3;
   rect(x,y,2+n(6),1,c[2+n(3)]);
   if(i%5===0){
    poly(c[3],[x-1,y,x+3,y-2,x+7,y,x+5,y+1]);line(x,y-1,x+3,y-2,index===6?O[5]:G[4]);
   }
   if(index!==6&&i%7===0){line(x,y,x-2,y-3,c[2]);line(x,y,x+1,y-4,c[4]);line(x+1,y,x+4,y-2,G[5])}
  }
 }
 return g.data;
}
