// Palette-indexed, hard-edged sprite drawing. Each ramp runs from shadow to rim light.
const ramps={
 ink:'090d17 111623 1c2231 303544 495368 6d7990 9eabc1',
 steel:'101621 222f44 3c5066 617993 94aec0 bcd5da f2f0d9',
 iron:'0c101b 171e2a 283040 394459 59677b 93a1a6 d0d4c6',
 gold:'251925 5b3825 946132 c28a43 e4b860 f8de97 fff1c0',
 leather:'1c141e 392430 5b3733 82503b b9794c d6975e ffce89',
 wood:'151420 33272b 544034 82603c aa824b cbab69 e6c58e',
 skin:'281926 583038 8e4d44 b56b53 d99369 edb78b ffdbab',
 bone:'2a2029 5c4740 907353 b49b72 d1bd8f efe0b7 fff7d5',
 ash:'171520 383040 635260 91767c b79592 d4b7aa f9e0ca',
 wine:'210f20 431429 701d32 a6293a ce473b e76a47 ffab65',
 fire:'2d101a 681826 a93220 d6571b fd9122 ffd062 fff5b2',
 water:'0a172a 102d4c 184d74 216f9e 339ac5 65d5e0 c2faf0',
 earth:'231922 493028 775339 a47947 c69754 e4c079 ffe4ac',
 air:'0c202a 123743 17605c 2f8774 50b590 94dab5 d8ffe7',
 light:'28212c 63422d 98652f c8903e eaba51 ffdf79 fffbd9',
 dark:'170f2b 321e50 583479 7751ac a374d9 d4a2ff f7deff',
 moss:'101d22 1e3530 345044 527044 7c944c a9b95d d7da85',
 ember:'221425 4a1f2c 772d36 a14535 cd673d e6914a ffc772',
 ice:'141a2e 253855 365481 4c81a1 7cacc4 aeddda effff5',
 plum:'1b1024 311a3b 552951 823764 b75a81 e68899 f4c2b9',
 sage:'121a21 203132 354642 506458 768875 97a592 c4c6a9',
 sand:'211d29 433139 624744 89604e a47a5f c79a75 e5bf92'
};
export const palette=['00000000'];
export const paint={};
for(const [name,ramp] of Object.entries(ramps)){
 paint[name]=ramp.split(' ').map(hex=>palette.push(hex+'ff')-1);
}
export const cell=96,margin=2,foot=78;
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const hash=s=>Array.from(s).reduce((a,c)=>(Math.imul(31,a)+c.charCodeAt(0))>>>0,137);
export function random(seed){
 let v=seed;
 return ()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
}
const round=Math.round;
export function canvas(n=cell){
 const data=Buffer.alloc(n*n),ink=paint.ink[0];
 function dot(x,y,c){
  x=round(x);y=round(y);
  if(x>=0&&y>=0&&x<n&&y<n)data[y*n+x]=c;
 }
 function row(x,u,y,c){
  y=round(y);
  if(y<0||y>=n)return;
  const a=Math.max(0,round(x)),b=Math.min(n-1,round(u));
  if(a<=b)data.fill(c,y*n+a,y*n+b+1);
 }
 function rect(x,y,w,h,c){for(let j=0;j<h;j++)row(x,x+w-1,y+j,c)}
 function line(x,y,u,v,c,r=0){
  const k=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
  for(let i=0;i<=k;i++){
   const a=x+(u-x)*i/k,b=y+(v-y)*i/k;
   if(r)rect(a-r,b-r,2*r+1,2*r+1,c);else dot(a,b,c);
  }
 }
 function path(c,a,r=0){for(let i=2;i<a.length;i+=2)line(a[i-2],a[i-1],a[i],a[i+1],c,r)}
 function poly(c,a){
  let lo=n,hi=0;
  for(let i=1;i<a.length;i+=2){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}
  const scan=[];
  for(let y=Math.max(0,Math.ceil(lo));y<=hi&&y<n;y++){
   scan.length=0;
   for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
    if((a[i+1]<=y)!==(a[j+1]<=y))scan.push(a[i]+(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1]));
   }
   scan.sort((a,b)=>a-b);
   for(let j=0;j<scan.length-1;j+=2)row(scan[j],scan[j+1],y,c);
  }
  path(c,a);line(a.at(-2),a.at(-1),a[0],a[1],c);
 }
 function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++){
   const k=w*Math.sqrt(Math.max(0,1-j*j/((h+.28)*(h+.28))));
   row(x-k,x+k,y+j,c);
  }
 }
 // Split light and dark facets; a short strip of reflected light on the shadow side.
 function mass(x,y,w,h,ramp,base=3){
  for(let j=-h;j<=h;j++){
   const k=w*Math.sqrt(Math.max(0,1-j*j/((h+.28)*(h+.28))));
   const a=clamp(base-(j>h*.55?2:j>0?1:j< -h*.7?-1:0),1,4);
   row(x-k,x+k,y+j,ramp[a-1]);
   row(x-k*.94,x+k*.45-j*.14,y+j,ramp[a]);
   if(j<h*.36)row(x-k*.85,x-k*.14-j*.23,y+j,ramp[a+1]);
   if(j<-h*.69)row(x-k*.76,x-k*.1,y+j,ramp[a+2]);
   if(j>0&&j<h*.55)dot(x+k,y+j,ramp[a]);
  }
 }
 function taper(x,y,w,u,v,r,c){
  const k=Math.max(.001,Math.hypot(u-x,v-y)),dx=(v-y)/k,dy=(x-u)/k;
  poly(c,[x-w*dx,y-w*dy,x+w*dx,y+w*dy,u+r*dx,v+r*dy,u-r*dx,v-r*dy]);
 }
 function rod(x,y,w,u,v,r,ramp,light=3){
  taper(x,y,w,u,v,r,ramp[0]);
  taper(x-.3,y-.3,w*.84,u-.3,v-.3,r*.85,ramp[light-1]);
  taper(x-w*.27,y-w*.18,w*.51,u-r*.26,v-r*.18,r*.56,ramp[light]);
  taper(x-w*.53,y-w*.41,w*.15,u-r*.5,v-r*.32,r*.21,ramp[light+1]);
 }
 function spark(x,y,r,c){
  x=clamp(x,r+2,n-r-3);y=clamp(y,r+2,n-r-3);
  line(x-r,y,x+r,y,c[4]);line(x,y-r,x,y+r,c[4]);
  rect(x-1,y-1,3,3,c[5]);line(x,y-2,x,y+2,c[6]);dot(x-1,y,c[6]);
 }
 function seal(){
  const raw=Buffer.from(data);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x;
   if(raw[i])continue;
   if((x&&raw[i-1])||(x<n-1&&raw[i+1])||raw[i-n]||raw[i+n])data[i]=ink;
  }
  return data;
 }
 return {data,dot,row,rect,line,path,poly,oval,mass,taper,rod,spark,seal};
}
export function local(g,x,y,d=1){
 const points=a=>a.map((v,i)=>i%2?y+v:x+d*v);
 return {
  p:(c,a)=>g.poly(c,points(a)),l:(c,a,r)=>g.path(c,points(a),r),
  m:(a,b,w,h,ramp,k)=>g.mass(x+d*a,y+b,w,h,ramp,k),
  pix:(a,b,c)=>g.dot(x+d*a,y+b,c)
 };
}
// Feet, torso, head and trailing cloth each follow a separate time curve.
// Column 3 of cast is the release frame the battle engine waits for.
export function pose(row,i,weight){
 const idle=row<3,cast=row>=3&&row<6,hit=row===6,out=row===7,walk=row>=8;
 const view=walk?row-8:row%3,heavy=weight==='heavy',light=weight==='light';
 const shift=cast?(heavy?[0,-2,-4,4,2,0]:[0,-2,-4,6,3,0])[i]:hit?[0,-4,-7,-3,-1,0][i]:out?[0,-3,-4,-6,-8,-8][i]:0;
 const rise=walk?[0,light?4:2,1,0,light?4:2,1][i]:cast?[0,-2,-5,heavy?0:4,1,0][i]:hit?[0,2,1,-2,0,0][i]:out?[0,2,-1,-12,-23,-34][i]:idle?[0,1,1,1,0,0][i]:0;
 const lift=cast?[0,3,8,15,7,0][i]:hit?[0,3,5,2,0,0][i]:out?[0,-3,-5,-6,-10,-12][i]:0;
 const trail=idle?[0,1,2,1,0,-1][i]:walk?[0,2,3,1,2,3][i]:cast?[0,-1,-2,5,8,2][i]:out?-3:0;
 const step=walk?[1,1,0,-1,-1,0][i]:0;
 return {i,idle,cast,hit,out,walk,side:view===1&&!out,back:view===2,shift,rise,lift,trail,step,
  blink:out||hit&&i>0&&i<4||idle&&i===5,fold:out?[0,0,0,1,2,3][i]:0};
}
export function release(g,z,x,y,glow){
 const {spark,line,taper}=g;
 if(z.cast&&z.i===2)spark(x+2,y-5,4,glow);
 if(z.cast&&z.i===3){
  const u=clamp(x+5,16,79),v=clamp(y-5,16,63);
  for(let i=0;i<5;i++){
   const a=i*1.17-.43;
   taper(u+8*Math.cos(a),v+8*Math.sin(a),1.2,u+14*Math.cos(a),v+14*Math.sin(a),0,glow[5]);
  }
  spark(u,v,8,glow);
 }else if(z.cast&&z.i===4)spark(x+8,y-10,3,glow);
 if(z.hit&&z.i>0&&z.i<3){spark(x,y,5,paint.light);line(x-6,y-3,x-12,y-8,paint.wine[4],1)}
 if(z.out&&z.i>=3&&z.i<5)spark(x-4,y-8-z.i,3,glow);
}
