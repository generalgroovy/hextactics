# Expedition 105 · The coast and the summit

[Play on FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Climb comparisons](expedition-v105.csv) · [New starter runs](expedition-coast.csv) · [Spellbook](expedition-reference.md)

## Four new ways to set up a turn

| Champion | Size and race | Signature | Set it up |
| --- | --- | --- | --- |
| Dash Kins | Small Merfolk | Undershelf | Guard on the bank, then drag a rival back toward Mud. |
| Ler Ahh | Small Merfolk | Boiling Point | Send Fire into Water, then use Steam to extend the next cast. |
| Maar Ihk | Large Werewolf | Fault Fang | A teammate can raise a wall beside a rival to set up a harder hit next turn. |
| Din Ihs | Medium Frogfolk | Lily Lantern | Give Wet allies an extra point of healing. Try rescuing two with one splash. |

Both Merfolk displace rivals one hex farther while Wet. Oh Tipi starts with Water Jet, then gains Gust and Undertow. His Water + Air makes Current. Ler Ahh keeps the Water + Fire play style available.

Ohp Ah and Ohm Ah offer ordinary perks. Mah Mah offers elite perks and a choice after victory over the final boss. Reserve an extra signature charge, more reach from high ground or a stronger Guard on elemental ground. The selected perk is guaranteed to appear in the first reward of the next new climb on this device. No extra perk slot, no change to the opening fight. The reservation is a local preference among three standard perks. It is not a permanent account unlock.

![The elders present the three floor-one perks](expedition/sages.png)

![Mah Mah and the optional summit reservation on an eight-seat result screen](expedition/mah.png)

## Run comparisons

The [previous release](expedition-v104.md) and this one use the same test policies, starting seats, seeds and reward preferences. The new rival and recruit draws change which heroes appear. A policy can choose a different route or reward when the state changes. The first six wide rows duplicate the six-seat relay and count only once below. The simulation has no saved summit gift.

| Party and route | Previous clears | Current clears |
| --- | ---: | ---: |
| Solo | 22/24 | 20/24 |
| Two players | 46/48 | 45/48 |
| Three to eight, split and regroup | 36/36 | 36/36 |
| Four, six and eight, scout first | 18/18 | 18/18 |
| Six to eight, stay together | 18/18 | 17/18 |
| Seven and eight, broad splits | 10/12 | 10/12 |
| **Distinct scenarios** | **150/156** | **146/156** |

Across the separate newcomer runs, all four finished all six solo seeds. With Steezo, Dash Kins and Maar Ihk each cleared five, Ler Ahh and Din Ihs cleared six. These are scripted runs. The lower solo result and the consistently high success of coordinated teams merit human testing. Revisit Oh Tipi on TIDE solo and MOSS with Steezo, especially when to trade a direct hit for a push.

## Reproduce the checks

Use Node with `--experimental-strip-types`. Run the following from the repository root.

```sh
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 1,2 mixed draft dash_kins,ler_ahh,maar_ihk,din_ihs 111111111 steezo default --read --protect
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 3,4,5,6,7,8 relay oh_tipi --protect
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
node scripts/forge-actors.mjs --check
```

The desktop FIRE relay check uses eight isolated WebView profiles. The first run finished with all eight at revision 538 after 37 turns. Its additional assertion about a three-route proposal on floor five failed. The expanded party left Oh Tipi on 5 HP in the local reproduction. Three-route advice requires every fighter to have at least 6 HP. The check now exercises the first eligible fork on floor five or seven and compares the chosen echo across every client at the next reunion. It drops a successful draft response, checks the retry ID and requires matching final states. Room creation is never automatically repeated. A stale duplicate from a second tab must return the newer room without applying the older move again. See [room tests](../tests/forge-room.test.ts) and [transport tests](../tests/forge-tides.test.ts).
