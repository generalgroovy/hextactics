// Directional pixel puppets for the two Expedition originals. Draw in game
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
export const originals=['kirtap_reburg','der_scheer'];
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
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)for(const id of originals)await bake(id);
