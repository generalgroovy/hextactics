# HEX Tactics for Windows

Launch **HEX Tactics.exe** with the game directory and the runtime DLLs beside it. The game uses the Windows WebView2 Runtime in a standalone window. The x64 build includes the game logic, fonts, sprites, maps and interface. Solo Tower works offline. Co-op requires internet access to the same service as [HEX Tactics](https://hex.iffyotp.chatgpt.site/tower?play=friends).

The shell loads Expedition by default. It opens the separate Classic bundle for older game modes and invite links. Both bundles share the same local profile.

The standalone window uses software rendering to avoid a graphics pipeline stall on the first battle. The game caches the terrain under a stationary camera. Browser players keep their own browser’s graphics settings.

The desktop app has its own save profile in `%LOCALAPPDATA%\HexTacticsProfile`. The current expedition autosaves solo moves and your private rejoin key here. **Resume** and **Rejoin** use this profile. Browser saves are separate. **Classic Tower** opens existing v86 runs. **More modes → Saves** transfers Classic saves only. Keep exported private match access to yourself.

The first launch after the hosting change copies missing game records inside your local WebView2 profile. It keeps existing destination keys and leaves the previous data intact. The browser has separate storage. Imported saves can include private room credentials.

## Build from the repository root

Install the repository dependencies with `npm run install:ci`. Use a Windows x64 machine with Node, PowerShell, the .NET Framework compiler and the WebView2 Runtime.

```powershell
.\desktop\Build.ps1 -Shortcut -Zip "$env:TEMP\HEX-Tactics-Windows-x64.zip"
```

The build pins the WebView2 SDK package and verifies its hash. Supply an extracted SDK with `-Sdk` for offline builds. Run the command again with the game closed to update it. The default executable path is `%LOCALAPPDATA%\HEX Tactics\HEX Tactics.exe`. The shortcut points directly at that executable.

## Checks

Use **--check profile** to exercise synthetic old and new storage in an isolated profile. **--check map** opens FIRE at a smaller window size, cancels and then accepts a switch to MOSS, and checks the previous run. **--check service** is the explicit online exception. It creates a private test lobby against the public Tower service. Never include a profile or room token in a release.

Pass `--check home`, `--check hero`, `--check turn`, `--check guide` or `--check play` to the executable. Checks use disposable profiles, block external requests and produce a text report and a PNG in the temporary directory using the process ID. The play check submits an opening turn with the built-in suggested moves. Inspect the result, especially the health badges, borders and the right edge of the enemy panel at 125% display scaling.

Run the simulation and service tests from the project directory. Verify the public multiplayer API separately after publishing matching web and server code. Desktop builds are versioned by their source and do not silently update from the network.

## Expedition controls

Choose a champion and one sign. In combat press **1–4** to aim with an element, **Q** to cycle available forms, **E** to Blend a caught element and **R** to aim a charged signature. The on-screen cards do the same things. Select your champion’s name on the map for the spellbook and preferred weapon. [First climb and rewards](../README.md#first-climb)

Continue existing climbs using their saved loadouts. New climbs use signs and learn new forms without replacing anything. Update each friend’s desktop installation before joining a new Expedition.

## Classic rules

* New Tower runs share a three-lane map, seeded encounters and room-specific supplies. The party, injuries and eligibility still determine which rewards a fighter can use. Previous saves retain their original routes and encounter rules.
* All fighters move first. Strike targets a specific adjacent enemy. The two fighters must still be adjacent and within one height step when attacks release. It costs no Flux, deals 2 base damage and can be blocked by Guard or Ward. It creates no projectile or surface.
* Strikes have a 5% chance of +1 damage. Spells earn their bonus by centring a target. After the opening duels a lone squad starts with Ward 3. Three other allies within two hexes make a caster Crowded at release.
* F1 toggles the quick guide. Hover over a row to read it, click to pin it, and choose All tables for the complete reference. Use the minus, plus and overview controls to frame the board.

## Classic camera and controls

Use the mouse wheel over the field or Tower paths to zoom around the cursor. Drag with the left button to pan. The corner icon hides the command panels until you click it again or press Esc. Choose **Follow** after adjusting the camera during playback to resume automatic framing. **Fit** restores the whole route.

For a reproducible eight-seat WebView2 exercise, build into a separate test directory and run the test entry there. The regular bundle omits this fixture.

```powershell
$qa = Join-Path $env:TEMP 'HexCameraQA'
.\desktop\Build.ps1 -Output $qa
node .\desktop\bundle.mjs $qa --camera-check
$test = Start-Process -FilePath "$qa\HEX Tactics.exe" -ArgumentList '--check camera' -WindowStyle Hidden -PassThru -Wait
Get-Content "$env:TEMP\HEX-check-$($test.Id).txt"
```

The check uses synthetic wheel, keyboard and pointer events and simulated pointer capture. It renders eight simultaneous orders with the game engine. Status and frame captures use the same filename prefix in the temporary directory.
