# Expedition 101 · Read the turn

[Play](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Invite friends](https://hex.iffyotp.chatgpt.site/tower?play=friends) · [144 run records](expedition-v101.csv)

## During planning

| When this happens | Try | What changes |
| --- | --- | --- |
| Two fighters claim the same hex | **Sidestep** | You land one hex beside it. Both fighters can move. |
| A revealed rival escapes a damaging spell | **Aim ahead** | Keep the spell and aim at their destination. |
| The target would shrug off your third hit | **Target** | Redirect that attack to another rival. |
| A shield can prevent a knockout in another fight | **Save** | Help the named fighter, or open **Watch** to choose someone else. |

Hover or focus a suggested edit to see the changed paths and health bars. Click to send that draft to your team. **Undo** restores your previous order. A rescue spends the room’s one shield immediately.

The alternative uses the same spell or strike within the same AP budget. It runs the normal turn resolver with visible orders, checks every fighter’s resulting HP and must preserve confirmed knockouts. It can miss a good play. There are at most six nearby or directly targeted alternatives and no search for a future turn. A useful intercept, delayed field or push can be worth keeping. Orders marked **~** can still change.

## Free climb

Scout all three fights with seven or eight healthy players. If two routes still fit the locked choices, anyone who is still planning can propose three fights instead of two. Everyone sees the suggestion. Each person still chooses their own door. The suggestion expires at launch. Separate victories still earn a full recovery on reunion, and a third path still offers another weapon and one more revealed opening move. Room generation, rewards, fighter stats and combat rules are unchanged.

## Matched comparisons

| Seven and eight players | Climbs cleared | Friendly knockouts | Floors with three fights |
| --- | ---: | ---: | ---: |
| Previous automatic advice | 31 / 40 | 61 | 64 |
| Current default advice | 40 / 40 | 12 | 0 |
| Propose three whenever available | 32 / 40 | 61 | 65 |

The comparison matches seeds, seat count, starting roster, signs, pilot and reward policy. The previous results combine the [v100 records](expedition-v100.csv) with 16 fresh runs on that revision. The new pilot uses the updated rescue shortcut on both routes. The comparison measures the combined release. It does not isolate a causal effect of rescue targeting. Different routes offer different prizes and change injuries. Knockouts include shortened runs. This sample measures one automated playstyle. It cannot establish human win rates or the optimal split.

The CSV includes those 120 runs and 24 six-seat control runs. Both policies cleared 12/12 at six seats and produced the same outcomes. In six additional seeds at each smaller size, Oh Tipi cleared 6/6 solo and 5/6 in a duo. The three-, four- and five-player parties cleared 5/6, 6/6 and 6/6 respectively. The two losses were on INK, on floors six and seven.

### Reproduce

Run the following from the repository root with Node 24. The baseline uses commit `409acbd` with `relay` alone. In this version `wide` requests three fights whenever both choices are possible.

```powershell
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 6,7,8 relay,wide oh_tipi
node --experimental-strip-types scripts/forge-parties.mjs GLASS,CLOVE,WIND,MOON,SNOW,PLUM 6,7,8 relay,wide anh_kaah default
node --experimental-strip-types scripts/forge-parties.mjs PINE,VALE,ASH,ORE,FOG,RIME,ROOT,EMBERS 7,8 relay,wide oh_tipi
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 1,2 mixed draft oh_tipi 111111111 steezo default --read
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,DEW,SALT 3,4,5 relay oh_tipi
node --experimental-strip-types --test --test-concurrency=2 "tests/forge-*.test.ts"
```

The desktop scenario in [forge-check.jsx](../desktop/forge-check.jsx) switches route advice both ways, checks that nobody was moved and previews a sidestep before committing and undoing it. [The eight-client driver](../desktop/party-client.jsx) uses a guest’s map control on floor five of FIRE and checks that every guest saw the same suggestion.
