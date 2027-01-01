// Directional pixel puppets for the Expedition originals. Draw in game
// coordinates so the same wrist drives the weapon and the anatomy on every cel.
// node scripts/forge-actors.mjs [--check]
import sharp from 'sharp';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const palette=s=>s.split(' ').map(v=>parseInt(v+'ff',16));
const gold=palette('341b16 794319 b97222 e7a934 ffdb71 fffac5'),
 steel=palette('19141e 363041 53576b 8993a2 b9c6cb f3eee1'),
 ivory=palette('301b22 6a453b 996b57 c8a989 f9e5bc ffffe9'),
 coal=palette('130f1b 24192e 392f4c 53476c 866e9d c39ebe'),
 blue=palette('100f21 101f3c 123153 0b5973 24afbf aaf6ea'),
 ember=palette('310e1b 61111c 9c201d c8381e f36a31 ffac50'),
 red=palette('260f15 53101c 8c1f1f aa3230 e44f34 ffbb85'),
 skin=palette('30131a 67321c 9e5032 cc7748 fda964 ffd79c'),
 brown=palette('1d131c 3c2022 6c3a2a 935532 bd8352 ffe293'),
 pearl=palette('17152a 212341 39467a 5b91bd 9ce5f4 fffeed'),
 ink=0x130f19ff;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const coastal=['dash_kins','ler_ahh','maar_ihk','din_ihs'];
