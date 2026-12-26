// Muun Sheyn · 64 px joint coordinates, 2x nearest-neighbour export.
// The same six poses read as a wingbeat at idle and a skip while travelling.
import {canvas,frame,publish} from './paint-champion.mjs';

const ink='1c1636',shadow='3b285b',violet='624299',blue='4552a3',iris='8571d6',lilac='b9aeff',silver='e5e3ff',white='fff9ed',
      ocean='1d465f',lake='21868e',jade='50c9bc',dew='abffe2',skin='c97657',cheek='faac76',blush='c35351',
      bronze='a75238',amber='ee973a',gold='ffda71',shine='fff9bd';

function draw(row,f){
  const {img,p,oval,line}=canvas();
  const walk=row<3,cast=row>=3&&row<6,hit=row===6,down=row===7,side=!down&&row%3===1,rear=row<6&&row%3===2;
  const phase=(idle,magic,ouch,fall)=>(walk?idle:cast?magic:hit?ouch:fall)[f];
  const tilt=phase([0,1,1,0,-1,-1],[0,-1,-3,3,2,1],[-1,-2,-3,-2,0,1],[0,-1,-2,-3,-5,-6]);
  const dip=phase([0,-1,-2,-1,0,1],[0,2,3,-3,-2,-1],[1,3,2,1,-1,0],[0,2,5,8,10,11]);
  const spread=phase([0,-3,-6,-2,2,3],[-1,-4,-7,4,3,1],[2,4,0,-4,-2,0],[0,0,-1,-2,-5,-6]);
  const sweep=phase([1,0,-1,0,1,2],[0,1,3,-2,-3,-1],[-2,1,3,2,0,-1],[1,3,6,9,11,13]);
  const lift=phase([0,1,2,1,-1,-2],[0,2,5,8,6,2],[1,3,2,-1,-1,0],[0,-2,-4,-5,-5,-5]);
  const extend=phase([0,-1,0,1,2,1],[-1,-3,-4,4,3,1],[-2,-3,-1,1,2,1],[0,1,3,4,5,6]);
  const x=31+tilt,y=34+dip,hx=x+(side?2:0),hy=y-11+(down?Math.floor(f/2):0);
  const stroke=(pts,c,r=0)=>{for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],r,c)};
  function patch(pts,c,border=ink){
    const ys=pts.map(pt=>pt[1]);
    for(let b=Math.min(...ys);b<=Math.max(...ys);b++){
      const cuts=[];
      pts.forEach(([u,v],k)=>{
        const [a,d]=pts[(k+1)%pts.length];
        if((v<=b&&b<d)||(d<=b&&b<v))cuts.push(u+(a-u)*(b-v)/(d-v));
      });
      cuts.sort((a,b)=>a-b);
      for(let j=1;j<cuts.length;j+=2)for(let a=Math.ceil(cuts[j-1]);a<=cuts[j];a++)p(a,b,c);
    }
    stroke([...pts,pts[0]],border);
  }
  function moon(cx,cy,r){
    // Hollow crescent. Preserve the underlying pixels in its open side.
    for(let b=-r-1;b<=r+1;b++)for(let a=-r-1;a<=r+1;a++){
      const outer=Math.hypot(a,b),inner=Math.hypot(a-2,b+2);
      if(outer>r+.8||inner<r-1.6)continue;
      p(cx+a,cy+b,outer>r||inner<r-.7?ink:b>2?amber:a<-2?shine:gold);
    }
  }
  function gem(cx,cy,r,c1,c2){
    for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
      const d=Math.abs(a)+Math.abs(b);
      if(d<=r)p(cx+a,cy+b,d===r?ink:b<0||a<0?c2:c1);
    }
    p(cx,cy-1,white);
  }
  function wing(d,far=false){
    const w=side?far?11:21+spread:20+spread;
    const start=x+(side?-4:d*3),root=y-2;
    const at=(u,v)=>[start+d*Math.round(u*w/20),root+Math.round((v+sweep*u/20)*(down?1-.132*f:1))];
    const polygon=(ps,c,edge)=>patch(ps.map(([a,b])=>at(a,b)),c,edge);
    // Two hindwing tails, then the main fan and its vein pattern.
    polygon([[0,1],[11,-4],[16,1],[15,5],[11,7],[12,11],[8,9],[3,5]],blue);
    polygon([[2,1],[11,-3],[14,2],[9,5],[10,8],[6,5]],iris,lilac);
    line(...at(3,0),...at(11,5),0,violet);
    polygon([[1,1],[6,-10],[14,-15],[20,-17],[19,-10],[16,-6],[17,-4],[12,0],[6,2]],ocean);
    polygon([[3,-1],[7,-9],[13,-13],[18,-15],[16,-8],[11,-3]],lake,jade);
    stroke([at(5,-3),at(10,-10),at(17,-14)],dew);
    stroke([at(4,0),at(13,-6),at(16,-11)],ocean);
    line(...at(10,-3),...at(14,-4),0,jade);
    gem(...at(15,-10),2,blue,dew);
    p(...at(13,-2),shine);
    p(...at(11,3),white);
  }
  if(side){wing(-1,true);wing(-1)}else{wing(-1);wing(1)}
  // Split skirt, little boots and a narrow gold-seamed sash.
  const kick=walk?[-1,-2,-1,1,2,1][f]:0;
  for(const d of [-1,1]){
    const a=x+d*(4+kick)+(down?f:0),b=50-Number(walk&&kick*d>0)*Math.abs(kick);
    line(x+d*3,y+3,a,b-1,2,ink);line(x+d*3,y+3,a,b-1,1,blue);
    line(a-1,b-3,a+1,b-3,0,gold);oval(a+1,b,3,1,ink);line(a,b-1,a+2,b-1,0,lilac);
  }
  const hem=Math.min(y+10,50);
  patch([[x-5,y-3],[x+5,y-3],[x+7,y+3],[x+11,hem-1],[x+4,hem],[x,hem-1],[x-8,hem],[x-11,hem-2],[x-5,y+2]],blue);
  for(const d of [-1,1]){
    stroke([[x+d*2,y+2],[x+d*6,hem-2],[x+d*9,hem-2]],lilac);
    line(x+d*4,y+1,x+d*8,hem-3,0,iris);
    line(x+d*3,hem-1,x+d*8,hem-1,0,amber);
  }
  patch([[x-4,y],[x+4,y],[x+3,hem-3],[x,hem],[x-3,hem-3]],ocean);
  line(x, y+1,x,hem-2,0,jade);p(x,hem-2,white);
  oval(x,y,6,5,ink);oval(x,y-1,5,4,lake);
  stroke([[x-4,y-2],[x,y+1],[x+4,y-2]],dew);
  line(x-5,y+2,x+5,y+2,1,shadow);line(x-5,y+2,x+5,y+2,0,amber);gem(x,y+2,2,gold,shine);
  const ax=x+(side?13:11)+extend,ay=Math.min(48,y+2-lift);
  const hand=[ax,ay];
  for(const d of [-1,1]){
    if(side&&d===-1)continue;
    const end=d===1?hand:[x-10+Math.min(3,dip),Math.min(y+3-Math.round(lift/2),48)];
    const shoulder=[x+d*5,y-2],elbow=[x+d*8,Math.min(47,y+1)];
    stroke([shoulder,elbow,end],ink,3);stroke([shoulder,elbow,end],iris,2);
    oval(...end,2,2,ink);oval(...end,1,1,cheek);
    oval(...shoulder,4,3,ink);oval(...shoulder,3,2,silver);
    p(shoulder[0]+2*d,y-1,gold);
  }
  // Silvery bob, swept ears and a ribbon that follows the head by one beat.
  const wind=walk?[0,1,2,2,0,-1][f]:cast?[1,0,-1,3,4,2][f]:sweep>1?2:0;
  oval(hx,hy,11,11,ink);oval(hx,hy,10,10,violet);
  const tie=hx-(side?8:6);
  for(const d of [0,1]){
    const curl=[[tie,hy-2],[tie-3,hy+d*4],[tie-5-wind,hy+7+d*3],[tie-10-wind,hy+8+d*3-wind],[tie-12-wind,hy+5+d*3-wind]];
    stroke(curl,ink,2);stroke(curl,d?iris:lilac,1);stroke(curl,d?lilac:silver);
  }
  for(const d of side?[-1]:[-1,1]){
    patch([[hx+d*6,hy-1],[hx+d*14,hy-3],[hx+d*11,hy+2],[hx+d*6,hy+4]],skin);
    line(hx+d*8,hy,hx+d*12,hy-2,0,cheek);
    p(hx+d*10,hy+2,gold);p(hx+d*10,hy+3,shine);
  }
  if(!rear){
    const face=hx+(side?2:0);
    oval(face,hy+1,8,8,ink);oval(face,hy+1,7,7,skin);oval(face+1,hy+2,6,6,cheek);
    for(const d of side?[-1]:[-1,1]){
      const ex=face+(side?2:3*d),ey=hy+3;
      if((down&&f>1)||(hit&&f<3)||(walk&&f===5)){
        stroke([[ex-1,ey],[ex,ey+1],[ex+1,ey]],ink);
      }else{
        oval(ex,ey,1,2,ink);line(ex-1,ey-2,ex+1,ey-2,0,ink);line(ex+d,ey-1,ex+d,ey+1,0,ink);
        p(ex+d*2,ey-2,ink);p(ex,ey-1,white);p(ex,ey+1,ocean);p(ex+d,ey+1,jade);
      }
      p(ex+2*d,ey+1,blush);p(ex+3*d,ey+1,blush);
    }
    const mx=face+(side?5:1);
    line(mx-1,hy+6,mx,hy+6,0,bronze);
    if(cast&&f===3)p(mx,hy+5,blush);
  }else{
    oval(hx,hy,10,10,iris);oval(hx,hy-2,9,8,lilac);
    stroke([[hx-7,hy+2],[hx-4,hy+5],[hx,hy+7],[hx+6,hy+3]],silver);
  }
  const cap=side?hx-2:hx;
  oval(cap,hy-5,10,6,ink);oval(cap,hy-5,9,5,lilac);oval(cap+1,hy-6,7,4,silver);
  stroke([[cap-8,hy-6],[cap-5,hy-9],[cap+1,hy-10],[cap+5,hy-9]],white);
  if(!rear){
    for(let i=0;i<3;i++){
      const tx=cap-8+5*i;
      const ends=[[tx+4,hy-6],[tx+2,hy-2],[tx-1,hy+(i===0?4:-2)]];
      stroke(ends,shadow,2);stroke(ends,lilac,1);stroke(ends,silver);
    }
    line(cap+4,hy-6,cap+9,hy-2,1,lilac);line(cap+4,hy-7,cap+9,hy-3,0,white);
  }
  moon(cap-6,hy-6,4);gem(cap-4,hy-9,2,blue,dew);
  if(rear)gem(hx,hy+8,3,gold,white);
  // The staff rotates around the hand, with four little rays on release.
  const swing=down?f*2:cast?[0,-2,-3,5,4,1][f]:hit?[-1,-3,-1,1,0,0][f]:1;
  const tipX=Math.min(54,ax+swing+2),tipY=ay-(down?12-2*f:11);
  const base=[ax-Math.round(swing*.6),Math.min(50,ay+8)];
  stroke([base,hand,[tipX,tipY]],ink,1);stroke([base,hand,[tipX,tipY]],amber);
  line(ax-1,ay,ax+1,ay,0,cheek);
  moon(tipX,tipY,5);gem(tipX+2,tipY-2,2,lake,dew);
  if(cast&&f>=2&&f<=4){
    const scale=f===3?3:2;
    for(const [a,b] of [[-5,-6],[0,-9],[6,-7],[7,1]]){
      const u=tipX+a,v=tipY+b;
      line(u,v-scale,u,v+scale,0,gold);line(u-1,v,u+1,v,0,shine);p(u,v,white);
    }
  }
  if(hit&&f===1)for(let i=0;i<img.length;i+=4)if(img[i+3]){img[i]=Math.min(255,img[i]+62);img[i+1]=Math.min(255,img[i+1]+24)}
  return frame(img);
}
await publish('muun_sheyn',draw);
