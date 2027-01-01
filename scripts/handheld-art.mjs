// Rebuild the live HEX Tactics art with node --experimental-strip-types scripts/handheld-art.mjs.
// Use --check to compare every decoded pixel in memory without touching disk.
import sharp from 'sharp';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {champions as PLAYABLE_CHAMPIONS} from './spritegen-cast.mjs';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';
import {palette} from './ink.mjs';
import {scenery,tileSize,texture} from './landscape-art.mjs';
import {publishCast} from './folio-actors.mjs';
import {landscape} from './folio-world.mjs';

const dest=fileURLToPath(new URL('../public/pixel/pocket/',import.meta.url));
const check=process.argv.includes('--check');
const inks=palette.map(hex=>Buffer.from(hex,'hex'));
const images=[];
const frames=(PLAYABLE_CHAMPIONS.length*11+CREATURES.length*5)*16;
async function bake(file,cols,rows,render){
 const gutter=0,size=tileSize,stride=size;
 const width=cols*stride,height=rows*stride,raw=Buffer.alloc(width*height*4);
 for(let row=0;row<rows;row++){
  for(let col=0;col<cols;col++){
   const pixels=render(row,col);
   assert.equal(pixels.length,size*size);
   let count=0;
   for(let y=0;y<size;y++){
    let dst=((row*stride+y+gutter)*width+col*stride+gutter)*4;
    for(let x=0;x<size;x++,dst+=4){
     const n=pixels[y*size+x];
     if(!n)continue;
     inks[n].copy(raw,dst);count++;
    }
   }
   assert(count>10,file+' has a blank cell');
  }
 }
 const path=dest+file+'.png';
 if(check){
  const decoded=await sharp(readFileSync(path)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(decoded.info.width,width);assert.equal(decoded.info.height,height);
  assert(raw.equals(decoded.data),file+' differs from its pixel source');
 }else{
  const png=await sharp(raw,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toBuffer();
  images.push({path,png});
 }
}
const ids=PLAYABLE_CHAMPIONS.map(h=>h.id);
await publishCast(check);
await landscape(check);
await bake('grove',4,4,(r,c)=>scenery(r*4+c));
await bake('weather',4,4,(r,c)=>scenery(r*4+c,true));
await bake('ground',4,4,(r,c)=>texture(r*4+c));
// Validate the entire roster before replacing any existing sheets.
if(!check){
 mkdirSync(dest,{recursive:true});
 for(const image of images)writeFileSync(image.path,image.png);
}
console.log((check?'Verified':'Drew')+' '+ids.length+' champions, '+CREATURES.length+' companions, '+frames+' poses and 48 scenery cells.');
