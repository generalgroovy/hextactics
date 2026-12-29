# Elemental impacts

[Open Pixel Forge](https://github.com/generalgroovy/sprites) and load [the editable project](hex-impact.spriteforge.json). Each eight-frame clip has an underpainting, an impact and glints. Keep the centre open for a fighter standing on that hex. A transparent one-pixel gutter isolates neighbouring frames.

The original was generated in the Sprites checkout with its Chromium test environment installed. Run the first command there and the other two in the HEX Tactics checkout, using the same output directory.

```sh
python scripts/export-impact.py --seed 42 --out /path/to/impact
node --experimental-strip-types scripts/import-impact.mjs /path/to/impact
node --experimental-strip-types scripts/import-impact.mjs --check
```

For manual changes, save the project as `hex-impact.spriteforge.json` in the output directory and export all frames as one sheet at 1× with eight columns. Extract the sheet and metadata as `hex-impact.png` and `hex-impact.json`. Run the two game commands above. The importer compares every pixel against the visible layers before writing either file. Use opaque paint, normal blending and the original layer names. The editable project stays outside the deployed assets.

The shared clock starts the burst on impact and advances eight frames over 540 ms. The third frame is the reduced-motion still. Update the holds in `lib/impact-art.ts` and the matching step percentages in `app/components/element-spectacle-v16.css` together if retiming the clips. See `tests/element-impact.test.ts` for the checks.
