/** Draw the flight, impact and resting field of each element on an 80px grid.
 * Coordinates are local to the contact point. Only flight cells are rotated.
 * No external textures or random input. Run with Node 24 from the project root.
 */
import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {MATERIALS} from '../lib/magic-art.ts';

const banks = {
 fire:'481528 a42924 e84b20 ff8429 ffc43d fff1a6 fffff3',
 water:'0c325d 114f9f 0a89dc 19beed 63ebff c3fbff ffffff',
 air:'143a39 186359 29a46d 6ddc8a c6ff9a e3ffda fffffd',
 earth:'361e26 683928 9c532d d68645 f2b45a ffdd95 fff7ce',
 light:'6e3215 ac601a e5960f ffc628 ffe667 fffff0 ffffff',
 dark:'1b1039 361359 582694 9442e0 c18cff f1c4ff fff6ff',
 steam:'2c5168 47718a 6b98ae 9bc0cb c0dce1 e1f5ee fffce9'
};
const ramps=Object.values(banks).map(row=>row.split(' ').map(rgb=>Buffer.from(rgb,'hex')));
const W=80, N=16, width=W*N, height=W*MATERIALS.length*3;
const data=Buffer.alloc(width*height*4),PI=Math.PI,TAU=PI*2;
const {floor,round,max,min,cos,sin,abs,sqrt,pow}=Math;
const clamp=t=>max(0,min(1,t));
const wrap=t=>t-floor(t);

