// Rebuild the static roster scenery and the two sizes of affinity stone.
// node --experimental-strip-types scripts/forge-panels.mjs
import sharp from 'sharp';
import {heroes} from '../lib/forge/content.ts';
import {carve} from '../app/forge/affinity-art.ts';
import {rosterArt} from '../app/forge/roster-art.ts';
import {publishAtlas} from './spritegen-output.mjs';

const dir='public/pixel/field/';
async function landscape(){
 const W=548,H=308,horizon=Math.round(H*.67),moon=Math.round(W*.245);
 let seed=812;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'">';
 const rect=(x,y,w,h,c)=>{
  if(Math.floor(w)<=0||Math.floor(h)<=0)return;
  const opacity=c.startsWith('#')&&c.length===9?parseInt(c.slice(7),16)/255:1;
  svg+='<rect x="'+Math.floor(x)+'" y="'+Math.floor(y)+'" width="'+Math.floor(w)+'" height="'+Math.floor(h)+'" fill="'+(opacity<1?c.slice(0,7):c)+'" opacity="'+opacity+'"/>';
 };
 function gradient(id,colors){
  svg+='<defs><linearGradient id="'+id+'" x1="0" x2="0" y1="0" y2="1">'+colors.map(([offset,col])=>'<stop offset="'+offset+'" stop-color="'+col+'"/>').join('')+'</linearGradient></defs>';
 }
 gradient('sky',[[0,'#071b32'],[.333,'#1c4264'],[.667,'#35748e'],[1,'#f1ae72']]);
 gradient('lake',[[0,'#34758a'],[.75,'#0a3344'],[1,'#051b2a']]);
 rect(0,0,W,H,'#061725');
 rect(0,0,W,horizon,'url(#sky)');
 for(let i=0;i<220;i++)rect(rand()*W,rand()*horizon,1,1,rand()<.75?'#a1e9fa70':'#fff5cd');
 const r=Math.floor(Math.min(W*.082,H*.13)),cy=H*.28;
 svg+='<defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="'+moon+'" cy="'+cy+'" r="'+r*2.7+'"><stop stop-color="#ffecb7" stop-opacity=".55"/><stop offset="1" stop-color="#ffedcd" stop-opacity="0"/></radialGradient></defs>';
 rect(0,0,W,H,'url(#glow)');
 for(let y=-r;y<=r;y++){
  const span=Math.round(Math.sqrt(r*r-y*y));
  rect(moon-span,cy+y,span*2,1,y<r/2?'#ffebbf':'#f9dba7');
 }
 for(let i=0;i<40;i++){
  const x=rand()*W,y=H*(.14+.37*rand());
  for(let j=0;j<7;j++)rect(x+rand()*40,y+rand()*6,rand()*31,1+rand()*2,'#90ccda1c');
 }
 function pine(x,y,h,c){
  rect(x,y-h,1,h,c);
  for(let i=0;i<h*.82;i++){
   const w=(i%5*.28+i*.19)*(.6+rand()*.65);
   rect(x-w,y-h+i,1+w*2,1,c);
  }
 }
 ['#33617b','#21465e','#15364b'].forEach((color,i)=>{
  let offset=0;
  for(let x=0;x<W;x++){
   offset=offset*.94+rand()*2-1;
   const y=horizon-H*(.2+.06*Math.sin((x+44*i)*.046)+.078*Math.sin((x+70*i)*.024)-i*.065)+offset;
   rect(x,y,1,horizon-y+1,color);
   if(i===2&&rand()<.32)pine(x,y,3+rand()*9,color);
  }
 });
 const tower=(x,y,h,w)=>{
  const top=y-h;
  rect(x-w,top,w*2,h,'#14283e');rect(x-w,top,2,h,'#37647a');
  rect(x+1,top,w-1,h,'#0e2032');rect(x-w-2,top-3,w*2+4,4,'#102233');
  for(let p=0;p<=w+3;p++)rect(x-p,top-4-(w+3-p)*2,p*2+1,2,'#102337');
  rect(x,top-w*2-18,1,16,'#101d2d');rect(x+1,top-w*2-17,8,3,'#ec824a');
  for(let i=4;i<h-4;i+=10)for(let k=-w+3;k<w-1;k+=4)
   rect(x+k,top+i,1,3,rand()>.42?'#ffc069':'#34556b');
 };
 const citadel=moon+Math.round(r*.79);
 tower(citadel-15,horizon,Math.round(H*.12),6);
 tower(citadel,horizon,Math.round(H*.24),8);
 tower(citadel+12,horizon,Math.round(H*.16),5);
 for(let x=-42;x<50;x++){
  const h=(46-Math.abs(x))*.56+rand()*5;
  rect(citadel+x,horizon-h,1,h+1,'#112737');
  if(rand()<.25)pine(citadel+x,horizon-h+1,rand()*12,'#112737');
 }
 rect(0,horizon,W,H-horizon,'url(#lake)');
 for(let i=0;i<1400;i++){
  const x=rand()*W,y=rand()*(H-horizon);
  rect(x,horizon+y,1+rand()*12,1,Math.abs(moon-x)<r*.7+rand()*12?'#edb37248':'#9ce5df1e');
 }
 for(let i=0;i<2;i++)for(let x=0;x<W;x++){
  const h=(Math.abs(x-moon)/W-.09)*H*(.86+i*.4)+Math.sin(x*.043)*4-i*37;
  const c=i?'#061625':'#092739';
  if(h>0){rect(x,horizon+22-h,1,h+3,c);if(rand()<.27)pine(x,horizon+20-h,4+rand()*(i?39:19),c)}
 }
 for(let x=0;x<W;x++){
  const y=H*.87+Math.sin(x*.05)*5+rand()*3;
  rect(x,y,1,H-y+2,'#061725');
  if(rand()<.35)pine(x,y+7,rand()*22,'#061725');
 }
 await sharp(Buffer.from(svg+'</svg>')).webp({lossless:true,effort:5}).toFile(dir+'valley.webp');
}

async function plinths(small){
 const {ids,cols,rows}=rosterArt;
 const w=small?64:200,h=small?24:88,width=cols*w,height=rows*h;
 const pixels=Buffer.alloc(width*height*4);
 for(const [index,id] of ids.entries()){
  const dx=index%cols*w,dy=Math.floor(index/cols)*h;
  // The frame starts transparent. Only the two contact shadows blend.
  carve({clearRect(){},fillRect(x,y,sx,sy){
   const col=parseInt(this.fillStyle.slice(1,7),16),alpha=this.fillStyle.length===9?parseInt(this.fillStyle.slice(7),16)/255:1;
   for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){
    const at=((dy+y+j)*width+dx+x+i)*4;
    for(let k=0;k<3;k++)pixels[at+k]=Math.round((col>>>(16-8*k)&255)*alpha+pixels[at+k]*(1-alpha));
    pixels[at+3]=255;
   }
  }},heroes[id].elements,small);
 }
 await publishAtlas(dir+(small?'steps':'plinths')+'.webp',sharp(pixels,{raw:{width,height,channels:4}}),6,process.argv.includes('--check'));
}

if(!process.argv.includes('--plinths')&&!process.argv.includes('--check'))await landscape();
for(const small of [true,false])await plinths(small);
