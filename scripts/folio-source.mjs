import assert from 'node:assert/strict';
// The supplied drawing is a sprite source, never a texture over the board.
// Coordinates here are in source pixels. The masks exclude adjacent labels and spell marks.
import sharp from 'sharp';
import {stencils,companions} from './folio-stencils.mjs';
import {readFileSync} from 'node:fs';
export const input=name=>readFileSync(new URL('./folio/'+name+'.png',import.meta.url));
export async function sheet(name){
 const {data,info:{width:w,height:h}}=await sharp(input(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 return {data,w,h};
}
function inside(p,x,y){
 let ok=false;
 for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){
  if((p[a+1]>y)!==(p[b+1]>y)&&x<(p[b]-p[a])*(y-p[a+1])/(p[b+1]-p[a+1])+p[a])ok=!ok;
 }
 return ok;
}
// Connected components also prevent a neighbouring weapon from leaking into a cell.
export function parts(data,w,h,alpha){
 const mark=new Int32Array(w*h),queue=new Int32Array(w*h),all=[];
 for(let i=0;i<mark.length;i++){
  if(mark[i]||data[i*4+3]<alpha)continue;
  const id=all.length+1;
  mark[i]=id;queue[0]=i;
  let left=w,top=h,right=0,bottom=0,n=1;
  for(let j=0;j<n;j++){
   const k=queue[j],x=k%w,y=Math.floor(k/w);
   left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const t=k+dx+dy*w;
    if(x+dx<0||x+dx>=w||t<0||t>=mark.length||mark[t]||data[t*4+3]<alpha)continue;
    mark[t]=id;queue[n++]=t;
   }
  }
  all.push({id,n,left,top,right,bottom,x:(left+right)/2,y:(top+bottom)/2});
 }
 return {mark,all:all.sort((a,b)=>b.n-a.n)};
}
export function cut({data,w},mark,list){
 const left=Math.min(...list.map(p=>p.left)),top=Math.min(...list.map(p=>p.top));
 const width=Math.max(...list.map(p=>p.right))-left+1,height=Math.max(...list.map(p=>p.bottom))-top+1;
 const cells=new Set(list.map(p=>p.id)),out=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y+top)*w+x+left;
  if(cells.has(mark[i])){const k=(y*width+x)*4;out.writeUInt32LE(data.readUInt32LE(4*i),k);out[k+3]=255}
 }
 return sharp(out,{raw:{width,height,channels:4}});
}

// Pah has a dedicated six-view plate. Keep his poses in hex bearing order
// without changing cell indices in the original 8 by 4 champion plates.
export async function hunterViews(){
 const src=await sheet('unarmed/pah');
 const {mark,all}=parts(src.data,src.w,src.h,138);
 const views=Array(6).fill(null);
 for(const p of all.filter(p=>p.n>=1800)){
  const i=Math.floor(p.x*3/src.w)+3*Math.floor(p.y*2/src.h);
  if(views[i])throw Error('Two hunter poses in cell '+i);
  views[i]=cut(src,mark,[p]);
 }
 if(views.includes(null))throw Error('Missing hunter view');
 return views;
}
export function split(sheet,count,threshold=116){
 const {mark,all}=parts(sheet.data,sheet.w,sheet.h,threshold);
 const sorted=all.slice(0,count).sort((a,b)=>a.y-b.y);
 const sprites=[];
 for(let r=0;r<count;r+=5)for(const obj of sorted.slice(r,r+5).sort((a,b)=>a.x-b.x)){
  if(obj.n<1000)throw Error('Small sprite '+obj.n);
  sprites.push(cut(sheet,mark,[obj]));
 }
 return sprites;
}
export function heroCut(sheet,id){
 const paths=stencils[id];
 if(!paths)return;
 const islands=companions[id]||[],allPaths=[...paths,...islands];
 const xs=allPaths.flatMap(p=>p.filter((_,i)=>!(i%2))),ys=allPaths.flatMap(p=>p.filter((_,i)=>i%2));
 const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
 const data=Buffer.alloc(w*h*4);
 const visible=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const px=x+x0+.5,py=y+y0+.5;
  if(!inside(paths[0],px,py)&&!islands.some(p=>inside(p,px,py)))continue;
  visible[y*w+x]=1;
  for(let n=1;n<paths.length;n++)if(inside(paths[n],px,py))visible[y*w+x]=0;
 }
 // Only decontaminate the thin edge of the stencil. The interior retains
 // the illustrator's skin, bone, brass, ice glints and other light tones.
 const edge=(x,y,r)=>x<r||x>=w-r||y<r||y>=h-r||!visible[y*w+x-r]||!visible[y*w+x+r]||!visible[(y-r)*w+x]||!visible[(y+r)*w+x];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x;
  if(!visible[j])continue;
  const i=((y+y0)*sheet.w+x+x0)*4,r=sheet.data[i],g=sheet.data[i+1],b=sheet.data[i+2];
  const paper=r>=155&&g>=128&&b>=98&&r>=g&&g>=b&&r-g<49&&g-b<68;
  if(paper&&(edge(x,y,1)||edge(x,y,3)||edge(x,y,5)))continue;
  data.writeUInt32LE(sheet.data.readUInt32LE(i),4*j);
 }
 const {mark,all}=parts(data,w,h,127);
 return cut({data,w},mark,all.filter((item,i)=>i===0||item.n>230));
}

// Thicken the silhouette outward only. Do not outline both sides into
// the same one- or two-pixel opening between tines, fingers or a bowstring.
export function inkEdge(mask,i,width=100){
 const l=mask[i-1],r=mask[i+1],t=mask[i-width],b=mask[i+width];
 if(!(l||r||t||b))return false;
 // Suppress isolated pinholes inside armour while leaving open slits alone.
 if(l&&r&&t&&b)return true;
 if((l&&(r||mask[i+2]))||(r&&mask[i-2])||(t&&(b||mask[i+width*2]))||(b&&mask[i-width*2]))return false;
 return true;
}

// Independent front, side and rear paintings. Actor indices are stable save IDs.
export const actors='oh_tipi s_wayne red_baron grace_reava wa_bidi steezo treevor_mason oll_i fluup nico_lai spai_si leaf_hidden ha_rekt dr_apex haara hesus_christo grimm_bow biggy_bob jan_wicked ba_djoh urzh donnok djonah_thaan luuh_i_zeh juul_i_yaina faab_i_yaina joh_haynes h_le_ne fimu_yashiha sai_laas anh_kaah crokeh_taas'.split(' ');
export async function cells(name,cols,rows){
 const src=await sheet(name);
 const {all,mark}=parts(src.data,src.w,src.h,138);
 const islands=all.filter(p=>p.n>=1800);
 assert.equal(islands.length,cols*rows,name);
 const result=[];
 for(const p of islands){
  const index=Math.floor(p.y*rows/src.h)*cols+Math.floor(p.x*cols/src.w);
  assert(!result[index],name+' duplicate '+index);
  result[index]=cut(src,mark,[p]);
 }
 return result;
}
