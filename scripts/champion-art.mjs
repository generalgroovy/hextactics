import {canvas,clamp,foot,local,paint,release} from './ink.mjs';

import {motion} from './performances.mjs';
import {regalia,insignia,offhand} from './regalia.mjs';
// Body type, surcoat, metalwork, complexion, hair, weapon, spell light.
export const cast={
 oh_tipi:'seakin water steel water ice trident water',
 s_wayne:'hobbit dark gold skin iron focus dark',
 red_baron:'lich wine iron bone bone pyre fire',
 grace_reava:'sylph plum gold skin wine rapier light',
 wa_bidi:'goblin air leather moss iron blades air',
 steezo:'sapper leather iron moss leather bomb fire',
 treevor_mason:'elder moss iron wood moss maul earth',
 oll_i:'wolf ember steel iron ash axe fire',
 fluup:'orc iron steel moss ink cleaver ice',
 nico_lai:'gnome water gold skin steel staff water',
 spai_si:'imp moss gold skin ink bow air',
 leaf_hidden:'druid moss wood wood air staff air',
 ha_rekt:'drake dark iron iron dark pyre water',
 dr_apex:'basalt steel iron iron steel scepter water',
 haara:'nymph air gold skin moss staff light',
 hesus_christo:'elf moss gold skin air glaive air',
 grimm_bow:'troll dark gold dark iron bow dark',
 biggy_bob:'dwarf earth iron skin leather maul light',
 jan_wicked:'duelist iron steel skin ink sword ice',
 ba_djoh:'minotaur wine gold leather earth axe fire',
 urzh:'jade air iron sage moss maul air',
 donnok:'berserker ember steel skin ember cleaver fire',
 djonah_thaan:'vampire wine iron ash ink rapier dark',
 luuh_i_zeh:'weaver plum iron ash dark blades dark',
 juul_i_yaina:'fiend wine gold skin ember pyre fire',
 faab_i_yaina:'angel light gold skin bone sword light',
 joh_haynes:'warlord leather iron moss ember maul fire',
 h_le_ne:'geode dark steel ash plum scepter dark',
 fimu_yashiha:'rowan ember wood wood ember staff earth',
 sai_laas:'seer water steel ash air focus ice',
 anh_kaah:'moon ice steel ash ice crescent ice',
 crokeh_taas:'anuran moss gold moss air pyre fire',
 pah_ulusz:'stalker earth gold ash ink blades dark'
};
const {ink:I,steel:S,iron:N,gold:G,leather:B,bone:W,wood:O,ice:C}=paint;
const black=I[0];
function jewel(g,x,y,hue,size=2){
 g.oval(x,y,size+1,size+1,black);g.oval(x,y,size,size,G[3]);g.oval(x,y,size-1,size,hue[2]);
 g.line(x,y-size+1,x,y+size-1,hue[5]);g.dot(x,y-1,hue[6]);
}
function horn(g,x,y,d,w,h,ramp=W){
 const {p,l}=local(g,x,y,d);
 p(ramp[1],[0,2,w*.4,2,w*.83,-h*.19,w,-h*.56,w,-h,w*.78,-h*.56,w*.4,-h*.37,0,-h*.34]);
 p(ramp[3],[0,-h*.31,w*.42,-h*.33,w*.8,-h*.53,w,-h,w*.8,-h*.25,w*.42,0,0,1]);
 l(ramp[5],[0,-h*.31,w*.42,-h*.35,w*.79,-h*.53,w,-h]);
 l(ramp[2],[w*.32,-h*.32,w*.47,0]);l(ramp[2],[w*.57,-h*.45,w*.72,-h*.23]);
}
function head(g,a,x,y){
 const {z,kind,is,cloth:F,skin:T,hair:H,glow:E}=a;
 const {taper,line,dot}=g;
 const {p,l,m,pix}=local(g,x,y);
 const look=z.side?3:0;
 const pair=(fn)=>{for(const d of [-1,1])fn(local(g,x,y,d),d)};
 const eyes=(gap,at,hue,angry=true)=>{
  for(const d of [-1,1]){
   const u=x+look+d*(z.side?gap-1:gap);
   line(u-2,y+at,u+1,y+at,I[0],1);
   if(!z.blink){
    line(u-1,y+at,u+1,y+at-(angry&&d>0?1:0),hue[4]);
    dot(u+(d>0?0:1),y+at,hue[6]);
   }
  }
 };
 if(a.tree){
  m(0,0,10,12,O,2);
  pair(({p,l},d)=>{
   l(O[1],[5,1,11,-8,13,-15],1);l(O[4],[5,0,10,-8,12,-14]);
   l(O[3],[11,-8,17,-10,19,-13],1);
   p(O[2],[6,-8,11,-5,9,7,5,12,4,4]);
   l(O[5],[7,-6,9,-4,7,5,5,9]);
   if(kind==='druid')horn(g,x+d*6,y-5,d,9,12,O);
  });
  for(let i=-4;i<=4;i+=2){
   const u=i*3;
   m(u,-9+Math.abs(i),5,4,H,2);
   p(H[4],[u-5,-9,u+1,-14+Math.abs(i),u+4,-8,u-2,-10,u-4,-6]);
   l(H[5],[u-4,-9,u,-11]);
  }
  if(is('rowan')){l(G[5],[-8,-10,-3,-9,-1,-11,3,-8,9,-10]);jewel(g,x,y-7,E)}
  if(!z.back){
   for(let j=-6;j<=6;j+=3){l(O[1],[j,-4,j-1,1,j,5,j-2,10]);l(O[4],[j+1,-4,j,1,j+1,5,j-1,9])}
   eyes(4,-1,E);p(O[5],[0,-2,2,4,-1,3]);l(I[0],[-4,5,-1,6,3,5]);
   for(let j=-5;j<=6;j+=2)taper(x+j,y+6,1.6,x+j-1,y+12+(j%3),0,j%3?O[3]:H[3]);
  }
  return;
 }
 if(a.stone){
  p(T[2],[-10,-4,-7,-10,0,-12,8,-8,10,3,6,10,-3,11,-9,6]);
  p(T[4],[-10,-4,-7,-10,0,-12,4,-7,1,-2,-7,3,-10,0]);
  p(T[3],[0,-12,8,-8,9,-3,3,0,4,-7]);l(T[5],[-10,-4,-7,-10,0,-12,4,-7]);
  pair(({p,l},d)=>{
   p(T[1],[8,-6,13,-2,11,6,6,9,8,2]);l(T[4],[8,-6,12,-2,10,4]);
   if(kind!=='basalt'){
    const v=is('jade')?14:10;
    p(E[2],[5,-5,12,-v,11,-4,8,-1]);l(E[4],[6,-6,12,-v,10,-5]);
   }else jewel(g,x+10*d,y-1,E);
  });
  if(!z.back){
   p(black,[-8,-3,-2,-1,1,-1,8,-3,5,2,-5,2]);eyes(4,0,E);
   p(N[4],[-7,1,-1,3,5,1,3,5,2,9,-3,9]);l(N[6],[-7,1,0,4,5,1]);
   for(let i=-3;i<=3;i+=2)l(N[1],[i,4,i,8]);
   jewel(g,x,y-6,E);
  }
  return;
 }
 if(a.beast){
  const bull=is('minotaur'),wolf=is('wolf'),fin=is('seakin'),frog=is('anuran');
  const angle=z.side?6:2;
  m(0,0,bull?11:10,10,T,2);
  pair(({p,l},d)=>{
   if(fin||is('drake')){
    p(T[2],[5,-5,17,-12,14,-4,19,-6,13,1,16,2,8,6]);
    for(let i=0;i<3;i++){l(H[4],[6,-3+i*3,16-i,-11+i*6]);l(T[1],[8,-2+i*3,14-i,-8+i*6])}
    p(T[4],[6,0,10,-3,8,5,4,8]);
   }else if(!frog){
    p(H[2],[5,-5,12,wolf?-14:-7,11,1,6,3]);p(H[4],[7,-5,11,wolf?-13:-6,9,-1]);
    if(wolf)for(let j=0;j<4;j++)p(j%2?T[2]:T[4],[7,-3+j*2,14-j,4+j*2,6,4+j*2]);
   }else{m(7,-4,5,5,T,3);l(T[5],[3,-7,8,-9,11,-7])}
   if(bull||is('drake'))horn(g,x+7*d,y-4,d,bull?13:9,12,bull?W:N);
  });
  if(fin||is('drake'))for(let j=-2;j<=2;j++){
   const h=14-Math.abs(j)*2,u=j*3;
   p(T[2],[u-3,-5,u-2,-h,u+2,-9,u+3,-5]);l(H[4],[u-3,-6,u-2,-h,u+1,-8]);
  }
  if(!z.back){
   pair(({p,l})=>{
    p(T[4],[0,-5,8,-7,11,-4,4,-2,1,-1]);l(T[5],[2,-3,7,-6,9,-6]);
   });
   eyes(frog?7:5,frog?-3:-1,bull||wolf||fin?paint.fire:E);
   const {p:sn,l:sl}=local(g,x+angle,y);
   if(frog){
    sn(T[3],[-13,0,-8,-2,4,-1,9,2,7,7,-1,10,-10,6]);
    sl(T[5],[-12,0,-8,-1,1,0,6,2]);sl(black,[-12,2,-6,5,5,5,8,3]);sl(W[3],[-9,5,-5,7,4,7]);
    sl(T[0],[-4,1,-3,2]);sl(T[0],[1,1,2,2]);
   }else if(fin||is('drake')){
    sn(T[3],[-8,2,-1,-2,6,0,8,4,5,8,-4,8,-9,4]);
    sn(T[4],[-7,1,-1,-2,5,1,6,3,-4,3]);sl(H[5],[-6,1,-1,-2,4,0]);
    sl(black,[-9,3,-6,5,5,5,8,3]);sl(T[5],[-6,6,4,6]);
    sl(T[0],[-2,1,-1,2]);sl(T[0],[3,1,4,1]);
    for(let j=-6;j<6;j+=3)sl(W[5],[j,5,j+1,6]);
   }else{
    sn(bull?B[3]:H[4],[-9,1,-1,-2,5,1,6,6,2,9,-4,9,-9,6]);
    sn(bull?B[2]:N[1],[-5,2,0,1,5,2,3,5,-3,5]);
    sl(black,[-3,3,-2,4]);sl(black,[2,3,3,4]);sl(black,[-7,5,-2,7,4,7]);
    if(bull)sl(G[5],[-2,4,-2,8,0,9,2,8,2,4]);else{sl(W[6],[-6,5,-5,8]);sl(W[6],[4,5,3,8])}
   }
  }
  return;
 }
 const brute=is('orc','troll','warlord'),horned=is('imp','fiend','lich','troll');
 const beard=is('dwarf','gnome','berserker');
 const taperFace=is('elf','vampire','moon','sylph','seer','nymph','angel','weaver');
 const human=taperFace||is('duelist','hobbit','imp','fiend');
 const goblin=is('goblin','sapper');
 const skull=is('lich');
 const r=brute||beard?9:human?6:7;
 if(taperFace||is('duelist','hobbit','berserker'))pair(({p,l})=>{
  const len=kind==='duelist'||kind==='hobbit'?7:15+z.trail;
  p(H[1],[2,-6,r+1,-3,r+2,6,r+5,len,r,11,r+1,len+2,3,len-2]);
  l(H[3],[5,-5,r,1,r+1,8,r+4,len-1]);
 });
 m(0,-2,r,8,skull?W:H,2);
 if(horned)pair((_,d)=>horn(g,x+5*d,y-4,d,kind==='lich'?8:6,kind==='lich'?11:9,kind==='fiend'?B:W));
 if(goblin||brute||is('elf','moon','sylph','nymph','seer','vampire'))pair(({p,l})=>{
  const u=goblin?17:taperFace?12:14;
  p(T[2],[r-2,0,u,-6,r+3,2,r-1,3]);l(T[4],[r-1,0,u,-6]);l(T[1],[r+1,1,u-2,-3]);
 });
 if(!z.back){
  const {p:f,l:s}=local(g,x+look,y);
  f(T[2],[-r,-4,-3,-8,r-1,-5,r-1,3,3,8,-1,8,-r+1,4]);
  f(T[3],[-r,-4,0,-7,4,-4,3,3,0,7,-4,4]);f(T[4],[-r+1,-4,-1,-6,2,-3,0,-2,-5,-1]);
  if(skull){
   f(W[4],[-7,-6,-5,-9,1,-10,6,-6,7,1,5,4,3,8,-4,8,-5,3,-7,2]);
   f(W[5],[-6,-6,-4,-8,1,-9,4,-5,0,-3,-6,-4]);s(W[2],[-2,-9,-1,-7,-3,-5]);
   f(I[0],[-7,-3,-1,-1,-2,2,-5,2]);f(I[0],[6,-3,1,-1,2,2,5,2]);eyes(4,0,paint.fire);
   f(black,[0,1,-2,4,1,4]);s(W[1],[-5,5,-1,6,4,5]);
   for(let i=-3;i<5;i+=2)s(W[2],[i,5,i,7]);
  }else{
   const gap=brute?5:goblin?4:3;
   for(const d of [-1,1]){
    s(T[1],[d,0,d*(gap+2),-2,d*(gap+1),1,d,1]);
    s(H[1],[d,-1,d*(gap+1),-3,d*(gap+2),-2]);
    if(!z.blink){s(taperFace?C[4]:G[4],[d*gap,0,d*(gap+1),-1]);pix(look+d*gap,0,is('vampire','fiend')?paint.fire[5]:W[5])}
    s(T[4],[d*(gap+1),1,d*gap,2]);
   }
   f(T[4],[0,-2,goblin?4:2,goblin?5:3,-1,2]);s(T[1],[0,3,goblin?4:2,goblin?5:3]);
   s(T[1],[-3,5,-1,4,3,5]);s(T[4],[-1,6,1,6]);
   if(brute)for(const d of [-1,1]){s(T[1],[4*d,5,7*d,2]);s(W[5],[4*d,6,5*d,2,5*d,6])}
   if(is('duelist','warlord','troll'))s(B[3],[-5,-4,-3,1,-2,3]);
   if(beard||is('hobbit')){
    const len=kind==='hobbit'?9:kind==='gnome'?11:15;
    f(H[1],[-r,0,-4,4,4,4,r,0,r-2,len-4,2,len,0,len+1,-r+1,len-5]);
    for(let u=-r+2;u<r;u+=2)s(H[u%3?3:4],[u,3,u+1,6,u*.63,len-Math.floor(Math.abs(u)*.6)]);
    s(H[4],[-6,5,-2,3,3,3,6,5]);s(H[0],[-2,5,2,5]);
    if(kind==='dwarf')s(G[4],[-3,11,3,11]);
   }
   if(is('sapper','gnome'))for(const d of [-1,1])jewel(g,x+look+4*d,y,E,3);
  }
 }

 if(skull){
  p(G[2],[-8,-5,-9,-11,-5,-7,-3,-11,-1,-8,1,-14,3,-8,5,-11,6,-6,9,-10,7,-4,1,-2]);
  l(G[4],[-8,-10,-6,-6,0,-4,6,-6,9,-10]);l(G[5],[-2,-7,1,-12,1,-6]);jewel(g,x,y-5,paint.wine);
 }else if(is('dwarf','sapper')){
  m(0,-6,10,6,F,3);p(B[1],[-11,-6,-5,-5,9,-7,10,-3,0,-1,-11,-3]);l(G[4],[-10,-5,1,-3,10,-5]);
  if(is('dwarf')){p(G[3],[-1,-10,2,-10,2,2,0,3,-1,0]);l(G[5],[0,-9,0,1])}
  else {l(B[3],[-7,-9,-5,-12,3,-12,6,-9]);l(G[4],[5,-5,7,-9,12,-10])}
 }else if(is('hobbit','seer')){
  p(F[2],[-10,9,-11,-3,-6,-12,3,-14,9,-7,10,8,7,5,4,-4,-1,-5,-6,0,-7,7]);
  l(F[4],[-10,3,-9,-4,-5,-11,0,-12]);l(G[4],[-8,4,-6,-3,0,-6,5,-4,9,6]);
 }else if(brute||is('berserker','goblin')){
  for(let j=0;j<4;j++)p(H[2+j%3],[-6+3*j,-4,-9+3*j,-14+j%2*4,-1+3*j,-9,1+3*j,-5]);
  l(H[5],[-7,-12,-4,-8,-3,-5]);
 }else{
  p(H[2],[-r,0,-r-2,-6,-r+1,-10,1,-11,r,-7,r+1,3,4,-3,1,-6,-3,-3,-5,1]);
  for(let j=-4;j<=4;j+=2)l(H[3+(j===-2?1:0)],[j,-9,j-3,-7,j-5,-3]);
  if(is('duelist','fiend','gnome'))for(let j=-2;j<3;j++)p(H[2+Math.abs(j)],[-3+j*2,-5,-7+j*2,-11-Math.abs(j)%2*2,2+j*2,-7,1+j*2,-4]);
  if(is('moon','nymph','sylph','angel','weaver')){
   l(G[4],[-7,-6,-2,-5,0,-3,7,-6]);jewel(g,x,y-5,E);
   if(is('moon')){m(-4,-10,5,3,H);l(W[5],[-3,-12,-4,-9,-1,-7,3,-9])}
   if(is('nymph'))pair(({p})=>p(paint.moss[4],[5,-4,13,-12,10,-6,6,-3]));
   if(is('angel')){l(G[4],[-9,-10,-6,-13,4,-14,9,-12,6,-10,-2,-9,-9,-10]);l(G[6],[-9,-10,-4,-12,5,-13])}
  }
 }
}
function weapon(g,a,x,y){
 const {weapon:id,z,glow:E,metal:V}=a;
 const {line,rod,poly,oval,taper,rect,dot}=g;
 const tilt=z.turn;
 const u=clamp(x+tilt,12,82),v=Math.max(13,y-(id==='maul'||id==='axe'?26:36)+z.fold*8+Math.round(Math.abs(tilt)*.36));
 const {p,l}=local(g,u,v);
 if(['staff','trident','maul','scepter','axe','glaive','crescent'].includes(id)){
  const end=Math.min(79,y+22);
  rod(clamp(x-(u-x)*(end-y)/Math.max(14,y-v),4,90),end,2,u,v,2,O);
  line(x,y,u,v,G[2]);for(let j=6;j<y-v-4;j+=7){const a=Math.round(u+(x-u)*j/(y-v));rect(a-2,v+j,5,2,N[1]);rect(a-2,v+j,4,1,G[4]);dot(a-1,v+j,G[6])}line(u-1,v+2,u-1,v+6,G[5]);rect(x-2,y+5,4,2,G[3]);
  if(id==='trident'){
   for(const d of [-1,0,1]){
    const h=d===0?8:4;
    p(S[3],[0,2,d*6,-1,d*7,-h,d*5+1,-1,0,5]);l(E[5],[0,1,d*5,-1,d*7,-h]);
    taper(u+d*7,v-h+4,2,u+d*7,v-h-2,0,C[5]);
   }
   jewel(g,u,v+3,E);
  }else if(id==='maul'){
   p(N[1],[-10,-4,7,-7,11,-4,11,4,-7,7,-10,4]);p(V[3],[-9,-4,6,-6,8,-4,7,2,-8,4]);
   p(V[5],[-9,-4,5,-6,9,-4,-6,-1]);l(N[0],[-5,0,-5,4,-3,5]);
   l(G[4],[3,-5,4,3,5,4]);l(S[4],[9,-4,10,1]);jewel(g,u-1,v,E);
  }else if(id==='axe'){
   p(N[1],[-8,-3,0,-2,9,-8,11,0,8,9,5,5,0,3,-7,5,-6,0]);
   p(S[3],[0,-1,9,-7,10,0,8,8,7,4,1,2]);l(S[6],[9,-7,10,0,8,8]);l(S[4],[-7,-3,-5,0,-7,5]);jewel(g,u,v,E);
  }else if(id==='glaive'){
   p(S[4],[-2,4,3,-9,6,-10,6,-3,0,6]);l(W[6],[1,5,5,-4,6,-10]);l(G[4],[-2,4,0,7]);
  }else{
   if(id==='crescent'){p(S[4],[5,-9,-2,-5,-3,1,0,5,8,6,-1,8,-8,4,-8,-4,-3,-9]);l(C[6],[-5,-6,-6,0,-3,5,2,7])}
   else for(const d of [-1,1]){l(V[3],[d*6,-6,d*5,1,0,7],1);l(G[5],[d*6,-6,d*5,1,0,7])}
   jewel(g,u,v-1,E,4);
  }
 }else if(['sword','rapier','cleaver','blades'].includes(id)){
  const r=id==='cleaver'?5:id==='rapier'?1:2;
  const tipY=Math.max(3,y-(id==='blades'?16:32)+z.fold*7+Math.abs(tilt)*.52);
  const tipX=Math.min(92,x+6+tilt);
  taper(x+1,y-3,r+1,tipX,tipY,0,N[1]);taper(x+1,y-3,r,tipX,tipY,0,S[4]);
  line(x+1-r,y-4,tipX,tipY,S[6]);line(x+1,y-4,tipX-1,tipY+2,E[3]);
  line(x-4,y-6,x+6,y,G[2],1);line(x-4,y-7,x+6,y-1,G[5]);jewel(g,x+1,y-3,E);
 }else if(id==='bow'){
  const {l}=local(g,x,clamp(y,30,66));
  l(B[3],[-4,-27,4,-22,8,-10,2,0,7,9,4,21,-4,25],1);
  l(G[5],[-4,-27,5,-22,9,-10,3,0,8,9,5,21,-4,25]);
  l(W[3],[-4,-26,-5-Math.round(z.push*13),0,-4,24]);
  l(G[4],[-12,-1,15,-1]);l(S[5],[11,-4,16,-1,11,1]);
 }else{
  const v=Math.max(18,y-9-z.trail);
  oval(x,v,7,7,id==='bomb'?N[1]:E[1]);oval(x,v-1,6,6,id==='bomb'?N[2]:E[3]);
  if(id==='bomb'){line(x-3,v-6,x+2,v-10,N[5],1);g.spark(x+3,v-11,3,paint.fire);rect(x-5,v,11,1,G[3])}
  else if(id==='pyre'){
   for(let j=-2;j<=2;j++){
    const u=x+j*2;
    poly(E[4],[u-3,v+2,u,v-4,u+j-z.trail,v-11-Math.abs(j)%2*4,u+3,v-3,u+2,v+2]);
   }
   taper(x,v+2,3,x+1,v-9,0,E[6]);
   for(const j of [-1,1]){line(x+j*5,v-2,x+j*3,v-8,E[5]);line(x+j*5,v-6,x+j*4,v-11,E[3]);line(x+j*3,v-14,x+j*4,v-15,E[4])}
  }else{oval(x-1,v-2,4,4,E[4]);g.spark(x-2,v-3,4,E);line(x-4,v+4,x+4,v+3,E[5])}
 }
}

