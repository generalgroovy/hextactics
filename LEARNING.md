# Rebuilding HEX Tactics

[Play the opening](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Player handbook](README.md) · [Operations](docs/handbook/DEVELOPMENT.md) · [Windows](desktop/README.md)

HEX Tactics is a simultaneous-turn game about predicting where people and spells will meet. An order describes an **intention**. A preview is the consequence of the information currently available. A replay explains what actually happened. Keep those three things separate when extending the game.

## Expedition v107

Follow [SpriteGen](docs/spritegen.md) from the unarmed poses through the atlas checks. [Scale and color checks](tests/forge-spritegen.test.ts) cover the painted roster and all six Seakin views. [Ancestry tests](tests/forge-heritage.test.ts) exercise Tidecall on every Seakin.

## Expedition v106

1. Read [the matched results](docs/expedition-v106.md). Reproduce one seed with the same starter, default sign, route and prize policy before changing an encounter.
2. Follow `partners` from [run creation](lib/forge/run.ts) to [deployment](lib/forge/world.ts). Keep the temporary perk on the fighter. Swapping leaders, trading and loading a pre-v106 save must preserve inventory.
3. Try a wounded party at the fork. [Health](lib/forge/travel-health.ts) includes items. [Arrival](lib/forge/journey.ts) projects recovery without spending it. Only launch banks it. [Route advice](lib/forge/crossing.ts) has no authority over a Free climb door.
4. Trigger a third hit and follow [the visible forecast](lib/forge/replan.ts) into [the command bar](app/forge/Arena.tsx). Hover must leave all drafts untouched. Undo must restore the attack.
5. Run [the balance tests](tests/forge-balance-v106.test.ts) to compare the same rooms at every headcount and check old saves, recovery and Guard. Run the full Tower suite before release.

## Expedition v105

1. Compare [champions](lib/forge/content.ts), [ancestry](lib/forge/heritage.ts) and [personal effects](lib/forge/traits.ts). Test an identical spell with and without Wet on Din’s ally. The resolver and the AI both use `healingBonus`.
2. Read [the draw](lib/forge/world.ts) alongside [saved choices](lib/forge/run.ts). New runs use `tides`. Extra rivals and companions draw from separate seeded streams. Test the same seed with the flag off before changing the deck.
3. [Rewards](app/forge/Trail.tsx) show Ohp Ah and Ohm Ah, or Mah Mah after elite fights. A summit choice is saved locally. The room validates it against three ordinary perks, and floor one still deals three distinct choices. [Regression tests](tests/forge-tides.test.ts) cover both seats.
4. Run `npm run spritegen` for the whole cast or `npm run spritegen -- --expedition` for the six newest champions and the three spirits. Run `npm run spritegen -- --check` to compare all decoded pixels, grip coordinates, foot registration and packed previews without writing. Rebuild the plinths with `node --experimental-strip-types scripts/forge-panels.mjs` after element changes. Check [the atlas](tests/forge-field.test.ts) with a partially filled row.
5. [Transport](lib/forge/transport.ts) reuses the same seat or command ID on a dropped reply. [Room storage](lib/forge/rooms.ts) remembers the previous twelve commands plus the current one per seat. FIRE relay [desktop checks](desktop/party-check.mjs) drop the first successful plan acknowledgement on purpose.

## Expedition v104

1. Start with [the matched board tests](tests/forge-craft.test.ts). Change only the rival ID. Look for differences in aim, closing distance and ally protection. [Habits](lib/forge/habits.ts) inform [the enemy planner](lib/forge/ai.ts). Only reported orders can enter a player's forecast.
2. Follow `traceWake` in [geometry](lib/forge/geometry.ts) through [the landing check](lib/forge/wake.ts), [the resolver](lib/forge/resolve.ts) and [paint](lib/forge/terrain.ts). Try a Fire shot at a pool with a vent three steps past it. Move a wall into the line. Hover, resolve and replay should agree about which hexes were cooled.
3. [First shot](lib/forge/first-shot.ts) and [the trail hint](lib/forge/trail-cue.ts) check real orders. Focus and hover must never change the draft. The desktop regression runs preview, commit and undo in an isolated profile.
4. Force a three-room finish. Compare [clean sweep eligibility](lib/forge/run.ts) with a knockout, a camp or one of the lending players changing lanes. Check the [run report and fresh-player protocol](docs/expedition-v104.md).

## Expedition v103

