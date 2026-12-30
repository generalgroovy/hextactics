// Compact and classic character views share the combat drawings and pivot.
// Run after turns.mjs. The two vertical bearings reuse the nearest hex view.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {turnView} from '../lib/turn-animation.ts';

const root=new URL('../public/pixel/',import.meta.url);
const source=await sharp(readFileSync(new URL('turns/pah_ulusz.webp',root))).ensureAlpha().raw().toBuffer();
const frame=(action,direction,beat)=>{
 const first=((action*6+direction)*100*1600+beat*100)*4;
 const pixels=Buffer.alloc(100*100*4);
 for(let row=0;row<100;row++){
  const start=first+row*6400;
  source.copy(pixels,row*400,start,start+400);
 }
 return pixels;
};
async function pack(name,columns,rows,cel){
 const dst=new URL(name,root),raw={width:128*columns,height:128*rows,channels:4};
 const pixels=Buffer.alloc(raw.width*raw.height*4);
 for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
  const pose=await sharp(cel(c,r),{raw:{width:100,height:100,channels:4}})
   .resize(126,126,{kernel:'nearest'}).raw().toBuffer();
  for(let y=0;y<126;y++){
   const offset=((128*r+1+y)*raw.width+128*c+1)*4;
   pose.copy(pixels,offset,504*y,504*y+504);
  }
 }
 if(process.argv.includes('--check')){
  const data=await sharp(readFileSync(dst)).ensureAlpha().raw().toBuffer();
  assert.ok(pixels.equals(data),name+' differs from the battle sheet');
 }else{
  const sheet=sharp(pixels,{raw});
  writeFileSync(dst,await (name.endsWith('.png')?sheet.png():sheet.webp({lossless:true})).toBuffer());
 }
}
await pack('champions/pah_ulusz.png',8,4,(c,r)=>frame([0,1,1,2][r],turnView(c),[0,4,12,8][r]));
await pack('animations/pah_ulusz.webp',6,8,(c,r)=>frame([1,1,1,2,2,2,3,4][r],r<6?r%3:0,[0,3,6,8,11,15][c]));
console.log('Pah Ulusz · 32 compact views and 48 classic frames');
