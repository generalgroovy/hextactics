import test from 'node:test';
import assert from 'node:assert/strict';
import {heroes,spells} from '../lib/forge/content.ts';
import {at,elements,key,type Battle,type Beat,type Element,type Order,type Tile} from '../lib/forge/model.ts';
import {contacts} from '../lib/forge/flight.ts';
import {pairOnTile,reaction,terrain} from '../lib/forge/reactions.ts';
import {paint,tickFields} from '../lib/forge/terrain.ts';
import {begin,enroll,step} from '../lib/forge/run.ts';
import {partnerships} from '../lib/forge/partnership.ts';
import {repertoire,learned} from '../lib/forge/schools.ts';
import {preview} from '../lib/forge/planning.ts';
import {opportunity,sharedField} from '../app/forge/pairing.ts';
import {fieldCue} from '../app/forge/terms.ts';
import {rosterArt} from '../app/forge/roster-art.ts';
import sharp from 'sharp';

const build=(hero:string)=>({name:'',hero,sign:'comet' as const});
function room(){
 let r=enroll(begin('FIRE',build('oh_tipi'),true),build('red_baron'));
 r=step(r,0,{op:'start',floor:1});
 r.floor=4;
 for(const i of [0,1])r=step(r,i,{op:'lock',floor:4,lane:1});
 const b=r.fronts[0].game!;
 for(const t of b.tiles){t.ground='grass';t.height=0;delete t.field}
 const [you,mate]=[0,1].map(n=>b.units.find(u=>u.seat===n)!);
 Object.assign(you,{q:-2,r:0});Object.assign(mate,{q:-1,r:1});
 const draft:Order={unit:mate.id,action:'cast',spell:'ember',aim:{q:0,r:0}};
 return {b,you,mate,draft};
}
test('Every lobby comparison is unique, reversible and learnable on the announced floor',()=>{
 const ids=Object.keys(heroes),seen=new Set<string>();
 for(const a of ids)for(const b of ids){
  const paths=partnerships(a,b);
  const native=new Set([...heroes[a].elements,...heroes[b].elements]);
  assert.equal(paths.length>0,native.size>1);
  assert.equal(paths.length,new Set(heroes[a].elements.flatMap(x=>heroes[b].elements.filter(y=>y!==x).map(y=>[x,y].sort().join(' ')))).size);
  assert.equal(new Set(paths.map(p=>p.id)).size,paths.length);
  assert.deepEqual(paths.map(p=>p.id).sort(),partnerships(b,a).map(p=>p.id).sort());
  assert.equal(paths.some(p=>p.floor===1),spells[repertoire(a)[0]].element!==spells[repertoire(b)[0]].element);
  for(const p of paths){
   const can=(floor:number)=>learned(repertoire(a),floor).includes(p.mine.id)&&learned(repertoire(b),floor).includes(p.theirs.id);
   assert.ok(p.floor>=1&&p.floor<=3&&can(p.floor));
   if(p.floor>1)assert.ok(!can(p.floor-1));
   assert.ok(fieldCue(p.mix));seen.add(reaction(p.mix).name);
  }
 }
 assert.equal(seen.size,15);
 for(const e of elements)assert.ok(fieldCue([e]),e);
});
test('Every front pose has its own cell on the compact roster sheet',async()=>{
 assert.deepEqual(rosterArt.ids,Object.keys(heroes).sort());
 const {data,info}=await sharp('public/pixel/field/roster.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(info.width,rosterArt.cols*100);
 assert.equal(info.height,rosterArt.rows*100);
 for(const [i,id] of rosterArt.ids.entries()){
  let opaque=0;
  for(let y=0;y<100;y++)for(let x=0;x<100;x++)
   if(data[4*((Math.floor(i/rosterArt.cols)*100+y)*info.width+i%rosterArt.cols*100+x)+3]>127)opaque++;
  assert.ok(opaque>1000&&opaque<9000,id);
 }
});
test('New runs use two slots. Native ground, closeness, and fresh casts decide ties, never input order',()=>{
 const {b}=room();
 assert.equal(b.pairs,true);
 const solo=step(begin('FIRE',build('oh_tipi')),0,{op:'lock',floor:1,lane:1});
 assert.ok(solo.fronts[0].game?.pairs);
 const tile:Tile={q:0,r:0,ground:'grass',height:0,field:['light','fire'],remaining:{fire:1,light:3}};
 assert.deepEqual(pairOnTile(tile,['earth']),['earth','light']);
 assert.deepEqual(pairOnTile(tile,['water','fire','dark'],{water:2,fire:1,dark:3}),['water','dark']);
 assert.deepEqual(pairOnTile({...tile,ground:'water'},['earth','dark'],{earth:2,dark:3}),['water','dark']);
 assert.deepEqual(pairOnTile({...tile,ground:'wall',restore:'crystal'},['water','dark']),['water','light']);
 for(let mask=1;mask<64;mask++){
  const group=elements.filter((_,i)=>mask&(1<<i));
  for(const ground of ['water','ice','crystal','grass'] as const){
   const t={...tile,ground},a=pairOnTile(t,group);
   assert.equal(a.length,2);
   assert.deepEqual(pairOnTile(t,[...group].reverse()),a);
  }
 }
});
test('Replaced timers cannot leak a third school back into a later turn. Older battles remain replayable',()=>{
 const {b}=room(),t=b.tiles.find(t=>!t.q&&!t.r)!;
 t.remaining={earth:3};t.field=['earth'];t.ttl=3;
 const legacy:Battle=structuredClone(b);delete legacy.pairs;
 const prints=[{centre:at(t),elements:['water'] as Element[],radius:2},{centre:{q:2,r:0},elements:['fire'] as Element[],radius:2}];
 const events:Beat[]=[];
 paint(b,prints,events);paint(legacy,prints,[]);
 assert.deepEqual(terrain(legacy.tiles.find(t=>!t.q&&!t.r)!),['fire','water','earth']);
 assert.deepEqual(terrain(t),['fire','water']);assert.deepEqual(t.remaining,{water:3,fire:1});
 assert.ok(events.every(e=>e.elements!.length<=2));
 tickFields(b);assert.deepEqual(terrain(t),['water']);tickFields(b);tickFields(b);
 assert.deepEqual(terrain(t),[]);
});
test('Temporary ice, a thaw and restored crystal all respect the same cap',()=>{
 const {b}=room(),t=b.tiles.find(t=>!t.q&&!t.r)!;
 for(const original of ['grass','crystal'] as const){
  Object.assign(t,{ground:'ice',restore:original,surfaceTurns:2,field:['water'],remaining:{water:2},ttl:2});
  paint(b,[{centre:at(t),elements:['earth','air'],radius:0}],[]);
  assert.equal(terrain(t).length,2);
  assert.ok(terrain(t).includes('water'));
  paint(b,[{centre:at(t),elements:['fire','earth'],radius:0}],[]);
  assert.equal(t.ground,original);
  for(let n=0;n<3;n++){assert.ok(terrain(t).length<=2);tickFields(b)}
  assert.deepEqual(terrain(t),original==='grass'?[]:['light']);
 }
});

test('A clash uses the two projectiles before carried echoes. A chosen echo takes precedence over a perk',()=>{
 const {b,you}=room(),enemy=b.units.find(u=>u.seat<0)!;
 Object.assign(enemy,{q:2,r:0});
 const shots=[{source:you,aim:at(enemy),spell:spells.jet,echo:'dark' as const},
  {source:enemy,aim:at(you),spell:spells.ember,echo:'earth' as const}];
 assert.deepEqual(contacts(shots,true)[0].elements,['fire','water']);
 assert.equal(contacts(shots)[0].elements.length,4);
 you.echo='air';you.perks=['halo'];you.status.ward=2;
 const {outcome}=preview(b,[{unit:you.id,action:'cast',spell:'jet',aim:{q:0,r:0},echo:true}],[],0,{},true);
 assert.deepEqual(outcome.events.find(e=>e.kind==='cast')?.elements,['water','air']);
});
test('One editable plan uses only allies, known spells and spare AP. Actual overlaps survive Ready and disappear on undo',()=>{
 const {b,you,draft,mate}=room(),base={unit:you.id,spell:'jet'};
 const offer=(orders:Order[],spent=0)=>opportunity(b,orders,[],0,{[you.id]:spent},base);
 const link=offer([draft])!;
 assert.ok(link);assert.equal(link.mate,mate.seat);assert.equal(reaction(link.mix).name,'Steam');
 assert.ok(link.tiles.length>0);
 const plans=[draft,link.order];
 const {outcome}=preview(b,plans,[],0,{},true);
 assert.deepEqual(sharedField(b,plans,outcome.events,0,link.order),link);
 assert.equal(offer([]),undefined);
 assert.equal(opportunity(b,[draft],[],0,{},base,'other'),undefined);
 assert.deepEqual(opportunity(b,[draft],[],0,{},base,mate.id),link);
 assert.equal(offer([draft],4),undefined);
 assert.equal(offer([{...draft,spell:'jet'}]),undefined);
 assert.equal(offer([{...draft,unit:you.id}]),undefined);
 assert.equal(offer([{...draft,unit:b.units.find(u=>u.seat<0)!.id}]),undefined);
 assert.equal(sharedField(b,plans,outcome.events.filter(e=>!(e.kind==='cast'&&e.actor===you.id)),0,link.order),undefined);
 const actual=outcome.events.find(e=>e.kind==='field'&&e.text==='Steam')!;
 assert.ok(link.tiles.every(t=>actual.area!.map(key).includes(key(t))));
 // A grouped field elsewhere, even with the same name, never counts.
 actual.area=[{q:12,r:12}];
 assert.equal(sharedField(b,plans,outcome.events,0,link.order),undefined);
});
