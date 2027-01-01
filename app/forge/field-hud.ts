import {clamp,meeting,type Geometry,type Point} from './projection.ts';
import {type Beat} from '../../lib/forge/model.ts';
import {points} from '../../lib/forge/points.ts';

// Fractional cast endpoints have no tile height. Both rays should meet
// at the same point over the actual field, even when the shot is bent.
// In a simultaneous multi-shot clash only the first two actors are named.
export function interceptionPoint(g:Geometry,cast:Beat,events:Beat[]){
 if(cast.kind!=='cast'||cast.area?.length||cast.time===undefined)return;
 let nearest:Beat|undefined,score=Infinity;
 for(const event of events){
  if(event.kind!=='clash'||event.time!==cast.time)continue;
  if(event.target===cast.actor||event.actor===cast.actor)return meeting(g,event,events);
  const q=cast.to.q-event.to.q,r=cast.to.r-event.to.r;
  const distance=q*q+r*r+q*r;
  if(distance<score){score=distance;nearest=event}
 }
 if(nearest)return meeting(g,nearest,events);
}

// Little cut-corner number plates stay crisp without a platform font lookup
// on the first frame. The pale section is the result of the current draft.
type Brush=CanvasRenderingContext2D;
const digits=[
 [14,17,17,17,17,17,14],[4,12,4,4,4,4,14],[14,17,1,2,4,8,31],
 [30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],
 [6,8,16,30,17,17,14],[31,1,2,4,4,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,2,12]
];
function number(c:Brush,n:number,x:number,y:number,color:string,size:number){
 const str=String(Math.max(0,Math.round(n)));
 c.fillStyle=color;
 for(let l=0;l<str.length;l++){
  const shape=digits[Number(str[l])];
  if(!shape)continue;
  const left=x+((l-str.length*.5)*6+.5)*size;
  for(let j=0;j<7;j++)for(let i=0;i<5;i++){
   if(shape[j]&(16>>i))c.fillRect(left+i*size,y+(j-3.5)*size,size+.54,size+.3);
  }
 }
}
// A ribbon normally sits just below the feet. If the next rank is higher
// than this fighter, keep the ribbon inside the gap between the two heads.
export function ribbon(pos:Point,others:Point[],scale:number){
 let left=38,right=38;
 for(const p of others){
  const y=p.y-pos.y,x=p.x-pos.x;
  if(y<=21||y>=104||Math.abs(x)>64)continue;
  // Ease the plate sideways as someone passes below. Smooth both the
  // near/far boundaries and the moment two moving figures cross ranks.
  const approach=clamp((y-21)/16)*clamp((104-y)/16);
  const gap=Math.max(16,Math.abs(x)-23+4*clamp((y-61)/14));
  const squeeze=(38-gap)*approach;
  right=Math.min(right,38-squeeze*clamp((x+22)/22));
  left=Math.min(left,38-squeeze*clamp((22-x)/22));
 }
 const unit=Math.min(clamp(1/scale,.8,1.32),(left+right)/62);
 return {x:pos.x+clamp(0,31*unit-left,right-31*unit),y:pos.y+31,unit};
}
export function health(c:Brush,at:ReturnType<typeof ribbon>,color:string,side:'you'|'friend'|'enemy',hp:number,max:number,change:number,uncertain:boolean,seat?:number){
 // Reserve room from the bar, not from the neighbour's hex. Use maximum
 // health to keep the plate still when a fighter crosses 100 HP.
 const extra=points(max)>=100?8:0,startX=-10+extra;
 const dark='#05111e',enemy=side==='enemy',len=(seat?25:38)-extra;
 c.save();c.translate(at.x,at.y);c.scale(at.unit,at.unit);
 c.fillStyle=dark;c.fillRect(-21,-6,51,12);
 c.fillStyle='#283948';c.fillRect(startX,-3,len,6);
 c.fillStyle=color;c.fillRect(startX,-3,len*hp/max,6);
 c.fillStyle='#ffffff76';c.fillRect(startX,-3,len*hp/max,1.5);
 if(change){
  const start=startX+len*Math.min(hp,hp+change)/max,amount=len*Math.abs(change)/max;
  c.fillStyle=change>0?'#e1ff81':'#fff4ee';
  if(uncertain)for(let x=0;x<amount;x+=4)c.fillRect(start+x,-3,Math.min(2,amount-x),6);
  else c.fillRect(start,-3,amount,6);
 }
 c.beginPath();
 const centre=-20.5+extra/2;
 const outline=enemy?[[-32,0],[-28,-8],[startX-3,-8],[startX+1,0],[startX-3,8],[-28,8]]:
  side==='you'?[[-30,-8],[startX-1,-8],[startX-1,5],[centre,10],[-30,5]]:[[-30,-8],[startX-1,-8],[startX-1,8],[-30,8]];
 for(const [x,y] of outline)c.lineTo(x,y);
 c.closePath();c.fillStyle=dark;c.fill();c.strokeStyle=color;c.lineWidth=1.6;c.stroke();
 number(c,points(hp),centre,0,'#ffffff',extra?1.32:1.45);
 if(seat){
  c.fillStyle=dark;c.fillRect(15,-8,16,16);
  c.fillStyle=color;c.fillRect(17,-6,12,12);
  number(c,seat,23,0,dark,1.34);
 }
 c.restore();
}
