// Shared by the portrait and all six battle paintings. Paint the light
// before posing so it travels with the model, not the screen or the camera.
// Packed colours use RGBA bytes as little-endian 32-bit words.
export const outline=0xff1d1112;
export const release=0xfff0f7ff;
export const hitSpark=0xff85e3ff;
const clamp=t=>Math.max(0,Math.min(1,t));
const channel=x=>Math.round(Math.max(0,Math.min(255,x)));
const mix=(a,b,t)=>a+(b-a)*t;

// Keep a readable swatch even when only the back of a cloak is showing.
// Transfer chroma from the cloth dye, retaining the painting's folds,
// armour trim, skin, seams and metallic reflections.
function costume(id,r,g,b){
 switch(id){
  case 'leaf_hidden':{ // Young, blue-green leaves. Treevor has a mature olive canopy.
   const leaf=Math.max(0,Math.min(g-b,(g-b-.8*(r-b))*4));
   return [r-leaf*.55,g+leaf*.12,b+leaf*.45];
  }
  case 'spai_si':{ // A jade mantle, distinct from the honey-coloured gilt.
   const cloth=Math.max(0,Math.min(g-b,(g-b-.8*(r-b))*4));
   return [r-cloth*.49,g+cloth*.18,b+cloth*.72];
  }
  case 'djonah_thaan':{ // Mulberry velvet. The Red Baron keeps his scarlet.
   const cape=Math.max(0,r-Math.max(g*2,b));
   return [r-cape*.25,g+cape*.055,b+cape*.55];
  }
  case 'oll_i':{ // Vermilion cloak and a burnished copper breastplate.
   const cloth=Math.max(0,r-Math.max(g*1.65,b*1.5));
   return [r+cloth*.09,g+cloth*.24,b+cloth*.04];
  }
  case 'jan_wicked':{ // Blue-black travel coat with indigo lining.
   const silk=Math.max(0,Math.min(r-g,b-g))*1.6;
   return [r-silk*.65,g+silk*.4,b+silk*.56];
  }
  case 'sai_laas':{ // Sea-blue mantle. Keep Waka's cobalt short coat.
   const sea=Math.max(0,b-Math.max(r,g));
   return [r,g+sea*.39,b-sea*.19];
  }
  case 'pah_ulusz':{ // Blue-black fur under the ochre collar.
   const fur=Math.min(Math.max(0,b-g+10),Math.max(0,152-r));
   return [r+fur*.08,g+fur*.56,b+fur*.9];
  }
  default:return [r,g,b];
 }
}

export function paintModel(plate,id,scale){
 const size=100*scale;
 const stride=4*size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const p=y*stride+4*x;
  if(!plate[p+3])continue;
  const [r,g,b]=costume(id,plate[p],plate[p+1],plate[p+2]);
  const level=(r*3+g*6+b)/10;
  // Share navy ink in the recesses. Keep the hue of dark hair and fur.
  const shade=clamp(1-level/113);
  const dark=shade*shade;
  // Catch the upper edges of hair, horns and armour. Leave a dark
  // outer seam. Read alpha only, so treatment is independent of scan order.
  const upper=!plate[p-2*scale*stride+3]||!plate[p-scale*stride-4*scale+3];
  const key=upper&&y<65*scale?.25*clamp((level-23)/78):0;
  const footing=1-.12*clamp((y/scale-62)/18);
  const light=clamp((level-162)/82);
  plate[p]=channel(mix((r*(1-dark*.31)+9*dark)*footing,255,key));
  plate[p+1]=channel(mix((g*(1-dark*.24)+11*dark)*footing,236,key));
  plate[p+2]=channel(mix((b*(1-dark*.16)+25*dark-light*6)*footing,197,key));
 }
}

// The six views share one palette, including reflections. Reserve the
// transparent slot and four exact drawing inks. At most 256 colours in
// the whole atlas allows lossless WebP to store a colour index per pixel.
export function battlePalette(paint){
 const usage=new Map();
 const fixed=[outline,release,hitSpark,0xffffffff];
 for(const c of paint)if(c>>>24&&!fixed.includes(c))usage.set(c,(usage.get(c)??0)+1);
 const colors=fixed.concat([...usage.keys()].sort((a,b)=>usage.get(b)-usage.get(a)).slice(0,251));
 const lookup=new Map(colors.map(c=>[c,c]));
 function nearest(c){
  if(!(c>>>24))return 0;
  const found=lookup.get(c);
  if(found!==undefined)return found;
  const r=c&255,g=c>>>8&255,b=c>>>16&255;
  let match=0,score=Infinity;
  for(const candidate of colors){
   const dr=r-(candidate&255),dg=g-(candidate>>>8&255),db=b-(candidate>>>16&255);
   const d=dr*dr+1.35*dg*dg+db*db;
   if(d<score){match=candidate;score=d}
  }
  lookup.set(c,match);
  return match;
 }
 for(let i=0;i<paint.length;i++)paint[i]=nearest(paint[i]);
 return nearest;
}

// Reflect the spell on the casting hand and neighbouring surfaces only.
// Four cel-shaded bands avoid a blurry radial glow and keep ink intact.
export function bounceLight(pixels,scale,cx,cy,frame,ink,nearest){
 const amount=[0,0,0,.03,.075,.105,.17,.28,.46,.29,.15,.07,.03][frame];
 if(!amount)return;
 const side=100*scale,reach=17;
 const x0=Math.max(0,Math.floor((cx-reach)*scale)),x1=Math.min(side,Math.ceil((cx+reach)*scale));
 const y0=Math.max(0,Math.floor((cy-reach)*scale)),y1=Math.min(side,Math.ceil((cy+reach)*scale));
 const red=ink&255,green=(ink>>>8)&255,blue=(ink>>>16)&255;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const p=y*side+x,v=pixels[p];
  if(!v||v===outline)continue;
  const r=v&255,g=(v>>>8)&255,b=(v>>>16)&255;
  if(Math.max(r,g,b)<48)continue;
  const d=(x/scale-cx)**2+(y/scale-cy)**2;
  const strength=amount*(d<25?1:d<81?.68:d<169?.4:d<reach*reach?.18:0);
  if(!strength)continue;
  const lit=(color,key)=>Math.round(color+(255-color)*strength*key/255);
  const highlight=(0xff000000|lit(r,red)|lit(g,green)<<8|lit(b,blue)<<16)>>>0;
  pixels[p]=nearest?nearest(highlight):highlight;
 }
}
