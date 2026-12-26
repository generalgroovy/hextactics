# Moontrail in HEX Tactics

Choose **Moontrail** on the home screen for a five-fight run. Both players see the opponents' intended moves before committing. A strong turn can save a partner by catching an attack in flight, form a useful field and set up the next shot. The other modes retain their own progression and visibility rules.

## Starting a run

New players enter the party picker when they choose Moontrail. Existing Moontrail invitations with an opening exchange still use their original three-turn rules and continue in the same room. New Tower runs teach decisions [inside the climb](TOWER-OPENING.md).

In Moontrail, **Step by step** asks where to move, which action to take and when to commit. The first fight suggests one available spell, the second offers up to two and the third opens the full kit. **All spells** reveals the whole kit early. **Full controls** changes the layout without erasing planned actions. In Tower each player starts with one champion and one attack. Everyone shares the first fight. From floor two, choose the same door to stay together or split up and regroup at the stairs. After the second victory, recruit a champion or a creature.

### Checking the introduction

Run these commands from the game directory. The last three expect a built local Worker with a migrated database on port 8795. Each creates its own disposable room.

```sh
node --experimental-strip-types --test tests/first-fight.test.ts tests/moontrail-pair.test.ts
node --experimental-strip-types tests/first-fight-http.mjs 8795
node --experimental-strip-types tests/moontrail-http-smoke.mjs 8795
node --experimental-strip-types tests/http-tower-eight.mjs 8795
```

For a first-time playtest, send only the invitation. Watch whether each player identifies their hero, avoids the blast and predicts what Water will do before committing. Then see if they can complete the first unscripted turn without coaching. Record where they hesitate and what they thought would happen.

## Decisions and their consequences

| Decision | Consequence |
| --- | --- |
| Pick a pair | Each has five affinity points, four prepared spells and a personal signature. Both champions return after a won battle. |
| Move or stay | Hovering a destination simulates that move with the queued shot if still legal, otherwise Guard. A blocked landing and a lost aim are different outcomes. Everyone lands before spells release. A contested landing can cancel a cast, move its origin or change a collision. Unassigned actions default to Guard. |
| Aim | Hover an aim for projected HP. The projection uses the same movement, barriers, spell contacts and charms as resolution. New co-op invitations include your friend’s current draft. Without a draft or locked spell the forecast assumes Guard. |
| Intercept | A projectile meeting replaces the original impacts with a field. Shared destinations hit together. Find intercept proposes an editable shot checked against the resolver. A second interception of the same rival in consecutive rounds causes 1 backlash damage. |
| Play a duet | Get two distinct allied elements onto the centre spring in one volley. The two spells can arrive directly or as ingredients in an interception there. **Set up duet** and **Join duet** try one editable spell from the current landing. The two icons light when the actual fields reach the spring. Each survivor receives 1 Flux up to their cap. At Moonkeep this interrupts the next keeper shield. |
| Edit orders | Z undoes one local change and Shift+Z restores it. M selects movement, G queues Guard and 1–5 select an available spell. Esc cancels an aim. Shift-click marks one hex per co-op player. Marks clear at resolution. |
| Study | Each champion may trade one of their four spells for a technique matching their affinities. A previous guardian can teach a known technique. Skip the swap by taking the road directly. |
| Choose a path | Compare the high road and river road maps, the two guardians and their offered charm. Healing is 3 HP up to 8, with a floor of 5 HP. Meadow tea adds 2 before the cap. A dead partner returns. |
| Survive the ring | Red edges cost HP after pushes and pulls, even through Guard or Ward. Amber edges close next round. On the final turn only the spring is safe. Double knockouts end the run. |
| Reach Moonkeep | Two keepers pass 2 Ward between them while both live. A wipe ends the attempt. Replay restarts with the same pair and seed. |

The full interaction catalogue is [combinations-v16.ts](../../lib/combinations-v16.ts). A projectile meeting and the terrain formed on the ground can have different names if another ingredient joins. Planning shows both. The danger stripes omit shots that never reach their aims. Hover a status for its rule. Click a rival to isolate incoming attacks.

