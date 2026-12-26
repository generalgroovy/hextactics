import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';
import {hexFacing,routePose,HEX_FACINGS,TURN_ACTIONS,turnRow} from '../lib/turn-animation.ts';
import {fileURLToPath} from 'node:url';

test('each edge of a winding path uses the correct painted view and lands exactly',()=>{
 const path=[{q:0,r:0}];
 for(const [i,[q,r]] of [[0,1],[1,0],[1,-1],[0,-1],[-1,0],[-1,1]].entries()){
  const prev=path[i],to={q:prev.q+q,r:prev.r+r};
  path.push(to);assert.equal(hexFacing(prev,to),HEX_FACINGS[i]);
 }
 for(let i=0;i<6;i++){
  const pose=routePose(path,(i+.5)/6);assert.equal(pose.edge,i);assert.equal(pose.facing,HEX_FACINGS[i]);
  assert.equal(routePose(path,i/6).travel,i);
 }
 assert.equal(routePose(path,1).travel,6);assert.equal(routePose([path[0]],.5,7).facing,7);
});
test('all combatants have six different drawings per action, including under reflection',async()=>{
 for(const actor of [...PLAYABLE_CHAMPIONS,...CREATURES]){
  const {data,info}=await sharp(fileURLToPath(new URL('../public/pixel/turns/'+actor.id+'.webp',import.meta.url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,1600);assert.equal(info.height,3000);
  const cel=(x:number,y:number)=>{
   const buf=Buffer.alloc(40000);
   for(let j=0;j<100;j++){const a=((y*100+j)*1600+x*100)*4;data.copy(buf,j*400,a,a+400)}
   return buf;
  };
  for(const action of TURN_ACTIONS){
   const drawn:Buffer[]=[];
   for(const direction of HEX_FACINGS){
    const row=turnRow(action,direction),image=cel(8,row),mirror=Buffer.alloc(40000);
    for(let i=0;i<10000;i++)mirror.writeUInt32LE(image.readUInt32LE(4*i),(i+99-2*(i%100))*4);
    const context=[actor.id,action,direction].join(' ');
    assert.ok(!drawn.some(x=>x.equals(image)||x.equals(mirror)),context);
    assert.ok([0,4,12,15].some(col=>!image.equals(cel(col,row))),context+' moves');
    drawn.push(image);
   }
  }
 }
});