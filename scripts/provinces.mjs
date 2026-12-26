// From tactics/, run node scripts/provinces.mjs [--check].
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";
const {data:raw,info:{width:w,height:h}}=await sharp('scripts/folio/provinces.png').raw().toBuffer({resolveWithObject:true});
const seen=new Uint8Array(w*h),pieces=[];
for(let i=0;i<seen.length;i++){
 if(seen[i]||raw[4*i+3]<102)continue;
 const indices=[i];seen[i]=1;
 let x0=w,x1=0,y0=h,y1=0;
 for(let j=0;j<indices.length;j++){
  const p=indices[j],x=p%w,y=Math.floor(p/w);x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
  for(const n of [p-1,p+1,p-w,p+w,p-w-1,p-w+1,p+w-1,p+w+1]){
   if(n<0||n>=seen.length||Math.abs(n%w-x)>1||seen[n]||raw[n*4+3]<102)continue;
   seen[n]=1;indices.push(n);
  }
 }
 if(indices.length>2500)pieces.push({x0,x1,y0,y1,indices});
}

const out="public/pixel/lands";
const check=process.argv.includes('--check');
if(!check)mkdirSync(out,{recursive:true});
assert.equal(pieces.length,24);
const used=new Set();
for(const {x0,y0,x1,y1,indices} of pieces){
 const slot=Math.floor((y0+y1)/512)*6+Math.floor((x0+x1)/512);
 assert.ok(!used.has(slot));used.add(slot);
 const width=x1-x0+1,height=y1-y0+1,pixels=Buffer.alloc(width*height*4);
 for(const p of indices){
  const at=((p%w-x0)+(Math.floor(p/w)-y0)*width)*4;
  pixels.writeUInt32LE((raw.readUInt32LE(p*4)|0xff000000)>>>0,at);
 }
 const raster=await sharp(pixels,{raw:{width,height,channels:4}}).resize(92,92,{fit:"contain",background:"#00000000",position:"bottom"}).png().toBuffer();
 const data=await sharp(raster).extend({top:2,bottom:2,right:2,left:2,background:"#00000000"}).webp({lossless:true,effort:6}).toBuffer();
 const file=out+'/'+slot+'.webp';
 if(check)assert.ok(readFileSync(file).equals(data),file);else writeFileSync(file,data);
}
console.log("8 regions · 24 isolated props");