1. Read [Protect and reunion tests](tests/forge-protect.test.ts). Trace one AP from [cost](lib/forge/geometry.ts) through order validation in [run](lib/forge/run.ts), [Auto Guard](lib/forge/planning.ts) and the shared block calculation in [resolve](lib/forge/resolve.ts).
2. Compare the same shot with and without a visible report in [protectFriend](lib/forge/replan.ts). The server exposes one order through `warnOfRival`. The client can calculate a rescue using only reports and drafts. Swap in a piercing spell and check that the suggestion vanishes.
3. In [journey](lib/forge/journey.ts), follow `echoChoices` to `chosenEcho` and `arrive`. Move the lender to another door. The selected echo must still be legal at arrival. Test all three combat doors and two fights plus camp.
4. Read [the run comparison](docs/expedition-v103.md) before tuning. The automated player can try the visible Protect prompt with `--protect`. It keeps the default echo. [The eight-client check](desktop/party-client.jsx) exercises a deliberate selection and shield withdrawal using the live session hook.

## Expedition v102

1. Read [forms](lib/forge/forms.ts), [rings](lib/forge/rings.ts) and [encounters](lib/forge/encounters.ts) in that order. The door determines the board, deployment and paired marks. Old runs without the rings flag keep their previous rules.
2. Follow a successful cast in [resolve](lib/forge/resolve.ts) through the terrain deposit, combined forces, Guard and the charge cap. The same events drive live suggestions, the board and replay. [Guard link](lib/forge/replan.ts) uses only public orders.
3. Try adding a second ally’s shot to [the tests](tests/forge-rings.test.ts). Reverse submission order and require the same field, a single wave per end, no third element and at most one bonus charge per fighter.
4. Compare the [matched tower runs](docs/expedition-v102.md). Compare party size, route and roster separately before changing enemy strength.

## Expedition v101

- Follow a draft from [Arena](app/forge/Arena.tsx) through [preview](lib/forge/planning.ts) and [replan](lib/forge/replan.ts). The second forecast changes only the local view. Run [the correction tests](tests/forge-replan.test.ts) to check the submitted AP budget, fog of war, and the two-hit cap.
- Compare [advice](lib/forge/crossing.ts) with the authoritative `propose`, `pick`, and `lock` commands in [run.ts](lib/forge/run.ts). A proposal changes shared advice. A pick changes one seat. The final lock launches all groups and expires the proposal.
- Reproduce the [matched tower runs](docs/expedition-v101.md) before tuning routes. For an exercise, withhold a lethal attack from a room's reports and verify that rescue advice has no access to the hidden order.

## Expedition v100

- [Free climb](docs/expedition-v100.md) has optional advice, with a higher-risk three-way route for 7–8. Start at `freePlan` in [crossing.ts](lib/forge/crossing.ts). Use only revealed opponents. Verify earlier saves and independent locked choices in [the Free climb tests](tests/forge-free-climb.test.ts).
- [Run](lib/forge/run.ts) fixes the party rules on start. `openingBattle` is read-only. Map preparation and actual arrival use the same [health calculation](lib/forge/journey.ts). Only launch clears fatigue and awards reunion credit. A shield is shared per front and applied by the resolver once.
- Regenerate the valley and both affinity atlases with `node --experimental-strip-types scripts/forge-panels.mjs` after rebuilding the roster. The game still paints moving reflections, sparks and magic. [Painting](app/forge/painting.ts) caches three occupied landscapes. [Intent previews](app/forge/intent-preview.ts) slice the same AI search over several frames and store only public information. Always compare the final orders to a synchronous search.

## Expedition v99

- [Lobby](app/forge/Home.tsx) compares two [starting repertoires](lib/forge/partnership.ts) using the same learning schedule as combat. Apply a change through the authenticated lobby seat. A running climb cannot change its starter.
- [Field priority](lib/forge/reactions.ts) determines which two elements stay on a tile. [Painting the field](lib/forge/terrain.ts) also removes discarded timers. Keep the optional `pairs` flag on the run and its battles. Its absence preserves the older resolver.
- [Planning a pair](app/forge/pairing.ts) ranks legal aims using only visible drafts and revealed orders. It tests at most three candidates through the Ready forecast. The cue and reticle require an actual intersection of the two cast areas with the resulting field event.
- Run `node --experimental-strip-types scripts/forge-roster.mjs` after changing the front poses. Check [the pair tests](tests/forge-pairs-v99.test.ts) and [the desktop scenarios](desktop/forge-check.jsx). Try withdrawing the teammate’s order. The offer should disappear immediately and the local draft should stay editable.

## Expedition v92

