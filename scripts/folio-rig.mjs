// Sprite assembly for the illustrated edition. Rig values are fractions of the
// trimmed sprite, not page coordinates. Each row has its own stance and gesture.
import sharp from 'sharp';
import {sheet,split,inkEdge} from './folio-source.mjs';
import {fitPainting,frontSheet,motions,newcomers,seakin,spirits} from './spritegen-cast.mjs';
import {heroes} from '../lib/forge/content.ts';
import {details} from './spritegen-details.mjs';
import {bounceLight,outline,paintModel} from './spritegen-light.mjs';
import {stature} from '../lib/forge/appearance.ts';
import {motion} from './performances.mjs';
import {cast} from './champion-art.mjs';

export const companions='fox salamander bird tortoise bison stag otter toad serpent heron cat garden moth'.split(' ');
const newIds='grace_reava wa_bidi oll_i spai_si hesus_christo ba_djoh urzh donnok djonah_thaan luuh_i_zeh juul_i_yaina faab_i_yaina joh_haynes h_le_ne fimu_yashiha sai_laas anh_kaah crokeh_taas'.split(' ');
// Body centre, hand separation, height, leading side and accent. This locates
// the moving joints on uneven stances and asymmetrical poses.
export const body={
 oh_tipi:[.52,.34,73,-1,'water'],s_wayne:[.53,.39,63,-1,'dark'],red_baron:[.51,.34,76,1,'fire'],
 grace_reava:[.52,.34,72,-1,'light'],wa_bidi:[.5,.36,63,-1,'air'],steezo:[.57,.35,63,-1,'fire'],
 treevor_mason:[.55,.33,77,-1,'earth'],oll_i:[.6,.33,75,-1,'fire'],fluup:[.51,.36,73,-1,'water'],
 nico_lai:[.49,.31,66,-1,'water'],spai_si:[.50,.34,66,-1,'air'],leaf_hidden:[.54,.34,69,-1,'air'],
 ha_rekt:[.49,.29,75,1,'fire'],dr_apex:[.51,.35,76,-1,'water'],haara:[.52,.33,72,-1,'light'],
 hesus_christo:[.55,.36,74,-1,'earth'],grimm_bow:[.52,.35,73,-1,'dark'],biggy_bob:[.57,.36,66,-1,'earth'],
 jan_wicked:[.5,.33,75,1,'dark'],ba_djoh:[.56,.36,77,-1,'fire'],urzh:[.57,.34,76,-1,'air'],
 donnok:[.53,.37,64,1,'fire'],djonah_thaan:[.47,.38,75,-1,'dark'],luuh_i_zeh:[.50,.27,73,1,'dark'],
 juul_i_yaina:[.54,.36,70,-1,'fire'],faab_i_yaina:[.51,.28,75,-1,'light'],joh_haynes:[.54,.33,74,1,'earth'],
 h_le_ne:[.54,.33,72,-1,'dark'],fimu_yashiha:[.5,.32,59,-1,'water'],sai_laas:[.50,.32,59,-1,'air'],
 anh_kaah:[.51,.33,75,-1,'water'],crokeh_taas:[.5,.36,61,-1,'fire'],
 pah_ulusz:[.52,.35,76,-1,'dark'],
 dash_kins:[.50,.27,59,1,'water'],ler_ahh:[.50,.27,59,-1,'fire'],
 maar_ihk:[.57,.29,73,1,'earth'],din_ihs:[.50,.34,66,-1,'light'],
 kirtap_reburg:[.54,.31,59,1,'dark'],der_scheer:[.50,.23,66,-1,'fire'],
 ohp_ah:[.51,.34,75,1,'earth'],ohm_ah:[.50,.31,75,-1,'dark'],mah_mah:[.5,.30,75,1,'light']
};
const hues={fire:14,water:200,earth:36,light:49,air:102,dark:269};
const ink={fire:0xff7c28,water:0x47dafa,earth:0xffbb60,light:0xffdb51,air:0xadf576,dark:0xc38bff};
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const rad=Math.PI*2;
function hue(r,g,b){
 const m=Math.max(r,g,b),d=m-Math.min(r,g,b)||1;
 return ((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;
}
export function dye(buf,pet){
 const tone=hues[pet.elements[0]],other=hues[pet.elements.at(-1)];
 const seed=[...pet.id].reduce((a,c)=>((a*33)^c.charCodeAt(0))>>>0,5381);
 for(let i=0;i<buf.length;i+=4){
  const r=buf[i],g=buf[i+1],b=buf[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  if(!buf[i+3]||hi<36||lo>202)continue;
  const h=hue(r,g,b),a=(i/4%100);
  if(h>30&&h<56&&hi>lo*1.35)continue; // keep the gilt
  const to=((a<26||a>76?other:tone)+(seed%237-118)*.095+Math.sin(h/44+seed*.061)*9+360)%360;
  const value=hi*(tone===269?.85:.94+(seed%13)*.005),sat=clamp((hi-lo)/hi+.07,.29,.88);
  for(let c=0;c<3;c++){
   const k=(5+c*4+to/60)%6;
   buf[i+c]=Math.round(value*(1-sat*Math.max(0,Math.min(k,4-k,1))));
  }
 }
}
export async function roster(scale=1){
 if(scale!==1&&scale!==2)throw new Error('Unsupported actor resolution');
 const size=100*scale;
 const stepEdges=[-size-1,-size,-size+1,-1,1,size-1,size,size+1];
 const front=await frontSheet(),pets=split(await sheet('pets'),15);
 return async(id,pet)=>{
  const spirit=spirits.includes(id),webbed=seakin.has(id);
  const kind=pet?pet.family:motions[id]??cast[id].split(' ')[0],fly=['moth','bird','heron'].includes(kind);
  const [hip,spread,petHeight,lead,aura]=pet?[.5,.34,pet.strengthClass==='lesser'?61:pet.strengthClass==='greater'?76:70,1,pet.elements[0]]:body[id];
  const img=(pet?pets[companions.indexOf(kind)]:front.get(id)).clone();
  const height=pet||spirit?petHeight:stature(id).height;
  const maxWidth=pet?(pet.strengthClass==='lesser'?77:pet.strengthClass==='greater'?90:85):87;
  const {data,info}=await (await fitPainting(img,id,maxWidth*scale,height*scale)).sharpen(.46).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // Joint and contact positions use the same world units at both resolutions.
  const w=info.width/scale,h=info.height/scale,left=Math.round((size-info.width)/2),cx=left/scale,top=82-h;
  const plate=Buffer.alloc(size*size*4);
  for(let j=0;j<info.height;j++)for(let i=0;i<info.width;i++){
   const p=(j*info.width+i)*4;if(data[p+3]<114)continue;
   const dest=((82*scale-info.height+j)*size+left+i)*4;
   plate.writeUInt32LE(data.readUInt32LE(p),dest);plate[dest+3]=255;
  }
  if(pet){
   if(scale!==1)throw new Error('Companion palettes use native pixel coordinates');
   dye(plate,pet);
  }else{
   details(plate,id,scale);
   paintModel(plate,id,scale);
  }
  // A fixed material palette per actor keeps the colour of the moving edges stable.
  const pal=await sharp(plate,{raw:{width:size,height:size,channels:4}}).png({palette:true,colours:scale===2?256:170,dither:0,effort:3}).toBuffer();
  const pixels=await sharp(pal).ensureAlpha().raw().toBuffer();
  const source=new Uint32Array(pixels.buffer,pixels.byteOffset,size*size);
  const centre=cx+Math.round(w*hip),step=pet?companions.indexOf(kind):[...newIds,...newcomers,...spirits].indexOf(id);
  const feathered=['moon','sylph','angel','weaver','drake','lich','herald'].includes(kind)||fly;
  const grounded=['tortoise','garden','serpent','toad'].includes(kind);
  const art=(row,col)=>{
   const pose=pet?[0,8,3,6,7][row]:row;
   const z=motion(pet?grounded?'basalt':fly?'moon':'goblin':kind,pose,col,!!pet);
   const {cast:casting,walk,hit,out,fall,heavy,loft}=z;
   const a=col/16*rad,c=Math.cos(a),s=Math.sin(a);
   const push=casting?Math.sin(Math.PI*clamp((col-3)/10)):0;
   const hurt=hit?Math.sin(clamp(col/12)*Math.PI)*Math.exp(-col/8):0;
   const hop=walk&&(pet&&kind==='toad'||kind==='lily')?Math.max(0,s)*10:0;
   const beat=feathered?Math.sin(a*(walk?2:1)+step)*3.2:0;
   const pivot=clamp(centre+z.shift*.56*lead,centre-4,centre+4);
   const lift=clamp(z.rise*.68+hop+(fly?3:0),-6,Math.max(1,top-3));
   const cross=walk&&!loft?c*(pet?6:z.stride*.53):0;
   const tilt=(z.side?.06:z.back?-.045:0)+hurt*.21+fall*.17;
   const crouch=clamp(1-fall*.55-hurt*.13,.43,1);
   const fore=clamp(z.lift*.54+push*1.6,-5,7),rear=clamp(z.off*.56,-4,7);
   const turn=casting?z.turn*.008:walk?s*.073:Math.sin(a+step)*.022;
   const output=new Uint32Array(size*size);
   // Each leg has its own plant and passing pose. The shoulders and fist
   // use their own pivots, so a planted boot stays below a raised hammer.
   for(let py=2*scale;py<95*scale;py++){
    const y=py/scale;
    const torso=82-(82-y)/crouch;
    const foot=clamp((torso-82+h*.28)/(h*.27));
    const head=clamp((82-h*.51-torso)/(h*.19));
    const mid=torso+lift*(loft||fly||hop?1:1-foot);
    const lean=(82-torso)*tilt+z.shift*.33*lead*(1-foot);
    const anchor=pivot+lean+head*(z.side?-1:0);
    for(let px=2*scale;px<98*scale;px++){
     const x=px/scale;
     const dx=x-anchor,dir=dx<0?-1:1;
     const dist=Math.abs(dx)/w;
     const fin=spirit?clamp((torso-82+h*.37)/(h*.29)):0;
     const grip=clamp((dist-spread*.41)/(.155))*(1-foot)*(1-fin);
     const wing=feathered?clamp((dist-.16)*4.3)*(1-foot):0;
     const hand=lead===dir;
     // Move the whole forefoot with the ankle. A tapered mask across
     // the toes would stretch the webbing on each passing step.
     const boot=webbed?foot:foot*clamp((.36-dist)*14);
     const arm=grip*(hand?fore:rear)*clamp((torso-top+1)*.075,.25,1);
     const armX=hand?z.lead*.36*lead:rear*.24*lead;
     const hipY=82-h*.44;
     const bank=push*(dir===lead?.065:-.039);
     let u=centre+dx*(z.side?1.048:1)-armX*grip-cross*dir*boot+grip*(clamp(torso-hipY,-24,24))*turn*lead;
     let v=mid+arm+wing*beat+boot*Math.max(0,dir*s)*(walk?z.flex*.85:0)-grip*(dx-dir*spread*w)*(turn*lead+bank);
     if(spirit){
      // Let the spirit trail follow the gesture without moving the face.
      u+=fin*Math.sin(a+step*.67-fin*1.35)*4;
      v+=fin*Math.cos(a+step*.67-fin*.8)*1.25;
     }
     if(pet){
      const tail=clamp((-dx/w-.16)*4);
      u+=tail*Math.cos(a+.8)*1.9;
      v+=tail*Math.sin(a+.7)*2.6+push*head*clamp(dx/w*4)*4;
     }
     if(u<1||u>=99||v<1||v>=99)continue;
     const sample=source[Math.round(v*scale)*size+Math.round(u*scale)];
     if(sample>>>24)output[py*size+px]=sample;
    }
   }
   // Remove disconnected single samples after the stride, then ink the outer rim.
   const painted=output.slice();
   for(let p=size+1;p<size*size-size-1;p++)if(output[p]){
    let count=0;
    for(const delta of stepEdges)if(output[p+delta])count++;
    if(count<2)painted[p]=0;
   }
   const mask=painted.slice();
   for(let p=size+1;p<size*size-size-1;p++)if(!mask[p]&&inkEdge(mask,p,size))painted[p]=pet?0xff100f19:outline;
   const glow=ink[heroes[id]?.elements[0]??aura],accent=(0xff000000|(glow&255)<<16|(glow&65280)|glow>>>16)>>>0;
   function dot(x,y,colour){
    x=Math.round(x*scale);y=Math.round(y*scale);
    if(x<=scale||x>=98*scale||y<=scale||y>=98*scale)return;
    for(let i=0;i<scale;i++)for(let j=0;j<scale;j++)painted[(y+j)*size+x+i]=colour;
   }
   function star(x,y,r,colour=accent){
    dot(x,y,0xffd9fbff);
    for(let i=1;i<=r;i++){
     dot(x,y-i,colour);dot(x,y+i,colour);
     if(i<r||r===1){dot(x-i,y,colour);dot(x+i,y,colour)}
    }
   }
   if(casting&&col>=4&&col<13){
    const focusX=clamp(centre+lead*w*spread,11,89),focusY=clamp(82-h*.62-lift-fore,14,63);
    if(!pet)bounceLight(painted,scale,focusX,focusY,col,accent);
    for(let i=0;i<5;i++){
     const angle=a*1.6+i*rad/5,r=6+Math.abs(col-8)*3;
     star(clamp(focusX+r*Math.cos(angle),4,95),clamp(focusY+r*Math.sin(angle),4,95),i===2?2:1);
    }
    star(focusX,focusY,col===8?6:3);
   }
   if(hit&&col>=1&&col<6){
    for(let i=0;i<3;i++)star(centre-18+i*11-col*1.8,Math.max(6,top+14-i*2-col),i===1?3:2,0xff79d9ff);
   }
   if(id==='s_wayne'&&!out)star(80+z.shift,39-lift-rear+Math.cos(a),4,0xff21bcff);
   if(pet&&(pet.elements.length>1||pet.strengthClass!=='lesser')&&!out){
    const colour=ink[pet.elements.at(-1)];
    star(centre+z.shift,Math.max(6,top-3-lift+s*1.6),pet.strengthClass==='greater'?4:2,(0xff000000|(colour&255)<<16|(colour&65280)|colour>>>16)>>>0);
   }
   return Buffer.from(painted.buffer);
  };
  return art;
 };
}
