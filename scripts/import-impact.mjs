// Pixel Forge is the authoring tool. The game ships only the tiny flat PNG.
// Validate the real clip order, native holds and source pixels before copying.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {IMPACT_ROWS,IMPACT_HOLDS} from '../lib/impact-art.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const source=join(root,'asset-sources/forge/hex-impact.spriteforge.json');
const target=join(root,'public/art/hex-impact.png');
const dir=process.argv[2],check=dir==='--check';
assert.ok(dir,'Use --check or provide the folder exported by Pixel Forge.');
const sheet=await readFile(check?target:join(dir,'hex-impact.png'));
const doc=await readFile(check?source:join(dir,'hex-impact.spriteforge.json'));
const project=JSON.parse(doc);
const tags=check?null:JSON.parse(await readFile(join(dir,'hex-impact.json'),'utf8'));
const columns=IMPACT_HOLDS.length,rows=IMPACT_ROWS.length,n=32;
assert.deepEqual([project.format,project.width,project.height],['pixel-forge',n,n]);
assert.equal(project.frames.length,columns*rows);
assert.equal(project.clips.length,rows);
assert.deepEqual(project.layers.map(l=>l.name),['Wave','Impact','Sparks']);
assert.ok(project.layers.every(l=>l.visible&&l.opacity===1&&l.blend==='source-over'));
const {info,data}=await sharp(sheet).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height,info.channels],[n*columns,n*rows,4]);

const silhouettes=new Set();
for(const [row,element] of IMPACT_ROWS.entries()){
 const clip=project.clips[row];
 assert.deepEqual([clip.name.toLowerCase(),clip.from,clip.to],[element,row*columns,(row+1)*columns-1]);
 if(tags)assert.deepEqual(tags.meta.frameTags[row],{...clip,direction:'forward'});
 const poses=new Set();
 for(const [col,hold] of IMPACT_HOLDS.entries()){
  const index=clip.from+col,frame=project.frames[index];
  assert.equal(frame.duration,hold);
  if(tags){
   assert.equal(tags.frames[index].duration,hold);
   assert.deepEqual(tags.frames[index].frame,{x:col*n,y:row*n,w:n,h:n});
  }
  const cels=project.layers.map(l=>Buffer.from(frame.cels[l.id],'base64'));
  assert.ok(cels.every(cel=>cel.length===n*n*4));
  const ink=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const offset=(y*n+x)*4;
   let color=0;
   for(const cel of cels){
    const alpha=cel[offset+3];
    assert.ok(alpha===0||alpha===255,'Use hard pixel edges for this sheet.');
    if(alpha)color=cel.readUInt32LE(offset);
   }
   const at=((row*n+y)*info.width+col*n+x)*4;
   assert.equal(data.readUInt32LE(at),color,frame.name+' differs from its source layers');
   if(color){
    assert.ok(x&&y&&x<n-1&&y<n-1,frame.name+' needs a one-pixel transparent gutter');
    ink.push(y*n+x);
   }
  }
  assert.ok(ink.length,frame.name+' is blank');
  poses.add(ink.join(','));
  if(col===2)silhouettes.add(ink.join(','));
 }
 assert.equal(poses.size,columns,element+' has a repeated pose');
}
assert.equal(silhouettes.size,rows,'Peak silhouettes must differ without colour');
if(!check){
 await mkdir(dirname(source),{recursive:true});
 await writeFile(source,doc);
 await writeFile(target,sheet);
}
console.log('Verified '+rows+' Pixel Forge clips, '+columns*rows+' poses and '+info.width*info.height+' pixels.');
