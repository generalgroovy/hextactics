import {dist,key,same,type Beat,type Element} from '../../lib/forge/model.ts';
import {clamp,ease,type Geometry,type Point,type Time} from './projection.ts';
import {radiance} from './spell-pixels.ts';
import {surgeDelay} from './volley.ts';

type Brush=CanvasRenderingContext2D;
const ink='#071827',snow='#ebffff';

// A bright four-point glint replaces the normal gold range dot. Keep it
// off centre so a fighter, terrain glyph or charge counter stays visible.
export function matchSpark(c:Brush,p:Point,pulse:number){
 const x=p.x-31,y=p.y-12;
 c.save();
 c.translate(x,y);
 const r=8+pulse;
 c.beginPath();
 for(let i=0;i<4;i++){
  c.lineTo(0,-r);c.lineTo(2.5,-2.5);c.rotate(Math.PI/2);
 }
 c.closePath();
 c.lineWidth=3.5;c.strokeStyle=ink;c.stroke();c.fillStyle='#ffdc70';c.fill();
 c.fillStyle=snow;c.fillRect(-2,-2,4,4);
 c.restore();
}

// Centred, upright pixel stamps are used where direction doesn't matter.
// The two moving forces instead point along their real projected ray.
const glyphs={
 water:['...+...','.+.+.+.','..#.#..','++###++','..#.#..','.+.+.+.','...+...'],
 fire:['...+...','..++...','..+#.+.','.+##.++','++###++','+#####.','.+++++.'],
 earth:['++.+.++','##.#.##','+++++++','##+##+#','+++++++','#+##+##','+++++++'],
 light:['..+++..','..+#+..','+++#+++','+#####+','+++#+++','..+#+..','..+++..']
} as const;
// Compile a seven-pixel design to one tiny stamp per element. A Halo on
// a crowded board should not repaint each source pixel on every frame.
const stamps=new Map<Element,HTMLCanvasElement>();
function glyph(e:keyof typeof glyphs,hue:string){
 const cached=stamps.get(e);
 if(cached)return cached;
 const image=document.createElement('canvas');
 image.width=image.height=18;
 const c=image.getContext('2d')!,bitmap=glyphs[e];
 for(const outline of [true,false]){
  const pad=outline?2:0;
  for(let j=0;j<7;j++)for(let i=0;i<7;i++){
   const v=bitmap[j][i];if(v==='.')continue;
   c.fillStyle=outline?ink:v==='#'?snow:hue;
   c.fillRect(i*2+2-pad,j*2+2-pad,2+2*pad,2+2*pad);
  }
 }
 stamps.set(e,image);
 return image;
}
function stamp(c:Brush,e:Element,x:number,y:number,angle:number,hue:string){
 c.save();c.translate(x,y);
 if(e==='air'||e==='dark'){
  c.rotate(angle);c.beginPath();
  for(const d of [-3,4]){
   c.moveTo(d-4,-6);c.lineTo(d+2,0);c.lineTo(d-4,6);
  }
  c.lineWidth=6;c.strokeStyle=ink;c.stroke();
  c.lineWidth=3;c.strokeStyle=hue;c.stroke();
 }else c.drawImage(glyph(e,hue),-9,-9);
 c.restore();
}

