# Expedition 102 · Playing across the room

[Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Play together](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [240 run records](expedition-v102.csv) · [Room effects](../README.md#rewards)

## Try it

On floor three, follow the rival’s shot to a gold ring and the dashed line to its partner. Blocking the first shot stops both effects. A spell landing directly on the mark can change an area you cannot see from your firing position. Watch where the fighters land after a shove.

In the Furnace, use Water to cool the far vent for a friend. In the garden, Water and Light heal at the far spring. An enemy can take the same healing. In a shared fight, Guard there while an ally casts at the other ring. Check both signature meters. Your second champion can do this in solo play too.

![Steezo aims through the gold rings. Oh Tipi can guard the far end for shared charge.](expedition/guard-offer.png)

## Rules and limits

- New climbs get paired marks on combat floors 3–8. The first two floors and Sky throne retain their introductions and boss rules. Previous saves retain their old room rules.
- Each door has one linked pair, including a complete lane in Ice run. Other runes keep their standing effects. After floor three, formations rotate by seed, floor and lane. A close formation invites splash and shields. Opposite wings divide your fire. The original posts keep the authored lines of sight.
- A successful centre hit paints a radius of one at the other end. The room school and the spell’s base school join the ordinary field calculation. Ground sources and overlapping spells can change the result. Walls and trees block the receiving hex. Direct damage, spell healing, wall creation and special casts are never duplicated.
- One end can answer several simultaneous casts with one visible wave. Landing on both ends can produce two waves. No wave can initiate a loop. A bridge gust pushes neighbours one hex unless the resolved tile draws them into a Vortex. Guard resists both.
- If a friend guards the receiving rune at impact, surviving participants can gain one bonus charge per turn, capped at three. The shortcut checks AP, visible threats, both charge gains and allies’ projected HP. Unrevealed enemy orders can still disrupt it.

## Matched full-run simulations

| Mode | v101 clears | v102 clears | Friendly knockouts before → after |
| --- | ---: | ---: | ---: |
| Solo | 22/24 | 22/24 | 16 → 18 |
| Duo | 19/24 | 19/24 | 21 → 27 |
| Free climb, 3–8 | 35/36 | 35/36 | 20 → 13 |
| Crossings, 4, 6 and 8 | 18/18 | 18/18 | 2 → 1 |
| Total | 94/102 | 94/102 | 59 → 59 |

Each pair matches seed, roster, party size, signs, route policy and reward policy. The baseline uses revision `8392b69`. Combat decisions and specific rewards can change. Duplicated pressure and shared exposure remain risks for duos. Large groups had fewer knockouts. The equal totals hide these differences. Knockouts include shortened runs.

The automated party used a ring in all 102 candidate climbs. A Guard link granted charge in 68, including links earned by rivals. A ring count is a wave per end, credited to the first actor in a simultaneous group. Guard gains count fighters. These are mechanics and balance checks. A human discovery rate requires fresh players.

**Additional runs.** With Muun Sheyn leading seven or eight, the default Free climb split cleared 12/12 on a second seed set, and requesting the optional wide split cleared 11/12. The late Crossings pilot cleared 12/12. It now takes two rooms on floor four when five rooms are required over two floors.

## Reproduce with Node 24

```powershell
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 1,2 mixed draft oh_tipi,steezo,s_wayne,treevor_mason 111111111 steezo default --read
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 3,4,5,6,7,8 relay oh_tipi
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 4,6,8 scouted anh_kaah default
node --experimental-strip-types scripts/forge-parties.mjs GLASS,CLOVE,WIND,MOON,SNOW,PLUM 7,8 relay,wide anh_kaah default
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 7,8 lateScout anh_kaah default
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
```

[Ring tests](../tests/forge-rings.test.ts) exercise fog of war, interception, duration, counterplay, charge, legacy saves and fixed room layouts. [The visual driver](../desktop/forge-check.jsx) previews and undoes a Guard link while a second player changes orders. [The multiplayer driver](../desktop/party-client.jsx) uses isolated WebView2 profiles and records actual transmitted fields and charge events.
