import type {Geometry,Point} from './projection.ts';
import {corners} from './projection.ts';
import {key,type Tile} from '../../lib/forge/model.ts';
type Ctx=CanvasRenderingContext2D;
type Site=Point&{tile:Tile};
export const offsets=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
function rng(seed:number){
 let state=seed|0;
 return (n:number)=>{
  state=Math.imul(state,1664525)+1013904223|0;
  return (state>>>8)%n;
 };
}
export function outer(g:Geometry,p:Site,i:number){
 const [q,r]=offsets[i];
 return g.cells.get(key({q:p.tile.q+q,r:p.tile.r+r}));
}
// A 2px grid unifies the island rim, little plinths, bridges and skyline.
// The brighter colour always falls on the north-west lip of a material.
export function shore(c:Ctx,g:Geometry,seed:number,theme:number,glow:string){
 const roll=rng(seed),warm=theme===2,forest=theme===4;
 const b=g.bounds;
 c.save();
 const water=warm?'#ff8b38':forest?'#75ba83':theme===6?'#bb89f4':theme===3?'#e1a15e':'#55e1f4';
 for(let i=0;i<5;i++){
  const r=[87,64,43,29,17][i];
  c.fillStyle=[water+'05',water+'08',water+'0b',water+'13','#061427b8'][i];
  c.beginPath();
  for(const p of g.points){
   if(!offsets.some((_,k)=>!outer(g,p,k)))continue;
   const scale=1+r/48;
   for(const [j,h] of corners.entries()){
    const x=p.x+h.x*scale,y=p.y+h.y*scale+p.tile.height*13+13;
    if(j)c.lineTo(x,y);else c.moveTo(x,y);
   }
   c.closePath();
  }
  c.fill();
 }
 // Broken reflection of the sky on water, molten slag, mist or dark forest.
 for(let i=0;i<2300;i++){
  const x=b.left-132+roll(Math.floor(b.w+264)),y=b.top-125+roll(Math.floor(b.h+250));
  const strength=Math.abs(Math.sin(.016*x+Math.sin(y*.025)*.6))**7;
  const w=2+roll(7)*2;
  c.globalAlpha=.08+strength*.35;
  c.fillStyle=i%6===0?glow:i%3===0?water:'#040f23';
  c.fillRect(Math.floor(x),Math.floor(y),w,2);
  if(i%4===0)c.fillRect(Math.floor(x)+w,Math.floor(y)-2,4,2);
 }
 c.restore();
}
export function facets(c:Ctx,p:Site,n:number,theme:number,edge:boolean){
 const roll=rng(n),tile=p.tile.ground;
 const x=Math.floor(p.x),y=Math.floor(p.y);
 const pixel=(dx:number,dy:number,w:number,h:number,col:string)=>{
  c.fillStyle=col;c.fillRect(x+dx,y+dy,w,h);
 };
 if(tile==='stone'||tile==='wall'){
  // Hand-set slabs, with short fractures and lichen instead of a uniform
  // brick texture repeated from the same origin in every hex.
  const hot=theme===2,cold=theme===5||theme===7;
  const light=hot?'#ffb16d':cold?'#aae8ff':'#c6c29d';
  const low=hot?'#271626':'#11253a';
  // Slab joints sit well below the contrast of an actual tile edge.
  // Shift both axes per stone so adjacent caps don't read as a brick grid.
  const stagger=roll(15);
  for(let j=0;j<5;j++){
   const h=24,dy=j*h-50-stagger;
   for(let dx=-50-roll(37);dx<50;){
    const w=35+roll(29);
    pixel(dx,dy,w,h,roll(2)?low+'19':light+'0a');
    pixel(dx,dy,w,2,low+'44');pixel(dx,dy,2,h,low+'48');
    pixel(dx+3,dy+2,roll(w-7)+4,1,light+'36');pixel(dx+2,dy+4,1,roll(8)+3,light+'25');
    if(roll(4)===1){
     let a=dx+5+roll(w-14),b=dy+1;
     for(let k=0;k<4;k++){
      pixel(a,b+1,3,2,light+'26');pixel(a,b,3,2,low+'88');
      a+=roll(2)?2:-2;b+=2;
     }
    }
    for(let k=0;k<3;k++)pixel(dx+3+roll(w-4),dy+4+roll(15),roll(4)+1,1,roll(3)?low+'48':light+'28');
    dx+=w;
   }
  }
  if(hot&&edge&&n%4===0){
   let a=roll(50)-25,b=38;
   for(let i=0;i<12;i++){
    pixel(a-2,b,7,5,'#40162594');pixel(a,b+1,3,2,i<5?'#ffb051':'#f56632aa');
    a+=roll(8)-4;b-=2;
   }
  }
 }
 if(tile==='grass'||tile==='sand'){
  const green=tile==='grass';
  for(let i=0;i<7+(n%5);i++){
   const a=roll(92)-46,b=roll(96)-48;
   if(green){
    const col=theme===6?'#b3a5e5':'#c3ef79';
    pixel(a-4,b,10,2,'#10263345');
    for(let k=0;k<4;k++){
     const h=2+roll(4),l=a+k*2-4;
     pixel(l,b-h,2,h,'#1738356e');pixel(l-1,b-h,2,h*.56,col+'60');
    }
    if(i===2&&n%4===1)pixel(a+1,b-5,3,3,theme===6?'#ecabff':'#ffce60');
   }else{
    const w=3+roll(14);
    pixel(a,b,w,2,'#432a3133');pixel(a+w,b-2,5,2,'#432a312d');
    pixel(a+1,b+2,w,1,'#ffecaa72');
   }
  }
 }
 if(tile==='water'){
  for(let i=0;i<33;i++){
   const a=roll(96)-48,b=roll(96)-48;
   pixel(a,b,3+roll(19),2,i%3===1?'#8ce9ff60':'#1333634d');
   if(i%7===0)pixel(a-3,b+2,7,2,'#aefff7b2');
  }
 }
}
export function border(c:Ctx,g:Geometry,p:Site,theme:number){
 for(let i=0;i<6;i++){
  const next=outer(g,p,i);
  const shore=next?.ground==='water'&&p.tile.ground!=='water'&&p.tile.ground!=='bridge';
  if(next&&!shore)continue;
  const a=corners[i],b=corners[(i+1)%6];
  const stroke=(k:number,col:string,width:number)=>{
   c.strokeStyle=col;c.lineWidth=width;
   c.beginPath();c.moveTo(p.x+a.x*k,p.y+a.y*k);c.lineTo(p.x+b.x*k,p.y+b.y*k);c.stroke();
  };
  if(shore){
   stroke(.995,'#143147',4);stroke(.973,'#f3d9a3',1.8);
   continue;
  }
  stroke(.992,'#0b1725',3.3);
  stroke(.962,theme===2?'#f68e51':theme===6?'#c6a5ff':'#c2d4b8',1.6);
  stroke(.92,'#152c395c',3);
  const n=Math.floor(Math.abs(p.x+13*p.y)+i);
  for(let j=0;j<5;j++){
   if((n+j)%4!==2)continue;
   const k=.12+j*.19;
   const x=Math.floor(p.x+.95*(a.x+k*(b.x-a.x))),y=Math.floor(p.y+.95*(a.y+k*(b.y-a.y)));
   c.fillStyle='#132031';c.fillRect(x-2,y-1,4,4);
   c.fillStyle=theme===2?'#ffc073':'#eff3cb';c.fillRect(x-1,y-1,2,2);
  }
 }
}
