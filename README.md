# HEX Tactics

[Play solo](https://hex.onetruepath.chatgpt.site/tower) · [Play with friends](https://hex.onetruepath.chatgpt.site/tower?play=friends) · [Windows setup](desktop/README.md) · [Run locally](#run-locally)

**Defeat the enemy team and climb nine floors.** Everyone moves at once, then everyone casts at once. Aim where your target will land. An incoming fireball can become cover if you meet it with water.

[First turn](#your-first-turn) · [Elements](#change-the-ground) · [Co-op](#climb-with-friends) · [Champions](#pick-a-champion) · [Spells](#build-a-spellbook) · [Rewards](#choose-your-prize) · [Modes](#play-another-way)

| Illustrated field guide | What you can compare |
| --- | --- |
| [32 champions](docs/field-guide/champions.md) | Portraits, 22 races, eight provinces, sizes, affinities, opening spells and signatures |
| [173 spells](docs/field-guide/spells.md) | Shapes, reach, AP, Flux, cooldown, friendly fire, power by distance and status duration |
| [Six elements and 57 combinations](docs/field-guide/fields.md) | Every recipe, a play and a counter, plus all [12 statuses](docs/field-guide/fields.md#statuses) |
| [93 creatures](docs/field-guide/companions.md) | Three strength classes, six roles, move sets, teaching spells and bond partners |
| [Equipment and supplies](docs/field-guide/supplies.md) | Four Tower charms, six scrolls, recovery, trades and 16 separate Moontrail charms |

## Your first turn

Choose **Oh Tipi** in Tower. In the first battle, find the enemy’s red mark and check whether they will move. The opening floors show their plans for free.

| 1 · Move | 2 · Aim | 3 · Play |
| --- | --- | --- |
| Teal dots mark reachable landings. Pick one or stay put. | Gold diamonds mark legal aim points from your landing. Stripes show who gets hit. | Select a target, then **End turn**. **Edit** reopens aim. Choose **Guard** to skip an attack. |

![A projected step changes the starting point of Oh Tipi’s Water Jet. Teal shows available moves.](docs/guide/turn.webp)

**Read the colour.** A deeper fill means more time left. A burst leaves a field for **3 turns** at its centre, **2** on the next ring and **1** farther out. Hover for an exact count. Shots that collide use their meeting hex as the centre. Single-use reactions disappear on impact.

**Read a spell at a glance.** Oh Tipi’s opening Water Jet shows **1–4 dmg · Wet**, **2 AP**, **1 Flux**. It reaches five hexes. The edge deals 1, the inner ring 3 and the centre 4 before protection. A centre hit inflicts Wet for 3 turns. Wet puts out Burn. Anyone caught can take damage, including your own team.

| Resource | What you spend | What comes back |
| --- | --- | --- |
| **AP** | Move 1–2 · cast 2–3 · Strike 1 · scout 1–2 · Guard 0 | A fixed amount per fighter each exchange. Save unused points up to your cap. |
| **Flux** | The energy cost shown beside a spell | +2 each round. Guard and ordinary springs each add 1. |
| **HP** | Wounds carry into the next room. | Victory restores 1 to every fighter, bringing a fallen ally back at 1 HP. |

**Strike** hits an adjacent target for 2 with a 5% chance of +1. It bypasses cover and Steam. **Guard** blocks 1 damage, resists one point of forced movement and restores extra Flux. Guard is useful even with a full spellbook.

**Reading the board.** Ranges follow the top of each hex. On a slope, the ledge between two reachable tiles stays visible. A shield marks your fighter, a blue banner marks an ally and a red diamond marks a rival. Check the HP number underneath. Hover a rival to inspect their maximum movement and attack reach. Red warnings show danger. Scout to learn which option the rival actually picked.

### When the turn plays

1. **Move** · Both teams travel. A blocked landing can put a cast out of reach.
2. **Cast** · Shots leave together. Select a caster in the turn strip to follow their route. Pause or advance one phase at a time.
3. **Effects** · Shots meet or land, fields change, protection applies and fighters can be pushed. The final landing matters.
4. **Review** · Select a fighter to see who hit them, which spell contributed, what was blocked and how HP changed. Replay or plan again.

In full Tower battles only the **two strongest hostile spell hits** per fighter deal direct damage each round. An **Effects only** cast can still push, apply a status or change a field. Redirecting it to a second rival may be worth more.

## Change the ground

![Water Jet meets Ember in flight. The star marks the collision and the white contour marks the Steam forecast.](docs/guide/intercept.webp)

| 1 · Both spells travel | 2 · The shots stop | 3 · The field stays |
| --- | --- | --- |
| ![Water Jet and Ember travel toward one another](docs/guide/flight.webp) | ![A cloud of Steam rises at the collision](docs/guide/steam.webp) | ![Steam covers seven hexes, with no direct hits](docs/guide/after.webp) |

**Intercept in flight** to stop both shots. Each caster still pays. **Aim at the same hex** to let both shots land and combine there. Overlapping rims also mix. A field normally lasts through this exchange and the next unless changed or refreshed.

| Flight | School | What the ground does | A useful play |
| --- | --- | --- | --- |
| ![Fireball](docs/guide/fire.gif) | **Fire → Lightning** | Embers hurt the final occupant for 1. | Make the safe landing dangerous. Use Lightning Lance on someone already Wet. |
| ![Water sphere](docs/guide/water.gif) | **Water → Ice** | Flood costs 2 effort on entry or exit and applies Wet. | Slow a crossing, then freeze it to make a sliding lane. |
| ![Rock](docs/guide/earth.gif) | **Earth → Metal** | Rough ground costs 2 effort on entry or exit. | Delay a flanker or raise a barrier across a firing line. |
| ![Wind spiral](docs/guide/air.gif) | **Air → Storm** | A current gives +1 movement effort from that tile. | Push someone out of cover or set up a longer move next turn. |
| ![Sun lance](docs/guide/light.gif) | **Light → Radiance** | Clarity stops new control effects. | Keep an ally mobile when a rival threatens Rooted. |
| ![Dark orb](docs/guide/dark.gif) | **Dark → Void** | Wither reduces healing. | Deny recovery before committing a second attack. |

### Build a field, then change it again

| Ingredients | Result | Make use of it | Counter it |
| --- | --- | --- | --- |
| Fire + Water | **Steam** | Block sight through a passage and halve spell damage inside. | Aim at the cloud’s edge, enter it or Strike. |
| Steam + Earth | **Hot Spring** | Replace the sight block with slow terrain, 1 cover and 1 healing. | Pull the occupant off the spring. |
| Fire + Earth | **Magma** | Melt a wall and punish the crossing. | Move before impact or push the caster back. |
| Water + Earth | **Quagmire** | Slow a target, apply Wet and stop pushes. | Fight from range or add Fire. |
| Water + Air | **Hailcurrent** | Slide down a lane and chill pursuers. | Use the same ice to escape. |
| Fire + Air | **Arcstorm** | Punish grouped rivals and drain Flux. | Leave a gap between allies. |
| Light + Dark | **Penumbra** | Gain 1 AP and strengthen springs. | Displace the occupant before the end of the turn. |
| Fire + Water + Air + Dark | **Black Squall** | Wither a rival and punish displacement. | Stay put and cleanse. |
| All six | **Worldseed** | Halve spell damage, cleanse and gain 1 Flux for one resolution. | Strike now or wait for it to clear. |

The order of ingredients does not matter. The final mixture replaces the earlier field. An ordinary water tile and natural Earth can supply ingredients for free. [Browse all 15 pairs, 20 triples, 15 four-element, six five-element and one six-element field.](docs/field-guide/fields.md#pairs)

<details>
<summary><strong>Terrain, status timing and surviving a long fight</strong></summary>

- **Height and sight** · Ridges and walls can block sight. Downhill shots gain one hex of reach. Forest absorbs 1 spell damage. Forest and field cover use the stronger value.
- **Movement** · Normally you have 4 effort. Follow an ice slide straight to its last open hex. Push and pull combine for up to two steps before any slide. Hitting a wall can cause damage and Concussed.
- **Damage** · Wet prevents Burn. Ward absorbs ordinary damage. Piercing bypasses cover and Ward but still faces Guard and halving.
- **Control** · Blind cuts reach, Chilled cuts movement, Rooted stops movement and Concussed adds 1 Flux to your next spell. Clarity prevents new control. Resolve protects against immediate repetition.
- **Timing** · Fresh Ward and Anchored start next round. Haste adds 1 movement effort. Wither weakens healing. From rounds 6 and 9 healing drops by 1 and 2 respectively. Safe ground eventually shrinks.

[All statuses and durations](docs/field-guide/fields.md#statuses)

</details>

## Climb with friends

**Choose a door → fight → take a personal prize → regroup**. Repeat to floor nine. Reuse a seed to replay a route. The number of players entering a room changes neither its enemies nor its prizes.

![Seven friends have chosen A. Select A and press Join to fight with them.](docs/guide/paths.webp)

| Decision | How it works |
| --- | --- |
| **Invite** | [Create a private lobby](https://hex.onetruepath.chatgpt.site/tower?play=friends). Share the invite link. Two to eight players each choose a champion and fight together on floor one. |
| **Scout a door** | From floor two each living champion can uncover one shared clue per floor. Check a friend’s discovery before spending your own scout. |
| **Join** | Pick the same door. Watch teammates’ draft routes, targets and expected collisions update live. A changed order can break a combo. Check the shared preview before locking. |
| **Split** | Resolve rooms independently and watch other teams while waiting. Everyone advances together after rewards. Clearing different rooms earns two clues on the next floor’s first combat scout. |
| **Regroup** | Reuniting reveals one enemy’s opening plan free. Offer trades after a shared clear or before the first lock in a shared room. The other player accepts. |

**Combat scouting uses AP.** Spend 1 to learn an enemy’s movement, spell or target. A teammate can finish the report for 1 more. Pay 2 yourself to reveal everything. Hover a suggested response to preview it. Selecting it drafts an order you can still change.

**Try this with two players.** One friend checks where the enemy will stand. The other completes the report. If Ember threatens your back line, cross it with Water Jet. If you both have a clean shot on the same enemy, compare the cost of halving spell damage with Steam against using a different pair.

## Pick a champion

![Oh Tipi on the selection screen with size, stamina, affinities and the Water Jet preview](docs/guide/hero.webp)

Each champion starts with **8 HP, 6 Flux and five affinity points** spread across two or three schools. Everyone occupies one hex. Race gives a character a homeland and history. **Size** determines stamina. **Affinity** determines spell access and strength.

| Size | AP cap | Recovery | Effort for 1 AP | When it pays off |
| --- | ---: | ---: | ---: | --- |
| Small | 5 | +4 | 2 | Repeated scouting and short repositioning |
| Medium | 6 | +3 | 3 | Crossing a wider gap while saving AP for a spell |
| Large | 7 | +3 | 2 | Banking AP for an expensive opening turn |

Three flat steps cost a medium champion 1 AP and a small or large champion 2 AP. Each still needs enough movement effort.

### Eight starting ideas

| Champion | Race · size | First two spells | What to try |
| --- | --- | --- | --- |
| <img src="docs/field-guide/portraits/oh_tipi.png" width="72" alt=""> <br>[Oh Tipi](docs/field-guide/champions.md#oh-tipi) | Seakin · Medium | Water Jet → Ember | Flood a crossing, then turn it into Steam before a rival shoots through it. |
| <img src="docs/field-guide/portraits/steezo.png" width="72" alt=""> <br>[Steezo](docs/field-guide/champions.md#steezo) | Goblin · Small | Ember → Clear Sight | Burn a clustered group. Protect a teammate against control on the return turn. |
| <img src="docs/field-guide/portraits/grace_reava.png" width="72" alt=""> <br>[Grace Riva](docs/field-guide/champions.md#grace-riva) | Sylph · Small | Gust → Cleansing Tide | Knock someone into a wall. Save the cleanse for an ally who needs to move. |
| <img src="docs/field-guide/portraits/treevor_mason.png" width="72" alt=""> <br>[Treevor the Mason](docs/field-guide/champions.md#treevor-the-mason) | Treefolk · Large | Stone → Gust | Lay rough terrain behind a target, then push them into it. |
| <img src="docs/field-guide/portraits/red_baron.png" width="72" alt=""> <br>[The Red Baron](docs/field-guide/champions.md#the-red-baron) | Undead · Large | Ember → Water Jet | Set a lane on fire and close it with Steam. Last Redoubt gives him a way to hold it. |
| <img src="docs/field-guide/portraits/s_wayne.png" width="72" alt=""> <br>[S. Wayne](docs/field-guide/champions.md#s-wayne) | Hobbit · Small | Wither Bolt → Clear Sight | Reduce healing and make Penumbra. Stand there to gain AP. |
| <img src="docs/field-guide/portraits/crokeh_taas.png" width="72" alt=""> <br>[Crokeh Taas](docs/field-guide/champions.md#crokeh-taas) | Frogfolk · Small | Radiant Bolt → Ember | Catch a wounded ally and a rival in a single Radiant Bolt. |
| <img src="docs/field-guide/portraits/anh_kaah.png" width="72" alt=""> <br>[Muun Sheyn](docs/field-guide/champions.md#muun-sheyn) | Sylph · Small | Stone → Radiant Bolt | Protect a group with Moonveil while damaging the rivals among them. |

[Explore the full roster by province](docs/field-guide/champions.md#how-to-read-the-roster). Each entry includes its five starting points, four equipped spells, first possible field and signature.

## Build a spellbook

The first slot opens on floor one and the second on floor two. Recruit after the second victory. From floor three, build around **four different equipped spells and one signature**. You still cast once per exchange. A scroll uses that cast.

![Eight spell footprints comparing bursts, lines, rings and other shapes](docs/field-guide/footprints.svg)

| Affinity rank | Benefit for eligible spells |
| --- | --- |
| 1 | Access the first rank of a school. Learning and equipping are separate. |
| 2 | +1 reach on ranged spells. Ordinary and creature spells cost 1 less Flux, with a minimum of 1. |
| 3 | Improve one effect in priority order, starting with damage, then healing, Ward, Flux restored or stolen. A creator can use their signature. |
| 4 | Extend eligible marks and beneficial statuses up to their caps. |
| 5 | Gain another hex of reach. A learned signature from another champion can go in a regular slot. |
| 6 | Improve the first eligible effect again. |

**Creator advantage.** A signature needs rank 3 and costs 3 Flux for its creator. A different champion needs rank 5 and 5 Flux. Muun Sheyn’s Moonveil and Crokeh Taas’s Firefly Flash remain personal. Learn techniques by defeating their teachers, taking spell rewards and recruiting. Creatures keep their native kits.

**A useful four-slot kit** has a reliable opener, a way to move someone, protection and a spell that changes your own ground. Oh Tipi starts with Water Jet, Ember, Undertow and Cleansing Tide. Pull a rival into a flooded lane with Undertow or save the action for a cleanse. [Compare all spell numbers and targeting rules.](docs/field-guide/spells.md)

## Choose your prize

At a reward, check the **recipient** first. A fragile caster might benefit more from surviving the next opening than from a new spell. Recruit and camp rooms can replace a fight, changing what is offered.

| Choice | When to take it |
| --- | --- |
| **Rest** | A fighter came back with 1 HP and the next door could be dangerous. |
| **Train** | A rank adds needed reach, discounts a regular cast or unlocks a technique. |
| **Learn** | A new shape or ingredient fills a gap in your team. Check rank before equipping. |
| **Recruit** | Add another angle of attack or activate a companion bond. Each player can field three fighters. |
| **Charm** | On combat or elite floors 4 and 7, pick an opening benefit that returns every fight. |
| **Scroll** | On combat or elite floors 5 and 8, take a single cast for 1 AP and zero Flux regardless of affinity. |

### Equipment

Each fighter can carry **one charm and one scroll**. River stone gives Ward 2, Swallow pin gives Haste, Clear lens gives Clarity and Iron knot gives Anchored. These benefits last for the first two exchanges.

Scrolls offer **Immolate, Frostbite, Bulwark, Gale, Mend** or **Essence Theft**. A failed cast keeps the scroll. A shot intercepted after release spends it. Move supplies between party members between rooms. Choosing a replacement at a reward overwrites the old item. [Compare exact effects and trade rules.](docs/field-guide/supplies.md)

### Companion bonds

| Class | HP · Flux | Spells | Stamina |
| --- | --- | ---: | --- |
| Lesser | 4 · 4 | 2 | 5 AP, +4 per round |
| Standard | 6 · 5 | 3 | 6 AP, +3 per round |
| Greater | 8 · 6 | 4 | 7 AP, +3 per round |

**Cinder + Puddle** is a useful first bond. Cinder needs a Water partner and Puddle needs Fire. An ally ending within two hexes of both can get **1 Flux and 1 HP**. A push can separate the pair. Champions receive benefits but only another living creature supplies a partner element.

[Find companions by strength, role, lineage, move set and perk.](docs/field-guide/companions.md)

## Play another way

| Mode | Best for |
| --- | --- |
| [Tower](https://hex.onetruepath.chatgpt.site/tower) | Solo or [2–8 players](https://hex.onetruepath.chatgpt.site/tower?play=friends). Learn by playing and build a new party each climb. |
| [Story](https://hex.onetruepath.chatgpt.site/story) | Lasting character progression and encounters with teachers |
| [Practice](https://hex.onetruepath.chatgpt.site/practice) | Four short positioning puzzles |
| [Duel](https://hex.onetruepath.chatgpt.site/fight) | Quick pair battles against the computer or a friend |
| [Arena](https://hex.onetruepath.chatgpt.site/skirmish) | Private matches for 2–6 people, with party building and team options |
| [Home](https://hex.onetruepath.chatgpt.site/) → More modes → Moontrail | A five-fight expedition with a separate set of [route charms](docs/field-guide/supplies.md#moontrail-charms) |

The numbers above describe current Tower battles. Other modes and older saves have their own rules.

**Wheel** zooms · **drag** pans · **View** fits the battlefield · **Ctrl + Z** undoes a draft edit. Open **Guide** for effects and counters. Resume from the same browser or Windows profile. [Back up or transfer a save](https://hex.onetruepath.chatgpt.site/saves). Keep exported files private because they can include access to matches.

## Run locally

Use Node 24 from the repository root. Start with a fresh local database. Use `npm.cmd` in PowerShell if needed.

```sh
npm run install:ci
npm run db:local
npm run dev -- --hostname 127.0.0.1
```

Open [localhost on port 5173](http://127.0.0.1:5173). To exercise a private room locally, use separate browser profiles. The Windows build uses WebView2, stores saves separately and supports offline solo Tower.

<details>
<summary><strong>Development checks, artwork and complete test climbs</strong></summary>

```sh
npm run typecheck
npm test
npm run docs:check
node --experimental-strip-types scripts/field-guide.mjs --check
npm run build
npm run assets:check
```

Run deterministic climbs in process, then verify private seats against the running local server.

```sh
node --experimental-strip-types scripts/tower-expeditions.mjs 1,2,4,6,8 party FIRE
node --experimental-strip-types scripts/tower-expeditions.mjs 2,4,6,8 split FIRE
node --experimental-strip-types tests/http-tower-steps.mjs 5173 2 full
node --experimental-strip-types tests/http-tower-steps.mjs 5173 4 split
```

The first scripts use public board information to choose orders. A defeat is a possible result. The HTTP checks exercise the actual room service. Use local databases for routine checks.

- **Character art** · [Source stencils](scripts/folio-stencils.mjs) keep gaps between weapons and bodies transparent. [Portraits](scripts/showcase.mjs) use 200 × 200 cells for idle and casting. [Roster sprites](scripts/folio-actors.mjs) and [six combat directions](scripts/turns.mjs) use 100 × 100 cells. Each row has 16 frames. Rebuild with `node --experimental-strip-types scripts/showcase.mjs`, then run the same command for `folio-actors.mjs` and `turns.mjs`. Append `--check` to verify a sheet against the source art.
- [Generate reference tables](scripts/field-guide.mjs) from the current catalogues with `node --experimental-strip-types scripts/field-guide.mjs`.
- [Rebuild the magic sheet](scripts/paint-magic.mjs) and the six flight examples with `node --experimental-strip-types scripts/paint-magic.mjs`. Its three banks contain flight, impact and lingering field frames.
- [Tower resolver](lib/tactics-v22.ts) · [Room service](lib/tower-rooms-v23.ts) · [Player progression](lib/tower-v23.ts) · [Character timing](lib/actor-clock.ts) · [Desktop](desktop/README.md)
- [Developer handbook](docs/handbook/README.md) · [Database and builds](docs/handbook/DEVELOPMENT.md) · [Earlier systems and mode notes](docs/earlier-rules.md)

</details>
