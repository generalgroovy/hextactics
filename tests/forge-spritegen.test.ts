import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import {heroes} from '../lib/forge/content.ts';
import {stature} from '../lib/forge/appearance.ts';
import {footing} from '../app/forge/footing.ts';
import {grips} from '../lib/forge/weapon-grips.ts';

test('every battle cel has room to move, a connected hand and consistent combat scale',async()=>{
 const heights:Record<string,number[]>={Small:[],Medium:[],Large:[]};
 for(const {id,race} of Object.values(heroes)){
  const {cell,label}=stature(id);
  const {data,info}=await sharp('public/pixel/turns/'+id+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height],[1600,3000],id);
  const hand=Buffer.from(grips[id],'base64');
  assert.equal(hand.length,30*16*2);
  for(let row=0;row<30;row++){
   let previous=0;
   for(let f=0;f<16;f++){
    const frame=id+' row '+row+' frame '+f;
    const origin=4*(100*row*info.width+100*f)+3,offset=32*row+2*f;
    const xHand=hand[offset],yHand=hand[offset+1];
    assert.ok(xHand<100&&yHand<100&&data[origin+4*(info.width*yHand+xHand)],frame+' grip');
    let head=100,foot=0,area=0,left=100,right=0;
    for(let y=0;y<100;y++)for(let x=0;x<100;x++){
     const i=origin+4*(y*info.width+x);
     if(!data[i])continue;
     area++;
     left=Math.min(x,left);right=Math.max(x,right);
     // Measure the solid outline. A stray spark is not a toe or a horn.
     if(x<=97&&data[i+4]&&data[i+8]){head=Math.min(head,y);foot=Math.max(foot,y)}
    }
    assert.ok(area>1500&&left>=2&&right<=97&&head>=2&&foot<=96,frame+' bounds');
    if(row<6)heights[label].push(Math.round((foot-head+1)*cell/100));
    else if(row<12){
     const low=race==='Frogfolk'?76:footing[id]?79:78;
     assert.ok(foot>=low&&foot<=82,frame+' foot '+foot);
     if(f)assert.ok(Math.abs(area/previous-1)<.08,frame+' stride');
     previous=area;
    }
   }
  }
 }
 assert.ok(Math.max(...heights.Small)+3<=Math.min(...heights.Medium));
 assert.ok(Math.max(...heights.Medium)+3<=Math.min(...heights.Large));
});

// Look at the actual game pixels. An attractive source drawing can still
// become tiny, lose its feet, or turn into a flat icon during packing.
test('all roster portraits retain the class proportions, palette and foot line',async()=>{
 const ranges:Record<string,number[]>={Small:[],Medium:[],Large:[]};
 for(const id of Object.keys(heroes)){
  const {height,label}=stature(id);
  const data=await sharp('public/pixel/showcase/'+id+'.webp').extract({left:0,top:0,width:200,height:200}).ensureAlpha().raw().toBuffer();
  const palette=new Set<number>();
  let l=200,r=0,t=200,b=0;
  for(let i=0;i<data.length;i+=4)if(data[i+3]){
   const x=i/4%200,y=Math.floor(i/800);
   palette.add(data.readUInt32LE(i));
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  assert.ok(palette.size>160,id+' lost its painted palette');
  const h=b-t+1,w=r-l+1;
  assert.ok(Math.abs(h-2*height)<=8,id+' has the wrong stature');
  assert.ok(w/h>.68&&w/h<1.24,id+' lost its proportions');
  if(footing[id])assert.equal(b,164,id+' foot line');
  ranges[label].push(h);
 }
 assert.ok(Math.max(...ranges.Small)<Math.min(...ranges.Medium));
 assert.ok(Math.max(...ranges.Medium)<Math.min(...ranges.Large));
});

test('Seakin keep two compact feet, a blue silhouette and a grounded stride in every direction',async()=>{
 const seakin=Object.values(heroes).filter(h=>h.race==='Seakin');
 assert.deepEqual(seakin.map(h=>h.id).sort(),['dash_kins','ler_ahh','oh_tipi']);
 for(const {id} of seakin){
  // Compare the two silhouettes at the instep. A fused lower body,
  // flared fins or an orphaned toe should all fail this check.
  const toes=await sharp('public/pixel/showcase/'+id+'.webp')
   .extract({left:0,top:154,width:200,height:11}).ensureAlpha().extractChannel(3).raw().toBuffer();
  const spans:number[]=[];
  let occupied=false;
  for(let x=0;x<200;x++){
   let height=0;
   for(let y=0;y<11;y++)if(toes[y*200+x])height++;
   if(height>=2){
    if(!occupied)spans.push(0);
    spans[spans.length-1]++;
   }
   occupied=height>=2;
  }
  assert.equal(spans.length,2,id+' separate feet');
  assert.ok(spans.every(width=>width>=18&&width<=34),id+' oversize or missing forefoot');
  const {data,info}=await sharp('public/pixel/turns/'+id+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(let d=0;d<6;d++){
   let blue=0;
   for(let y=10;y<49;y++)for(let x=10;x<90;x++){
    const i=4*((d*100+y)*info.width+x);
    if(data[i+3]&&data[i+2]>data[i]+44&&data[i+2]>data[i+1]+11&&data[i+2]>120)blue++;
   }
   assert.ok(blue>=25,id+' lost its blue in view '+d);
   for(let f=0;f<16;f++){
    // Ignore heel dust and the black outline. Check the lowest blue
    // pixel against the same floor line in all movement frames.
    let low=0;
    for(let y=72;y<100;y++)for(let x=0;x<100;x++){
     const i=4*(((6+d)*100+y)*info.width+100*f+x);
     if(data[i+3]&&data[i+2]>data[i]+28&&data[i+2]>data[i+1]+7&&data[i+2]>80)low=y;
    }
    assert.ok(low>=78&&low<=82,id+' footing in '+d+' / '+f+' at '+low);
   }
  }
 }
});
