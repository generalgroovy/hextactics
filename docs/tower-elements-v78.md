# Element rules and Tower checks · version 78

[Play Tower](https://hex.onetruepath.chatgpt.site/tower) · [Recipe book](field-guide/fields.md) · [Run results](tower-elements-v78.csv)

## Read one hex

**Starting marks → movement → spell exchange and healing → pushes → final hazards**

When spells meet in flight, their field forms at the collision and their original hits are spent. Otherwise each affected hex collects the arriving elements, any surviving field and the natural ingredients. Duplicates count once. The result is one of 63 fields. Both teams can exploit it.

| Goal | Condition | Result | Response |
| --- | --- | --- | --- |
| Cross a flood | Start Wet and change hex into pure liquid Water | Heal 1 at the exchange | Freeze the route or change the destination field |
| Brace | Guard on the same pure Earth hex | Heal 1 at the exchange | Transform the ground before healing |
| Recover from control | Begin Blind, Rooted, Chilled or Concussed and reach pure Light | Heal 1 and gain Clarity | Hit with damage or block the lane |
| Move a fighter | Air has immediate strength 2 options. Water uses prior Wet. Earth uses prior Concussed. | Strength 1 water or earth force doubles with its own setup | Guard resists one step. Existing Anchored stops it. Tower Quagmire holds on contact. |
| Keep up pressure | Embers hit the final occupant, Burn follows its target | Fire punishes the landing and can leave a separate mark | Wet extinguishes Burn. Transform Embers or leave. |
| Delay recovery | Start Withered and finish in Gloom or another field with that trigger | Healing is weaker and the ground deals 1 | Cleanse before the tick or land elsewhere |
| Pin someone | Start and finish on the same icy hex | Lose 1 HP even when the ice changes recipe | Slide, thaw or use a teammate’s pull |

A fresh freeze is safe. Old ice remains dangerous after a refresh. One fighter can take at most one point of environmental damage per exchange, including a wall impact. Direct spells, Burn and collapse resolve separately. A push can trigger landing effects. It cannot grant an extra spell-phase heal.

## Try it with a partner

1. Press **F1** and select **Mix**. Clear the selection, choose Water, and compare Flood with **Show Ice**.
2. Add Dark. Black Ice catches a fighter with Rooted. They risk losing health next turn. Add Light and inspect Moonwell. The icy binding becomes a healing field that trades Flux for protection from control.
3. Build Siltstream from Water, Earth and Air. Read the exit trade between slow ground and Haste. Add Dark to impose Peatstorm’s recovery cost.
4. Choose all six. Fire restores Flux, Water halves incoming spell damage, Earth adds cover, Air grants Haste, Light cleanses and Dark consumes the field. The carrier keeps Haste after the ground reverts.

![In-game Worldseed breakdown showing the six active ingredients and a response.](guide/worldseed-v78.png)

## Implementation

- [Element rules](../lib/element-rules.ts) compile one explicit contribution per school. Compilation checks the mask, duplicate mechanical keys and duplicate statuses. The archived catalogue supplies IDs, artwork and masks.
- [Tower extras](../lib/tower-elements.ts) cover sight, anchoring, spring and formation rules. The [mixer](../app/components/FieldSignal.tsx) shows each contribution and the extra Tower rule separately.
- [Tower](../lib/tactics-v22.ts), [Story](../lib/tactics-v20.ts) and [Duel / Arena](../lib/tactics-v18.ts) read the same recovery, exposure and force functions. No new status, resource, affinity slot or save field is required.
- The [target preview](../lib/target-impact-v41.ts) uses the known volley. [Forced landing branches](../lib/displacement-impact-v42.ts) show Guard and unguarded outcomes. [Turn traces](../lib/turn-trace.ts) label healing even if the field expires.
- The [element tests](../tests/element-rules.test.ts) cover all fields, the three active engines, cross-turn triggers, source labels, force previews, counterplay and Worldseed. [Tower tests](../tests/tower-elements.test.ts) exercise all 57 mixtures through combat.

## Automated climbs

The [results](tower-elements-v78.csv) cover 85 expeditions, 462 fights and 2,408 turns. Service rooms count toward the route. Only fights count toward turns and battles. Each run ended on victory or defeat.

| Party and decisions | Runs | Reached floor 9 | Cleared | Battles | Turns |
| --- | ---: | ---: | ---: | ---: | ---: |
| Solo, immediate impact | 32 | 12 | 4 | 152 | 931 |
| Solo, includes future field turns | 32 | 13 | 7 | 156 | 911 |
| 2–8 players taking the same doors | 14 | 14 | 14 | 84 | 250 |
| 2–8 players splitting when possible | 7 | 6 | 6 with survivors | 70 | 316 |

Both solo policies use the same eight leaders, two seeds and two reward preferences. The enemy uses its normal planning rules. All 64 solo attempts passed the first encounter. Among later fights, 20 of 88 reached twelve turns with the immediate pilot, compared with 17 of 92 with the field-aware pilot. The [previous build](tower-playtest-v77.md) recorded 9 solo clears in 32 immediate-pilot runs.

All 70 seats in groups taking the same doors cleared. Of 35 seats on split routes, 32 cleared. On PEARL, both seats in the two-player run fell and two of three survived the three-player run. Larger parties all finished. Room strength stays fixed when players join. The samples use different seeds for shared and split routes. They cannot isolate the effect of splitting.

**Open playtest questions.** Can a new player predict a safe first freeze and the dangerous second turn? Can a teammate describe a rescue by displacement before locking it? Does the final solo fight leave enough room for recovery? The automated players use fixed route and reward preferences. These counts cannot establish a human win rate.

### Online verification

The [room checks](../tests/http-tower-steps.mjs) used independent seats on the [published Tower](https://hex.onetruepath.chatgpt.site/tower) with seed FIRE. They verified all nine floors with two players in 28 synchronized exchanges, four players in 17 and eight players in 14. The four-player party split up, spectated separate fights, checked the floor lock and reunited on floor 4.

A separate eight-seat check followed a shared spell plan from Steam to Quagmire and back to Steam. All clients agreed on the casters, the cancelled choice, the restored interaction and the knockout. These are service checks with automated clients. The desktop checks covered the rendered interface separately.

### Reproduce

Run the following PowerShell commands from a fresh project shell. The second solo pass changes only the simulated pilot's planning horizon.

```powershell
node --experimental-strip-types scripts/tower-expeditions.mjs 1 rotation FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 1 companions FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 party FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 split PEARL
$env:HEX_PILOT = 'field'
node --experimental-strip-types scripts/tower-expeditions.mjs 1 rotation FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 1 companions FIRE MOSS
Remove-Item Env:HEX_PILOT
```

In the CSV, the final column lists floor and lane, group size, turns and outcome for each room. For example, `41-2x5w` means floor 4, lane 1, two entrants and five turns to victory.
