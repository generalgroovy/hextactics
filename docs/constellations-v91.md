# HEX Tactics · forms, signs and echoes

[Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Party invite](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [All rules and pairings](expedition-reference.md) · [Source walkthrough](../LEARNING.md)

## A first turn worth replaying

Play Oh Tipi against Cinder in the centre room on FIRE. Aim directly at the rival’s Ember with Water Jet. Both shots stop. The Steam provides cover. You also catch a Fire echo. Next turn you can shoot around the cloud, add Fire to make fresh Steam at the landing, or save the echo for later. The encounter now gives an immediate reason to care about the flight of the spell.

![The forecast for an interception](expedition/aim.png)

## Design decisions

| What HEX already does well | Where it got in the way | Change |
| --- | --- | --- |
| Simultaneous shots make timing matter | A screen full of movement could end with two vanished attacks | Catch a rival element, see it beside your spell, then spend it on a later cast. |
| A small set of elements supports many reactions | Four slots asked newcomers to predict a build before their first fight. Later rewards could erase a favourite move. | Start with one spell. Each element opens just its own forms. Learn any offered form in one click. |
| The roster is easy to recognise | Race mattered more in portraits than on the board | Each race modifies one existing action in a specific situation. A character’s personal passive still applies. |
| Any weapon can be traded | Weapon choice often came down to range | The same weapon can lend a different form to a friend. The pack previews the recipient’s benefit. |
| Scouting and regrouping reward friends | Everyone could take an identical role | Pick one sign each. Reconsider after camp when you have seen your party in action. |

![A new roster offers one sign and an optional spellbook](expedition/roster.png)

### What transferred from other games

* [Riot’s item design goals](https://www.leagueoflegends.com/en-au/news/dev/preseason-2021-gameplay-plans/) pair a champion’s strengths with situational equipment choices. Every champion can still use every weapon. Steezo’s Cinder Sabre lends Kiln Lance, while The Red Baron uses the same blade to drive a rival off a position. A different weapon can supply a missing element.
* [Blizzard’s racial abilities](https://worldofwarcraft.blizzard.com/en-us/news/24303313) make different circumstances advantageous to different characters. A Goblin can move farther off Fire. An Undead caster can exploit Burn for extra reach. The risk stays visible on the board. Racial modifiers apply to player champions.
* [Skyrim’s standing stones](https://www.gamepressure.com/theelderscrollsvskyrim/standing-stones/ze3704) allow a single replaceable blessing. Here a player picks Comet, Oak or Owl. Each grants one exception per fighter per encounter. A camp is the opportunity to switch.

### Reading a turn

| Moment | What happens |
| --- | --- |
| Plan | Pick an element to aim the basic cast. Select a different form if useful. See the AP cost, expected outcome and any catches from known orders. Unknown rival actions can change the result. |
| Move | Travel bonuses check the starting tile. Range and Guard check where the fighter arrives. |
| Cast | A stored echo joins at launch when you choose Blend. A free reunion Bend preserves Comet. Guard can protect the group with Oak. |
| Intercept | A collision stops both direct hits. The field uses the ingredients present at the meeting. A guard’s element can arrive only after the corner. A fighter with room can catch one different rival element. |
| Regroup | Temporary forms follow the weapon. Learned forms follow the hero, including a reserve. Echoes and sign uses reset for a new fight. |

![Oh Tipi chooses a Water form in an eight-seat fight](expedition/form.png)

## Evidence

924 automated climbs ran to a win or a loss. The pilot won 720. It used 6,671 blends across the trials. The longest single fight lasted 13 turns. These results describe the tested policies and seeds. They do not predict a human player’s odds.

| Matched FIRE and MOSS runs across 33 starters | Solo | Two seats |
| --- | ---: | ---: |
| Previously recorded v90, default draft | 28/66 | 39/66 |
| Comet, prefer perks | 51/66 | 54/66 |
| Oak, prefer perks | 44/66 | 54/66 |
| Owl, prefer perks | 42/66 | 49/66 |
| Comet, prefer learning forms | 53/66 | 46/66 |

The opening trials used the centre route and Steezo as the second seat. The historical comparison changes several systems at once. The pilot never scouts in those trials, so Owl’s value to someone planning around a revealed aim remains an open playtest question. Prioritising a new form at every opportunity did not beat perks consistently.

| Parties of three through eight | Clears |
| --- | ---: |
| FIRE and MOSS, split early | 60/60 |
| Same seeds, split late | 42/60 |
| Same seeds, rotate assignments | 42/60 |
| Same seeds, paired routes | 49/60 |
| Same seeds, unrestricted group staying together | 60/60 |
| INK and TIDE, late and paired routes, four different leads | 74/96 |

The same room retains its roster and terrain at every party size. Early splitting and unrestricted group play were forgiving in this sample. On INK and TIDE the eight-seat teams won all eight late routes but four of eight paired routes. Future balance work should compare more seeds and parties who use scouting before adjusting room pressure.

The private-room harness tests one authenticated seat per player, observes other rooms, races two plans and compares every revision to an independent local run. Two seats on FIRE won in 46 room turns. The eight-seat split route ended on floor seven. An earlier split cleared floor nine in 49 room turns, including 20 learned forms, 27 catches, eight blends, six shields and two weapon swaps. These totals count turns in parallel rooms separately.

## Reproduce

Run from the root using Node 24. The all-starter runs below use the same reward policy and route. The historical v90 data is excluded from the 924 new runs.

```powershell
node --experimental-strip-types --test --test-concurrency=4 "tests/*.test.ts"
foreach ($sign in @('comet','oak','owl')) {
  node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed draft '*' 111111111 steezo $sign
}
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed forms '*' 111111111 steezo comet
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS 3,4,5,6,7,8 early,late,rotate,pairs,free
node --experimental-strip-types scripts/forge-parties.mjs INK,TIDE 3,4,5,6,7,8 late,pairs oh_tipi,sai_laas,spai_si,fimu_yashiha
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 2 FIRE --split
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 FIRE --early
```

The last commands use a running development server with room storage. For the visual test, build a separate Windows check directory and run `node desktop/bundle.mjs <check-directory> --forge-check` before the camera check. The normal launcher excludes the test driver. Older Expedition saves and existing rooms retain their original kits. Classic Tower remains separately available.
