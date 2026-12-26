import {local,paint,clamp} from './ink.mjs';
const {iron:N,steel:S,leather:B,gold:G,bone:W,moss:M,wood:O,ice:C,ink:I}=paint;

// Back layer. Hard outlines travel with the spine. Pennants, tails and
// narrow feathers are carried a beat later than the shoulder.
export function regalia(g,a,x,y){
 const {is,z,glow:E,cloth:F,metal:V}=a;
 const u=Math.max(24,x-17),v=y-z.lag;
 const {p,l,m}=local(g,u,v);
 if(is('warlord','elder')){
  const col=is('elder')?M:paint.wine;
  const h=Math.min(v-4,38);
  g.rod(u+5,y+21,2,u-5,v-h,1,O);
  l(G[4],[-7,-h+2,5,-h+2]);
  if(is('elder')){
   for(let j=0;j<4;j++){
    const dx=j*6-13,b=-h+4+Math.abs(j-2)*3;
    l(O[3],[-1,0,-6,-12,dx,b],1);m(dx,b,7,5,col);l(M[5],[dx-5,b-2,dx-2,b-4,dx+2,b-4]);
   }
  }else{
   const edge=-17-z.trail;
   p(col[2],[-5,-h+3,edge,-h+6,edge-4,-h+12,edge+3,-h+13,edge,-h+21,-6,-h+16]);
   l(G[4],[-6,-h+5,edge,-h+7,edge-3,-h+10]);l(G[5],[-8,-h+9,-12,-h+11,-9,-h+14]);
  }
 }
 if(is('sapper','gnome')){
  for(let i=0;i<2;i++){
   const k=i*7-8,h=-18+i*5+z.lag;
   l(N[1],[k,9,k,h],3);l(B[4],[k-1,8,k-1,h],1);
   l(G[4],[k-3,h+2,k+3,h+2],1);l(S[2],[k-3,h,k+3,h]);
   g.spark(u+k,v+h-5,2,E);
  }
  p(N[2],[-14,-8,3,-12,6,16,-14,18]);l(B[4],[-14,14,-14,-8,-4,-10],1);
  m(-9,2,7,7,V);m(-9,2,5,5,G);m(-9,2,3,3,E);
 }
 if(is('imp','troll')){
  const n=is('troll')?5:3;
  for(let j=0;j<n;j++){
   const k=-14+j*3,h=-16+j%3*3;
   l(O[4],[k,h,7,13]);l(j%2?F[5]:W[4],[k,h,k+2,h+4],1);
  }
  p(B[2],[-13,-7,1,-11,11,13,2,17]);l(G[5],[-12,-7,1,-11]);
 }
 if(is('basalt','jade','geode')){
  const shards=is('geode')?3:is('jade')?2:1;
  for(const d of [-1,1])for(let i=0;i<shards;i++){
   const {p,l}=local(g,x,y,d),q=18+i*6,k=Math.sin(z.angle+i*2)*3;
   const h=Math.max(4-y,-21+5*i+Math.round(k-z.push*7));
   p(N[2],[q-5,h+9,q,h,q+6,h+7,q+4,h+16,q-3,h+22]);
   p(E[3],[q-3,h+8,q,h+1,q+3,h+7,q-2,h+16]);
   l(E[5],[q-4,h+7,q,h+1,q-1,h+11]);
  }
 }
 if(is('vampire','lich')){
  for(const d of [-1,1]){
   const {p,l}=local(g,x,y,d),h=Math.max(-21,4-y);
   p(I[1],[0,12,8,-2,24,h,21,0,31,16,34,32,20,24,11,31]);
   p(F[2],[7,4,22,h+2,17,1,29,25,11,9]);
   l(F[4],[7,4,23,h+1,19,-1,29,19]);l(G[3],[13,5,22,18]);
  }
 }
 if(is('nymph','druid','rowan')){
  for(const d of [-1,1]){
   const {p,l,m}=local(g,x,y,d);
   for(let j=0;j<5;j++){
    const k=14+j*4,h=(is('nymph')?-6:is('rowan')?2:-8)+j*4-z.trail;
    l(O[3],[4,21,k-4,h+7,k,h],1);
    p(M[3],[k,h+6,k-4,h,k+2,h-9,k+4,h,k,h+6]);l(M[5],[k,h+3,k+2,h-8]);
    if(is('rowan')){m(k-1,h+4,3,3,paint.wine);m(k+2,h+6,2,2,paint.ember)}
    if(is('nymph')){m(k,h-7,3,3,W);m(k,h-7,2,2,G)}
   }
  }
 }
 if(is('sylph','moon')){
  for(const d of [-1,1]){
   const {p,l}=local(g,x,y,d),h=Math.max(4-y,-28+z.lag),k=clamp(29+z.trail,24,32);
   if(is('sylph')){
    p(F[2],[6,9,13,0,k,h,k-3,-3,20,5,36,8,30,17,12,10]);
    l(E[5],[8,7,k,h,k-4,-4,12,7,27,9,34,9]);
   }else{
    p(C[3],[7,9,20,2,k,3,k,19,21,33,13,19]);l(C[6],[9,9,k,3,k-1,18,21,31]);
   }
  }
 }
 if(is('dwarf','berserker','orc','wolf','minotaur')){
  const r=is('wolf')?W:is('orc')?N:B;
  for(let j=0;j<9;j++){
   const dx=6*j-24,h=y-5+Math.round(Math.abs(dx)*.24);
   g.mass(x+dx,h,7,6,r,2+j%2);
   g.taper(x+dx,h,6,x+dx*1.35,h+13+j%3*4,0,r[3]);
   g.line(x+dx-5,h,x+dx-1,h-5,r[4]);
  }
 }
 if(is('duelist','elf')){
  const v=clamp(x-15,18,70);
  g.rod(x+10,y+11,3,v-11,y-16,2,N);g.line(v-13,y-12,v-7,y-18,S[5],1);g.rod(v-11,y-16,2,v-16,y-22,1,B);
 }
}

