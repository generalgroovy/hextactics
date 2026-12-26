# Earlier rules and implementation notes

Archived from the combined H.E.X. repository. Read [the current guide](../README.md) for Tower rules and [Development](handbook/DEVELOPMENT.md) for the standalone setup.


## Start a Tower run

Open `/` and choose **Play solo** or **With friends**. For 2–8 players, create a private lobby and share its invite link. Each player picks one champion. Everyone fights together on the first floor. A saved solo climb resumes in the same browser.

Move on teal, aim on gold, then play the turn. You can stay, guard or change a plan. The first two floors show incoming attacks in red. A suggested action is always optional. When an interception is possible, compare the field it would leave with the result of dodging. A second spell, scouting, a recruit and the spellbook arrive as you climb. Old `/learn` bookmarks now open Tower directly.

[Decision flow and playtest checks](../docs/handbook/TOWER-OPENING.md)

## Moontrail

Choose two of 32 champions. Win five fights on the way to Moonkeep. Play both heroes yourself or use **Invite a friend**. Whoever opens the link first on a second device controls the second champion. Resume from the same browser.

**Practice** opens four one-turn puzzles at `/practice`. Learn to dodge, make Steam in flight, play a duet and stop two shots at once. Try your own solution or open **Hint** to mark a working example on the board. Practice leaves saved runs and rooms untouched.

**Choosing a pair** shows the field that forms when two spells overlap. Pick spells and change the ground to see the difference. Water Jet and Ember make Steam on clear ground. Add Earth and the same two casts create a Hot Spring.

Open `/?trail=MOON&pair=muun_sheyn,crokeh_taas` to try both newcomers. **Copy challenge** on the results screen shares the seed and pair for a fresh solo attempt.

**Try the double intercept.** On the first round of that challenge, stay put. Aim Moonveil at E6 and Firefly Flash at F6. Look for Magma and Penumbra in flight, then Mourning Sun at D5. Both allies should keep all 8 HP.

**Try a duet.** In `/?trail=FIRE1&pair=oh_tipi,steezo`, use **Set up duet** with Oh Tipi and **Join duet** with Steezo. The two spells have different targets but reach F6 together. The spring shows Steam. Compare the HP forecast with an interception before committing.

**Try a counter.** Start with Oh Tipi and Steezo on seed `FIRE1`. Select Oh Tipi and choose **Find intercept**. Check the marked flight paths and HP arrows. Water Jet catches Backdraft and leaves Steam. The suggested order is editable. Lock when ready.

1. Red stripes show incoming attacks. Numbers mark the rivals’ landings. Choose a rival to inspect its attack. A champion without orders guards.
2. Hover a destination to preview its movement cost and outcome. A dotted trail marks the landing. Press **Z** to undo and **Shift+Z** to redo an order before locking.
3. Everyone moves before casting. A wall, a blocked landing or another spell can change the outcome. Catch the same rival’s spell two rounds running to deal 1 backlash damage.
4. Hit the central spring with two different allied elements to give both survivors 1 extra Flux. In Moonkeep this also interrupts the keepers’ next alternating shield.
5. After victory recover 3 HP, with a minimum of 5 HP on new runs. Even fallen partners return. Compare terrain, enemies and a shared charm at each fork. Four of the 16 charms will travel with you to the keep. Defeat or a simultaneous wipe ends the run.

**Camp lessons** · Each champion can trade a prepared spell for one new technique after a victory. Select **Learn** beside their portrait to compare. Take the road directly to keep both current kits. The four spell slots, signature and affinity budget stay fixed.

**Co-op** · New invitations share moves and casts as drafts. Hover privately, edit as often as you like and lock when ready. Shift-click a hex to mark it. Your friend can aim at the mark with one click when a spell can reach it. Repeat to clear the mark. Between battles each player chooses their own lesson and a road. When your picks differ, the guide breaks the tie. That role alternates each stop.

**Muun Sheyn** is a sylph with Earth 3, Light 1 and Air 1. Her **Moonveil** burst strikes rivals and gives nearby friends 2 Ward for the next round at full strength. Push a rival into a wall with Gust, or place Moonveil over where both teams will meet.

**Crokeh Taas** is a frogfolk lantern keeper with Light 3 and Fire 2. Place **Firefly Flash** between a friend and a rival. The flash restores 2 Flux to allies and can blind opponents in the centre and inner ring. Clarity, Resolve and cleansing still protect them.