## Reading a turn

**Practice** at `/practice` starts with movement alone. Choose a safe mint hex for each champion outside the red stripes. All four exercises offer one optional example. A valid plan earns the same result however you reached it. **Try another way** resets the two teams and their orders. No run, draft or room is written.

- Hover a rival to isolate its attack. Hover a spell for its effects. Click the selected spell again to cancel targeting.
- A new round opens with current HP. Hover a legal landing, aim or the lock button to see projected changes. In Moontrail, HP badges include protection, healing and hazards. A red × marks a friendly caught in a harmful spell at release. The lock button warns about the orders you actually chose. A risky hover cannot change those orders.
- The bright centre and faint outer band show the strength of the selected spell. A shot caught in flight loses its original footprint. The new field appears at the meeting point.
- In the champion picker, select a prepared spell and change the partner spell or starting ground. The preview assumes the spells reach the same hex. During battle, an interception or a third spell can change the result.

## Two first turns to try

Start a fresh `MOON` run with Muun Sheyn and Crokeh Taas. Keep both at their starting hexes. Try either opening in solo or with a friend.

| Goal | Muun Sheyn | Crokeh Taas | What to watch |
| --- | --- | --- | --- |
| Protect the pair | Moonveil at E6 | Firefly Flash at F6 | Both enemy shots are intercepted. Magma and Penumbra overlap into Mourning Sun. Both champions finish the turn at 8 HP. Their signatures recharge on round five. |
| Earn Flux | Stone at F8 | Mend at D6 | The two spell areas touch the spring at F6. Crystal Prism forms. Each survivor regains 1 Flux up to the cap. The signatures stay available, but enemy hits leave the pair at 5 and 4 HP. |

After the protective opening, use **Find intercept** for Muun, then Crokeh. Their Radiant Bolts catch two different shots. Both champions stay at 8 HP. Both rivals take 1 backlash damage because they were intercepted a second time in a row. The hint preserves an existing landing and any interception already set up by the other player.

**Preview** stays on your screen. Clicking the hex sends your **Draft** to the other player. You can compare the two plans with Undo before locking. Once the shots fly, each portrait shows movement, the released spell or Guard, the field at the collision and the HP change in sequence. Replay repeats the exchange without spending a round.

## Design references

