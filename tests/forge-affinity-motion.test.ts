import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {heroes} from '../lib/forge/content.ts';
import {actorClock} from '../lib/actor-clock.ts';
import {footing} from '../app/forge/footing.ts';
import {carve,inks,shimmer,sliceAt} from '../app/forge/affinity-art.ts';
import {elements} from '../lib/forge/model.ts';

test('Every portrait gets the same element ordering and same lit rim at both scales',()=>{
 const represented=new Set<string>();
 for(const h of Object.values(heroes)){
  for(const small of [true,false]){
   const w=small?64:200,light=new Set<string>();
   const brush={
    fillStyle:'',globalAlpha:1,clearRect(){},
    fillRect(x:number,y:number,width:number,height:number){
     assert.ok([x,y,width,height].every(Number.isFinite));
     for(const [i,e] of h.elements.entries())if(this.fillStyle===inks[e][4]&&x>=0&&x<w&&sliceAt(x*200/w,h.elements.length)===i)light.add(e);
    }
   };
   const c=brush as unknown as CanvasRenderingContext2D;
   carve(c,h.elements,small);
   assert.equal(light.size,h.elements.length,h.id);
   for(const [i,e] of h.elements.entries()){
    represented.add(e);
    assert.equal(sliceAt(4+(i+.5)*192/h.elements.length,h.elements.length),i);
   }
   if(!small)for(const ms of [-400,-20,0,180,405]){
    shimmer(c,h.elements,1000+ms,ms);
    assert.equal(c.globalAlpha,1);
   }
  }
 }
 assert.deepEqual(represented,new Set(elements));
});

test('Planted idle poses use the same release and frame times as the original sheets',()=>{
 for(const [id,offsets] of Object.entries(footing)){
  assert.ok(heroes[id]);
  const plain=actorClock(id,'idle',400),steady=actorClock(id,'idle',400,offsets);
  assert.notEqual(plain.name,steady.name);
  assert.deepEqual(plain.frames,steady.frames);
  assert.equal(plain.duration,steady.duration);
  assert.equal(offsets.length,steady.frames.length);
  assert.equal(offsets[0],0);
  for(const [i,dx] of offsets.entries()){
   assert.ok(Math.abs(dx-offsets[(i+1)%16])<=1);
   if(!dx)continue;
   const x=steady.frames[i].position.toFixed(5)+'%';
   assert.ok(steady.css.includes('calc('+x+(dx>0?' - ':' + ')+Math.abs(dx)+'px)'));
  }
  assert.ok(!plain.css.includes('calc('));
  assert.equal(actorClock(id,'cast',400).frames[8].at,400);
 }
});

test('Planted boots line up with the first drawing on the actual showcase sheets',async()=>{
 for(const [id,offsets] of Object.entries(footing)){
  const {data,info}=await sharp('public/pixel/showcase/'+id+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,200*16);
  // Compare silhouette and shading below the ankles. Ignore the margins
  // and small changes in shadows to avoid following an animated cloak.
  for(const [i,dx] of offsets.entries()){
   function error(shift:number){
    let score=0;
    for(let y=146;y<=168;y+=2)for(let x=14;x<186;x++){
     const a=(y*info.width+x)*4,b=a+4*(200*i+shift);
     if(data[a+3]<120&&data[b+3]<120)continue;
     score+=Math.abs(data[a+3]-data[b+3])+Math.abs(data[a+1]-data[b+1]);
    }
    return score;
   }
   const base=error(0),best=Math.min(...[-3,-2,-1,0,1,2,3].map(error));
   assert.equal(error(dx),best<.83*base?best:base,id+' idle '+i);
  }
 }
});
