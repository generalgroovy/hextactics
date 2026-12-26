# HEX Tactics for Windows

Launch **HEX Tactics.exe** with the game directory and the runtime DLLs beside it. The game uses the Windows WebView2 Runtime in a standalone window. The x64 build includes the game logic, fonts, sprites, maps and interface. Solo Tower works offline. Co-op requires internet access to the same service as [HEX Tactics](https://hex.onetruepath.chatgpt.site/tower?play=friends).

The desktop app has its own save profile in `%LOCALAPPDATA%\HexTacticsProfile`. Use **More modes → Saves** to back up progress or transfer a save between the web and desktop versions. Keep exported private match access to yourself.

## Build from the repository root

Install the repository dependencies with `npm run install:ci`. Use a Windows x64 machine with Node, PowerShell, the .NET Framework compiler and the WebView2 Runtime.

```powershell
.\desktop\Build.ps1 -Shortcut -Zip "$env:TEMP\HEX-Tactics-Windows-x64.zip"
```

The build pins the WebView2 SDK package and verifies its hash. Supply an extracted SDK with `-Sdk` for offline builds. Run the command again with the game closed to update it. The default executable path is `%LOCALAPPDATA%\HEX Tactics\HEX Tactics.exe`. The shortcut points directly at that executable.

## Checks

Pass `--check home`, `--check hero`, `--check turn`, `--check guide` or `--check play` to the executable. Checks use disposable profiles, block external requests and produce a text report and a PNG in the temporary directory using the process ID. The play check submits an opening turn with the built-in suggested moves. Inspect the result, especially the health badges, borders and the right edge of the enemy panel at 125% display scaling.

Run the simulation and service tests from the project directory. Verify the public multiplayer API separately after publishing matching web and server code. Desktop builds are versioned by their source and do not silently update from the network.

## Rules in this release

* New Tower runs share a three-lane map, seeded encounters and room-specific supplies. The party, injuries and eligibility still determine which rewards a fighter can use. Previous saves retain their original routes and encounter rules.
* All fighters move first. Strike targets a specific adjacent enemy. The two fighters must still be adjacent and within one height step when attacks release. It costs no Flux, deals 2 base damage and can be blocked by Guard or Ward. It creates no projectile or surface.
* Damaging spells and strikes in new climbs have a 5% chance of +1 damage before protection. The result is deterministic per map, round, attacker and target. Previews omit random bonuses. Centre bonuses are separate.
* F1 toggles the quick guide. Hover over a row to read it, click to pin it, and choose All tables for the complete reference. Use the minus, plus and overview controls to frame the board.

## Camera and controls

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
