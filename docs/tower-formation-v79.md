# Tower 79 · Where to stand and when to intercept

[Start a climb](https://hex.onetruepath.chatgpt.site/tower) · [Bring friends](https://hex.onetruepath.chatgpt.site/tower?play=friends) · [Matched results](tower-formation-v79.csv) · [Previous rules](tower-elements-v78.md)

Friends should be able to save each other with a well-aimed spell, see why it worked and decide how to use the ground it leaves. The same choice should work when one person controls the squad.

## Two ways to make Steam

| Protect a friend | Finish a rival |
| --- | --- |
| [![Water Jet crosses Ember before either reaches its target.](guide/steam-v79.webp)](guide/steam-v79.webp) | [![Water Jet and Ember both reach Steezo. The review shows their contributions and the damage blocked.](guide/review-v79.webp)](guide/review-v79.webp) |
| The trajectories meet in time. Both projectiles stop. The marked area becomes Steam for 2–3 turns. A nearby fighter can Strike through the mist. | The blasts overlap on Steezo. Water Jet 4 and Ember 4 become 4 in Steam. Guard blocks 1 and the combo adds 1. Steezo loses his remaining 4 HP. |

**Try the other outcome.** Select the reaction in the forecast or review. Add Earth in Mix. A Hot Spring clears the sight block, but the rival on that tile can heal. Close Mix to return to the same draft. A line crossing on the screen alone does not guarantee an interception. Look for **No direct hits** at the meeting.

[See the interception in Review](guide/intercept-v79.webp) · [See eight orders and a four-element mixture](guide/eight-v79.webp)

The short cue gives the effect and one response for every recipe, including ice. Focus or hover for the rule. The board marks the actual area on elevated tiles. A brief flash that only hurts on formation is labelled when refreshed. Review distinguishes the spell hit from a later slide, wall hit or field effect. A forecast without a revealed rival order assumes that fighter holds position. It updates when the report or an ally's draft changes.

## What changes in a new run

| Situation | Decision |
| --- | --- |
| One squad enters a full battle, including a lone player on a split path | Each ally starts with **Ward 3**. The first damaging volley spends it. It expires after three turns. River stone brings that fighter to 5. Piercing or damaging ground can still hurt. Use the opening to cross danger or spend AP scouting. |
| Several squads enter together | Leaders deploy in front of recruits. Count the other living allies within **two hexes** after movement. Three or more makes a caster **Crowded**. Amber triangles mark risky landings. |
| Cast while Crowded | Pay **2 HP once** at release. Each direct spell hit or heal is capped at 1. The field, control and combo still work. An intercepted cast still pays. A spell that fails to launch does not. Strike and Guard avoid the cost. |
| Two healers aim at one fighter | Only the strongest direct spell heal restores HP. Direct a spare heal elsewhere or change the ground. Terrain recovery, drain and bonds still contribute. The two strongest hostile spell hits still deal direct damage. |

The first two teaching fights are unchanged. Room maps, enemies and prize options remain fixed for a given door. The cast and healing limits apply to both sides. A full battle win restores 2 HP up to maximum, with a minimum of 3 HP even for a defeated ally. A knockout can cost turns or jeopardize a split without ending a group climb.

| Stay crowded | Step clear |
| --- | --- |
| [![A crowded shot would cost 2 HP and hit Steezo for 1.](guide/crowded-v79.webp)](guide/crowded-v79.webp) | [![Same caster, spell and target. Moving to H12 restores full power.](guide/open-lane-v79.webp)](guide/open-lane-v79.webp) |
| Oh Tipi casts from the group. Water Jet costs him **2 HP** and takes Steezo from **4 to 3**. | Spend **1 AP** on H12. The aim stays on L10. Oh Tipi keeps **8 HP** and the shot predicts a knockout. |

These are controlled in-game test scenes. A real opponent can move or Guard. **Full power** offers a legal alternative only when the visible plan permits it. The game checks up to five nearby candidates, keeps the same target, rejects forecast HP losses for allies and leaves teammates' orders alone. You have to choose it. Undo restores the previous draft. A contested landing can put you back in the crowd at release.

## What the comparison measures

In [version 78](tower-elements-v78.md) the two solo pilots together won 11 of 64 attempts. Four to eight players taking one route lost a fighter in just one of 40 later battles. A larger enemy health pool would also punish a lone squad taking that door. Permanent armour would make long solo fights even slower. Opening protection buys time once. Formation makes a volley more expensive only if the team bunches up. The trade-off is an extra positioning rule, so it appears beside the relevant order with a way out.

**85 matched automated climbs** used the same seeds, starter rotations, route and reward policies, and two solo decision policies. Version 79 resolved **495 battles and 2,898 turns**. Each simulation stopped at a real win or loss. Later fights exclude service rooms and the opening two duels. Results are events, not estimates of human success.

| Automated group | Clears in 78 → 79 | Later median turns | Other evidence |
| --- | ---: | ---: | --- |
| Solo, prioritizes immediate impact | 4 → 13 of 32 | 8 → 8 | Reached floor nine 12 → 20 times |
| Solo, accounts for lasting fields | 7 → 12 of 32 | 8 → 10 | Fights of 12+ turns rose from 17/92 to 27/99 |
| Two or three players together | 4 → 3 of 4 | 5 → 6.5 | Two on FIRE lost at the boss |
| Four to eight together | 10 → 10 of 10 | 3 → 5 | Fights over within two turns dropped from 10/40 to 4/40 |
| Two to eight, splitting on PEARL | 6 → 6 of 7 with survivors | 5 → 6 | 32 of 35 players finished in each version |

Eighteen solo losses turned into wins and four wins became losses. More runs reaching late floors also changes which fights enter the timing sample. In the 40 later large-group battles, the party ended **19** with at least one fighter down, up from **one**. At eight players specifically the median stayed at four turns. The new rules increase risk inside rooms. A shared party can still recover almost every loss. The split route used another seed and cannot establish the advantage of splitting.

## Route or champion?

One matched test appeared to show a huge gap between two starters. The rotation also gave each one a different order of route and reward preferences. We reran those two sets of eight with the starters exchanged. A route preference guides each decision when doors are available. It cannot guarantee the same rewards, enemy targets or later path.

| Starter | Ordinary fights preferred | Elites preferred |
| --- | ---: | ---: |
| Oll’ I | 7/8 in the swap | 0/8 originally |
| Wa Bidi | 7/8 originally | 0/8 in the swap |

Across the original 64 solo attempts, the ordinary-first policy cleared **24/48**, up from **11/48**. The elite-first policy cleared **1/16**, up from **0/16**. Thirteen of those sixteen survived floor four. The bigger problem comes later on the repeated high-risk route. This is a reason to compare single elite detours and reward choices before buffing an individual starter. The swap holds the policy and seed fixed for each comparison. It cannot separate door selection from recruit preferences.

To repeat the 16 additional runs, set `$env:HEX_SWAP = 'oll_i,wa_bidi'` and repeat just the solo loop below. The output records the replaced lead. Clear the variable before starting a group run.

## Four additional seeds

A separate 20 climbs tested one group of each size from four to eight on each seed. The same immediate-impact pilot changed its starting lineup with the seed. **17 of 20 groups** finished, with a median of **5 turns** across 91 later battles. These are additional version 79 examples. There is no paired baseline for this set.

| Seed | Groups finished | Later median turns | Defeats |
| --- | ---: | ---: | --- |
| TIDE | 5/5 | 4 | None |
| BIRCH | 4/5 | 4.5 | 8 players on floor 5 |
| OXIDE | 3/5 | 8 | 4 players on floor 7, 6 players on floor 9 |
| SHALE | 5/5 | 5 | None |

The eight players on BIRCH had 16 fighters down when they lost on floor five. On OXIDE, seven players cleared floor nine with 19 fighters down. Checking only the boss result would miss that difference. These four seeds vary the encounter, party and route together, so we cannot assign the loss to any one of them.

[All 36 additional runs](tower-extra-v79.csv) record each room as `floor/kind/players/turns/allied-KOs/W-or-L`. To repeat the group check, use the immediate-impact pilot, leave `HEX_SWAP` unset, set `$env:HEX_OFFSET = 2` and run `node --experimental-strip-types scripts/tower-expeditions.mjs 4,5,6,7,8 party TIDE BIRCH OXIDE SHALE`. Reset the offset to zero before the main comparison.

## Online and desktop checks

On [the public build](https://hex.onetruepath.chatgpt.site/tower) separate automated player sessions completed FIRE. They used visible information, AP scouts and available positioning suggestions. This is a separate check with a different policy from the matched simulations.

| Players | Synchronized turns on floors 1 through 9 | Full-power moves | Crowded casts |
| --- | --- | ---: | ---: |
| 2 | 1 · 1 · 0 · 5 · 4 · 0 · 9 · 0 · 13 = **33** | 27 | 3 |
| 4, splitting then reuniting | 1 · 4 · 0 · 3 · 4 · 0 · 4 · 0 · 2 = **18** | 26 | 9 |
| 8 | 1 · 1 · 0 · 3 · 3 · 0 · 3 · 0 · 4 = **15** | 66 | 78 |

Zero denotes a service stop. Four clients checked independent fights, spectating, a shared floor lock, bonus clues and a free opening plan for reuniting. In a separate eight-client test, changing a locked plan reset readiness. Every client followed Steam → Quagmire → Steam, removal of an offer by Guard, restoration of the single combo bonus, both casters and the knockout. The two-player loss in the simulation and victory online came from different choices. They do not measure a network effect.

The selected combat and Tower regression suite passed 831 tests. Type checking, the web production build and asset validation passed. Windows checks covered turn input, impact, review, arena, story and friends. The WebView2 camera test exercised previews and replay including eight seats, the formation correction and inspecting a recipe without changing orders. The installed build passed the turn check again. None of these checks measures enjoyment.

## Repeat the comparison

Use Node with TypeScript stripping. Run the first block in clean copies of [version 78](https://github.com/generalgroovy/hextactics/tree/24988e53d437caa1563ebd4762ed8649d0915b28) and version 79. Let each run finish. Leave `HEX_SWAP` unset for the paired tests.

```powershell
$env:HEX_OFFSET = '0'
$env:HEX_SWAP = $null
foreach ($pilot in 'impact','field') {
  $env:HEX_PILOT = $pilot
  node --experimental-strip-types scripts/tower-expeditions.mjs 1 rotation FIRE MOSS
  node --experimental-strip-types scripts/tower-expeditions.mjs 1 companions FIRE MOSS
}
$env:HEX_PILOT = 'impact'
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 party FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 split PEARL
```

[CSV](tower-formation-v79.csv) rows match pilot, policy, seed, player count and lead. Each room is `floor/lane/players/turns/W-or-L`. Multiple entries on the same floor represent separate fights or service stops. Party KO totals count allied fighters down at the close of later battles before victory recovery. The rotation and companions policies differ in whether the floor-three reward can add a recruit. The fixed policies share no hidden enemy orders. See the [climb driver](../scripts/tower-expeditions.mjs), [online driver](../tests/http-tower-steps.mjs), [formation cases](../tests/tower-formation.test.ts) and [reaction cases](../tests/tower-counterplay.test.ts).

## First playtest to run with people

No human sessions were conducted. Recruit first-time solo players, a pair of friends and a returning group of four to eight. Use a fresh FIRE run. Ask them to clear a room together and choose a door. Let them stop after a prize. Record whether they choose to continue without prompting. Keep the sequence and seed constant for comparisons. Use fresh participants for first impressions and alternate build order with experienced groups.

| Priority | Observe before offering help | Ask after the event | Protect |
| --- | --- | --- | --- |
| Understand the exchange | Can someone predict whether Water Jet reaches a rival, and point to the result in Review? | What did you expect to reach that tile? | One nearby response. Keep the full recipe list closed by default. |
| Coordinate without surrendering control | After someone changes a draft, does a friend notice a risky shot and make a deliberate choice? | What made you choose that landing? | Optional edits. No automatic movement of another player's fighter. |
| Recover from a mistake | Does a solo player use the protected turn? Can a crowded team recover without every player repeating the same shot? | Which turn changed the fight for you? | Fixed enemies. Avoid stretching the boss fight with a larger health pool. |

Allow one unassisted retry. If players ask or stop making progress, point to the relevant panel once and log the exact help. For each important moment record build, seed, floor, visible draft, prediction, action, result, help, alternative explanation and the outcome of a repeat. Ask which moment stood out and whether the result felt fair. Keep disagreements. If people understand the warning and choose to absorb the cost every time, test the incentive next. If they cannot explain the cost or why their shots stopped, revisit the cue first.
