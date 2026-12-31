import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stature,pronouns} from '../lib/forge/appearance.ts';
import {heroes} from '../lib/forge/content.ts';
import sharp from 'sharp';
import {verifyWebp} from '../scripts/verify-webp.mjs';
import {fileURLToPath} from 'node:url';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';

test('lossless sheet checks ignore hidden RGB only and catch faint pixels, erasure and size changes',async()=>{
 const pixels=Buffer.from([16,32,64,255,36,89,182,1,1,2,3,0]);
 const image=await sharp(pixels,{raw:{width:3,height:1,channels:4}}).webp({lossless:true}).toBuffer();
 await verifyWebp(image,pixels,3,1);
 for(let c=0;c<pixels.length;c++){
  const changed=Buffer.from(pixels);
  changed[c]^=1;
  if(c>=8&&c<11)await verifyWebp(image,changed,3,1);
  else await assert.rejects(verifyWebp(image,changed,3,1),/differs at/);
 }
 await assert.rejects(verifyWebp(image,pixels,1,3));
});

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
test('Oh Tipi has clear space where the trident used to be through every idle frame',async()=>{
 for(const file of ['pocket/oh_tipi.png','showcase/oh_tipi.webp']){
  const {size,line}=await alpha(file),m=size/100;
  for(let f=0;f<16;f++){
   for(let y=10*m;y<36*m;y++){
    assert.ok(!line(f,0,y,0,24*m).some(Boolean),file+' former trident at '+f+','+y);
   }
   assert.ok(line(f,0,30*m,35*m,65*m).some(Boolean),file+' head '+f);
   assert.ok(line(f,0,62*m,25*m,75*m).some(Boolean),file+' body '+f);
  }
 }
});

test('front, detail and six battle poses have three disjoint height bands and a common foot line',async()=>{
 const bands:Record<string,[number,number]>={Small:[47,57],Medium:[60,69],Large:[71,80]};
 for(const actor of PLAYABLE_CHAMPIONS){
  const cfg=stature(actor.id),[lo,hi]=bands[cfg.label];
  assert.equal(cfg.label,actor.body==='small'?'Small':actor.body==='large'?'Large':'Medium');
  const files=['pocket/'+actor.id+'.png','showcase/'+actor.id+'.webp','turns/'+actor.id+'.webp'];
  for(const file of files){
   const {size,line}=await alpha(file),battle=file.startsWith('turns/');
   for(let row=0;row<(battle?6:1);row++){
    const ink=Array.from({length:size},(_,y)=>y).filter(y=>line(0,row,y).some(Boolean));
    const top=ink[0],feet=ink.at(-1)!;
    const height=(feet-top+1)*cfg.cell/size;
    const view=file+' view '+row;
    assert.ok(height>=lo&&height<=hi,view+' height '+height);
    assert.ok(feet/size>=.77&&feet/size<=.85,view+' foot line');
   }
  }
 }
});

test('display names and stature stay attached to existing save identities',()=>{
 for(const [id,name,label,voice] of [
  ['spai_si','Spai Si Meetboll','Medium','he/him'],['sai_laas','Sy Laas','Small','he/him'],['fimu_yashiha','Mifu','Small','she/her']
 ]){
  assert.equal(heroes[id].name,name);
  assert.equal(PLAYABLE_CHAMPIONS.find(h=>h.id===id)?.name,name);
  assert.equal(stature(id).label,label);
  assert.equal(pronouns[id],voice);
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
