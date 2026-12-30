# Matched Tower climbs · version 86

[Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Run ledger](tower-matched-v86.csv) · [Combat brief](combat-brief-v86.md) · [Starters](field-guide/champions.md)

## Play the difference

| Situation | Try this | Check the result |
| --- | --- | --- |
| Your first recruit has a pull and a weak direct hit | Use the direct hit to attack the guard with two elements. Save the pull for a wall or a burning tile. | The recruit card pairs the founder's opener with a damaging partner spell where possible. Its recipe still points to the same later prizes. |
| A moving enemy keeps cancelling your first cast | Scout the landing. Step to one side before aiming. | On FIRE's fourth floor the guard now has a screen in the centre lane, clear of the two burning flanks. On the fifth, both attackers can converge into a single burst. |
| A friend already covers your element | Compare another equipped shot on the same aim. | A surviving rival must actually lose more HP in the forecast. The switch preserves the planned steps, friendly HP and existing projectile contacts. Hover to compare, click to use. Check the Flux cost. |
| A wounded hero has space for one action | Guard on Earth, step into Water while Wet, or use Light to recover from a disabling effect. | Suggestions require a real field heal. A status, a full health bar or the enemy plan can change the result. Hints fade as you demonstrate the tactic. |
| You see a shot worth intercepting from a packed group | Look for a step before the interception. | The forecast includes both AP costs. A move already chosen is left alone. |

## Results

A result of **W** means all nine floors were cleared. A number means a loss on that floor. A defeat ends the climb. There are no rerolls, forced wins or dropped starters.

| Panel | Seats | Before | After | What was held constant |
| --- | ---: | ---: | ---: | --- |
| FIRE + MOSS, late third fighter | 1 | 1/66 | 1/66 | Vaneheron, Ashwing and all other prizes |
| FIRE + MOSS, late third fighter | 2 | 61/66 | 53/66 | Same prizes for both seats. Steezo in seat two |
| FIRE, early third fighter | 1 | 3/33 | 7/33 | Cairnback, Wick and all other prizes |
| FIRE, offered prizes | 1 | 9/33 | 13/33 | Same preference order, actual offers differ |
| FIRE, offered prizes | 2 | 31/33 | 32/33 | Same preference order and partner |

**The biggest improvement came at the first group fight.** In the late-recruit panel, solo clears of floor four went from 27 to 38 out of 66. Across those 66 pairs, 23 starters reached a better outcome, 29 tied and 14 slipped back. Fourteen reached the boss compared with seven before. One won in each build. This route remains especially hard with a control specialist and a late third fighter.

| Fixed late recruit | Solo wins / attempts before → after | Duo wins / attempts before → after |
| --- | --- | --- |
| Floor 4 | 27/66 → 38/66 | 65/66 → 64/66 |
| Floor 5 | 20/27 → 22/38 | 65/65 → 60/64 |
| Floor 7 | 7/20 → 14/22 | 64/65 → 58/60 |
| Floor 9 | 1/7 → 1/14 | 61/64 → 53/58 |

**The normal draft was much kinder to a duo.** Mifu was the only loss in the new FIRE duo sample. The single tested partnership is still a forgiving way to climb. In the fixed early trio, S. Wayne, Wa Bidi, Fluup, Waka Aren Si, Ha Rekt, Djonah Thaan and Joh Haynes cleared FIRE. Try a champion with a different partner before judging their solo power.

Later floors have different survivors. The average fourth-floor solo fight shortened from 10.1 to 9.4 exchanges. The average fifth-floor solo fight grew from 7.6 to 9.4. The duo boss fight grew from 7.0 to 8.6. In the fixed duo panel, four results improved, 50 tied and 12 slipped back. Large groups can no longer solve every attack by piling on the same element. A missed combo or a weak third recruit still matters.

## Which starters merit a closer look

