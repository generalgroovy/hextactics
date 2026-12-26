# Shared Tower encounters

Open **Co-op Tower** from the main menu or `/tower?play=friends`. The host sets a limit of two to eight people. Share the invite, pick two fighters each and mark ready. A host can start with two ready players if the other places are empty. All present players must be ready.

## Map → room → prize → map

1. **Map.** Every squad chooses a reachable door. Each champion can scout one detail. Pick a friend’s path to join them. You can withdraw or change a choice while others decide. Changing a door preserves scouting costs. Eight players see ten lanes. Every split keeps one common destination reachable next floor.
2. **Room.** Choosing the same combat door creates one shared battlefield. Different doors resolve separately. Rest and recruitment choices belong to the individual squad. A room cannot receive new combatants mid-fight.
3. **Prize.** Each player reviews their own result and takes a reward. A victorious group restores fallen allies to one health. The stairs wait for every surviving squad. Finishing early lets you watch another battle. The next floor unlocks in one server update and shares spell knowledge across the party. Affinity and equipped slots still apply.

## Reading a shared turn

The top strip shows the door letter, round and ready check for each squad. Select a friend to watch their room. **My squad** restores your controls and draft. A squad with no standing fighters may watch while allies resolve the turn. Retirement removes its own fighters and releases its outstanding locks. Closing the browser preserves the seat and keeps the group waiting.

- Team plan includes selected movements, guards and spells. Aiming before clicking previews a change locally. A short debounce sends chosen orders. The active view checks for updates about every 620 ms during shared combat, with slower background checks and backoff. Actual latency also depends on the network and server.
- Hover an order to isolate its field. Select it to frame the caster, move and affected hexes. A dashed boundary indicates an ordinary field, a solid boundary marks a mixture and an exclamation warns about direct friendly fire. The forecast checks for blocked allied landings, sight after movement, consumed scrolls and interceptions. A midair collision replaces the original impacts.
- These are allied projections. Sealed enemy movement and spells can change the outcome. Every living squad confirms its own orders. All movement resolves first, followed by simultaneous spells.

## Trading

New co-op parties receive one single-use scroll per squad when entering the first combat floor. The six scrolls cycle by seat. Solo runs and existing parties keep their original inventories.

Choose **Trade** when both squads have chosen the same door, during the shared opening plan before anyone locks, or after both have cleared the same room. The last window includes prize selection, the stairs and the following map. After entering another room the new grouping applies. Safe rooms and combat rooms are identified by their exact seeded door.

Select a partner, a charm or scroll to offer, and the receiving fighter. A filled slot proposes a swap of the same item type. An empty slot proposes a gift. Only the recipient can accept. Either side can cancel. There is one outgoing offer per player. New offers replace it. The room rechecks both slots, eligibility and all shared drafts before applying a change. Clear conflicting orders before retrying. No health, affinity or characters are transferred.

## Implementation and verification

- `tower-rooms-v23.ts` keeps one copy of each battle. Server checks bind all actions to a seat. Per-seat steps, request receipts and compare-and-swap writes prevent double acceptance or resolution. Private seat credentials and enemy orders stay out of public snapshots. Only participants see their offers. An authorized unchanged view can receive HTTP 304. A change of viewer, watched seat, run or version invalidates the stamp.
- `tower-shared-battle-v23.ts` namespaces actor IDs by seat. A squad has at most three fighters. Teams still use sides 0 and 1. The radius grows from 9 to 13. Seven and eight squads deploy in adjacent groups on the largest terrain size. Each squad contributes its own scaled enemies. The bounded planner in `tower-squad-plan.ts` scores movement and a limited set of target areas for seven or more standing enemies.
- `tower-intent.ts` uses the native Tower spell, movement, collision and terrain rules. The board and order list consume the same preview. `tower-trade.ts` handles equipment transfers without changing old save formats.
- Run `node --experimental-strip-types --test tests/tower-shared-battle-v23.test.ts tests/tower-intent.test.ts` for ownership, split rooms, progression, projected effects and trades. The checkpoint test uses controlled victories to isolate progression. With local D1 and a built server on port 8792, run `node --experimental-strip-types tests/http-tower-eight.mjs 8792` for eight independent HTTP clients in one fight and a four-plus-four split.
