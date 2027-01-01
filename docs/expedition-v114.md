# Expedition 114 · A shield for the other path

[Play TIDE](https://hex.iffyotp.chatgpt.site/tower?seed=TIDE) · [Host a climb](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [356 paired results](expedition-v114.csv)

## Try it with five players

Scout both sides before committing. If a third path is required, send three to the elite. Each of the other two players can bring a recruit. When the third fight is optional, compare those rewards with taking two paths and saving the extra fight for later. The same seed and room always give the same terrain, rivals and loot rules.

On a new climb with **four to eight players**, starting on **floor 4** in either mode, two decisions can save a fight.

| Moment | Choice | Benefit |
| --- | --- | --- |
| Your group defeats a rival | Send your room’s one shield to another fight. Use **Watch** to pick the recipient. | The target can block 20 damage and heal 20 HP this turn, or 10 healing after dusk. Their room gains Rally if it has not already earned one. |
| Two groups win separate fights | Put someone from each group in the same fight next floor. | The mint shield marks a reunion. Start that fight with Rally, an echo and a free first-turn Bend. |

![Two parties can reunite on Centre or East. The mint shield identifies the benefit before anyone presses Ready.](expedition/rally-route.png)

**Rally** catches one knockout. The first champion or recruit who would fall ends the turn with **30 HP**, capped at their current maximum. It can stop a lethal blow, Burn, collision, lingering field or dusk. It never brings back a fighter who fell earlier. The whole room shares one use. It expires at the end of the fight. When two allies would fall at once, one still goes down.

- **Save** means a shield changes a predicted knockout. **Keep Rally** means using a shield now can preserve the room’s rescue for later. A second shield never adds another Rally.
- Hover the shield for its source. Look above the battlefield to see who needs it. A striped area or **~** means the result can still change. Replay and Last turn identify a successful save.
- Camp still grants its usual recovery and can send a shield. It cannot grant Rally. There is no extra cost, menu or vote. Previous lobbies keep the rules they started with.

![S. Wayne would fall to Burn on this turn. The forecast shows the Rally and his resulting 30 HP.](expedition/rally-forecast.png)

## Balance checks

Each comparison matches seed, party size, lead champion, sign, route policy and reward policy. The automatic pilot issues legal commands and plays until victory or defeat, including every loss. A knockout counts every fallen champion, including a recruit. A clean win has none. Turn counts sum fights across rooms. They do not measure elapsed time.

| Players taking the late split | Clears in 113 | Clears in 114 | Knockouts in 113 | Knockouts in 114 |
| --- | ---: | ---: | ---: | ---: |
| 5 | 3/10 | 7/10 | 20 | 10 |
| 6 | 4/10 | 9/10 | 15 | 6 |
| 7 | 5/10 | 7/10 | 18 | 10 |
| 8 | 7/10 | 7/10 | 9 | 6 |
| **Total** | **19/40** | **30/40** | **62** | **32** |

The late pilot follows a fixed assignment even if it puts two fighters against three. On FIRE, MOSS, INK, TIDE, CRAG and GALE, these routes went from 13/24 to 22/24. Across four additional seeds, DUNE, FROST, EMBER and RAIN, they went from 6/16 to 8/16. Eight-player wins stayed level across the ten seeds. On FIRE, an eight-player run previously won by this pilot now lost on 7. Five players on DUNE also lost a previous win.

**Why 30 HP?** On the first six seeds, early help alone won 14/24. Adding a once-per-room recovery of 20, 30 and 40 HP in experimental builds gave 21, 22 and 23 clears respectively. The middle value gave a wounded champion room to act again while keeping a direct spell dangerous. These were tuning comparisons. The additional four seeds were outside that selection.

| Route | Matched runs | Wins in 113 | Wins in 114 | Knockouts in 113 | Knockouts in 114 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Solo, all 39 starters | 78 | 64 | 64 | 73 | 73 |
| Follow team suggestions, 2–8 players | 126 | 122 | 124 | 56 | 29 |
| Take the extra path early, 5–8 | 24 | 22 | 23 | 10 | 5 |
| Take it late, 5–8 | 40 | 19 | 30 | 62 | 32 |
| Scout and reassign late, 5–8 | 40 | 37 | 39 | 20 | 6 |
| Free climb together, 5–8 | 24 | 24 | 24 | 56 | 56 |
| Free climb split and return, 5–8 | 24 | 23 | 24 | 7 | 5 |

Across all 356 pairs, clears went from **311 to 328** and knockouts from **284 to 206**. There were 72 Rally saves. Teammates in another fight supplied 48 and regrouping supplied 24. Scouting and reassigning for late splits won 39/40, compared with 30/40 on fixed assignments. Those runs include changes of route and who fought together. Scouting alone does not explain the difference.

The guided party lost with two players on FIRE floor 9 and eight on GALE floor 7. Solo logs were identical after excluding elapsed milliseconds. Staying together in Free climb still won every trial but cost 56 knockouts compared with five when splitting and reuniting. Several guided groups cleared all their trials. This is a limited test of specific automated players. It cannot establish the win rate or challenge for human groups.

## Multiplayer checks

The HTTP tests use different starting signs, gear trades, choices and battle orders from the matched runs. The five-player late TIDE route fell on floor 7. With the shared route suggestions the same seed cleared, including a Rally save. The late INK party won as well. The server state matched the local rules after each command, including the loss.

| Party | Route | Outcome | Turns across rooms | Commands | Early shields | Saves |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 5 on TIDE | Late | Lost on 7 | 66 | 321 | 5 | 0 |
| 5 on TIDE | Guided | Won | 63 | 378 | 7 | 1 |
| 5 on INK | Late | Won | 61 | 351 | 4 | 1 |
| 8 on TIDE | Guided | Won | 66 | 526 | 9 | 0 |

## Reproduce the run sets

Use Node 24. Run each command once on [v113](https://github.com/generalgroovy/hextactics/tree/bc78e87bc13176aaaaf7a3c2a030bd2fbc0605bb) and once on this revision. Each command prints one JSON record per run. Match by route, seed, seats and lead. The three route policies in the fourth command keep the same combat and reward logic. The scouted policy can change assignments, so the results measure a whole strategy.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,TIDE 1 mixed draft '*' 111111111 steezo default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 team juul_i_yaina,oh_tipi,fimu_yashiha default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5,6,7,8 free,relay oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5,6,7,8 late,early,lateScout oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs DUNE,FROST,EMBER,RAIN 5,6,7,8 late,lateScout oh_tipi default
```

With a local server running, each of these commands starts a new private party with independent credentials per seat. Each client response is checked against an independent local simulation. Claims, trades, stale commands, shared scouts, draft updates, Rally ownership and room transitions are checked along the way.

```sh
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 5 TIDE --late
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 5 TIDE --guided
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 5 INK --late
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 TIDE --guided
```
