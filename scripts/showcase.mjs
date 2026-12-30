// The menu uses two rows of 200px cells from the original artwork.
// Keep the combat atlas small and load just the selected champion's close-up.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {roster} from './folio-rig.mjs';

const check=process.argv.includes('--check');
const dir=fileURLToPath(new URL('../public/pixel/showcase/',import.meta.url));
if(!check)mkdirSync(dir,{recursive:true});
const size=200,width=size*16,height=size*2;
const rig=await roster(2);
let bytes=0;
const ids=process.argv.slice(2).filter(s=>!s.startsWith('--'));
const selected=PLAYABLE_CHAMPIONS.filter(c=>!ids.length||ids.includes(c.id));
assert(selected.length&&(!ids.length||selected.length===ids.length),'Unknown or repeated champion');
for(const {id} of selected){
 const draw=await rig(id);
 const atlas=Buffer.alloc(width*height*4);
 for(const [row,pose] of [0,3].entries()){
  const poses=new Set();
  for(let col=0;col<16;col++){
   const pixels=draw(pose,col);
   poses.add(pixels.toString('base64'));
   assert.equal(pixels.length,size*size*4);
   for(let y=0;y<size;y++){
    const src=y*size*4,dst=((row*size+y)*width+col*size)*4;
    pixels.copy(atlas,dst,src,src+size*4);
    assert.ok(!pixels[src+3]&&!pixels[src+size*4-1],id+' edge');
   }
  }
  assert.ok(poses.size>=3,id+' motion');
 }
 const file=dir+id+'.webp';
 const output=await sharp(atlas,{raw:{width,height,channels:4}}).webp({lossless:true,effort:3}).toBuffer();
 if(check){
  const decoded=await sharp(readFileSync(file)).ensureAlpha().raw().toBuffer();
  assert.ok(decoded.equals(atlas),id+' differs from the original drawing');
 }else writeFileSync(file,output);
 bytes+=output.length;
}
console.log((check?'Verified':'Baked')+' '+selected.length+' portraits, '+selected.length*32+' close-up frames, '+bytes+' bytes');
