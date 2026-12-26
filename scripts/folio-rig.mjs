// Sprite assembly for the illustrated edition. Rig values are fractions of the
// trimmed sprite, not page coordinates. Each row has its own stance and gesture.
import sharp from 'sharp';
import {sheet,heroCut,split} from './folio-source.mjs';
import {motion} from './performances.mjs';
import {cast} from './champion-art.mjs';

export const companions='fox salamander bird tortoise bison stag otter toad serpent heron cat garden moth'.split(' ');
const newIds='grace_reava wa_bidi oll_i spai_si hesus_christo ba_djoh urzh donnok djonah_thaan luuh_i_zeh juul_i_yaina faab_i_yaina joh_haynes h_le_ne fimu_yashiha sai_laas anh_kaah crokeh_taas'.split(' ');
// Body centre, hand separation, height, weapon side and accent. This locates
// the moving joints on uneven stances and asymmetrical weapons.
export const body={
 oh_tipi:[.52,.34,73,-1,'water'],s_wayne:[.53,.39,63,-1,'dark'],red_baron:[.51,.34,76,1,'fire'],
 grace_reava:[.52,.34,72,-1,'light'],wa_bidi:[.5,.36,63,-1,'air'],steezo:[.57,.35,63,-1,'fire'],
 treevor_mason:[.55,.33,77,-1,'earth'],oll_i:[.6,.33,75,-1,'fire'],fluup:[.51,.36,73,-1,'water'],
 nico_lai:[.49,.31,66,-1,'water'],spai_si:[.44,.32,71,-1,'air'],leaf_hidden:[.54,.34,69,-1,'air'],
 ha_rekt:[.49,.29,75,1,'fire'],dr_apex:[.51,.35,76,-1,'water'],haara:[.52,.33,72,-1,'light'],
 hesus_christo:[.55,.36,74,-1,'earth'],grimm_bow:[.52,.35,73,-1,'dark'],biggy_bob:[.57,.36,66,-1,'earth'],
 jan_wicked:[.5,.33,75,1,'dark'],ba_djoh:[.56,.36,77,-1,'fire'],urzh:[.57,.34,76,-1,'air'],
 donnok:[.53,.37,64,1,'fire'],djonah_thaan:[.47,.38,75,-1,'dark'],luuh_i_zeh:[.50,.27,73,1,'dark'],
 juul_i_yaina:[.54,.36,70,-1,'fire'],faab_i_yaina:[.51,.28,75,-1,'light'],joh_haynes:[.54,.33,74,1,'earth'],
 h_le_ne:[.54,.33,72,-1,'dark'],fimu_yashiha:[.52,.32,77,-1,'fire'],sai_laas:[.54,.31,72,-1,'water'],
 anh_kaah:[.51,.33,75,-1,'water'],crokeh_taas:[.5,.36,61,-1,'fire']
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
export async function roster(){
 const master=await sheet('reference'),extra=split(await sheet('heroes'),20),pets=split(await sheet('pets'),15);
 return async(id,pet)=>{
  const kind=pet?pet.family:cast[id].split(' ')[0],fly=['moth','bird','heron'].includes(kind);
  const [hip,spread,height,lead,aura]=pet?[.5,.34,pet.strengthClass==='lesser'?61:pet.strengthClass==='greater'?76:70,1,pet.elements[0]]:body[id];
  const img=pet?pets[companions.indexOf(kind)].clone():heroCut(master,id)||extra[newIds.indexOf(id)].clone();
  const maxWidth=pet?(pet.strengthClass==='lesser'?77:pet.strengthClass==='greater'?90:85):87;
  const {data,info}=await img.resize(maxWidth,height,{fit:'inside',kernel:'lanczos3'}).sharpen(.46).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width,h=info.height,cx=Math.round((100-w)/2),top=82-h;
  const plate=Buffer.alloc(40000);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const p=(j*w+i)*4;if(data[p+3]<114)continue;
   const dest=((top+j)*100+cx+i)*4;
   plate.writeUInt32LE(data.readUInt32LE(p),dest);plate[dest+3]=255;
  }
  if(pet)dye(plate,pet);
  // A fixed material palette per actor keeps the colour of the moving edges stable.
  const pal=await sharp(plate,{raw:{width:100,height:100,channels:4}}).png({palette:true,colours:170,dither:0,effort:3}).toBuffer();
  const pixels=await sharp(pal).ensureAlpha().raw().toBuffer();
  const source=new Uint32Array(pixels.buffer,pixels.byteOffset,10000);
  const centre=cx+Math.round(w*hip),step=pet?companions.indexOf(kind):newIds.indexOf(id);
  const feathered=['moon','sylph','angel','weaver','drake','lich'].includes(kind)||fly;
  const grounded=['tortoise','garden','serpent','toad'].includes(kind);
  const art=(row,col)=>{
   const pose=pet?[0,8,3,6,7][row]:row;
   const z=motion(pet?grounded?'basalt':fly?'moon':'goblin':kind,pose,col,!!pet);
   const {cast:casting,walk,hit,out,fall,heavy,loft}=z;
   const a=col/16*rad,c=Math.cos(a),s=Math.sin(a);
   const push=casting?Math.sin(Math.PI*clamp((col-3)/10)):0;
   const hurt=hit?Math.sin(clamp(col/12)*Math.PI)*Math.exp(-col/8):0;
   const hop=walk&&pet&&kind==='toad'?Math.max(0,s)*10:0;
   const beat=feathered?Math.sin(a*(walk?2:1)+step)*3.2:0;
   const pivot=clamp(centre+z.shift*.56*lead,centre-4,centre+4);
   const lift=clamp(z.rise*.68+hop+(fly?3:0),-6,Math.max(1,top-3));
   const cross=walk&&!loft?c*(pet?6:z.stride*.53):0;
   const tilt=(z.side?.06:z.back?-.045:0)+hurt*.21+fall*.17;
   const crouch=clamp(1-fall*.55-hurt*.13,.43,1);
   const fore=clamp(z.lift*.54+push*1.6,-5,7),rear=clamp(z.off*.56,-4,7);
   const turn=casting?z.turn*.008:walk?s*.073:Math.sin(a+step)*.022;
   const output=new Uint32Array(10000);
   // Each leg has its own plant and passing pose. The shoulders and weapon
   // use their own pivots, so a planted boot stays below a raised hammer.
   for(let y=2;y<95;y++){
    const torso=82-(82-y)/crouch;
    const foot=clamp((torso-82+h*.28)/(h*.27));
    const head=clamp((82-h*.51-torso)/(h*.19));
    const mid=torso+lift*(loft||fly||hop?1:1-foot);
    const lean=(82-torso)*tilt+z.shift*.33*lead*(1-foot);
    const anchor=pivot+lean+head*(z.side?-1:0);
    for(let x=2;x<98;x++){
     const dx=x-anchor,dir=dx<0?-1:1;
     const dist=Math.abs(dx)/w;
     const grip=clamp((dist-spread*.41)/(.155))*(1-foot);
     const wing=feathered?clamp((dist-.16)*4.3)*(1-foot):0;
     const hand=lead===dir;
     const boot=foot*clamp((.36-dist)*14);
     const arm=grip*(hand?fore:rear)*clamp((torso-top+1)*.075,.25,1);
     const armX=hand?z.lead*.36*lead:rear*.24*lead;
     const hipY=82-h*.44;
     const bank=push*(dir===lead?.065:-.039);
     let u=centre+dx*(z.side?1.048:1)-armX*grip-cross*dir*boot+grip*(clamp(torso-hipY,-24,24))*turn*lead;
     let v=mid+arm+wing*beat+boot*Math.max(0,dir*s)*(walk?z.flex*.85:0)-grip*(dx-dir*spread*w)*(turn*lead+bank);
     if(pet){
      const tail=clamp((-dx/w-.16)*4);
      u+=tail*Math.cos(a+.8)*1.9;
      v+=tail*Math.sin(a+.7)*2.6+push*head*clamp(dx/w*4)*4;
     }
     if(u<1||u>=99||v<1||v>=99)continue;
     const sample=source[Math.round(v)*100+Math.round(u)];
     if(sample>>>24)output[y*100+x]=sample;
    }
   }
   // Remove disconnected single samples after the stride, then ink the outer rim.
   const painted=output.slice();
   for(let p=101;p<9899;p++)if(output[p]){
    let count=0;
    for(const delta of [-101,-100,-99,-1,1,99,100,101])if(output[p+delta])count++;
    if(count<2)painted[p]=0;
   }
   const mask=painted.slice();
   for(let p=101;p<9899;p++)if(!mask[p]&&(mask[p-100]||mask[p-1]||mask[p+1]||mask[p+100]))painted[p]=0xff100f19;
   const glow=ink[aura],accent=(0xff000000|(glow&255)<<16|(glow&65280)|glow>>>16)>>>0;
   function dot(x,y,colour){
    x=Math.round(x);y=Math.round(y);if(x>1&&x<98&&y>1&&y<98)painted[y*100+x]=colour;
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
