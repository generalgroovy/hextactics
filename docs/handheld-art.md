# HEX Tactics · character art and Tower interface

## Playing

Open `/tower` for solo play or `/tower?play=friends` for a private climb. Friends can change their proposed pair before joining with the invite link. Select a portrait for a preset, or select either figure on the overlook to edit that party slot. Select the corresponding pencil to reach the same editor by keyboard.

Hover or focus a spell to see its cost, reach, area and up to two different reactions with the other character's equipped spells. Water Jet with Cinder Pounce is a good starting example. Steam halves incoming spell damage. These are possible mixes on neutral ground. The live preview accounts for the current paths, fields, interception and other orders. An enemy can still move or cast.

Choose a path on the map or use the arrow keys on its room buttons. Doors and future nodes show only the path and party destinations until scouted. A living champion can make one discovery per floor. Friends see named reports from the same floor through the normal room update, polled every 500 ms while the map is open in the foreground. Exact matches contribute to your preview. A different party's encounter is identified separately. A scouted room shows combined enemy counts. A simultaneous stale scout request returns SCOUT_UPDATED without charging the champion. Rooms may be entered blind. Tuition still costs the first fighter 2 HP and requires at least 3 HP. The fog controls presentation, and the map is still reproducible from its seed. Choosing a friend's route joins their battle. During that battle the player strip switches perspectives. Open Team plan and choose an order to trace its path. Trade opens before anyone locks orders, subject to the room's existing exchange rules.

In Moontrail the two roads at each stop stay hidden until scouted. Each character has one scout. In two-player runs both heroes receive the same road preview, and choosing a path still uses the normal camp vote. The server resets discoveries on departure and restart.

For short keyword explanations, use `Term` outside other buttons and `data-tip` on existing controls. The single [hint surface](../app/components/GameHints.tsx) appears on hover or focus, stays within the window and closes on Escape. Keep the actual cost and consequence on the choice itself.

## The river and its eight regions

The old road follows the bells from Tideglass at the river mouth to the headwater at Moonkeep. [Province definitions](../lib/lands.ts) connect each playable race to one home, three landmarks and a short local history. Race labels, scouted districts and the terrain guide share this source. In the campaign the opposing champion sets the region. Moontrail follows the mill, forest, high or low roads and the keep.

New Tower save data carries `atlas: 1`. Its map identity includes the region and the existing terrain motif. A crossing passes through Tideglass or Reedmill, a courtyard through Embervault, Tuskfield or Vesper Hollow, and a grove through Mossbell, Cloudreach or Moonkeep. The route generator selects the region before considering party strength. All players in a room use the same region, even if a larger encounter changes the board radius. Regional flank features come in opposite pairs and leave deployment areas, roads and springs untouched. Connectivity runs after placement. Runs without the marker keep their old map identifiers and geometry.

Regenerate the 24 landscape sprites with `node scripts/provinces.mjs`, or compare the current files with `node scripts/provinces.mjs --check`. The transparent source plate uses eight groups of three in reading order. Walls, trees and spring markers have different silhouettes. Terrain hints, fields, action markers and actors keep their existing colours. Verify both renderers and run `node --experimental-strip-types --test tests/lands.test.ts`.

## Drawing an actor

Run these commands from the tactics directory with the project's Node version and installed Sharp dependency.

```sh
node --experimental-strip-types scripts/handheld-art.mjs
node --experimental-strip-types scripts/handheld-art.mjs --check
node --experimental-strip-types scripts/turns.mjs
node --experimental-strip-types scripts/turns.mjs --check
node --experimental-strip-types --test tests/six-directions.test.ts
node scripts/march.mjs
node scripts/sorcery.mjs
```

Run `node scripts/folio-world.mjs --check` for scenery alone. Pass `--check` to the map and spell builders to compare their work with the shipped sheets. Review the cast and the elemental effects at `/animation-review`.

The [art builder](../scripts/handheld-art.mjs) uses local files in [scripts/folio](../scripts/folio) and Sharp. It writes the actors to [public/pixel/pocket](../public/pixel/pocket) and the painted scenery to [public/pixel/folio](../public/pixel/folio). Keep the source plates in the build directory. The browser only needs the finished sprites.

| File | What to change |
| --- | --- |
| [Source masks](../scripts/folio-source.mjs) | Cut 14 champions out of the reference. Exclude captions, neighbouring figures and floating effects. |
| [Rig](../scripts/folio-rig.mjs) | Assign the 18 other champion illustrations and 13 companion families, set joint anchors and element colours, animate the poses. |
| [Performances](../scripts/performances.mjs) | Set the timing and weight of each champion's actions. |
| [Actors](../scripts/folio-actors.mjs) | Validate silhouettes, package the 125 sheets and compare pixels after palette compression. |
| [Combat rig](../scripts/turn-rig.mjs) | Joint positions, equipment, movement, contact and recovery for the independent [direction paintings](../scripts/folio/turns). |
| [Combat builder](../scripts/turns.mjs) | Write the [combat pages](../public/pixel/turns) from the six views and verify non-static frames. |
| [Setting](../scripts/folio-world.mjs) | Build the glade, paper, ground textures and individual prop sprites. |
| [Tower](../scripts/march.mjs) | Valley and room landmarks |
| [Spells](../scripts/sorcery.mjs) | Flight and impact sprites for all schools and steam |

