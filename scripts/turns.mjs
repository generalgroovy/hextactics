// node --experimental-strip-types scripts/turns.mjs [--check] [actor IDs...]
import {paintedSources,angles} from './turn-rig.mjs';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';
import {fileURLToPath} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import sharp from 'sharp';
import assert from 'node:assert/strict';

const dest=fileURLToPath(new URL('../public/pixel/turns/',import.meta.url));
const check=process.argv.includes('--check'),args=process.argv.slice(2).filter(s=>!s.startsWith('--'));
const actors=[...PLAYABLE_CHAMPIONS,...CREATURES].filter(c=>!args.length||args.includes(c.id));
if(!check)mkdirSync(dest,{recursive:true});
const rig=await paintedSources();
const width=1600,height=3000;
let bytes=0;
assert(actors.length&&(!args.length||actors.length===args.length));
async function bake(item){
 const atlas=Buffer.alloc(width*height*4);
 const unique=new Set();
 for(let d=0;d<6;d++){
  const draw=await rig(item,d);
  for(let a=0;a<5;a++){
   const row=a*6+d;
   const frames=new Set();
   for(let i=0;i<16;i++){
    const art=draw(a,i);
    if(i===0){
     const key=art.toString('base64');
     if(a===0){assert(!unique.has(key));unique.add(key)}
    }
    frames.add(art.toString('base64'));
    for(let y=0;y<100;y++)art.copy(atlas,((row*100+y)*width+i*100)*4,y*400,y*400+400);
   }
   assert(frames.size>=3,item.id+' '+angles[d]+' '+a+' static');
  }
 }
 const file=dest+item.id+'.webp';
 const output=await sharp(atlas,{raw:{width,height,channels:4}}).webp({lossless:true,effort:1}).toBuffer();
 if(check){
  const decoded=await sharp(readFileSync(file)).ensureAlpha().raw().toBuffer();
  assert(atlas.equals(decoded),item.id+' does not match');
 }else writeFileSync(file,output);
 bytes+=output.length;
}
for(let i=0;i<actors.length;i+=2){
 await Promise.all(actors.slice(i,i+2).map(bake));
 if(i%20===0)console.log(actors[i].id+' · '+Math.min(i+2,actors.length)+'/'+actors.length);
}
console.log((check?'Verified':'Baked')+' '+actors.length+' actors · '+(480*actors.length)+' frames · '+bytes+' bytes');
