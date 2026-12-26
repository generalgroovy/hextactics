import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {createSharedTowerBattle as shared,validateSharedTowerPlan} from '../lib/tower-shared-battle-v23.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {fieldCue} from '../lib/field-cue.ts';
import {jointAim,towerIntent} from '../lib/tower-intent.ts';

const create=(id='oh_tipi',n=1,seed='FIRE')=>T.createTowerRun(seed,T.towerHeroStart(id),n);
const enter=(run:T.TowerRun)=>T.chooseTowerRoom(run,'floor-1-0');
const first=(id:string,seat:number)=>({seat,run:enter(create(id,2))});

test('the door determines the graph, opponents and prize for every lobby size',()=>{
 for(const seed of ['FIRE','TOWER8','MOSS']){
  const base=create('oh_tipi',1,seed);
  for(const n of [1,2,4,6,8]){
   const run=create(PLAYABLE_CHAMPIONS[n].id,n,seed);
   for(let floor=1;floor<=9;floor++){
    const rooms=T.towerFloorRooms({...run,floor});
    assert.ok(rooms.length<=3);
    assert.deepEqual(rooms,T.towerFloorRooms({...base,floor}));
    const prizes=rooms.map(room=>T.towerSupplyReward({...run,floor,currentRoom:room})?.id);
    assert.deepEqual(prizes,rooms.map(room=>T.towerSupplyReward({...base,floor,currentRoom:room})?.id));
    const named=prizes.filter(Boolean);
    assert.equal(named.length,new Set(named).size);
   }
  }
 }
 assert.throws(()=>T.validateTowerRun({...create(),routePlayers:8}),/fixed/);
});

test('from 1 to 8 seats the room, hazards, enemy stats and spawn cells stay fixed, including 24 allied fighters',()=>{
 const base=create(),ids=['oh_tipi','steezo','s_wayne'];
 for(const floor of [1,4,7,9]){
  const party=ids.slice(0,floor===1?1:3).map((id,i)=>({...create(id).party[0],id:i?'ally-'+i:'hero'}));
  const run:T.TowerRun={...base,floor,party,phase:'battle',currentRoom:T.towerFloorRooms({...base,floor})[0]};
  const solo=A.createTowerBattle(T.towerBattleConfig(run));
  for(const count of [2,8]){
   const battle=shared(Array.from({length:count},(_,seat)=>({seat,run})));
   assert.equal(battle.mapId,solo.mapId);
   assert.deepEqual(battle.cells,solo.cells);
   assert.deepEqual(battle.units.filter(u=>u.owner===1),solo.units.filter(u=>u.owner===1));
   assert.equal(battle.units.filter(u=>u.owner===0).length,count*party.length);
   assert.equal(new Set(battle.units.map(u=>u.q+','+u.r)).size,battle.units.length);
   for(const u of battle.units){
    const c=battle.cells.find(c=>c.q===u.q&&c.r===u.r)!;
    assert.ok(c.biome!=='ruins'&&!c.ttl);
   }
   assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(battle))).units,battle.units);
  }
 }
});

test('a joint aim requires legal shots, is editable and gives the field the preview promised',()=>{
 const game=shared([first('oh_tipi',0),first('steezo',1)]);
 const [water,fire]=game.units;
 const friend={unitId:fire.id,cast:{q:2,r:-4},spellId:'ember'};
 const plan={orders:[friend]},snapshot=JSON.stringify(plan);
 assert.equal(jointAim(game,plan,water.id,'water_jet',[]),undefined);
 const choice=jointAim(game,plan,water.id,'water_jet',A.legalCasts(game,water.id,undefined,'water_jet'))!;
 assert.equal(choice.effect.name,'Steam');
 assert.equal(choice.partner,fire.id);
 assert.equal(JSON.stringify(plan),snapshot);
 const me={unitId:water.id,cast:choice.at,spellId:'water_jet'};
 validateSharedTowerPlan(game,0,{orders:[me]});
 const orders=[friend,me],preview=towerIntent(game,{orders});
 const after=A.resolveRound(game,[{orders},A.towerOpeningIntent(game)]);
 const actual=after.cells.filter(c=>A.cellElements(c).includes('fire')&&A.cellElements(c).includes('water'));
 assert.ok(actual.length>0);
 // Three forest tiles add Earth, converting the Steam into Hot Springs.
 assert.equal(actual.filter(c=>fieldCue(c)?.name==='Steam').length,choice.area);
 assert.ok(actual.some(c=>fieldCue(c)?.name==='Hot Spring'));
 for(const c of actual)assert.equal(preview.marks.get(c.q+','+c.r)?.name,fieldCue(c)?.name);
 assert.equal(jointAim(game,{orders},water.id,'water_jet',[choice.at]),undefined);
});

test('a draft can go straight into an existing slot without losing the old spell',()=>{
 const a=create(),b=create('steezo');
 const run={...a,floor:3,learnedSpells:[...new Set([...a.learnedSpells,...b.learnedSpells])],
  party:[a.party[0],{...b.party[0],id:'ally'}],history:[1,2].map(floor=>T.towerFloorRooms({...a,floor})[0])};
 const reward=T.chooseTowerRoom(run,'floor-3-1');
 const pick=T.towerRewardChoices(reward).find(r=>r.kind==='spell'&&r.spellId==='immolate')!;
 const hero=reward.party.find(a=>a.id===pick.actorId)!;
 const before=hero.loadout[0],old=JSON.stringify(reward);
 assert.throws(()=>T.claimTowerReward(reward,pick.id,undefined,hero.id,'missing'));
 assert.throws(()=>T.claimTowerReward(reward,pick.id,undefined,'enemy',before));
 const next=T.claimTowerReward(reward,pick.id,undefined,hero.id,before);
 assert.equal(next.party.find(a=>a.id===hero.id)?.loadout[0],pick.spellId);
 assert.ok(next.learnedSpells.includes(before));
 assert.equal(next.floor,4);
 assert.equal(JSON.stringify(reward),old);
 const stored=T.restoreTowerSession(T.createTowerSession(next));
 assert.deepEqual(stored.run.party,next.party);
 const learn=T.claimTowerReward(reward,pick.id);
 assert.deepEqual(learn.party,reward.party);
});
