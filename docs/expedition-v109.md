# Champion builds and combat silhouettes

[Choose a champion](../README.md#first-climb) · [All champions and abilities](expedition-reference.md) · [Results by starter](expedition-v109.csv) · [SpriteGen](spritegen.md)

## Three ways to start

Each row on **All 39** has 13 champions and 141 starting HP in total. Every element appears 13 times across the roster and leads six or seven builds. The first element supplies the opener and signature. Each pair and each trio on the roster is unique. The first floor gives one spell and the second gives three. An equipped weapon can supply a missing element.

| Affinities | Natural spell spread | Default clears | Controlled clears |
| --- | --- | ---: | ---: |
| 1 | Three forms of the same element | 207 / 234 | 123 / 156 |
| 2 | Two forms of each element | 210 / 234 | 125 / 156 |
| 3 | Two forms of one element and one each of the others | 212 / 234 | 117 / 156 |

The same pilot took every starter down the middle. Defaults use the recommended sign and an ordinary draft, with the free Owl report when available. The controlled comparison uses Comet, Haara and a fixed reward sequence. It includes a test-only duplicate reserve when Haara leads. That isolates the starter from the draft. The last six seeds only appear in the default sample.

Clears by starter in the default sample ranged from 14 to 18. A small difference between rows can hide larger differences between specific starters, signs and routes. These are deterministic pilot trials. They cannot establish human win rates.

## Group play

In 84 climbs on FIRE and MOSS, parties of two through eight cleared 71 times. Juul, Oh Tipi and Mifu led the same party templates on both an early split and a Free climb. The rows cleared 23, 24 and 24 times respectively out of 28.

For TIDE, each of the 39 champions led the same party template. Two players cleared 32 times on the early route. With eight, 12 cleared and all 27 losses occurred on floor six. With the same eight seats, scouting the side rooms and following the resulting route suggestions cleared 39 times. The policy changes both scouting and assignments. This comparison shows the risk of a blind three-way split on this floor. It does not isolate a single spell or guarantee a win on another seed. The room layout, enemy strength and loot remain independent of party size.

## Combat scale

| Size | Champions | Painted height in combat at base scale |
| --- | ---: | ---: |
| Small | 15 | 49–57 px |
| Medium | 12 | 61–69 px |
| Large | 12 | 73–81 px |

Heights use the solid outline across every idle frame and facing. Shadows follow stance width. All sizes occupy one hex. The movement tests cover 39 champions × 6 directions × 5 actions × 16 frames, including weapon grip alignment.

## Repeat the trials

Run from the repository root with Node 22.13 or newer. The shell example passes all champion IDs as one comma-separated argument for the TIDE comparisons.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,SALT,MINT,FOX,EMBER,VALE,DAWN,LAGOON,ROOT,DAISY,PLUME,SPORE,COLD 1 mixed draft '*' 111111111 steezo default --read
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE,SALT,MINT,FOX,EMBER,VALE,DAWN 1 mixed fixed '*' 111111111 steezo comet
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS 2,3,4,5,6,7,8 early,free juul_i_yaina,oh_tipi,fimu_yashiha default --read
ids=$(node --experimental-strip-types --input-type=module -e "import {heroes} from './lib/forge/content.ts'; console.log(Object.keys(heroes).join(','))")
node --experimental-strip-types scripts/forge-parties.mjs TIDE 2,8 early "$ids" default --read
node --experimental-strip-types scripts/forge-parties.mjs TIDE 8 scouted "$ids" default --read
```
