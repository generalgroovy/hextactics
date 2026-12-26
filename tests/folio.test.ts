import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {createRequire} from 'node:module';
import ts from 'typescript';

const src=readFileSync(new URL('../app/components/FolioArt.tsx',import.meta.url),'utf8');
const lib={exports:{} as {formation:(point:{q:number;r:number},other:{q:number;r:number}[])=>{factor:number;nudge:number}}};
const code=ts.transpileModule(src,{fileName:'FolioArt.tsx',compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const req=createRequire(import.meta.url);
new Function('module','exports','require',code)(lib,lib.exports,(name:string)=>req(name.startsWith('../../lib/')?'../lib/'+name.slice(10)+'.ts':name));

test('crowding changes the visible placement, keeps within the hex and leaves tactical data alone',()=>{
 const unit=Object.freeze({q:0,r:0}),b={q:1,r:-1},c={q:-1,r:1};
 const place=lib.exports.formation;
 assert.deepEqual(place(unit,[]),{factor:1,nudge:0});
 assert.deepEqual(place(unit,[{q:3,r:2}]),{factor:1,nudge:0});
 assert.ok(place(unit,[b]).nudge<0);
 assert.ok(place(unit,[c]).nudge>0);
 assert.ok(place(unit,[b,c]).factor<place(unit,[c]).factor);
 assert.equal(place(unit,[c,b]).nudge,0);
 assert.ok(Math.abs(place(unit,[b]).nudge)<.13);
 assert.ok(place(unit,[{q:1,r:-2}]).nudge<0);
 assert.deepEqual(unit,{q:0,r:0});
});

test('each Tower object has a single clipped image matching the corresponding Moontrail cell',async()=>{
 const src=(name:string)=>new URL('../public/pixel/folio/'+name,import.meta.url);
 const atlas=sharp(readFileSync(src('wild.png')));
 for(let index=0;index<20;index++){
  const opts={width:160,height:160,left:index%5*160,top:Math.floor(index/5)*160};
  const mask=await atlas.clone().extract(opts).ensureAlpha().extractChannel(3).raw().toBuffer();
  const part=await sharp(readFileSync(src('wild-'+index+'.png'))).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
  assert.equal(part.info.width,160);
  assert.equal(part.info.height,160);
  assert.ok(part.data.some(n=>n>0));
  const diff=part.data.reduce((d,alpha,i)=>d+Number((alpha>127)!==(mask[i]>127)),0);
  assert.ok(diff<90,'asset '+index+' alpha differs on '+diff+' pixels');
 }
});

test('all six playable terrain types ship at one scale',async()=>{
 for(const id of ['plain','earth','forest','water','ruins','marsh']){
  const info=await sharp(readFileSync(new URL('../public/pixel/folio/'+id+'.webp',import.meta.url))).metadata();
  assert.deepEqual([info.width,info.height],[288,288]);
 }
});
