import {battlefieldModelSize,TILE_STEP_X,TILE_STEP_Y,type ModelSize,type ScreenPoint} from './battlefield-geometry.ts';

type Point=ScreenPoint;
export type Rect={left:number;top:number;right:number;bottom:number};
export type Fighter=Point&{id:string;body:ModelSize;compact:boolean;cover?:boolean};
export type Place=Rect&{dx:number;dy:number;size:number;bar:number;scale:number;compact:boolean};

export function intersects(a:Rect,b:Rect,pad=0){
  return a.left<b.right+pad && a.right+pad>b.left && a.top<b.bottom+pad && a.bottom+pad>b.top;
}

// While walking or being pushed, CSS follows the real paths. Sample their
// transforms in one read pass. Apply only temporary presentation offsets in
// the second pass, without changing input, routes, or the simulation clock.
export function trackMovingFigures(svg:SVGSVGElement,fighters:Fighter[],base:Map<string,Place>,unitsPerPixel:number){
  const badges=new Map([...svg.querySelectorAll<SVGGElement>('[data-badge-place]')].map(g=>[g.dataset.badgePlace!,g]));
  const moving=[...svg.querySelectorAll<SVGGElement>('[data-figure-place]')].map(node=>({
    node,origin:node.parentElement as unknown as SVGGElement,id:node.dataset.figurePlace!,badge:badges.get(node.dataset.figurePlace!)
  }));
  if(!moving.length||typeof svg.getScreenCTM!=='function')return;
  let handle=0,last='';
  const tick=()=>{
    handle=requestAnimationFrame(tick);
    const m=svg.getScreenCTM();
    if(!m||!m.a||!m.d)return;
    const points=new Map<string,Point>();
    for(const {origin,id} of moving){
      const p=origin.getScreenCTM();
      if(!p)return;
      points.set(id,{x:(p.e-m.e)/m.a,y:(p.f-m.f)/m.d});
    }
    const key=[...points.values()].map(p=>Math.round(p.x*.5)+','+Math.round(p.y*.5)).join('/');
    if(last===key)return;
    last=key;
    const live=arrangeFighters(fighters.map(a=>({...a,...points.get(a.id)})),unitsPerPixel);
    for(const {node,badge,id} of moving){
      const p=live.get(id)!,b=base.get(id)!;
      node.style.transform='translate('+p.dx+'px,'+p.dy+'px) scale('+(p.size/b.size)+')';
      if(badge)badge.style.transform='translate('+(p.dx-b.dx)+'px,'+(p.dy+p.bar)+'px)';
    }
  };
  tick();
  return ()=>{
    cancelAnimationFrame(handle);
    // Only remove the transient CSS layer. React may already have written
    // the next phase's SVG attributes by the time this cleanup runs.
    for(const {node,badge} of moving){
      node.style.removeProperty('transform');
      badge?.style.removeProperty('transform');
    }
  };
}

