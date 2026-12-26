// Compile the transparent object set, natural surfaces and vellum used by
// both battlefield renderers. Paths are relative to the project, even in CI.
import sharp from 'sharp';
import {sheet,input,split} from './folio-source.mjs';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const dir=fileURLToPath(new URL('../public/pixel/folio/',import.meta.url));
export async function landscape(check=false){
 if(!check)mkdirSync(dir,{recursive:true});
 async function save(file,im,png=true){
  if(process.argv.includes('--marks')&&!file.startsWith('mark-'))return;
  const out=png?await im.png({palette:true,colours:256,dither:0,effort:5}).toBuffer():await im.webp({quality:92,effort:4}).toBuffer();
  const path=dir+file+(png?'.png':'.webp');
  if(check)assert(out.equals(readFileSync(path)),file);else writeFileSync(path,out);
 }
 await save('glade',sharp(input('glade')).resize(1400),false);
 const objects=split(await sheet('grove'),20);
 const stamps=[];
 for(const [i,image] of objects.entries()){
  const {data,info}=await image.resize(154,154,{fit:'inside',kernel:'lanczos3'}).sharpen(.46).png().toBuffer({resolveWithObject:true});
  stamps.push({left:i%5*160+Math.round((160-info.width)*.5),top:Math.floor(i/5)*160+157-info.height,input:data});
 }
 for(const [i,stamp] of stamps.entries()){
  await save('wild-'+i,sharp({create:{width:160,height:160,channels:4,background:'#00000000'}}).composite([{input:stamp.input,left:stamp.left%160,top:stamp.top%160}]));
 }
 await save('wild',sharp({create:{width:800,height:640,channels:4,background:'#00000000'}}).composite(stamps));
 const swatches=['plain','forest','water','earth','ruins','marsh'];
 for(const [i,name] of swatches.entries()){
  const im=sharp(input('soil')).extract({left:512*(i%3)+5,top:512*(i<3?0:1)+6,width:500,height:500}).resize(288,288);
  await save(name,im,false);
 }
 // Seamless mirror repeats use bare paper from the margins of the supplied sheet.
 const ref=await sheet('reference');
 assert(ref.w===1536);
 const paper=Buffer.alloc(500*240*3);
 for(let y=0;y<240;y++)for(let x=0;x<500;x++){
  const u=x>=250?499-x:x,v=(y%24)<12?y%24:23-y%24;
  const i=((375+v)*ref.w+990+u)*4,k=(y*500+x)*3;
  const noise=1.5*Math.sin(x*.038)*Math.cos(y*.14)+Math.cos(x*.061+y*.062)*1.8;
  for(let n=0;n<3;n++)paper[k+n]=Math.round([241,221,177][n]*.38+ref.data[i+n]*.62+noise);
 }
 await save('paper',sharp(paper,{raw:{width:500,height:240,channels:3}}),false);
 function crop(left,top,w,h,mark=''){
  const tile=Buffer.alloc(4*w*h);
  for(let i=0;i<w*h;i++){
   const k=((top+Math.floor(i/w))*ref.w+left+i%w)*4;
   const [r,g,b]=ref.data.subarray(k,k+3);
   // The lit core is part of the glyph even when its warm white matches the sheet.
   const x=i%w,y=Math.floor(i/w),dx=Math.abs(x-18);
   const core=(mark==='light'&&dx+Math.abs(y-18)<=7)
     ||(mark==='fire'&&Math.abs(x-19)+Math.abs(y-22)<=9);
   if(mark&&(x<1||y<1||x>=w-1||y>=h-1))continue;
   if(!core&&r>177&&g>146&&b>115&&r>=g&&g>b&&r-g<41&&g-b<75)continue;
   tile.writeUInt32LE(ref.data.readUInt32LE(k),i*4);
  }
  if(mark){
   // The line art is already antialiased against parchment. Remove the tan
   // exterior fringe without flattening the soft colours inside the icon.
   const src=Buffer.from(tile);
   for(let i=0;i<w*h;i++){
    const p=i*4;
    if(!src[p+3])continue;
    const r=src[p],g=src[p+1],b=src[p+2];
    let adjacent=0;
    for(const d of [-w-1,-w,-w+1,-1,1,w-1,w,w+1])if(src[(i+d)*4+3])adjacent++;
    if(!adjacent||(adjacent<=5&&r>104&&r>=g&&g>b&&r-g<39&&g-b<69))tile.writeUInt32LE(0,p);
   }
  }
  return sharp(tile,{raw:{width:w,height:h,channels:4}});
 }
 await save('sprig',crop(422,17,62,47));
 for(const [key,x,y] of [['water',101,326],['ice',149,326],['lightning',198,326],['void',374,326],['light',423,326],['fire',664,326],['air',1151,326],['earth',1091,326]])await save('mark-'+key,crop(x-18,y-18,36,36,key));
 console.log(process.argv.includes('--marks')?'8 elemental marks':'20 objects, 6 surfaces, 8 marks, sprig and paper');
}
if(process.argv[1]===fileURLToPath(import.meta.url))await landscape(process.argv.includes('--check'));
