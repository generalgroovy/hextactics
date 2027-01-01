import assert from 'node:assert/strict';
import test from 'node:test';
import {geometry,world} from '../app/forge/projection.ts';
import {matchSpark,surgeArt} from '../app/forge/surge-art.ts';
import {arrivingFields,fieldPalette,surgeDelay} from '../app/forge/volley.ts';
import {elements,key,type Battle,type Beat,type Element} from '../lib/forge/model.ts';

const centre={q:0,r:0},near={q:1,r:0},far={q:2,r:0};
const impact={phase:'impact' as const,duration:775,offset:125,flight:1};
const surge=(element:Element):Beat=>({
 kind:'surge',phase:'impact',to:centre,from:centre,area:[centre,near,far],elements:[element]
});

test('Ice over a crystal retains the pale slide highlight through planning and reverts when thawed',()=>{
 const frozen=fieldPalette(['water'],'',true);
 assert.equal(frozen.ice,true);
 assert.deepEqual(fieldPalette(['water','light'],'',true),frozen);
 assert.notEqual(frozen.shade,fieldPalette(['water'],'',false).shade);
 assert.notEqual(frozen.color,fieldPalette(['water','dark'],'',false).color);
 assert.equal(fieldPalette(['water','light'],'',false).ice,false);
 assert.equal(fieldPalette(['water','fire'],'',true).ice,false);
});

test('A matching cast travels over its extra hexes in spatial order, without delaying a simultaneous direct hit',()=>{
 const water=surge('water'),field:Beat={kind:'field',phase:'field',to:centre,area:[far,near,centre],elements:['water']};
 const t=arrivingFields([water,field],impact);
 assert.equal(t.get(key(centre))!.ms,125);
 assert.equal(t.get(key(near))!.ms,125-surgeDelay(water,near));
 assert.equal(t.has(key(far)),false);
 const second:Beat={kind:'cast',phase:'cast',to:far,area:[far],elements:['water']};
 for(const events of [[water,second,field],[second,water,field]]){
  assert.equal(arrivingFields(events,impact).get(key(far))!.ms,125);
 }
 for(const element of ['air','dark'] as const){
  assert.ok(surgeDelay(surge(element),far)<surgeDelay(surge(element),near));
 }
 assert.deepEqual(arrivingFields([water,field],{...impact,phase:'cast'}),new Map());
});

test('All six techniques draw only their reported tiles, with raised centres, quiet ally previews and bounded replays',()=>{
 const cells:Battle['tiles']=[{...centre,height:0},{...near,height:2},{...far,height:1}].map(h=>({...h,ground:'grass' as const}));
 const g=geometry({tiles:cells} as Battle);
 const seen:number[][]=[];
 const ctx={
  globalAlpha:1,translate:(x:number,y:number)=>seen.push([x,y]),
  moveTo(){},lineTo(){},closePath(){},beginPath(){},rotate(){},drawImage(){},stroke(){},fill(){},fillRect(){},save(){},restore(){}
 } as unknown as CanvasRenderingContext2D;
 const previous=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>ctx})}});
 try{
  const {x,y}=world(near,2);
  matchSpark(ctx,g.place(near),0);
  assert.deepEqual(seen.splice(0),[[x-31,y-12]]);
  for(const e of elements){
   const event={...surge(e),area:[near,{q:999,r:0}]};
   surgeArt(ctx,g,event,undefined,false,120);
   surgeArt(ctx,g,event,undefined,true,120,{...impact,phase:'move'});
   surgeArt(ctx,g,event,undefined,true,120,{...impact,offset:774});
   assert.equal(seen.length,0,e);
   surgeArt(ctx,g,event,undefined,true,120);
   assert.deepEqual(seen.splice(0),[[x-21,y+17]],e);
   surgeArt(ctx,g,event,undefined,true,200,{...impact,offset:300});
   assert.deepEqual(seen[0],[x,y],e);
   seen.length=0;
   surgeArt(ctx,g,event,undefined,true,0,{...impact,offset:300});
   assert.deepEqual(seen.splice(0),[[x-21,y+17]],e+' reduced motion');
  }
 }finally{
  if(previous)Object.defineProperty(globalThis,'document',previous);
  else Reflect.deleteProperty(globalThis,'document');
 }
});
