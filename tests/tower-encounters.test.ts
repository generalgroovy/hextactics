import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import { createSharedTowerBattle } from '../lib/tower-shared-battle-v23.ts';
import { paintEncounter, towerEncounter } from '../lib/tower-encounters.ts';
import { generateArena } from '../lib/arena-v17.ts';

function enter(floor: number, lane: number, seed = 'DOOR0'): T.TowerRun {
  const run = { ...T.createTowerRun(seed, T.towerHeroStart('oh_tipi')), floor };
  return { ...run, phase: 'battle', currentRoom: T.towerFloorRooms(run)[lane] };
}
const battle = (run: T.TowerRun) => A.createTowerBattle(T.towerBattleConfig(run));
const quiet = (state: A.SimState) => A.resolveRound(state, [{ orders: [] }, { orders: [] }]);
const key = (p: { q: number; r: number }) => p.q + ',' + p.r;
const marked = (cell: A.SimCell) => !!cell.ttl || !!cell.barrier;

function checkConnected(cells: A.SimCell[]) {
  const open = new Map(cells.filter(c => !A.isCellSolid(c)).map(c => [key(c), c]));
  const queue = [open.get('0,0')!];
  open.delete('0,0');
  for (const { q, r } of queue) {
    for (const [x, y] of [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]) {
      const id = (q + x) + ',' + (r + y), next = open.get(id);
      if (next) { open.delete(id); queue.push(next); }
    }
  }
  assert.equal(open.size, 0, 'every walkable tile has a route to the centre');
}

test('the opening lessons and already saved rooms retain their original deployment', () => {
  for (const floor of [1, 2, 4]) {
    const run = enter(floor, 0), current = battle(run);
    delete run.encounters;
    delete run.formation;
    delete run.variation;
    const old = battle(run);
    assert.equal(towerEncounter(old.tower), undefined);
    assert.equal(old.cells.some(marked), false);
    assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(old))), old);
    if (floor <= 2) {
      assert.equal(towerEncounter(current.tower), undefined);
      assert.deepEqual(current.cells, old.cells);
      assert.deepEqual(current.units, old.units);
    } else assert.equal(current.cells.filter(c => c.barrier).length, 2);
  }
});

test('legacy seeded openings fit the provinces, preserve the spring and leave all routes connected', () => {
  const names = new Set<string>(), motifs = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const run = T.createTowerRun('DOOR' + i, T.towerHeroStart());
    delete run.drafts; // previous generation without dual-source layouts
    for (const floor of [4, 5, 7, 8, 9]) for (const room of T.towerFloorRooms({ ...run, floor })) {
      if (!room.enemies.length) continue;
      const config = T.towerBattleConfig({ ...run, floor, phase: 'battle', currentRoom: room });
      const cue = towerEncounter(config)!;
      names.add(cue.id);
      motifs.add(room.mapId.split(':').at(-1)!);
      assert.deepEqual(cue, towerEncounter({ mapId: room.mapId, environment: room.environment, variation: run.variation }));
      const cells: A.SimCell[] = generateArena(room.mapId).map(c => ({ ...c }));
      assert.ok(paintEncounter(config, cells, new Set(), A.previewField), room.mapId);
      const fields = cells.filter(marked);
      const element = { plain: null, flooded: 'water', embers: 'fire', draft: 'air' }[room.environment];
      assert.equal(fields.length, element ? 6 : 2);
      for (const tile of fields) {
        assert.ok(!tile.well && tile.biome === 'plain');
        assert.ok(fields.some(t => t.q === -tile.q && t.r === -tile.r));
        if (element) { assert.deepEqual(tile.elements, [element]); assert.equal(tile.ttl, 2); }
        else assert.equal(tile.barrier, 2);
      }
      checkConnected(cells);
    }
  }
  assert.equal(names.size, 8);
  assert.equal(motifs.size, 3);
});

