import test from 'node:test';
import assert from 'node:assert/strict';
import {surfacePoint,TILE_HALF_HEIGHT as h,TILE_HALF_WIDTH as w,ELEVATION_STEP as step} from '../lib/battlefield-geometry.ts';
import {rangeBoundaryEdges,rangeBoundaryPath,visibleHex} from '../lib/range-outline-v16.ts';
import {fieldRegions} from '../lib/element-clarity-v22.ts';
import type {SimCell} from '../lib/tactics-v16.ts';

const p={q:0,r:0},right={q:0,r:1},left={q:-1,r:1};
const ring=(path:string)=>path.split(',').map(p=>p.split(' ').map(Number));

test('the front row hides only the corresponding half of the rear tile, including the hover target',()=>{
 for(const level of [0,1])for(const l of [0,1])for(const r of [0,1]){
  const at=({q,r:row}:typeof p)=>row===1?q===0?r:l:level;
  const {x,y}=surfacePoint(p,level);
  const a=ring(visibleHex(p,at));
  assert.deepEqual(a[0],[x,y-h]);
  const dr=Math.max(0,r-level)*step,dl=Math.max(0,l-level)*step;
  assert.deepEqual(a[2],[x+w,y+h/2-dr]);
  assert.deepEqual(a.at(-2),[x-w,y+h/2-dl]);
  assert.deepEqual(a.slice(3,-2),dr===dl?[[x,y+h-dr]]:[[x,y+h-dr],[x,y+h-dl]]);
  const edges=rangeBoundaryEdges([p],at);
  for(const [i,edge] of edges.entries()){
   assert.deepEqual([edge.from.x,edge.from.y],a[i]);
   assert.deepEqual([edge.to.x,edge.to.y],a[(i+1)%a.length]);
  }
 }
});

test('range and field boundaries keep the upper lip without marking the cliff base',()=>{
 const height=(c:typeof p)=>Number(c.r===0),a=surfacePoint(p,1);
 const steps=rangeBoundaryEdges([p,left,right],height);
 const lip=steps.filter(e=>e.cell===p&&(e.edge===2||e.edge===3));
 assert.equal(lip.length,2);
 assert.equal(lip[0].to.y,a.y+h);
 assert.equal(steps.filter(e=>e.cell===right&&e.edge===5).length,0);
 assert.equal(steps.filter(e=>e.cell===left&&e.edge===0).length,0);
 assert.equal(rangeBoundaryEdges([p,left,right]).length,12);
 assert.equal(rangeBoundaryPath([p,left,right],height,true).split('M').length-1,12);
 const bare={biome:'plain',terrain:'plain',well:false,height:0} as const;
 const fields:SimCell[]=[{...bare,...p,terrain:'fire',elements:['fire'],ttl:1},{...bare,...right,height:1}];
 assert.equal(fieldRegions(fields)[0].path,rangeBoundaryPath([p],c=>Number(c.r===1&&c.q===0)));
});