// Change the material breaks, hemline and negative space of the torso.
export function insignia(g,a,x,y,hip,belt){
 const {is,z,cloth:F,hair:H,glow:E}=a;
 const {p,l,m}=local(g,hip,belt);
 const len=Math.max(4,Math.min(78-belt,31));
 if(is('seer','angel','moon','lich','nymph','hobbit','vampire')){
  const r=is('lich')?18:is('angel')?21:is('seer')?11:14;
  for(const d of [-1,1]){
   const {p,l}=local(g,hip,belt,d),edge=r+d*z.trail;
   p(F[1],[1,-1,9,-2,edge,len-3,edge-6,len-6,5,len,2,4]);
   p(F[3],[3,0,8,-1,edge-4,len-7,7,len-5]);l(G[4],[4,1,7,len-3,edge-2,len-6]);
  }
  if(is('lich','seer')){
   p(N[1],[-5,0,4,0,5,len-5,0,len,-5,len-5]);l(G[4],[-3,0,-3,len-6,0,len-3,3,len-6,3,0]);
   l(E[5],[0,4,2,7,0,11,-2,7,0,4]);
  }
 }
 if(a.tree){
  for(let j=-2;j<=2;j++){
   const k=j*5;
   p(O[2],[k-4,-11,k,-16+Math.abs(j),k+4,-12,k+2,4,k-2,10]);l(O[4],[k-3,-11,k-1,-14,k+1,-9,k-2,6]);
   l(H[4],[k-3,-8,k+2,-12]);
  }
  m(0,-5,5,5,H);m(0,-5,3,3,E);
 }else if(is('anuran','sapper','orc','minotaur','berserker','wolf','troll','goblin')){
  const col=is('anuran')?W:is('orc','troll')?a.skin:B;
  p(col[2],[-12,-12,0,-16,11,-11,6,0,-6,0]);p(col[3],[-11,-11,0,-13,1,-5,-6,-3]);
  l(B[1],[-10,-16,9,1],2);l(B[4],[-10,-17,9,0]);l(G[4],[-2,-10,2,-6]);
  for(let i=-1;i<=1;i++)m(6*i,-1,3,3,is('sapper','goblin')?E:G);
 }
 if(is('duelist','fiend','sylph','weaver','imp','elf')){
  const r=z.trail;
  p(F[2],[-6,-3,3,1,-17,13+r,-32,7+r,-24,8,-10,3]);
  l(F[5],[2,1,-17,12+r,-30,8+r]);m(-6,0,4,3,G);
 }
 if(is('basalt','jade','geode')){
  for(const d of [-1,1]){
   const {l,p}=local(g,x,y,d);
   p(N[1],[0,-1,z.width,1,11,9,7,16,0,11]);l(E[4],[2,1,5,6,10,5,15,0]);l(S[5],[6,9,11,7]);
  }
 }
}