test('new routes offer two sources or walls and Water, and leave the opening and old rooms untouched',()=>{
 const names=new Set<string>();
 for(let i=0;i<6;i++)for(const floor of [4,5,7,8,9]){
  const run={...T.createTowerRun('DOOR'+i,T.towerHeroStart()),floor};
  for(const room of T.towerFloorRooms(run)){
   if(!room.enemies.length)continue;
   const config=T.towerBattleConfig({...run,phase:'battle',currentRoom:room});
   const cue=towerEncounter(config)!;
   const expected={sluice:['wall','water'],banks:['earth','water'],kiln:['dark','fire'],dawn:['air','light']}[cue.id];
   if(floor===4)assert.ok(!config.routes&&!expected);
   if(!expected)continue;
   names.add(cue.id);
   const old=T.towerBattleConfig({...run,phase:'battle',drafts:undefined,currentRoom:room});
   assert.ok(!old.routes&&towerEncounter(old)?.id!==cue.id);
   const cells=A.createTowerBattle(config).cells;
   const fields=cells.filter(marked);
   assert.equal(fields.length,cue.id==='sluice'?4:6);
   assert.deepEqual(new Set(fields.map(c=>c.barrier?'wall':c.terrain)),new Set(expected));
   for(const c of fields){
    assert.ok(!c.well&&c.biome==='plain'&&(c.barrier||c.ttl)===2);
    assert.ok(fields.some(d=>d.q===-c.q&&d.r===-c.r&&d.terrain===c.terrain));
   }
   checkConnected(cells);
  }
 }
 assert.deepEqual([...names].sort(),['banks','dawn','kiln','sluice']);
});

test('the same door deploys the same terrain and enemies from solo up to 24 allied fighters', () => {
  for (const [floor, lane] of [[4, 0], [4, 1], [4, 2], [7, 0], [7, 1]]) {
    const run = enter(floor, lane);
    for (const id of ['steezo', 's_wayne']) run.party.push({ ...T.createTowerRun('DOOR0', T.towerHeroStart(id)).party[0], id });
    const solo = battle(run);
    const crowded = createSharedTowerBattle(Array.from({ length: 8 }, (_, seat) => ({ seat, run })));
    assert.deepEqual(crowded.cells, solo.cells);
    assert.deepEqual(crowded.units.filter(u => u.owner), solo.units.filter(u => u.owner));
    assert.equal(new Set(crowded.units.map(key)).size, crowded.units.length);
    for (const unit of crowded.units) {
      const cell = A.getCell(crowded, unit.q, unit.r)!;
      assert.ok(!A.isCellSolid(cell) && !marked(cell));
    }
    assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(crowded))), crowded);
    const next = quiet(solo);
    assert.deepEqual(A.restoreSimState(JSON.parse(JSON.stringify(next))), next);
    assert.ok(next.cells.some(marked));
    assert.ok(!quiet(next).cells.some(marked));
  }
});

test('gates affect real shots, floods tax movement, currents reward positioning and Water turns the fire to Steam', () => {
  const sight = (s: A.SimState) => A.legalCasts(s, 'hero', undefined, 'water_jet').some(c => !c.q && !c.r);
  const gate = battle(enter(4, 0)), lane = battle(enter(7, 1));
  assert.equal(sight(gate), false);
  assert.equal(sight(lane), true);
  assert.equal(sight(quiet(quiet(gate))), true);
  const target = { q: -2, r: 0 };
  assert.equal(A.movementEffort(battle(enter(4, 1)), 'hero', target), 2);
  assert.equal(A.movementEffort(battle(enter(5, 0)), 'hero', target), 1);
  const wind = battle(enter(7, 0));
  const moved = A.resolveRound(wind, [{ orders: [{ unitId: 'hero', move: { q: -2, r: 1 } }] }, { orders: [] }]);
  assert.equal(A.movementBudget(moved.units[0], moved), A.movementBudget(wind.units[0], wind) + 1);
  const fire = battle(enter(4, 2));
  const steam = A.resolveRound(fire, [{ orders: [{ unitId: 'hero', spellId: 'water_jet', cast: target }] }, { orders: [] }]);
  assert.equal(A.getCell(steam, target.q, target.r)?.terrain, 'steam');
  assert.equal(sight({ ...steam, cells: fire.cells }), true, 'the same shot is still in range and off cooldown');
  assert.equal(sight(steam), false);
});
