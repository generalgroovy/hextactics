import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {createTowerRun,towerHeroStart,chooseTowerRoom,towerBattleConfig} from '../lib/tower-v23.ts';
import {towerCue} from '../lib/tower-guidance.ts';
import {chooseAIPlan,availableUnitSpellIds,towerOpeningIntent,previewField,resolveRound,createTowerBattle,ALL_SPELLS,spellArea,type SimState} from '../lib/tactics-v22.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {actionPages,traceTurn,inspectedPlay,spellPurpose} from '../lib/turn-trace.ts';

const room=(id='oh_tipi',n=1)=>chooseTowerRoom(createTowerRun('FIRE',towerHeroStart(id),n),'floor-1-0');
const group=(n=2)=>createSharedTowerBattle(Array.from({length:n},(_,seat)=>({seat,run:room(n===2?['oh_tipi','steezo'][seat]:PLAYABLE_CHAMPIONS[seat].id,n)})));
const solo=()=>createTowerBattle(towerBattleConfig(room()));
const water={unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast:{q:3,r:0}};
const guard={unitId:'enemy-0',guard:true};
const key=(p:{q:number;r:number})=>p.q+','+p.r;
const volley=(s:SimState)=>resolveRound(s,[{orders:[water]},{orders:[guard]}]);
test('first shot uses the moved origin, the guarded total, and the actual HP swing',()=>{
 const s=solo(),end=volley(s),frozen=JSON.stringify([s,end]);
 const trace=traceTurn(s,end,['hero']),[hero,foe]=trace.actors;
 assert.deepEqual(hero.release,water.move);
 assert.equal(hero.field?.name,'Flood');
 assert.equal(foe.kind,'guard');
 assert.deepEqual([foe.before,foe.after,foe.blocked],[4,1,1]);
 assert.match(foe.detail,/Water Jet 4 − 1 blocked = 3 damage/);
 assert.deepEqual(foe.status,['Wet 3r']); // direct hit at the centre
 // An incidental one-cell edge mixture does not replace the target result.
 assert.equal(inspectedPlay(trace).contact,undefined);
 assert.ok(trace.contacts.some(c=>c.kind==='ground'&&c.people.length===1));
 assert.equal(JSON.stringify([s,end]),frozen);
});
test('opposed jets stop at the recorded meeting, never reach their original areas',()=>{
 const s=solo(),end=resolveRound(s,[{orders:[water]},{orders:[{unitId:'enemy-0',spellId:'ember',cast:water.move}]}]);
 const t=traceTurn(s,end,['hero']),c=inspectedPlay(t).contact!;
 assert.equal(c.kind,'flight');assert.equal(c.name,'Steam');assert.equal(c.cells.length,7);
 assert.deepEqual(c.people,['hero','enemy-0']);
 assert.deepEqual(c.meeting,end.lastResolution.find(e=>e.kind==='clash')?.meeting);
 for(const a of t.actors){
  assert.deepEqual(a.stop,c.meeting);assert.notDeepEqual(a.stop,a.target);
  assert.equal(a.area.length,0);assert.equal(a.before,a.after);
 }
 assert.equal(t.contacts.filter(c=>c.name==='Steam').length,1);
});
test('overlap, ground and multiple resulting fields remain distinct with repeated champion names',()=>{
 const s=group(),[a,b]=s.units;
 const end=resolveRound(s,[{orders:[{...water,unitId:a.id},{unitId:b.id,spellId:'ember',move:{q:-2,r:1},cast:water.cast}]},{orders:[]}]);
 const t=traceTurn(s,end,[a.id],{[b.id]:'Piper'}),c=inspectedPlay(t).contact!;
 assert.deepEqual(t.actors.map(x=>[x.side,x.label]),[['mine','Oh Tipi'],['ally','Piper'],['foe','Steezo']]);
 assert.equal(c.kind,'overlap');assert.equal(c.name,'Steam');assert.equal(c.cells.length,18);
 assert.ok(t.contacts.some(other=>other.base&&other.id==='hot_spring'));
 assert.equal(new Set(t.contacts.flatMap(g=>g.cells.map(key))).size,19);
 assert.equal(inspectedPlay(t,b.id).focus,b.id);
 assert.equal(inspectedPlay(t,'enemy-0').actors[0].kind,'guard');
 assert.match(t.actors[2].detail,/combo 1/);
 assert.deepEqual(t.actors[2].contributors.sort(),[a.id,b.id].sort());
});
test('a prior field can react with a lone spell with no phantom second caster',()=>{
 const s=solo(),cell=s.cells.find(c=>key(c)===key(water.cast))!;
 Object.assign(cell,previewField(cell,['fire']));
 const t=traceTurn(s,volley(s),['hero']),c=inspectedPlay(t).contact!;
 assert.deepEqual([c.kind,c.base,c.name],['ground','Embers','Steam']);
 assert.deepEqual(c.people,['hero']);
});
test('co-op cards for 2–8 seats remain local to the right footprint, include Guard and clamp overkill',()=>{
 for(let n=2;n<=8;n++){
  const s=group(n),end=resolveRound(s,[chooseAIPlan(s,0),chooseAIPlan(s,1)]);
  const t=traceTurn(s,end,[s.units[0].id]);
  assert.equal(t.actors.length,s.units.length);
  for(const a of t.actors){
   assert.equal(inspectedPlay(t,a.id).focus,a.id);
   assert.equal(a.after,end.units.find(u=>u.id===a.id)!.hp);
   if(a.spell&&a.kind==='cast'&&!a.meeting)assert.deepEqual(a.area.map(key),spellArea(s,a.id,a.spell.id,a.target!,a.release).map(key));
  }
  for(const c of t.contacts)for(const id of c.people){
   const actor=t.actors.find(x=>x.id===id)!;
   assert.ok(actor.meeting||c.cells.every(p=>actor.area.some(q=>key(p)===key(q))));
  }
  if(n===8){
   assert.equal(t.contacts[0].name,'Black Squall');
   assert.equal(t.contacts[0].people.length,5);
   const foe=t.actors.find(a=>a.side==='foe')!;
   assert.deepEqual([foe.before,foe.after],[4,0]);assert.match(foe.detail,/18 damage/);
  }
 }
});
test('spell purposes are short and based on the effect for the full catalogue',()=>{
 for(const spell of ALL_SPELLS){
  const cue=spellPurpose(spell);
  assert.ok(cue.length>0&&cue.length<16&&!cue.includes('undefined'),spell.name);
  if(spell.push)assert.match(cue,spell.push<0?/Pull/:/Push/);
 }
});

