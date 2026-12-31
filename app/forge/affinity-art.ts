import type {Element} from '../../lib/forge/model.ts';

// Draw on a fixed pixel grid. The upper face is a foreshortened board hex.
// Each slice has a material, a lit edge and its own mark on the front facet.
type Brush=CanvasRenderingContext2D;
export const inks:Record<Element,string[]>={
 water:['#081e3b','#103962','#17588a','#278abe','#52cbf6','#bdfaff'],
 fire: ['#321626','#60212a','#94332a','#ca4524','#ff8637','#ffdf84'],
 earth:['#281d27','#49312c','#785039','#996441','#dca66a','#ffe2a3'],
 air:  ['#072b30','#115048','#22745b','#58a366','#a5df70','#e3ffb3'],
 light:['#352139','#653a2d','#996127','#c48b37','#ffcf4b','#fff7bf'],
 dark: ['#191030','#301950','#50278a','#8046bd','#c384ff','#f4cfff']
};
const seals:Record<Element,string[]>={
 water:['....#....','...###...','...###...','..#####..','.#######.','.#.#####.','.##..###.','..#####..','...###...'],
 fire: ['.....#...','..#..##..','..#####..','.######.#','.###.####','###...##.','.##..###.','..#..##..','...##....'],
 earth:['....#....','...###...','..##.##..','..#..##..','.##...##.','.##...##.','##.....##','#########'],
 air:  ['..###....','.#...#...','....##...','####....#','.......##','########.','....##...','.....#...','...##....'],
 light:['....#....','....#....','...###...','..##.##..','###...###','..##.##..','...###...','....#....','....#....'],
 dark: ['...####..','..###....','.###.....','.###...#.','.###..###','.###...#.','.####....','..#####.#','...#####.']
};
export function sliceAt(x:number,count:number){
 return Math.max(0,Math.min(count-1,Math.floor((x-4)*count/192)));
}
function noise(x:number,y:number){
 let k=Math.imul(x+151,1597334677)^Math.imul(y+49,3812015801);
 k=Math.imul(k^(k>>>13),0x45d9f3b);
 return (k^(k>>>16))>>>0;
}
function surface(e:Element,x:number,y:number){
 const n=noise(x,y);
 switch(e){
  case 'water':{
   const wave=(x+Math.round(Math.sin(y*5)*17))%37;
   return y%4===0&&wave<12?wave<4?4:3:y%4===1&&wave<15?1:n%49===0?3:2;
  }
  case 'fire':{
   const joint=Math.abs((y+Math.floor(x*.4)+Math.floor(Math.sin(x*.45)*2))%18-10);
   const vein=(x+Math.round(3*Math.sin(y*.34+x*.12)+y*.55))%24;
   if(joint===0&&vein<12)return vein<4?4:3;
   return vein===0?4:vein<3||vein>22?3:vein<6||vein>=20||joint<=1?2:1;
  }
  case 'earth':{
   const row=y%6,brick=(x+Math.floor(y/6)*9)%17;
   return !brick||!row?1:row===1||brick===1?3:n%30===0?1:2;
  }
  case 'air':{
   const leaf=(x+3*y)%43;
   return y%6===1&&leaf<12?4:y%6===2&&leaf<20?3:leaf<14?1:2;
  }
  case 'light':{
   const d=(x+2*y)%18,a=(x-2*y+200)%18;
   return d===0||a===0?3:d<a?2:1;
  }
  case 'dark':return n%53===1?4:n%19===1?3:1+Number(Math.sin(.21*x-.4*y)>0);
 }
}
// Static artwork is rasterised once per selection. No noise changes between frames.
export function carve(c:Brush,elements:Element[],small=false){
 const count=elements.length;
 // Copy the opaque stone in a single upload. Keep ordinary compositing
 // for the two translucent shadows and the small facet symbols.
 const buffer=!small&&c.createImageData?.(200,88);
 const pixels=buffer?new Uint32Array(buffer.data.buffer):undefined;
 const palette=new Map<string,number>();
 let uploaded=false;
 const rect=(x:number,y:number,w:number,h:number,ink:string)=>{
  if(!pixels||uploaded){c.fillStyle=ink;c.fillRect(x,y,w,h);return}
  let rgba=palette.get(ink);
  if(rgba===undefined){
   const rgb=parseInt(ink.slice(1),16);
   rgba=0xff000000|((rgb&255)<<16)|(rgb&65280)|(rgb>>16);
   palette.set(ink,rgba);
  }
  for(let i=0;i<h;i++)pixels[(y+i)*200+x]=rgba;
 };
 const outline='#041321';
 const w=small?64:200;
 c.clearRect(0,0,w,small?24:88);
 for(let x=small?1:4;x<(small?63:196);x++){
  const i=sliceAt(x*200/w,count),e=elements[i],p=inks[e];
  if(small){
   const a=Math.floor(Math.abs(x-31.5)*.188),f=17-a;
   rect(x,a,1,23-2*a,outline);
   rect(x,a+1,1,f-a-1,p[2]);
   rect(x,a+1,1,1,p[4]);
   rect(x,f-1,1,2,p[4]);rect(x,f+1,1,3,p[1]);
   continue;
  }
  const d=Math.floor(Math.abs(x-99.5)*.23),back=2+d,front=70-d;
  const brick=(x+(x<100?8:6))%16,shade=noise(Math.floor((x+7)/16),2);
  rect(x,back-1,1,front-back+17,outline);
  rect(x,front+4,1,10,brick===0?outline:brick===1?'#405061':brick<6?'#26384c':'#19283a');
  rect(x,front+5,1,1,p[2]);
  if(shade%3&&brick>2&&brick<12)rect(x,front+7,1,1,'#455369');
  if(brick===5)rect(x,front+10,1,2,p[3]);
  rect(x,front+12,1,2,p[0]);
  rect(x,back+1,1,front-back+2,p[1]);
  rect(x,back+1,1,2,p[4]);
  for(let y=back+4;y<front-4;y++){
   const k=surface(e,x,y);
   rect(x,y,1,1,p[x===4||x===195?4:k]);
  }
  rect(x,front-4,1,1,p[0]);rect(x,front-3,1,2,p[3]);
  rect(x,front-1,1,2,p[4]);rect(x,front+1,1,1,p[5]);rect(x,front+2,1,2,p[2]);
  if(sliceAt(x-1,count)!==i)rect(x,back+1,1,front-back+13,outline);
 }
 if(small)return;
 if(buffer){c.putImageData(buffer,0,0);uploaded=true}
 // Dark contact shadow unifies the materials underneath the champion.
 for(let y=-9;y<=9;y++){
  const v=Math.floor(49*Math.sqrt(1-y*y/81));
  rect(100-v,32+y,2*v,1,'#03122284');
  if(v>17)rect(117-v,32+y,(v-17)*2,1,'#03122275');
 }
 for(const [i,e] of elements.entries()){
  const x=Math.round(4+(i+.5)*192/count),y=68-Math.floor(Math.abs(x-100)*.23),p=inks[e];
  for(let j=-9;j<=9;j++){
   const r=10-Math.round(Math.abs(j)*.68);
   rect(x-r,y+j,r*2+1,1,outline);
   if(Math.abs(j)<9)rect(x-r+1,y+j,r*2-1,1,p[j<0?4:2]);
   if(Math.abs(j)<8)rect(x-r+2,y+j,r*2-3,1,p[0]);
  }
  seals[e].forEach((line,v)=>[...line].forEach((k,u)=>{
   if(k==='#')rect(x+u-4,y+v-4,1,1,p[v<4?5:4]);
  }));
 }
}

