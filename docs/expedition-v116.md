# Expedition 116 · Make your own plan

[Host a party](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Try TIDE](https://hex.iffyotp.chatgpt.site/tower?seed=TIDE) · [Paired results](expedition-v116.csv)

## One fork, two decisions

On floor 6 of TIDE, one wing can be camp while the other has three elite rivals. Scout first. Point at a door to see who would fight alongside you and how much HP you would bring. A lone player fields a recruit. Arriving as their second player replaces that recruit, so check the headcount before deciding where to go.

Choose a scouted fight and press **Ask for help**. A friend can pick the marked door to join. The first arrival closes the call, and a late reply leaves the second volunteer’s path unchanged. Everyone still chooses when to press **Ready**. **Show plan** is optional on floors 3–8. Proposals sent by a friend still show up for the group.

![A player asks for help in the East fight. The mint edge shows the door a friend can pick.](expedition/v116-friend-call.png)

![Focusing Centre previews two fighters against two rivals and 60 of 70 HP for Oh Tipi.](expedition/v116-compare.png)

## In the room

A new party of six to eight carries wounds in both modes. Floors 3–8 cost 20 max HP per deployed fighter. A team play waives that cost for both participants, once each. You can partner with a recruit on a side path. If your first teammate has already earned the waiver, you can still earn yours. A check confirms the play. A forecast can change when a hidden rival moves or a teammate changes their order.

| Play | Set it up | What can go wrong |
| --- | --- | --- |
| Protect | Spend 1 AP to absorb a direct hit on another fighter. | A miss, a piercing hit or protection already covering all the damage leaves nothing to block. |
| Relay | Bend a damaging cast through a guarding friend with a different element. | An interception or a shot that borrows no second element fails to land the mix. |
| Pincer | Strike a rival while a partner hits them with a spell. | A blocked attack or a third hit beyond the two-hit limit cannot count. |

In Crossings, covering all three paths on floors 4–7 adds 20 HP per fighter for that room. In Free climb, extra attacks beyond the direct hit limit still cost 10 max HP per attacker per turn, up to 30 per floor. You can carry wounds below the 40 max HP floor. You always start a fight with at least 10 HP.

Meeting another path heals up to 20 HP. Returning from two separate fights restores up to 10 lost max HP too. Meet after three separate fights, rest a champion in reserve for one room, or visit camp for full recovery. Camp cannot earn a two-battle reunion. An existing lobby keeps its previous rules. Moving to a different door or losing a connection never recalculates the travel rules.

![A Protect preview shows a block of 30 and an estimated travel waiver.](expedition/v116-protected.png)

## What changed in full runs

Each row compares the previous release with this one using the same seeds, starting rosters, default signs, combat pilot and reward policy. A defeat ends that run. A knockout counts a downed friendly fighter, recruits included. A clean win means no friendly knockouts. Route suggestions can change after scouting or as health changes.

| 6–8 players | Runs | Wins in 115 | Wins in 116 | Knockouts in 115 | Knockouts in 116 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Crossings, suggested paths | 42 | 42 | 39 | 6 | 30 |
| Fixed late assignments, 7–8 | 20 | 17 | 9 | 7 | 34 |
| Scout and reassign late, 7–8 | 20 | 20 | 20 | 1 | 3 |
| Free climb together | 30 | 30 | 30 | 33 | 78 |
| Free climb, split and meet | 30 | 30 | 30 | 7 | 44 |
| Free climb, try three fights, 7–8 | 20 | 20 | 19 | 13 | 36 |
| **Total** | **162** | **159** | **147** | **67** | **225** |

Clean wins fell from 119 to 67 in those 162 runs. The largest change was the seven-seat fixed late split, down from eight wins to three in ten. Scouting and rearranging the same group won all ten. Free climb together remains forgiving. Those pilots won all 30, with five clean wins. These results measure specific automated policies. They cannot establish a human win rate or how easily new players learn the rules.

The other **102 controls** cover 39 solo starters on FIRE and TIDE, plus two through five seats on six seeds. All 102 matched the previous outcome, final floor, knockout and turn counts.

### Two checks on the incentives

- **Rotate a tired leader.** In 54 matching runs, a second pilot swapped when a leader had under 70 HP and the reserve brought at least 20 more to a group. Wins rose from 51 to 53 and knockouts fell from 79 to 14. This pilot also tried to spend spare effort on Protect, but found no eligible changes. The measured difference came from swaps. Separate tests exercise real blocks.
- **Isolate the benefit.** In a separate local copy, skip only the call to `recordPlays` in `advanceTurn`. Every deployed fighter pays the travel cost. Across 36 otherwise identical starts, wins were 28 without the waiver and 34 with it. Knockouts were 68 and 40. Effects can change later decisions. This comparison measures the whole run, including those consequences.

### Reproduce

Use Node 24. The baseline is the [v115 table](expedition-v115.csv). Match by route, size, seed and leader. Use the same command with `--adapt` for the leader rotation subset. For the no-credit trial, run the six short seeds below with sizes 6,7,8 and routes team,relay in the isolated copy. The room server has no switch for changing the reward.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,TIDE 1 mixed draft '*' 111111111 steezo default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 team oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 7,8 team juul_i_yaina,fimu_yashiha default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,DUNE,FROST,EMBER,RAIN 7,8 late,lateScout,wide oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,DUNE,FROST,EMBER,RAIN 6,7,8 free,relay oh_tipi default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 6,7,8 team oh_tipi default --adapt
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 7,8 free,relay,wide oh_tipi default --adapt
```

### Network checks

Two complete TIDE runs used separate credentials for seven and eight HTTP clients. Both reached the summit. The seven-seat late split used 518 commands and the eight-seat Free climb used 490. Each exercised six route calls, checked that other clients saw the caller and the resolved plays, and verified that a second reply could not move someone after the call closed. Both compared projected arrival HP with the actual board. These were scripted clients against the local room service.

```sh
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 7 TIDE --late
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 TIDE --wide
```
