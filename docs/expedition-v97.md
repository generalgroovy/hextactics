# Expedition 97 · Following the fight

The selected champion stands on their affinity hex. Match the little blue numbers under allied fighters to the portraits on the left. Point at a fighter or focus their portrait to trace their plan. A dashed line is a step. A solid line is a shot. The area flashes under the fighters at impact. A fading surface and its edge marks show how much longer it lasts.

![Eight allies planning a relay across a bridge](expedition/relay.png)

## What changes under the hood

- The opening poses come from the same directional art as the fight. A [worker](../public/pixel/field/decode.js) trims empty space off each frame and returns the pixels. When workers are unavailable the browser can still draw the original sheets.
- At the fork the game prepares the chosen island in small batches. Only artwork is reused. Combat, scouting, saved runs and balance rules stay the same.
- [Spell art](../app/forge/spell-pixels.ts) follows the actual flight clock and turn points. When footprints overlap, a hex plays one outer ripple. Each centre and collision still plays its own effect.
- After changing the sheets run `node scripts/field-cells.mjs`, then `node --experimental-strip-types --test tests/forge-field.test.ts`.

## Repeating the checks

Use a separate Windows test build. Run `node desktop/bundle.mjs <check-directory> --forge-board` after building that directory with [Build.ps1](../desktop/Build.ps1), then run its executable with `--check camera`. Add `--cold` to the bundle command to skip preparation at the fork. Use `--forge-check` for the campaign screens and narrow-window checks. These entries are fixtures. Rebuild normally before distribution.

One isolated 1366 × 768 WebView2 run on Windows recorded these frame intervals. The title, map and first entry sample animation frames. The movement, camera and volley checks sample actual ground draws. The fixture uses eight allied orders, three enemy orders and six casts. Captures are outside the measured sequences.

| Sequence | Median | Longest frame |
| --- | ---: | ---: |
| Title | 18.5 ms | 143.8 ms |
| Room selection | 16.7 ms | 40.8 ms |
| First eight-player entry | 16.7 ms | 292.9 ms |
| Wheel zoom | 16.7 ms | 21.6 ms |
| Eight-player turn | 16.7 ms | 17.2 ms |
| Solo movement and resolution | 16.7 ms | 16.9 ms |
| Later prepared room | 16.6 ms | 18.1 ms |
| Steam interception replay | 16.7 ms | 33.6 ms |

A fresh Windows profile can still hitch when its first full battlefield appears. Hardware, display size and background activity affect these numbers. The fixture exercises the renderer locally and does not measure internet latency or eight independent clients.
