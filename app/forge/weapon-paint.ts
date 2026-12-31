import type {WeaponId} from '../../lib/forge/weapons.ts';
import {armPose,iconPose,faceMask,form,rasterWeapon,type WeaponPose} from '../../lib/forge/weapon-rig.ts';

type Brush=CanvasRenderingContext2D;
type Layer={image:HTMLCanvasElement;left:number;top:number};
const layers=new Map<string,Layer>();

// Cache only the small transparent weapon, shared across fighters, menu
// canvases and boarded games. No body readbacks or per-frame atlas decodes.
function layer(pose:WeaponPose){
 const f=form(pose),prior=layers.get(f.key);
 if(prior)return prior;
 const {width,height,pixels,left,top}=rasterWeapon(pose,f);
 const image=document.createElement('canvas');
 image.width=width;image.height=height;
 const c=image.getContext('2d')!,ink=c.createImageData(width,height);
 new Uint32Array(ink.data.buffer).set(pixels);
 c.putImageData(ink,0,0);
 const sprite={image,left,top};
 if(layers.size>=384)layers.delete(layers.keys().next().value!);
 layers.set(f.key,sprite);
 return sprite;
}

export function drawWeaponIcon(c:Brush,id:WeaponId,x:number,y:number,size:number){
 const {image}=layer(iconPose(id));
 const m=size/Math.max(image.width,image.height);
 const w=image.width*m,h=image.height*m;
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(image,x-w/2,y-h/2,w,h);
 c.restore();
}

export function drawArmed(c:Brush,body:CanvasImageSource,hero:string,id:WeaponId|undefined,row:number,frame:number,left:number,top:number,size:number,oneCel=false){
 const sx=oneCel?0:frame*100,sy=oneCel?0:row*100;
 const pose=id&&armPose(hero,id,row,frame);
 if(!pose){c.drawImage(body,sx,sy,100,100,left,top,size,size);return}
 const prop=layer(pose),unit=size/100;
 const x=left+(pose.x+prop.left)*unit,y=top+(pose.y+prop.top)*unit;
 const width=prop.image.width*unit,height=prop.image.height*unit;
 const smooth=c.imageSmoothingEnabled;
 c.imageSmoothingEnabled=false;
 if(pose.behind)c.drawImage(prop.image,x,y,width,height);
 c.drawImage(body,sx,sy,100,100,left,top,size,size);
 if(!pose.behind){
  c.drawImage(prop.image,x,y,width,height);
  const mask=faceMask(pose,row);
  if(mask&&pose.y+prop.top<mask.height&&pose.x+prop.left<mask.x+mask.width&&pose.x+prop.left+prop.image.width>mask.x){
   c.drawImage(body,sx+mask.x,sy,mask.width,mask.height,
    left+mask.x*unit,top,mask.width*unit,mask.height*unit);
  }
 }
 c.imageSmoothingEnabled=smooth;
}
