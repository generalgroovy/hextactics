import {collect,ready,entrance,strip as atlas} from './stage-art.ts';
import {border,facets,outer,shore} from './province-art.ts';
import {emblem,spray,radiance,readySpell} from './spell-pixels.ts';
import {health,ribbon} from './field-hud.ts';
import {actor} from './field-actors.ts';
import {geometry} from './projection.ts';
import {drawWeaponIcon} from './weapon-paint.ts';
import {weapons} from '../../lib/forge/weapons';
import type {BoardProps} from './Board';
import {type Battle,type Tile,type Hex,type Fighter,type Element,type Beat,type Order,key,same} from '../../lib/forge/model.ts';
import {clamp,corners,ease,flight,flightPoint,lerp,lift,stride,windup,type Point,type Camera,type Geometry,type Time,type Viewport} from './projection.ts';
import {turnRow,hexFacing,routePose} from '../../lib/turn-animation.ts';
import {actorClock,routeGait} from '../../lib/actor-clock.ts';
import {stature} from '../../lib/forge/appearance.ts';
import type {FrameAction} from '../../lib/character-animation.ts';
import {runes} from '../../lib/forge/forms.ts';
import {ventDamage} from '../../lib/forge/terrain.ts';
import {heroes,spells} from '../../lib/forge/content.ts';
import {carve} from './affinity-art.ts';
import {reaction,fieldRules} from '../../lib/forge/reactions.ts';

