import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {heroes} from '../lib/forge/content.ts';
const PLAYABLE_CHAMPIONS=Object.values(heroes);
import {HEX_FACINGS,TURN_ACTIONS,turnRow} from '../lib/turn-animation.ts';
import {weaponIds} from '../lib/forge/weapons.ts';
import {armPose,faceMask,form,iconPose,rasterWeapon,type Stamp} from '../lib/forge/weapon-rig.ts';

test('six different pixel silhouettes and a bow that draws before the release beat',()=>{
 const shapes=new Set<string>();
 for(const id of weaponIds){
  const stamp=rasterWeapon(iconPose(id));
  assert.ok(stamp.width>12&&stamp.height>20,id);
  const alpha=Uint8Array.from(stamp.pixels,n=>n>>>24);
  assert.ok(alpha.every(n=>n===0||n===255),id);
  shapes.add(Buffer.from(alpha).toString('base64'));
 }
 assert.equal(shapes.size,weaponIds.length);
 for(const d of HEX_FACINGS){
  const row=turnRow('cast',d);
  assert.equal(armPose('s_wayne','bow',row,6)?.pull,true);
  assert.equal(armPose('s_wayne','bow',row,8)?.pull,false);
  assert.equal(armPose('s_wayne','bow',row,8)?.flare,3);
  assert.equal(armPose('s_wayne','bow',row,15)?.flare,0);
 }
 assert.equal(armPose('missing','bow',0,0),undefined);
});

test('each weapon stays on the hand, visible and inside its own cel for every champion, angle and beat',async()=>{
 const cache=new Map<string,Stamp>();
 let checked=0;
 for(const {id} of PLAYABLE_CHAMPIONS){
  const file=fileURLToPath(new URL('../public/pixel/turns/'+id+'.webp',import.meta.url));
  const body=await sharp(file).ensureAlpha().extractChannel(3).raw().toBuffer();
  for(const action of TURN_ACTIONS)for(const d of HEX_FACINGS){
   const row=turnRow(action,d),poses=new Map(weaponIds.map(weapon=>[weapon,new Set<string>()]));
   for(let f=0;f<16;f++){
    const src=row*100*1600+f*100;
    for(const weapon of weaponIds){
     const key=[id,weapon,action,d,f].join(' ');
     const p=armPose(id,weapon,row,f)!;
     assert.ok(body[src+p.y*1600+p.x],key+' missing wrist');
     const transform=form(p),mask=faceMask(p,row);
     const stamp=cache.get(transform.key)??rasterWeapon(p,transform);
     cache.set(transform.key,stamp);
     const {width,height,pixels}=stamp,x=p.x+stamp.left,y=p.y+stamp.top;
     poses.get(weapon)!.add(p.x+'/'+p.y+'/'+p.tilt);
     assert.ok(x>=1&&y>=1&&x+width<100&&y+height<100,key+' crosses into another cell');
     assert.ok(action==='defeat'||y+height<=85,key+' crosses into health gauge');
     let visible=0,ink=0;
     for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      if(!pixels[j*width+i])continue;
      ink++;
      const below=p.behind||(mask&&y+j<mask.height&&x+i>=mask.x&&x+i<mask.x+mask.width);
      if(!below||!body[src+(y+j)*1600+x+i])visible++;
     }
     assert.ok(visible>=45&&visible>=ink*.25,key+' hidden by body');
     checked++;
    }
   }
   for(const [weapon,seen] of poses)assert.ok(seen.size>=3,id+' '+weapon+' '+action+' '+d+' static');
  }
  if(cache.size>2400)cache.clear();
 }
 assert.equal(checked,PLAYABLE_CHAMPIONS.length*6*5*16*6);
});
