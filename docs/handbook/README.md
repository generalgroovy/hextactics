# HEX Tactics handbook

Start with [the playable Tower guide](../../README.md) and [local setup](DEVELOPMENT.md). This standalone repository contains the browser and Windows game. Its entry point is the root of this checkout.

The reference chapters document the earlier release 45 unless marked otherwise. Later Tower and Moontrail rules take precedence. See the [original import inventory](../source-import-r45.json), [historical build checks](https://github.com/generalgroovy/hex/blob/main/tactics/docs/handoff-evidence/README.md) and [Moontrail notes](MOONTRAIL.md).

## Read by purpose

| Need | Start here |
|---|---|
| Understand the experience and design constraints | [Game design](GAME-DESIGN.md) |
| Rebuild the combat, progression and multiplayer rules | [Mechanics](MECHANICS.md) |
| Find the responsible modules and state boundaries | [Architecture](ARCHITECTURE.md) |
| Preserve readable decisions, controls and phone layouts | [UX and accessibility](UX-AND-ACCESSIBILITY.md) |
| Match pixels, animation, terrain, speech and sound | [Art and audio](ART-AND-AUDIO.md) |
| Add a character, creature, spell, recipe or map | [Content pipeline](CONTENT-PIPELINE.md) |
| Install, run, migrate, build and publish | [Development](DEVELOPMENT.md) |
| Choose checks and interpret evidence honestly | [Testing and release](TESTING-AND-RELEASE.md) |
| Resume work with priorities and a ready-to-use brief | [Continuation](CONTINUATION.md) |
| Find current player-facing rules and mode overview | [Project README](../../README.md) |

## Authority and compatibility

1. Actual versioned resolvers, catalogues and validation functions define implemented behavior.
2. This handbook explains the original design and its implementation. A conflict with executable code is a documentation bug to investigate, not permission to silently rewrite old saves.
3. [Release 45 notes](../release-v45.md) and [its evidence](https://github.com/generalgroovy/hex/blob/main/tactics/docs/release45-evidence/verification.json) qualify what was tested and published.
4. Older versioned documents explain history. In particular, early references to Confluence, scoring wells, respawning, single-element roles or earlier affinity budgets are not the present game's contract.
5. The original Godot specification applies to that game. The tactics adaptation has six ingredients, simultaneous exchanges, its own spell numbers and versioned save protocols.

Do not merge old resolvers into a new unversioned implementation. Current routes intentionally use different rules: Story 20, Tower 22 within the Tower 23 session protocol, and Arena 18. New encounters use `focused-v44`; saved profiles remain explicit. See the mode matrix in [Architecture](ARCHITECTURE.md).

## Reconstruction package

The checkout includes application/server source, lockfile, migrations, runtime art, authored data, tests, prompts, asset audits and the accepted raw inputs used by the current sprite packers. [Asset source instructions](../../asset-sources/README.md) distinguish deterministic packing from non-deterministic artwork generation. The browser game runs from committed runtime files; packing is not an install step.

No player saves, private seat keys, browser data, dependency caches, local database or hosting credentials are part of this source handoff. Public source availability does not create a new asset or software license; existing provenance and third-party notices remain applicable.