The game keeps its existing races and elements. Wa Bidi, Oll’ I, Spai Si and Hesus Christo have different playable races from their namesakes on the reference sheet. Look for their art in `heroes.png`. Use a grounded stance, legible equipment, dark contours and small highlights. Review every portrait at party size and in a crowded battle.

Each pose occupies a 100 × 100 cell with a transparent perimeter. Keep the footing close to the 81.25% pivot. Combat pages are 1600 × 3000. Front-facing menu pages are 1600 × 1100 for champions and 1600 × 500 for creatures. Keep all readers on the same asset revision. Column 8 (the ninth of 16 frames) is the release beat used by the [actor clock](../lib/actor-clock.ts). Change anticipation and recovery around that beat.

| Sheet | Columns | Rows | Reader |
| --- | --- | --- | --- |
| Combat · champions and creatures | 16 | 30 | `ChampionFrames.tsx` and `turn-animation.ts` |
| Champion portraits | 16 | 11 | `ChampionFrames.tsx` and `champion-frames.css` |
| Creature portraits | 16 | 5 | `CombatCreatureV19.tsx` and `handheld.css` |
| Grove, ground and reactive scenery | 4 | 4 | `PixelBattlefieldV16.tsx` |

Combat animation uses six separate paintings per actor with no horizontal reflection. Each action occupies six rows in SE, E, NE, NW, W, SW order, in blocks for idle, movement, casting, hit and defeat. 32 champions have individual paintings. The 93 companions use 13 animal families with elemental tints, rank marks and timing. For the east-facing companion source see `scripts/folio/pets.png`. Front-facing roster menus retain their original portrait sheets. The legacy ground sheets use 64-pixel cells. Moontrail crops the prop sheet in CSS. The SVG renderer loads individual wild-N images to prevent atlas bleed. Preserve the frame numbers in the living-world and reactive-environment modules when changing terrain art.

[FolioArt](../app/components/FolioArt.tsx) shifts the painted figure towards open space and scales it down between neighbours. The marker, hit polygon and game position stay on the original hex. In Tower, check the same formation at focus and overview zoom. Look for an open half of the hex beside a neighbouring fighter before placing a health bar. Draw the route below the actors. An occupied spring shows its Flux gain in the terrain readout. A clear spring can show a callout on the board. The formation test in `tests/tower-battle-render-v23.test.ts` covers both diagonals and an actor behind the selected fighter.

The check regenerates each drawing in memory and compares decoded pixels and dimensions to disk. It also checks for empty frames, static action rows, clipped model details, duplicate neutral portraits and omitted champions. The previous high-resolution art remains in its original directories.

## Interface responsibilities

| Area | Source | Design constraint |
| --- | --- | --- |
| Paper, headings and controls | `folio.css`, `Moontrail.tsx` | Use ink on light paper, preserve contrast over terrain and keep action labels clear. |
| Party and room selection | `TowerTeamPickerV23`, `TowerKitPreviewV23`, `TowerRouteMap`, `TowerRoomPreviewV43` | Keep confirm actions visible and show extended rules on demand. |
| Pairing suggestions | `lib/tower-kit-links.ts` | Use actual field elements and the combination catalogue. Suppress duplicate mixtures and unchanged fields. |
| Illustrated setting | `TowerVista.tsx` | Paint at integer coordinates on resize. Keep the footing fixed. |
| Colours and responsive panels | `handheld.css`, `tower-dusk.css`, `tower-field.css` | Gold marks confirmation, mint denotes selection and movement, blue denotes Flux and coral marks risk. |
| Battle | `TowerBattleV23`, `PixelBattlefieldV16`, `planning-camera-v16` | Keep order inputs separate from map hit targets. Scale visible actors independently of navigation and collision geometry. |

## Regression checks

```sh
npm run typecheck
node --experimental-strip-types --test tests/folio.test.ts tests/tower-camera.test.ts tests/tower-kit-links.test.ts tests/tower-starters.test.ts tests/tower-interface-v23.test.ts tests/tower-room-preview-v43.test.ts tests/tower-battle-render-v23.test.ts
npm run build
npm run assets:check
npm run docs:check
```

With a local production preview on port 8792 and local database migrations applied, run `node --experimental-strip-types tests/http-tower-eight.mjs 8792`. This creates local test seats. The shared-room and split-room checks cover state synchronisation. Visually inspect the separate 6 + 2 case with ally plans, overlapping terrain, a scroll transfer and spectator switching. At 1366 × 768 and 790 × 444, check both ordinary and crowded encounters. At narrower widths the board stacks above orders. Verify the last teammate is reachable, the confirmation button stays visible and a focused spell does not cover its own cost.