type Brush=CanvasRenderingContext2D;
type Dot=Point&{tile:Tile};
type Book=ReturnType<typeof collect>['art'];
type Palette={land:number;grass:string;stone:string;edge:string;deep:string;water:string;glow:string};
const province:Record<string,Palette>={
 tide:{land:0,grass:'#4d915a',stone:'#647d88',edge:'#28616a',deep:'#062d4d',water:'#116396',glow:'#69ffe8'},
 kiln:{land:2,grass:'#9e5947',stone:'#76504a',edge:'#7d3928',deep:'#301728',water:'#166589',glow:'#ffac57'},
 grove:{land:4,grass:'#46804b',stone:'#5c7560',edge:'#315440',deep:'#082233',water:'#117182',glow:'#a7f680'},
 spire:{land:5,grass:'#60818c',stone:'#8493a3',edge:'#4c546e',deep:'#1e2b50',water:'#267491',glow:'#f5cafb'},
 crag:{land:3,grass:'#887341',stone:'#797269',edge:'#604939',deep:'#22212d',water:'#36707e',glow:'#ffe897'},
 dusk:{land:6,grass:'#4f537d',stone:'#625379',edge:'#3a3554',deep:'#201733',water:'#255273',glow:'#d9a1f8'},
 sun:{land:7,grass:'#799549',stone:'#a08a6b',edge:'#765b40',deep:'#2b3130',water:'#1c8484',glow:'#ffe68b'},
 crown:{land:7,grass:'#58795e',stone:'#586585',edge:'#515453',deep:'#15233d',water:'#296981',glow:'#fff7a4'},
};
const ink='#081924',own='#6cf8ed',ally='#83b9ff',foe='#ff7166',gold='#ffd774';
const colours:Record<Element,string>={fire:'#ff7851',water:'#63ceff',earth:'#e5af62',air:'#b5eb76',light:'#ffe481',dark:'#c699ff'};
const team=(u:Fighter,p:BoardProps)=>u.seat<0?foe:u.seat===p.seat?own:ally;
const row:Element[]=['fire','water','air','earth','light','dark'];
const TAU=Math.PI*2;
const texture='/pixel/environment/wellspring-surfaces-pixel-v17.webp',props='/pixel/environment/wellspring-props.png';
const impact='/art/hex-impact.png';
const groundArt=(p:Palette,i:number)=>'/pixel/lands/'+(p.land*3+i)+'.webp';
function hash(s:string){
 let h=2166136261;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 return h>>>0;
}
type Mark={t:string;at:Point;fill:string;priority:number};
type Scene={loaded:Promise<void>;g:Geometry;pal:Palette;art:Book;ground?:HTMLCanvasElement;under?:HTMLCanvasElement;fade?:number;bits:number;stamp:number;timers:Map<string,ReturnType<typeof actorClock>>;marks:Mark[];surfaces:string};
export function scene(b:Battle,g:Geometry,refresh:()=>void,previous?:Scene):Scene{
 const pal=province[b.theme]??province.grove;
 const staticUrls=[texture,props,...[0,1,2].map(n=>groundArt(pal,n))];
 const actorUrls=b.units.map(u=>atlas(u.creature??u.hero));
 const {art:land,loaded:materials}=collect(staticUrls,refresh);
 const {art,loaded:actors}=collect([entrance,impact,...actorUrls],refresh);
 for(const [k,v] of land)art.set(k,v);
 const surfaces=b.seed+'|'+b.title+'|'+b.theme+g.points.map(t=>t.x+' '+t.y+t.tile.ground+t.tile.height).join('/');
 const keep=surfaces===previous?.surfaces;
 const ground=keep&&previous.stamp===2?previous.ground:lands.get(surfaces);
 const s:Scene={g,pal,art,bits:hash(b.seed+b.title),stamp:ground?2:0,timers:previous?.timers??new Map(),
  marks:[],surfaces,ground,loaded:Promise.resolve()};
 const prepared=ground?undefined:materials.then(async()=>{
  let bake=working.get(surfaces);
  if(!bake){
   bake=bakeInSlices(s);
   working.set(surfaces,bake);
   void bake.then(()=>working.delete(surfaces),()=>working.delete(surfaces));
  }
  const finished=await bake;
  s.under=s.ground;
  s.ground=finished;s.stamp=2;refresh();
 });
 s.loaded=Promise.all([prepared,actors]).then(()=>{});
 return s;
}
const lands=new Map<string,HTMLCanvasElement>();
// Warm a single selected room. Terrain is fixed regardless of attendance.
// No draft, order, AI decision or combat state is cached here.
export function prepareRoom(b:Battle){
 const spellsToWarm=[...new Set(b.units.flatMap(u=>u.spells.map(k=>spells[k]?.element).filter(Boolean)))];
 const next=()=>{const el=spellsToWarm.pop();if(el){readySpell(el);window.setTimeout(next,16)}};
 window.setTimeout(next,0);
 return scene(b,geometry(b),()=>{}).loaded;
}
const working=new Map<string,Promise<HTMLCanvasElement>>();
function bakeInSlices(s:Scene){
 const prior=lands.get(s.surfaces);
 if(prior)return Promise.resolve(prior);
 const job=buildLand(s);
 return new Promise<HTMLCanvasElement>((resolve,reject)=>{
  function slice(){
   const until=performance.now()+3;
   try{
    do{
     const step=job.next();
     if(step.done){resolve(step.value);return}
    }while(performance.now()<until);
    window.setTimeout(slice,0);
   }catch(e){reject(e)}
  }
  slice();
 });
}
function polygon(c:Brush,p:Point,scale=1){
 c.beginPath();for(const d of corners)c.lineTo(p.x+d.x*scale,p.y+d.y*scale);c.closePath();
}
function polyline(c:Brush,arr:Point[],colour:string,width:number){
 c.beginPath();for(const a of arr)c.lineTo(a.x,a.y);
 c.strokeStyle=colour;c.lineWidth=width;c.stroke();
}
function dot(c:Brush,p:Point,r:number,colour:string,edge?:string){
 c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.fillStyle=colour;c.fill();
 if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke()}
}
function plate(c:Brush,p:Point,color:string,w=1){
 polygon(c,p,w);c.fillStyle=color;c.fill();
}
function rim(c:Brush,p:Point,color:string,width=2,s=.96){
 polygon(c,p,s);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function shadow(c:Brush,p:Point,w:number,h:number,fill:string){
 c.beginPath();c.ellipse(p.x,p.y,w,h,0,0,TAU);c.fillStyle=fill;c.fill();
}
// Fading a newly constructed gradient on the impact frame caused a long
// first-use stall in WebView2. Keep the falloff fixed and scale the light.
const lights=new Map<string,HTMLCanvasElement>();
function glow(c:Brush,p:Point,r:number,color:string,power='75'){
 let light=lights.get(color);
 if(!light){
  light=document.createElement('canvas');light.width=light.height=96;
  const mask=light.getContext('2d',{willReadFrequently:true})!;
  const f=mask.createRadialGradient(48,48,0,48,48,48);
  f.addColorStop(0,color);f.addColorStop(1,color+'00');
  mask.fillStyle=f;mask.fillRect(0,0,96,96);
  lights.set(color,light);
 }
 c.save();c.globalAlpha*=parseInt(power,16)/255;c.imageSmoothingEnabled=true;
 c.drawImage(light,p.x-r,p.y-r,2*r,2*r);c.restore();
}
function surfaceColor(t:Tile,p:Palette){
 switch(t.ground){
  case 'water':return p.water;
  case 'wall':return '#4f5152';
  case 'tree':return '#345136';
  case 'ice':return '#6fb8cd';
  case 'sand':return p.land===0?'#b68454':'#a0734d';
  case 'bridge':return '#92613d';
  case 'stone':case 'crystal':return p.stone;
  default:return p.grass;
 }
}
function surfaceIndex(t:Tile,p:Palette,n:number){
 switch(t.ground){
  case 'wall':return 14;case 'stone':return p.land===2?15:2;case 'tree':return 5;
  case 'sand':return 6;case 'water':return 8;case 'ice':return 9;case 'bridge':return 12;case 'crystal':return 3;
  default:return p.land===2||p.land===3?7:n%4?4:5;
 }
}
function cliffs(c:Brush,s:Scene,p:Dot){
 const t=p.tile,base=13+lift*t.height;
 plate(c,{x:p.x,y:p.y+base+4},'#0a1623',1.012);
 const rock=ready(s.art,texture);
 for(let i=1;i<=3;i++){
  const a=corners[i],b=corners[i+1];
  c.save();
  c.beginPath();c.moveTo(p.x+a.x,p.y+a.y);c.lineTo(p.x+b.x,p.y+b.y);
  c.lineTo(p.x+b.x,p.y+b.y+base);c.lineTo(p.x+a.x,p.y+a.y+base);c.closePath();
  c.fillStyle=s.pal.edge;c.fill();
  c.clip();
  if(rock){c.globalAlpha=.5;c.drawImage(rock,256,384,128,128,p.x-48,p.y+6,96,96)}
  c.globalAlpha=1;c.fillStyle=i===3?'#04162544':'#0416258a';
  c.fillRect(p.x-49,p.y,98,94);c.restore();
  polyline(c,[{x:p.x+a.x,y:p.y+a.y+2},{x:p.x+b.x,y:p.y+b.y+2}],t.height?'#eec78d':'#92ac805e',2.4);
 }
}
function cap(c:Brush,s:Scene,p:Dot){
 const t=p.tile,pal=s.pal,n=hash(key(t)+s.bits);
 c.save();polygon(c,p,1.008);c.fillStyle=surfaceColor(t,pal);c.fill();c.clip();
 const tex=ready(s.art,texture);
 if(tex){
  const k=surfaceIndex(t,pal,n);
  c.save();c.translate(p.x,p.y);
  if(k!==12)c.scale(n%2?-1:1,n%3?-1:1);
  c.globalAlpha=k===12?.92:k===8?.44:t.ground==='stone'?.12:t.ground==='grass'?.2:.31;
  const side=k===12?128:100+n%26,off=128-side;
  c.drawImage(tex,k%4*128+off,Math.floor(k/4)*128+(n%2?off:0),side,side,-51,-51,102,102);
  c.restore();
 }
 const fringe=[0,1,2,3,4,5].some(i=>!outer(s.g,p,i));
 facets(c,p,n,pal.land,fringe);
 const light=c.createLinearGradient(p.x-15,p.y-48,p.x+15,p.y+48);
 light.addColorStop(0,t.height?'#fffbd663':'#f6ead81c');
 light.addColorStop(.52,t.height?'#ffdead17':'#d7f0bc04');light.addColorStop(1,'#06193156');
 c.fillStyle=light;c.fillRect(p.x-50,p.y-50,100,100);
 if(t.ground==='ice'){
  c.fillStyle='#a1edff35';c.fillRect(p.x-48,p.y-50,96,100);
  const x=p.x+(n%22-11),y=p.y+((n>>7&15)-7);
  for(let i=-1;i<=1;i++)polyline(c,[{x:x-54+i*13,y:y+65},{x:x+52+i*13,y:y-67}],i?'#ddfbff5e':'#cfffff6c',i?3:12);
  for(let j=0;j<3;j++){
   const a=(n%59+j*2.35),dx=Math.sin(a),dy=Math.cos(a);
   polyline(c,[{x:x+53*dx,y:y+48*dy},{x:x+29*dx+5,y:y+23*dy},{x:x+22*dx-4,y:y+21*dy},{x:x+13*dx,y:y+12*dy}],'#296e9880',1.4);
  }
  rim(c,p,'#c7fcff99',2,.96);
 }
 if(t.ground==='bridge'){
  for(const a of [-1,1])for(let i=0;i<5;i++){
   c.fillStyle='#402e26';c.fillRect(p.x-48+i*23,p.y+a*23,22,6);
   c.fillStyle='#e3b57f';c.fillRect(p.x-47+i*23,p.y+a*23,20,2);
  }
 }
 c.restore();
 rim(c,p,'#0b182c88',1.4,1);
 rim(c,p,'#f1f8d739',1,.98);
 border(c,s.g,p,pal.land);
 if(t.height){
  // Highlight only exposed ledges; a high plateau remains a single shape.
  const neighbors=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
  neighbors.forEach(([q,r],i)=>{
   const other=s.g.cells.get(key({q:t.q+q,r:t.r+r}));
   if(other&&other.height>=t.height)return;
   const ends=[corners[i],corners[(i+1)%6]].map(d=>({x:p.x+d.x,y:p.y+d.y}));
   polyline(c,ends,'#3b3426',3.4);polyline(c,ends,'#ffdea2',1.8);
  });
 }
}
function dressing(c:Brush,s:Scene,p:Dot){
 const land=s.pal,n=hash(key(p.tile)+s.bits),t=p.tile;
 if(t.ground==='wall'||t.ground==='tree'){
  shadow(c,{x:p.x+3,y:p.y+16},42,22,'#061b27a8');
  const src=ready(s.art,groundArt(land,t.ground==='wall'?0:1));
  if(src){
   if(land.land===2)glow(c,p,64,'#ff7629','bb');
   c.save();c.imageSmoothingEnabled=true;c.drawImage(src,p.x-48,p.y-57,96,96);c.restore();
  }
  else {plate(c,p,'#223b36',.75);rim(c,p,'#d2bf92',2,.76)}
 }else if(t.ground==='crystal'){
  shadow(c,{x:p.x,y:p.y+12},23,10,'#09223e6e');
  glow(c,p,39,'#87ecff');
  for(const i of [-1,0,1]){
   const x=p.x+i*12,y=p.y+(i===0?-10:3);
   c.beginPath();c.moveTo(x,y-20);c.lineTo(x+8,y-7);c.lineTo(x,y+17);c.lineTo(x-8,y-7);c.closePath();
   c.fillStyle=i?'#7089ce':'#a0f4ff';c.fill();c.lineWidth=2;c.strokeStyle='#213352';c.stroke();
   polyline(c,[{x,y:y-14},{x:x-4,y:y-6},{x,y:y+8}],'#f4fcff',2.5);
  }
 }else if((t.ground==='stone'||t.ground==='grass'||t.ground==='sand')&&n%3===0){
  const src=ready(s.art,props),i=n%7>3?2:3;
  if(src){
   const size=19+n%12,dx=n%7>2?15:-40,dy=n%11>3?25-size:-size;
   c.save();c.globalAlpha=.57;c.drawImage(src,i*128,0,128,128,p.x+dx,p.y+dy,size,size);c.restore();
  }
 }
}
const pad=156;
function landscape(s:Scene){
 if(s.ground)return s.ground;
 const b=s.g.bounds;
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil((b.w+2*pad)*.5);canvas.height=Math.ceil((b.h+2*pad)*.5);
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})!;
 c.scale(.5,.5);
 c.fillStyle='#081824';c.fillRect(0,0,canvas.width*2,canvas.height*2);
 c.translate(pad-b.left,pad-b.top);
 for(const p of s.g.points){
  plate(c,p,surfaceColor(p.tile,s.pal),.99);
  if(p.tile.ground==='tree'||p.tile.ground==='wall')dressing(c,s,p);
 }
 return s.ground=canvas;
}
function* buildLand(s:Scene){
 const b=s.g.bounds;
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil(b.w+2*pad);canvas.height=Math.ceil(b.h+2*pad);
 const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})!;
 yield;
 // A canvas can defer its entire command stream until the first blit.
 // Flush small batches inside the job so the board doesn't pay at once.
 const flush=()=>c.getImageData(0,0,1,1);
 c.imageSmoothingEnabled=false;c.translate(pad-b.left,pad-b.top);
 // Continue the province into the unplayable border. Avoid a second hex
 // lattice there so only genuinely accessible ground carries tile seams.
 const base=c.createRadialGradient(b.x,b.y,40,b.x,b.y,Math.max(b.w,b.h)*.69);
 base.addColorStop(0,s.pal.edge);base.addColorStop(.7,s.pal.deep);base.addColorStop(1,'#081824');
 c.fillStyle=base;c.fillRect(b.left-pad,b.top-pad,b.w+pad*2,b.h+pad*2);
 flush();yield;
 const edge=ready(s.art,texture),rock=ready(s.art,groundArt(s.pal,2)),tree=ready(s.art,groundArt(s.pal,1));
 if(edge){
  c.globalAlpha=.1;
  for(let y=b.top-pad;y<b.bottom+pad;y+=128)for(let x=b.left-pad;x<b.right+pad;x+=128)c.drawImage(edge,0,256,128,128,x,y,128,128);
  c.globalAlpha=1;
 }
 flush();yield;
 shore(c,s.g,s.bits,s.pal.land,s.pal.glow);
 flush();yield;
 const keys=new Set<string>();
 for(const p of s.g.points)for(const d of [{q:1,r:0},{q:0,r:1},{q:-1,r:1},{q:-1,r:0},{q:0,r:-1},{q:1,r:-1}]){
  const q={q:d.q+p.tile.q,r:d.r+p.tile.r};
  const k=key(q);if(keys.has(k)||s.g.cells.has(k))continue;keys.add(k);
  const a=s.g.place(q),n=hash(s.bits+k);
  if(rock&&tree&&n%7<4){
   // A few uneven clusters suggest the province beyond the play area.
   // Keep the high-contrast architecture inside the interactive region.
   const size=68+n%52,x=a.x+(n%26)-13,y=a.y+(n>>11&31)-12;
   shadow(c,{x,y:y+size*.26},size*.53,size*.18,'#04122252');
   c.globalAlpha=.52;c.drawImage(n%5===0?rock:tree,x-size/2,y-size/2,size,size);
   c.globalAlpha=1;
  }
 }
 // Fade the texture before the offscreen cache boundary.
 const side=(a:Point,z:Point)=>{
  const grad=c.createLinearGradient(a.x,a.y,z.x,z.y);grad.addColorStop(0,'#081824');grad.addColorStop(1,'#08182400');
  c.fillStyle=grad;
  if(a.x!==z.x)c.fillRect(Math.min(a.x,z.x),b.top-pad,pad,b.h+pad*2);
  else c.fillRect(b.left-pad,Math.min(a.y,z.y),b.w+pad*2,pad);
 };
 for(const x of [b.left-pad,b.right+pad])side({x,y:0},{x:x+(x<b.x?pad:-pad),y:0});
 for(const y of [b.top-pad,b.bottom+pad])side({x:0,y},{x:0,y:y+(y<b.y?pad:-pad)});
 flush();yield;
 let batch=0;
 for(const p of s.g.points){cliffs(c,s,p);cap(c,s,p);if(++batch%12===0)flush();yield}
 // Broad areas of light tie adjacent tiles together. Confine the light to
 // the island and keep the exposed lip and water line readable.
 c.save();
 c.beginPath();
 for(const p of s.g.points)corners.forEach((v,i)=>{
  if(i)c.lineTo(p.x+v.x,p.y+v.y);else c.moveTo(p.x+v.x,p.y+v.y);
 });
 c.clip();
 const keyLight=c.createLinearGradient(b.left,b.bottom,b.right,b.top);
 const cool=s.pal.land===6||s.pal.land===5;
 for(const [t,hue] of [[0,'#04173488'],[.24,'#0b233344'],[.38,cool?'#a1ebff1b':'#ffeeb322'],[.51,'#11304312'],[.68,'#09162d3e'],[.87,cool?'#a1cfff15':'#ffe1921f'],[1,'#0b1a3691']] as const)keyLight.addColorStop(t,hue);
 c.fillStyle=keyLight;c.fillRect(b.left,b.top,b.w,b.h);
 c.restore();
 flush();yield;
 // Cast cliff shadows only on the lower ground below and to the right.
 for(const p of s.g.points){
  for(const [dq,dr] of [[-1,0],[0,-1],[1,-1]]){
   const h=s.g.cells.get(key({q:p.tile.q+dq,r:p.tile.r+dr}));
   if(!h)continue;
   const tall=h.ground==='wall'||h.ground==='tree';
   const length=(h.height-p.tile.height)*9+(tall?27:0);
   if(length<=0)continue;
   const at=s.g.place(h);
   c.save();polygon(c,p);c.clip();
   plate(c,{x:at.x+length*.56,y:at.y+length+lift*(h.height-p.tile.height)},'#0b1c3355');
   c.restore();
  }
 }
 for(const p of s.g.points){dressing(c,s,p);yield}
 // Pools of warm light ground the furnaces, crystals and cover.
 for(const p of s.g.points){
  if(p.tile.ground==='wall'&&s.pal.land===2)glow(c,{x:p.x,y:p.y+23},59,'#ff8835','42');
  if(p.tile.ground==='crystal')glow(c,p,61,'#63dcff','45');
 }

 flush();
 lands.set(s.surfaces,canvas);
 if(lands.size>2)lands.delete(lands.keys().next().value!);
 return canvas;
}

