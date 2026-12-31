# Expedition 99 · Planning together

**Try Water Jet and Ember.** Host a party as Oh Tipi. Have a friend join as the Red Baron. Choose their portrait to see Steam. On the same path, have them aim Ember first. When a legal overlap is available, hover **Plan Steam** to inspect it. Select the button to draft Water Jet. You can still change your aim or undo.

![The selected teammate has a gold border. Each button compares one element from each player.](expedition/partners.png)

The ribbon identifies the effect and the teammate. Hover a different ally’s portrait to check their spell. The outline only covers hexes inside both splashes that actually receive that reaction. Unscouted rivals may still interrupt the plan. A teammate changing their mind updates the cue and leaves your own order intact.

![The Red Baron and Oh Tipi create cover around the top-left fighter.](expedition/team-steam.png)

## Two places on each hex

- A champion can still learn spells from three affinities. Each pairing uses exactly two different elements. The lobby shows the first floor on which both spells can be used.
- A projectile starts with its spell. A chosen echo takes the second place, followed in priority by a borrowed element and then a landing perk. An interception uses the projectiles’ own elements first.
- Natural Water or Light occupies one place on its tile. Fresh impacts beat residue and centres beat edges. Equal fresh impacts follow the order in the [field guide](expedition/elements-v99.png). A displaced element loses its timer. Earlier runs retain their own rules.

## Verification

The 35 × 35 lobby comparisons check both players’ learning schedules, duplicates and role reversal across all 15 pairs. The desktop scenarios exercise lobby picks, changing an ally’s draft, choosing a suggested cast, undoing it and inspecting the resulting board. The test screens above use controlled positions.

| Automated Tower sample | Completed trials | Cleared floor 9 |
| --- | ---: | ---: |
| Solo | 70 | 55 |
| Two players | 70 | 55 |
| Three to eight, late splits | 24 | 21 |
| Three to eight, Free climb together | 24 | 22 |
| Three to eight, voluntary splits | 24 | 18 |

These are pilot results for the pair rules during development. The first two groups used all 35 starters on FIRE and MOSS with default signs, the centre route and drafted rewards. The larger parties used Oh Tipi on FIRE, MOSS, INK and TIDE with Comet. The results describe those particular policies. Human play and other routes can differ.

## Loading

The Windows entry script and stylesheet now load Expedition separately from Classic. The opening bundle including its licence shrank from 2,825,545 to 749,248 bytes. The roster shares one sheet of still poses. The selected champion keeps the full animated sheet. Selection, path previews and battles can reuse the same art.

Compare the desktop timing checks with the same viewport and a fresh profile. Record the click to first draw separately from frame spacing after the click. Keep the roster, route and battle measurements separate. Cold startup can still have a long frame on this hardware.
