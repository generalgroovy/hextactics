# Expedition 115 · Scouting together

[Host a climb](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Try TIDE](https://hex.iffyotp.chatgpt.site/tower?seed=TIDE) · [Paired runs](expedition-v115.csv)

## One decision on TIDE

Try this on floor 6 in Crossings with eight players. If you have to take all three paths, check the wings before you lock in. The magnifying glass marks a door you can scout. Names under the other buttons suggest who can handle those. You can still look yourself. The first look shows the opposition or camp. A second look at a fight reveals its layout, weapon if present, and a rival’s plan. If all opening plans are known, the extra one arrives on turn two.

![The names and magnifying glass share the scouting work. All three rooms are still hidden.](expedition/scout-team.png)

Suppose three of you picked West and two picked East. Your scout reveals camp on West and three elite rivals on East. The map shows **2 vs 3** and names one player who can join them. That player can press **Reinforce East**, inspect the new split, then choose Ready. Nobody else moves. The camper can watch the other battles and send a shield.

![Pah Ulusz can move from West to East to even the odds.](expedition/reinforce.png)

- **Seven or eight in Crossings.** Cover all three paths on floors 4–7 to give every fighter 30 extra HP that fight. This works on consecutive floors. It replaces the regular 20 HP bonus when both apply. Covering three paths on both 4 and 5 still lets you skip one room across 6 and 7.
- **Six to eight in Free climb.** Fatigue can lower max HP to 40. Wounds can leave you with as little as 10 HP at the start of the next fight. The preview accounts for the cap when you consider changing a third attack to Guard. A highlighted Swap means a healthier partner can give a worn leader a rest if you fight with friends.
- **Regrouping.** In Free climb, win two fights and meet on the next floor to heal wounds and recover up to 20 lost max HP. Bring back three fighting paths to restore all of it. Camp rests its own visitors. A returning camper patches 20 HP and does not count as a second battle for Rally.

![A reunion lets Oh Tipi start a fight at 110 HP and brings the group a shared Rally.](expedition/return-health.png)

The rules are set when a new lobby starts its climb. Older lobbies keep their original travel rules. Changing who enters a room changes your team. It leaves terrain, enemy statistics, weapon placement and individual reward rules alone.

## Full runs

Matched by seed, party size, leader, sign and pilot. Each pilot uses the same combat and reward policies on both versions. All 388 pairs include the terminal outcome. A loss ends the run immediately. A knockout counts each fallen fighter, recruits included. A clean win means no friendly knockouts on any floor.

| Seven and eight players | Wins in 114 | Wins in 115 | Knockouts in 114 | Knockouts in 115 | Clean wins in 115 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed late assignments, 7 | 10/16 | 12/16 | 18 | 10 | 10 |
| Fixed late assignments, 8 | 13/16 | 15/16 | 8 | 2 | 15 |
| Scout and reassign late | 31/32 | 32/32 | 4 | 1 | 31 |
| Follow team suggestions | 35/36 | 36/36 | 7 | 3 | 33 |
| Free climb together | 31/32 | 32/32 | 128 | 42 | 12 |
| Free climb, two fights and reunite | 32/32 | 32/32 | 4 | 4 | 29 |
| Free climb, propose three when available | 31/32 | 31/32 | 23 | 23 | 17 |

**What changed in testing.** The ten initial seeds gave 14/20 fixed late clears in version 114. Trial bonuses of 10, 20 and 30 HP produced 16, 15 and 17 clears respectively. The 30 HP result also had the fewest knockouts. On six additional seeds the late route went from 9/12 to 10/12. Those comparisons guided design decisions.

Extra health alone left the same two front-line champions stranded in the centre on GALE. In three guided trials with different leaders, the group lost that room on floor 7. After extending the healer preference to revealed late pairs, all three trials cleared with S. Wayne and Oll’ I holding Centre. A player’s Ready still takes priority.

Across **all 388 pairs**, including 78 solo starts, clears went from **355 to 362**. Clean clears went from **233 to 255**. Knockouts went from **315 to 205**. Total turns summed over all rooms went from 21,006 to 21,090. Solo remained at 64/78. In six-player Free climb, staying together went from 12 knockouts to nine in ten runs.

**What remains hard.** Fixed assignments still fell on FROST with seven and eight, and on RAIN, IVY and ALBA with seven. Eight on FLINT lost the optional three-fight route on floor 5. The guided duo on FIRE reached floor 9 and lost. Scouting can change both the rooms visited and the teams sent to them. These comparisons measure complete strategies. Automated play cannot establish human win rates or how quickly new players understand a cue.

## Independent sessions

| Route tested locally | Result | Combat turns across rooms | Commands | Shared surveys | Shields |
| --- | --- | ---: | ---: | ---: | ---: |
| 7 on TIDE, late Crossings | Floor 9 won | 71 | 475 | 7 | 13 |
| 8 on FIRE, Free climb | Floor 9 won | 58 | 538 | 7 | 6 |

The TIDE party earned the new bonus on three floors. The FIRE party proposed three fights twice. Both parties saw 19 shared scout assignments across the climb. Each player used a separate credential against the local game server. The checks include shared plans, trades, watching another fight, stale requests, reward claims and the HP forecast at launch. These are scripted clients. The desktop checks exercise the actual interface separately.

## Reproduce

Use Node 24. Run each command on [v114](https://github.com/generalgroovy/hextactics/tree/3b0a8f4dedc4519d0c344f32b7b5b568f697aeaf) and this revision. The first ten seeds are FIRE, MOSS, INK, TIDE, CRAG, GALE, DUNE, FROST, EMBER and RAIN. The other six are BRINE, ACORN, COMET, IVY, ALBA and FLINT.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,TIDE 1 mixed draft '*' 111111111 steezo default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 team oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 7,8 team juul_i_yaina,fimu_yashiha default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5,6,7,8 early oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,DUNE,FROST,EMBER,RAIN 5,6,7,8 late,lateScout oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,DUNE,FROST,EMBER,RAIN 6,7,8 free,relay oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,DUNE,FROST,EMBER,RAIN 7,8 wide oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs BRINE,ACORN,COMET,IVY,ALBA,FLINT 7,8 late,lateScout,free,wide,relay oh_tipi default
```

With a local server running, each command below creates a private party. The HTTP checks give each player an independent session, verify shared volunteers and proposals, and compare the final map preview against each deployed fighter before any turn resolves.

```sh
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 7 TIDE --late
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 FIRE --wide
```