**More modes** includes Quick Duel, Story, Tower, Arena and the original save transfer tools. For larger parties use Co-op Tower for two to eight players. [Moontrail design and implementation](../docs/handbook/MOONTRAIL.md) covers replay compatibility, art, networking and testing.

### Run locally

Use Node 24 from the `tactics` directory. Run `npm run install:ci`, `npm run db:local` and `npm run dev`. Open the address printed by the server. Append `?trail=FIRE1` for the counter example. The local database needs [migration 0004](../drizzle/0004_moontrail_pair.sql). A localhost invite works between browsers on one computer. Remote play needs a public deployment with the same migration.

The browser keeps solo saves under `hex-moontrail-v1` and co-op credentials separately. Both Moontrail modes show rival intentions. Competitive matches keep the opposing party’s orders private.

[Play the tower](https://hex.onetruepath.chatgpt.site/tower) · [Play the campaign](https://hex.onetruepath.chatgpt.site/story) · [Play online](https://hex.onetruepath.chatgpt.site/skirmish)

[Design and implementation handbook](../docs/handbook/README.md) · [Current release](../docs/release-v45.md) · [Development setup](../docs/handbook/DEVELOPMENT.md) · [Continuation brief](../docs/handbook/CONTINUATION.md)

This directory is the web tactics game. In [generalgroovy/hex](https://github.com/generalgroovy/hex) it lives under `tactics/`, alongside the separate original Godot game at repository root. The release-45 gameplay baseline is `947019572508ad0e20bb1dbbfe19c0ebeeee7148`. The handoff includes accepted raw art inputs, packers, catalogues, tests and release evidence; no player saves or hosting credentials are included.

New encounters use the explicit `focused-v44` spell profile; saved profiles keep their original spell behavior. New Tower runs use versioned terrain motifs and scout-stable support variants. Compatibility routes and historical tests are retained deliberately.

## Architecture and design

Moontrail separates a **run** from a **round**. The run determines the route, opponents and rewards. The round determines what happens when two teams commit orders.

| Layer | Responsibility |
| --- | --- |
| [Moontrail screen](../app/components/Moontrail.tsx) | Switches between the route and [fight view](../app/components/DuelFight.tsx), collects a `TeamPlan` and saves the returned trail locally. |
| [Run rules](../lib/moontrail.ts) | `trailChoices()` excludes the player’s pair from the opponent pool and uses separate seeded shuffles for rivals and charms. `trailTurn()` passes the submitted orders and enemy intent to the combat resolver, then applies expedition effects. |
| [Battle rules](../lib/tactics-v18.ts) | `resolveRound()` validates each plan, copies the previous state, resolves movement and checks casts against the same post-movement state before applying effects. |

**Why use one snapshot?** If two champions release legal spells in the same round, processing one spell first must not silently cancel the other. Evaluating legality against the same snapshot keeps the result independent of which order arrived first.

[Online skirmishes](../lib/skirmish-rooms-v18.ts) collect player plans before calling the same resolver. The [campaign](../lib/tactics-v20.ts) has its own combat rules. This boundary lets each mode evolve its progression and persistence separately.

[Expedition tests](../tests/moontrail.test.ts) · [Online room tests](../tests/skirmish-rooms-v18.test.ts)

## Quick duel

Open **More modes → Quick duel** or visit `/fight`. Start solo or choose **Play a friend** to create a private `/fight?room=…` invite. When the guest joins, both sides can plan without a timer. The browser keeps your seat so you can reopen the same link after a refresh.

Choose where each champion moves and aims, then lock your orders. Both sides move before their spells travel together. Projectiles can meet in flight and leave a combined field. Ridges block sight between lower hexes and extend cast range downhill by one hex. Walls also stop movement. The battle ends when a team is eliminated.

## Tower

At `/tower`, choose one of 32 champions. Each player starts with one fighter, one attack and no supplies. Move or stay, then aim or guard. The first rivals hold their ground and show incoming spells in red. The preview uses the same combat resolver as the turn itself.

The first victory offers training or health. Floor two introduces a second attack, a fork and scouting. Doors hide their contents until a champion scouts, then the group sees that clue. After the second victory choose another champion or a creature. Floor three opens the spellbook. Charms enter on floor four and scrolls on floor five. Older two-fighter runs keep their original rules.

Across nine seeded floors, each living champion can scout one random new detail per floor. The original starting budget determines opposition. Improving a fighter does not secretly strengthen the enemies. The Tower uses rules 22 with finite projectile contact and compatible legacy replays.

Health carries between rooms. After a victory, surviving fighters recover one health and fallen allies return with one; Flux, cooldowns and statuses reset for the next fight. Each defeated enemy teaches its own technique within the run. Then choose one reward: a usable new spell, affinity training, recovery, or a recruit. Champions keep four equipped spells, plus their signature when its three-point affinity requirement is met. Learning a draft opens the loadout editor so the player can explicitly choose what to replace. Creatures retain their authored techniques and positional bonds.

New release-45 runs add one charm and one scroll slot per fighter. Four charms grant a bounded opening condition; six scrolls each allow one printed-strength cast at zero Flux regardless of affinity, using the normal action. Release consumes the scroll even when intercepted; an unreleased fizzle does not. Selected combat floors can offer equipment without displacing needed recovery and affinity training. Give or swap supplies between fighters between rooms. Existing runs retain their earlier reward model.

The party grows from one to three. Recruitment offers named champions and elemental creatures; a full party requires an explicit replacement, with starting champions protected. Room layouts, opposition and offers are deterministic, and reloading cannot reroll a reward. Run progress, battle, draft orders and previous round live together in `hex-confluence-tower-v23`. Rules & saves provides validated export/import. Earlier saves remain playable at `/tower/legacy-v22` and `/tower/legacy`. Tower progress never grants campaign or competitive power.

`/tower?play=friends` supports two to eight players. Everyone fights together on the first floor. From floor two each player chooses a door. Matching doors share a battlefield and live allied plans. Different doors resolve independently. Select another squad to watch or return with **My squad**. Trade charms or scrolls before the first lock or after clearing the same room. Claim a personal prize and wait at the stairs until everyone finishes. A common path lets separated squads reunite. See [Shared Tower encounters](../docs/tower-shared-battles.md) for trading, controls and tests. Older rooms remain at `/tower/coop/legacy-v22`.

Tower fights deploy closer to the action. Overtime reduces each fighter's total healing by one from round six, and by two from round nine. The rule applies to both sides, including terrain and creature bonds. Ordinary fights start closing ground at round six; bosses at round eight. Victory always requires actual elimination. The Guide provides compact tables for elements, all mixtures, spells and statuses, with searchable catalogues and selected-character values. The route has seeded branching paths and a reachable middle rendezvous; previous room histories remain readable. See [Shared battles](../docs/tower-shared-battles.md), [Scouting and reference design](../docs/tower-scouting.md), [Tower 23 squad and co-op design](../docs/tower-v23.md), [Tower 22 combat verification](../docs/tower-v22.md), and [the preserved Tower 21 design](../docs/tower-v21.md).

## Campaign

`/story` uses rules 20. A fresh journey opens with Steezo and Ember against Oh Tipi. The first win adds Lightning Flash. After two wins Puddle joins, and the party editor and spellbook open. The next two fights are two against two. A second companion joins after four victories. Existing parties keep their companions and equipment.

In the party editor, create a named hero from the thirty original H.E.X. appearances, assign five affinity points across up to three elements, and equip four spells. The appearance retains its signature element and creator discount. First victories earn affinity up to eighteen; each element has six levels. The per-element ceiling starts at three and rises to four, five and six over the first three victories. Once camp opens, preparation is free between battles and fixed during a battle.

The journey has thirty ordered encounters. With both companion slots unlocked, encounters 1–10 have one enemy champion and two minions, 11–20 have two champions and one minion, and 21–30 have three champions. The first four story victories raise the opposition to its full strength. Inspect every opponent's actual moves before entering. Completed encounters remain replayable without duplicate rewards.

Recruit from 93 creatures: six pure species per base element, plus all 57 mixed-element lineages. Lesser, standard and greater classes have distinct health, Flux and spell kits. Companions unlock through campaign progress. Partner bonds reward complementary elements and positioning: a surviving recipient must be within two hexes of both living allied creatures. Matching benefits do not stack, and defeated sources stop contributing.

Every champion and creature species teaches one unique spell on its first actual defeat, even in a lost battle. The library includes 171 spells: 48 base spells, 30 champion signatures and 93 creature techniques. Search by spell, source or effect; inspect and compare before explicitly equipping. Optional field encounters make every unlocked creature technique obtainable without awarding extra affinity. Mixed techniques carry every ingredient into projectile collisions and ground reactions.

The campaign profile, battle, draft orders and previous round are saved together in one browser-local record. Settings provides validated save export/import and full or instant playback. Round reports retain all actor events and show HP, Flux and status changes. Undo, redo, clear-order and next-unplanned controls support planning.

The campaign profile and battle save are browser-local. Existing story victories and signatures migrate into a separate profile without replacing the old save keys. `/v19` retains unfinished battles from the previous campaign; `/v16` retains earlier story, practice and local modes. Historical routes, including `/classic`, remain available; old root invitation and seeded-map links route to their original rules.

[Campaign progression and usability audit](../docs/campaign-v20-audit.md) · [Campaign foundation](../docs/campaign-v19.md)

## Online

`/skirmish` uses rules 18: two to six players, three created characters per player, exactly five affinity per character, and four equipped spells. A character can also use its signature when its native element has three affinity points. Four- and six-player games also support teams. Seeded arenas and separate deployment areas scale with player count. Friends join through private match codes; each browser keeps its own private seat key.

The server validates sealed plans, ownership, versions and legal builds. Public-state bots cannot read opponents' orders. Reconnect in the same browser to resume your seat. Older rules 17 invitations remain supported at `/skirmish/legacy`.

Closing ground prevents endless stalling in new campaign and online matches. The boundary is announced before it advances. Damage applies after movement, spells and displacement, ignoring Guard and Ward; a draw requires actual simultaneous elimination. The schedule scales from eighteen rounds for two companies to twenty-six for six.

[Elimination and closing ground](../docs/endgame-v18.md) · [Multiplayer architecture](../docs/multiplayer-v17.md)

## Development

React/Vinext, Cloudflare Workers and D1. Node 24 is tested; Node >=22.13 is required. Use `npm.cmd` when PowerShell blocks `npm.ps1`.

```sh
npm run install:ci
npm run db:local
npm run dev -- --hostname 127.0.0.1
npm run typecheck
npm test
npm run docs:check
npm run build
npm run assets:check
```

For a fresh local multiplayer database, `npm run db:local` applies the SQL migrations in `drizzle/` with a migration ledger. Do not blindly apply it to an older manually initialized database; see [database setup and recovery](../docs/handbook/DEVELOPMENT.md). `0002_silly_franklin_storm.sql` preserves shared-battle co-op; `0003_nervous_swarm.sql` adds the independent squad climb table. Then start the built Worker and run the versioned HTTP smoke:

```sh
npm start
node --experimental-strip-types tests/http-v18-smoke.mjs http://127.0.0.1:8787
node --experimental-strip-types tests/http-tower-v23-smoke.mjs http://127.0.0.1:8787
```

Do not share local persistence between simultaneous development and built Worker servers. Local and hosted databases are separate. Campaign 20 needs no database migration. Preserve `.openai/hosting.json` and the Sites integration.

## Source map

- `lib/story-v20.ts`, `campaign-profile-v20.ts`, `campaign-encounters-v20.ts`, `campaign-storage-v20.ts`: ordered travel, creation, progression, migration and rewards.
- `lib/campaign-creatures-v20.ts`, `creature-spells-v20.ts`, `spells-v20.ts`, `tactics-v20.ts`: combat creature kits, positional bonds and simultaneous campaign combat.
- `app/components/CampaignGameV20.tsx`, `CampaignWorkshopV20.tsx`, `CampaignReviewV20.tsx`: campaign planning, enemy inspection and preparation.
- `lib/tactics-v18.ts`, `skirmish-rooms-v18.ts`, `app/api/skirmishes-v18/`: versioned Arena rules and room persistence.
- `lib/arena-v17.ts`, `endgame-v18.ts`: seeded geography and the closing frontier.
- `lib/spells-v16.ts`, `combinations-v16.ts`: spell footprints, affinity scaling and all elemental mixtures.
- `app/components/PixelBattlefieldV16.tsx`: shared presentation adapter only; campaign and multiplayer states always use their own resolvers.
- `app/components/CombatCreatureV19.tsx`, `CreatureBodyV19.tsx`: grounded creature sprites and action poses.
- `public/pixel/manifest.json`: provenance of the original character atlases.

Automated tests establish specific correctness properties. Bot battles expose pacing and matchup problems; they do not establish human difficulty or enjoyment. Browser viewport checks do not substitute for physical-phone testing. Publication and public endpoint verification are separate release evidence.