function edge(c:Brush,s:Scene,tiles:Hex[],color:string,line:number,fill:string){
 const included=new Set(tiles.map(key));
 for(const t of tiles){
  const p=s.g.place(t),h=s.g.cells.get(key(t))?.height;
  plate(c,p,fill,.993);
  const neighbors=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
  neighbors.forEach(([q,r],i)=>{
   const at=key({q:q+t.q,r:r+t.r});
   if(included.has(at)&&s.g.cells.get(at)?.height===h)return;
   const ends=[corners[i],corners[(i+1)%6]].map(d=>({x:p.x+d.x*.985,y:p.y+d.y*.985}));
   polyline(c,ends,ink+'cd',line+2);
   polyline(c,ends,color,line);
  });
 }
}
function ring(c:Brush,p:Point,color:string,r:number){
 c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.strokeStyle=ink;c.lineWidth=4.5;c.stroke();
 c.strokeStyle=color;c.lineWidth=2.5;c.stroke();
}
function star(c:Brush,p:Point,color:string,n=5){
 c.fillStyle=color;c.fillRect(p.x-n,p.y-1,n*2,2);c.fillRect(p.x-1,p.y-n,2,n*2);
 c.fillStyle='#fffee3';c.fillRect(p.x-1,p.y-1,2.5,2.5);
}
function foam(c:Brush,p:Point,now:number,n:number){
 for(let i=0;i<3;i++){
  const t=(now/1950+n/101+.35*i)%1;
  const x=p.x+(i*19+n%3)-25,y=p.y+i*23-27+t*6;
  c.globalAlpha=Math.sin(t*Math.PI)*.52;
  c.fillStyle='#c2fbf9';c.fillRect(x-9*t,y,4+12*t,1.8);
  c.fillRect(x+4*t,y-1.6,6,1.6);
 }
 c.globalAlpha=1;
}
// The playfield's animated glyphs are designed at 1 pixel per logical cell.
// Draw the strips once. Using the same little flame on a fighter and on the
// ground links Burn to its source even when the terrain hue changes.
const glyphs=new Map<string,HTMLCanvasElement>();
function sprite(c:Brush,p:Point,id:string,rows:string[],colors:Record<string,string>,unit:number){
 let img=glyphs.get(id);
 if(!img){
  img=document.createElement('canvas');img.width=Math.max(...rows.map(r=>r.length));img.height=rows.length;
  const pixels=img.getContext('2d')!;
  rows.forEach((row,y)=>[...row].forEach((letter,x)=>{
   if(!colors[letter])return;
   pixels.fillStyle=colors[letter];pixels.fillRect(x,y,1,1);
  }));
  glyphs.set(id,img);
 }
 c.drawImage(img,p.x-img.width*unit*.5,p.y-img.height*unit*.5,img.width*unit,img.height*unit);
}
const firePalette={r:'#912923',f:'#f14715',c:'#ff9c20',l:'#ffe45e',w:'#fff8ca'};
const flameFrames=[
 ['.......f.....','......ff.....','.....ffc.....','.....fcf.....','....fcff..f..','..f.ffcff.ff.','..fffcfcffcf.','.rfcfccfcccfr','.rcccllfcfcfr','.rfclwlclccfr','.rfcwwlllcfr.','..rfcwwllcfr.','...rrffffrr..'],
 ['....f........','....ff.......','.....cf...f..','.....ff......','...ffcff....f','f..fcfcff..f.','fffcfccfffccf','rfcfcllffccfr','rfccclclccffr','.rfclwlccclfr','.rfclwwllcfr.','..rfcwwlcffr.','...rrffffrr..'],
 ['.............','........f....','...f..ff.....','...f.ff....f.','..ffffcf...f.','..fcffcff.ff.','.fcccfcfcffcf','.rfclcccfcffr','.rfclllccclfr','.rfclwllclcfr','.rfclwwwlcfr.','..rfcwllcffr.','...rrffffrr..'],
 ['......f......','......f......','.....ff......','.....fcff....','..f.ffcfff...','..fcffccff.f.','.ffcfllfcfcff','rfcccllccfcfr','rfcllllcclcfr','rfcclwwcllcfr','.rfclwwwwlfr.','..rfcwwllcfr.','...rrffffrr..']
];
function flecks(c:Brush,p:Point,es:Element[],now:number,n:number,occupied:boolean,small=false){
 const f=fieldRules(es),u=(now/1600+n*.021)%1,x=p.x+(occupied?-27:0),y=p.y+6;
 const opacity=c.globalAlpha;
 if(f.steam){
  shadow(c,{x,y:y+7},15,4,'#48718777');
  for(let i=0;i<2;i++){
   const k=(i/2+u)%1,a=x+Math.sin(k*TAU+n)*7;
   c.globalAlpha=opacity*Math.sin(k*Math.PI)**.46;
   emblem(c,{x:a,y:y+11-39*k},'steam',u+i*.45,(occupied?20:31)+9*ease(k));
  }
  c.globalAlpha=opacity;
 }else if(es.includes('fire')){
  glow(c,{x,y},small?16:33,'#ff630d','89');
  const i=Math.floor((u*16)%4);
  if(!small)shadow(c,{x,y:y+9},16,6,'#5621108e');
  if(small)sprite(c,{x,y:y-5},'fire'+i,flameFrames[i],firePalette,1.5);
  else{
   for(let k=-1;k<=1;k++){
    const t=(u*2+k*.29+1)%1;
    const h=k===0?37:16+9*Math.sin(t*Math.PI);
    emblem(c,{x:x+k*10,y:y+(k?2:-4)-4*Math.sin(t*Math.PI)},'fire',t,occupied?h*.66:h);
   }
  }
  for(let j=0;j<3;j++){
   const t=(u*2+j*.326)%1;
   const ox=x+((j*11)%25)-11+3*Math.sin(t*7+n),oy=y-8-t*21;
   c.fillStyle=t>.65?'#ff8b38':'#ffce60';
   c.fillRect(ox,oy,3,4);
  }
 }else if(es.includes('water')){
  if(f.ice){
   shadow(c,{x,y:y+2},17,5,'#302364ad');
   emblem(c,{x,y:y-4},'ice',u,29);star(c,{x:x+7,y:y-8},'#ccf6ff',3+2*Math.sin(u*TAU));
  }
  else{
   c.save();c.translate(x,y-3);c.scale(1.34,.73);
   emblem(c,{x:0,y:0},f.mud?'mud':'water',u,occupied?22:34);
   c.restore();
   if(!f.mud){
    c.globalAlpha=opacity*Math.sin(Math.PI*u);
    c.beginPath();c.ellipse(x,y-4,9+14*u,4+10*u,0,0,TAU);c.strokeStyle='#adf6ff';c.lineWidth=2;c.stroke();
    c.globalAlpha=opacity;
    star(c,{x:x+7,y:y-9-2.5*Math.sin(TAU*u)},'#b7f4ff',4);
   }
  }
 }else if(es.includes('earth')){
  shadow(c,{x,y:y+1},16,7,'#1f131788');
  emblem(c,{x,y:y-6+Math.sin(u*TAU)},'earth',u,occupied?23:33);
 }
 if(es.includes('air')||es.includes('dark')){
  const shade=es.includes('dark');
  const mixed=es.length>1;
  if(shade&&!mixed)shadow(c,{x,y},15,9,'#190f43b3');
  if(!mixed||f.vortex)emblem(c,{x,y:y-4},shade?'dark':'air',u,occupied?24:38);
  else{
   for(let i=0;i<2;i++){
    const a=(u+.5*i)*TAU;
    c.beginPath();c.ellipse(x,y-4*i,20-i*3,11-i*2,-.4,a,a+2.55);
    c.strokeStyle=shade?'#cb87ff':'#bcff9b';c.lineWidth=2.4;c.stroke();
   }
  }
 }
 if(es.length===1&&es[0]==='light')emblem(c,{x,y:y-3},'light',u,occupied?24:31);
 if(es.includes('light'))for(let i=0;i<3;i++){
  const k=(u+.34*i)%1;
  star(c,{x:x+Math.sin(k*TAU)*11,y:y+12-k*32},colours.light,Math.sin(k*Math.PI)*6);
 }
}
const runeGlyph={
 spring:['..###..','..###..','##+++##','##+++##','##+++##','..###..','..###..'],
 spark:['...#...','..###..','..##...','.#####.','...##..','..##...','..#....'],
 shield:['...#...','.#####.','##+++##','##+++##','.##+##.','..###..','...#...'],
 stride:['.#..#..','.##.##.','..##.##','...#+.#','..##.##','.##.##.','.#..#..'],
 ember:['....#..','...##..','.#.###.','###+##.','##+++##','.##+##.','..###..'],
};
function groundMark(c:Brush,p:Dot,occupied:boolean,now:number){
 const kind=p.tile.rune!;
 const cool=kind==='ember'&&!ventDamage(p.tile);
 const color=cool?colours.water:runes[kind].color;
 const crowded=occupied||!!p.tile.field?.length;
 const q=crowded?{x:p.x-23,y:p.y+13}:p;
 if(!p.tile.field?.length){
  plate(c,p,color+'2a',.84);
  rim(c,p,ink+'af',4,.79);
  rim(c,p,color,2,.79);
 }
 const scale=crowded?1.85:2.7;
 dot(c,q,scale*5.25,ink,color);
 sprite(c,q,'rune-'+kind+(cool?'cool':''),runeGlyph[kind],{'#':color,'+':'#fffbe7'},scale);
 if(!crowded)star(c,{x:q.x+12,y:q.y-10},color,3+1.6*Math.sin(now/380));
}
function fields(c:Brush,s:Scene,b:Battle,now:number){
 const busy=new Set(b.units.filter(u=>u.hp>0).map(key));
 for(const p of s.g.points){
  const n=hash(key(p.tile))%107;
  if(p.tile.ground==='water')foam(c,p,now,n);
  if(now&&p.tile.ground==='wall'&&s.pal.land===2){
   // Stationary masonry. Only the firelight and the occasional coal move.
   const t=now*.001+n;
   glow(c,{x:p.x,y:p.y+13},24+4*Math.sin(t*5)+3*Math.sin(t*11),'#ff9b38','89');
   const rise=(t*.47+n*.43)%1;
   c.globalAlpha=Math.sin(rise*Math.PI);
   c.fillStyle='#ffdc78';
   c.fillRect(p.x+(n%3-1)*12+3*Math.sin(rise*6+n),p.y-30-rise*31,2,3);
   c.globalAlpha=1;
  }
  if(now&&p.tile.ground==='ice'&&!busy.has(key(p.tile))){
   const t=(now/4200+n*.11)%1;
   if(t<.2)star(c,{x:p.x+36*t-5,y:p.y-46*t+7},'#efffff',5*Math.sin(t*5*Math.PI));
  }
  if(p.tile.ground==='crystal')star(c,{x:p.x+6,y:p.y-14},'#c5fcff',4+3*Math.sin(now/500+n));
  const es=p.tile.field;if(!es?.length){
   if(p.tile.rune)groundMark(c,p,busy.has(key(p.tile)),now);
   continue;
  }
  const f=fieldRules(es),turns=p.tile.ttl??1;
  const color=f.harm?'#ff4829':f.steam?'#c3edf6':f.ice?'#aabaff':f.heal?colours.light:f.wet&&!f.mud?'#49bcff':colours[es[0]];
  const shade=f.steam?'#53869c':f.ice?'#303a7a':f.harm?'#ff341a':f.wet&&!f.mud?'#0054bd':color;
  plate(c,p,shade+(turns>=3?'a7':turns===2?'82':'5a'),.97);
  rim(c,p,ink+'b1',4,.903);
  rim(c,p,color+(turns===1?'aa':'ff'),turns===1?1.7:3,.9);
  c.save();
  c.globalAlpha=turns>=3?1:turns===2?.91:.77;
  flecks(c,p,es,now,n,busy.has(key(p.tile)));
  c.restore();
  if(p.tile.rune)groundMark(c,p,true,now);
  for(let i=0;i<turns&&i<3;i++){
   const x=p.x+31,y=p.y+6-i*7;
   c.fillStyle=ink;c.fillRect(x-1,y-1,7,6);c.fillStyle=color;c.fillRect(x,y,5,4);
  }
 }
}
function ray(c:Brush,arr:Point[],color:string,power:number,now:number,dashed=false){
 c.save();c.lineJoin='round';c.lineCap='round';
 if(dashed)c.setLineDash([6,7]);
 polyline(c,arr,ink+'c8',power+3);polyline(c,arr,color,power);
 if(!dashed&&now){
  c.setLineDash([4,18]);c.lineDashOffset=-now/64;polyline(c,arr,'#fffada',1.8);
 }
 c.restore();
}
function landing(c:Brush,p:Point,color:string){
 ring(c,p,color,11);dot(c,p,3,color);
}
function planning(c:Brush,s:Scene,p:BoardProps,now:number){
 const g=s.g;
 const selected=p.orders.find(o=>o.unit===p.selected),el=spells[selected?.spell??'']?.element;
 const pulse=now?Math.sin(now/290):0;
 const planEvents=p.forecast?.events??[];
 const contact=planEvents.find(e=>e.kind==='clash'&&(e.actor===p.selected||e.target===p.selected));
 const marked=contact?undefined:p.marks?.length?p.marks:planEvents.find(e=>e.kind==='cast'&&e.actor===p.selected)?.area;
 if(p.threats?.length)edge(c,s,p.threats,foe,2.5,'#ff573925');
 const moving=p.mode==='move',scout=p.mode==='scout',color=moving?own:scout?foe:gold;
 if(p.options.length){
  edge(c,s,p.options,color,2.2,moving?'#38efe52b':'#ffcc4512');
  const occupied=new Set(p.battle.units.filter(u=>u.hp>0).map(key));
  for(const h of p.options){
   if(occupied.has(key(h)))continue;
   const q=g.place(h);
   const t=g.cells.get(key(h));
   // Leave the field icon readable when the square itself is hazardous.
   if(t?.field?.length||t?.ground==='crystal'||t?.rune)q.y+=21;
   if(moving){dot(c,q,2.35,'#c7fff5bc',ink+'72')}
   else{
    c.save();c.translate(q.x,q.y);c.rotate(Math.PI/4);c.fillStyle=ink+'8d';c.fillRect(-3.7,-3.7,7.4,7.4);
    c.fillStyle=color;c.fillRect(-2.1,-2.1,4.2,4.2);c.restore();
   }
  }
 }
 // Inspect an ally or the end of their ray for a footprint without
 // drawing eight overlapping ranges. Revealed hostile plans stay visible.
 for(const e of planEvents){
  if(e.kind!=='cast'||!e.area?.length)continue;
  if(p.revealed.some(r=>r.unit===e.actor))edge(c,s,e.area,foe,2.3,'#ff392c1f');
  else if(p.hover&&e.actor!==p.selected){
   const h=p.hover,partner=p.battle.units.find(u=>u.id===e.actor);
   if(partner&&(same(h,partner)||same(h,e.to)))edge(c,s,e.area,ally,2.3,'#8bd2ff29');
  }
 }
 if(marked?.length){
  const col=el?colours[el]:gold;
  edge(c,s,marked,'#ffefd1',2.4,col+'45');
  for(const t of marked){
   const q=g.place(t);c.save();polygon(c,q,.96);c.clip();
   for(let j=-80;j<=80;j+=13)polyline(c,[{x:q.x+j-28,y:q.y+50},{x:q.x+j+28,y:q.y-50}],'#fff4d84e',1.8);
   c.restore();
  }
 }
 if(p.corner&&p.selected){
  const u=p.battle.units.find(a=>a.id===p.selected);
  if(u){
   const start=g.place(selected?.move??u),end=g.place(p.corner);
   ray(c,[start,end],gold,3,now,true);
   rim(c,end,gold,3.8,.87);
   ring(c,end,gold,11);
  }
 }
 const plans=[...p.orders,...p.revealed];
 // Keep other players' plans visible. Put the inspected path and the
 // player's own order on top, including a bend or a shared destination.
 const emphasis=(o:Order)=>o.unit===p.inspect?3:o.unit===p.selected?2:
  p.hover&&[o.move,o.aim,o.via].some(h=>h&&same(h,p.hover!))?1:0;
 for(const o of plans.sort((a,b)=>emphasis(a)-emphasis(b))){
  const u=p.battle.units.find(a=>a.id===o.unit);if(!u?.hp)continue;
  const quiet=plans.length>4&&!emphasis(o)&&u.seat>=0;
  const isMine=u.id===p.selected,col=team(u,p),size=quiet?1.7:emphasis(o)?3.5:2.5;
  c.save();
  if(quiet)c.globalAlpha=.55;
  const move=planEvents.find(e=>e.actor===u.id&&(e.kind==='move'||e.kind==='bounce'));
  const bounce=move?.kind==='bounce';
  const dest=g.place(bounce?u:o.move??u);
  if(o.move&&!same(u,o.move)){
   const tail=move?.path?.length?move.path:[o.move];
   const landed=g.place(o.move);
   ray(c,[g.place(u),...tail.map(g.place)],bounce?foe:col,size+1,now,true);
   landing(c,landed,bounce?foe:col);
   if(bounce)s.marks.push({t:'Blocked',at:landed,fill:foe,priority:3});
  }
  if(p.mode==='via'&&!isMine&&u.seat>=0&&(o.guard||o.action==='guard')&&p.options.some(h=>same(h,o.move??u))){
   rim(c,dest,own,4.2,.83);
   s.marks.push({t:'Relay',at:{x:dest.x,y:dest.y+22},fill:own,priority:3});
  }
  if(o.via)ring(c,g.place(o.via),gold,10);
  if(o.aim||o.via){
   const cast=planEvents.find(e=>e.actor===u.id&&e.kind==='cast');
   const end=cast?.to??o.aim??o.via!;
   const flightColor=spells[o.spell??'']?.element;
   const corner=o.via&&(cast?.time??1)>.5?g.place(o.via):undefined;
   const shot=[dest,...(corner?[corner]:[]),g.place(end)];
   ray(c,shot,u.seat<0?foe:flightColor?colours[flightColor]:gold,size,quiet?0:now);
   if(o.echo&&u.echo){
    const mid=shot.at(-1)!;
    ring(c,mid,colours[u.echo],14+pulse);
    star(c,{x:mid.x+11,y:mid.y-10},colours[u.echo],5);
   }
   const loan=planEvents.find(e=>e.kind==='relay'&&e.actor===o.unit);
   if(loan&&corner&&isMine){
    ring(c,corner,colours[loan.elements![0]],16+pulse);
    s.marks.push({t:'Relay',at:{x:corner.x,y:corner.y+23},fill:own,priority:3});
   }
   if(o.aim)landing(c,g.place(end),u.seat<0?foe:gold);
  }
  c.restore();
 }
 for(const e of planEvents.filter(e=>e.kind==='clash')){
  const at=g.place(e.to);
  if(e.area)edge(c,s,e.area,'#ecffff',2.2,'#b1e6ff2a');
  star(c,at,'#ffefca',13+pulse*3);
  s.marks.push({t:reaction(e.elements??[]).name,at:{x:at.x,y:at.y+25},fill:'#e5fbff',priority:3});
 }
 const sel=p.battle.units.find(u=>u.id===p.selected);
 if(sel&&sel.hp>0){rim(c,g.place(sel),ink,5.5,.901);rim(c,g.place(sel),own,3.2+pulse*.45,.901)}
 if(p.hover){
  const q=g.place(p.hover);
  plate(c,q,'#fffae526',.987);
  if(!sel||!same(sel,p.hover)){rim(c,q,ink,5.5,.941);rim(c,q,'#fffce7',3.3,.941)}
 }
}

