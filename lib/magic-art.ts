/** Order of the rows in public/art/arcana.png. Each bank has the same row order. */
export const MATERIALS=['fire','water','air','earth','light','dark','lightning','ice','storm','metal','radiance','void','steam'] as const;
export type MagicMaterial=typeof MATERIALS[number];

export function magicRow(material:string,stage:'flight'|'burst'|'field'){
 const row=MATERIALS.findIndex(kind=>kind===material);
 return row<0?-1:row+MATERIALS.length*(stage==='flight'?0:stage==='burst'?1:2);
}

type Tile={q:number;r:number};
/** One material accent for a small patch. In broad pools, spread the remaining
 * accents away from each other. Locked to the field, never to the camera. */
export function fieldAccents(regions:readonly {cells:readonly Tile[]}[]){
 const marks=new Set<string>();
 const gap=(u:Tile,v:Tile)=>Math.max(Math.abs(u.q-v.q),Math.abs(u.r-v.r),Math.abs(u.q+u.r-v.q-v.r));
 for(const {cells} of regions){
  if(!cells.length)continue;
  const mean=cells.reduce((p,c)=>({q:p.q+c.q/cells.length,r:p.r+c.r/cells.length}),{q:0,r:0});
  const order=[...cells].sort((a,b)=>a.r-b.r||a.q-b.q);
  const chosen=[order.reduce((a,b)=>gap(a,mean)<=gap(b,mean)?a:b)];
  while(chosen.length<Math.min(5,Math.ceil(cells.length/5))){
   const score=(c:Tile)=>Math.min(...chosen.map(x=>gap(c,x)));
   const next=order.reduce((a,b)=>score(a)>=score(b)?a:b);
   if(score(next)<2)break;
   chosen.push(next);
  }
  for(const c of chosen)marks.add(c.q+','+c.r);
 }
 return marks;
}
