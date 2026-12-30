import type { Element } from './game.ts';
import type { SimCell, TowerBattleConfig, SimState, Order } from './tactics-v22.ts';

// Only the battlefield has the deployment. A terrain scout on the map
// still describes the ground without hinting at the unseen opposition.
type Room = Pick<TowerBattleConfig, 'mapId' | 'training' | 'environment' | 'variation' | 'routes' | 'practice' | 'stage' | 'encounter'>
  & Partial<Pick<TowerBattleConfig, 'enemies'>>;
const closingPair = (room: Room) =>
  room.practice === 1 && room.stage === 5 && room.encounter === 'combat' && room.enemies?.length === 2;

/** New runs alone use these deployments. The same door puts the same
 * opponents on the same tiles, even if a squad joins or leaves. */
export function rivalPost(room: TowerBattleConfig, index: number) {
  // 4. A shield and its neighbour fit in one burst. Centre both elements
  // on the shield, or split the area between it and the mobile wing.
  if (room.stage === 4) {
    // On maps with twin hazards, the moving rival screens the guard in
    // the clear centre. Starting on the shoulder instead funnels both
    // sides into the same single step and cancels their first shots.
    const anchors = room.practice && layout(room)?.anchors;
    const flanks = anchors && [-1,1].every(side=>anchors.some(([q,r])=>q===-2&&r===side));
    return [{q:3,r:0}, flanks ? {q:2,r:0} : {q:3,r:-1}][index];
  }
  // 5. Two offset approaches leave a gap between the attackers. Spot
  // a landing and cover the lane before they close. Neither move is
  // scripted. The elite version still threatens the flanks separately.
  if (closingPair(room)) return [{q:5,r:-1}, {q:5,r:1}][index];
  if (room.stage === 5) return [{q:4,r:-2}, {q:2,r:2}, {q:5,r:1}][index];
  // 7–8. Leave a clean shot on the point, but force the party to
  // choose between advancing down the lane or protecting its flanks.
  if (room.stage === 7) return [{q:3,r:0}, {q:4,r:-4}, {q:0,r:4}][index];
  if (room.stage === 8) return [{q:4,r:1}, {q:5,r:-3}, {q:1,r:4}][index];
  // 9. Two champions hold opposite wings. Their companion is exposed.
  if (room.stage === 9) return [{q:5,r:-4}, {q:1,r:4}, {q:3,r:0}][index];
  return (room.encounter==='boss'?[{q:4,r:0},{q:6,r:-4},{q:3,r:4}]:[{q:3,r:0},{q:5,r:-3},{q:2,r:3}])[index];
}

/** This opening is a public commitment. Never generate the wing's
 * private order to display it, even when playing alone. */
export function publicGuard(game: SimState): Order | undefined {
  if (game.tower?.stage !== 4 || game.round !== 1 || game.winner !== null) return;
  const lead = game.tower.enemies[0];
  if (lead && game.units.some(u => u.id === lead.id && u.hp > 0 && u.owner === 1))
    return {unitId:lead.id, guard:true};
}

type Cue = { id: string; name: string; hint: string };
type Layout = Cue & { anchors: readonly (readonly [number, number])[]; element?: Element; flank?: Element };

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
  // Later doors sometimes offer two different sources. The outer pair
  // trades the usual surface for a second route through the same map.
  // Keep the 2-turn window and the same number of obstacles.
  if(room.routes && (seed & 0x20000)){
    const anchors=[[-2,1],[-1,0],gate] as const;
    switch(room.environment){
      case 'plain': return {id:'sluice',name:'Sluice gate',hint:'Bend through Water to shoot around the walls.',anchors:[[-2,1],flank?gate:[-1,0]],flank:'water'};
      case 'flooded': return {id:'banks',name:'Clay banks',hint:'Carry Earth into the flood to stop a push.',anchors,element:'water',flank:'earth'};
      case 'embers': return {id:'kiln',name:'Smokehouse',hint:'Mix Dark and Fire to punish a moving rival.',anchors,element:'fire',flank:'dark'};
      case 'draft': return {id:'dawn',name:'Dawn pass',hint:'Mix Light and Air for a longer shot next turn.',anchors:[gate,[-1,0],[-2,1]],element:'air',flank:'light'};
    }
  }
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
  if (stamp && closingPair(room))
    return { id: stamp.id, name: stamp.name, hint: 'Scout a move. Try to catch both rivals from the side.' };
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
  for (const [index,tile] of targets.entries()) {
    const element = stamp.flank && index<2 ? stamp.flank : stamp.element;
    if (element) Object.assign(tile, field(tile, [element]));
    else {
      tile.barrier = 2;
      reserved.add(tile.q + ',' + tile.r);
    }
  }
  return true;
}