type Body={unit:Fighter;pos:Point;action:FrameAction;elapsed:number;facing:number;alpha:number;guard:boolean;hp:number;delta:number;blocked:number;charge:number};
function perform(s:Scene,p:BoardProps,u:Fighter,now:number,time?:Time):Body{
 const g=s.g,orders=[...p.orders,...p.revealed];
 const order=orders.find(o=>o.unit===u.id);
 const id=u.creature??u.hero;
 const before={...u},events=p.playback?.events??[];
 const move=events.find(e=>e.actor===u.id&&e.kind==='move');
 const cast=events.find(e=>e.actor===u.id&&(e.kind==='cast'||e.kind==='strike'));
 const release=move?.to??u;
 const reports=events.filter(e=>e.target===u.id);
 const push=reports.find(e=>e.kind==='push');
 const direction=cast?.via??cast?.to??order?.via??order?.aim??order?.move;
 const fallback=u.seat<0?7:1;
 const body:Body={unit:u,pos:g.place(before),action:'idle',elapsed:now+hash(u.id+id)%3000,
  facing:direction?hexFacing(release,direction,fallback):fallback,alpha:1,hp:u.hp,delta:0,blocked:0,charge:u.charge,
  guard:!!(order?.action==='guard'||order?.guard)};
 if(!time){
  const next=p.forecast?.battle.units.find(a=>a.id===u.id);
  if(next)body.delta=next.hp-u.hp;
  return body;
 }
 body.guard=time.phase!=='move'&&events.some(e=>e.actor===u.id&&e.kind==='guard');
 const t=time.offset/time.duration;
 if(time.phase==='move'){
  if(move){
   const path=[u,...(move.path?.length?move.path:[release])];
   const step=routePose(path,t,fallback);
   body.pos=stride(path.map(g.place),step.edge,step.fraction);
   body.facing=step.facing;body.action='walk';
   const cycles=Math.min(routeGait(id,path.length-1,time.duration).cycles,Math.max(1,Math.round(time.duration/320)));
   body.elapsed=step.travel/(path.length-1)*cycles;
  }else if(events.some(e=>e.actor===u.id&&e.kind==='bounce')){
   const at=events.find(e=>e.actor===u.id&&e.kind==='bounce')!;
   body.pos=lerp(g.place(u),g.place(at.to),Math.sin(t*Math.PI)*.17);
   body.facing=hexFacing(u,at.to,fallback);
   body.action=t<.5?'walk':'hit';body.elapsed=t<.5?t*1.6:(t-.5)*660;
   if(t>.3)s.marks.push({t:'Blocked',at:{x:body.pos.x,y:body.pos.y-37},fill:foe,priority:3});
  }
  return body;
 }
 body.pos=g.place(release);
 if(time.phase==='cast'){
  if(cast){
   body.action='cast';body.elapsed=time.offset;
   if(cast.kind==='strike'){
    const k=clamp((time.offset-160)/245);
    body.pos=lerp(body.pos,g.place(cast.to),Math.sin(ease(k)*Math.PI)*(u.weapon==='bow'?.035:u.weapon==='trident'?.12:.26));
   }
  }
  if(events.some(e=>e.actor===u.id&&e.kind==='miss'))
   s.marks.push({t:'Miss',at:{x:body.pos.x,y:body.pos.y-34},fill:'#fff2d6',priority:2});
  return body;
 }
 const next=p.playback!.battle.units.find(a=>a.id===u.id)!;
 const firstLoss=reports.filter(e=>e.phase==='impact').reduce((n,e)=>n+(e.kind==='heal'?1:e.kind==='hit'?-1:0)*(e.amount??0),0);
 const left=clamp(u.hp+firstLoss,0,u.maxHp);
 const offset=time.offset;
 if(push&&time.phase==='impact'){
  const points=[push.from??release,...(push.path??[push.to])],n=points.length-1;
  if(n){
   const k=1-(1-clamp((offset-145)/330))**2;
   const i=Math.min(n-1,Math.floor(k*n));
   body.pos=stride(points.map(g.place),i,k*n-i);
  }
 }else if(time.phase==='field'){
  body.pos=g.place(next);
  const pickup=reports.find(e=>e.kind==='pickup');
  if(pickup){
   body.unit={...u,weapon:next.weapon};
   s.marks.push({at:{x:body.pos.x,y:body.pos.y-56},fill:gold,t:pickup.text!,priority:4});
  }
 }
 body.hp=time.phase==='field'?next.hp:left;
 body.charge=next.charge;
 body.delta=time.phase==='field'?next.hp-left:left-u.hp;
 body.blocked=time.phase==='impact'?reports.find(e=>e.kind==='blocked')?.amount??0:0;
 if(body.hp===0){
  const death=left===0&&time.phase==='field'?1150:offset;
  body.action='defeat';body.elapsed=death;
  body.alpha=1-clamp((death-560)/320);
 }else if(body.delta<0){
  body.action='hit';body.elapsed=offset;
 }else if(!body.delta&&time.phase==='field'){
  const tag=reports.find(e=>e.kind==='relay'||e.kind==='aid'||e.kind==='rune'||e.kind==='echo'||e.kind==='sign'||e.kind==='status'||e.kind==='steal')?.text;
  if(tag)s.marks.push({at:{x:body.pos.x,y:body.pos.y-31},fill:'#ffeab1',t:tag,priority:1});
 }
 return body;
}
const plinths=new Map<string,HTMLCanvasElement>();
function dais(c:Brush,u:Fighter,p:Point,w:number){
 const elements=heroes[u.hero]?.elements;
 if(!elements?.length)return;
 const key=elements.join();
 let stamp=plinths.get(key);
 if(!stamp){
  stamp=document.createElement('canvas');stamp.width=64;stamp.height=24;
  carve(stamp.getContext('2d',{willReadFrequently:true})!,elements,true);
  plinths.set(key,stamp);
 }
 c.drawImage(stamp,p.x-w,p.y-w*.37,2*w,w*.75);
}
function drawBody(c:Brush,s:Scene,p:BoardProps,b:Body,now:number,time?:Time){
 const u=b.unit,id=u.creature??u.hero,pos=b.pos,col=team(u,p);
 const active=!time&&u.id===p.selected;
 const inspect=!time&&u.id===p.inspect;
 const model=stature(id);
 const size=(u.creature?89:model.cell)*(p.battle.units.length>6?1:1.04),base=u.creature?29:model.shadow;
 const place={x:pos.x,y:pos.y+20};
 const frameKey=id+'|'+b.action;
 let clock=s.timers.get(frameKey);
 if(!clock){
  clock=actorClock(id,b.action,windup);s.timers.set(frameKey,clock);
 }
 const ms=b.action==='walk'?clock.duration*(b.elapsed%1):clock.loop?b.elapsed%clock.duration:b.elapsed;
 const i=clock.frames.findIndex(f=>f.at>ms),frame=i<0?15:Math.max(0,i-1);
 const img=s.art.get(atlas(id))?.packed??ready(s.art,atlas(id));
 if(b.alpha<=0)return;
 c.save();c.globalAlpha=b.alpha;
 shadow(c,place,base+3,11,'#0816228e');
 if(active)dais(c,u,place,base+6);
 shadow(c,place,base-3,8,'#02151ccd');
 if(active||inspect)glow(c,place,47,col,'ae');
 if(inspect&&!active){
  rim(c,pos,ink,5,.9);rim(c,pos,col,3,.9);
 }
 if(!active){
  c.beginPath();c.ellipse(place.x,place.y,base,9,0,0,TAU);c.strokeStyle=ink;c.lineWidth=4;c.stroke();
  c.lineWidth=2;c.strokeStyle=col;c.stroke();
 }
 if(u.status.ward){
  c.beginPath();c.ellipse(pos.x,place.y-(u.creature?24:model.height*size*.0045),base+5,u.creature?31:model.height*size*.0053,0,0,TAU);c.fillStyle='#ddfffd1c';c.fill();
  c.strokeStyle='#e2feffb5';c.lineWidth=2;c.stroke();
 }
 if(!actor(c,img,s.art.get(entrance)?.packed??ready(s.art,entrance),u,turnRow(b.action,b.facing),frame,col,place,size)){
  dot(c,{x:pos.x,y:pos.y-5},17,col,ink);
  star(c,{x:pos.x,y:pos.y-5},'#fff8d4',9);
 }
 if(u.status.burn&&b.hp)flecks(c,{x:pos.x+18,y:pos.y-12},['fire'],now,4,false,true);
 if(b.guard){
  const x=pos.x+(u.seat<0?-29:29),y=pos.y;
  c.beginPath();c.moveTo(x-9,y-9);c.lineTo(x+9,y-9);c.lineTo(x+9,y);c.lineTo(x,y+11);c.lineTo(x-9,y);
  c.closePath();c.fillStyle=ink;c.fill();c.strokeStyle='#f0edc0';c.stroke();
  c.fillStyle='#f4dd88';c.fillRect(x-2,y-6,4,12);
 }
 if(!time&&u.seat<0&&p.revealed.some(o=>o.unit===u.id)){
  const x=pos.x+30,y=pos.y-27;
  shadow(c,{x,y},12,9,ink);shadow(c,{x,y},9,5,'#fff1c8');dot(c,{x,y},3.6,foe,ink);
 }
 c.restore();
}
function life(c:Brush,s:Scene,p:BoardProps,b:Body,cam:Camera,points:Point[],time?:Time){
 const {unit:u,pos,hp,delta}=b,col=team(u,p);
 if(time&&(delta||b.blocked)){
  const t=time?1-Math.pow(1-clamp(time.offset/480),2):0;
  s.marks.push({at:{x:pos.x+(time?0:26),y:pos.y-29-12*t},t:delta>0?'+'+delta:delta<0?(hp===0?'KO':'−'+Math.abs(delta)):'Block',
   fill:delta>0?'#99ffc9':delta<0?'#ff9b80':'#f9dfa4',priority:time?4:2});
 }
 if(!hp||b.alpha<=0)return;
 const tag=u.seat>=0&&p.battle.units.filter(a=>a.seat>=0).length>2?u.seat+1:undefined;
 const at=ribbon(pos,points,cam.scale);
 health(c,at,col,u.seat<0?'enemy':u.seat===p.seat?'you':'friend',hp,u.maxHp,time?0:delta,!!p.uncertain,tag);
}
function labels(c:Brush,s:Scene,v:Viewport,cam:Camera,bodies:Body[]){
 type Box={x:number;y:number;w:number;h:number};
 const drawn:Box[]=[];
 // Protect faces and health bars before reserving space for floating text.
 const avoid:Box[]=[];
 for(const b of bodies){
  if(!b.hp||b.alpha<=0)continue;
  const cfg=stature(b.unit.hero),height=b.unit.creature?55:cfg.cell*cfg.height/100;
  const x=(b.pos.x-cam.x)*cam.scale,y=(b.pos.y-cam.y)*cam.scale;
  avoid.push({x,y:y+(20-height*.71)*cam.scale,w:height*(b.unit.weapon?1.18:.72)*cam.scale,h:height*(b.unit.weapon ? .87 : .60)*cam.scale});
  avoid.push({x:x-5,y:y+31*cam.scale,w:70,h:17});
 }
 c.save();c.translate(cam.x,cam.y);c.scale(1/cam.scale,1/cam.scale);
 const margin=Math.min(146,v.w*.15);
 for(const mark of s.marks.sort((a,b)=>b.priority-a.priority)){
  if(Math.abs(mark.at.x-cam.x)*cam.scale>v.w/2||Math.abs(mark.at.y-cam.y)*cam.scale>v.h/2+12)continue;
  const wLimit=Math.max(42,v.w/3);
  c.font=mark.priority>=3?'800 16px system-ui':'700 14px system-ui';
  const w=Math.min(wLimit,c.measureText(mark.t).width+14),h=mark.priority>=3?25:22;
  const px=clamp((mark.at.x-cam.x)*cam.scale,-v.w/2+w/2+margin,v.w/2-w/2-margin);
  const py=clamp((mark.at.y-cam.y)*cam.scale,-v.h/2+h/2,v.h/2-h/2);
  const offsets=[[0,0],[22,0],[0,-h-2],[0,h+2],[-22,0],[22,-h-2],[22,h+2],[-22,-h-2],[-22,h+2],[36,-h],[36,h],[-36,-h],[-36,h],[0,-2*h-3],[0,2*h+3]];
  const spots=offsets.map(([dx,dy])=>({x:px+dx,y:py+dy})).filter(({x,y})=>
   Math.abs(x)<=(v.w-w)/2-margin&&Math.abs(y)<=(v.h-h)/2&&
   !drawn.some(r=>Math.abs(r.x-x)<(r.w+w)/2+1&&Math.abs(r.y-y)<(r.h+h)/2+1));
  const spot=spots.find(({x,y})=>!avoid.some(r=>Math.abs(r.x-x)<(r.w+w)/2&&Math.abs(r.y-y)<(r.h+h)/2));
  if(!spot)continue;
  const {x,y}=spot;
  drawn.push({x,y,w,h});
  c.fillStyle=ink;c.strokeStyle=mark.fill;c.lineWidth=1.3;
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,4);c.fill();c.stroke();
  c.fillStyle=mark.fill;c.textAlign='center';c.textBaseline='middle';c.fillText(mark.t,x,y-.3,w-7);
 }
 c.restore();
}