// The last beat is a separate side-on drawing. Helmets and facial markings
// stay intact, and the equipment lands on the same baseline as the boots.
function fallen(g,a){
 const {z,metal:V,cloth:F,glow:E}=a;
 const fall=clamp((z.col-10)/4,0,1);
 const u=37-Math.round(fall*(a.stone?11:15)),v=Math.round((77-z.h+Math.min(17,z.legs-4))*(1-fall)+fall*64);
 const {poly,line,mass,rod}=g;
 poly(F[1],[u-7,v-4,56,62,70,75,47,78,10,78]);
 poly(F[3],[u,v-1,45,62,57,70,30,73,9,77]);
 line(10,76,33,71,F[4]);line(11,78,36,76,G[3]);
 for(const d of [1,-1]){
  const h=d>0?60:68;
  rod(48,69,6,63,h,5,N);rod(63,h,5,74,74,4,V);
  mass(63,h,5,4,V);line(61,h-2,64,h-3,V[5]);
  mass(75,75,7,3,N);line(73,73,80,74,V[4]);
 }
 rod(u+7,v+1,9,52,68,7,V);
 for(let j=0;j<3;j++)line(43+j*4,61+j,40+j*4,74,V[1]);
 rod(39,66,4,50,73,4,F);rod(50,73,4,65,75,3,V);
 mass(38,64,8,7,V);line(33,63,38,59,V[6]);line(38,59,44,62,V[4]);jewel(g,40,65,E);
 head(g,a,u,v);
 line(27,78,72,78,G[2],1);line(30,77,69,77,G[4]);line(50,75,50,81,G[5]);line(52,77,81,76,V[5]);
 if(z.col===13)g.spark(41,57,3,E);
 return g.seal();
}
export function champion(id,row,i){
 const [kind,cloth,metal,skin,hair,item,magic]=cast[id].split(' ');
 const is=(...types)=>types.includes(kind);
 const tree=is('elder','rowan','druid'),stone=is('basalt','geode','jade');
 const beast=is('wolf','drake','minotaur','seakin','anuran');
 const large=stone||tree||is('warlord','orc','troll','wolf','drake','minotaur');
 const dwarf=is('dwarf','berserker');
 const broad=large||dwarf||is('lich'),robe=is('hobbit','seer','nymph','sylph','moon','weaver','angel','vampire','gnome');
 const wing=is('drake','angel','sylph','moon');
 const g=canvas(),z=motion(kind,row,i);
 const {poly,line,rod,mass,rect,dot,taper}=g;
 const F=paint[cloth],V=paint[metal],H=paint[hair],T=paint[skin],E=paint[magic];
 const a={z,kind,is,cloth:F,metal:V,skin:T,hair:H,weapon:item,glow:E,tree,beast,stone};
 
 const x=45+Math.max(-5,z.shift),h=z.h;
 const floor=foot-(z.loft?3+Math.max(0,z.rise):is('anuran')&&z.cast?Math.max(0,z.rise-3):0);
 const belt=Math.min(73,foot-z.legs-z.rise+z.fold);
 const shoulder=foot-h+14-z.rise+z.fold;
 const y=Math.max(17,foot-h-z.rise+z.fold*3)+(z.hit&&i<3?1:0);
 const sx=clamp(x+z.lean+(z.side?1:0)+Math.round(z.push*2)+z.fold*2,38,53);
 const hx=sx+(z.side?2:0)+z.fold*2+Math.round(z.lean*.32+z.swing);
 const width=z.side?Math.round(z.width*.8):z.width;
 if(z.fold>=2)return fallen(g,a);
 const {p,l}=local(g,x,belt);
 regalia(g,a,sx,shoulder);
 // The cloak has a different arc from the weight-bearing leg.
 if(!stone&&!is('orc','goblin','sapper','wolf','anuran')){
  const spread=z.trail+(z.walk?5:1),hem=Math.min(79,foot-(robe?2:9)-z.trail);
  const a=x-width-7-spread,b=x+width+4;
  poly(F[0],[sx-width,shoulder-4,sx+width,shoulder,b,hem-4,x+7,hem,a+7,hem-4,a-3,hem]);
  poly(F[2],[sx-width+1,shoulder-4,x,belt-4,a+7,hem-5,a,hem-3,a+3,hem-12]);
  line(sx-width,shoulder,a,hem-4,F[3]);line(a,hem-3,a+8,hem-7,G[3]);
  poly(F[1],[sx+width-1,shoulder,x+width-3,hem-4,b+4,hem-2,b,hem-10]);
 }
 if(is('seakin','wolf','drake')){
  const u=Math.max(12,x-26),v=floor-8-z.trail;
  rod(x,belt,6,u,v,5,T);rod(u,v,5,u-7,v-11,3,T);
  taper(u-7,v-11,4,u-4,v-19,0,H[3]);line(u-7,v-10,u-4,v-18,H[5]);
  if(is('seakin'))for(let j=0;j<4;j++)taper(u+j*4,v-3-j,2,u-5+j*4,v-9-j,0,C[3]);
 }
 if(wing)for(const d of [-1,1]){
  const {p,l}=local(g,sx,shoulder,d),top=Math.max(5-shoulder,-18-2*z.trail-Math.round(8*z.push));
  if(is('drake')){
   p(F[1],[5,4,22,top+3,30,top,37,-2,38,10,32,5,28,12,22,7,18,16,10,11]);
   for(let j=0;j<4;j++){
    const u=37-j*6;
    p(F[2+j%2],[24,top+5,u,3+j*2,u-4,9+j*2]);l(N[4],[24,top+3,u,7+j*2]);
   }
   l(N[3],[7,4,22,top+3,27,top-1,31,top+2,37,-2],1);l(S[5],[11,-4,23,top+3,29,top-1]);
  }else{
   for(let j=0;j<7;j++){
    const end=clamp((is('sylph')?31:is('moon')?27:36)-j*(is('moon')?-1:2)+z.lag,16,36),alt=top+j*(is('sylph')?4:6);
    p(F[2],[4,9,20,alt+3,end,alt,24,alt+8,12,12]);
    p(is('angel')?W[5]:C[4],[9,7,19,alt+4,end,alt,21,alt+7]);
    l(is('angel')?W[6]:E[6],[9,7,20,alt+4,end,alt]);
   }
  }
 }
 if(is('weaver'))for(const d of [-1,1])for(let j=0;j<4;j++){
  const u=sx+d*(21+3*j),v=shoulder-23+j*11+Math.round(Math.sin(z.angle+j*1.1)*4)-Math.round(z.push*6);
  rod(sx,shoulder+2,2,u,v,2,F);rod(u,v,2,u+d*4,v+17,0,N);dot(u,v,E[5]);
 }
 // Legs, articulated knees, greaves, and a distinct heel and toe at contact.
 for(const d of [1,-1]){
  const step=z.step*d,base=45+d*(z.side?Math.round(.65*z.stance):z.stance)+Math.round(step*z.stride*(z.side?.86:.33))+Math.round(z.push*(d>0?4:-2));
  const lift=z.walk?Math.max(0,d*z.cycle):0;
  const bottom=Math.min(80,floor-Math.round(lift*z.flex));
  const kx=base+(z.side?4:1)+Math.round(4*lift)+z.fold*(d>0?3:-2);
  const ky=Math.min(75,Math.round((belt+bottom)*.49-lift*2));
  const w=z.width>=18?7:broad?6:z.width<10?3:4,far=d>0;
  rod(x+d*5,belt,w+1,kx,ky,w,N,far?2:3);
  rod(kx,ky,w,base,bottom-3,w-1,V,far?2:3);
  mass(kx,ky,w,3,V,far?2:3);
  line(kx-w,ky-2,kx+1,ky-3,V[5]);line(kx-2,ky+2,base-1,bottom-4,V[4]);
  const {p,l}=local(g,base,bottom,z.side?1:d);
  p(I[0],[-w,-6,w,-6,w+1,-4,w+6,-2,w+6,0,-w-1,0]);
  p(V[2],[-w,-6,w,-6,w,-4,w+4,-2,1,-1,-w,-2]);l(V[4],[-w+1,-5,2,-5,w+2,-2]);
  // Hinged knee guards, straps on the greave and segmented sabatons.
  if(!robe&&ky<bottom-5){
   const h=Math.round((ky+bottom)*.5);
   l(black,[-w,-5,2,-4,w,-5]);l(G[3],[-w,-6,1,-5,w,-6]);
   l(V[4],[0,-3,w,-3,w+2,-1]);l(V[3],[w+3,-2,w+4,-1]);
   line(kx-3,ky-1,kx,ky+2,V[5]);line(kx,ky+2,kx+3,ky-2,V[3]);
   line(kx,ky+3,base,h+1,V[1]);dot(kx-1,ky,V[6]);dot(base-1,h,V[5]);
  }
  if(beast)for(let k=0;k<3;k++)p(W[4],[k*3+1,-3,k*3+2,-1,k*3,-1]);
 }
 if(robe||is('duelist','druid','elf','fiend','lich')){
  const h=Math.min(foot-belt-2,robe?24:18);
  for(const d of [-1,1]){
   const {p,l}=local(g,x,belt,d);
   p(F[1],[1,-3,9,-4,13,h-1,7,h-4,3,h]);p(F[3],[2,1,7,0,9,h-5,5,h-3]);
   l(F[4],[4,1,6,h-6]);l(G[4],[1,1,3,h-1,9,h-3]);
  }
 }
 // Torso, neck shadow, fluted cuirass and a broad belt.
 const q=shoulder-belt;
 const plate=robe?F:tree?O:is('wolf','anuran','orc','minotaur')?B:V;
 p(plate[1],[-width,q-1,0,q-5,width,q-1,width-2,q+9,8,2,-8,2,-width+1,q+7]);
 p(plate[3],[-width,q,0,q-3,3,q+6,0,-1,-7,-3,-width+1,q+5]);
 p(plate[2],[0,q-3,width-1,q+1,width-2,q+6,7,-4,2,-1]);
 for(let j=0;j<3;j++){
  const t=-2-j*4;
  p(plate[1],[-8-j,t-4,1,t-1,9+j,t-5,8+j,t,1,t+2,-8-j,t]);
  l(plate[4],[-7-j,t-4,1,t-1,8+j,t-4]);l(plate[2],[1,t,7+j,t-3]);
 }
 l(G[4],[-width,q+1,-4,q+6,1,q+7,8,q+5,width,q+1]);
 if(z.back){
  p(F[2],[-width,q-2,width,q-2,width+2,8,0,16,-width-2,10]);l(F[4],[-width,q+1,-9,4,-12,8]);
  p(G[4],[-4,q+6,0,q+3,4,q+6,0,q+11]);p(F[0],[-2,q+6,0,q+5,2,q+6,0,q+9]);
 }else{
  if(!broad){l(B[1],[width-1,q+2,-7,0],2);l(B[4],[width-2,q+1,-8,-1]);l(G[4],[5,q+4,2,q+8]);}
  jewel(g,x+1,shoulder+7,E,broad?3:2);
 }
 rect(x-10,belt-2,20,5,black);rect(x-10,belt-1,20,3,B[2]);line(x-9,belt-1,x+9,belt-1,B[4]);
 for(const d of [-9,-6,-3,5,8])dot(x+d,belt,G[4]);
 rect(x-3,belt-2,7,5,G[4]);rect(x-2,belt-1,5,3,I[0]);rect(x,belt,4,1,G[6]);
 if(!robe){p(F[2],[-5,3,6,3,4,12,1,15,-5,11]);l(G[4],[-4,3,-4,10,0,13,4,10]);l(F[4],[-2,5,-2,9])}
 if(!z.back){
  // Chest motif, layered ribs and flared faulds.
  for(const d of [-1,1]){
   const {p,l}=local(g,x,belt,d);
   if(!robe){
    p(plate[2],[8,0,11,-2,14,6,9,10,6,4]);l(plate[4],[8,1,11,0,14,6]);l(G[3],[7,4,10,8,14,6]);
    for(let j=0;j<2;j++){l(plate[0],[7,1+j*2,10,4+j*2,13,3+j*2]);l(plate[4],[8,3+j*2,10,5+j*2])}
   }
   for(let j=0;j<2;j++){
    const v=q+5+j*3;
    l(plate[0],[0,v+4,7,v+1,9,v]);l(plate[4],[1,v+2,6,v,9,v-1]);
   }
   if(a.tree)l(H[4],[2,q+9,4,q+6,10,q+2,6,q+1]);
  }
  if(broad)jewel(g,x,belt,E,2);
  if(is('hobbit','sapper','goblin','imp','elf','seer')){p(B[1],[-12,-1,-7,-1,-6,5,-12,6]);p(B[3],[-12,0,-8,-1,-7,4,-12,4]);l(G[5],[-11,1,-8,1])}
  if(!robe&&belt+14<foot){
   p(F[1],[-4,3,1,3,0,12,-4,9]);l(F[4],[3,4,2,11]);l(G[4],[-1,6,0,9,2,6]);l(G[5],[-2,5,0,6,2,5]);
  }
 }
 insignia(g,a,sx,shoulder,x,belt);
 // The free hand draws back as the weapon hand releases.
 const hands=[];
 for(const d of [-1,1]){
  const swing=z.swing*d,ax=sx+d*width;
  const handX=d===1?clamp(sx+width+4+z.grip+z.lead,34,76):clamp(sx-width-4-z.guardX-Math.round(z.swing*4+z.push*4),10,46);
  const handY=clamp(shoulder+16-(d===1?z.lift+z.guard:z.off+z.guardY)-Math.round(swing*3)-z.fold*3,20,73);
  const elbow=Math.round((ax+handX)/2+d*(5+z.push)-swing*3);
  const ey=Math.round((shoulder+handY)*.5+5);
  const rw=z.width>=18?6:broad?5:z.width<=10?3:4;
  rod(ax,shoulder+1,rw+1,elbow,ey,rw,F);mass(elbow,ey,rw,rw,V,2);
  rod(elbow,ey,rw,handX,handY,rw-1,V);line(handX-3,handY-3,handX+3,handY-3,G[3]);
  const {p,l}=local(g,ax,shoulder,d);
  if(!robe||is('angel')){
   const w=z.width>=18?(d<0?14:9):broad?10:7;
   p(N[0],[-6,-4,1,-7,w,-4,w+2,5,2,7,-4,4]);
   p(V[3],[-5,-4,1,-6,w,-3,w+1,3,2,4,-4,2]);p(V[2],[0,0,w,-3,w+1,3,2,4]);
   p(V[4],[-5,-4,0,-6,w-1,-3,0,-1]);l(V[6],[-4,-4,0,-6,5,-4]);l(G[4],[-4,2,2,5,w+1,3]);
   l(G[2],[-3,4,2,7,w+1,5]);l(S[5],[-3,-2,-2,0]);
   if(is('orc','warlord','troll','drake','lich','wolf'))for(let j=0;j<2;j++)p(W[4],[j*5,-4,4+j*6,-11+j*2,4+j*5,-3]);
   // Inset border, rivets and a sharp highlight. Wood and stone break the plate outline.
   l(V[1],[-3,0,2,3,w,1]);l(G[3],[-4,1,2,4,w,2]);l(V[5],[0,-4,3,-4,w-2,-3]);
   l(V[2],[3,-2,4,0,w-2,0]);l(V[5],[0,-4,2,-2]);l(V[6],[-4,-3,-1,-5]);
   l(N[0],[0,6,4,8,w,6]);l(V[4],[2,8,5,8,w-1,6]);
   if(tree){
    p(O[2],[-2,-3,1,-7,6,-6,10,-3,9,3,2,5]);l(O[4],[-1,-3,3,-5,8,-2,9,2]);l(O[5],[-2,-2,2,-6]);
    for(const j of [1,4,8])p(H[3+j%2],[j,-4,j+4,-9,j+1,-2]);
   }
   if(stone){p(N[3],[-3,-2,2,-11,6,-5,10,-7,9,1,1,5]);l(V[5],[-2,-3,2,-10,5,-4]);l(E[4],[2,-9,3,-4,8,0])}
   if(is('seakin','drake')){p(F[2],[-5,0,-1,-7,5,-6,8,0,4,2]);l(F[5],[-5,0,-1,-7,6,-5]);l(G[4],[-3,0,1,2,7,-1]);l(E[5],[-1,-4,1,-2,3,-4])}
   if(stone||tree)jewel(g,ax+d*5,shoulder-1,E);
  }else{l(G[4],[-3,-2,4,-2,7,6]);l(F[4],[-2,-3,3,-4,6,0])}
  hands.push({x:handX,y:handY,d});
 }
 if(is('duelist','vampire','lich','sylph','moon','imp','fiend','elf')){
  poly(F[2],[sx-12,shoulder-7,sx+9,shoulder-5,sx+5,shoulder+5,sx-6,shoulder+4]);
  line(sx-11,shoulder-5,sx+5,shoulder+3,F[4],1);
  const {p,l}=local(g,sx,shoulder);
  const end=-(is('duelist','sylph')?33:22)-z.trail,h=z.trail;
  p(F[2],[-6,-4,-16,-6,end,-2-h,end+2,3-h,end-3,7-h,-17,2-h,-11,0,-2,4]);
  l(F[4],[-18,-4,end,-1-h,end+1,3-h]);l(G[3],[-9,-4,-13,-5,-19,-3,end+1,-1-h]);
  p(F[3],[-11,-6,-6,-6,1,-1,8,-4,11,-5,8,0,1,4,-6,1]);l(F[5],[-10,-6,-5,-4,0,0,6,-3]);l(F[1],[-8,-2,0,3,8,-1]);
  jewel(g,sx-7,shoulder,G,2);
 }
 // Gorget and raised collar.
 line(sx-5,shoulder-8,sx+4,shoulder-8,V[1],2);
 if(!z.back){
  for(const d of [-1,1]){
   const {p,l}=local(g,sx,shoulder,d);
   p(V[2],[2,-1,6,-8,11,-9,9,-3,4,2]);l(G[4],[4,-4,10,-9,8,-3]);l(V[5],[3,-2,7,-4]);
  }
  jewel(g,sx,shoulder+6,E,broad?3:2);
 }
 head(g,a,hx,y);
 for(const hand of hands){
  const {x:u,y:v,d}=hand;
  if(d===1)weapon(g,a,u,v);
  else if(item==='blades'){taper(u,v,2,u-8,v+16,0,S[4]);line(u-1,v,u-8,v+16,W[6])}
  else if(is('lich','drake','duelist')){const c=is('duelist')?paint.dark:paint.water;mass(u,v-8,4,5,c);g.spark(u-1,v-9,3,c)}
  mass(u,v,broad?5:4,4,is('goblin','elf')?T:V,2);
  line(u-4,v-3,u+3,v-3,G[4]);line(u-4,v-4,u+4,v-4,V[1]);line(u-2,v-5,u+2,v-5,V[5]);
  for(let j=0;j<3;j++){line(u-3+j*2,v,u-3+j*2,v+2,V[4]);dot(u-3+j*2,v,V[5])}
  offhand(g,a,u,v,d);
 }
 release(g,z,hands[1].x,hands[1].y,E);
 return g.seal();
}
