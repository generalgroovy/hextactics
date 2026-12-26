# HEX Tactics

[Play solo](https://hex.onetruepath.chatgpt.site/tower) · [Play with friends](https://hex.onetruepath.chatgpt.site/tower?play=friends) · [Windows setup](desktop/README.md)

**Defeat the enemy team.** Everyone moves together, then casts together. Aim where your target will be. An incoming fireball can become cover if you meet it with water.

## 1 · Plan a turn

| Move | Aim | Play |
| --- | --- | --- |
| Pick a **teal** hex or stay put. | Pick a spell and a **gold** target. Red marks danger. | Check who gets hit. Undo, adjust or commit. |

![Oh Tipi can step onto the marked teal hex before firing Water Jet. The left column shows the cost and spell effect.](docs/guide/turn.webp)

**Water Jet · 1–4 dmg · Wet** means 1 damage at the edge, up to 4 in the centre, plus Wet. Check the target preview for the effect of cover and other plans.

| Resource | Use | Recovery |
| --- | --- | --- |
| AP | Move 1–2 · cast 2–3 · Strike 1 · Guard 0 · scout 1–2 | Per fighter, shown beside the AP bar |
| Flux | Spell cost shown beside the action | +2 per round. Guard and springs each add 1. |
| HP | Health carries between rooms. | Victory restores 1 to each fighter, including fallen allies. |

**Strike** deals 2 damage up close with a 5% chance of +1. **Guard** blocks 1 damage. Enemy plans are visible for two floors. Later, **scout** movement, spell or target for 1 AP. A friend can finish the report for 1 AP. Pay 2 AP to see everything yourself.

## 2 · Make spells meet

**Intercept** a shot midair to stop both spells and react at the crossing. **Overlap** their landing areas to let both hit and mix with the ground.

![Water Jet intercepts Ember. The star shows where the shots meet and the white contour marks Steam.](docs/guide/intercept.webp)

| Ingredients | Result | Tactical use |
| --- | --- | --- |
| Fire + Water | Steam | Block sight through the cloud and halve spell damage. |
| Water + Earth | Quagmire | Slow a crossing and stop pushes. |
| Quagmire + Fire | Hot Spring | Turn a choke point into cover and healing. |
| Water + Air | Hailcurrent | Slide across ice and chill pursuers. |
| Light + Dark | Penumbra | Gain 1 AP and strengthen springs. |

After the opening fights, only the **two strongest enemy spell hits** per fighter deal direct damage each round. **Effects only** casts still push, apply statuses or change terrain.

<details>
<summary><strong>Terrain and status quick reference</strong></summary>

- Ridges and walls block sight. Height adds 1 downhill reach. Forest absorbs 1 spell damage. Flood slows travel. Ice slides you to the far edge. Long fights shrink safe ground and weaken healing.
- Wet clears Burn. Blind cuts range. Concussed adds 1 Flux to next round’s spell cost. Rooted prevents movement. Ward absorbs damage. Wither reduces healing.
- Open **Guide** in game for six elements, 57 mixtures, spells and statuses.

</details>

## 3 · Climb nine floors

**Choose a door → clear the room → pick a personal prize → regroup**. Replay a route with its seed. Room difficulty and prizes stay fixed at every party size.

![Four available paths on the valley map. Seven friends have chosen A. Select A and press Join to fight with them.](docs/guide/paths.webp)

| Co-op · 2–8 players | What changes |
| --- | --- |
| Share a private invite link | Start together with one champion each. Pick the same door to see each other’s plans live. |
| Scout from floor two | Each living champion reveals one shared room clue per floor. |
| Split up | Watch other fights while waiting. Everyone advances together. Clear different rooms to earn two clues on the first combat scout next floor. |
| Reunite | Reveal one enemy’s opening plan free. Trade before the first lock or after clearing the same room. |

## 4 · Build your party

- Start with one spell. Learn a second on floor two. Recruit after the second victory. Open the spellbook on floor three.
- Defeated enemies teach their spell. Train affinity to unlock stronger techniques. Equip four plus a signature. The creator needs 2 less affinity and pays 2 less Flux.
- Field up to three fighters. Group compatible creatures for bond perks. Charms give opening bonuses. Scrolls bypass affinity for one cast at 1 AP and zero Flux.

## 5 · Controls and more modes

**Wheel** zooms · **drag** pans · **View** fits the field · **Ctrl + Z** undoes an edit. Return to the same browser or Windows profile to resume. Back up progress in [Saves](https://hex.onetruepath.chatgpt.site/saves).

[Practice](https://hex.onetruepath.chatgpt.site/practice) for four puzzles · [Story](https://hex.onetruepath.chatgpt.site/story) for lasting progression · [Duel](https://hex.onetruepath.chatgpt.site/fight) for a quick match · [Arena](https://hex.onetruepath.chatgpt.site/skirmish) for 2–6 players · **More modes → Moontrail** for a five-fight expedition. Rules vary by mode.

<details>
<summary><strong>Run locally and explore the code</strong></summary>

Use Node 24. Start in the repository root.

```sh
npm run install:ci
npm run db:local
npm run dev -- --hostname 127.0.0.1
```

Open [localhost on port 5173](http://127.0.0.1:5173). Use `npm.cmd` in PowerShell if needed. Check changes with `npm run typecheck`, `npm test` and `npm run docs:check`. Verify the production build with `npm run build` and `npm run assets:check`.

[Developer handbook](docs/handbook/README.md) · [Database and build setup](docs/handbook/DEVELOPMENT.md) · [Tower resolver](lib/tactics-v22.ts) · [Co-op rooms](lib/tower-rooms-v23.ts) · [Desktop](desktop/README.md) · [Earlier systems and mode notes](docs/earlier-rules.md)
</details>
