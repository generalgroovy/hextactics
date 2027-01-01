# Expedition 112 · Spread or carry

[Play TIDE](https://hex.iffyotp.chatgpt.site/tower?seed=TIDE) · [Player guide](../README.md#use-a-pair-again) · [Run records](expedition-v112.csv)

## What to try

Start a new expedition. On floor 2, aim Water Jet at dry ground. If a repeat shot will be legal, the preview suggests Ice Run. The next turn, look for a star on the spell and its target. On floor 4, try two different shots from the same Steam hex.

| Aim | Effect |
| --- | --- |
| [Land Water Jet on Steam](expedition/spread-steam.png) | Spread cover across a firing lane. Twin marks follow the last leg of the shot. |
| [Bend Water Jet through Steam](expedition/carry-steam.png) | Pick up Fire at the corner. Choose a new landing for the mixture. |

Both techniques work with either ingredient of all 15 pairs. An unrelated element cannot borrow from a pair. A guarding teammate takes priority over terrain at a corner. An echo takes priority over both. The launch snapshot supplies the field, so one volley cannot chain its own deposits. The first step of a trail may last into the next turn. Ground further out acts immediately. Movement, charge, cover and danger still depend on the final mixture on each hex.

The planner uses public orders and leaves hidden enemy decisions unresolved. A star, twin mark or next-turn hint is an estimate when rivals are unscouted or a friend can still change their plan. The preview checks interceptions, imprints, movement, height, sight and expiry. The turn summary names the caster who spread or carried the field.

## Splitting and returning

Two players who each fought alongside a recruit on separate routes can meet for +2 HP each next fight. Skipping that reunion or visiting camp expires the benefit. The bonus does not stack with the three-path health bonus. Duo suggestions use scouted rosters to avoid matching a champion with their double when the two assignments are otherwise equal.

On floor 8 in Crossings, six to eight active players cover each reachable path, then regroup on floor 9. The adviser rotates the camper when possible and tries to put one healer with a different partner in a two-person ordinary fight. Individual picks take priority. If someone leaves, the remaining routes determine the goal. Free Climb has no coverage requirement. Enemies, terrain and loot rules stay fixed.

The new rules apply to fresh Tower runs. In-progress saves retain their previous combat and route rules.

## Full climbs

| Automated route | Cleared | Cleared without a knockout | Friendly knockouts |
| --- | ---: | ---: | ---: |
| Solo, all 39 starters on FIRE and TIDE | 60/78 | 24 | 90 |
| Team advice, 2–8 players | 121/126 | 93 | 43 |
| Free Climb, 5–8 players together | 24/24 | 8 | 63 |
| Free Climb, 5–8 players following split advice | 24/24 | 17 | 8 |

All runs continued to a win or loss. The co-op seeds were FIRE, MOSS, INK, TIDE, CRAG and GALE. The team runs used Juul I Yaina, Oh Tipi and Mifu as leaders, default signs and the same reward policy. The two Free Climb routes used Oh Tipi and the same group compositions. The pilots follow the public game rules. These tests measure the automated strategies. Human win rates may differ.

| Players following advice | Wins | Knockouts | Floor 8 observations |
| --- | ---: | ---: | --- |
| 2 | 14/18 | 13 | All 17 that reached floor 8 cleared it. One loss occurred on floor 7 and three on floor 9. |
| 3 | 18/18 | 4 | One knockout |
| 4 | 18/18 | 4 | No knockouts |
| 5 | 18/18 | 0 | No knockouts |
| 6 | 17/18 | 17 | Nine knockouts and one loss on INK |
| 7 | 18/18 | 2 | Two knockouts |
| 8 | 18/18 | 3 | No knockouts |

**Compared with release 111**, the same duo sample had four losses on floor 8, 14 wins overall and 16 knockouts. On the new final fork, six-player groups won 12/18 before the healer assignment change and 17/18 afterwards. This comparison used the same saved states entering floor 8 and was then checked in full climbs. Solo fell from 64/78 to 60/78. The larger coordinated parties still win reliably, particularly groups of five, seven and eight. The stronger evidence for a split is how many fighters stay standing.

## Reproduce

Run from the repository root with Node 24. Each command writes one JSON record per climb. The two spread columns in the CSV count party and enemy casts that sent an existing pair down a lane. They exclude ordinary two-element combinations and corner pickups.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,TIDE 1 mixed draft '*' 111111111 steezo default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 team juul_i_yaina,oh_tipi,fimu_yashiha default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5,6,7,8 free,relay oh_tipi default
```