| Starter | Observation | Next decision to try |
| --- | --- | --- |
| Waka Aren Si | Went from floors 4 and 7 to floor 9 and a clear in the late-recruit solo test. | Compare the new Radiant Bolt with the first attack. The second element can contribute damage without losing Aegis. |
| Haara | Reached both bosses after the change. The FIRE solo run with actual offers ended earlier than before. | Take a Gust angle on a wall or use Light against a stationary target. |
| Mifu | Cleared MOSS before, fell on floor 5 on both fixed routes after. | Scout the second approach before committing to the middle. |
| Steezo and Urzh | Both fixed solo routes ended earlier in this panel. | Prefer an early third fighter and compare burst positions. |
| Treevor the Mason | The fixed Steezo partnership regressed on both seeds. | Compare a different second element when the target shows Effects only. |

Six founders traded one technique each. Grace Riva gained Water Jet, Haara gained Gust, and Leaf the Hidden, Waka Aren Si, Faab I Yaina and S. Wayne gained Radiant Bolt. Every founder keeps their opener, affinities and signature. All 33 can bend a damaging spell in two schools after training. The results above include the new encounter positions and rules too. They cannot isolate the effect of a single swap.

## Repeat the comparison

Use the [driver](../scripts/tower-matched.mjs) with Node 24 and the files of the build under test. The control is [d9e182f](https://github.com/generalgroovy/hextactics/commit/d9e182fcb63fc4317b2675f5a4801b9ac5226c81). Copy just the driver into its scripts directory. Use UTF-8 output. The same driver runs both builds. A shard suffix such as `0/3` after the founder selector `"*"` divides the roster without altering the inputs.

```sh
# In the control checkout
node --experimental-strip-types scripts/tower-matched.mjs controlled FIRE,MOSS 1,2 > ../runs/base0.jsonl
node --experimental-strip-types scripts/tower-matched.mjs support FIRE 1 > ../runs/supportbase0.jsonl
node --experimental-strip-types scripts/tower-matched.mjs draft FIRE 1,2 > ../runs/legalbase0.jsonl
# In the revised checkout
node --experimental-strip-types scripts/tower-matched.mjs controlled FIRE,MOSS 1,2 > ../runs/final0.jsonl
node --experimental-strip-types scripts/tower-matched.mjs support FIRE 1 > ../runs/supportfinal0.jsonl
node --experimental-strip-types scripts/tower-matched.mjs draft FIRE 1,2 > ../runs/draft0.jsonl
node --experimental-strip-types scripts/summarize-matched.mjs ../runs > ../runs/report.csv
```

- **Room IDs** use the lane suffixes `000001220` from floor 1 to 9. Fights occur on 1, 2, 4, 5, 7 and 9. The [summarizer](../scripts/summarize-matched.mjs) checks the board ID, foes and door at every reached floor, the full roster, seat order, winner and each prescribed prize prefix. Deliberate changes to deployment within a room are part of the treatment.
- **Fixed schedules** inject prizes in the offline driver after validating the combat outcome. The game normally changes the recruit pool with your starting element. Some scripted prizes are unavailable on a given route. The live prize picker still validates offered choices. Comparing the two schedules changes both companion identity and timing.
- **Offered prizes** come through the normal picker. Prefer recruit, recovery, train, charm, scroll, then spell. The CSV records each seat's actual selections. This measures a policy, with less control over party chemistry.
- **Pilot** uses the field AI for the allied side, validates shared orders by seat, and faces the ordinary opposition. It never uses the new suggested actions or reads hidden plans. The same pilot policy responds to the rules of the running build. Counts for attacks, Guard, expenditure, clashes and KOs belong to seat zero's founder. Room rounds include the whole fight. Totals reflect different lengths of survival.
- **Limits** apply to all 231 pairs. Two seeds, one teammate and scripted play can expose outliers. They cannot establish a champion ranking, a human win rate or whether first-time players will understand a cue. For that, watch a new pair play through floor five without coaching. Ask them to predict which shots will hit, demonstrate an interception and explain a change of aim.
