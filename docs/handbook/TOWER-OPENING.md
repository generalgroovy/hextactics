# Tower opening

The first two fights are real floors. Each player owns one champion. The player's first choices should establish what a turn costs, where shots land and when a friend can help. The remaining seven floors test whether those decisions transfer to enemies whose orders are hidden.

| Decision | What the player can see | What the implementation must preserve |
| --- | --- | --- |
| Pick one champion | Portrait, race and first attack | Keep the 32 starters available. No companion, gear or loadout form. |
| Move or hold | Teal landings, one footprint, enemy fire in red | A suggestion cannot choose an occupied tile, a teammate’s draft landing or a known incoming blast. |
| Cast or guard | Reach, target, impact, resulting health changes | Use the same resolver as combat. Guard remains available with no valid shot. |
| Dodge or intercept | The incoming line, collision point, field and lost hits | Offer a counter only if the two shots meet. Keep any unrelated incoming attacks visible. |
| Commit or revise | One editable order, then movement, casting and results | Co-op previews can change until all players lock. Replay leaves the state untouched. |
| Take a reward | Current and resulting values, or a new spell option | Calculate the effect using the spell profile and actual affinity threshold. |
| Choose a path | Unknown until a scout reveals a clue | A friend can read it before spending a scout. Same room means the same battle. Separate rooms advance together. |
| Add one ally | Health, spells, a possible combination, creature bond if present | Explain bond requirements. Owning a creature alone does not activate a bond. |
| Equip the team | Spellbook on floor three, party orders on four | Do not expose private rival plans. Charms last across fights. Scrolls replace a single cast. |

## Checks before publishing

- Run `npm run typecheck` and the production build. Exercise the built worker with `node --experimental-strip-types tests/http-tower-steps.mjs 8797` and again with a final `8` for the large room. Replace 8797 with the actual preview port.
- The guidance, Tower steps and camera tests cover legal suggestions, the seeded opening, separate seat ownership, the transition to normal play, profile changes and framing. For a manual reproduction choose Oh Tipi and seed `FIRE`. Move into range and hit Steezo. On round two compare dodging with staying and aiming Water Jet into Ember.
- Check keyboard focus, 1280 × 720 and 1440 × 900 layouts, reduced motion and muted play. Inspect the result after resizing. Preserve saved parties when checking older saves. Keep solo, shared, split and rejoined rooms in the test set.

## First-time player study

Give new players only the public link and the goal of clearing two floors. Let them invite a friend. Observe silently until they need assistance. Record the first hesitation, any misclick they cannot recover from, time to the first intentional shot, whether they can predict the second exchange, whether they can explain the prize they pick, and whether both players reach the same room intentionally. Ask what they want to try next. Repeat with a different group after addressing the earliest recurring failure.

Treat lost turns, lost saves, hidden choices and a preview that contradicts a committed attack as release blockers. Automated runs establish mechanical behavior. Only fresh players can demonstrate comprehension, enjoyment and a desire to play again.