function particles(c:Brush,e:Element,x:number,y:number,angle:number,t:number,hue:string){
 const k=ease(t),life=Math.sin(Math.PI*t);
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,life*2);
 // Stone slabs rise and settle. Wind skims the ground, fire spits
 // cinders, ice grows facets, light lifts and darkness spirals inward.
 if(e==='earth'){
  for(let i=0;i<3;i++){
   const h=ease(clamp((t-i*.07)*3))*(i===1?27:18);
   const dx=i*14-21,dy=11-h;
   c.fillStyle=ink;c.fillRect(dx-1,dy-1,16,h+3);
   c.fillStyle='#99542d';c.fillRect(dx,dy,13,h);
   c.fillStyle=hue;c.fillRect(dx,dy,13,4);c.fillRect(dx,dy,3,h*.75);
   c.fillStyle='#fff4bc';c.fillRect(dx,dy,9,2);
  }
 }else if(e==='air'){
  c.rotate(angle);
  for(const i of [-1,0,1]){
   const dx=(k-.5)*53-Math.abs(i)*6;
   c.fillStyle=hue;c.fillRect(dx-16,i*11-1,21,3);
   c.fillStyle=snow;c.fillRect(dx-5,i*11-1,10,2);
  }
 }else{
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,r=i%2?25:32;
   let dx=0,dy=0,w=3,h=3;
   if(e==='fire'){
    dx=Math.cos(a)*r*(.3+k*.68)+Math.sin(a+t*7)*4;
    dy=11-Math.sin(a)*8-k*(i%2?25:38);h=5;
   }else if(e==='water'){
    dx=Math.cos(a)*r*k;dy=Math.sin(a)*r*k;
    w=Math.abs(Math.cos(a))*4+2;h=Math.abs(Math.sin(a))*4+2;
   }else if(e==='light'){
    dx=Math.cos(a)*r;dy=8+Math.sin(a)*14-k*26;
    c.fillStyle=hue;c.fillRect(dx-4,dy,11,3);c.fillRect(dx,dy-4,3,11);
   }else{
    dx=Math.cos(a+k*2)*r*(1-k);
    dy=Math.sin(a+k*2)*r*(1-k);
    c.fillStyle=hue;c.fillRect(dx-2,dy-2,7,7);
   }
   c.fillStyle=i%2===0||e==='light'||e==='dark'?snow:hue;
   c.fillRect(dx,dy,w,h);
  }
 }
 c.restore();
}

// Each footprint comes from a surviving game event, including bends and
// clipped edges. Never infer cells from the spell radius or hidden orders.
export function surgeArt(c:Brush,g:Geometry,e:Beat,cast:Beat|undefined,focus:boolean,now:number,time?:Time){
 const element=e.elements?.[0];
 if(!e.area?.length||!element||time&&time.phase!=='impact')return;
 const hue=radiance(element),centre=g.place(e.to);
 const source=g.place(cast?.via??cast?.from??e.to);
 for(const h of e.area){
  if(!g.cells.has(key(h)))continue;
  // The contour describes every affected tile. On a large radial effect
  // keep only six spokes, instead of stamping 19 crosses over the units.
  if((element==='light'||element==='dark')&&e.area.length>6){
   const q=h.q-e.to.q,r=h.r-e.to.r;
   if(dist(h,e.to)!==2||q*r*(q+r)!==0)continue;
  }
  const tile=g.place(h),anchor=same(h,e.to)?source:tile;
  const dir=Math.atan2(centre.y-anchor.y,centre.x-anchor.x);
  if(!time){
   if(!focus)continue;
   stamp(c,element,tile.x-21,tile.y+17,dir,hue);
  }else{
   const ms=time.offset-surgeDelay(e,h);
   if(ms<0||ms>525)continue;
   const t=ms/525;
   if(!now){
    stamp(c,element,tile.x-21,tile.y+17,dir,hue);
    continue;
   }
   particles(c,element,tile.x,tile.y,dir,t,hue);
   if(element==='earth')continue;
   // Sweep the glint within this cell. A gap or a cliff in the effect
   // remains a gap. Do not join remote cells with a new projectile.
   const shift=(ease(t)-.5)*(element==='light'?19:element==='water'||element==='fire'?-39:39);
   const a=element==='light'?-Math.PI/2:dir;
   c.save();c.globalAlpha*=1-ease(clamp((t-.52)/.48));
   stamp(c,element,tile.x+Math.cos(a)*shift,tile.y+Math.sin(a)*shift,dir,hue);
   c.restore();
  }
 }
}
