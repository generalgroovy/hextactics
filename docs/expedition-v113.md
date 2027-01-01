# Expedition 113 · Save a friend with Water Jet

[Play TIDE](https://hex.iffyotp.chatgpt.site/tower?seed=TIDE) · [Host a party](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [All 288 run records](expedition-v113.csv) · [Previous runs](expedition-v112.csv)

## What to try

**Steezo has 10 HP and is burning.** Point at him to see what stops Burn. Select Water Jet, then point at **Put out Burn**. It shows where the spell will land and compares Steezo’s health with ending the turn now. You can save him with an attack spell even if you have no healing spell.

![Water Jet lands on Steezo, preventing a knockout.](expedition/save-friend.png)

| What you see | Try | Why it can help |
| --- | --- | --- |
| Burn | Water or Cleanse | Clears Burn before its damage. |
| A hot vent | Water | Cools the vent before it can deal 20 damage. |
| Fire on the ground | Water | Steam stops the fire damage and blocks 10 spell damage. |
| An incoming spell | Earth under a friend | Cover reduces an ordinary spell hit by 10. Pierce gets through. |
| A wounded friend on Light | Water | Spring heals 20 HP at turn end. |
| A friend moving onto Water | Air | Current heals a fighter who moved and gives Haste. |

These are examples, not permanent shortcuts. From floor 2, the game checks up to three promising legal aims for the selected spell. The comparison includes automatic Guard. A terrain suggestion requires better forecast health for someone, no ally losing health relative to the original forecast, and no loss of a confirmed friendly hit. A useful intercept or a teammate’s plan can take the same space. Hidden actions can still change the result. Point or focus to inspect, click to draft, then Undo to change your mind.

## How much damage will I deal?

A champion with 10 health in the old scale now has **100 HP**. An ordinary 30-point hit against Guard leaves 10 damage before the roll. In a new climb you will usually see 9, 10 or 11. A **critical hit** has a 5% chance and increases the unblocked damage by 25%, rounded to the nearest point. In this example 10 becomes 13, then the same small variation applies. A fully blocked hit deals zero. Healing and ground damage stay fixed. Point at a fighter for the source of a critical hit.

![The gold Crit marker shows the rolled hit.](expedition/crit-preview.png)

A 20,000-seed check produced 1,002 critical rolls (5.01%). The variation was −1 on 5,043 rolls, 0 on 9,977 and +1 on 4,980. Every target of one attack shares the roll, with each target’s defences applied separately. The preview, multiplayer service and replay use the same roll. Movement and hidden enemy orders can still change who gets hit or how much protection they have. Previous saves retain their old damage calculation.

## What does a move cost?

One teal dot costs **1 AP**, two cost **2 AP**. Ordinarily those buy up to two or four steps. Water takes two steps, Mud takes three, uphill adds one, and contiguous ice takes just one. The total shown for the route includes those changes. Point at Move to see your champion’s limits. Press **/** to look up a word, including the old term “effort”.

![Two AP for three steps, including the extra step for Flood.](expedition/move-cost.png)

## When should we split?

- **Solo or a separate path on floor 7** · Keep three different weapons in your inventory. On floors 8 and 9 each armed champion gets the normal 20 HP plus 20 more for winning their own path. The second bonus shares a cap with the reunion benefit. A recruit is welcome on your path. Trading away your third weapon can change the next fight.
- **Five players in Crossings** · Cover five rooms on floors 4–5 to need only four across floors 6–7. Cover four early and you need five later. Camp counts.
- **Seven or eight** · Cover all six rooms on floors 4–5 to need five on 6–7. Cover five early and you need six later. The map checks reachable paths when someone leaves.
- **Six** · The existing five-room goal on 6–7 stays in place. Six already had the narrowest margin at the last fork. For six to eight players, cover reachable paths on floor 8 and reunite on 9.

[Preview an early split on the map](expedition/early-crossing.png) · [See the combined HP bonus](expedition/summit-support.png)

These changes apply to new climbs. Old saves keep their route and HP rules. Free climb keeps open path choice. Team size never changes the enemies, map or loot within a room.

## Matched full climbs

The comparison uses identical seeds, lead champions, default signs, combat decision rules and reward policy. The team pilot follows the in-game route advice. Different paths can change the fights, loot and later decisions. A clean win means no champion, including a recruit, was knocked out. The following 204 runs plus 48 Free climbs match the previous release.

| Players | Wins before → now | Clean wins before → now | Knockouts before → now |
| --- | --- | --- | --- |
| 1 | 60 → 64 of 78 | 24 → 30 | 90 → 73 |
| 2 | 14 → 17 of 18 | 10 → 9 | 13 → 12 |
| 3 | 18 → 18 of 18 | 14 → 13 | 4 → 5 |
| 4 | 18 → 17 of 18 | 14 → 11 | 4 → 8 |
| 5 | 18 → 18 of 18 | 18 → 15 | 0 → 3 |
| 6 | 17 → 17 of 18 | 6 → 8 | 17 → 12 |
| 7 | 18 → 17 of 18 | 16 → 13 | 2 → 7 |
| 8 | 18 → 18 of 18 | 15 → 9 | 3 → 9 |

**Solo** covered all 39 starters on FIRE and TIDE. Seven of the 14 losses came on floor 8. Eight previously lost runs now cleared, while four previous wins became losses. **Duos** reached floor 9 on 17 of the old runs and on all 18 new ones. The summit stopped Oh Tipi on FIRE. More duos finished with a knockout. **Groups of three to eight** lost three climbs, with four players on INK floor 4, six on INK floor 8 and seven on FIRE floor 7. Eight-player teams still won consistently, but nine of the 18 took casualties.

**Free climb** used five to eight players, one lead and six seeds. Staying together won 24/24 with 56 knockouts. Splitting and reuniting won 23/24 with seven knockouts. The five-player team lost on GALE floor 7. Both strategies previously won 24/24, with 63 and eight knockouts respectively. Nobody in these groups took their own path on floor 7.

**36 additional route trials** used Oh Tipi with five, seven and eight players. The early split pilot won 18/18 with six knockouts. The late pilot won 11/18 with 28 knockouts. Four of those seven losses were five-player parties. Late splits can still be punishing even when the map offers an easier route. These pilots use different assignments throughout the climb.

These are automated results. A small sample on fixed seeds can expose fragile routes. It cannot predict player win rates or isolate the effects of route changes, equipment and damage rolls.

## Multiplayer checks

Two additional TIDE climbs used the local HTTP service and separate seat credentials. Both reached and won floor 9. The duo cleared different fights on floor 7 and met for the last two floors. The server and preview agreed on both characters’ HP, including 20 extra HP each through the summit. The eight-seat party used all three paths on 7 and 8, then shared the last fight. All seven surveys were visible from another seat. These are protocol tests with automated players.

| Seats | Rounds across rooms | Commands | Prizes claimed | Cross-room shields |
| --- | --- | --- | --- | --- |
| 2 | 48 | 190 | 16 | 3 |
| 8 | 64 | 511 | 64 | 11 |

## Reproduce with Node 24

Each command writes a JSON record per climb. The last four columns in the CSV count rooms visited on floors 4–7, including camp. Blank cells mean the run ended earlier.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,TIDE 1 mixed draft '*' 111111111 steezo default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 team juul_i_yaina,oh_tipi,fimu_yashiha default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5,6,7,8 free,relay oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 5,7,8 early,late oh_tipi default
```

With a local development server on port 5173, run the two service checks separately.

```sh
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 2 TIDE --split
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 TIDE --guided
```
