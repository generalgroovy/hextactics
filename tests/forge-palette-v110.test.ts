import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {battlePalette,bounceLight,hitSpark,outline,paintModel,release} from '../scripts/spritegen-light.mjs';

test('one battle palette reserves the effect inks and never paints transparent RGB residue',()=>{
 const sample=Uint32Array.from({length:1024},(_,i)=>
  i%7===0?0x00ff00fe:0xff000000|((i*3313)&0xffffff)
 );
 const nearest=battlePalette(sample);
 const colors=new Set<number>(sample);
 for(let i=0;i<sample.length;i++)assert.equal(sample[i]>>>24,i%7===0?0:255);
 for(const c of [outline,release,hitSpark,0xffffffff]){
  assert.equal(nearest(c),c);
  colors.add(c);
 }
 for(let i=0;i<512;i++)colors.add(nearest((0xff000000|i*4611)>>>0));
 assert.ok(colors.size<=256);
});
import {grips} from '../lib/forge/weapon-grips.ts';

test('model shading and the wrist flash keep transparent gaps and dark seams intact',()=>{
 for(const scale of [1,2]){
  const side=100*scale;
  const bytes=Buffer.alloc(side*side*4);
  const pixels=new Uint32Array(bytes.buffer,bytes.byteOffset,side*side);
  for(let y=21*scale;y<82*scale;y++)for(let x=28*scale;x<74*scale;x++){
   if(x!==48*scale)pixels[y*side+x]=0xff49858f;
  }
  const at=(x:number,y:number)=>scale*(x+side*y);
  paintModel(bytes,'leaf_hidden',scale);
  assert.equal(pixels[at(48,50)],0);
  assert.ok((pixels[at(46,21)]&255)>(pixels[at(46,45)]&255));
  assert.ok((pixels[at(46,45)]&255)>(pixels[at(46,80)]&255));
  pixels[at(47,50)]=outline;
  const base=pixels.slice();
  bounceLight(pixels,scale,46,50,8,release);
  assert.equal(pixels[at(47,50)],outline);
  assert.equal(pixels[at(48,50)],0);
  assert.equal(pixels[at(68,50)],base[at(68,50)]);
  assert.ok((pixels[at(46,50)]&255)>(pixels[at(58,50)]&255));
  assert.ok((pixels[at(58,50)]&255)>(base[at(58,50)]&255));
 }
});

type Swatch=(r:number,g:number,b:number)=>boolean;
const fern:Swatch=(r,g,b)=>g>r+22&&g>b+28;
const mulberry:Swatch=(r,g,b)=>r>g+55&&r>b+8&&b>g+26;
const indigo:Swatch=(r,g,b)=>b>r+25&&b>g+18;

test('lookalike pairs remain distinguishable on the selection screen and from every battlefield angle',async()=>{
 // Read the shipped atlas. A change to the packer or a stale export can
 // remove the swatch even when the source painting still has it.
 const pairs:[string,string,Swatch][]=[
  ['leaf_hidden','treevor_mason',fern],
  ['djonah_thaan','red_baron',mulberry],
  ['jan_wicked','s_wayne',indigo]
 ];
 async function inspect(id:string,swatch:Swatch){
  const front=await sharp('public/pixel/showcase/'+id+'.webp').extract({left:0,top:0,width:200,height:200}).ensureAlpha().raw().toBuffer();
  const turns=await sharp('public/pixel/turns/'+id+'.webp').ensureAlpha().raw().toBuffer();
  const hand=Buffer.from(grips[id],'base64');
  const amounts:number[]=[];
  for(let d=-1;d<6;d++){
   const sheet=d<0?front:turns,side=d<0?200:100;
   const width=d<0?200:1600,offset=d<0?0:d*100*width;
   let ink=0,dye=0;
   for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=4*(offset+y*width+x);
    if(sheet.readUInt32LE(i)===outline)ink++;
    if(sheet[i+3]&&swatch(sheet[i],sheet[i+1],sheet[i+2]))dye++;
   }
   assert.ok(ink>=100,id+' missing shared outline at '+d);
   amounts.push(dye);
   if(d<0)continue;
   // The live shot supplies the element. The neutral glint in the
   // attack strip follows the hand, including on the rear-facing cels.
   const row=12+d,p=32*row+16,x=hand[p],y=hand[p+1];
   let glints=0;
   for(let j=Math.max(0,y-8);j<=Math.min(99,y+8);j++)
    for(let i=Math.max(0,x-8);i<=Math.min(99,x+8);i++)
     if(turns.readUInt32LE(4*((100*row+j)*width+800+i))===release)glints++;
   assert.ok(glints>=12,id+' release missed the hand at '+d);
  }
  return amounts;
 }
 for(const [a,b,color] of pairs){
  const first=await inspect(a,color),other=await inspect(b,color);
  for(const [i,n] of first.entries()){
   assert.ok(n>100&&n>other[i]*2,a+' and '+b+' lost contrast at '+(i-1));
  }
 }
});
