// Sample one seeded opener per pair. Run it twice, so both heroes get
// a turn to propose the first spell. Other positions can require a move.
import assert from 'node:assert/strict';
import {CHAMPIONS, validatePlan} from '../lib/tactics-v18.ts';
import {startTrail, trailIntent, trailTurn} from '../lib/moontrail.ts';
import {previewTrail, duetExample} from '../lib/trail-guidance.ts';

const fields = new Set();
const misses = [];
let checked = 0;
for (let i = 0; i < CHAMPIONS.length; i += 2) {
  const pair = [CHAMPIONS[i].id, CHAMPIONS[(i + 1) % CHAMPIONS.length].id];
  const trail = startTrail('SONG' + i, pair);
  const state = trail.battle;
  const heroes = state.units.filter(u => u.owner === 0);
  const untouched = JSON.stringify(trail);
  const rivals = trailIntent(state, 1);
  for (const first of [0, 1]) {
    const orders = [];
    for (const slot of [first, 1 - first]) {
      const id = heroes[slot].id;
      const before = JSON.stringify(orders);
      const plan = duetExample(trail, rivals, id, orders);
      assert.equal(JSON.stringify(orders), before, 'Changed a partner’s plan');
      if (!plan) continue;
      assert.equal(plan.unitId, id);
      assert.equal(plan.move, undefined);
      orders.push(plan);
    }
    const preview = previewTrail(trail, orders, rivals);
    const result = trailTurn(trail, validatePlan(state, 0, {orders}), rivals);
    assert.deepEqual(result.battle, preview.battle);
    assert.equal(preview.duet, result.battle.lastResolution.some(e => e.text?.startsWith('Spring duet')));
    assert.equal(preview.duet, orders.length === 2, 'Suggested a pair that never reached the spring');
    assert.equal(JSON.stringify(trail), untouched, 'A hint or forecast mutated the run');
    if (preview.duet) fields.add(preview.field.name);
    else misses.push({pair, first, seed:trail.seed});
    checked++;
  }
}
console.log(`${checked} openings checked, ${checked - misses.length} duets, ${fields.size} fields.`);
if (misses.length) console.table(misses);