function burst(c:Brush,s:Scene,a:Point,element:Element,progress:number,size:number){
 const sheet=ready(s.art,impact);
 if(sheet&&progress>=0&&progress<1){
  const k=Math.trunc(progress*8);
  c.drawImage(sheet,k*32,row.indexOf(element)*32,32,32,a.x-size/2,a.y-size*.57,size,size);
 }
}
function bolt(c:Brush,g:Geometry,e:Beat,now:number,element:Element,echo?:Element){
 const head=flightPoint(g,e,now),color=colours[element],v=now*TAU*1.6;
 const borrowed=echo??(now>.5?e.elements?.find(a=>a!==element):undefined);
 const count=14,step=Math.min(.01,(e.time??1)*.025);
 const trail=Array.from({length:count+1},(_,i)=>flightPoint(g,e,Math.max(0,now-i*step)));
 c.save();c.lineCap='round';c.lineJoin='round';
 if(now>.008){
  // Two tapers and a thin suspended filament. Trail samples follow the
  // resolver clock around a bend, so there is no shortcut across cover.
  polyline(c,trail,ink+'94',7);
  for(let i=count;i>0;i--){
   const a=trail[i],b=trail[i-1],s=1-(i-1)/count;
   c.globalAlpha=s;
   const tint=borrowed&&i%3===0?colours[borrowed]:color;
   polyline(c,[a,b],tint,3+s*13);
   polyline(c,[a,b],radiance(element),1+s*6);
   if(i%2===0){
    const x=a.x+Math.sin(v+i*3)*i*1.2,y=a.y+Math.cos(v+i*5)*i;
    c.fillStyle=i%4?tint:'#ffffe4';c.fillRect(x-2,y-2,3,3);
   }
  }
  c.globalAlpha=1;
  polyline(c,trail.slice(0,10),'#ffffefdc',2);
 }
 const size=clamp(now/.066,.18,1);
 glow(c,head,40*size,color,'c5');
 if(borrowed)ring(c,head,colours[borrowed],19*size);
 emblem(c,head,element,now*1.9,42*size);
 c.restore();
}
function contact(c:Brush,s:Scene,e:Beat,elapsed:number){
 if(elapsed<0||elapsed>780)return;
 const t=elapsed/780,els=e.elements??[],p=s.g.place(e.to);
 if(e.area){
  c.globalAlpha=1-t;edge(c,s,e.area,'#ecffff',2.4,'#b1e6ff3d');c.globalAlpha=1;
 }
 c.globalAlpha=1-ease(t);glow(c,p,80+24*t,'#d7faff','8d');c.globalAlpha=1;
 const steam=els.includes('water')&&els.includes('fire');
 const scale=steam?1.15:1;
 // Two colours spiral into one result. Preserve their order from the shot.
 for(const [i,el] of els.entries()){
  const a=i/els.length*TAU+t*2.7;
  const r=32*(1-ease(clamp(t/.52)));
  const at={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r*.58-7};
  if(t<.5)emblem(c,at,el,t*1.8,43*(1-ease(t*2)));
  spray(c,p,el,t,64*scale,els.length<3);
 }
 if(steam){
  const k=ease(clamp(t/.32));
  for(let i=0;i<5;i++){
   const h=i-2,dx=22*h*k;
   const q={x:p.x+dx,y:p.y+3-44*t+(Math.abs(h)-1)*13*k};
   c.globalAlpha=Math.min(1,(1-t)*3.2);
   emblem(c,q,'steam',t+i*.38,(66-Math.abs(h)*9)*k);
  }
  c.globalAlpha=1;
 }else if(els.length){
  burst(c,s,p,els[0],t*1.32,88);
 }
 if(t>.18){
  const area=e.area??[e.to];
  for(const h of area){
   const q=s.g.place(h),d=Math.hypot(q.x-p.x,q.y-p.y);
   const v=clamp((t-.18-d*.0016)/.49);
   if(v>0){
    c.globalAlpha=Math.sin(v*Math.PI)*(steam?.49:.78);
    flecks(c,lerp(p,q,v),els,elapsed,hash(key(h))%143,false);
    c.globalAlpha=1;
   }
  }
 }
 for(let i=0;i<12;i++){
  const a=i/12*TAU,d=45*(1-Math.pow(1-t,4));
  c.globalAlpha=1-t;star(c,{x:p.x+Math.sin(a)*d,y:p.y+Math.cos(a)*d},colours[els[i%els.length]]??'#ffeab1',5);
 }
 c.globalAlpha=1;
 s.marks.push({t:reaction(els).name,at:{x:p.x,y:p.y-(steam?64:43)},priority:4,fill:'#fff6d2'});
}
function playEffects(c:Brush,s:Scene,p:BoardProps,time:Time){
 const events=p.playback!.events,g=s.g;
 if(time.phase==='move'){
  for(const e of events)if(e.kind==='move'&&e.from){
   const u=p.battle.units.find(a=>a.id===e.actor);
   if(u)ray(c,[e.from,...(e.path??[e.to])].map(g.place),team(u,p),2.5,0,true);
  }
 }
 if(time.phase==='cast'){
  for(const e of events){
   if(e.kind==='cast'){
    const spell=p.orders.find(o=>o.unit===e.actor)?.spell??p.revealed.find(o=>o.unit===e.actor)?.spell;
    const element=spells[spell??'']?.element??e.elements?.[0]??'light';
    if(time.offset<windup&&e.from){
     const a=g.place(e.from),r=time.offset/windup;
     glow(c,a,40,colours[element]);
     const sign={x:a.x+(a.x>g.place(e.to).x?-21:21),y:a.y-12};
     emblem(c,sign,element,r*.66,8+23*ease(r));
     for(let j=0;j<4;j++)star(c,{x:a.x+Math.cos(r+j*1.57)*(1-r)*39,y:a.y-8+Math.sin(r+j*1.57)*(1-r)*30},colours[element],4);
    }else if(time.flight<=(e.time??1))bolt(c,g,e,time.flight,element,p.orders.find(o=>o.unit===e.actor)?.echo?p.battle.units.find(u=>u.id===e.actor)?.echo:undefined);
   }
   if(e.kind==='strike'&&time.offset>210&&time.offset<480){
    const t=(time.offset-210)/270,at=g.place(e.to);
    const w=p.battle.units.find(a=>a.id===e.actor)?.weapon;
    const hue=w?colours[weapons[w].element]:'#ffe8a6';
    if(e.from&&(w==='bow'||w==='trident')){
     const start=g.place(e.from),a={x:start.x,y:start.y-14},z={x:at.x,y:at.y-14};
     const head=lerp(a,z,w==='bow'?Math.min(1,t*1.35):Math.sin(t*Math.PI));
     polyline(c,[lerp(a,head,w==='bow'?.68:.1),head],ink,6);
     polyline(c,[lerp(a,head,w==='bow'?.68:.1),head],hue,3);
     star(c,head,hue,5);
    }else{
     const arc=[{x:at.x-20+35*t,y:at.y+14-t*35},{x:at.x-6+t*39,y:at.y-6-t*37}];
     polyline(c,arc,hue,w==='maul'?13:7);polyline(c,arc,'#fffada',2);
     if(w&&t>.45)flecks(c,at,[weapons[w].element],time.offset,6,false,true);
    }
   }
  }
  for(const e of events)if(e.kind==='clash')contact(c,s,e,time.offset-windup-flight*(e.time??1));
 }
 if(time.phase==='impact'){
  // Overlapping casts share one ripple per hex. Keep each distinct centre
  // and the resolver's collision effect, even when the footprints coincide.
  const painted=new Set(events.filter(e=>e.kind==='cast').map(e=>key(e.to)));
  for(const e of events){
   if(e.kind==='clash')contact(c,s,e,time.offset+flight*(1-(e.time??1)));
   if(e.kind==='cast'&&e.area?.length){
    const el=e.elements?.[0]??'light',a=g.place(e.to),k=time.offset/510;
    if(k>1.52)continue;
    const color=colours[el];
    c.globalAlpha=1-ease(clamp(k));edge(c,s,e.area,color,2.4,color+'44');
    glow(c,a,60+20*k,color);c.globalAlpha=1;
    const arts=e.elements?.length?e.elements:[el];
    for(const [i,material] of arts.entries()){
     const center={x:a.x+19*(i-(arts.length-1)/2),y:a.y-6};
     burst(c,s,center,material,k,98);
     spray(c,a,material,k*.83,73,arts.length<3);
    }
    for(const h of e.area){
     const id=key(h);if(painted.has(id))continue;
     const q=g.place(h),progress=k-Math.hypot(a.x-q.x,a.y-q.y)/864;
     if(progress<=0||progress>=1)continue;
     painted.add(id);
     c.globalAlpha=.72*(1-ease(clamp((progress-.65)/.35)));burst(c,s,q,el,progress,50);c.globalAlpha=1;
    }
   }
  }
 }
}
function frameGlow(c:Brush,v:Viewport,now:number,s:Scene){
 const grad=c.createLinearGradient(0,0,v.w,0);
 for(const side of [0,1]){
  grad.addColorStop(side,'#04131e7a');
  grad.addColorStop(side===0?.12:.88,'#04131e00');
 }
 c.fillStyle=grad;c.fillRect(0,0,v.w,v.h);
 if(!now)return;
 // Sparse motes stay at the edge, never in the firing lanes.
 c.fillStyle=s.pal.glow;
 for(let i=0;i<17;i++){
  const n=hash(s.bits+'wind'+i),t=(n/100+now/9600)%1;
  const x=(i%2?v.w:0)+(i%2?-1:1)*((n>>7&127)+35+Math.sin(t*TAU)*11);
  const y=v.h*(1-t),size=1.5+n%2;
  c.globalAlpha=Math.sin(t*Math.PI)*.74;c.fillRect(x,y,size,size);
 }
 c.globalAlpha=1;
}

