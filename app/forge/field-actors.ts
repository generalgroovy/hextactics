import type {Fighter} from '../../lib/forge/model.ts';
import {cells,shifts} from './cells.ts';
import {drawArmed} from './weapon-paint.ts';
import type {AssetImage,Packed} from './stage-art.ts';
import type {Point} from './projection.ts';

type Brush=CanvasRenderingContext2D;
const side=148,margin=(side-100)/2;
function stamp(w=side,h=side){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 return canvas.getContext('2d',{willReadFrequently:true})!;
}
// Give the compositor one tiny finished pose, never a 19 MB six-view sheet.
// The coloured key light follows the silhouette, including a held weapon.
type Source=AssetImage|Packed|undefined;
let scratch:Brush|undefined,buffer:ImageData|undefined;
type Pose={body:Brush;shade:Brush};
const poses=new Map<string,Pose>();
function paintPose(c:Brush,sheet:Source,entry:Source,u:Fighter,row:number,frame:number,team:string){
 const id=u.creature??u.hero,src=sheet??entry;
 const index=sheet?row*16+frame:cells.indexOf(id)+(row%6>2?cells.length:0);
 if(!src||index<0)return false;
 const shift=sheet&&row<6?Number(shifts[id]?.[index]??2)-2:0;
 if(!('pixels' in src)){
  c.clearRect(0,0,side,side);
  if(sheet)drawArmed(c,src,id,u.creature?undefined:u.weapon,row,frame,margin-shift,margin,100);
  else c.drawImage(src,index%16*100,Math.floor(index/16)*100,100,100,margin,margin,100,100);
  return true;
 }
 const cel=buffer??=new ImageData(side,side),dots=cel.data;
 const ix=index*5;
 const [start,left,top,w,h]=src.cells.subarray(ix,ix+5);
 dots.fill(0);
 for(let y=0;y<h;y++){
  const from=start+y*w*4;
  dots.set(src.pixels.subarray(from,from+w*4),4*((top+margin+y)*side+left+margin));
 }
 // One alpha pass instead of 6 copies between canvas surfaces. Use the
 // original alpha for neighbours so a contour never grows into another.

 // Match the north-west key on every plate, regardless of team.
 const hue=parseInt(team.slice(1),16),stride=side*4,light=4;
 // The packer supplies exact alpha bounds. A single-pixel apron
 // covers every neighbour read, even for the widest flying pose.
 for(let y=top+margin-1;y<=top+margin+h;y++)for(let i=y*stride+4*(left+margin-1),end=i+4*(w+2);i<end;i+=4){
  if(dots[i+3])continue;
  const lit=dots[i+stride+3]>=240||dots[i+stride+light+3]>=240;
  if(lit){
   dots[i]=hue>>16;dots[i+1]=hue>>8&255;dots[i+2]=hue&255;dots[i+3]=198;
  }else if(dots[i-stride+3]>=240||dots[i-stride-1]>=240||dots[i-stride+7]>=240){
   dots[i]=4;dots[i+1]=15;dots[i+2]=27;dots[i+3]=235;
  }
 }
 if(!u.weapon||u.creature||!sheet){
  if(shift)c.clearRect(0,0,side,side);
  c.putImageData(cel,-shift,0);
 }else{
  const body=scratch??=stamp();
  body.putImageData(cel,-margin,-margin);
  c.clearRect(0,0,side,side);
  drawArmed(c,body.canvas,id,u.weapon,row,frame,margin-shift,margin,100,true);
 }
 return true;
}
export function poseFor(sheet:Source,entry:Source,u:Fighter,row:number,frame:number,team:string){
 const key=[u.creature??u.hero,u.weapon,team,sheet?row:'still'+(row%6>2),sheet?frame:0].join('/');
 let pose=poses.get(key);
 if(!pose){
  if(poses.size>=112){
   const oldest=poses.keys().next().value!;
   pose=poses.get(oldest);poses.delete(oldest);
  }
  pose??={body:stamp(),shade:stamp(128,24)};
  if(!paintPose(pose.body,sheet,entry,u,row,frame,team))return;
  // Flatten the same outline onto the floor once per pose. The
  // projection pivots about the soles and falls to the south-east.
  const c=pose.shade;
  c.clearRect(0,0,128,24);c.save();
  c.translate(64,4);c.transform(.82,0,-.22,-.16,0,0);
  c.drawImage(pose.body.canvas,-side*.5,-83-margin);c.restore();
  c.save();c.globalCompositeOperation='source-in';c.fillStyle='#06112774';
  c.fillRect(0,0,128,24);c.restore();
  poses.set(key,pose);
 }
 return pose;
}
export function actorShade(c:Brush,pose:Pose,feet:Point,size:number){
 const unit=size/100;
 c.drawImage(pose.shade.canvas,feet.x-64*unit,feet.y-4*unit,128*unit,24*unit);
}
export function actor(c:Brush,pose:Pose,feet:Point,size:number){
 const unit=size/100;
 // Filter fractional movement and downsampling. At inspection zoom preserve
 // native pixel corners. Never round the moving camera or the feet.
 const aa=c.imageSmoothingEnabled;
 c.imageSmoothingEnabled=c.getTransform().a*unit<1.6;
 c.drawImage(pose.body.canvas,feet.x-side*.5*unit,feet.y-(83+margin)*unit,side*unit,side*unit);
 c.imageSmoothingEnabled=aa;
}
