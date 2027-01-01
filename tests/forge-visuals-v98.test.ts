import assert from 'node:assert/strict';
import test from 'node:test';
import {heroes} from '../lib/forge/content.ts';
import {elements,key,type Beat,type Element} from '../lib/forge/model.ts';
import {reaction} from '../lib/forge/reactions.ts';
import {battle,doors} from '../lib/forge/world.ts';
import {paint} from '../lib/forge/terrain.ts';
import {prepareOpening,publicPreview} from '../app/forge/intent-preview.ts';
import {intents,knownOrders,type Front} from '../lib/forge/run.ts';
import {fieldCue} from '../app/forge/terms.ts';
import {arrivingFields,primaryMix,tint,waves} from '../app/forge/volley.ts';
import {sameScene} from '../app/forge/projection.ts';

const room=()=>battle('FIRE',doors('FIRE',4)[1],['oh_tipi','steezo'].map((hero,seat)=>({hero,seat,kit:heroes[hero].kit,allies:[],perks:[]})));
test('All pair and trio recipe labels are distinct and independent of roster order',()=>{
 const names=new Set<string>();
 const check=(es:Element[])=>{
  const mix=reaction(es);
  assert.ok(mix.detail&&mix.name.length<=14&&!mix.name.includes(' + '));
  assert.deepEqual(mix,reaction([...es].reverse()));
  assert.ok(!names.has(mix.name),mix.name);
  names.add(mix.name);
  assert.ok(fieldCue(es).length);
 };
 for(let i=0;i<elements.length;i++)for(let j=i+1;j<elements.length;j++){
  const pair=[elements[i],elements[j]];
  check(pair);
  for(let k=j+1;k<elements.length;k++)check([...pair,elements[k]]);
 }
 assert.equal(names.size,35);
 for(const e of elements)check([e]);
 assert.equal(names.size,41);
 for(const h of Object.values(heroes))assert.ok(names.has(reaction(h.elements).name),h.name);
 assert.equal(fieldCue(heroes.ler_ahh.elements),'Block 10 spell damage · Put out Burn');
 assert.equal(reaction(heroes.oh_tipi.elements).name,'Flood');
 assert.equal(reaction(heroes.leaf_hidden.elements).name,'Current');
 assert.equal(reaction(heroes.treevor_mason.elements).name,'Ashstorm');
});
test('Impact and planning use actual shared imprints, including water under a flame',()=>{
 const b=room();
 for(const t of b.tiles){t.ground='grass';delete t.field}
 const left={q:-1,r:0},right={q:1,r:0},pond={q:2,r:0};
 b.tiles.find(t=>key(t)===key(pond))!.ground='water';
 const hits:Beat[]=[{phase:'cast',kind:'cast',actor:'a',to:left,elements:['water']},{phase:'cast',kind:'cast',actor:'b',to:right,elements:['fire']}];
 for(const h of hits)h.area=b.tiles.filter(t=>Math.max(Math.abs(t.q-h.to.q),Math.abs(t.r),Math.abs(t.r+t.q-h.to.q))<=1).map(({q,r})=>({q,r}));
 paint(b,hits.map(e=>({centre:e.to,elements:e.elements!,radius:1})),hits);
 const runs=waves(hits),all=runs.flatMap(w=>w.tiles.map(key));
 assert.equal(all.length,new Set(all).size);
 assert.equal(all.length,13);
 const steam=runs.find(w=>w.event.text==='Steam')!;
 assert.ok(steam&&steam.casts.length===2);
 assert.deepEqual(primaryMix(steam,'a'),{q:0,r:0});
 assert.deepEqual(primaryMix(steam,'a',pond),pond);
 assert.equal(tint(steam.mix,'red'),'#c3edf6');
 assert.equal(waves(hits),runs);
 assert.equal(waves(hits.map(e=>e.kind==='cast'?{...e,area:[]}:e)).length,0);
});
test('An early interception stays visible while later shots travel and resolves to its terrain mix',()=>{
 const to={q:0,r:0},at=key(to);
 const events:Beat[]=[{phase:'impact',kind:'clash',time:.25,to,elements:['fire','water']},
   {phase:'field',kind:'field',to,elements:['fire','water','light']}];
 const t={phase:'cast' as const,duration:1370,offset:540,flight:.20};
 assert.equal(arrivingFields(events,t).size,0);
 const air=arrivingFields(events,{...t,flight:.95}).get(at)!;
 assert.equal(reaction(air.mix).name,'Steam');
 assert.ok(air.ms>700);
 const field=arrivingFields(events,{...t,phase:'impact',flight:1,offset:40}).get(at)!;
 assert.equal(reaction(field.mix).name,'Sunshower');
 assert.ok(field.ms>air.ms);
 assert.equal(arrivingFields(events,{...t,phase:'field'}).size,0);
});
test('Opening hints survive a teammate draft without disclosing any later sealed move',()=>{
 const game=room(),front:Front={game,door:doors('FIRE',4)[1],seats:[0,1],reports:[],spent:{},draft:[],ready:[]};
 game.floor=1;
 prepareOpening(game);
 const start=publicPreview(front);
 assert.deepEqual(start.exact,knownOrders(front));
 assert.ok(start.exact.length);
 const fresh=structuredClone(front);
 fresh.draft.push({unit:'p0',action:'guard'});
 assert.equal(publicPreview(fresh).exact,start.exact);
 fresh.game!.round++;
 assert.notEqual(publicPreview(fresh).exact,start.exact);
 game.floor=4;
 const later=publicPreview(front);
 assert.deepEqual(later.exact,[]);
 assert.deepEqual(later.hints,intents(game));
 front.reports=[{unit:'e0',action:'guard'}];
 assert.equal(publicPreview(front).exact,front.reports);
});
test('A co-op packet can reuse terrain, but a new room, field, roster or round invalidates it',()=>{
 const a=room(),b=structuredClone(a);
 b.units[0].hp--;b.units[0].q++;
 assert.equal(sameScene(a,b),true);
 b.tiles[2].field=['air'];
 assert.equal(sameScene(a,b),false);
 for(const change of [{floor:a.floor+1},{round:a.round+1},{title:'Other'}])assert.equal(sameScene(a,{...a,...change}),false);
 const other=structuredClone(a);other.units[0].hero='red_baron';
 assert.equal(sameScene(a,other),false);
});