export const originals=['kirtap_reburg','der_scheer',...coastal];
// SE, E, NE, NW, W, SW, portrait. Offset the eyes, chest and lead fist
// independently. The sash, part, brooch and key stay on the same anatomical side.
const views=[
 [.55,1,1,22,57,0],[1,.1,1,21,56,-1],[.71,-.9,1,25,53,1],
 [-.59,-1,-1,25,53,-1],[-1,0,-1,23,56,1],[-.65,.91,-1,23,55,0],[0,1,1,21,58,0]
];
export function actor(id,d,a,i,poseOnly=false){
 const wing=id==='der_scheer';
 const [turn,depth,dir,gx,gy,raise]=views[d],back=depth<0,profile=Math.abs(turn)>.86;
 const p=i/16,t=p*Math.PI*2,walk=a===1?Math.sin(t):0;
 const sway=Math.sin(t+.26*d);
 const idle=a===0?sway:0,walkBob=a===1?Math.abs(Math.cos(t))*2:0;
 const lift=a===2?Math.sin(p*Math.PI):0;
 const wind=a===2?[-.1,-.28,-.45,-.58,-.6,-.26,.3,.85,1,.95,.6,.35,.17,.1,.04,0][i]:0;
 const hit=a===3?[0,.52,1,.92,.72,.44,.28,.08,-.05,-.09,-.07,-.04,0,.03,.02,0][i]:0;
 const down=a===4?clamp((i-1)/12,0,1):0,fall=down*down*(3-2*down);
 const x=50+Math.round(dir*(wind*2-hit*4-7*fall)+walk*turn*1.6);
 const waist=58+(wing?-2:2)+Math.round(fall*12-walkBob+idle*.78-lift*(wing?3:-1));
 const y=waist-(wing?17:15)+Math.round(fall*9+hit*2);
 const hx=x+Math.round(turn*2-4*dir*fall),hy=y-(wing?9:10)+Math.round(fall*6+hit);
 const wrist=[Math.round(50+dir*(gx+(wing?2:0)+wind*4-2*hit-7*fall-walk*2)),Math.round(gy+(wing?-2:1)-idle-3*lift-3*wind-2*walk+hit*3+fall*15)];
 if(poseOnly)return wrist;
 const raw=Buffer.alloc(40000);
 const dot=(a,b,c)=>{a=Math.round(a);b=Math.round(b);if(a>=0&&a<100&&b>=0&&b<100)raw.writeUInt32BE(c,4*(a+b*100))};
 function line(x1,y1,x2,y2,c,r=0){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))));
  for(let j=0;j<=n;j++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)if(dx*dx+dy*dy<=r*r+.25)
   dot(x1+(x2-x1)*j/n+dx,y1+(y2-y1)*j/n+dy,c);
 }
 // Faceted colour ramps. Edges are always one pixel, including oblique folds.
 function gem(cx,cy,w,h,pal,lit=0){
  cx=Math.round(cx);cy=Math.round(cy);
  for(let dy=-h;dy<=h;dy++)for(let dx=-w;dx<=w;dx++){
   const r=(dx/(w+.3))**2+(dy/(h+.3))**2;
   if(r>1)continue;
   const band=(dx<0&&dx>-w*.65&&dy<0?.65:0);
   dot(cx+dx,cy+dy,pal[r>.9?0:clamp(Math.round(3.2+band-r*1.3-dx/w*.7-dy/h*1.24+lit),1,5)]);
  }
 }
 function strip(x1,y1,x2,y2,w,pal){
  line(x1,y1,x2,y2,pal[0],w+1);line(x1,y1,x2,y2,pal[2],w);
  if(w>1)line(x1-1,y1-1,x2-1,y2-1,pal[3],w-1);
  line(x1-1,y1-w+1,x2-1,y2-w+1,pal[4]);
 }
 // Tidal cast. Silhouettes, profile features and contact points share the battle rig.
 if(coastal.includes(id)||id==='ohp_ah'||id==='ohm_ah'||id==='mah_mah'){
  const jade=palette('071929 093639 0e5c57 109079 4ac593 b0f6ca');
  const sea=palette('101728 102748 194777 217dad 54c5de cffeff');
  const iris=palette('201635 37234f 564488 7864b8 b4a7fd f9eaff');
  const ashen=palette('100f19 232031 3c3948 675e67 b2a09d ede2ce');
  const cream=palette('281928 654044 976f5c dcb78a ffe5aa fffbdb');
  const sun=palette('321622 90211a da4515 ff811e ffd052 fff499');
  const ler=id==='ler_ahh',wolf=id==='maar_ihk',frog=id==='din_ihs';
  const arc=Math.sin(t+.3*d)*(a===1?4:1.55)*(1-fall);
  function blade(bx,by,tx,ty,w,col,light=0){
   const dx=tx-bx,dy=ty-by,n=Math.hypot(dx,dy)||1;
   for(let j=0;j<=Math.ceil(n*2);j++){
    const u=j/Math.ceil(n*2),r=w*(1-u)*(.83+Math.sin(Math.PI*u)*.58);
    for(let k=-Math.ceil(r);k<=Math.ceil(r);k+=.5){
     dot(bx+u*dx-k*dy/n,by+u*dy+k*dx/n,col[Math.abs(k)>=r-.55||j<1||j>2*n-1?0:clamp((k<0?2:3)+(Math.abs(k)<1||u>.65?1:0)+light,1,5)]);
    }
   }
  }
  function star(cx,cy,col){
   line(cx-4,cy,cx+4,cy,col[3]);line(cx,cy-5,cx,cy+5,col[3]);gem(cx,cy,2,2,col,1);dot(cx,cy,col[5]);
  }
  const both=[-1,1];
  if(!coastal.includes(id)){
   const ma=id==='mah_mah',pa=id==='ohp_ah',robe=ma?sea:pa?jade:iris,trim=ma||pa?gold:pearl;
   const v=hy+idle*1.6-1;
   // Smoke, stitched mantle and floating votive.
   for(let k=17;k>=0;k--){
    const r=16-Math.floor(k*.85),u=.34*k-t;
    gem(x+Math.sin(u)*k*.7,v+22+k*1.95,r,Math.max(2,r-2),k>12?trim:robe,k>9?1:-.3);
   }
   for(const s of both){
    blade(x+14*s,v+19,x+s*(30+arc),v+39,10,robe);
    strip(x+9*s,v+13,x+22*s,v+22,4,trim);
    gem(x+17*s,v+24,6,6,robe);
    gem(x+20*s,v+20,4,4,skin);
    if(ma){
     blade(x+14*s,v-2,x+26*s+arc,v+26,10,gold,1);
     gem(x+13*s,v-5,8,13,gold,1);
     blade(x+19*s,v-9,x+27*s,v-20,5,ivory,1);
     gem(x+s*16,v+6,3,4,pearl,1);
    }else if(!pa){
     gem(x+15*s,v-11,9,10,pearl,1);
     gem(x+s*15,v-10,6,7,ivory,1);
     strip(x+s*10,v-7,x+s*18,v-6,1,gold);
     gem(x+s*20,v+4,2,6,gold);
    }
    star(x+s*31,v+5+s*arc*3,trim);
   }
   gem(x,v+17,7,9,trim);gem(x,v+16,4,6,robe,1);
   gem(x,v-1,17,17,ma?gold:pearl,ma?1:.4);gem(x,v+2,14,13,skin,.4);
   if(pa){
    for(let k=-2;k<=2;k++)blade(x+k*4,v+11,x+3*k+arc,v+36-5*Math.abs(k),6,pearl,1);
   }else if(ma){
    for(let j=-1;j<2;j++)blade(x+j*8,v-10,x+j*12,v-26+Math.abs(j)*6,5,gold,1);
    gem(x-5,v-10,11,7,gold,1);gem(x+8,v-10,8,7,gold,1);
    strip(x-12,v-10,x+12,v-10,1,ivory);gem(x,v-9,4,5,sea,1);
   }else{
    gem(x-5,v-10,11,7,ivory,1);gem(x+8,v-10,8,7,pearl,1);
    gem(x,v-9,3,4,gold);
   }
   for(const s of both){
    const u=x+6*s;
    if(!pa&&!ma){gem(u,v+3,5,5,gold);gem(u,v+3,4,4,iris,1);dot(u-2,v+2,ivory[5]);}
    if(ma){gem(u,v+2,3,4,blue);dot(u-1,v+1,pearl[5]);line(u-3,v-2,u+2,v-3,gold[2]);continue}
    line(u-2,v+3,u+1,v+2,ink,1);line(u-2,v+5,u+2,v+5,skin[2]);
    strip(u-s*3,v-1,u+s*4,v-3,pa?2:1,pearl);
    if(pa)blade(x+s*3,v+8,x+s*16,v+15+arc,4,ivory,1);
   }
   if(pa){
    blade(x,v-12,x-4,v-29,17,jade);
    strip(x-21,v-7,x,v-12,3,trim);strip(x,v-12,x+21,v-7,3,trim);
    gem(x,v-11,4,5,gold);gem(x,v-11,2,3,jade,1);
   }else{line(x-3,v+9,x+2,v+10,red[1]);dot(x+3,v+9,ink)}
   gem(x,v+6,3,2,skin,1);
   star(x+20,v+12+arc,trim);
   return raw;
  }
  const [wx,wy]=wrist,coat=wolf?ashen:frog?jade:ler?sea:jade,trim=wolf?ember:ler?sun:gold;
  const tip=hx+turn*(wolf?6:3),v=hy+(wolf?-2:frog?4:0)+Math.abs(walk)*(wolf?1:-1);
  function arm(s,lead){
   const px=lead?wx:x+s*(wolf?24:frog?22:19)+walk*2,py=lead?wy:y+14+walk*4+lift*3;
   const bx=x+s*(profile&&!lead?5:wolf?15:11),by=y+5+s*raise;
   strip(bx,by,px-s*3,py-2,wolf?6:4,coat);
   gem(bx,by,wolf?10:7,wolf?9:6,wolf?steel:trim,wolf?-.9:-.3);
   if(wolf){
    for(let k=0;k<3;k++)blade(bx+s*k*3,by-4+k,bx+s*(5+k*5),by-16+4*k,3,k===1?ember:steel);
    line(bx-5,by+2,bx+4,by+3,ember[3],1);
   }else{gem(bx,by,4,4,coat);dot(bx-1,by-1,pearl[5]);}
   gem(px-s*4,py-1,wolf?6:4,wolf?7:5,gold);
   gem(px,py,wolf?7:5,wolf?7:5,wolf?ashen:frog?jade:ler?skin:sea,.3);
   if(wolf)for(let k=-1;k<=1;k++)blade(px+k*4,py+3,px+k*4+s*2,py+10-Math.abs(k),2,ivory);
   else line(px-3,py+1,px-1,py-1,coat[1]);
  }
  if(profile||back)arm(-dir,false);
  if(wolf||frog){
   if(wolf){
    const tx=x-dir*(29+walk*3),ty=waist+6+arc;
    strip(x-dir*6,waist,tx,ty,5,ashen);
    blade(tx,ty,tx-dir*9,ty-13+arc,6,ember);
   }
   for(const s of both){
    const k=profile?7:frog?15:11,bx=x+s*k+walk*s*6,by=78-Math.max(0,walk*s)*6+raise*s;
    strip(x+s*6,waist,bx,by-3,wolf?7:6,coat);
    gem(bx,by-8,wolf?7:9,wolf?6:8,wolf?steel:jade);
    strip(bx-5,by-5,bx+5,by-5,1,trim);
    gem(bx+2*turn,by,9,5,coat);
    for(let k=-1;k<=1;k++)gem(bx+turn*5+k*4,by+2,2,3,wolf?ivory:gold);
   }
  }else{
   const side=d===6?(ler?1:-1):-dir;
   const fx=x+side*(24+arc),fy=70+Math.sin(t+.8)*3-6*lift;
   for(let k=0;k<3;k++)blade(fx,fy,fx+side*(4+k*5),fy-17+7*k+arc,5,ler?sun:sea);
   for(let j=15;j>=0;j--){
    const u=j/15,r=11-Math.floor(7*u);
    const cx=x+(fx-x)*(1-Math.cos(u*Math.PI/2)),cy=waist+(fy-waist)*u+Math.sin(Math.PI*u)*(11-fall*6);
    gem(cx,cy,r,r,coat);
    if(j%3===0){line(cx-3,cy+2,cx,cy+4,coat[1]);line(cx,cy+4,cx+3,cy+2,coat[4]);}
   }
   for(let j=0;j<4;j++){
    const u=j/4,bx=x+side*(2+j*3),by=waist+6+j*3;
    for(let k=-1;k<=1;k++){
     const px=bx+(1-u*.6)*k*5,py=by+Math.abs(k)*1.5;
     line(px-2,py,px,py+1,coat[2]);line(px,py+1,px+2,py,coat[j===1?4:3]);
     if(k===-side&&j<3)dot(px,py,coat[5]);
    }
   }
  }
  gem(x,waist,13,9,coat,-.55);
  gem(x,y+9,wolf?17:14,wolf?15:13,coat);
  if(frog)gem(x+turn*5,y+14,11,11,cream);
  if(!frog)strip(x-11,waist,x+11,waist,2,gold);
  if(!back){
   for(const s of both)strip(x+s*10,y+3,x+turn*6,y+14,wolf?2:1,trim);
   gem(x+turn*5,y+13,5,5,gold);gem(x+turn*5,y+13,3,3,wolf?sun:ler?ember:sea,1);
  }else for(let k=0;k<3;k++)blade(x,y+k*5,x-6*dir,y+14+k*4,6,trim);
  if(!profile&&!back)arm(-dir,false);
  if(!profile)arm(dir,true);
  const closed=hit>.4||fall>.5||a===0&&i===12;
  function eye(u,z,col){
   line(u-3,z-2,u+2,z-2,ink,1);
   if(!closed){
    gem(u,z+1,3,4,coal,-1);line(u-1,z+2,u+1,z+2,col[4],1);
    dot(u+turn,z+1,ink);dot(u-1,z,ivory[5]);
   }
  }
  if(wolf){
   for(const s of both){
    const u=hx+s*(profile?10:14),z=v+s*raise;
    blade(u,z-5,u+s*7,z-24+arc,8,ashen);
    blade(u,z-7,u+s*5,z-19+arc,4,ember);
    for(let k=0;k<4;k++)blade(u,z-4+k*5,u+s*(12-k*1.6)-turn*4,z-6+k*9,8,k===1?ember:ashen);
   }
   gem(hx,v,17,15,ashen);
   if(!back){
    for(const s of both)if(!profile||s===-dir){
     const u=tip+s*(profile?1:7);
     eye(u,v,sun);line(u-4*s,v-3,u+5*s,v-6,ink,1);line(u-3*s,v-4,u+4*s,v-7,ember[3]);
    }
    const u=tip+turn*10;
    gem(u,v+9,10,7,ashen,-1);
    line(u-7,v+9,u+6,v+9,ink,2);
    for(const s of both)blade(u+s*6,v+8,u+s*5,v+14,2,ivory,1);
    gem(u,v+6,10,5,steel);gem(u+3*turn,v+4,6,4,coal,-1);line(u-2,v+2,u+1,v+2,steel[4]);
   }
   for(let k=-1;k<=1;k++)blade(hx+k*6,v-10,hx+k*10-turn*9,v-25+5*Math.abs(k)+arc,5,k?ashen:ember);
  }else if(frog){
   strip(x-13,y+4,x+13,y+5,4,ember);gem(x-dir*10,y+6,4,4,gold);
   blade(x-dir*13,y+6,x-dir*24,y+18+arc,4,red);
   gem(hx,v,19,13,jade);
   gem(hx+turn*6,v+5,16,8,back?jade:cream);
   if(!back)line(tip-11+turn*3,v+4,tip+11+turn*3,v+4,ink);
   for(const s of both)if(!profile||s===dir){
    const u=tip+s*(profile?3:11),z=v-7+raise*s;
    gem(u,z,9,10,jade);gem(u,z,7,8,back?sea:gold);
    if(!back){
     if(!closed){gem(u+turn*3,z+1,4,6,coal,-2);line(u-1+turn*3,z-2,u+turn*3,z-3,ivory[5],1)}
     else line(u-4,z,u+4,z,ink,1);
    }
    dot(u-3,z+11,skin[2]);dot(u,z+10,skin[3]);
   }
   gem(hx,v-18,15,5,jade);gem(hx-4,v-19,9,3,jade,1);
   const u=hx-8*(back?-1:1);
   for(const s of [-1,0,1])blade(u,v-19,u+s*6,v-27+Math.abs(s)*3+idle,3,ivory,1);
   gem(u,v-20,3,2,sun);
  }else{
   const hair=ler?red:blue,face=ler?skin:sea;
   for(const s of both){
    const u=hx+s*12,z=v+raise*s;
    if(ler)blade(u,z-5,u+s*12-turn*7,z-21+arc,7,ember);
    for(let k=0;k<3;k++)blade(u,z+k*3,u+s*(13-k*3)-turn*4,z-11+8*k+arc*.6,5,ler?sun:jade);
    gem(u+s*3,z+8,2,4,gold);
   }
   if(!ler){
    const u=hx-8*(back?-1:1),z=v-17;
    gem(u,z,10,9,blue);gem(u,z-1,7,6,sea);
    strip(u-8,z+5,u+6,z+5,1,gold);
    blade(u-2,z+2,u-18+arc,z-7,4,sea);
   }
   gem(hx,v-3,16,15,hair);
   gem(tip,v+1,14,13,back?hair:face,.7);
   if(!back){
    for(const s of both)if(!profile||s===-dir){
     const u=tip+s*(profile?1:6)+turn*4,z=v+2+raise*s;
     eye(u,z,ler?gold:jade);line(u-3,z-4,u+3,z-5,ink);
     dot(u+3*s,z+5,ivory[4]);dot(u+5*s,z+4,ivory[4]);
    }
    line(tip-2+turn*7,v+9,tip+2+turn*7,v+8,hair[1]);
   }
   for(let k=-2;k<=2;k++){
    const u=hx+k*5,z=v-10+raise;
    blade(u,z,u-4+turn*4+k*2,z+7+Math.abs(k)*2+(back?12+arc:0),5,ler?k===-1?ivory:ember:blue,k===1?.4:0);
   }
   for(const s of both)strip(hx+s*12,v-10,tip,v-6,1,gold);
   gem(tip,v-6,4,5,gold);gem(tip,v-6,2,3,ler?sun:jade,1);
  }
  if(profile)arm(dir,true);
  if(a===2&&i>=4&&i<13)for(let k=0;k<4;k++){
   const q=k*1.57+t;
   star(wx+Math.cos(q)*(9+wind*3),wy+Math.sin(q)*10,k%2?trim:coat);
  }
  return raw;
 }
 function plume(s,big){
  const open=(1-fall)*(wing?lift*5+idle*1.1:0),extend=(big?1:.5)*(1-fall*.55);
  const a=x+s*8,ty=y-5;
  for(let k=0;k<8;k++){
   const dx=Math.round(extend*(25-k*1.85+open)),v=ty-9+k*1.7+raise*s*1.3;
   const ex=a+s*dx,ey=v+14+k*2-open+fall*2;
   strip(a,v+6,ex-s*3,ey-5,3,k<2?gold:ivory);
   for(let j=0;j<4;j++)line(ex-s*(4-j),ey-7,ex,ey-j,ivory[4-j]);
   line(a,v+5,ex-s*3,ey-6,ivory[5]);
  }
  for(let k=0;k<5;k++)gem(a+s*(2+k*3),ty-1-Math.round(Math.sin(k*.7)*3),4,5,ivory);
  gem(a,ty+1,4,5,gold);
 }
 const robe=wing?steel:blue,trim=wing?ember:coal;
 if(wing)for(const s of [-1,1])if(!profile||s!==dir)plume(s,!back||s!==dir);
 // A split cloak for Kirtap. A single fire-red tabard for Der Scheer.
 for(const s of [-1,1]){
  const tx=x+s*(profile?7:10)-Math.round(turn*6+walk*3+wind*3+idle*2);
  strip(x+s*4,y+1,tx,waist+9,6,trim);
  strip(tx-s*3,waist+10,tx+s*4,waist+9,1,gold);
 }
 for(const s of [-1,1]){
  const footX=50+Math.round(s*((profile?4:9)+fall*3)+s*walk*7),footY=79+raise*s-Math.round(a===1?Math.max(0,walk*s)*6:0);
  strip(x+s*5,waist,footX,footY-3,4,coal);
  gem(footX,footY-6,5,5,wing?steel:brown);line(footX-4,footY-8,footX+3,footY-8,gold[3]);
  gem(footX+turn*1.8,footY,6,3,wing?steel:skin);
  for(let k=-2;k<3;k++)dot(footX+k*2,footY+1,wing?gold[3]:skin[2]);
 }
 if(wing&&!back)for(let k=-3;k<=3;k++){
  const side=Math.sign(k)||-1;
  strip(hx+k*3,hy,Math.round(hx+side*13-turn*7+Math.sin(k+t)*1.6-5*wind*dir),waist+2-Math.abs(k),3,ember);
 }
 const arm=(s,fore)=>{
  const [u,v]=fore?wrist:[x+s*(profile?10:17)-wind*dir*2,y+14+walk*4+hit*3];
  const ax=x+s*(profile?5:12),ay=y+4;
  strip(ax,ay,u-s*3,v-3,4,trim);
  gem(ax,ay,wing?7:6,6,gold);
  gem(ax,ay-1,wing?6:5,5,robe);line(ax-4,ay+2,ax+3,ay+3,gold[4]);
  strip(u-s*4,v-4,u,v,4,wing?steel:coal);
  line(u-4,v-3,u+4,v-4,gold[1],1);line(u-4,v-4,u+3,v-5,gold[4]);
  gem(u,v,4,4,wing?steel:skin);
  for(let j=-1;j<2;j++)line(u+j*2,v,u+j*2,v+2,wing?gold[3]:skin[2]);
 };
 arm(-dir,false);
 gem(x,y+9,profile?10:13,14,robe);
 for(let k=-1;k<=1;k++){
  strip(x+k*7,y+6,x+k*9,waist+8-Math.abs(k)*2,3,k===0?trim:robe);
  line(x+k*7-3,y+5,x+k*9-3,waist+9-Math.abs(k)*2,gold[3]);
 }
 const buckle=Math.round(x+turn*5);
 strip(x-10,waist,x+10,waist,2,brown);gem(buckle,waist,4,3,gold);gem(buckle,waist,2,2,wing?ember:pearl);
 for(const s of [-1,1]){
  line(x+s*10,y+1,buckle,waist-5,gold[0],1);line(x+s*10,y,buckle,waist-6,gold[4]);
 }
 if(!wing){
  gem(x-9,waist+1,4,5,brown);
  gem(x-8,waist+1,2,2,gold);line(x-8,waist+3,x-8,waist+8,gold[4]);line(x-8,waist+7,x-6,waist+7,gold[4]);
 }
 arm(dir,true);
 // The shoulder cape comes forward in profile. The back views expose
 // flight feathers, a red plait and Kirtap's knotted midnight scarf.
 if(wing&&back)for(const s of [-1,1])plume(s,s!==dir);
 const face=skin,hair=wing?ember:brown;
 const rw=wing?10:12,ox=hx+Math.round(turn*4);
 gem(hx,hy,rw+2,wing?12:11,hair);
 if(!back){
  gem(ox,hy+3,profile?8:rw,10,face);
  for(const s of [-1,1]){
   const ex=ox+s*(profile?2:5)+Math.round(turn*1.7),ey=hy+3;
   if(profile&&s!==dir)continue;
   gem(hx+s*rw,hy+3,3,4,face);
   line(ex-s*3,ey-2,ex+s*2,ey-4,ink,1);
   if(i===13&&a===0||fall>.3||hit>.75)line(ex-2,ey,ex+1,ey+1,ink);
   else{
    gem(ex,ey+1,2,2,coal,-1);dot(ex-1,ey,ivory[5]);dot(ex,ey+2,wing?gold[4]:pearl[4]);
   }
  }
  const nose=ox+Math.round(turn*5);
  line(nose,hy+5,nose+1,hy+6,skin[2]);dot(nose,hy+5,skin[5]);
  if(wing){
   line(nose-2,hy+9,nose+2,hy+9,skin[0]);line(nose-1,hy+11,nose+1,hy+11,skin[2]);
   gem(hx-turn*5,hy+14,4,4,gold);gem(hx-turn*5,hy+14,2,3,ember);
  }else{
   strip(hx-8,hy+11,hx+9,hy+9,3,coal);line(hx-9,hy+9,hx+9,hy+7,blue[4]);
   gem(hx-6,hy+11,3,3,gold);gem(hx-6,hy+11,2,2,blue);
  }
 }
 if(wing){
  for(const s of [-1,1]){
   if(profile&&s===dir)continue;
   const ex=hx+s*(back?rw-1:rw+3),len=back?33-fall*12:13;
   for(let j=0;j<4;j++){
    const tx=ex+s*j;
    strip(tx,hy-2,tx+s*3-turn*(j+1)+Math.round(idle+wind*3),hy+len-j*2,2,ember);
    line(tx-1,hy-3,tx+s*3-1-turn*(j+1),hy+len-j*2-2,j%2?red[3]:ember[4]);
   }
  }
  for(let k=-2;k<=2;k++){
   const sx=hx+k*4,tipx=sx-turn*2+Math.sign(k)*4;
   strip(sx,hy-10,tipx,hy-(back?-5:8)+Math.abs(k)*2,4,ember);
   line(sx-1,hy-12,tipx-1,hy-7+Math.abs(k)*2,ember[4]);
   dot(sx-1,hy-11,red[5]);
  }
  if(back){
   for(let k=0;k<8;k++)gem(hx+(k%2?1:-1)+Math.round(idle*k*.21-turn*.7*k),hy+4+k*(3-fall*1.5),6-k*.28|0,4,k===6?gold:red);
  }
  // Fire circlet. A pearl under the front tip lifts as the wings open.
  for(let j=0;j<44;j++){
   const phi=j/44*Math.PI*2;
   dot(hx+Math.cos(phi)*11,hy-17-lift*2+Math.sin(phi)*2,gold[2+Number(j<22)]);
   dot(hx+Math.cos(phi)*11,hy-18-lift*2+Math.sin(phi)*2,gold[j<20?5:3]);
  }
  if(!back){line(hx-9,hy-6,hx+7,hy-6,gold[4]);gem(ox,hy-6,2,3,gold);dot(ox,hy-6,ember[3])}
 }else{
  for(let j=-3;j<=3;j++)gem(hx+j*4,hy-5+Math.abs(j),4,4,brown);
  // A soft indigo riverman's cap with a brass clasp and a kingfisher feather.
  gem(hx-2,hy-8,15,7,coal);gem(hx-5,hy-11,11,5,blue);
  strip(hx-13,hy-6,hx+12,hy-6,2,blue);line(hx-13,hy-5,hx+12,hy-5,gold[4]);
  const pin=hx+(back?9:-9);
  for(let k=0;k<4;k++){
   line(pin,hy-6-k,pin+(back?1:-1)*(12-k+walk*2+idle),hy-16+k,pearl[5-k],1);
  }
  gem(pin,hy-6,3,3,gold);dot(pin,hy-6,blue[5]);
  if(back){
   strip(hx-11,hy+8,hx+9,hy+10,3,blue);
   strip(hx+7,hy+11,hx+11+idle*2,hy+21,2,blue);
   gem(hx,hy+12,4,4,gold);gem(hx,hy+12,2,3,coal);
  }
 }
 // Reassert the lead hand against the feathers in rear three-quarter views.
 if(back){
  const elbow=x+dir*16;
  strip(x+dir*10,y+5,elbow,wrist[1]+1,4,wing?steel:blue);
  gem(x+dir*10,y+5,5,5,wing?gold:coal);
  strip(elbow,wrist[1]+1,wrist[0]-dir*2,wrist[1]-1,3,wing?steel:blue);
  line(wrist[0]-dir*5,wrist[1]-3,wrist[0]-dir*4,wrist[1]+3,gold[4]);
  gem(wrist[0],wrist[1],4,4,wing?steel:skin);
 }
 if(a===2&&i>=4&&i<12){
  for(let k=0;k<6;k++){
   const q=(k/6+wind*.3)*2*Math.PI;
   gem(wrist[0]+Math.cos(q)*(7+wind*3),wrist[1]-3+Math.sin(q)*8,1,1,wing?gold:pearl);
  }
 }
 return raw;
}
export function wrists(id){
 const bytes=Buffer.alloc(960);
 for(let row=0;row<30;row++)for(let f=0;f<16;f++){
  const [x,y]=actor(id,row%6,Math.floor(row/6),f,true);
  bytes[32*row+2*f]=x;bytes[32*row+2*f+1]=y;
 }
 return bytes;
}
async function bake(id){
 const check=process.argv.includes('--check');
 async function sheet(folder,rows,fn,scale=1,ext='webp'){
  const dest=fileURLToPath(new URL('../public/pixel/'+folder+'/'+id+'.'+ext,import.meta.url));
  const width=1600,height=100*rows,data=Buffer.alloc(4*width*height);
  const six=new Set();
  for(let r=0;r<rows;r++){
   const poses=new Set();
   for(let f=0;f<16;f++){
    const cel=fn(r,f);
    for(let j=0;j<100;j++)cel.copy(data,((100*r+j)*width+100*f)*4,j*400,(j+1)*400);
    if(folder==='turns'){
     const key=cel.toString('base64');
     poses.add(key);
     if(!f&&r<6)six.add(key);
    }
   }
   if(folder==='turns')assert(poses.size>=3,id+' static row '+r);
  }
  if(folder==='turns')assert.equal(six.size,6);
  const src=sharp(data,{raw:{width,height,channels:4}});
  if(scale!==1)src.resize(width*scale,height*scale,{kernel:'nearest'});
  if(check)assert((await sharp(dest).ensureAlpha().raw().toBuffer()).equals(await src.raw().toBuffer()),'Changed '+dest);
  else await (ext==='webp'?src.webp({lossless:true,effort:2}):src.png({compressionLevel:9})).toFile(dest);
 }
 await sheet('turns',30,(r,i)=>actor(id,r%6,r/6|0,i));
 await sheet('pocket',11,(r,i)=>actor(id,6,[0,1,1,2,2,3,3,4,1,1,1][r],i),1,'png');
 await sheet('showcase',2,(r,i)=>actor(id,6,r*2,i),2);
 console.log(id+' · 480 battle poses and both portrait sheets '+(check?'verified':'baked'));
}
async function spirits(){
 const ids=['ohp_ah','ohm_ah','mah_mah'],width=1600,height=ids.length*100,data=Buffer.alloc(width*height*4);
 const dest=fileURLToPath(new URL('../public/pixel/field/sages.webp',import.meta.url));
 for(const [row,id] of ids.entries())for(let f=0;f<16;f++){
  const cel=actor(id,6,0,f);
  for(let y=0;y<100;y++)cel.copy(data,((100*row+y)*width+100*f)*4,400*y,400*(y+1));
 }
 if(process.argv.includes('--check'))assert((await sharp(dest).ensureAlpha().raw().toBuffer()).equals(data),'Changed sage portraits');
 else await sharp(data,{raw:{width,height,channels:4}}).webp({lossless:true,effort:3}).toFile(dest);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv.includes('--spirits'))for(const id of originals)await bake(id);
 await spirits();
}
