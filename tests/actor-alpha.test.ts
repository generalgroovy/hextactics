import {test} from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';

async function alpha(path:string){
 const src=fileURLToPath(new URL('../public/pixel/'+path,import.meta.url));
 const {data,info}=await sharp(src).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
 const size=info.width/16;
 const line=(col:number,row:number,y:number,x=0,end=size)=>{
  const offset=(row*size+y)*info.width+col*size;
  return data.subarray(offset+x,offset+end);
 };
 return {size,rows:info.height/size,line};
}
test('Oh Tipi has three separate tines and open air between the pole and armour throughout the idle cycle',async()=>{
 for(const file of ['pocket/oh_tipi.png','showcase/oh_tipi.webp']){
  const {size,line}=await alpha(file),m=size/100;
  const bars=(pixels:Buffer)=>Array.from(pixels,value=>value?'#':' ').join('').match(/#+/g)??[];
  for(let f=0;f<16;f++){
   const prongs=bars(line(f,0,19*m,7*m,34*m));
   const grip=bars(line(f,0,66*m,15*m,39*m));
   assert.equal(prongs.length,3,file+' prongs '+f);
   assert.ok(prongs.every(mark=>mark.length>=2*m),file+' thin prong '+f);
   assert.equal(grip.length,2,file+' pole '+f);
   assert.ok(line(f,0,66*m,15*m,39*m).includes(0),file+' transparent gap');
  }
  // The head moves with the cast. Find the prongs in the upper-left,
  // away from the spell particles that appear at hand height.
  const casting=m===1?3:1;
  for(let f=0;f<16;f++){
   let found=false;
   for(let y=10*m;y<=24*m;y++){
    const pieces=bars(line(f,casting,y,0,41*m));
    if(pieces.length>=3&&pieces.slice(0,3).every(mark=>mark.length>=2*m))found=true;
   }
   assert.ok(found,file+' open casting tines '+f);
  }
 }
});

test('the 14 original plate cutouts leave transparent windows between props, limbs and boots',async()=>{
 const openings:Record<string,number[][]>={
  oh_tipi:[[16,20],[24,20],[29,65],[76,59],[51,78]],
  s_wayne:[[23,43]],red_baron:[[49,75]],steezo:[[52,78]],
  treevor_mason:[[76,69],[54,78]],fluup:[[68,48],[51,78]],
  nico_lai:[[29,72],[68,72],[50,76]],leaf_hidden:[[34,70],[54,78]],
  ha_rekt:[[26,69],[51,77]],dr_apex:[[27,69],[51,78]],haara:[[38,70],[57,78]],
  grimm_bow:[[33,72],[52,76]],biggy_bob:[[27,70],[53,79]],jan_wicked:[[34,57],[51,79]]
 };
 for(const [id,spots] of Object.entries(openings)){
  const {line}=await alpha('pocket/'+id+'.png');
  for(const [x,y] of spots)assert.equal(line(0,0,y)[x],0,id+' '+x+','+y);
 }
});

test('element marks have transparent margins and solid flame and sunlight cores',async()=>{
 for(const id of ['fire','light','earth','air','water','void','lightning','ice']){
  const url=new URL('../public/pixel/folio/mark-'+id+'.png',import.meta.url);
  const bytes=await sharp(fileURLToPath(url)).ensureAlpha().extractChannel(3).raw().toBuffer();
  assert.equal(bytes.length,36*36);
  for(let i=0;i<36;i++)for(const p of [i,35*36+i,i*36,i*36+35])assert.equal(bytes[p],0,id+' touches edge');
  if(id==='fire'||id==='light'){
   const y=id==='fire'?22:18;
   for(let j=y-2;j<=y+2;j++)for(let x=16;x<=20;x++)assert.equal(bytes[36*j+x],255,id+' core');
  }
 }
});

test('all roster, close-up and battle cels have clear gutters and visible art',async()=>{
 let frames=0;
 const inspect=async(file:string,side:number,height:number)=>{
  const {size,rows,line}=await alpha(file);
  assert.deepEqual([size,rows],[side,height],file);
  for(let row=0;row<rows;row++)for(let f=0;f<16;f++){
   let painted=0;
   for(let y=0;y<size;y++){
    const pixels=line(f,row,y);
    if(pixels[0]||pixels[side-1]||((y===0||y===size-1)&&pixels.includes(255)))assert.fail(file+' bleed '+row+','+f);
    if(pixels.includes(255))painted++;
   }
   assert.ok(painted>9,file+' empty cell '+row+','+f);
   frames++;
  }
 };
 for(const {id} of PLAYABLE_CHAMPIONS)await inspect('showcase/'+id+'.webp',200,2);
 for(const actor of [...PLAYABLE_CHAMPIONS,...CREATURES]){
  await inspect('pocket/'+actor.id+'.png',100,'family' in actor?5:11);
  await inspect('turns/'+actor.id+'.webp',100,30);
 }
 assert.equal(frames,PLAYABLE_CHAMPIONS.length*(32+176+480)+CREATURES.length*(80+480));
});