export function paint(c:Brush,ratio:number,v:Viewport,cam:Camera,s:Scene,p:BoardProps,now:number,time?:Time){
 c.setTransform(ratio,0,0,ratio,0,0);
 c.fillStyle='#081824';c.fillRect(0,0,v.w,v.h);
 c.translate(v.w/2,v.h/2);c.scale(cam.scale,cam.scale);c.translate(-cam.x,-cam.y);
 // Resample the baked high-resolution ground as a single layer. Otherwise
 // tiny details flash on and off as the camera passes fractional pixels.
 c.imageSmoothingEnabled=true;
 const b=s.g.bounds;
 if(s.under){
  // A direct resume may have shown the playable low-detail map first.
  // Keep the hexes still while the painted ground comes into focus.
  s.fade??=now;
  const alpha=!now||time?1:ease(clamp((now-s.fade)/150));
  if(alpha<1){
   c.drawImage(s.under,b.left-pad,b.top-pad,b.w+pad*2,b.h+pad*2);
   c.globalAlpha=alpha;
  }else s.under=undefined;
 }
 c.drawImage(landscape(s),b.left-pad,b.top-pad,b.w+pad*2,b.h+pad*2);
 c.globalAlpha=1;
 c.imageSmoothingEnabled=false;
 c.lineJoin='round';s.marks.length=0;
 fields(c,s,time?.phase==='field'&&p.playback?p.playback.battle:p.battle,now);
 if(!time)planning(c,s,p,now);
 const find=p.battle.find;
 if(find&&time?.phase!=='field'&&!p.battle.units.some(u=>u.hp>0&&same(u,find))){
  const at=s.g.place(find),hue=colours[weapons[find.weapon].element],owned=find.ineligible.includes(p.seat);
  c.save();
  if(owned)c.globalAlpha=.6;
  glow(c,at,35,hue,'88');dot(c,at,19,ink,hue);
  drawWeaponIcon(c,find.weapon,at.x,at.y-1,31);
  if(!owned)star(c,{x:at.x+14,y:at.y-14},gold,4+Math.sin(now/330));
  c.restore();
 }
 const bodies=p.battle.units.filter(u=>u.hp>0).map(u=>perform(s,p,u,now,time)).sort((a,b)=>a.pos.y-b.pos.y);
 if(time?.phase==='move'||time?.phase==='impact')playEffects(c,s,p,time);
 for(const body of bodies)drawBody(c,s,p,body,now,time);
 if(time?.phase==='cast')playEffects(c,s,p,time);
 const points=bodies.filter(b=>b.hp).map(b=>b.pos);
 for(const body of bodies)life(c,s,p,body,cam,points,time);
 labels(c,s,v,cam,bodies);
 c.setTransform(ratio,0,0,ratio,0,0);
 frameGlow(c,v,now,s);
}
