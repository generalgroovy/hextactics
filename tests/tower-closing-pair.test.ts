import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import { createSharedTowerBattle } from '../lib/tower-shared-battle-v23.ts';
import { towerEncounter } from '../lib/tower-encounters.ts';
import { towerOpposition } from '../lib/tower-squad-plan.ts';
import { scoutReports } from '../lib/tower-battle-scout.ts';
import { projectPlan } from '../lib/plan-trace.ts';

function enter(seed: string, lead = 'oh_tipi', floor = 5, elite = false): T.TowerRun {
  const run = { ...T.createTowerRun(seed, T.towerHeroStart(lead)), floor };
  const currentRoom = T.towerFloorRooms(run).find(room => room.kind === (elite ? 'elite' : 'combat'))!;
  assert.ok(currentRoom);
  return { ...run, currentRoom, phase: 'battle' };
}
const battle = (run: T.TowerRun) => A.createTowerBattle(T.towerBattleConfig(run));
const rivals = (b: A.SimState) => b.units.filter(u => u.owner === 1);
const post = ({q, r}: A.Point) => [q, r];

test('a single side current never displaces a field in the middle lane',()=>{
  let found=false;
  for(let i=0;i<32;i++){
    const run=enter('RUSH'+i,'oh_tipi',4);
    const fresh=battle(run);
    if(towerEncounter(fresh.tower)?.id!=='rush')continue;
    found=true;
    const old=battle({...run,practice:undefined});
    assert.deepEqual(fresh.cells,old.cells);
    assert.deepEqual(rivals(fresh).map(post),rivals(old).map(post));
    break;
  }
  assert.ok(found);
});

test('the first shield lesson leaves the flanks intact and space for both opening shots', () => {
  const run = enter('FIRE','oh_tipi',4);
  const wing = T.towerCreature('creature-air-vaneheron','recruit-2-creature');
  run.party.push(wing);
  run.learnedSpells = [...new Set([...run.learnedSpells,...wing.loadout])].sort();
  const fresh = battle(run), legacy = battle({...run,practice:undefined});
  assert.deepEqual(rivals(legacy).map(post),[[3,0],[3,-1]]);
  assert.deepEqual(rivals(fresh).map(post),[[3,0],[2,0]]);
  assert.deepEqual(fresh.cells,legacy.cells);
  assert.equal(A.getCell(fresh,2,0)?.terrain,'plain');
  const ally = A.chooseAIPlan(fresh,0,'field'), rival = A.chooseAIPlan(fresh,1);
  assert.ok(rival.orders.find(order=>order.unitId==='enemy-0')?.guard);
  const turn = A.resolveRound(fresh,[ally,rival]);
  assert.ok(!turn.lastResolution.some(e=>e.kind==='bounce'||e.kind==='fizzle'));
  for (const actor of fresh.units.filter(u=>!u.owner))
    assert.ok(turn.lastResolution.some(e=>e.kind==='cast'&&e.unitId===actor.id));
});

test('a closing pair changes starting positions only in a fresh ordinary fifth room', () => {
  for (const seed of ['FIRE', 'MOSS', 'PEARL']) {
    const run = enter(seed), fresh = battle(run);
    const legacy = battle({...run, practice:undefined});
    assert.deepEqual(rivals(legacy).map(post), [[4,-2],[2,2]]);
    assert.deepEqual(rivals(fresh).map(post), [[5,-1],[5,1]]);
    assert.deepEqual(fresh.tower.enemies, legacy.tower.enemies);
    assert.deepEqual(fresh.cells, legacy.cells);
    assert.match(towerEncounter(fresh.tower)!.hint, /Scout a move/);
    const {mapId, environment, variation, routes} = fresh.tower;
    assert.deepEqual(towerEncounter({mapId, environment, variation, routes}), towerEncounter(legacy.tower));
    const group = createSharedTowerBattle(Array.from({length:8}, (_,seat) => ({seat,run})));
    assert.equal(group.tower.practice,1);
    assert.deepEqual(rivals(group), rivals(fresh));
    assert.deepEqual(group.cells, fresh.cells);
    assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(group))), group);
  }
  for (const run of [enter('MOSS','oh_tipi',4), enter('FIRE','oh_tipi',5,true), enter('FIRE','oh_tipi',7)]) {
    const current = battle(run), old = battle({...run,practice:undefined});
    assert.deepEqual(rivals(current).map(post), rivals(old).map(post));
    assert.deepEqual(towerEncounter(current.tower), towerEncounter(old.tower));
  }
});

test('shared doors reject mixed formation and terrain generations regardless of seat order', () => {
  const current = enter('FIRE');
  const earlier = {...current,practice:undefined};
  const original = {...earlier,drafts:undefined};
  for (const [a,b] of [[current,earlier],[earlier,original]]) {
    for (const [first,second] of [[a,b],[b,a]]) {
      assert.throws(() => createSharedTowerBattle([{seat:0,run:first},{seat:1,run:second}]), /same floor and door/);
    }
  }
});

test('two scouts can find a side shot that clears a collision and hits both advancing foes', () => {
  const first = createSharedTowerBattle([{seat:0,run:enter('FIRE')},{seat:1,run:enter('FIRE','steezo')}]);
  const opposition = towerOpposition(first), [caster, friend] = first.units;
  const peek = A.scoutEnemy(first,caster.id,'enemy-0',{orders:[]},'move');
  const marks = scoutReports(peek,opposition);
  assert.equal(marks.length,1);
  assert.equal(marks[0].order.spellId,undefined);
  assert.ok(marks[0].order.move && A.distance(marks[0].order.move,{q:1,r:0}) <= 1);
  const one = A.scoutEnemy(first,caster.id,'enemy-0',{orders:[]},'full');
  assert.equal(scoutReports(one,opposition).length,1);
  const read = A.scoutEnemy(one,friend.id,'enemy-1',{orders:[]},'full');
  const revealed = scoutReports(read,opposition).map(report => report.order);
  assert.equal(revealed.length,2);
  assert.deepEqual(towerOpposition(read),opposition);
  // Both paid reports justify showing the real interception and landing.
  const direct = {unitId:caster.id,spellId:'water_jet',cast:{q:1,r:0}};
  const trial = (order:A.Order) => projectPlan(read,{orders:[order],owned:[caster.id],revealed});
  assert.ok(trial(direct).trace.actors.find(a=>a.id===caster.id)?.meeting);
  const side = {...direct,move:{q:0,r:-2}};
  assert.ok(A.orderAP(read,read.units[0],side) <= read.units[0].stamina!);
  const preview=trial(side);
  assert.ok(!preview.trace.actors.find(a=>a.id===caster.id)?.meeting);
  const result=A.resolveRound(read,[{orders:[side]},opposition]);
  assert.deepEqual(rivals(result).map(a=>a.hp),rivals(preview.after).map(a=>a.hp));
  for (const rival of rivals(first)) assert.ok(result.lastResolution.some(e=>e.kind==='damage'&&e.unitId===rival.id&&
   e.breakdown?.sources.some(s=>s.unitId===caster.id&&s.amount>0)));
});
