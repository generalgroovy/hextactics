# Learning to land a pair

[Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Player handbook](../README.md) · [50 matched climbs](tower-discovery-v82.csv) · [Implementation](../LEARNING.md)

**What stays predictable?** The first duel lets you compare the rim and centre of a shot. The second shows how to get out of danger. The first team battle, on floor four, shows just one order. A copper shield means the rival will Guard on this hex. Its partner can still move or shoot. A group that split earlier gets the other order for free on reunion.

Try this with Oh Tipi and Steezo. Centre Water Jet and Ember on the shield. The projectiles must reach their target. A meeting along the way makes Steam there instead. In [one tested opening](../tests/tower-lesson.test.ts), the two attacks form Steam on Dr. Apex, Guard blocks one and the shared aim adds one. Dr. Apex loses four HP. Change the angle or move the second shot to another target to see the trade.

Later floors separate the rivals. Look for an angle that lets one character cover another. A group can spread into pairs, regroup for information or hold a spell until the next turn. The last room puts two champions on opposite wings and a companion in the middle. Defeat all three.

## What fades

| Observable play | What the game can learn |
| --- | --- |
| Move and land a centred damaging shot | Approach and aim |
| Dodge an incoming shot or intercept a shot aimed at your side | Evade and intercept |
| Hit a moving rival on its new hex | Lead |
| Move from a crowd and release a clean cast | Find room |
| Contribute to a centred two-element combo | Pair |

Automatic hints start with a concrete example. A demonstrated result earns a shorter clue. A repeat without asking for the example puts it behind **Hint**. A crowded release or a shot evaded by the rival can bring a clue back. One exchange counts at most once per skill. Teammates, replays, saved snapshots and forecasts never earn credit on your behalf. Hints measure observed outcomes. An accidental success can count, so help stays available.

## Matched trials

Compare [v81](https://github.com/generalgroovy/hextactics/tree/310ca38678886da0493c8237a3743e727d3237b4) with this revision. Both use the same public-board pilots, seeds, route policies and reward preferences. A party can split and lose a seat. A clear here means at least one squad finished. An eliminated fighter can return with wounds after a room win. Later fights exclude duels and services. The pilots do not read hints.

| Cohort | Clears, old → new | Later median turns | What changed |
| --- | ---: | ---: | --- |
| Solo, prioritizes immediate impact | 4 → 3 of 16 | 8 → 8 | Ten reached the final room in both versions |
| Solo, considers lingering fields | 5 → 10 of 16 | 9 → 7.5 | Final room reached 10 → 13 times |
| Two or three together | 3 → 4 of 4 | 6.5 → 5.5 | One fewer late fight lasted at least 12 turns |
| Four to eight together | 10 → 9 of 10 | 5 → 5 | Fights with anyone down rose from 19 to 25 of 40 |
| Two, four, six or eight splitting | 3 → 3 of 4 | 6 → 8 | 18 of 20 seats cleared both times |

Across solo policies the number of fights lasting at least twelve turns fell from **26/111 to 18/117**. The first layout trial kept recruits behind their leader and yielded 12/32 clears with 19 boss visits. A different trial guaranteed five entry HP up to each unit’s maximum and yielded 11/32 with 18 visits. Deploying a lone squad abreast gave 13/32 with 23 visits while preserving the consequences of wounds. The same benefit applies to taking a door alone in a shared run.

The greatest risk is the gap between the solo policies. Squads considering fields improved while immediate attackers lost one clear. Fast shared wins still occur. Six- to eight-player groups cleared all six joined attempts, with more knockouts. Split fights lasted longer. These samples cannot establish the best champion, the human difficulty curve or whether anyone learned a tactic.

## Reproduce

Use the same Node version, then run these PowerShell commands in both checkouts. Each output line records one complete attempt to victory or defeat, including the seed, lead, routes and every exchange.

```powershell
$env:HEX_PILOT='impact'
node --experimental-strip-types scripts/tower-expeditions.mjs 1 companions FIRE MOSS
$env:HEX_PILOT='field'
node --experimental-strip-types scripts/tower-expeditions.mjs 1 companions FIRE MOSS
$env:HEX_PILOT='impact'
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 party FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,4,6,8 split PEARL
```

In the CSV each door is `floor/lane/seats/turns/result`. Combo totals count both teams’ resolved bonuses. A split can show several doors on one floor. Solo runs rotate eight leads. Two rotation slots prefer elite routes, so comparing the leaders alone mixes route choice and champion strength.

**Next playtest.** Give new solo players and pairs the same seed. Before commitment, ask which enemy will stay put and what the shield stops. On a later unmarked floor, record whether they set up a pair without opening Hint, recognize a collision and recover from a miss. In large rooms, measure the wait between a knockout and the player’s next meaningful choice.
