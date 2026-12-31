# HEX Tactics · Expedition

[Play](https://hex.iffyotp.chatgpt.site/tower) · [Player reference](expedition-reference.md) · [Read the code](../LEARNING.md) · [Original game](https://github.com/generalgroovy/hextactics/tree/reference-v86)

## What the rebuild protects

The test of a turn is whether two friends can each imagine a different outcome for the same incoming spell, try one and understand the result. Take Cinder's opening Ember on FIRE. Oh Tipi can step away, intercept it with water to make cover, or aim a little wide so the splash lands beside Cinder. A straight shot can cancel the very attack you wanted to land. Terrain, position, timing and friendship change the value of the same four spells.

The preserved v86 source is commit `3579a4ea171ac8401dabdd0b6cb3e9b7adcf3d12`. Classic still runs at `/tower?classic=1`. Its invitations use `?code=`. The new expedition uses `?join=`, a fresh room table and a separate local key. Classic story, arena, guide and stored parties remain accessible. Starting an expedition leaves the Classic climb in place.

## Five stages

### 1 · Make one decision legible

In Classic, a player has to read several independent restrictions before knowing whether an attack is possible. The new rules give each fighter four action points on every turn, one move and one main action. A guard may fit beside either. Scouting costs one point at the moment of disclosure. Undo can reverse a draft without refunding information. Each spell card gives its immediate power, effect and price. Flux, per-spell cooldowns, level gates, hidden critical rolls and victory by capturing wells are absent from this ruleset.

The same `issue`, `cost`, `targets`, `walks` and `resolve` functions drive the command bar, room validation, forecasts and simulation. The client forecasts exactly the submitted plans it can see. Unscouted rivals are assumed stationary. Forecasts can change after another player edits their draft. An order is legal at submission and may still fail if a contested destination leaves its caster out of range. The event ledger records that miss.

**Proof case** · Change a legal aim, undo it, scout and submit. The plan can revert. The disclosure stays paid. Two concurrent ready commands must create a single replay.

### 2 · Make the projectile a tactical object

Movement completes before attacks. Line of sight uses intermediate tile elevations. An uphill destination changes reach. Occupants, trees, water and ice constrain the route. An optional turn in a shot can carry the ingredient of a field or a guarding ally. Flight contacts depend on space and time, including contacts between hex centres. Simultaneous shots are grouped, then the combined field is deposited. If no meeting occurs, normal aimed impacts land independently. The simulation applies damage and healing together before final displacement and ground effects.

Six ingredients produce six single fields, fifteen named pairs and 42 larger combinations using the same physical rules. There are no separate lookup tables for preview and impact. Effects can cancel, such as Water quenching Fire or Dark suppressing a Light heal. Fields keep the strongest overlapping lifetime from this volley and tick on the impact turn. Three rings therefore read three, two and one applications. A pooled event replaces repeated labels on neighbouring hexes.

**Proof case** · The same opening with a direct crossing, a near miss, a bend and a raised obstacle must produce different contact or landing events. Tests cover six-way meetings, ingredient order, displacement, temporary terrain restoration and simultaneous lethal impacts.

### 3 · Put the decision in the encounter

Every seed fixes eight regional visits and a summit. The centre path is always connected. Three lanes support ordinary rooms, elites and occasional camps. One route can go west, cut back through the middle and then reach the east. All routes converge at the final room. Visiting a door with extra friends preserves its opposition, terrain and prize rules.

Floor one gives a single ranged opener and an opponent with a predictable first attack. The second floor introduces another spell and a visible Bend control. The first recruit is guaranteed after that room. Floor three brings active and reserve roles, the full kit and discretionary scouting. Later rooms pressure sight lines, cover, positioning and multiple simultaneous threats. Dusk halves healing and increases attrition from turn nine. Losing every party fighter in one room ends the run. There is no arbitrary round draw.

The opponent scores legal landings and attack centres using public board state, reach, hazard exposure, displacement, nearby allies and likely overkill. An enemy draft is independent of the players' private edits. This keeps scouting honest. A deterministic opponent can still repeat a mistake, which makes mirrored tests useful.

### 4 · Make playing together matter

Solo and private parties follow the same route, fight and prize transitions. A lobby admits up to eight people. Its host starts when two or more have joined. Each member can pick a separate connected path. The whole party sees scouting facts and route choices. Players who enter the same door plan on the same board. In a split party, each room resolves independently. A completed room can watch another while the floor waits for every prize.

One active champion per person keeps eight seats readable. A lone traveller fields their recruit, even if friends are in another room. With friends in the same room the reserve lends a passive. An extra cleared path grants an opening report on the following floor once scouting is needed. A team covering all three paths learns two orders. The party can accept, decline or cancel gifts on a shared route. This provides a reason to split without changing an individual door's enemies or rewards.

The room service hashes private seat tokens, validates each command, and compares database versions on update. A conflicting writer rereads and reapplies against current state. Only the latest accepted nonce for each seat is retained. The client serializes its own edits, polls revisions and ignores older snapshots. A voluntary retirement gives combat control to the AI. A disconnected player retains the seat and can rejoin. There is no automatic idle eviction mid-run.

### 5 · Give each outcome a readable presentation

The application reuses the original champion art, directional animation sheets and identity data. Its board, procedural landscape, camera, order controls, battle sounds, campaign reducer and room endpoint are independent of Classic. Resolving a turn plays back data. The camera follows action and returns to the planning view. Motion reduction, replay, skip, playback speed, sound and the turn record let players adjust how they follow combat.

Teal dots mark reachable destinations. Gold diamonds mark legal spell centres. Hatching marks the affected area. An eye denotes an exact enemy report. The friendly and enemy badges use distinct shapes. A gold step marks raised ground. Duration pips supplement colour and opacity. Wheel zoom anchors at the cursor. Drag pans and Home restores the frame. The desktop and web builds share components. Desktop solo uses the local bundle and co-op uses the public service.

## Matched trials

All runs below use the same commands as the room reducer. The fixed-reward fixture substitutes a controlled perk schedule and Haara reserve after normal claims. A synthetic alias lets Haara leads receive the same reserve in this benchmark only. Draft runs use the first offered choice. Each attempt ends in defeat or a cleared summit. All centre-route runs used FIRE and MOSS. The partner in the first two-player panels was Steezo. The sensitivity panel kept the leader, routes and rewards and changed that partner to S. Wayne.

| Test | Seats | FIRE clears | MOSS clears | Longest battle |
| --- | --- | --- | --- | --- |
| Fixed rewards, all leads | 1 | 15/33 | 16/33 | 12 turns |
| Fixed rewards, all leads | 2 | 16/33 | 10/33 | 12 turns |
| Normal rewards, all leads | 1 | 14/33 | 13/33 | 13 turns |
| Normal rewards, all leads | 2 | 16/33 | 6/33 | 12 turns |
| Normal rewards, five leads per size | 3–8 | 30/30 | 30/30 | 10 turns |
| Fixed rewards, alternate partner | 2 | 18/33 | 25/33 | 12 turns |
| Side route, four styles | 1, 2, 4, 8 | 25/32 | 22/32 | 13 turns |

These are **454 deterministic pilot attempts**. The first FIRE tuning sweep had no solo clears. In a matched partner test, Steezo at 10 HP cleared 17 of 66, replacing Sunspot with Mend cleared 13, and 11 HP cleared 26. The release keeps Sunspot and uses 11 HP. That change affects Steezo as an enemy too. The partner effect and high large-party completion rate remain meaningful. The trials sample two worlds and a small set of policies. They cannot establish human comprehension, network feel or balance across all compositions.

### Reproduce the sample

Run with Node 24 from the repository root. The full HTTP tester creates an actual private game on the named service, validates individual clients against an independent local reducer and reports an outcome even if the party loses.

```sh
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed fixed
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed draft
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 3,4,5,6,7,8 mixed draft oh_tipi,steezo,wa_bidi,s_wayne,haara
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 2 mixed fixed "*" 111111111 s_wayne
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2,4,8 attack,control,defend,mixed draft oh_tipi,steezo 001221011
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 4 FIRE --split
```

For visual QA, point `node desktop/bundle.mjs` at a disposable copy of the desktop stage and pass `--forge-board` or `--forge-check`. Run the resulting executable with `--check camera`. These harnesses run in isolated profiles. The normal executable uses `--check expedition` for its startup smoke test. Keep test bundles out of the shipped directory.

## The next human test

Give a pair a private link without coaching. Ask them to predict which shot will disappear, who will lose health and where the cover will be. On the second floor, check whether they can make a shot get through. On the third, ask what information is missing and observe whether they spend AP to get it. In a larger party, compare the number of people revising a plan after seeing a partner's draft and the waiting time after splitting. Record wrong predictions, unintended casts, unresolved control questions and the reason people choose to regroup. Use those observations to tune the next iteration.