test('late parties keep selected actors and contacts visible without dropping remote actions',()=>{
 const s=group(8),t=traceTurn(s,resolveRound(s,[chooseAIPlan(s,0),chooseAIPlan(s,1)]),[]);
 // Layout only. Simulate three squads worth of portraits from real actors.
 const trace={...t,actors:[...t.actors,...[1,2].flatMap(n=>t.actors.map(a=>({...a,id:n+'-'+a.id})))]};
 const lead=trace.actors.at(-1)!;
 const pages=actionPages(trace,inspectedPlay(trace,lead.id));
 assert.equal(pages[0][0].id,lead.id);
 assert.ok(pages.every(p=>p.length<=12));
 assert.equal(new Set(pages.flat().map(a=>a.id)).size,trace.actors.length);
});

test('every starter can follow the opening prompts to a legal, effective first hit',()=>{
 for(const seed of ['FIRE','MOSS','SALT'])for(const {id} of PLAYABLE_CHAMPIONS){
  const g=createTowerBattle(towerBattleConfig(chooseTowerRoom(createTowerRun(seed,towerHeroStart(id)),'floor-1-0')));
  const unit=g.units[0],spellId=availableUnitSpellIds(g,unit.id)[0],rival=towerOpeningIntent(g);
  assert.ok(rival.orders.every(order=>!order.cast));
  const move=towerCue(g,unit,[],new Map(),'move',spellId,rival);
  assert.ok(move?.kind==='move',seed+' '+id);
  const draft={unitId:unit.id,move:move.at};
  const aim=towerCue(g,unit,[draft],new Map(),'cast',spellId,rival);
  assert.ok(aim?.kind==='aim',seed+' '+id);
  const end=resolveRound(g,[{orders:[{...draft,cast:aim.at,spellId}]},rival]);
  const [hero,foe]=traceTurn(g,end,[unit.id]).actors;
  assert.equal(hero.spell?.id,spellId);
  assert.equal(hero.kind,'cast');
  assert.ok(foe.before>foe.after,seed+' '+id);
 }
});
