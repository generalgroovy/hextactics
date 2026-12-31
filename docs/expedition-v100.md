# Expedition 100 · Free climb

[Play with friends](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Player rules](../README.md#free-climb) · [300 run records](expedition-v100.csv)

## The decision at a fork

From floor 3, scout Centre and one side. A second fight offers a second weapon and information next floor. Once a team defeats a rival, its players can send one shield across to a live fight. Use the shortcut for the most vulnerable ally, or use Watch to choose a different target. The room shares that one use. It blocks 2 and heals 2, falling to 1 healing after dusk. A team that has finished can still help if it saved its shield.

![A rescue is available while both rooms are still fighting.](expedition/early-aid.png)

- Four or more Free climb seats unlock early rescue. Bring fighters from two victories together for full recovery next battle. Returning campers restore 2 HP to injured friends, while resting both of their own fighters. Both types of reunion still grant an echo and a free opening Bend.
- Six to eight seats trade a smaller first mistake for a higher price on repeated overkill. Extra attackers cost 1 max HP each on departure, capped at 3 per floor. One splash counts once per caster per turn. Two max HP is the floor.
- Seven or eight players can get a **Risky** suggestion once all three battles are known and every active champion has at least 6 HP before gear bonuses. Three players take the elite. Each other path gets at least two. The party can change any tentative pick or stay together. The two-room plan remains available by scouting just two fights.
- The starting lobby fixes the rules. A departure, a late reconnection or moving between doors cannot change enemy stats, abilities, terrain, loot or prize generation. A save without the new relay flag keeps its earlier recovery and rescue rules.

## Matched trials

Each cell gives **clears / attempts** and total friendly knockouts. The original build was `73447b8`. Use the same Oh Tipi roster, Comet signs and first non-spell prize policy. Each route ran FIRE, MOSS, INK, TIDE, DEW and SALT at every size from four to eight. Combat, aid, trades of blows, defeats and prizes use the actual rules. The automated pilot uses a rescue when available. It makes no reserve swaps. A wipe counts as a loss at that floor.

| Players | Route | v99 | v100 |
| --- | --- | --- | --- |
| 4–5 | Together | 12/12 · 8 | 12/12 · 8 |
| 4–5 | Fixed split | 7/12 · 18 | 9/12 · 16 |
| 4–5 | Camp | 12/12 · 2 | 12/12 · 0 |
| 4–5 | Follow advice | 12/12 · 8 | 12/12 · 5 |
| 6–8 | Together | 17/18 · 90 | 17/18 · 118 |
| 6–8 | Fixed split | 18/18 · 14 | 16/18 · 34 |
| 6–8 | Camp | 17/18 · 74 | 14/18 · 84 |
| 6–8 | Follow advice | 17/18 · 13 | 15/18 · 16 |

Together uses Centre every time. Fixed split alternates seats between West and Centre on 3, 6 and 8, even if West is a camp. Camp sends one traveller to a discovered camp on those floors. Follow advice scouts all three paths before picking, so it sometimes accepts the riskier third battle. That comparison measures the combined effect of advice and rules. Only the fixed routes isolate the routing policy.

**Second roster.** Muun Sheyn, default signs, GLASS, CLOVE, WIND, MOON, SNOW and PLUM. For 4–5 players the together and advised routes cleared 12/12 and 10/12. For 6–8 they cleared 18/18 and 15/18 with 74 and 17 knockouts. The two-room-only advice trial cleared 18/18 for large groups on both seed sets. The optional third fight gives a concrete reason to weigh the extra information and weapons against a wipe. Staying together remains a reliable way to reach the summit. Knockout counts include partial runs and therefore depend on how far a group gets. Human preferences and success rates remain unmeasured.

### Reproduce

Run the first command on both revisions. The second uses Muun Sheyn’s persistent save ID. The CSV encodes each floor as a space-separated group, with b for battle or boss, e for elite, c for camp and a digit for the number of seats.

```sh
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 4,5,6,7,8 free,tour,rest,relay oh_tipi
node --experimental-strip-types scripts/forge-parties.mjs GLASS,CLOVE,WIND,MOON,SNOW,PLUM 4,5,6,7,8 relay,free anh_kaah default
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
```

## Loading and handoff

The valley and 70 affinity stone cells are generated once from the art rules. Moving sparks and reflections remain live. A selected room warms its terrain and spell effects. The first island can start during champion selection. While a party fights, the other occupied islands prepare one by one. The cache holds three landscapes. Enemy planning yields between candidates while waiting on the map or playing a replay. Only public hints and announced opening orders are cached. The resolver always calculates its own complete orders.

Observed in isolated WebView2 profiles on one Windows machine. The roster’s worst frame gap went from 88.6 ms on the initial check to 45.1 and 53.2 ms in the two final solo checks. Entering immediately drew the first board in 54.5 ms. Waiting at the fork gave 35.8 ms. The two crowded map checks drew the first board in 7.6 and 6.5 ms. One map transition still showed a 63.9 ms gap. The eight-seat volley measured 17.5 ms median and 33.6 ms worst. Different hardware, cold downloads and network delay can change these times.

For a service check, run `desktop/Test-Party.ps1 -Route relay -Seed FIRE` against a local server. The explicit `-Live` option targets the public game. The harness requires independent profiles, a real rejoin, a pair preview and undo, split rooms, early aid, three reunions, eight rewards per seat and identical winning snapshots. It uses scripted players on the same machine.
