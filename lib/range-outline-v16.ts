import {surfacePoint,ELEVATION_STEP,TILE_HALF_WIDTH,TILE_HALF_HEIGHT,type HexPoint,type ScreenPoint} from './battlefield-geometry.ts';

const adjacent=[{q:1,r:-1},{q:1,r:0},{q:0,r:1},{q:-1,r:1},{q:-1,r:0},{q:0,r:-1}] as const;
const key=(point:HexPoint)=>`${point.q},${point.r}`;
export type RangeEdge={cell:HexPoint;edge:number;from:ScreenPoint;to:ScreenPoint};

export type HeightAt=(point:HexPoint)=>number;
const flat=()=>0;
const neighbour=(p:HexPoint,edge:number)=>({q:p.q+adjacent[edge].q,r:p.r+adjacent[edge].r});

/** The two front neighbours can hide different amounts of the floor. Keep the
 * step at the centre, otherwise the focus ring cuts diagonally across a ledge.
 * Hexes in the simulation have two elevations. All dimensions are world units. */
function face(cell:HexPoint,heightAt:HeightAt){
  const level=heightAt(cell),{x,y}=surfacePoint(cell,level);
  const w=TILE_HALF_WIDTH,h=TILE_HALF_HEIGHT;
  const cut=(edge:number)=>Math.max(0,heightAt(neighbour(cell,edge))-level)*ELEVATION_STEP;
  const r=cut(2),l=cut(3);
  const vertices=[
    {x,y:y-h},{x:x+w,y:y-h/2},{x:x+w,y:y+h/2-r},
    {x,y:y+h-r},{x,y:y+h-l},{x:x-w,y:y+h/2-l},{x:x-w,y:y-h/2}
  ];
  return {x,y,level,vertices};
}

export function visibleHex(cell:HexPoint,heightAt:HeightAt,inset=0):string{
  const {x,y,vertices}=face(cell,heightAt);
  const sx=1-inset/TILE_HALF_WIDTH,sy=1-inset/TILE_HALF_HEIGHT;
  return vertices.filter((v,i)=>i!==4||v.y!==vertices[3].y)
    .map(v=>(x+(v.x-x)*sx)+' '+(y+(v.y-y)*sy)).join(',');
}

/** Suppress shared edges on a level surface. On a drop, keep the high lip
 * once. The lower cell must never paint a second line at the cliff base.
 * Read the entire board, including neighbours outside the highlighted set. */
export function rangeBoundaryEdges(points:readonly HexPoint[],heightAt:HeightAt=flat):RangeEdge[] {
  const unique=new Map(points.map(point=>[key(point),point])),edges:RangeEdge[]=[];
  for(const cell of unique.values()){
    const {level,vertices:v}=face(cell,heightAt);
    const add=(edge:number,from:ScreenPoint,to:ScreenPoint)=>{
      const other=neighbour(cell,edge);
      if(unique.has(key(other))&&heightAt(other)>=level)return;
      edges.push({cell,edge,from,to});
    };
    add(0,v[0],v[1]);add(1,v[1],v[2]);add(2,v[2],v[3]);
    // The short vertical seam belongs to the taller front neighbour.
    if(v[3].y!==v[4].y)add(v[3].y<v[4].y?2:3,v[3],v[4]);
    add(3,v[4],v[5]);add(4,v[5],v[6]);add(5,v[6],v[0]);
  }
  return edges;
}

export function rangeBoundaryPath(points:readonly HexPoint[],heightAt?:HeightAt,outerOnly=false):string {
  // Collapse warnings describe one safe perimeter. An internal elevation
  // step must never look like the edge of that safe zone.
  const inside=outerOnly?new Set(points.map(key)):undefined;
  let previous:RangeEdge|undefined,path='';
  for(const segment of rangeBoundaryEdges(points,heightAt)){
    const {cell,edge,from,to}=segment;
    if(inside?.has(key(neighbour(cell,edge))))continue;
    if(previous?.cell!==cell||previous.edge!==edge)path+='M'+from.x+' '+from.y;
    path+='L'+to.x+' '+to.y;
    previous=segment;
  }
  return path;
}
