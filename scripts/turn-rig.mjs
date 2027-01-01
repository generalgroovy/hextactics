// Six independent source paintings per figure. All directions share a floor pivot,
// but the arm in front, parts obscured by the cloak and lighting differ.
import sharp from 'sharp';
import {cells,inkEdge,hunterViews} from './folio-source.mjs';
import {fitPainting,motions,paintedSheet,painted,palms,seakin,builds} from './spritegen-cast.mjs';
import {companions,dye} from './folio-rig.mjs';
import {cast} from './champion-art.mjs';
import {motion} from './performances.mjs';
import {stature} from '../lib/forge/appearance.ts';
import {details} from './spritegen-details.mjs';
import {battlePalette,bounceLight,hitSpark,outline,paintModel,release} from './spritegen-light.mjs';

export const angles=['se','e','ne','nw','w','sw'];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const tau=2*Math.PI;
const color={fire:0xff327fff,water:0xffffcd4e,earth:0xff629fe8,light:0xff58eaff,air:0xff90f1a6,dark:0xffff89d8};
// Spine, leading fist, shin height, trailing edge and pitch. Fractions of
// the drawn silhouette. The front shoulder drives a bare-handed cast.
const joints=[
 [.52,.24,.21,.23,1.3],[.53,.28,.16,.23,.7],[.49,.25,.19,.3,.85],[.53,.22,.21,.26,1.2],
 [.49,.25,.24,.25,1.2],[.54,.26,.23,.22,.92],[.50,.24,.18,.27,1.1],[.5,.25,.23,.22,1.2],
 [.49,.28,.23,.22,1.15],[.5,.24,.21,.27,.68],[.5,.21,.16,.26,.91],[.53,.24,.2,.26,1.12],
 [.51,.25,.17,.22,1.1],[.52,.23,.22,.25,.87],[.53,.25,.13,.26,.81],[.52,.23,.19,.28,.98],
 [.52,.23,.19,.24,.83],[.53,.26,.23,.24,1.36],[.53,.23,.19,.23,1.34],[.51,.24,.2,.24,1.18],
 [.53,.24,.23,.24,1.06],[.49,.21,.22,.24,1.32],[.55,.22,.18,.24,.81],[.51,.28,.24,.25,.56],
 [.53,.23,.15,.25,.82],[.52,.24,.19,.27,.94],[.56,.23,.18,.25,1.02],[.51,.26,.21,.23,.73],
 [.49,.21,.19,.23,.91],[.48,.24,.14,.27,.67],[.52,.23,.17,.25,.92],[.54,.21,.21,.27,1.32],
 [.54,.23,.225,.31,.98],
 [.52,.27,.21,.28,.86],[.51,.26,.22,.29,1.08],[.58,.27,.23,.30,1.19],
 [.53,.28,.22,.29,.83],[.52,.25,.19,.26,.74],[.63,.24,.21,.23,.96]
];
// Family gait, knee clearance, pitch, beat amplitude and casting performance.
const anatomy={
 fox:[8,5,.9,1.1,'wolf'], salamander:[5,3,.8,.93,'drake'],bird:[4,3,.66,1.31,'sylph'],
 tortoise:[3,2,.56,.52,'basalt'],bison:[7,4,1.3,.46,'minotaur'],stag:[10,6,.83,.94,'elf'],
 otter:[6,5,.94,1.19,'hobbit'],toad:[3,2,1.23,.57,'anuran'],serpent:[0,0,1.03,1.12,'imp'],
 heron:[8,6,.94,.98,'angel'],cat:[9,5,.98,1.18,'duelist'],garden:[4,2,.78,.62,'elder'],
 moth:[1,1,.8,1.53,'moon']
};
export async function paintedSources(){
 const plates=[],critters=[];
 const hunter=await hunterViews();
 for(const a of angles){
  plates.push(await paintedSheet(a,hunter[plates.length]));
  critters.push(await cells(a==='e'?'pets':'turns/pets-'+a,5,3));
 }
 async function plate(item,d){
  const pet='family' in item?item:null;
  const ix=pet?companions.indexOf(pet.family):painted.indexOf(item.id);
  const family=pet?pet.family:motions[item.id]??cast[item.id].split(' ')[0];
  const rank=pet?['lesser','standard','greater'].indexOf(pet.strengthClass):1;
  const img=(pet?critters[d][ix]:plates[d].get(item.id)).clone();
  const {data,info}=await (await fitPainting(img,item.id,pet?[70,76,81][rank]:81,pet?[58,65,71][rank]:stature(item.id).height,d)).sharpen(.5).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width,h=info.height;
  const buffer=Buffer.alloc(40000);
  const top=82-h,left=Math.round(50-w/2);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const offset=(y*w+x)*4;
   if(data[offset+3]<122)continue;
   const dest=((y+top)*100+x+left)*4;
   buffer.writeUInt32LE(data.readUInt32LE(offset),dest);buffer[dest+3]=255;
  }
  if(pet)dye(buffer,pet);
  else{
   details(buffer,item.id,1,d);
   paintModel(buffer,item.id,1);
  }
  return {buffer,args:[w,h,ix,d,pet,family,item.elements[0],rank]};
 }
 async function quantize(buffer,colours){
  const pal=await sharp(buffer,{raw:{width:100,height:buffer.length/400,channels:4}}).png({palette:true,colours,dither:0,effort:2}).toBuffer();
  const src=await sharp(pal).ensureAlpha().raw().toBuffer();
  return new Uint32Array(src.buffer,src.byteOffset,src.length/4);
 }
 const drawings=new Map();
 async function champion(item){
  const views=await Promise.all(angles.map((_,d)=>plate(item,d)));
  const paint=await quantize(Buffer.concat(views.map(v=>v.buffer)),256);
  const nearest=battlePalette(paint);
  return {paint,nearest,views};
 }
 return async(item,d)=>{
  if('family' in item){
   const {buffer,args}=await plate(item,d);
   return skeleton(await quantize(buffer,157),...args);
  }
  if(!drawings.has(item.id))drawings.set(item.id,champion(item));
  const {paint,nearest,views}=await drawings.get(item.id);
  return skeleton(paint.subarray(d*10000,(d+1)*10000),...views[d].args,nearest);
 };
}