function paint(kind,frame,pass) {
 const k=MATERIALS.indexOf(kind),family=k===12?6:k%6,colors=ramps[family];
 const is=what=>kind===what;
 const uv=frame/N,a=uv*TAU,t=frame/(N-1);
 const paper=new Uint8Array(W*W),light=new Float32Array(W*W);
 const dot=(x,y,c)=>{
  x=round(x)+40;y=round(y)+40;
  if(x>0&&x<79&&y>0&&y<79)paper[x+y*W]=1+c;
 };
 function glow(x,y,r,gain){
  for(let j=max(-39,floor(y-r));j<=min(38,y+r);j++)
   for(let i=max(-39,floor(x-r));i<=min(38,x+r);i++){
    const d=1-((x-i)**2+(y-j)**2)/(r*r);
    if(d>0)light[(j+40)*W+i+40]+=d*d*gain;
   }
 }
 function ball(x,y,r,h,ink){
  if(r<=0||h<=0)return;
  for(let j=Math.ceil(y-h);j<=y+h;j++){
   const span=sqrt(max(0,1-((y-j)/h)**2))*r;
   for(let i=Math.ceil(x-span);i<=x+span;i++)dot(i,j,ink);
  }
 }
 function line(x,y,xx,yy,c,w=1){
  const n=max(1,Math.ceil(Math.hypot(xx-x,yy-y)*1.3));
  for(let i=0;i<=n;i++){
   const dx=x+(xx-x)*i/n,dy=y+(yy-y)*i/n;
   if(w>1)ball(round(dx),round(dy),w*.52,w*.52,c);else dot(dx,dy,c);
  }
 }
 function poly(coords,c) {
  const ys=coords.map(p=>p[1]);
  for(let y=Math.ceil(min(...ys));y<=max(...ys);y++){
   const xs=[];
   for(let i=0;i<coords.length;i++){
    const [x0,y0]=coords[i],[x1,y1]=coords[(i+1)%coords.length];
    if((y0<=y&&y<y1)||(y1<=y&&y<y0))xs.push(x0+(y-y0)*(x1-x0)/(y1-y0));
   }
   xs.sort((a,b)=>a-b);
   for(let i=0;i<xs.length-1;i+=2)for(let x=Math.ceil(xs[i]);x<=xs[i+1];x++)dot(x,y,c);
  }
 }
 function arc(x,y,r,h,phase,turn,c,w=1,tilt=0){
  const n=Math.ceil(abs(turn)*max(r,h)*1.45);
  for(let i=0;i<=n;i++){
   const b=phase+turn*i/n,xx=x+cos(b)*r,yy=y+sin(b)*h+cos(b)*tilt;
   if(w>1)ball(round(xx),round(yy),w*.55,w*.55,c);else dot(xx,yy,c);
  }
 }
 function star(x,y,r,c=6){
  if(r<.55)return;
  if(r>=3){ball(x,y,r*.54,r*.52,c-2);glow(x,y,r*1.95,.52)}
  for(const [dx,dy] of [[r,0],[-r,0],[0,r*1.2],[0,-r*1.2]])line(x,y,x+dx,y+dy,c);
  if(r>5)ball(x,y,r*.3,r*.3,6);
 }
 function shard(x,y,X,Y,r,metal=false){
  const len=Math.hypot(X-x,Y-y)||1,mx=x+(X-x)*.3,my=y+(Y-y)*.3;
  const u=[mx-r*(Y-y)/len,my+r*(X-x)/len],v=[2*mx-u[0],2*my-u[1]],z=[mx+(X-x)*.12,my+(Y-y)*.12];
  poly([[x,y],u,[X,Y],v],2);poly([[x,y],u,z],3);poly([z,[X,Y],v],metal?4:5);
  line(...u,X,Y,metal?2:4);line(...v,X,Y,6);line(...z,X,Y,metal?5:6);
 }
 function rock(x,y,r,b,bright=false){
  let pts=Array.from({length:6},(_,i)=>[x+cos(i*PI/3+b)*r,y+sin(i*PI/3+b)*r*.9]);
  poly(pts,1);poly(pts.map(([u,v])=>[u,v-1]),2);
  const mid=[x+r*.15,y-r*.05],i=pts.findIndex(p=>p[1]===min(...pts.map(q=>q[1])));
  poly([pts[(i+4)%6],pts[(i+5)%6],pts[i],pts[(i+1)%6],mid],bright?4:3);
  line(...pts[(i+5)%6],...pts[i],5);line(...pts[i],...pts[(i+1)%6],4);
  if(r>=4){line(...mid,...pts[(i+5)%6],4);dot(x+1,y+1,1);line(x-1,y+r*.49,x+2,y+r*.35,bright?5:1)}
 }
 function pearl(x,y,r,c=3){
  ball(x,y,r,r,1); ball(x,y-r*.1,r*.91,r*.88,c);
  ball(x-r*.2,y-r*.2,r*.66,r*.64,c+1);
  arc(x,y,r*.85,r*.9,.12,1.42,5,1.4);
  ball(x-r*.4,y-r*.42,max(.7,r*.24),max(.7,r*.19),6);
 }
 function flame(x,y,h,w,b){
  for(let j=0;j<h;j++){
   const q=j/h,d=x+w*(.46*sin(b+q*6)-.31*cos(b+q*4))*q;
   const r=w*(1-q)**.64*(.92+.19*cos(q*9+b));
   line(d-r,y-j,d+r,y-j,2);line(d-r*.74,y-j,d+r*.65,y-j,3);
   if(q<.75)line(d-r*.55,y-j,d+r*.45,y-j,4);
   if(q<.43)line(d-r*.4,y-j,d+r*.17,y-j,5);
  }
 }
 function mist(x,y,r){
  ball(x,y,r,r*.75,2);ball(x-.45,y-r*.15,r*.97,r*.72,3);
  ball(x-r*.23,y-r*.27,r*.73,r*.56,4);
  ball(x-r*.23,y-r*.47,r*.61,r*.4,5);
  arc(x,y,r*.85,r*.81,3.54,1.5,6);
 }
 function bolt(x,y,xx,yy,mag,seed){
  let p=[x,y];const trace=[];
  for(let j=1;j<=7;j++){
   const q=j/7,s=(j===7?0:mag*sin(15*j+seed)*sin(PI*q));
   const u=[x+(xx-x)*q+(abs(xx-x)<abs(yy-y)?s:0),y+(yy-y)*q+(abs(xx-x)>=abs(yy-y)?s:0)];
   trace.push([p,u]);line(...p,...u,3,3);p=u;
  }
  for(const [p,u] of trace)line(...p,...u,6);
 }

 if(pass===0){
  // The head stays at (0,0), so even very short interceptions align.
  glow(0,0,25,.49);
  if(is('fire')){
   for(let i=0;i<5;i++){
    const b=a+i*3,y=(i-2)*4,reach=27+8*cos(b*2);
    for(let x=0;x<reach;x++){
     const q=x/reach,r=(1-q)*5;
     const Y=y+sin(q*7-b)*4*q-3*q;
     line(-x,Y-r,-x,Y+r,i%2?2:3);
     if(i===2||i===3)line(-x,Y-r*.5,-x,Y+r*.45,4);
    }
   }
   ball(0,0,13,13,2);ball(0,-1,12,11,3);ball(-1,0,10,9,4);
   ball(2,0,7,6,5);ball(3,-1,4,4,6);
   arc(1,0,12,12,.28,1.2,5);
   for(let j=0;j<7;j++){const f=wrap(uv+j/7);dot(-8-f*27,(j%2?1:-1)*(8+9*f+sin(a+j)),5)}
  }else if(is('water')){
   for(let j=0;j<3;j++){
    const b=a+j*TAU/3;
    for(let i=0;i<32;i++){
     let y=sin(b+i*.13)*(6+5*i/32),r=4-3*i/32;
     ball(-i,y,r,r,j+1);dot(-i,y-r*.62,j+3);
    }
    const f=wrap(uv+j/3);pearl(-17-16*f,(j===1?-1:1)*(10+6*sin(PI*f)),2.6-f*1.5);
   }
   pearl(0,0,13,2);arc(0,0,10,10,a,3.6,4,2);arc(1,0,7,7,-a,3.1,5,2);
   star(7,-7,3+sin(a));
  }else if(is('earth')){
   for(let j=0;j<8;j++){
    const f=wrap(uv+j/8);
    rock(-7-25*f,sin(j*2.7+a)*(6+13*f),4-2*f,a+j);
   }
   rock(0,0,14,a,.5);line(-5,-6,1,-1,5);line(1,-1,-1,3,4);line(-1,3,4,6,5);
  }else if(is('lightning')){
   bolt(-33,0,13,0,7,a*3);bolt(-20,-14,7,0,4,a*2);bolt(-29,13,-1,0,5,a);
   star(6,0,6+sin(a*3));
  }else if(is('ice')){
   for(let j of [-1,1])shard(-26,j*(10+sin(a)*2),3,j*4,4);
   shard(-17,0,15,0,10);star(1+8*cos(a),-4,2.4);
  }else if(is('metal')){
   // A punched hub and four swept steel fins read even without colour.
   for(let j=-1;j<=1;j++)line(-27+4*cos(a*2+j),j*7,-7,j*7,3,2);
   for(let j=0;j<4;j++){
    const b=a+j*PI/2;
    const at=(r,angle)=>[r*cos(b+angle),r*sin(b+angle)];
    const tip=at(18,.22),heel=at(10,-.62),edge=at(9,.83);
    poly([[0,0],heel,tip,edge],2);
    poly([at(6,-.4),tip,edge],4);
    line(...tip,...edge,6,2);line(...heel,...tip,3);
   }
   ball(0,0,8,8,1);arc(0,0,7,7,a,TAU,3,2);
   arc(0,0,7,7,-PI,.8*PI,5);ball(0,0,4,4,4);
   ball(-1,-1,2,2,6);star(11*cos(a),11*sin(a),2.6);

  }else if(is('light')||is('radiance')){
   for(let i=-1;i<=1;i++)line(-31+6*cos(a+i),i*6,-3,i*2,4,1);
   if(is('radiance'))for(let i=0;i<6;i++)shard(cos(a+i*PI/3)*8,sin(a+i*PI/3)*8,cos(a+i*PI/3)*20,sin(a+i*PI/3)*20,3);
   else arc(0,0,8,17,a,TAU,4,1.9);
   star(0,0,11+1.5*cos(a));star(-21,6,2+sin(a));
  }else if(is('air')||is('storm')){
   for(let i=2;i>=0;i--){
    const p=a+i*TAU/3,x=-10*i;
    arc(x,0,9,16-2*i,p,5,2,4,-3);arc(x,0,9,16-2*i,p+.5,4.35,4,2,-3);
    arc(x,0,9,16-2*i,p+.9,2,6,1,-3);
   }
   if(is('storm'))bolt(-30,8,8,0,7,a*3);
   else poly([[-17,-4],[9,0],[-17,4],[-8,0]],5);
  }else if(is('dark')||is('void')){
   for(let i=0;i<2;i++){let p=a+i*PI;arc(0,0,20,13,p,2.7,3,3,8);star(20*cos(p),13*sin(p)+cos(p)*8,2.9)}
   ball(0,0,13,13,2);arc(0,0,12,12,-a,5,4,3);
   ball(0,0,10,10,0);arc(0,0,9,9,1,3.8,3,2);
   if(is('dark'))star(0,0,5+sin(a));else arc(0,0,19,4,a,6,5,2,-5);
  }else{
   mist(-11+3*sin(a),-4+2*cos(a),8+sin(a));
   mist(4,2,12+cos(a));mist(-3+4*cos(a),-5+2*sin(a),7);
  }
 }

 if(pass===1){
  const reach=1-(1-t)**3,fade=clamp((1-t)*2.5),kick=sin(PI*t**.69),r=30*reach+3;
  const pulse=sin(PI*clamp(t*2.5));
  glow(0,-5,18+18*kick,.66*kick);
  for(let j=0;j<3;j++)
   arc(0,8,r,r*.44,j*TAU/3+.28*a,1.8*fade,3+j%2,1.1+1.6*fade);
  if(is('fire')){
   for(let j=0;j<7;j++){
    const u=j*2.4,x=cos(u)*19*reach,y=7+sin(u)*8;
    flame(x,y,(16+23*(1-abs(x)/23))*kick,4+4*kick,u+a*2);
   }
  }else if(is('water')){
   for(let j=0;j<11;j++){
    const b=j*TAU/11,lift=(20+9*sin(2.4*j))*kick;
    for(let i=0;i<20;i++){
     const q=i/20,h=q*q*reach;
     let x=cos(b)*(q*9+18*h),y=8+sin(b)*h*13-lift*q;
     ball(x,y,(4-q*2)*fade,(5-q*2)*fade,j%2+1);
     if(fade>.22)line(x,y-2*fade,x+1,y-2*fade,j%2+3);
    }
    pearl(cos(b)*29*reach,8+sin(b)*11*reach-lift*1.35,2.25*fade);
   }
  }else if(is('steam')){
   for(let i=0;i<12;i++){
    let f=clamp((t-.015*i)*1.15),s=sin(PI*f**.68),b=i*2.4;
    mist((sin(b)*20+4*cos(b*3))*reach,9+cos(b)*11-27*f, (.5+.5*s)*(8+i%6)*clamp((1-f)*3));
   }
  }else if(is('earth')||is('metal')||is('ice')){
   for(let i=0;i<7;i++){
    const x=(i-3)*6*reach,y=8+7*cos(i*2.3);
    if(is('earth'))rock(1.3*x,y-17*kick*(1+.4*sin(i)),(4+i%5)*kick,a+i);
    else if(is('metal')){
     const b=i*TAU/7-PI/2,dx=cos(b)*reach,dy=sin(b)*reach;
     shard(dx*8,dy*5,dx*31,dy*24-4,5*fade,true);
     star(dx*32,dy*27-4,3.8*kick);
    }else shard(x*.65,y,x*1.55,y-kick*(38-abs(x)),6*fade);
   }
  }else if(is('lightning')){
   for(let i=0;i<4;i++)if(t<.68)bolt(i*7-13,-34,(i-1)*7,9,7,a*3+i);
   star(0,6,13*kick);
  }else if(is('air')||is('storm')){
   for(let j=0;j<6;j++){
    const h=j*6,u=j*1.7+a*2,y=15-h*kick,rx=(15+3*j)*reach;
    arc(0,y,rx,6,u,4.6*fade,2,4,4);
    arc(0,y-1,rx,6,u+.1,4.4*fade,4,2,4);
    arc(0,y-2,rx,6,u+.2,2*fade,6,1,4);
   }
   if(is('storm')&&t<.55)bolt(-5,-33,1,9,9,a*3);
  }else if(is('dark')||is('void')){
   for(let j=0;j<7;j++)arc(0,-3,(15+j*3)*kick,(9+j*2)*kick,3*t+j*.95,1.5,2+j%3,3);
   ball(0,-3,17*kick,17*kick,0);
   arc(0,-3,17*kick,17*kick,0,TAU,5,2);
   if(is('dark'))star(0,-3,10*kick);
   else arc(0,-3,29*kick,6*kick,a,4.4,4,3,-7);
  }else{
   for(let j=-2;j<=2;j++){
    const x=j*10*reach,y=8+4*cos(j);
    shard(x,y,x,y-(31-5*abs(j))*kick,3*fade);
    star(x,y-12*kick-3,3*kick);
   }
   star(0,-5,15*kick);
   if(is('radiance'))arc(0,-6,25*kick,25*kick,a,TAU,5,2);
  }
  for(let j=0;j<13;j++){
   const b=j*2.4,x=cos(b)*33*reach,y=8+sin(b)*15*reach-kick*(6+j*7%16);
   if(is('earth'))rock(x,y,1.7*fade,b+a);
   else if(!is('steam')&&fade>.28)star(x,y,(j%3===0?2.45:1)*fade);
  }
  if(pulse>0)star(0,1,14*pulse);
 }
 if(pass===2){
  // Sparse accents only. The actual field boundary is determined by the map.
  if(is('steam')){
   for(let j=0;j<6;j++){
    const b=j*TAU/6;
    mist(12*cos(b)+sin(a+b)*3,1+sin(b)*5-2*cos(a+b),7.4+1.3*sin(a+b));
   }
  }else if(is('fire')||is('lightning')){
   for(let i=-1;i<=1;i++){
    glow(i*8,3,14,.32);
    flame(i*8,6+abs(i)*2,11+3*sin(a*2+i*4)+(i===0?7:0),4,a+i*2);
    let f=wrap(uv+i/3);if(f<.8)dot(i*8+3*sin(a+2*i),-7-f*13,5);
   }
  }else if(is('water')){
   for(let j=0;j<2;j++){
    let x=j*15-8,f=wrap(uv+.5*j),r=2+f*10;
    arc(x,2-j*6,r,r*.39,a,4,4);
    if(f<.65)pearl(x,1-j*6-7*f,2.3-f);
   }
  }else if(is('earth')){rock(-6,1,5,1.2);rock(3,-2,4,.5);rock(9,4,3,2)}
  else if(is('air')||is('storm')){
   arc(0,0,18,6,a,4.1,4,2,-4);arc(0,1,13,5,a+3,4,4,1,-2);star(18*cos(a),6*sin(a)-4*cos(a),2.2);
  }else if(is('metal')){
   for(const [x,y] of [[-8,3],[6,-4],[9,6]]){
    for(let i=0;i<3;i++)shard(x,y,x+8*sin(i*TAU/3),y-8*cos(i*TAU/3),3,true);
    ball(x,y,2,2,4);dot(x-1,y-1,6);
   }
   star(7,-8,2+1.3*sin(a));
  }else if(is('ice')){
   for(let j=-1;j<=1;j++)shard(j*6,7,j*10,-12+6*abs(j),4);
   star(4*cos(a),-2+4*sin(a),2);
  }else if(is('light')||is('radiance')){
   for(let j=0;j<3;j++){const f=wrap(uv+j/3);star(j*9-9,6-15*f,sin(PI*f)*4)}
  }else{
   arc(0,0,14,6,a,4,3,3,2);arc(0,0,10,5,a+PI,3.8,5,2,2);star(0,-1,3+cos(a));
  }
 }
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){
  const i=x+y*W,idx=4*(frame*W+x+width*((k+pass*MATERIALS.length)*W+y));
  const color=paper[i];
  const edge=x&&y&&x<W-1&&y<W-1&&(paper[i-1]||paper[i+1]||paper[i-W]||paper[i+W]);
  if(color||edge){
   colors[color?color-1:0].copy(data,idx);data[idx+3]=color?255:pass===2?130:218;
  }else if(light[i]>.025){
   colors[3].copy(data,idx);data[idx+3]=round(clamp(light[i])*220);
  }
 }
}

for(let layer=0;layer<3;layer++)
 for(const kind of MATERIALS)for(let frame=0;frame<N;frame++)paint(kind,frame,layer);
const raster=sharp(data,{raw:{width,height,channels:4}});
writeFileSync('public/art/arcana.png',await raster.png({compressionLevel:9}).toBuffer());
// Small in-place demonstrations for the player guide. They use the actual
// combat frames, without a second source of timings or hand-painted copies.
for(const [row,name] of MATERIALS.slice(0,6).entries()){
 const strip=Buffer.alloc(N*W*W*4);
 for(let i=0;i<N;i++)for(let y=0;y<W;y++){
  const p=4*((row*W+y)*width+i*W);
  data.copy(strip,4*(i*W+y)*W,p,p+W*4);
 }
 const gif=await sharp(strip,{raw:{width:W,height:N*W,channels:4,pageHeight:W}})
  .gif({loop:0,delay:Array(N).fill(50),dither:0,keepDuplicateFrames:true}).toBuffer();
 writeFileSync('docs/guide/'+name+'.gif',gif);
}
console.log(MATERIALS.length+' materials · '+N+' cells · flight, impact, terrain');
