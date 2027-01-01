// The menu uses two rows of 200px cells from the original artwork.
// Keep the combat atlas small and load just the selected champion's close-up.
import {mkdirSync,writeFileSync} from 'node:fs';
import {verifyWebp} from './verify-webp.mjs';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {spirits,champions as PLAYABLE_CHAMPIONS} from './spritegen-cast.mjs';
import {roster} from './folio-rig.mjs';

const check=process.argv.includes('--check');
const dir=fileURLToPath(new URL('../public/pixel/showcase/',import.meta.url));
if(!check)mkdirSync(dir,{recursive:true});
const size=200,width=size*16;
const rig=await roster(2);
let bytes=0;
const ids=process.argv.slice(2).filter(s=>!s.startsWith('--'));
const selected=PLAYABLE_CHAMPIONS.filter(c=>!ids.length||ids.includes(c.id));
assert(selected.length&&(!ids.length||selected.length===ids.length),'Unknown or repeated champion');
// Champions take two portrait rows each. Each sage has a single idle row
// on the shared offer strip. Both go through this exact 200 px export.
async function exportPortrait(file,rows){
 const height=size*rows.length;
 const atlas=Buffer.alloc(width*height*4);
 const drawings=new Map();
 for(const [row,[id,pose]] of rows.entries()){
  if(!drawings.has(id))drawings.set(id,await rig(id));
  const draw=drawings.get(id);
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
 const output=await sharp(atlas,{raw:{width,height,channels:4}}).webp({lossless:true,effort:3}).toBuffer();
 if(check){
  await verifyWebp(file,atlas,width,height);
 }else writeFileSync(file,output);
 bytes+=output.length;
}
for(const {id} of selected)await exportPortrait(dir+id+'.webp',[[id,0],[id,3]]);
const sages=fileURLToPath(new URL('../public/pixel/field/sages.webp',import.meta.url));
await exportPortrait(sages,spirits.map(id=>[id,0]));
console.log((check?'Verified':'Baked')+' '+selected.length+' portraits and '+spirits.length+' spirits, '+(selected.length*32+spirits.length*16)+' close-up frames, '+bytes+' bytes');