// Reserve the whole painted silhouette, its team marker and its health badge.
// Coordinates here are in projected world space, including terrain elevation.
// Labels have a readable screen-size floor, while models use world dimensions.
export function arrangeFighters(actors:readonly Fighter[],unitsPerPixel:number):Map<string,Place>{
  const sorted=[...actors].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const items=sorted.map(a=>{
    const scale=Math.min(2.42,Math.max(1.02,unitsPerPixel*1.08));
    const natural=battlefieldModelSize(a.body);
    return {...a,scale,natural,size:natural,dx:0,dy:0,bar:0,left:0,right:0,top:0,bottom:0};
  });
  type Item=typeof items[number];
  const move=(a:Item,dx:number,dy:number)=>{
    a.dx=dx; a.dy=dy;
    const x=a.x+dx,y=a.y+dy;
    // Keep the team shape just behind the feet. At long camera distances
    // use a short badge instead of extending a horizontal bar into a neighbour.
    a.bar=Math.round(Math.max(a.size*.092,15)+14*a.scale);
    const half=Math.max(a.size*.46+4,(a.compact?16:a.cover?52:33)*a.scale);
    a.left=x-half;a.right=x+half;a.top=y-Math.ceil(a.size*.82)-4;
    a.bottom=y+a.bar+(a.compact?17:16)*a.scale+2;
  };
  const maxX=TILE_STEP_X*.146,maxY=TILE_STEP_Y*.18;
  const clamp=(n:number,v:number)=>Math.max(-v,Math.min(v,n));
  // Give adjacent fighters equal room on opposite sides of the common
  // edge. Only shrink a crowded pair after exhausting its available space.
  const pad=5;
  for(let pass=0;pass<15;pass++){
    for(const a of items)move(a,0,9);
    const blocked=new Set<Item>();
    for(let round=0;round<10;round++){
      blocked.clear();
      for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
        const a=items[i],b=items[j];
        if(!intersects(a,b,pad))continue;
        blocked.add(a);blocked.add(b);
        const left=a.x+a.dx<=b.x+b.dx?a:b,right=left===a?b:a;
        const upper=a.top+a.bottom<=b.top+b.bottom?a:b,lower=upper===a?b:a;
        const w=left.right-right.left+pad+1,h=upper.bottom-lower.top+pad+1;
        if(w/(maxX*2)<h/(maxY*2)){
          move(left,clamp(left.dx-w/2,maxX),left.dy);
          move(right,clamp(right.dx+w/2,maxX),right.dy);
        }else{
          move(upper,upper.dx,clamp(upper.dy-h/2-9,maxY)+9);
          move(lower,lower.dx,clamp(lower.dy+h/2-9,maxY)+9);
        }
      }
      if(!blocked.size)break;
    }
    if(!blocked.size)break;
    for(const a of blocked){
      if(pass>=2&&!a.cover&&unitsPerPixel>1.55)a.compact=true;
      a.size=Math.max(Math.round(a.natural*.475),Math.floor(a.size*.93));
    }
  }
  // A single, open small fighter must never appear bigger than the
  // middleweight standing in a group across the board. Tighten only the
  // classes affected. These final reductions cannot create a new collision.
  for(const order of [['large','middle','small'],['greater','standard','lesser']] as const){
    let limit=Infinity;
    for(const body of order){
      const peers=items.filter(a=>a.body===body);
      const least=Math.min(limit,...peers.map(a=>a.size));
      for(const a of peers)a.size=Math.min(a.size,limit,Math.floor(least*1.1));
      limit=Math.floor(least*.89);
    }
  }
  // Opposing walkers can pass through exactly the same projected position.
  // Search outward for a free passing lane instead of painting one on top.
  const out=new Map<string,Place>();
  const taken:Rect[]=[];
  for(const a of items){
    move(a,a.dx,a.dy);
    const free=()=>!taken.some(b=>intersects(a,b,3));
    if(!free()){
      const x=a.dx,y=a.dy;
      find:for(let radius=8;;radius+=8){
        for(let i=0;i<16;i++){
          const angle=(i%2===0?i/2:-(i+1)/2)*Math.PI/8;
          move(a,x+Math.round(Math.cos(angle)*radius),y+Math.round(Math.sin(angle)*radius));
          if(free())break find;
        }
      }
    }
    const {dx,dy,size,scale,compact,bar,left,right,top,bottom}=a;
    const place={dx,dy,size,scale,compact,bar,left,right,top,bottom};
    taken.push(place);out.set(a.id,place);
  }
  return out;
}

// Effects that describe a unit share the same exclusion map as health.
// A slot is claimed once, so simultaneous status and damage cannot collide.
export function calloutSpace(frame:Rect,actors:Iterable<Rect>){
  const taken=[...actors];
  return (origin:Point,width:number,height:number,side=false)=>{
    const w=width/2,h=height/2;
    const minX=frame.left+w+4,maxX=frame.right-w-4;
    const minY=frame.top+h+4,maxY=frame.bottom-h-4;
    if(minX>maxX||minY>maxY)return;
    const startX=Math.max(minX,Math.min(maxX,origin.x));
    const startY=Math.max(minY,Math.min(maxY,origin.y));
    const options:Point[]=[{x:startX,y:startY}];
    for(const t of taken){
      const x=Math.max(minX,Math.min(maxX,(t.left+t.right)/2));
      const y=Math.max(minY,Math.min(maxY,(t.top+t.bottom)/2));
      for(const edge of [t.left-w-6,t.right+w+6])options.push({x:edge,y:startY},{x:edge,y});
      for(const edge of [t.top-h-6,t.bottom+h+6])options.push({x:startX,y:edge},{x,y:edge});
    }
    const score=(p:Point)=>(p.x-startX)**2*(side?1:1.75)+(p.y-startY)**2*(side?1.7:1);
    options.sort((a,b)=>score(a)-score(b));
    for(const p of options){
      if(p.x<minX||p.x>maxX||p.y<minY||p.y>maxY)continue;
      const rect={left:p.x-w,right:p.x+w,top:p.y-h,bottom:p.y+h};
      if(taken.some(b=>intersects(rect,b,4)))continue;
      taken.push(rect);return {...p,rect};
    }
  };
}
