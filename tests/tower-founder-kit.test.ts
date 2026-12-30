import assert from 'node:assert/strict';
import test from 'node:test';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {battleSpell,bendPoints,createTowerBattle,getSpell,restoreSimState} from '../lib/tactics-v22.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import * as T from '../lib/tower-v23.ts';

// The six previous loadouts are fixed fixtures. A future change to either the
// roster defaults or a substitution must not rewrite a recorded opening.
const previous:Record<string,string[]>={
 grace_reava:['gust','cleansing_tide','wind_shear','mend'],
 haara:['radiant_bolt','tailwind','mend','vacuum'],
 leaf_hidden:['water_jet','mend','cleansing_tide','bulwark'],
 nico_lai:['ember','mend','flare','aegis'],
 faab_i_yaina:['ember','mend','cauterize','aegis'],
 s_wayne:['wither_bolt','clear_sight','essence_theft','siphon'],
};

function priorEntry(id:string){
 const entry=T.towerHeroStart(id);
 entry.members[0].build.loadout=[...previous[id]];
 return entry;
}

function firstRoom(entry:T.TowerHeroStart){
 const run=T.createTowerRun('FIRE',entry);
 return T.chooseTowerRoom(run,T.towerRoomChoices(run)[0].id);
}

test('all 33 founders retain their opener and schools, with two distinct elements for Bend',()=>{
 assert.equal(PLAYABLE_CHAMPIONS.length,33);
 assert.deepEqual(T.towerHeroStart(),T.towerHeroStart('oh_tipi'));
 for(const {id} of PLAYABLE_CHAMPIONS){
  const entry=T.towerHeroStart(id),build=entry.members[0].build;
  assert.deepEqual(T.validateTowerBuild(build),build,id);
  const original=T.towerChampion(id,'hero');
  assert.deepEqual(build.affinities,original.affinities,id);
  assert.equal(build.loadout[0],original.loadout[0],id);
  assert.equal(new Set(build.loadout).size,4,id);
  const school=(spell:string)=>getSpell(spell).element;
  assert.notEqual(school(build.loadout[0]),school(build.loadout[1]),id);
  assert.deepEqual(new Set(build.loadout.map(school)),new Set(original.loadout.map(school)),id);
  assert.equal(build.loadout.filter(s=>!original.loadout.includes(s)).length,previous[id]?1:0,id);

  // Use the real sight, Flux and stamina rules once both training gates lift.
  const run={...T.createTowerRun('FIRE',entry),floor:5};
  const currentRoom=T.towerFloorRooms(run).find(room=>room.kind==='combat')!;
  const game=createTowerBattle(T.towerBattleConfig({...run,currentRoom,phase:'battle'}));
  const shots=build.loadout.filter(s=>bendPoints(game,'hero',undefined,s).length>0);
  assert.ok(new Set(shots.map(s=>battleSpell(game,'hero',s).element)).size>=2,id);
 }
});

test('saved founders retain their exact spellbook through solo restore and a fresh shared room',()=>{
 for(const id of Object.keys(previous)){
  const old=priorEntry(id),current=T.towerHeroStart(id);
  assert.deepEqual(T.validateTowerEntry(old),old,id);
  assert.deepEqual(T.validateTowerEntry(current),current,id);
  const saved=firstRoom(old);
  delete saved.practice;
  const session=T.createTowerSession(saved);
  const restored=T.restoreTowerSession(JSON.stringify(session));
  assert.deepEqual(restored,session,id);
  assert.deepEqual(restored.run.party[0].loadout,previous[id],id);
  // An old lobby may still hold the previous entry when a friend joins.
  const group=createSharedTowerBattle([{seat:0,run:firstRoom(old)},{seat:1,run:firstRoom(current)}]);
  assert.deepEqual(restoreSimState(JSON.parse(JSON.stringify(group))).tower.allies.map(a=>a.loadout),
   [previous[id],current.members[0].build.loadout],id);
 }
});

test('accepting a saved opening does not unlock arbitrary legal builds or changing a pending duel',()=>{
 const custom=priorEntry('haara');
 const build=custom.members[0].build;
 [build.loadout[1],build.loadout[2]]=[build.loadout[2],build.loadout[1]];
 assert.deepEqual(T.validateTowerBuild(build),build);
 assert.throws(()=>T.validateTowerEntry(custom),/starting champion/);
 const saved=firstRoom(priorEntry('haara'));
 saved.party[0].loadout=T.towerHeroStart('haara').members[0].build.loadout;
 assert.throws(()=>T.validateTowerRun(saved),/spellbook opens/);
});