- Start at [the player guide](README.md#first-climb) and [the measured results](docs/expedition-v92.md). Run `node --experimental-strip-types --test "tests/forge-*.test.ts"` to check Expedition separately.
- [Planning](lib/forge/planning.ts) prepares automatic Guard exactly as [Ready](lib/forge/run.ts) does. In [Arena](app/forge/Arena.tsx), compare a cast with and without its echo using only revealed enemy orders. To reproduce the FIRE case, follow [the preview tests](tests/forge-preview.test.ts).
- [Per-tile timers](lib/forge/terrain.ts) retain the longest deposit of each ingredient. The board and guide read the same [net field rules](lib/forge/reactions.ts). Preserve `rules` when extending the run, doors and battles. Missing flags identify saved encounters.
- [Stand-ins](lib/forge/recovery.ts) cover one decision at a time. [Room persistence](lib/forge/rooms.ts) checks elapsed server time and revision, while [the party menu](app/forge/Party.tsx) displays the deadline.
- [SpriteGen](docs/spritegen.md) uses [one cast index](scripts/spritegen-cast.mjs) to bind each painting to its champion. The [wrist tracker](scripts/weapon-grips.mjs) uses knuckles from the rig before effects are painted or follows the original measured glove coordinates.
- Exercise. Add a controlled fourth ingredient to the wet-centre test. Predict all three turns, then verify the initial, one-turn and two-turn ground states without replacing the snapshot in place.

## Forms, echoes and signs · v91

Begin in [schools.ts](lib/forge/schools.ts). A new seat provides a champion and one sign. The server builds a repertoire and limits the opening lessons by floor. [world.ts](lib/forge/world.ts) copies that book into a fighter before [weapons.ts](lib/forge/weapons.ts) lends any temporary forms. [Casting](app/forge/Casting.tsx) groups the result by element. The reward path appends permanent forms to the current champion’s book. Existing expeditions without a sign retain their saved loadouts.

Trace one interception through [flight.ts](lib/forge/flight.ts) and [resolve.ts](lib/forge/resolve.ts). The player sends only the decision to blend. The resolver knows the stored element. A blended element is present from launch, while a guarding ally can lend another after the corner. For racial traits, compare [heritage.ts](lib/forge/heritage.ts) with the range, movement and Guard predicates. Keep the planner and resolver on the same predicates.

**Exercise.** On FIRE, intercept Cinder, hold the Fire through a turn, then Blend. Compare a collision on each side of a relay. Verify that only the second can contain the guard’s element and that a replay never spends a second echo. Read the [design notes](docs/constellations-v91.md) and run the [schools](tests/forge-schools.test.ts), [ancestry](tests/forge-heritage.test.ts) and [keepsake](tests/forge-bonds.test.ts) tests.

## Weapons · v90

Follow one [Tidefork](docs/weapons-v90.md) from `cache` in [world.ts](lib/forge/world.ts) to the end of [resolve.ts](lib/forge/resolve.ts). The resolver updates this fight. [run.ts](lib/forge/run.ts) then saves the result for the next one. Inventory is per player and hands are keyed by champion ID. [Pack](app/forge/Pack.tsx) issues commands through the same transition as the room service.

For the art, start with [weapon-ink](lib/forge/weapon-ink.ts) and [weapon-rig](lib/forge/weapon-rig.ts). Generate the contact points with `node --experimental-strip-types scripts/weapon-grips.mjs` after changing an underlying tactical animation. The [painter](app/forge/weapon-paint.ts) uses the current pose and facing. The base champion images remain reusable.

**Exercise.** Plan a Tidefork pull against a guarding rival. Check how a fully blocked hit differs from a connecting hit. Equip that weapon on your reserve and switch leaders twice. Reconnect with a trade pending, accept once, then resend the same acceptance. Run [rules tests](tests/forge-weapons.test.ts) and [art checks](tests/forge-weapon-art.test.ts).

## Champions · v89

Each of the 39 Expedition champions has an unarmed base. The first 33 use painted source plates. [The source paintings](scripts/folio/unarmed) include a front view and six independent tactical facings. Pah Ulusz has a separate plate. [Source indexing](scripts/folio-source.mjs) associates each pose with a stable saved ID. [Appearance](lib/forge/appearance.ts) controls the three heights and shadows. None of these drawing measurements enter the combat resolver.

The roster uses [folio-rig](scripts/folio-rig.mjs) and battles use [turn-rig](scripts/turn-rig.mjs). Both plant the feet at row 82 in a 100-unit cell. Generate only the champions you change with `node --experimental-strip-types scripts/turns.mjs oh_tipi`. Repeat with `scripts/folio-actors.mjs` and `scripts/showcase.mjs` for the two portrait sizes, then refresh both field guides. Use `--check` to compare against committed pixels. [Alpha checks](tests/actor-alpha.test.ts) measure the height bands in all six views. [Direction checks](tests/six-directions.test.ts) reject mirrored poses. The original source plates remain available for comparison.

## Expedition · v88

Read [Crossings](docs/crossings-v88.md) for the co-op changes. The seed fixes the encounter. Party size changes only the route goal. Trace `canLock` in [crossing.ts](lib/forge/crossing.ts), then `launch` and `aid` in [run.ts](lib/forge/run.ts). Compare an eight-seat and a solo deployment in [the invariant tests](tests/forge-cooperation.test.ts). For a landmark, follow its description and coordinates in [forms.ts](lib/forge/forms.ts), effect in [terrain.ts](lib/forge/terrain.ts), AI valuation and glyph in [painting.ts](app/forge/painting.ts).

**Exercise.** On floor four, put seven players on two paths. Prove a lock cannot strand their party. Retire the only member who could take a missing exit. The survivors should retain their choices and be able to finish the crossing. Then run `node --experimental-strip-types scripts/forge-parties.mjs FIRE 7 early,late` and trace the first difference in each run.

Use [the five-stage rebuild](docs/rebuild-v87.md) as the design record. Open [FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) with Oh Tipi. Aim Water Jet at Cinder before moving. Follow this one interaction from pointer to saved turn.

| Read in order | What to trace |
| --- | --- |
| [Data contract](lib/forge/model.ts) and [content](lib/forge/content.ts) | Plain serializable axial coordinates, spells, units, orders and events |
| [World](lib/forge/world.ts) and [landscape](lib/forge/landscape.ts) | A seed and door determine enemies and terrain before seats deploy |
| [Planning](app/forge/Arena.tsx) and [geometry](lib/forge/geometry.ts) | Same legal moves and aims on the client and the service |
| [Flight](lib/forge/flight.ts) and [resolution](lib/forge/resolve.ts) | The time of contact, the cancelled hits and a single Steam field |
| [Reactions](lib/forge/reactions.ts) and [terrain](lib/forge/terrain.ts) | Local effects, fields and expiry. Compare both centre and edge. |
| [AI](lib/forge/ai.ts) and [expedition](lib/forge/run.ts) | Hidden enemy orders depend on the public board. The command reducer validates ownership, AP and readiness. |
| [Session](app/forge/session.ts), [route](app/api/forge/route.ts) and [rooms](lib/forge/rooms.ts) | Offline and online use the same commands. D1 commits a revised room only against the revision the server read. |
| [Board](app/forge/Board.tsx) and [paint](app/forge/painting.ts) | Animation consumes events. A snapshot of the previous turn supports inspection and replay. |

**Exercise.** Change the shot's destination by a hex in the [opening fixture](tests/forge-world.test.ts). Explain when it can pass the other projectile and confirm the direct-hit ledger changes. Then force two simultaneous readies in [the SQLite tests](tests/forge-room.test.ts). A good change preserves one replay, one turn increment, a legal AP budget and an empty next draft.

Run `node --experimental-strip-types --test "tests/forge-*.test.ts"`, `npm run typecheck` and `node --experimental-strip-types scripts/forge-handbook.mjs --check`. The [reference implementation](https://github.com/generalgroovy/hextactics/tree/reference-v86) has separate rules and saves.

## Classic · v86

### Combat changes and matched Towers

Read the [combat brief](docs/combat-brief-v86.md) and [paired results](docs/tower-matched-v86.md). Start with [the duplicate Water Jet fixture](tests/tower-combat-flow.test.ts). Trace the second cast from `compareCast` through `projectPlan` into `resolveRound`. Check which spell is in `effectsOnly` and which statuses and fields still land. Change the second caster’s Flux, then verify the suggested replacement disappears when it becomes illegal.

New runs carry `practice` from [the run](lib/tower-v23.ts) into full battles. A saved climb without the flag retains its original encounters, Ward and volley rules. [Founder kits](lib/tower-founder-kit.ts) change six new launches. Restoring a previous build still requires an exact match. [Field suggestions](lib/tower-ground-play.ts) use public orders. [Practice](lib/tower-practice.ts) stores local demonstrations separately from authoritative combat state.

## One screen, four kinds of state

```mermaid
flowchart LR
  A[Input and selection] --> B[Draft orders]
  B --> C[Project visible plans]
  C --> D[Preview on the board]
  B --> E[Ready]
  E --> F[Validate each side]
  F --> G[Resolve movement then spells]
  G --> H[Next state and events]
  H --> I[Review and replay]
  H --> J[Save or room commit]
  J --> A
```

| Lifetime | Shape | Authority |
| --- | --- | --- |
| Pointer or key | Hovered cell, selected actor, camera, rehearsal | React. Closing a preview must leave AP and orders intact. |
| One draft | `TeamPlan.orders`, each addressed by `unitId` | Owner of that fighter. A scout purchases information immediately and survives Undo. |
| One fight | `SimState` with cells, units, statuses, clock, winner and `lastResolution` | [Tactical engine](lib/tactics-v22.ts). Solo runs locally. Shared turns resolve on the server. |
| One climb | `TowerSession` with run, optional battle, draft and previous state | [Progression](lib/tower-v23.ts). In co-op each player retains a separate party and rewards even while sharing the board. |

The file suffixes are historical boundaries. The current Tower uses v23 progression with the v22 tactical engine and later spell profiles. Older routes, protocols and stored records still use older files. Follow imports from a route before editing a similarly named module.

## Read the source in this order

1. [Tower entry](app/tower/page.tsx) selects [solo](app/components/TowerGameV23.tsx) or [friends](app/components/CoopTowerV23.tsx). [Root](app/page.tsx) starts Moontrail and still routes old links. Use `/tower?seed=FIRE` for the Tower. A seed on the bare root has a legacy meaning.
2. [Run and session](lib/tower-v23.ts) define creation, validation and progression. Find `createTowerRun`, `chooseTowerRoom`, `createTowerSession`, `finishTowerBattle` and `claimTowerReward`. The usual cycle is route → battle → reward → route. Services skip battle. Defeat ends the run. The ninth win finishes it.
3. [Battle component](app/components/TowerBattleV23.tsx) connects input, draft, playback and presentation. Trace `revise` and `projectPlan` before following [the board renderer](app/components/PixelBattlefieldV16.tsx). Resolution is independent of animation speed.
4. [Plan projection](lib/plan-trace.ts) and [review](lib/turn-trace.ts) turn rule data into UI. [Plan strip](app/components/PlanTrace.tsx), [replay strip](app/components/TurnTrace.tsx) and [reaction cues](app/components/ReactionCue.tsx) present it.
5. [Spells](lib/spells-v20.ts), [element rules](lib/element-rules.ts), [profiles](lib/spell-profile-v42.ts), [champions](lib/roster-v13.ts) and [creatures](lib/campaign-creatures-v20.ts) provide definitions. Inspect the resolved spell for a particular caster before changing the definition.
6. [Co-op client](lib/tower-client-v23.ts), [entry API](app/api/tower-v23/route.ts), [room API](app/api/tower-v23/%5Bcode%5D/route.ts), [room service](lib/tower-rooms-v23.ts) and [shared battle](lib/tower-shared-battle-v23.ts) form the network path.
7. [Windows entry](desktop/main.jsx) mounts the same React screens in [WebView2](desktop/HexWindow.cs). [esbuild](desktop/bundle.mjs) creates the local bundle. The website uses React and Next-style routes through [Vinext and Vite](vite.config.ts) on a Worker. [Drizzle migrations](drizzle/) define D1 storage. The hot room update uses parameterized SQL directly.

`public/` holds runtime art and fonts. `asset-sources/` preserves source material. `app/components/` holds the game views and their styles. `components/` also contains shared UI infrastructure. `tests/` includes engine cases, HTTP clients and fixtures. `scripts/` holds installation, build, handbook, diagnostics and balancing tools. Generated output and local databases are disposable only when they contain no work you need.

## Walk a turn by hand

Use FIRE and Oh Tipi. The [opening comparison](README.md#your-first-turn) shows the difference between landing a splash and centring Water Jet. Inspect the draft before and after each click.

1. **Find a landing.** Axial cells use `q,r` and six directions. `movementPaths` is a bounded Dijkstra search. Queue entries sort by cost and coordinates for reproducible ties. A continuous ice slide forms one edge with intermediate cells for animation. `legalMoveCosts` reuses the computed effort for AP. A geometric radius alone cannot represent flood costs or ice.
2. **Check a cast.** Test range and sight from the proposed landing. Validate the joint AP budget, spell access, Flux and cooldown. A contested landing changes the real origin. Validate again at release.
3. **Preview.** `projectPlan` uses known orders and calls `resolveRound` in draft mode. Missing orders do not gain imaginary Guard. `focusPlan` chooses a contact involving the selected actor, unless the player inspects another mix. It prioritizes the intended target and threatened allies. Never pass hidden enemy orders to this projection.
4. **Commit.** Locked omissions become Guard. Resolve both sides’ movement first. Check release positions, then simultaneous strikes, projectile contact, area overlap and field effects. Resolve protection, damage, healing, displacement, ground and the closing edge. Replay from the event record and the preceding state.
5. **Account for timing.** Water and Fire meeting in flight cancel both direct hits and create Steam at the meeting. Overlapping blasts can still hit their target. A field timer belongs to a hex. A status timer belongs to a fighter. A fresh field and a refresh can have different consequences.

| Before release | What actually happened |
| --- | --- |
| [![Water Jet and Ember on a collision course](docs/guide/steam-v79.webp)](docs/guide/steam-v79.webp) | [![Both projectiles stopped in Steam](docs/guide/intercept-v79.webp)](docs/guide/intercept-v79.webp) |

## Teach through a decision

[Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/full-list/) recommends contextual guidance and stationary controls. A player should be able to compare an outcome on the real board without taking the risk first.

| Question | Source of evidence | Boundary |
| --- | --- | --- |
| Is the step worth 1 AP? | [Opening comparison](lib/opening-choice.ts) uses two public forecasts and the rival’s HP after Guard. | Suppress the claim when other casters or a blend on the target could explain the difference. |
| Can I aim this better? | [Comparison](lib/tower-comparison.ts) checks crowding, friendly fire, another school at the same aim, then [retargeting](lib/tower-second-look.ts). | The comparison reads a settled owned cast. At most three new targets are tested for retargeting. The preview is never fed back into the search. |
| Why did I miss? | [Turn trace](lib/turn-trace.ts) compares the rival's origin and release against the cast area. | A later push, blocked hit or projectile collision is a different event. |
| What does this reward unlock? | [Prize pair](lib/tower-prize-pair.ts) compares available field masks before and after a possible swap. | It considers equipped, affordable spells and available signatures of living squad members on clear ground. It cannot promise the casters will have enough AP, sight or Flux next turn. |

Trace the first row with FIRE. For the second, put Steezo at (2, −3), reveal a move to (2, 0), and aim Water Jet at the old position. The [fixture](tests/tower-second-look.test.ts) tests the new order. The [Windows UI check](desktop/camera-check.jsx) counts writes while focusing it, applying it and undoing it. Expect 0, 1 and 2 writes respectively and zero Ready messages. When changing this feature, keep the offer above the result so a changed list of predicted injuries cannot move the control out from under the pointer.

### Follow a bent shot

1. In [TowerBattleV23](app/components/TowerBattleV23.tsx) trace a spell from `bendPoints` to `legalCasts`. Selecting a corner is local. Selecting the landing writes one order with `via`. Everyone sees the committed draft. Only the server resolves a network turn.
2. Read [Bend validation](lib/tactics-v22.ts) alongside [AP pricing](lib/tower-stamina.ts). Both legs need sight. Recheck after simultaneous movement. A bounced Guard can change the borrowed element. The client never supplies an element or a lending actor ID.
3. In [projectile interception](lib/projectile-interception-v20.ts), the legs use two equal time intervals regardless of length. A clash exactly at halfway happens before the pickup. Compare the [volley projection](lib/planned-volley-v20.ts), [turn trace](lib/turn-trace.ts) and [playback](app/components/PixelBattlefieldV16.tsx) against the same event. Keep the extra ingredient off the outer rings.
4. Move Steezo off the corner in [the relay fixture](tests/tower-bend.test.ts). Predict the field, then try the [scouted interception](tests/tower-bend-discovery.test.ts). Verify a partial clue contains no corner. With two clients, set `HEX_BEND=1` for the HTTP full climb and withdraw Guard while the shot is still a draft.
5. Inspect the optional `drafts` flag on a fresh expedition and the later `routes` battle flag. Earlier saves keep their original [prizes](lib/tower-prize-draft.ts) and [layouts](lib/tower-encounters.ts). Check the same seed with the flag omitted before changing a deterministic choice.

## Persistence and online ordering

**Solo.** A seed fixes geography under the current rules. It carries no save, roster or private seat. `validateTowerRun` reconstructs each recorded lane from the run, checks mechanics and refreshes presentation copy. Comparing a whole serialized room would make a spelling correction invalidate saves. [Checkpoint writes](lib/tower-checkpoint.ts) compare the last observed record, preserve one previous climb before replacement and verify writes. A tab can fall back to session storage. An optimistic browser check cannot make two independent tabs transactional.

**Desktop.** Changing the service origin changes the storage namespace. The native shell opens two offline documents with network access blocked, uses the [same allowlist and rollback code](lib/browser-backup.ts) as manual exports and [copies missing keys once](desktop/profile.ts). Newer destination entries and originals survive. The browser has separate storage. A private export can contain seat access and must stay out of Git and logs.

**Friends.** Match a seat to its room, serialize writes, and retry with the same operation identity. Requests have a 12 second read or 30 second command deadline including the body. The room service checks the seat, run and step, then applies the command. A conditional row update compares the version. Conflicting writes retry against fresh data. A bounded list of 32 receipts per player makes short retries safe.

```text
edit r7 → send draft → press Ready → wait for the draft, keep input locked
                    ↘ newer poll v12 arrives first
                      late reply v11 acknowledges r7
                      adopt the v12 plan unless r8 exists
```

This is why a local edit number and server version are distinct. A later unchanged poll may contain no body. A client cannot wait for that poll to repair the plan. The server groups players by door and resolves a shared battle when its required seats are ready. Other rooms progress independently. The stairs synchronize floor advancement. Only earned information goes to a spectator.

## Build, debug and change it

From a clean checkout use Node 24 and the committed lockfile. In Windows PowerShell use `npm.cmd` if script policy blocks `npm`.

```sh
npm run install:ci
npm run db:local
npm run dev -- --hostname 127.0.0.1
```

Open [the fixed-seed local game](http://127.0.0.1:5173/tower?seed=FIRE). Test two seats in separate browser profiles. The local database is separate from the deployed database. See [setup and migration history](docs/handbook/DEVELOPMENT.md) before applying migrations to an older checkout.

| Task | Where to start | Independent check |
| --- | --- | --- |
| Understand a wrong prediction | Break at `projectPlan` and `resolveRound`. Compare orders, release, target, contact cells and actual event list. | [Five-caster regression](tests/plan-focus.test.ts). An isolated Water shot shows its own target even while allies make Steam. |
| Change a field | Update [element mechanics](lib/element-rules.ts), [the explanation](lib/tower-elements.ts) and [the short response](lib/turn-counterplay.ts). | Compare [formation, refresh and landing](tests/tower-counterplay.test.ts). Regenerate the handbook only after the rule passes. |
| Adjust a reward | Start at `towerRewardChoices` and `claimTowerReward`. Compare [the displayed result](lib/tower-reward-preview-v42.ts) with the resulting fighter. | On an injured party check total HP recovered, capped overheal and what changes when a member is replaced. |
| Investigate a stuck seat | Inspect the action, step, room version, edit revision and response status. Never log access tokens or entire snapshots. | [Reconnect tests](tests/tower-reconnect.test.ts) exercise a hanging response and an overtaken draft. |
| Update a save format | Keep historical input readable. Add a fixture for the prior format and keep prose out of identity checks. | [Handoff tests](tests/tower-handoff.test.ts) cover collisions, quota failure and lane validation. |

```sh
node --experimental-strip-types --test tests/plan-focus.test.ts tests/tower-reconnect.test.ts tests/tower-handoff.test.ts
node --experimental-strip-types scripts/bench-tower-restore.mjs 20
node --experimental-strip-types scripts/tower-expeditions.mjs 1 party FIRE
node --experimental-strip-types tests/http-tower-steps.mjs 5173 4 split
```

Only the last command needs a running server. The benchmark reports five warm samples of eight end-of-route records, in milliseconds per validation. Use the same Node build, hardware and load when comparing. The simulation makes deterministic choices. Separate seat checks exercise synchronization. Neither tells you whether a new player understood a loss. [Test strategy and limitations](docs/tower-formation-v79.md) give the controlled comparison.

Run `npm run typecheck`, `npm test` and `npm run docs:check`. Stop the local server before `npm run build` and `npm run assets:check`. The latter checks generated client references. Build the Windows shell separately using [the Windows instructions](desktop/README.md). A Git push alone does not publish the hosted Worker.

## Rebuild in increasing order of risk

1. **A board and two counters.** Generate a radius-two axial grid. Draw 19 unique cells. An unobstructed centre has exactly six neighbours. Check reach by accumulated cost.
2. **A sealed turn.** Support one move, Guard and one spell. Swap the order in which the opposing players submit. Positions and HP must match. A blocked move must never spend Flux on an illegal cast.
3. **Two elements.** Implement timed projectile collision, overlap and a field clock. Intercept Fire with Water, then repeat with overlapping impacts. Assert zero direct hits only in the first case.
4. **An inspectable draft.** Build a preview by reusing the resolver. Add a second ally and change only their hidden rival order. The preview must not change until a report reveals it. Compare the chosen forecast with the replay from public orders.
5. **One campaign loop.** Build seeded doors, one reward, restoration and a checkpoint. Close after a move before choosing a spell. Verify that loading returns the editable move. Replace the run and restore the old seed.
6. **Independent squads.** Add a versioned room and private seats. Deliver the same Ready twice and reorder a draft reply. The round advances once. Split on one floor, watch a friend, then reunite and resolve a shared fight.

**Exercises.** Add an ice landing to the movement test and prove the displayed AP matches the charged AP. Introduce a new scout hint without revealing a door label before a scout spends a clue. Extend the storage test with a denied write after one successful key and verify rollback. Finally, run equivalent heroes on ordinary and elite routes and record where each loss occurs.

## One fight from encounter to animation

1. [Run generation](lib/tower-v23.ts) records `encounters: 1` on new single-champion runs. The active battle carries its combat floor in `tower.stage`. Old saves keep the previous deployment and mitigation. [Rival positions](lib/tower-encounters.ts) depend on the stage. Reserve opponents and hazards before placing extra squads.
2. On floor four, `publicGuard` is one public order shared by the rival planner and UI. The planner reserves that hex before the partner moves. [The service](lib/tower-rooms-v23.ts) refuses duplicate scouting and uses the other enemy for a reunion. Check that the wing stays private during an ordinary opening.
3. [Resolution](lib/tactics-v22.ts) charges existing block across spell and melee damage. Carry only the remaining Ward points. A crowded cast caps combined healing once, including the later bond pass. The forecast runs the resolver with disclosed orders. A settled actual turn can differ if a private shot intercepted a projectile.
4. [Hint tracking](lib/tower-practice.ts) consumes a local submission once, matching battle, version, actor and effect in the resolved trace. Examples fade per tactic. A dodged shot or a crowded release can restore a cue. [The hook](app/components/TowerHints.tsx) stores only settings and skill counts in local storage. Clearing that storage or changing devices loses this preference. Shared browser profiles share the preference.
5. [Pixel Forge](https://github.com/generalgroovy/sprites/tree/91d5e0a386259067332b950732743d3fcd8307cb) exports six eight-frame clips. [The importer](scripts/import-impact.mjs) compares the editable layers to the atlas. [Impact selection](lib/impact-art.ts) groups events by actual region and contact so a mixture gets a readable result. The production renderer uses one PNG. [Rebuild the 540 ms clips](asset-sources/forge/README.md).

**Exercise.** In [the opening fixture](tests/tower-lesson.test.ts), replace Ember with Guard. No second element arrives, so the bonus should disappear. Add a check that previewing the edit leaves the AP, draft and hint score untouched. Run `node --experimental-strip-types --test tests/tower-lesson.test.ts tests/tower-practice.test.ts tests/element-impact.test.ts`. See [the full-run comparison](docs/tower-discovery-v82.md) for what to measure next.

## Adding a founder and projecting a shot

Follow [Pah Ulusz](docs/field-guide/champions.md#pah-ulusz) from [the guest roster](lib/roster-v11.ts) through [the kit](lib/character-design-v13.ts) and [Moon Snare](lib/spells-v11.ts). The player chooses a founder. Enemy and recruit draws use versioned pools, so the same old seed must still offer the same prize after adding a new founder. The signature is a fixed fifth slot and the precision list keeps it on one hex. See [the playable path and save fixtures](tests/tower-pah-ulusz.test.ts).

The [source plate](scripts/folio/turns/pah_ulusz.png) has six bearings in reading order. [The combat rig](scripts/turn-rig.mjs) tracks the claw separately from the shoulder and the tail. With dependencies installed, reproduce all five runtime sheets from the repository root. Add `--check` to each command to compare without writing.

```sh
node --experimental-strip-types scripts/turns.mjs pah_ulusz
node --experimental-strip-types scripts/folio-actors.mjs pah_ulusz
node --experimental-strip-types scripts/showcase.mjs pah_ulusz
node --experimental-strip-types scripts/paint-pah-ulusz.mjs
node --experimental-strip-types scripts/field-guide.mjs
```

**Flight exercise.** In [the desktop test](desktop/camera-check.jsx), Water Jet and Ember collide halfway between two raised tiles. The shot and spark should both be 44 world units above the ridge. [Flight projection](lib/combat-clarity-v23.ts) clips the shot against the six sides of each elevated hex. The route reaches full height at the first raised edge and descends after the last. A timing curve converts distance along that screen path back to progress along the original shot. The rules still test sight and calculate contacts in hex coordinates. [Regression tests](tests/combat-clarity-v23.test.ts) cover corners, slopes, contact and rendering order.

## Design references

The [Into the Breach designer interview](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-) and [configurable help examples](https://gameaccessibilityguidelines.com/silence-hints/) suggested two testable choices. Expose one reliable target in a moving fight, and let someone ask for an example without spending an action.

[Into the Breach](https://subsetgames.com/itb.html) makes enemy intent useful by exposing it before commitment. HEX gives a partial version to scouting and preserves uncertainty elsewhere. [Mega Crit's co-op design](https://www.megacrit.com/news/2026-02-19-release-date-trailer/) gives teammates interactions specific to the group. In HEX, friends finish one another's reports, combine real trajectories and regroup. [W3C guidance on colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and [keyboard operation](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) informed the text labels and focus behaviour. These are design criteria, not a conformance claim.

For implementation background see [reactive versus derived state](https://react.dev/learn/you-might-not-need-an-effect), [storage write failures](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem), [WebView2 content trust](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security) and [Node test isolation](https://nodejs.org/download/docs/v24.19.0/api/test.html). Polling fits small turn-based rooms with occasional bursts. Revisit the transport if measured delivery delay or request volume becomes the bottleneck. Keep the version checks and receipt semantics when changing it.