export function offhand(g,a,u,v,side){
 const {is,z,glow:E,cloth:F,metal:V}=a;
 const x=clamp(u,16,79),y=clamp(v,20,70),{p,l,m}=local(g,x,y);
 if(side>0){
  if(is('druid','nymph','rowan','gnome','jade','elder','basalt','geode')){
   const h=Math.max(14,y-36+Math.round(Math.abs(z.turn)*.36)),tip=clamp(u+z.turn,14,81);
   const {p,l,m}=local(g,tip,h);
   if(is('druid','nymph','rowan')){
    for(const d of [-1,1]){
     g.rod(tip,h+5,2,tip+d*9,h-7,1,O);
     p(M[3],[d*6,-3,d*11,-11,d*9,-3]);l(M[5],[d*5,-1,d*11,-10]);
    }
    m(0,-2,4,5,E);l(W[5],[-2,-2,0,-6,2,-3]);
   }else if(is('gnome')){
    for(let i=0;i<8;i++){const a=i*.785;g.rect(tip+9*Math.sin(a)-1,h+9*Math.cos(a)-1,3,3,G[4])}
    m(0,0,9,9,B);m(0,0,7,7,G);m(0,0,6,6,N);g.spark(tip,h,5,E);
   }else if(is('geode','basalt')){
    p(N[2],[-8,-5,0,-12,8,-4,0,7]);p(E[4],[-5,-4,0,-10,5,-4,0,4]);l(E[6],[-4,-4,0,-9,0,3]);
   }
  }
  return;
 }
 if(is('basalt','wolf','seakin','warlord','dwarf')){
  const kite=is('basalt','seakin'),metal=is('dwarf')?B:V;
  if(kite){
   p(N[0],[-13,-11,0,-18,14,-11,11,6,0,20,-11,8]);
   p(metal[3],[-11,-10,0,-16,11,-10,9,5,0,17,-9,6]);
   p(metal[1],[-8,-8,0,-13,8,-8,7,5,0,14,-7,4]);
   l(G[5],[-11,-10,0,-16,11,-10]);l(metal[5],[-10,-8,-8,5,0,16]);
   l(E[4],[0,-11,0,11,-4,1,-7,-4,0,-1,6,-5,3,3,0,9]);
  }else{
   const r=is('wolf')?13:is('dwarf')?11:15;
   m(0,0,r,r,N);m(0,0,r-1,r-1,G);m(0,0,r-3,r-3,is('wolf')?paint.wine:metal);
   for(let j=0;j<8;j++){
    const t=j*Math.PI/4+z.turn*.014;
    g.taper(x+5*Math.cos(t),y+5*Math.sin(t),2,x+(r-2)*Math.cos(t),y+(r-2)*Math.sin(t),0,G[4]);
   }
  }
  m(0,0,5,5,G);m(0,0,3,3,E);l(W[6],[-1,-1,0,-2,1,-1]);
 }else if(is('anuran','sapper','gnome')){
  m(0,0,9,9,N);m(-1,-1,7,7,is('anuran')?B:V);
  l(G[4],[-8,-3,7,-4]);l(G[5],[-7,4,7,3]);l(E[5],[-3,0,1,-2,4,1]);
  if(is('sapper')){l(O[4],[-2,-8,1,-14,5,-15],1);g.spark(x+5,y-15,3+Math.round(z.push*2),paint.fire)}
 }else if(is('berserker','fiend','minotaur','orc')){
  const tip=clamp(x-5-z.turn*.18,4,36);
  g.taper(x+1,y+1,4,tip,y+18,0,N[1]);g.taper(x-1,y+1,3,tip,y+18,0,S[4]);
  g.line(x-4,y+2,tip,y+17,S[6]);l(G[4],[-6,1,6,0]);
 }else if(is('seer','angel','hobbit','nymph','moon')){
  const h=-9-z.lag-Math.round(z.push*2);
  if(is('seer','hobbit')){
   p(B[2],[-11,h-4,-2,h-1,8,h-5,10,h+5,-1,h+8,-10,h+5]);
   p(W[4],[-9,h-5,-2,h-2,7,h-6,9,h+3,-2,h+6,-9,h+3]);l(B[3],[-2,h-1,-1,h+6]);
   l(B[3],[-7,h,-4,h+1]);l(E[3],[2,h,6,h-2]);
  }else{
   g.spark(x,y+h,6,E);g.line(x-4,y+h-4,x-2,y+h-7,G[4]);g.line(x+4,y+h+4,x+2,y+h+6,G[5]);
  }
 }
}
