# HEX Tactics · Crossings

[Play with friends](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Player guide](../README.md#with-friends) · [Expedition architecture](rebuild-v87.md)

## A larger party has more ground to cover

The original eight-person team could concentrate eight attacks on the same few opponents. Adding enemies whenever someone joined would have made it hard to evaluate a door before committing. A host now chooses between Crossings and Free climb. Solo, duo, Classic and existing runs have no new route requirement. Old Expedition saves still load their current room, then use the updated combat rules and future rooms.

**Example with eight players.** Take three rooms on floor two. Bring everyone back to Centre on floor three. Your party has covered four rooms and starts the fight with two enemy orders revealed, if there are two rivals. Everyone gets a free opening Bend. On floors four and five, cover three rooms then two, or two then three. Scout for the elite before deciding which wing needs the extra player. A loss in any wing ends the climb. Floors eight and nine leave room to gather before the boss.

| Decision | Signal | Payoff |
| --- | --- | --- |
| Take a separate door | Live map counts and teammates' portraits | A report for every extra room on the next opening turn after floor two |
| Finish before another group | Watch from the prize screen | Send a two-point shield once from that room. It expires on the recipient's current turn. Piercing hits and terrain bypass it. |
| Join people from another door | Reunited tag and free Bend | Each friendly fighter can spend the saved AP on another action |
| Guard in the flight path | A Relay button, coloured icon and projected field | Pass the guard's primary element to the shot. The guard gets Ward if the projectile travels beyond the corner. |
| A third ally aims at an occupied target | A warning appears when the direct hit would be dropped | Redirect damage, use movement control, intercept or alter the ground |

## Rules that must stay true

- [Doors and prizes](../lib/forge/world.ts) depend on seed, floor, lane and the recipient's build. [Contours](../lib/forge/forms.ts) reserve all eight deployment posts. Joining does not alter enemy HP, count, plan budget, kits, terrain or the prize generator. Enemies can choose different actions when a new target is present.
- [Crossings](../lib/forge/crossing.ts) count doors, once per floor. Three to four players cover 3, 3 and 3. Five to six cover 4, 4 and 4. Seven to eight cover 4, 5 and 4. The middle pair has no camps. Every three-way split there includes an elite.
- Before a lock, enumerate reachable lane sets in a six-bit mask. Reject a choice only if no assignment can complete the pair with the current locks. Undo is always available until launch. A departure can release incompatible locks while preserving choices. An abandoned room never grants a clear.
- The [server reducer](../lib/forge/run.ts) validates sender, target, floor and turn before writing a shield. Originating rooms share a single use. A second sender cannot race a duplicate through the revision check. The receiving battle keeps the original drafts and readiness.
- [Resolve](../lib/forge/resolve.ts) applies the two strongest direct blows per target before protection. Ties prefer piercing, then stable actor order. The cap applies to both teams, including melee. Splash is counted separately for each affected fighter. Collisions, pushes, conditions, ground and healing remain independent.
- [Terrain](../lib/forge/terrain.ts) uses each fighter's final tile after displacement. A spring heals 2 before Dusk's healing penalty. A vent costs 2 HP unless water is present. A beacon adds a signature pip. A bulwark gives Ward. A slipway gives Haste. The summit combines three landmark types.

## Matched full climbs

The [party runner](../scripts/forge-parties.mjs) uses real lobby, route, readiness, support and reward commands through terminal victory or defeat. Each cell has ten attempts across FIRE and MOSS and five leaders (Oh Tipi, Steezo, Wa Bidi, S. Wayne and Haara). The other seats, AI and prize preference stay fixed. Different routes offer different prizes. The rotated variant changes the fifth-floor group assignment only. Prior rooms and picks match the late variant.

| Party | Split early | Split late | Late, rotate on 5 | Two groups when possible | Free, together |
| --- | ---: | ---: | ---: | ---: | ---: |
| 3 | 9 | 10 | 0 | 8 | 10 |
| 4 | 9 | 10 | 10 | 8 | 10 |
| 5 | 6 | 5 | 3 | 10 | 10 |
| 6 | 9 | 5 | 3 | 10 | 10 |
| 7 | 10 | 5 | 10 | 10 | 10 |
| 8 | 10 | 5 | 10 | 10 | 10 |

Crossings cleared **185 of 240** attempts. The longest single fight was 13 turns. On seven and eight seats the late plan cleared **10 of 20** runs. Rotating the fifth-floor teams cleared **20 of 20**. In the three-seat sample that same policy lost every climb, including losses on later floors. Changing who takes a route can change both a fight and subsequent equipment. Compare the next two floors before attributing a loss to an individual hero.

**Limits.** This deliberately small, repeated roster tests the value of assignment. It cannot measure how quickly new players learn the rules or estimate human win rates. Four-player and well-routed large parties remain forgiving. A second sweep on the centre route covered all 33 leaders on FIRE and MOSS with the standard draft. Solo cleared 26 of 66 and duos with Steezo cleared 24 of 66.

## Reproduce

Run from the repository root with Node 24 and the project dependencies installed. The HTTP probe creates a real private party on the specified test service.

```sh
node --experimental-strip-types --test "tests/forge-*.test.ts"
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS 3,4,5,6,7,8 early,late,rotate,pairs,free
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed draft
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5188 8 FIRE --split
```

[Cooperation tests](../tests/forge-cooperation.test.ts) cover every group size, both split orders, leaving, blocked paths, compatibility, room invariance and landmark reachability across 64 seeds. [Combat tests](../tests/forge-engine.test.ts) cover pressure, shield expiry, relay timing and final landings. The [desktop check](../desktop/forge-check.jsx) drives the real controls and captures separate fixtures for a scouted crossing, support from camp and a free relay.