// Bake overlapping rigid pieces. The overlap gives a knee, wrist or collar an
// underpainting as it opens. The anchor stays at (50,82) in every view.
function skeleton(source,w,h,index,d,pet,kind,aura,rank,nearest){
 const sign=d<3?1:-1,depth=[1,0,-1,-1,0,1][d];
 const forward=sign*(depth?.61:1);
 const [spine,grip,boot,tail,pitch]=pet?[.5,.28,.22,.24,anatomy[kind][2]]:joints[index];
 const [stride,flex,,,performance]=pet?anatomy[kind]:[0,0,0,0,kind];
 const palm=pet?undefined:palms[painted[index]]?.[d];
 const webbed=!pet&&seakin.has(painted[index]);
 const curled=webbed&&painted[index]==='oh_tipi';
 const glide=pet?['moth','bird','heron'].includes(kind):['angel','sylph','moon','lich','geode','herald'].includes(kind);
 const wings=glide||kind==='drake'||kind==='weaver';
 const seed=pet?[...pet.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,3):index;
 const accent=color[aura];
 const phase=(seed%137)*.14+d*.13;
 const variation=pet?.92+(seed%17)*.011:1;
 const top=82-h,hip=50+sign*w*(spine-.5),knee=82-h*boot,neck=top+h*(pet?.48:.35);
 const shoulder=top+h*.48;
 // Front and back views expose opposite arms. In profile, lead the stride.
 const hand=palm||pet||depth===0?sign:depth>0?-sign:sign;
 const [,,,rollWeight,upper,drag]=pet?[0,0,0,1,1,1]:builds[painted[index]];
 const gripY=palm?top+palm[1]*h:shoulder;
 const xgrip=palm?50+(palm[0]-.5)*w:hip+w*.24*hand;
 const centre=50;
 const visited=new Uint16Array(10000),queue=new Uint16Array(10000),steps=[-101,-100,-99,-1,1,99,100,101];
 const bits=Array.from({length:pet?6:8},()=>({pixels:new Uint32Array(10000),x0:99,y0:99,x1:0,y1:0}));
 function add(id,x,y,ink){
  const b=bits[id];b.pixels[100*y+x]=ink;
  b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);
 }
 for(let y=top;y<82;y++)for(let x=0;x<100;x++){
  const ink=source[y*100+x];if(!(ink>>>24))continue;
  const dx=x-hip,dy=y-top,fore=dx*hand-w*grip;
  const helm=neck-y;
  const foot=y-knee;
  const trail=-(x-hip)*hand-w*tail;
  const far=dx*sign<0;
  if(palm){
   // Track a fist in the actual painting. A profile has one exposed
   // arm. The surrounding hair, fins and wings stay off the wrist.
   const arm=Math.hypot((x-xgrip)/(.138*w),(y-gripY)/(.155*h));
   if(arm<1.38)add(5,x,y,ink);
   if(arm<.77)continue;
   // Keep the full thigh for the passing pose. The short rigid shin
   // pieces remain useful for standing, bracing and falling.
   // The curled tail can reach below knee height. Keep its lower
   // edge in the trailing layer through the passing step.
   if(curled&&trail>=-3&&-(x-hip)*sign>16){add(2,x,y,ink);continue}
   if(y>=82-h*.39)add(far?6:7,x,y,ink);
   // Even the outer toe of a wide stride belongs to the leg.
   if(foot>=-4){
    add(far?0:1,x,y,ink);
    if(foot>=2)continue;
   }
   if(trail>=-3)add(2,x,y,ink);
   if(trail>3)continue;
   if(helm>=-2)add(4,x,y,ink);
   if(helm<=3)add(3,x,y,ink);
   continue;
  }
  // Overlaps only in the joint, leaving open space between limbs.
  const under=Math.abs(dx)<w*(pet?.48:.392);
  if(foot>=-5&&under&&kind!=='serpent')add(far?0:1,x,y,ink);
  if(foot>=4&&under&&kind!=='serpent')continue;
  const tool=fore+(pet?0:clamp((dy/h-.38)*10,-4,1.8));
  if(trail>=-3)add(2,x,y,ink);
  if(tool>=-3)add(5,x,y,ink);
  if(tool>3||trail>3)continue;
  if(helm>=-2)add(4,x,y,ink);
  if(helm<=3)add(3,x,y,ink);
 }
 // Endpoints of each occupied scanline bound the rotated silhouette.
 // A horn or wing tip can be much smaller than its layer rectangle.
 const outlines=bits.slice(0,6).map(part=>{
  const points=[];
  for(let y=part.y0;y<=part.y1;y++){
   let l=part.x0,r=part.x1;
   while(l<=r&&!part.pixels[100*y+l])l++;
   while(r>l&&!part.pixels[100*y+r])r--;
   if(l<=r)points.push([l,y],[r,y]);
  }
  return points;
 });
 // Store the lower edge of each foot in the original drawing. The
 // trailing heel often sits higher, especially in the side paintings.
 const soles=palm?bits.slice(6,8).map(part=>{
  const edge=[];
  for(let x=part.x0;x<=part.x1;x++)for(let y=part.y1;y>=part.y0;y--){
   if(part.pixels[100*y+x]){edge.push([x,y]);break}
  }
  return edge;
 }):null;
 // Sample in the local coordinates of a rigid part. Inverse rotation keeps
 // the contour closed at subpixel joint angles and never swaps handedness.
 function paint(canvas,id,px,py,tx,ty,rotation,cut=100){
  const part=bits[id],cs=Math.cos(rotation),sn=Math.sin(rotation);
  const x0=part.x0,x1=part.x1,y0=part.y0,y1=part.y1;
  if(x1<x0)return;
  const mx=(x0+x1)*.5-px,my=(y0+y1)*.5-py;
  const cx=px+tx+mx*cs-my*sn,cy=py+ty+mx*sn+my*cs;
  const rx=(Math.abs(cs)*(x1-x0)+Math.abs(sn)*(y1-y0))*.5+1;
  const ry=(Math.abs(sn)*(x1-x0)+Math.abs(cs)*(y1-y0))*.5+1;
  const left=Math.max(2,Math.floor(cx-rx)),right=Math.min(97,Math.ceil(cx+rx));
  const bottom=Math.min(97,Math.ceil(cy+ry));
  for(let y=Math.max(2,Math.floor(cy-ry));y<=bottom;y++){
   let u=(left-px-tx)*cs+(y-py-ty)*sn+px+.5;
   let v=-(left-px-tx)*sn+(y-py-ty)*cs+py+.5;
   for(let x=left;x<=right;x++,u+=cs,v-=sn){
    if(u<0||u>=100||v<0||v>=cut)continue;
    const pxl=part.pixels[(v|0)*100+(u|0)];
    if(pxl)canvas[y*100+x]=pxl;
   }
  }
 }
 return (action,frame,onGrip)=>{
  const pose=motion(performance,[0,8,3,6,7][action],frame,!!pet);
  const {walk,cast:casting,hit,out,fall,heavy,loft}=pose;
  const t=frame/16,a=t*tau,cycle=Math.sin(a),passing=Math.cos(a);
  const idle=action===0;
  const pulse=Math.sin(a+phase);
  // Frogfolk compress before take-off and open their knees in flight.
  const frog=kind==='lily'||kind==='anuran';
  const jump=walk&&frog?Math.max(0,Math.sin(a))**1.5*(kind==='lily'?6:4):walk&&kind==='toad'?Math.max(0,cycle)*9:0;
  const stagger=hit?Math.sin(Math.PI*Math.min(1,frame/11))*Math.exp(-t*3)*(pet?1.9:1.75*upper):0;
  const rear=depth<0;
  const lunge=casting?Math.sin(clamp((frame-4)/8,0,1)*Math.PI):0;
  const rhythm=glide?Math.cos((walk?2:1)*a+phase):0;
  const shoulderShift=casting?clamp(pose.shift*.64*variation,-3.6,4):walk?cycle*1.1:0;
  const shift=forward*(shoulderShift-stagger*3.1)*upper+pulse*(idle?.42:0);
  // Let the pelvis carry the weight. Counter-rotate the chest and
  // shoulder over the support leg without translating the floor.
  const bounce=pet?(heavy?.94:1.55):frog?.37:(heavy?.75:1.08)*rollWeight;
  const load=walk&&frog?Math.max(0,Math.cos(a+.48))**4*1.65:0;
  const rise=clamp((glide?2.45+rhythm*1.65:0)+jump-load+(walk&&!glide?(1-Math.cos(2*a))*bounce:idle?pulse*(glide?.82:1.04)*upper:casting?pose.rise*.58:0)-stagger*2,-5,Math.min(top-3,11));
  const lean=sign*(casting?pose.shift*.012:walk?.03+.024*cycle:idle?pulse*.014:-stagger*.105)*upper;
  const sag=fall*h*.235,baseY=-rise+sag,tilt=lean+fall*sign*.55;
  const parts=new Uint32Array(10000);
  // Resolve the outer contour before rasterizing a deep lunge or fall.
  // Translate the whole pose only as far as necessary, including its
  // knuckle marker. Never crop, resize, or squeeze the character to fit.
  let dx=0,dy=0;
  const stack=[];
  function layer(id,px,py,tx,ty,rotation,cut=100){
   if(!palm||!casting&&!out)return paint(parts,id,px,py,tx,ty,rotation,cut);
   stack.push([id,px,py,tx,ty,rotation,cut]);
  }
  const strideSize=(pet?stride:pose.stride)*variation*(depth?.7:1);
  function leg(id){
   const side=id===0?-1:1;
   const lift=walk&&!glide?Math.max(0,side*cycle)*(pet?flex:pose.flex)*.94:0;
   if(walk&&soles&&!glide&&soles[id].length){
    // Roll around the shin, keeping the lowest transformed toe or
    // heel on the ground through weight transfer. Only the free foot rises.
    const part=bits[6+id],px=(part.x0+part.x1)*.5,py=Math.max(knee+1,part.y1-h*.10);
    const roll=sign*side*passing*(webbed?Math.min(.22,strideSize*.024):
     Math.min(.33,strideSize*.033)*rollWeight)*(frog?.62:1);
    // Keep both feet on the same shallow plane at contact. Preserve
    // the space behind the front ankle in three-quarter paintings.
    const sn=Math.sin(roll),cs=Math.cos(roll);
    let floor=0;
    for(const [x,y] of soles[id])floor=Math.max(floor,py+(x-px)*sn+(y-py)*cs);
    // The leg swings through under the hip. Preserve the boot as a
    // rigid piece and interpolate only through the long bones above it.
    const gap=Math.min(3,81-part.y1)*clamp(1+side*cycle*2,0,1);
    const off=frog?jump*(1+side*.11):Math.max(gap,lift*(webbed?.85:.75));
    const offset=81-floor-off;
    const stride=Math.min(w*.15,strideSize*.77*rollWeight);
    const stepX=shift*.35-roll*1.6-sign*side*stride*(.5-.5*passing);
    const root=part.y0+baseY,ankle=py+offset;
    for(let y=Math.max(2,Math.floor(root));y<=Math.ceil(82-off);y++){
     const t=clamp((y-root)/Math.max(3,ankle-root),0,1);
     const kneeDrive=forward*t*(1-t)*Math.max(0,side*cycle)*pose.flex;
     const tx=shift*(1-t)+stepX*t+kneeDrive;
     const ty=baseY+(offset-baseY)*t;
     const dx=1+(cs-1)*t,dy=sn*t;
     const y0=y-py-ty;
     for(let x=Math.max(2,part.x0-17);x<=Math.min(97,part.x1+17);x++){
      const x0=x-px-tx;
      const sx=Math.round(px+dx*x0+dy*y0),sy=Math.round(py+dx*y0-dy*x0);
      if(sx<0||sx>=100||sy<part.y0||sy>part.y1)continue;
      const pixel=part.pixels[sy*100+sx];
      if(pixel)parts[y*100+x]=pixel;
     }
    }
    return;
   }
   const angle=walk&&!glide?sign*side*passing*Math.min(.47,strideSize*.039):0;
   const liftAt=glide||jump?baseY:fall*3-lift+(walk?depth*passing*side*1.3:0);
   layer(id,hip+side*sign*w*.13,knee+1,shift*.34-(walk?angle*1.6:0),liftAt,angle+side*fall*.45);
  }
  leg(0);leg(1);
  // Collapse at the hip on defeat. Shift the shoulders around that same
  // joint, then attach the hands and head to the displaced shoulders.
  const hingeY=82-h*.32;
  const reachY=hingeY-shoulder;
  const armDX=shift+Math.sin(tilt)*reachY,armDY=baseY+(1-Math.cos(tilt))*reachY;
  const lag=Math.sin((wings&&walk?2:1)*a+phase-.6)*(pet?1:drag);
  const settle=casting&&!pet?Math.sin(clamp((frame-6)/9,0,1)*Math.PI*2)*drag:0;
  const trailTurn=(wings?.157:pet?.114:.066)*(walk?1.32:1)*lag*(pet?anatomy[kind][3]:1);
  // Keep the original boots out of the walking torso and the low edge
  // of the cape. Both legs own the silhouette below the hip.
  const cut=walk&&palm&&!glide?Math.round(82-h*.30):100;
  const trailing=()=>layer(2,hip-hand*w*tail,shoulder,armDX,armDY+lag*(wings?2:1)+settle,tilt-hand*(trailTurn+lunge*.12+settle*.05),curled?100:cut);
  const wristTurn=(casting?pose.turn*.009*pitch:walk?-.096*passing*pitch:idle?.037*pulse:0)*upper;
  const reach=armDX+forward*(casting?clamp(pose.lead*.29,-3,3):walk?passing*(pet?1.2:2.1*rollWeight):0);
  const gripDY=armDY-(casting?clamp(pose.lift*.38,-4,5):walk?cycle*1.3:idle?Math.cos(a+phase)*1.14:0)+lunge*depth*1.6;
  const fistAngle=tilt+hand*wristTurn;
  // A falling fighter draws the outstretched arm in. Leave room for
  // a dropped weapon to lie flat, even on a large rear-facing pose.
  const knuckle=xgrip+reach-Math.sin(fistAngle)*(gripY-shoulder);
  const gripDX=reach+(palm&&fall?clamp(knuckle,12,87)-knuckle:0);
  const fist=()=>layer(5,xgrip,shoulder,gripDX,gripDY,fistAngle,Math.max(cut,gripY+h*.12));
  if(!rear)trailing();
  if(rear)fist();
  layer(3,hip,hingeY,shift,baseY,tilt,cut);
  const neckDX=shift+Math.sin(tilt)*(hingeY-neck);
  const neckDY=baseY+(1-Math.cos(tilt))*(hingeY-neck);
  layer(4,hip,neck,neckDX,neckDY,tilt+sign*(walk?.029*cycle:idle?.019*pulse:casting?-.061*lunge:-.06*stagger+fall*.15));
  if(!rear)fist();
  if(rear)trailing();
  if(stack.length){
   let left=100,right=0,bottom=0,top=100;
   for(const [id,px,py,tx,ty,rotation] of stack){
    const c=Math.cos(rotation),s=Math.sin(rotation);
    for(const [x,y] of outlines[id]){
     const u=px+tx+(x-px)*c-(y-py)*s,v=py+ty+(x-px)*s+(y-py)*c;
     left=Math.min(left,u);right=Math.max(right,u);
     top=Math.min(top,v);bottom=Math.max(bottom,v);
    }
   }
   dx=clamp(0,4-left,95-right);
   dy=clamp(0,4-top,(out?91:95)-bottom);
   for(const [id,px,py,tx,ty,rotation,cut] of stack)paint(parts,id,px,py,tx+dx,ty+dy,rotation,cut);
  }
  // A cape edge may cross the heel split. Keep the connected silhouette
  // before laying in separate spell particles and accents.
  let best=0,bestSize=0;
  let count=0;
  for(let i=101;i<9899;i++){
   if(!parts[i]||visited[i])continue;
   let end=1;queue[0]=i;visited[i]=i;
   for(let j=0;j<end;j++){
    const current=queue[j];
    for(let k=0;k<8;k++){
     const n=current+steps[k];
     if(parts[n]&&!visited[n]){visited[n]=i;queue[end++]=n}
    }
   }
   if(end>bestSize){best=i;bestSize=end}
   count++;
  }
  if(count>1)for(let i=101;i<9899;i++)if(visited[i]!==best)parts[i]=0;
  visited.fill(0);
  // Ink only the final silhouette, so no dividers appear at the joints.
  const final=parts.slice();
  for(let i=101;i<9899;i++){
   const arms=Number(!!parts[i-1])+Number(!!parts[i+1])+Number(!!parts[i-100])+Number(!!parts[i+100]);
   if(!parts[i]&&arms&&inkEdge(parts,i))final[i]=pet?0xff140f19:outline;
   if(parts[i]&&!arms)final[i]=0;
  }
  // Transform the lead knuckle by the exact hand matrix before drawing
  // particles. Even at peak cast, a bright spark can't steal the weapon.
  let wrist;
  if(palm&&(onGrip||casting)){
   const x=xgrip+dx+gripDX-Math.sin(fistAngle)*(gripY-shoulder);
   const y=shoulder+dy+gripDY+Math.cos(fistAngle)*(gripY-shoulder);
   let best=Infinity,point;
   for(let j=Math.max(4,Math.floor(y)-8);j<=Math.min(95,Math.ceil(y)+8);j++){
    for(let i=Math.max(4,Math.floor(x)-8);i<=Math.min(95,Math.ceil(x)+8);i++){
     if(!parts[100*j+i]||!final[100*j+i])continue;
     const dist=(i-x)**2+(j-y)**2;
     if(dist<best){point=[i,j];best=dist}
    }
   }
   if(!point)throw Error('Grip outside '+painted[index]+' '+[d,action,frame]);
   wrist=point;
   if(onGrip)onGrip(...point);
  }
  function dot(x,y,c){
   x=Math.round(x);y=Math.round(y);if(x>1&&x<98&&y>1&&y<98)final[y*100+x]=c;
  }
  function star(x,y,r,ink=accent){
   dot(x,y,0xffffffff);
   for(let j=1;j<=r;j++){dot(x,y-j,ink);dot(x,y+j,ink);if(j<=Math.ceil(r*.68)){dot(x-j,y,ink);dot(x+j,y,ink)}}
  }
  if(casting&&wrist&&frame>=3&&frame<=12){
   // Strike, borrowed spells and the signature share this strip. Only
   // the live projectile knows its element. Do not imply an opening spell.
   const [x,y]=wrist;
   bounceLight(final,1,x,y,frame,release,nearest);
   const t=frame-8;
   const r=t<0?3-2*t:3+t*2.7;
   for(let j=0;j<3;j++){
    const theta=j*tau/3+phase+a*sign;
    star(clamp(x+Math.cos(theta)*r,3,96),clamp(y+Math.sin(theta)*r*.77,3,96),1,release);
   }
   if(Math.abs(t)<=2)star(clamp(x+forward*(t+2),6,93),clamp(y+depth*t*.8,6,93),[5,3,1][Math.abs(t)],release);
  }else if(pet&&casting&&frame>=3&&frame<=12){
   const f=clamp((frame-3)/5,0,1);
   const cx=clamp(xgrip+dx+gripDX+forward*(frame-7)*2,9,90);
   const cy=clamp(gripY+dy+gripDY+depth*(frame-6)*1.5,10,78);
   const r=frame<=8?18-15*f:3+(frame-8)*4.5;
   for(let i=0;i<5;i++){
    const g=i*tau/5+a*sign+phase;
    star(clamp(cx+Math.cos(g)*r,3,96),clamp(cy+Math.sin(g)*r*.77,3,96),i===2?2:1);
   }
   if(frame<=10)star(cx,cy,frame===8?7:frame===7||frame===9?4:2);
  }
  if(hit&&frame>=1&&frame<=6){
   for(let i=-1;i<=1;i++)star(centre+forward*(h*.28-frame*2)+i*8,Math.max(4,top+18-i*i*8-frame*2),i?1:3,hitSpark);
  }
  if(pet&&(pet.elements.length>1||rank===2)&&!out)
   star(50+shift,Math.max(6,top-4-rise+Math.sin(a+phase)*1.6),rank===2?4:2,color[pet.elements.at(-1)]);
  if(pet&&walk&&!glide&&kind!=='serpent'){
   // Alternating footfall. A quick pair of grit pixels stays at the heel.
   const i=frame%8;
   if(i<5)star(50-sign*(w*.18+i*2),82-i,1,0xff9bc5eb);
  }
  // Remove isolated remnants but keep four-connected one-pixel contours.
  for(let p=101;p<9899;p++)if(final[p]&&!final[p-1]&&!final[p+1]&&!final[p-100]&&!final[p+100])final[p]=0;
  return Buffer.from(final.buffer);
 };
}