- [Fire Emblem’s battle predictions](https://www.nintendo.com/au/news-and-articles/fire-emblem-three-houses-101/) and [Into the Breach’s visible attacks](https://subsetgames.com/itb.html) informed the movement preview. HEX resolves a whole simultaneous exchange before showing projected HP and Flux. A suggestion or hover never locks a move.
- [Final Fantasy Tactics' terrain and abilities](https://www.square-enix-games.com/es_XL/news/final-fantasy-tactics-co-director-ayako-yokoyama-interview-pt2) informed downhill range feedback and the ability trade at camp. [Slay the Spire’s deck and relic choices](https://store.steampowered.com/app/646570/Slay_the_Spire/) informed the decision to offer one new tool before choosing the path and its charm. No new resource or permanent stat progression is needed.

- [Inkbound](https://store.steampowered.com/app/1062810/Inkbound/) informed the decision to let both players plan at once. [Apex Legends](https://help.ea.com/en/articles/apex-legends/how-to-play/) informed the contextual marker. A friend can turn a legal target mark into an editable aim without voice chat.
- [Fire Emblem Engage](https://www.nintendo.com/my/switch/ayfn/system/battle.html) connects position to cooperation. In Moontrail, players coordinate where their spell footprints overlap. Different firing positions and targets can produce the same duet.

## Implementation

- [The practice page](../../app/practice/page.tsx) creates a disposable seeded turn. [The exercises](../../lib/moontrail-practice.ts) check actual movement, remaining health, collisions and element arrivals at the spring. [Practice tests](../../tests/moontrail-practice.test.ts) replay the displayed targets and alternative solutions through the normal resolver.
- [Aim reports](../../lib/aim-report.ts) read released spells and the positions before forced movement. [Field cues](../../lib/field-cue.ts) read active terrain mechanics for both the picker and combat. [Field tests](../../tests/moontrail-field-cue.test.ts) cover ordered spell pairs on clear ground and each elemental surface.
- [duel-planning.ts](../../lib/duel-planning.ts) shares landing logic between inspection and clicks. Undo records up to 24 local edits. It can never pull the other player's orders into the draft. The UI shows the result of the hovered trial, while the lock button always applies the actual draft. Online PvP has no access to the other team's plan.
- Camp offers are regenerated from seed, champion and the defeated rosters along the actual path. They favor an exact rival spell, then a shared element. The server accepts a slot number or null. It derives the replacement itself, reserves the signature and keeps a damage spell available. The next battle carries the new kit in its existing loadout. Replay starts fresh.
- New rooms request shared camps. A vote records one player's own slot and preferred road. The first player can revise before the other commits. A split goes to the rotating guide. Both votes clear at the next fight. Existing single-guide rooms keep their previous protocol.

- Rivals see the last exchange. After a collision over the spring in the closing ring, the healthier contender's team can cover the spring from a flank. At close range, a burst that spares allies can be cast at the caster's feet to avoid another interception. Both counters are visible before you commit.
- [moontrail.ts](../../lib/moontrail.ts) owns the route, healing, 16 charm definitions, in-combat modifiers, public rival orders and save validation. [arena-v17.ts](../../lib/arena-v17.ts) gives each stop a distinct layout and symmetrical approaches. Version 1 trails retain their original roster pool, choices, map identifiers and camp formula. Version 2 added Muun Sheyn and draws eight distinct options from 16 charms. Version 3 adds Crokeh Taas to the picker and reserves one opponent slot for him from the Old Steps onward when he is outside the party. Earlier routes keep their encounter order.
- [tactics-v18.ts](../../lib/tactics-v18.ts) resolves a common exchange. Optional trail effects run only when supplied by the mode. They are never accepted as orders. Shared shadow resolves in the lethal spell batch, before defeat and displacement. It cannot rewind collapse. Healing from charms respects the final boundary damage.
- [trail-guidance.ts](../../lib/trail-guidance.ts) reads the actual cast and contact events. [DuelFight](../../app/components/DuelFight.tsx) assembles the current draft. [DuelBoard](../../app/components/DuelBoard.tsx) draws the projected paths, footprints and the moving actors from the playback clock. PvP only predicts friendly crossings.
- [Moontrail](../../app/components/Moontrail.tsx) keeps solo state in the browser. Solo and co-op runs have separate storage keys. **Invite a friend** creates a room for two browsers. The link identifies the room. A separate random credential identifies each seat and stays on that browser. Losing the credential loses access to that seat.
- Shared drafts are optional per room. A seat can only draft for its living hero. Drafts are validated, debounced, serialised per seat, and discarded on resolution. Only explicit locks can advance the round. Lobbies created before shared drafts keep their original protocol. Competitive plans stay private.
- The spring helper calls the same resolver as the lock button. Its arrival callback records each allied caster once per element even when a collision replaces a spell area. The helper keeps the player's landing, respects a selected spell, and never presses Lock. A failed search is inconclusive, since it samples two aims per spell.
- [The API](../../app/api/moontrail/route.ts) uses [moontrail-server.ts](../../lib/moontrail-server.ts) and [migration 0004](../../drizzle/0004_moontrail_pair.sql). D1 stores hashed credentials and an authoritative snapshot. A conditional version update resolves concurrent writes. The round stamp includes attempt, depth and battle version, so a replay cannot consume an old lock. Both clients can see locked allied orders and can undo before the other locks. A map marker is public to both seats, limited to a real tile and reset after each exchange. A fallen champion waits for the next fight. Seat zero leads the first fork, then the lead alternates. Both players opt into replay. Rooms expire seven days after the last write.
- [Muun Sheyn](../../lib/roster-v11.ts) is a sylph with Earth 3, Light 1 and Air 1. Her four starting spells are Stone, Bulwark, Radiant Bolt and Gust. Moonveil combines damage to enemies and Ward for allies. Her signature stays personal with no separate Story teaching encounter.
- Her public challenge slug and art key are `muun_sheyn`. The original internal champion and signature keys stay stable for stored unit IDs, equipment, cooldowns and seeded opponent order. Old Moontrail links remain valid. Saved runs with Fire keep their learned kit through later camps. New runs start with Air.
- **Crokeh Taas** is a frogfolk lantern keeper with Light 3 and Fire 2. He starts with Radiant Bolt, Mend, Ember and Backdraft. Firefly Flash feeds allies 2 Flux and can blind rivals inside the rim. [The shared arrival rule](../../lib/spell-profile-v42.ts) lets the flash land before its own neutral Light grants Clarity. Prior Light, allied Light, cleansing and existing protection keep their effect. The preview and all three current resolvers share that rule.
- [paint-muun-sheyn.mjs](../../scripts/paint-muun-sheyn.mjs) and [paint-crokeh-taas.mjs](../../scripts/paint-crokeh-taas.mjs) each render an 8 × 4 fallback and a lossless 6 × 8 animation atlas using [shared drawing and packing functions](../../scripts/paint-champion.mjs). The latter uses 128 px cells with the common planted baseline. Each facing has six gait and cast poses. The last two rows hold impact and defeat. Regenerate with `node scripts/paint-muun-sheyn.mjs` and `node scripts/paint-crokeh-taas.mjs`. Inspect the results on the first page of `/animation-review`. [character-motion.ts](../../lib/character-motion.ts) sets individual timing. [feedback-v16.ts](../../lib/feedback-v16.ts) schedules combat sounds. A rising three-note chord marks a duet when no defeat cue takes priority.

## Verification

Run the following from the tactics directory with Node 24 after installation.

```sh
npm run db:local
node --experimental-strip-types --test tests/moontrail*.test.ts
node --experimental-strip-types scripts/moontrail-balance.mjs RIVER SPARK REED
node --experimental-strip-types scripts/moontrail-camp.mjs
npm run typecheck
npm test
npm run build
npm run assets:check
npm run docs:check
npm start -- --port 8790
```

With the local server running, use a second terminal to run `node --experimental-strip-types tests/moontrail-http-smoke.mjs 8790`. It opens two local seats and replays a 25-round MOON run with Muun Sheyn and Crokeh Taas through all five fights. Every turn is compared with the solo result. It checks joining, shared drafts, a rejected third seat, map markers, undo, split votes at all four forks and the two-vote replay. The recorded orders in [the fixture](../../tests/moontrail-http-smoke.mjs) use board coordinates and can also be played by hand.

The journey log keeps one event per stop. A rescue outranks a duet, a recovery or an interception. The current ranking survives a save and resets at the next fork.

The balance script rotates all 32 leads through three partners and three seeds. Both parties use the rival policy for their side with no access to the other team's draft. It records clears, draws, median duration, long fights and contact turns. It exercises persistence at the end of each battle. It does not measure comprehension or human win rates.

Run `node --experimental-strip-types scripts/moontrail-duets.mjs` to check the [duet suggestions](../../scripts/moontrail-duets.mjs) across the roster. Each pair takes turns leading a seeded opener. The script checks partner ownership, plan legality, the entire resolved battle and save integrity. It reports openings that need another approach.

The [camp check](../../scripts/moontrail-camp.mjs) starts each of 16 pairs at full health after a simulated first win. It compares keeping both kits with taking each first legal replacement on exactly the same road. It counts casts that actually released, rounds with a bounce, draws and victories. This exercises the swap rules independently of opening survival.

For a first-session test, let a new pair start at `/?trail=FIRE1` with Oh Tipi and Steezo. Before offering help, ask each player to point to a planned landing and predict who takes damage. Ask them to catch Backdraft, then change the second hero's order. Verify they can explain the changed forecast, identify simultaneous impacts, choose a path and reconnect. Record time to first lock, missed inputs and predictions that disagree with the actual outcome. Keep co-op tests on two different browser profiles, since tabs of one profile share a seat.
