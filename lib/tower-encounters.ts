import type { Element } from './game.ts';
import type { SimCell, TowerBattleConfig } from './tactics-v22.ts';

type Room = Pick<TowerBattleConfig, 'mapId' | 'training' | 'environment' | 'variation'>;
type Cue = { id: string; name: string; hint: string };
type Layout = Cue & { anchors: readonly (readonly [number, number])[]; element?: Element };

// Each anchor has a counterpart across the central spring. The three motifs
// leave different routes open. In a grove the sheltered passage runs one row
// closer to the spring than the gates in the courtyard or the river fords.
function layout(room: Room): Layout | undefined {
  if (room.variation !== 1 || room.training || !room.environment) return;
  const gate = [0, room.mapId.endsWith(':m44-grove') ? -1 : -2] as const;
  // The door's map ID survives sharing, reconnects and changes of party.
  let seed = 2166136261;
  for (const char of room.mapId) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  const flank = Boolean(seed & 0x10000);
  switch (room.environment) {
    case 'plain':
      return flank
        ? { id: 'arrow', name: 'Arrow lane', hint: 'Side walls last two rounds. Shoot down the middle.', anchors: [gate] }
        : { id: 'split', name: 'Split gate', hint: 'Walls block the middle for two rounds. Take a flank.', anchors: [[-1, 0]] };
    case 'flooded':
      return flank
        ? { id: 'ford', name: 'Dry ford', hint: 'Cross the middle or cast Fire on flooded flanks for Steam.', element: 'water', anchors: [[-2, -1], [-2, 1], gate] }
        : { id: 'channel', name: 'Deep channel', hint: 'Flood slows the middle. Freeze it to slide straight in.', element: 'water', anchors: [[-2, 0], [-1, 0], gate] };
    case 'embers':
      return flank
        ? { id: 'tongs', name: 'Firebreak', hint: 'Push rivals off the clear path into burning flanks.', element: 'fire', anchors: [[-2, -1], [-2, 1], gate] }
        : { id: 'coals', name: 'Hot coals', hint: 'Cross the fire without stopping, or use Water for a Steam screen.', element: 'fire', anchors: [[-2, 0], [-1, 0], [-2, 1]] };
    case 'draft':
      return flank
        ? { id: 'wings', name: 'Crosswind', hint: 'End a move on a side current for +1 movement next round.', element: 'air', anchors: [[-2, -1], [-2, 1], gate] }
        : { id: 'rush', name: 'Tailwind', hint: 'Both sides can ride the middle. Start on a current for +1 movement.', element: 'air', anchors: [[-2, 0], [-1, 0], [-2, -1]] };
  }
}

/** Call only for revealed combat terrain. No prediction of hidden enemies. */
export function towerEncounter(room: Room): Cue | undefined {
  const stamp = layout(room);
  if (stamp) return { id: stamp.id, name: stamp.name, hint: stamp.hint };
}

/** Apply between enemy and allied deployment. Keep immutable arena geometry,
 * field composition, expiry and sight entirely under the usual battle rules. */
export function paintEncounter(
  room: Room & { fixed?: true }, cells: SimCell[], reserved: Set<string>,
  field: (cell: SimCell, incoming: readonly Element[]) => SimCell,
): boolean {
  if (!room.fixed) return false;
  const stamp = layout(room);
  if (!stamp) return false;
  const targets: SimCell[] = [];
  for (const [q, r] of stamp.anchors) for (const side of [-1, 1]) {
    const tile = cells.find(c => c.q === q * side && c.r === r * side);
    // Unknown/future geometry falls back to the original room generator.
    // Validate the entire stamp before mutating any tile.
    if (!tile || tile.well || tile.biome !== 'plain' || tile.ttl || tile.barrier || reserved.has(tile.q + ',' + tile.r)) return false;
    targets.push(tile);
  }
  for (const tile of targets) {
    if (stamp.element) Object.assign(tile, field(tile, [stamp.element]));
    else {
      tile.barrier = 2;
      reserved.add(tile.q + ',' + tile.r);
    }
  }
  return true;
}
