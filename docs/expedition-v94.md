# Expedition 94 · Choosing when to split

[Play](https://hex.iffyotp.chatgpt.site/tower) · [Host a party](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Co-op rules](../README.md#with-friends) · [Results for 1,440 climbs](expedition-v94.csv) · [All 420 starter and sign pairings](expedition-v93.md#all-420-combinations)

**Try this with a party of five.** Pick Centre together on floor 4. Before you ready up, the map tells you that this commits you to all three doors on floor 5. Splitting across two doors now would let you take two again next floor.

![The group is considering Centre. The next floor would need all three paths.](expedition/outlook.png)

If you stay together, **scout both sides** on floor 5. The crossed swords mark the elite. Send three players there and one to each other room. Each lone player controls their recruited companion as well. Going straight from one room to three in Crossings gives each fighter **2 extra HP** for that fight. When one room clears, its group can send a shield that also heals. Meet in Centre on floor 6 to borrow an element and Bend a shot for free.

![One person has picked the elite fight. A teammate can pick West to join them.](expedition/backup.png)

## Five players in Crossings

Three different leaders on 24 seeds gave **72 attempts for each route**. A clear requires every occupied room to survive and the party to win at the summit.

| Choice | Clears | No friendly knockouts on a clear |
| --- | ---: | ---: |
| Previous version, fixed late split | 34/72 | 14 |
| Current version, same late split | 50/72 | 23 |
| Scout and reassign only on the late splits | 70/72 | 32 |
| Scout and consider the split on both floors | 69/72 | 47 |

The older fixed late route always left the same seat on East. On INK, TIDE and RIVER this stranded one player against an elite group. The second row keeps those assignments, so the change in outcomes comes from the added health for the split. The third row keeps the same split timing and changes placement. When several assignments cover the same threats, the suggestion favours higher combined health and equipped weapons for the pairs going alone. The fourth lets the party use two rooms twice. It tests a different strategy.

On ten more seeds, fixed late groups cleared **21/30** and the suggested late groups cleared **26/30**. The first 24 seeds prompted changes to the recommendations. This extra set checks how the resulting plan performs on other layouts.

**The cost of waiting is still real.** A lost side fight ends the climb even if everyone else wins. Scouting tells you where help is most useful. It cannot guarantee that a lone player will win.

## Free climb with six to eight players

A third simultaneous direct hit on the same target gives that rival Ward and charge. From floor 3 through floor 8, one or more wasted hits also lower the deployed fighters’ **maximum HP by 2** for the journey. The cost applies at most once per floor. Rest at camp, swap that fighter out for a whole room or meet again after winning two fights on separate paths to recover the lost capacity. Minimum capacity is 2. Fighters travel with at least 1 HP.

If one player visits camp, their own champions rest. Reuniting still heals everyone up to their current limits and grants the opening Bend and echo. Restoring a whole party’s reduced limits takes two separate victories. On the map, the orange number is the amount of missing capacity. The preview updates as friends pick doors.

![The eight-player party has scouted two ordinary fights and an elite. The proposed split keeps four players on each ordinary path.](expedition/survey.png)

| Players | v93 together | v94 together | v94 scout and regroup | Clean finishes together → regrouping |
| ---: | ---: | ---: | ---: | ---: |
| 6 | 72/72 | 69/72 | 69/72 | 20 → 39 |
| 7 | 72/72 | 61/72 | 72/72 | 3 → 48 |
| 8 | 72/72 | 63/72 | 72/72 | 1 → 50 |
| **Total** | **216/216** | **193/216** | **213/216** | **24 → 137** |

With six players the first recommendation put four against an elite and left two in the other room. All seven defeats on that route happened in the smaller group. Testing **three and three** on the same seeds raised clears from 65 to 69. The map now recommends the even split when the party is free to choose. With seven or eight it can send a fourth or fifth player to the tougher room.

The all-together route remains available. In a party of eight, trying to concentrate every attack on one target produced many knockouts. Practical alternatives include intercepting a shot, setting up a relay, supporting another target or rotating an injured champion into reserve. Larger parties still clear very often with good assignments.

## What was held constant

- **Rooms** retain their seeded map, enemies, weapons and reward rules at every attendance. The game tracks the party’s health, last routes and scouting separately. Regression tests compare the same doors with one to eight players.
- **The comparison** used the same seats, leaders, seed, first non-spell reward preference and automated combat policy. For all 288 before-and-after pairs, the door IDs, room types, forms and seat assignments matched on every shared floor. Paths can offer different rewards when the strategy changes.
- **The sample** contains 1,440 distinct v94 attempts and 288 matching v93 baselines. Different leaders on one seed can share the same side fight. The outcomes are correlated. Some seeds informed tuning. The counts measure these specific automated strategies. Human success and enjoyment still need playtesting.
- **The pilot** uses the map clues. It does not optimise combat around every opening report or systematically swap out tired champions. A full climb ends at the summit or the first lost room, including early defeats. A clean clear excludes any friendly knockout. A turn in each of two parallel rooms counts twice in the CSV.

### Reading the results file

| Route | Decisions |
| --- | --- |
| centre | All 35 leaders on FIRE, MOSS and INK. Solo and two-player climbs with Steezo each cleared 87/105. |
| early / late | Fixed assignments in Crossings. Five-player late groups use one room on floors 2, 4 and 6, then three on 3, 5 and 7. |
| lateScout | Same late timing, with side scouts and suggested assignments on the three-way floors. |
| scouted | Use reachable side scouts and let the group recommendation choose assignments throughout the crossings. |
| free | Free climb, everyone goes Centre. |
| rest / tour | One visits a scouted camp, or the party splits blindly between West and Centre on floors 3, 6 and 8. |
| relay | Scout the reachable doors in Free climb. When fatigued, follow the suggested two-fight split and regroup. Stay in Centre without advice. |

[Download results](expedition-v94.csv). The v93 column is empty for routes outside the paired comparison. The last column records the door IDs and group sizes on the final floor attempted.

### Reproduce

Use the [local setup](../README.md#run-locally). The main comparison uses Oh Tipi, Der Scheer and Kirtap Reburg in the lead seat. The first 14 seeds also cover the two additional Free climb routes. Ten more seeds extend the primary comparisons.

```sh
node --experimental-strip-types scripts/forge-parties.mjs BIRD,SUNRISE,MINT,QUARTZ,SEA,MEADOW,STAR,SMOKE,BARK,RAIN 5 late,lateScout oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,RIVER,EMBER,ROOK,ASH,FROST,RIDGE,STORM,LOAM,HUSH,THORN,BLAZE,FOAM,OWL,SHORE,WREN,LARCH,FLINT,PEAK 5 late,lateScout,scouted oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,RIVER,EMBER,ROOK,ASH,FROST,RIDGE,STORM,LOAM,HUSH,THORN,BLAZE,FOAM,OWL,SHORE,WREN,LARCH,FLINT,PEAK 6,7,8 free,relay oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,RIVER,EMBER,ROOK,ASH,FROST,RIDGE,STORM,LOAM 6,7,8 rest,tour oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 3,4 early,late,scouted,free oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5 early oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 6,7,8 early,scouted oh_tipi,der_scheer,kirtap_reburg default
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK 1,2 mixed draft '*' 111111111 steezo default --read
```

[Previous release](https://github.com/generalgroovy/hextactics/tree/79adca0d2d36e3a028e7f8261cdea53c22a6dc5c) · [Back to the player guide](../README.md)
