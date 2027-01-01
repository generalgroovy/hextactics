# SpriteGen · character art

![Three Seakin, the original and new Frogfolk, the other new heroes and the three spirits](expedition/spritegen.png)

## Visual rules

- Every Seakin has blue skin, ear fins and two walking legs. Three short toes share a low web on each foot. Keep the ankle under the shin and the toes close together. Oh Tipi has swept spines and a separate curled tail behind his legs. Dash Kins has dark brown hair and emerald armor. Ler Ahh has black hair, a ruby circlet and red armor. All three gain one hex of cast range while Wet.
- The [Seakin leg rig](../scripts/seakin-feet.mjs) keeps the shin, ankle and toes aligned in all six views. Read the contact pose first. A heel may lift in stride. A standing rear view should show the back of the heel. Check the tail separately.
- Crokeh Taas is small. Din Ihs is medium, with a low brow, small amber eyes, a water lily and a red scarf. Keep the two faces distinct at board size.
- Ohp Ah is clean-shaven with white eyebrows and a jade hat. Ohm Ah has silver hair buns, a violet mantle and no glasses. Mah Mah wears blue and gold. Their trailing hems move independently of their faces. Only the spirits use this floating hem.
- Use the shared [stature table](../lib/forge/appearance.ts). Target heights are 59, 66 and 73 pixels on the 100-pixel board cell. Feet meet the ground at y = 82 before inking. Portraits use the same proportions at twice the resolution. All sizes still occupy one hex.
- Keep visible, empty hands. An equipped weapon follows the wrist and must clear the face and health gauge. Use the actual painting for each direction. A flipped image will reverse the costume, lighting and grip.

## Build and verify

Run with the project's installed dependencies from the repository root.

```sh
npm run spritegen
npm run spritegen -- --check
```

For just the Seakin and spirit portraits, use `npm run spritegen -- oh_tipi dash_kins ler_ahh`. The [movement rig](../scripts/turn-rig.mjs) measures the painted sole after rotation, holding the planted foot at the ground line as the opposite heel lifts.

Add `--expedition` after the argument separator for the six newer champions and the three spirits. This still rebuilds or checks the shared roster, grips, portraits and first poses. Check mode compares decoded pixels and generated indexes without writing files.

1. The [cast index](../scripts/spritegen-cast.mjs) binds the game roster to the [original](../scripts/folio/unarmed) and [expedition](../scripts/folio/unarmed/expedition) plates by stable ID. A separate [Pah Ulusz sheet](../scripts/folio/unarmed/pah.png) preserves the old cell order. The transparent source art is checked in. Rebuilds need no image service.
2. The [front rig](../scripts/folio-rig.mjs) renders both portrait sizes, small poses and 16 idle frames for each spirit. The [battle rig](../scripts/turn-rig.mjs) animates six distinct views through idle, step, cast, impact and defeat. Both use the same painted inputs, performance curves, size rules, palette reduction and outline.
3. [Weapon grips](../scripts/weapon-grips.mjs) use the lead knuckle transform before spell sparks are added, on all 39 champion sheets. Keep the hand point in the same transform as the limb when applying stride, recoil or the pose bounds. [Roster packing](../scripts/forge-roster.mjs) measures planted boots so a breathing animation cannot shift the whole fighter sideways. [Field packing](../scripts/field-cells.mjs) takes previews directly from those gameplay atlases. The [field guide](../scripts/field-guide.mjs) also refreshes its static idle portraits from the same frames, leaving written chapters untouched.
4. Run `node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"` to check the Tower. Inspect the roster, first battle, perk offer and summit gift at real window sizes. Silhouette and color tests can catch missing ink or a broken scale. Check expression and pose by eye.

## Combat scale and movement

The [appearance table](../lib/forge/appearance.ts) gives each actor a cell and a shadow. Measure at the feet. A large back wing should not move the ring or widen the target. The scale check reads the painted silhouette across the 96 idle frames per champion and applies the same cell size as the battlefield. [Current results](expedition-v109.md) show how the three bands separate at the same camera scale.

The [accent pass](../scripts/spritegen-details.mjs) places details such as Spai's horns in model space. Check each of the six views and the front portrait. The [movement rig](../scripts/turn-rig.mjs) lets the trailing foot lift, keeps the stance over the ground and leaves room for the hand on the casting arc. The [pixel tests](../tests/forge-spritegen.test.ts) check frame edges, scale, stride and weapon contact on the packed art. Watch a full cycle in combat as well, including the transition back to rest.

The shared [lighting pass](../scripts/spritegen-light.mjs) treats portrait and facing art consistently. Keep highlights on upper edges and keep the lower silhouette readable over dark ground. The small glint follows the hand and stays neutral so it cannot be mistaken for a spell element. Pack each champion’s combat sheet with a single 256-colour palette across all frames to keep the colours steady in motion. Recheck alpha at fingers, fins and the outline after packing. The [v110 checks](expedition-v110.md) record transfer sizes and animation coverage.

## Add a painting

Each expedition sheet has three columns. Read left to right, then top to bottom. Row one contains Dash Kins, Ler Ahh and Maar Ihk. Row two contains Din Ihs, Kirtap Reburg and Der Scheer. Only the front sheet has a third row, containing Ohp Ah, Ohm Ah and Mah Mah. Use independent transparent cells, one connected figure per cell. Keep a clear margin at every edge.

Add stable IDs and grip landmarks in the cast index, then register joints and a performance in [performances](../scripts/performances.mjs). Mark flying actors in the roster packer. Rebuild the plinths with `node --experimental-strip-types scripts/forge-panels.mjs` if affinities change. The old `forge-actors.mjs` command delegates to SpriteGen.

## Checking the Seakin rule

Both revised champions kept their individual passives and spells. The old Merfolk push bonus was retired. In matched solo simulations using default signs and the same route and reward policy on FIRE, MOSS, INK, TIDE, DEW and SALT, each cleared five of six towers both before and after the change. Dash fell on TIDE floor eight, Ler on MOSS floor nine. This is a regression sample for the two affected characters. It does not measure human win rates.
