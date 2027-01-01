// The last illustration set is kept in Git. Build all actors before replacing any outputs.
import sharp from 'sharp';
import {writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {roster} from './folio-rig.mjs';
import {champions as PLAYABLE_CHAMPIONS} from './spritegen-cast.mjs';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';

const dir=fileURLToPath(new URL('../public/pixel/pocket/',import.meta.url));
export async function publishCast(check,ids=[]){
 const rig=await roster(),cache=[],sheets=new Set();
 const actors=[...PLAYABLE_CHAMPIONS,...CREATURES].filter(c=>!ids.length||ids.includes(c.id));
 assert(actors.length&&(!ids.length||actors.length===ids.length),'Unknown or repeated actor');
 for(const item of actors){
  const pet='family' in item?item:null;
  const draw=await rig(item.id,pet);
  const rows=pet?5:11,width=1600,height=rows*100;
  const data=Buffer.alloc(width*height*4);
  for(let r=0;r<rows;r++){
   const poses=new Set();
   for(let c=0;c<16;c++){
    const art=draw(r,c);
    const key=art.toString('base64');
    poses.add(key);
    if(c===0&&r===0){
     assert(!sheets.has(key),'repeated sprite '+item.id);sheets.add(key)
    }
    let area=0;
    for(let y=0;y<100;y++){
     art.copy(data,((r*100+y)*width+c*100)*4,y*400,y*400+400);
     for(let i=y*400+3;i<y*400+400;i+=4)if(art[i]){
      area++;assert(y>0&&y<99&&i%400>3&&i%400<399,'ink on cell edge '+item.id)
     }
    }
    assert(area>130,item.id+' blank frame');
   }
   assert(poses.size>=2,'static row '+item.id+' '+r);
  }
  const path=dir+item.id+'.png';
  const png=await sharp(data,{raw:{width,height,channels:4}}).png({palette:true,colours:256,dither:0,effort:1,compressionLevel:8}).toBuffer();
  if(check){
   // Compare after palette compression, which rounds RGB and canonicalises transparent texels.
   const image=await sharp(readFileSync(path)).ensureAlpha().raw().toBuffer();
   const expected=await sharp(png).ensureAlpha().raw().toBuffer();
   assert(image.equals(expected),'pixel mismatch '+item.id);
  }else cache.push({path,png});
 }
 for(const {path,png} of cache)writeFileSync(path,png);
 console.log(check?'Reproduced all illustrated frames':cache.length+' sheets, '+cache.reduce((n,a)=>n+a.png.length,0)+' bytes');
}
if(process.argv[1]===fileURLToPath(import.meta.url))await publishCast(process.argv.includes('--check'),process.argv.slice(2).filter(s=>!s.startsWith('--')));
