# Expedition 103 · Protect a friend

[Play](https://hex.iffyotp.chatgpt.site/tower) · [Play together](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Paired records](expedition-v103.csv)

## A turn worth trying

A rival has just hit Steezo. The next shot will hit him for three and he has three health. Move him out of the way, intercept the shot, or press **P** and pick him on the map or the left rail. His partner can still spend their other three points.

![A shield from Oh Tipi protects Steezo across the Furnace.](expedition/protect.png)

- From floor three, the first damaging hit in a fight that leaves a champion at half health or less can expose the attacker's next order. The attacker must survive and have a hidden order. If several champions qualify, the lowest remaining HP goes first. A ground effect alone cannot trigger this.
- **Protect** spends 1 AP in place of Guard. It follows one ally through movement, even across a wall. It can stop up to three direct damage across the volley. It does not stop piercing damage, ground effects or displacement. The donor gives up their ordinary Guard benefits, including its charge. Their own attack can still earn charge.
- A champion can receive one Protect per turn, alongside their own Guard. The server rejects a second reservation. The optional shortcut compares two visible forecasts. It checks the donor's HP and the team's outcome. Unrevealed shots can still change both.
- An enemy's threat preview includes the far ring when a damaging spell can directly reach the other end.

## Win three fights, then regroup

![Click a borrowed element to preview a combination on the map.](expedition/echo-choice.png)

Friends arriving from different rooms lend their weapon element or their first element. Choose one on the map, or take the default. Clear three **combat** rooms on one floor and the next reunion also offers the returning champions' innate elements. One echo still buys a single blend. The existing Moth sign can retain it. The game checks what is available again when everyone locks in.

## Matched full climbs

| Route | v102 clears | v103 clears | Party knockouts before → after |
| --- | ---: | ---: | ---: |
| Solo | 22/24 | 22/24 | 18 → 15 |
| Pairs with Steezo | 19/24 | 19/24 | 27 → 23 |
| Pairs with Oll' I | 21/24 | 22/24 | 11 → 10 |
| Free climb, suggested route, 3–8 | 35/36 | 35/36 | 13 → 13 |
| Crossings, 4, 6 and 8 | 18/18 | 18/18 | 1 → 1 |
| Free climb, centre only, 6–8 | 17/18 | 17/18 | 84 → 84 |
| Three fights when offered, 7–8 | 8/12 | 9/12 | 16 → 14 |
| **Distinct scenarios** | **140/156** | **142/156** | **170 → 160** |

The CSV contains 162 pairs. The six-player wide pilot falls back to the suggested route by design, so six identical comparisons are excluded from the table. The full batch was 146 → 148 clears in 162 attempts. Of 156 distinct pairs, 155 had the same complete route. One ended earlier on v102. Knockouts include shortened runs.

The baseline was revision `3c97627`. The first 102 results reuse [the prior release's records](expedition-v102.csv). The 60 additional baseline games ran on a fresh export of that commit. Both builds use matched seeds, party sizes, signs, starter rosters, route and prize policies. Specific combat decisions may diverge. The candidate pilot can accept a forecasted rescue. It selected Protect seven times and absorbed 18 damage. Reports can also change the Owl pilot's aim. The pilot used automatic reunion choices. No result here isolates the effect of one feature or estimates human win rates.

Staying together through every room was costly. Eight players taking only Centre suffered 61 knockouts over six runs. The suggested route for the same eight suffered three. Wider splits won less often than suggested ones. They now offer a bigger choice of elements. Individual room enemies and the prize tables are unchanged.

## Reproduce with Node 24

Use the following commands at the repository root. For the v102 comparison omit `--protect`. The first two commands use the same nine centre paths. The final command tests voluntary exploration and a centre-only control.

```powershell
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 1,2 mixed draft oh_tipi,steezo,s_wayne,treevor_mason 111111111 steezo default --read --protect
node --experimental-strip-types scripts/forge-climbs.mjs ASH,FROST,EMBER,BRINE,JADE,PEARL 2 mixed draft red_baron,wa_bidi,anh_kaah,pah_ulusz 111111111 oll_i default --read --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 3,4,5,6,7,8 relay oh_tipi --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 4,6,8 scouted anh_kaah default --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 6,7,8 free,wide oh_tipi comet --protect
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
```

[Focused tests](../tests/forge-protect.test.ts) exercise AP, collisions in shield reservations, movement, hazards, truthful previews, hidden information, the three-room reward and changes of route. [The visual driver](../desktop/forge-check.jsx) checks the real buttons, including cancel, undo and alternative echo selection. [The multiplayer test](../desktop/party-client.jsx) uses isolated profiles.
