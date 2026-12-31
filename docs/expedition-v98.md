# Expedition 98 · Reading a volley

## From character select to the first turn

Pick **Oh Tipi**. Water and Fire combine into **Steam**, which blocks one point of spell damage and puts out Burn. To try it before learning a Fire spell, aim Water Jet into an incoming fireball. The fireball supplies the other half. To make cover with a friend, aim both spells at the same hex.

Select **Treevor the Mason** to see a three-element example. Earth and Air make Sandstorm, Earth and Fire make Magma, Air and Fire make Firestorm. All three make **Ashstorm**. Focus a result for a short explanation, or select it to compare the combinations. A recipe describes the field you can make. Check your spellbook to see which ingredients you can supply yourself.

![Treevor’s three pairs and the combined Ashstorm](expedition/affinity-mixes.png)

## What to watch

- A dashed route shortens behind the moving fighter. Its feet, shadow and health plate stay tied to the route.
- The spell forms near the caster’s hand. Follow the coloured trail around a bend. A borrowed element appears after the corner. An echo travels from launch.
- Opposing shots stop when they meet. An early collision can end the flight phase immediately. Another shot still in flight keeps moving on the same clock.
- Overlapping spells share one result per hex. A spell can create a different effect in the middle of a pond than on its dry bank. Aim or point at an overlap to see the result before committing.

The [rules reference](expedition-reference.md#fields) lists the ingredients, timings and effects. The new names for three-element fields label existing effects. Character stats, simulation order, damage and Tower difficulty are unchanged.

## Release checks

Eight separate browser profiles on one Windows PC joined private parties using the public game service. The first run established a baseline. The second exercised the revised renderer and a split route. The clients chose their own legal actions with the game’s party planner.

| Seed | Route | Floors | Turns across rooms | Final revision | Clients in agreement |
| --- | --- | ---: | ---: | ---: | ---: |
| FIRE | Free climb, together | 9 | 27 | 506 | 8/8 |
| TIDE | Crossings, split and regroup | 9 | 52 | 529 | 8/8 |

Both climbs ended in a win. Every client made eight reward choices. A floor with several simultaneous fights contributes turns from each fight. These two examples do not measure win rates.

The desktop roster check cycled through all 35 champions at 760, 886, 1024, 1280 and 1920 pixels wide. No selection moved the portrait baseline or the grid, and the page stayed within each window.

### First entry

The Windows app draws the first frame during layout. It starts preparing art on the first floor without the later map’s hover delay. The first two floors show public orders, while later floors show only broad hints and scouted orders. A matching battlefield can reuse these public previews across teammate updates.

Single-window traces at 1366 × 768 with fresh profiles, after the test suite finished. The click column ends at the first ground draw. The gap column measures consecutive draws in the opening 1.6 seconds.

| Path | First draw | Largest gap |
| --- | ---: | ---: |
| Solo, 1.25 seconds on map | 33.2 ms | 30.1 ms |
| Solo, enter immediately | 59.1 ms | 54.4 ms |
| First eight-player board from map, previous renderer | 27.6 ms | 357.5 ms |
| First eight-player board from map, new renderer | 8.6 ms | 58.8 ms |
| Eight-player board without visiting the map | 25.4 ms | 76.6 ms |

The full eight-player volley had a 17.1 ms median interval and a 29.8 ms maximum. This test rendered 11 orders including six simultaneous casts. The isolated Windows renderer drew solo movement at a median of 16.8 ms and the Steam replay at 16.7 ms. The title still had a one-time 166 ms gap. Running the test suite and multiple visual checks at once also produced much longer frame gaps. These timings describe one machine and exclude server wait.

## Reproducing the checks

On Windows, start the local development server on port 5173. Run these commands from the repository root, one at a time.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File desktop/Test-Party.ps1 -Seed FIRE -Route free
powershell.exe -NoProfile -ExecutionPolicy Bypass -File desktop/Test-Party.ps1 -Seed TIDE -Route late
```

The optional `-Live` flag creates an actual private test party on the public service. The harness launches eight WebView2 clients with isolated storage, their own application instances, credentials and polling loops. The client driver submits orders only for its own living characters. Seat eight reconnects on floor three. The runner compares terminal state digests, revision numbers, floors and reward counts. It reports no invite or seat tokens. The test profiles are temporary and separate from the desktop save.

These are automated clients on one computer with reduced motion and muted audio. They exercise session and game flow. They cannot establish latency between eight households, subjective readability or frame rate on other hardware. Test animation independently with a single fresh profile and no concurrent benchmarks.

```powershell
$check = Join-Path $env:TEMP ('hex-board-' + [Guid]::NewGuid().ToString('N'))
powershell.exe -NoProfile -ExecutionPolicy Bypass -File desktop/Build.ps1 -Output $check
node desktop/bundle.mjs $check --forge-board
$p = Start-Process -FilePath (Join-Path $check 'HEX Tactics.exe') -ArgumentList '--check','camera' -WindowStyle Hidden -PassThru -Wait
Get-Content (Join-Path $env:TEMP ('HEX-check-' + $p.Id + '.txt'))
```

Add `--opening` to exercise Play solo and Enter, or `--opening --cold` for the fastest route through the map. Add `--startup` to the bundle command for just the startup trace or `--startup --cold` to enter without first visiting character select or the map. The instrumented bundle belongs in an isolated folder. The playable Windows archive uses the ordinary entry point.