const tau=Math.PI*2;
// The idle accents follow the material. Cast light travels outwards from
// the feet on the release cel, staying in the corresponding affinity slice.
export function shimmer(c:Brush,elements:Element[],ms:number,release?:number){
 const n=elements.length;
 c.clearRect(0,0,200,172);
 const glint=(x:number,y:number,w:number,h:number)=>c.fillRect(Math.round(x),Math.round(y),w,h);
 for(const [i,e] of elements.entries()){
  const p=inks[e],left=4+i*192/n,w=192/n;
  const amount=release===undefined?0:Math.max(0,1-Math.abs(release)/(release<0?270:375));
  for(let j=0;j<12;j++){
   const s=noise(i*14+j,e.length),t=(s%101*.01+ms/(2000+s%2300))%1;
   const f=Math.sin(t*Math.PI),x=left+7+s%(w-14);
   const y=114+(s>>10&15),r=Math.sin(t*tau+j);
   c.globalAlpha=f*(.58+.35*amount);c.fillStyle=p[j%2?4:5];
   if(e==='water'){
    if(j%4===0){glint(x+2*r,y-t*19,1,2);continue}
    glint(x+3*r,y,1+Math.round(f*6),1);
   }else if(e==='fire'){
    glint(x+3*r,y-(15+s%34)*t,1+(j%3===0?1:0),2);
   }else if(e==='dark'||e==='light'){
    const a=x+(e==='dark'?5*r:0),b=y-(e==='dark'?1-t:t)*(19+s%27);
    glint(a,b,1,1);
    if(f>.9&&j%2){glint(a-1,b,3,1);glint(a,b-1,1,3)}
   }else if(e==='air'){
    glint(x+t*9-5,y-21*t+r*2,3,1);glint(x+t*9-7,y-21*t+r*2+1,2,1);
   }else{
    glint(x,y-f*(4+s%9),2,2);
   }
  }
  if(release!==undefined&&release>=0&&amount){
   const t=Math.max(0,release/410),origin=left+w/2;
   c.fillStyle=p[5];
   c.globalAlpha=amount*.94;
   for(let j=0;j<11;j++){
    const x=origin+(j-5)*(1+t*w*.08);
    glint(x,134-(i%2)*2-(1-(1-t)**2)*(32+noise(i,j)%41),2,2);
   }
  }
 }
 c.globalAlpha=1;
}
