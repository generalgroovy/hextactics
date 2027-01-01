# Expedition 104 · Rival habits and elemental trails

[Play the opening](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Host a climb](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [Matched results](expedition-v104.csv)

New expeditions use these rules. An existing save keeps its previous combat rules. Roster, weapons, spell costs, room rosters and prize tables are unchanged.

## Read a rival

Point at a fighter on the board or focus their portrait. The short hint uses their kit and public conditions. A wounded or isolated champion may be named. Only a revealed order shows the actual decision. Floor 1 and 2 lessons, an opening Guard and the summit sentries keep their scripted tells.

| Habit | What to watch for | Try this |
| --- | --- | --- |
| Flanker | Jan Wicked favours someone alone | Stand next to a friend or bait the shot and move |
| Tracker | Pah Ulusz favours wounded targets | Guard the injured or offer Protect |
| Lookout | Ha Rekt likes elevation and space | Block the firing lane or close the gap |
| Keeper | Treevor likes walls and tries to Guard a wounded ally on even turns | Separate them before the next volley |
| Driver | Fluup looks for a shove into danger | Guard with your back to a wall |
| Trick shot | Steezo looks for a useful corner | Scout, then leave the exit line |
| Brawler | Oll’ I closes for a strike | Step back or lay dangerous ground on approach |
| Mender | Haara stays near a wounded ally | Break line of sight between them |

![Inspecting a Flanker shows two fighters standing alone. The red contour shows possible reach.](expedition/read-rival.png)

A habit changes how a rival weighs legal options. Damage, cost and sight still use the ordinary rules. A Driver without a push or pull plays as a Flanker. A Mender without a heal plays as a Keeper. Neither the order generator nor the inspector reads another player's private draft.

## Turn the ground into a spell path

![A Water Jet lands on a burning hex. The arrows show the extent of Steam.](expedition/trail-offer.png)

From floor 4, land on a hex that already has one other element. The last leg of the projectile sends a **trail** up to three steps ahead. A bend changes that direction. Stripes show the direct splash. Arrows carry the pair's ground effect. Water can cool a vent at the end of that line. A spell can lend cover to a rival as easily as it can protect a friend.

- **Fire → Earth** lays Magma past the damage circle. Step off before the volley or intercept the Fire shot.
- **Light → Water** sends a Spring to a distant ally. A Spring can help the other team too.
- **Air → Dark** makes a Vortex. It pulls toward the original impact. Guard to hold position.
- A rise, blocker, map edge or different third element stops the line. An existing pair, a self-cast, a passing projectile, an interception, a ring pulse or another trail cannot start a trail. An infusion that conflicts with the pair prevents it.
- Both teams use the board from before the volley to find sources. All landings then settle together using the ordinary two-element limit. The first step contributes two turns counting this turn. Steps two and three contribute one. Existing longer fields can outlast the line.
- A suggested shot is checked against visible plans. Hover to preview, click to draft, Undo to restore. The check rejects an announced interception or a Steam line granting a distant rival cover. Unscouted spells and future edits may change the result.

## Clean sweep

![Six borrowing choices after an intact three-room split.](expedition/clean-sweep.png)

Win three separate combat rooms on a floor with everyone standing, including recruits. When players from different lanes next meet on the following floor, they may choose **any one** of the six elements for their usual echo. Splitting again or failing to reunite can forfeit the choice. A camp never qualifies. A knockout still leaves the normal three-win reward of borrowing the returning champions' innate elements. Entering a room with more people changes neither opponents nor the reward deck.

## Nine-floor comparisons

| Preset | v103 clears | v104 clears | Team knockouts before → after |
| --- | ---: | ---: | ---: |
| Solo | 22/24 | 22/24 | 15 → 18 |
| Pairs with Steezo | 19/24 | 23/24 | 23 → 16 |
| Pairs with Oll’ I | 22/24 | 23/24 | 10 → 13 |
| Suggested routes, 3–8 | 35/36 | 36/36 | 13 → 18 |
| Crossings, 4, 6 and 8 | 18/18 | 18/18 | 1 → 1 |
| Centre only, 6–8 | 17/18 | 18/18 | 84 → 49 |
| Three fights when offered, 7–8 | 9/12 | 10/12 | 14 → 10 |
| **Distinct scenarios** | **142/156** | **150/156** | **160 → 125** |

The CSV preserves 162 matched trials. The six-player wide policy falls back to suggested routes, duplicating six rows. Across 156 distinct attempts the parties sent 697 trails and rivals sent 524. Teams earned 18 clean sweeps in 25 attempted three-fight splits. Seven-player wide routes cleared 4/6, eight-player wide routes cleared 6/6. Centre-only eight-player teams had 33 knockouts across six clears.

The [previous release](expedition-v103.md) at `589aaeb` supplied the baseline. Both builds use the same seeds, roster, signs, path and prize policies. 146 of 156 runs matched the complete route description. Later decisions and early losses can change it. Knockouts include shortened runs. Total room turns increased from 6,218 to 6,354. One early candidate cleared 21/24 solo attempts. The final pass aligned habits with available spells and put Keepers on an even-turn protection rhythm.

The pilots adapt, so these comparisons measure whole builds. They cannot isolate one mechanic or predict a human win rate. In particular, the automated parties keep the default echo. [The desktop party check](../desktop/party-client.jsx) selects a different echo on the FIRE route.

## Fresh-player check

The [automated opening test](../tests/forge-craft.test.ts) checks both plans on 35 starters with Comet and six seeds. The [desktop test](../desktop/forge-check.jsx) checks keyboard preview, drafting and Undo in an isolated profile. No human sessions are included.

For an uncoached test, start with a fresh profile. Give each player only the goal “Reach the next floor.” Observe first, then ask what they thought would happen. Play one solo fight and a shared fight. Repeat on a different board without the opening comparison. Record each result as independent, after a hint, or missed.

| Observation | Evidence of understanding |
| --- | --- |
| First incoming spell | Predicts the difference between the two paths before resolving |
| First shared plan | Points out the ally's aim, edits their own order, predicts the changed result |
| First unfamiliar rival | Finds the habit and distinguishes it from a confirmed order |
| First trail | Identifies the area taking direct damage and where only ground changes |
| Next encounter | Uses a tactic in a new position without the opening buttons |
| First reunion | Can explain which echo is available and why |

A correct click alone is insufficient. Record the first mistaken prediction, where the player looked for help, and whether a second attempt transfers to another map. Keep observations anonymous. The game adds no tracking.

## Reproduce

```powershell
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 1,2 mixed draft oh_tipi,steezo,s_wayne,treevor_mason 111111111 steezo default --read --protect
node --experimental-strip-types scripts/forge-climbs.mjs ASH,FROST,EMBER,BRINE,JADE,PEARL 2 mixed draft red_baron,wa_bidi,anh_kaah,pah_ulusz 111111111 oll_i default --read --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 3,4,5,6,7,8 relay oh_tipi --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 4,6,8 scouted anh_kaah default --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 6,7,8 free,wide oh_tipi --protect
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
```
