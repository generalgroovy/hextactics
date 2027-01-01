import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readdir} from 'node:fs/promises';
import {cells,shifts} from '../app/forge/cells.ts';
import {pixels} from '../app/forge/spell-pixels.ts';
import {ribbon} from '../app/forge/field-hud.ts';
import {geometry,frame} from '../app/forge/projection.ts';
import {heroes} from '../lib/forge/content.ts';
import {battle,doors} from '../lib/forge/world.ts';
import {elements} from '../lib/forge/model.ts';
import {strip} from '../app/forge/stage-art.ts';

test('Entry poses and face badges include every directional sprite with no empty cells',async()=>{
 const ids=(await readdir('public/pixel/turns')).filter(n=>n.endsWith('.webp')).map(n=>n.slice(0,-5)).sort();
 assert.deepEqual(cells,ids);
 assert.equal(cells.length,132);
 for(const id of Object.keys(heroes)){
  assert.ok(cells.includes(id));assert.match(strip(id),/spritegen111$/);
  if(shifts[id]){
   assert.match(shifts[id],/^[0-4]{96}$/);
   for(let r=0;r<6;r++)assert.equal(shifts[id][16*r],'2');
  }
 }
 for(const [name,side,count] of [['portraits',64,1],['entry',100,2]] as const){
  const {data,info}=await sharp('public/pixel/field/'+name+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,16*side);
  assert.equal(info.height,side*Math.ceil(cells.length*count/16));
  for(let i=0;i<cells.length*count;i++){
   let size=0;
   for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const a=4*((Math.floor(i/16)*side+y)*info.width+i%16*side+x);
    if(data[a+3]>64)size++;
   }
   assert.ok(size>side*side*.03&&size<side*side,name+' '+i);
  }
 }
});

test('All six shots have distinct animated silhouettes and stable, repeatable colour frames',()=>{
 const shapes=new Set<string>();
 for(const e of [...elements,'steam','mud','ice'] as const){
  const frames=new Set<string>();
  for(let k=0;k<12;k++){
   const cell=pixels(e,k);
   assert.equal(cell.length,1024);
   assert.ok(cell.every(p=>p>=-1&&p<=5));
   assert.ok(cell.includes(5)&&cell.includes(0),e);
   assert.deepEqual(cell,pixels(e,k));
   frames.add(cell.join(','));
   if(!k&&e!=='mud'&&e!=='ice')shapes.add(Array.from(cell,p=>Number(p>=0)).join(''));
  }
  assert.ok(frames.size>=3,e);
 }
 assert.equal(shapes.size,7);
});
test('Health plates glide as two fighters exchange ranks without jumping between sides',()=>{
 const still={x:0,y:0};
 for(const scale of [.5,.82,1,1.3]){
  for(const [dx,dy] of [[1,0],[.5,1],[0,1]]){
   let last;
   for(let i=-105;i<=105;i++){
    const plate=ribbon(still,[still,{x:i*dx,y:62+i*dy}],scale);
    if(last){
     assert.ok(Math.abs(plate.x-last.x)<2);
     assert.ok(Math.abs(plate.unit-last.unit)<.05);
    }
    last=plate;
   }
  }
 }
});

test('Full parties keep separate health ribbons across every starting layout and elevation',()=>{
 const seats=Object.values(heroes).slice(0,8).map((h,i)=>({seat:i,hero:h.id,allies:[],kit:h.kit,perks:[]}));
 for(const seed of ['FIRE','TIDE','BASALT'])for(let floor=1;floor<=9;floor++)for(const d of doors(seed,floor,2)){
  if(d.kind==='camp')continue;
  const b=battle(seed,d,seats),g=geometry(b),bodies=b.units.map(g.place);
  for(const [w,h] of [[547,370],[746,420],[886,590],[1024,490],[1366,573],[1920,865]]){
   const cam=frame({w,h},g.bounds);
   const tags=bodies.map(p=>ribbon(p,bodies,cam.scale));
   for(const [i,t] of tags.entries()){
    for(const z of tags.slice(i+1)){
     const gap=t.unit+z.unit;
     assert.ok(Math.abs(t.x-z.x)>31*gap||Math.abs(t.y-z.y)>9*gap,d.title);
    }
    assert.ok(Math.abs(t.x-bodies[i].x)<20);
    assert.ok(Math.abs(t.y-cam.y)*cam.scale+10*t.unit*cam.scale<h/2);
   }
  }
 }
});
