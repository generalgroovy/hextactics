import assert from 'node:assert/strict';
import sharp from 'sharp';

// Lossless WebP may copy neighbouring RGB into fully transparent pixels.
// Validate dimensions, every alpha value and all ink, even at alpha 1.
export async function verifyWebp(file,atlas,width,height){
 const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(info.width,width,file);
 assert.equal(info.height,height,file);
 assert.equal(data.length,atlas.length,file);
 for(let i=0;i<data.length;i+=4){
  if(!(atlas[i+3]||data[i+3]))continue;
  if(atlas.readUInt32LE(i)!==data.readUInt32LE(i)){
   assert.fail(`${file} differs at (${(i/4)%width}, ${Math.floor(i/4/width)})`);
  }
 }
}
