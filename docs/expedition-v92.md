# Expedition v92

[Play the opening](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Player handbook](../README.md) · [Every champion, spell, effect and item](expedition-reference.md)

## Read the turn

Choose a fighter, point at a hex, then click to set the plan. Spells fire after movement. Health changes on the portraits and bars include the Guard that Ready supplies when the fighter has a point left and no attack. Stripes indicate that another player or an unseen order could change the result. Inspect the rival, spend a scout or compare the current plan with a teammate.

On FIRE, stand still and aim Oh Tipi’s Water Jet at Cinder in the centre room. The spells collide, leaving Steam and a Fire echo. Repeat the same aim next turn. Blending makes Steam, which protects Cinder. The preview shows the rival surviving at 2 HP instead of 1. Compare other casts before spending the echo.

![First turn instructions and point costs](expedition/guide.png)

## Why these changes

| Player decision | Rule and feedback |
| --- | --- |
| Make a first build | Six opening recommendations, all 35 starters available. Each has a suggested sign that can be changed before play. The chosen sign applies separately to the two fighters when playing alone. |
| Spend a spell or save an echo | Compare plain and blended outcomes using the same visible orders. The most consequential change is shown first. Point at the comparison for the other affected fighters. |
| Move onto a field | Duration belongs to the individual ingredient. A centre can outlast an overlapping edge. The next ground change is visible on inspection. Cleanse removes contradictory Burn and Blind summaries. |
| Plan with friends | The strongest two direct hits apply. Extra hits can still push and change ground but give the target Ward and charge. Switch targets, guard or lend an element at a Bend. |
| Choose a path | Scouts are private to the party and shared across its seats. Inspect the map, send backup to revealed elites and shield another room after your own fight. Switching rooms never transfers control. |
| Reach the summit | The enemy positions, reward rules and sentry patterns do not scale with attendance. Side shots alternate with a centre attack. Shove a sentry away from its post or cool the marked vent with Water. |
| Continue after a disconnect | Party checks use a 60-second server deadline. The party may cover one outstanding decision, with existing orders taking precedence. A returned player chooses any banked rewards between fights. |

## Full-climb checks

A run ends on victory or defeat, including an early defeat. Data below count the final simulation sets only. The earlier tuning passes and the independent server checks are excluded.

The six fixed seeds were FIRE, MOSS, INK, TIDE, CRAG and GALE. The centre comparisons ran every starter once per seed with their default sign, the same automated player policy and a deterministic reward preference. The second player was Steezo. The Crossings runs used two fixed split schedules, each with Oh Tipi, Der Scheer and Kirtap Reburg as the three alternative leads. Free climb kept everyone together.

| Players | Mode | Clears | Longest combat |
| ---: | --- | ---: | ---: |
| 1 | Solo | 157 / 210 | 12 turns |
| 2 | Shared route | 174 / 210 | 12 turns |
| 3 | Crossings | 25 / 36 | 12 turns |
| 4 | Crossings | 35 / 36 | 12 turns |
| 5 | Crossings | 24 / 36 | 11 turns |
| 6 | Crossings | 33 / 36 | 11 turns |
| 7 | Crossings | 32 / 36 | 11 turns |
| 8 | Crossings | 31 / 36 | 10 turns |
| 3–8 | Free climb, together | 108 / 108 | 10 turns |

Forcing the same formation across every seed exposes route sensitivity. In five-player Crossings, an early split cleared 15 of 18 runs and a late split cleared 9. Four-player groups cleared 35 of 36. Three-player groups cleared 25 of 36. Keep Free climb for players who want to stay together. The results leave room to smooth the challenge between party sizes without changing any room’s enemies.

Kirtap cleared 3 of 6 solo and 6 of 6 duo climbs. Der Scheer cleared 4 and 5 respectively. Including the other starters, GALE had the fewest solo clears at 18 of 35. These are small, route-specific samples. The main pilot never spends AP on scouting, so its Owl results miss the main benefit of that sign.

### Matched sign comparison

Each sign used the same four starters (Oh Tipi, Pah Ulusz, Kirtap and Der Scheer) on FIRE, MOSS, QUARTZ and BIRCH. All 192 climbs used the same centre route, reward policy and conditional retargeting rule. The pilot could use the free Owl report and aim for revealed destinations. This test tracks practical opportunity in one policy. It cannot establish an ideal sign for a human player.

| Sign | Clears out of 16 | Sign | Clears out of 16 |
| --- | ---: | --- | ---: |
| Comet | 12 | Sun | 13 |
| Oak | 13 | Lantern | 13 |
| Owl | 14 | Spring | 15 |
| Hare | 13 | Anchor | 14 |
| Ram | 12 | Wolf | 14 |
| Mirror | 13 | Moth | 11 |

All 12 effects activated during the test. The pilot used 224 free reads and redirected 112 orders. A retarget can occur more than once for the same fighter. Spring and Moth warrant further testing with players who deliberately save echoes or take calculated hits.

### Reproduce the simulations

Run from the root with Node 24 in PowerShell.

```powershell
$seeds='FIRE,MOSS,INK,TIDE,CRAG,GALE'
node --experimental-strip-types scripts/forge-climbs.mjs $seeds '1,2' mixed draft '*' 111111111 steezo default
node --experimental-strip-types scripts/forge-parties.mjs $seeds '3,4,5,6,7,8' 'early,late,free' 'oh_tipi,der_scheer,kirtap_reburg' default
foreach ($sign in 'comet','oak','owl','hare','ram','mirror','sun','lantern','spring','anchor','wolf','moth') {
  node --experimental-strip-types scripts/forge-climbs.mjs 'FIRE,MOSS,QUARTZ,BIRCH' 1 mixed draft 'oh_tipi,pah_ulusz,der_scheer,kirtap_reburg' 111111111 steezo $sign --read
}
```

## Verification boundaries

- [Preview tests](../tests/forge-preview.test.ts) compare 630 idle opening plans with Ready and include paid scouting, free scouting, moving, multi-fighter and collision cases. [Field tests](../tests/forge-fields-v92.test.ts) cover centre and edge expiry, native terrain and all 63 mixtures.
- [Equipment tests](../tests/forge-weapon-art.test.ts) check 35 champions × 6 views × 5 actions × 16 frames × 6 weapons for grip, visibility and cell bounds.
- [The desktop check](../desktop/forge-check.jsx) exercises roster selection, all signs, help, aiming, pausing, a real echo comparison, saving, returning, scouting, equipment trades, shields, a relay, the party window and the summit at 1366 × 768.
- [The HTTP harness](../scripts/forge-http.mjs) compares room responses to the local game state. Against a local game server, use arguments `http://127.0.0.1:5173 2 FIRE --split --originals` for the two new characters or `http://127.0.0.1:5173 8 FIRE --early` for the larger party. Use `--recover` to exercise a dropped connection, the full timeout and recovery of a saved prize.
- Fresh player comprehension still needs a human test. Ask a new pair to predict the first hit, explain why a blend changed it and complete a relay without coaching. In a larger party, ask the last two seats what their choices changed. Record the replay whenever an explanation conflicts with the outcome.
