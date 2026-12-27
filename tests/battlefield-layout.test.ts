import test from 'node:test';
import assert from 'node:assert/strict';
import {surfacePoint,TILE_STEP_X,TILE_STEP_Y,TILE_HALF_HEIGHT,battlefieldModelSize} from '../lib/battlefield-geometry.ts';
import {arrangeFighters,calloutSpace,intersects,type Rect,type Fighter} from '../lib/battlefield-layout.ts';

function disjoint(rects:Rect[]){
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
    assert.ok(!intersects(rects[i],rects[j],2),'overlap between '+i+' and '+j);
  }
}
const hexes=[[0,0],[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1],[1,1],[2,0],[0,2],[-1,2],[-2,2],[-2,1],[-2,0],[-1,-1],[0,-2]];
const builds=['small','middle','large','lesser','standard','greater'] as const;
function party(seed:number,count:number){
  return hexes.slice(0,count).map(([q,r],i)=>({
    id:'unit'+i,body:seed%7===0?'large' as const:builds[(seed+5*i)%6],
    ...surfacePoint({q,r},(seed>>i%5)&1),compact:i!==0&&i!==5,cover:i===5
  }));
}
test('increasing terrain pitch leaves unopposed models and true targeting scale independent',()=>{
  assert.equal(TILE_STEP_X,220);
  assert.equal(2*TILE_HALF_HEIGHT,150);
  assert.equal(TILE_STEP_Y,112.5);
  for(const body of builds){
    const fighter={id:'a',body,compact:false,x:0,y:0};
    for(const scale of [.8,1.3,1.9,3]){
      const p=arrangeFighters([fighter],scale).get('a')!;
      assert.equal(p.size,battlefieldModelSize(body));
      assert.ok(p.size*.92/TILE_STEP_X<.92);
    }
  }
});
test('packed squads reserve independent silhouettes and vitals through heights, sizes and camera changes',()=>{
  for(const seed of Array.from({length:32},(_,i)=>i)){
    for(const count of [2,6,9,16]){
      const actors=party(seed,count);
      for(const scale of [.82,1.45,2.2,3.8]){
        const places=arrangeFighters(actors,scale);
        assert.equal(places.size,count);
        assert.deepEqual(places,arrangeFighters([...actors].reverse(),scale),'seats must agree regardless of local display order');
        disjoint([...places.values()]);
        for(const actor of actors){
          const p=places.get(actor.id)!;
          assert.ok(p.size>0);
          assert.ok(p.bottom>actor.y+p.dy+p.bar+10*p.scale);
          assert.ok(p.top<actor.y+p.dy-p.size*.81);
          if(actor.body==='large'||actor.body==='middle'){
            for(const other of actors)if(other.body===(actor.body==='large'?'middle':'small'))assert.ok(p.size>places.get(other.id)!.size);
          }
        }
      }
    }
  }
});
test('two walkers swapping places remain separate even at the exact crossing',()=>{
  const units=party(13,9);
  for(let n=0;n<=60;n++){
    const step: Fighter[]=units.map((u,i)=>i>1?u:{...u,x:400+(i===0?1:-1)*8*(n-30),y:310});
    disjoint([...arrangeFighters(step,1.45).values()]);
  }
});
test('simultaneous damage and status tags use free space and never obscure another unit or tag',()=>{
  const actors=party(7,9),places=arrangeFighters(actors,1.3);
  const frame={left:-360,right:1300,top:-320,bottom:810};
  const book=calloutSpace(frame,places.values());
  const rects=[...places.values()] as Rect[];
  for(const [,p] of places)for(const width of [115,150]){
    const tag=book({x:(p.left+p.right)/2,y:p.top-32},width,62);
    assert.ok(tag);
    assert.ok(tag.rect.left>=frame.left&&tag.rect.right<=frame.right&&tag.rect.top>=frame.top&&tag.rect.bottom<=frame.bottom);
    rects.push(tag.rect);
  }
  disjoint(rects);
  assert.equal(book({x:0,y:0},2000,900),undefined);
});
