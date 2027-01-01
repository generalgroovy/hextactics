import {dirs,dist,key,type Hex,type Tile} from './model.ts';

export const solid=(t:Tile)=>t.ground==='tree'||t.ground==='wall';
export const add=(a:Hex,d:Hex):Hex=>({q:a.q+d.q,r:a.r+d.r});

/** Round all three cube coordinates before correcting the least reliable axis.
 * Fractional screen coordinates never enter the simulation. */
export function nearest(p:Hex):Hex{
 const s=-p.q-p.r;
 let q=Math.round(p.q),r=Math.round(p.r);
 const t=Math.round(s),dq=Math.abs(q-p.q),dr=Math.abs(r-p.r),ds=Math.abs(t-s);
 if(dq>dr&&dq>ds)q=-r-t;else if(dr>ds)r=-q-t;
 return {q,r};
}
export function direction(a:Hex,b:Hex):Hex{
 const delta={q:b.q-a.q,r:b.r-a.r};
 let best=dirs[0],value=-Infinity;
 for(const d of dirs){
  const n=(2*delta.q+delta.r)*d.q+(2*delta.r+delta.q)*d.r;
  if(n>value){best=d;value=n}
 }
 return best;
}
export function lerp(a:Hex,b:Hex,t:number):Hex{
 return {q:a.q+(b.q-a.q)*t,r:a.r+(b.r-a.r)*t};
}
export function sight(tiles:Map<string,Tile>,a:Tile,b:Tile):boolean{
 const n=dist(a,b);
 for(let i=1;i<n;i++){
  const m=tiles.get(key(nearest(lerp(a,b,i/n))));
  if(!m||solid(m)||m.height>=1+a.height+(b.height-a.height)*i/n)return false;
 }
 return true;
}
