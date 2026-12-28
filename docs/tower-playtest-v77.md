# HEX Tactics · Tower decisions

[Play](https://hex.onetruepath.chatgpt.site/tower) · [Invite friends](https://hex.onetruepath.chatgpt.site/tower?play=friends) · [Rules and references](../README.md) · [63 paired climbs](tower-decisions-v77.csv)

**Promise.** Friends with different amounts of tactics experience can read a threat, change each other’s plans and feel clever together when the spells meet.

A first-time player knows how to move out of danger. The discovery here is that they can also aim **into** the danger. A friend sees Ember aimed at both of them. Oh Tipi sends Water Jet across it. The shots stop at the crossing, Steam forms, and both players have to rethink sight lines. The satisfying part should be predicting the collision together. Test that expectation with real pairs.

## Priorities in order

| Priority | Rule | Look for | Ask after the event | Left out |
| --- | --- | --- | --- | --- |
| Understand the next turn | Rehearse locally, then draft, then commit. Price the whole preview. | Predict HP and AP, change an aim and finish without help. | What did you expect the click to do? | A separate tutorial |
| Make a plan together | Reveal both ingredients of an interception. Show a meeting point after a split. | Two people adjust separate orders, identify the contact and find a route back together. | When did you decide to change your plan? | Auto-locking another person’s action |
| Rethink the next fight | Expose real spell gains and punish overlapping firing lanes with positioning. | Choose between direct damage, safe splash, cover and recovery. | What mattered when choosing the reward? | Extra enemy HP per player |

**Stopping point.** Finish a room, take the personal prize and stop at the next route. Resume on the same profile. A defeat ends that squad’s climb. In a group, survivors continue. The run record shows the visible seed and route while the end screen is open. Retrying solo starts the same founder and seed from the beginning.

## What changed and why

The baseline is [the version 76 source](https://github.com/generalgroovy/hextactics/tree/1d9172686eafbc6439c6752117ec5dd0fc9864df), its Windows captures and its [simulation results](tower-duration-v76.csv). Earlier feedback reported confused friends. It did not establish which decisions caused the confusion. These are engineering observations and design hypotheses.

| Moment | Observed risk | Change and check |
| --- | --- | --- |
| First step on FIRE | The move button showed 1 AP while the forecast included a 2 AP cast. A reader could infer that the shot was free or that it was already ordered. | Show 1 + 2, remaining AP and the two results. Check both forecasts against the resolver and confirm no draft on hover or focus. |
| First upgrade | A primary affinity could improve only a later spell. A wounded founder could be offered that or recovery. The crucial stat was also dark on dark. | Lead with an actual change to one of the first two spells. Test all 32 default heroes at full HP and down one, plus the rendered stat size and contrast. |
| Second duel | Big groups could finish both duels without seeing a shot. The cause might be turn order or insufficient reach. | Lead with a telegraphed burst where possible. An early trial also shifted short-range Gust, wasting its opportunity. Keep that approach turn. On FIRE the large groups now intercept a shot. On MOSS the short-range rival can still fall before firing. |
| Risky area | The forecast showed harm but finding a safer centre meant rebuilding the aim. | Try up to six neighbouring legal aims with the existing public resolver. Keep the same affected enemy hits and predicted knockouts. Reject extra friendly HP loss. Show the HP trade and leave the choice reversible. |
| Split, wait or rejoin | Crossing lines made the next shared destination hard to spot. Waiting players could overlook preparation. | Calculate intersections from the seeded graph. Mark meeting points without generating hidden floors. Offer watch, squad inspection and eligible spell preparation. |
| Changing a recruit | The old fighter’s carried items disappeared. | Show HP, lost and gained bonds and remaining equipment. Transfer only unspent gear. Round-trip a replacement through the save loader. |

The full rules, including costs, endgame pressure, statuses and control bindings are in the [player guide](../README.md#your-first-turn). The opening on FIRE has an inexpensive comparison. Spend 2 AP and 1 Flux from the start to leave Steezo on 2 HP. Spend 1 more AP stepping to I10 for a centre hit and leave Steezo on 1. Guard blocks 1 in both cases. In a separate raised-ground fixture, moving the centre of Water Jet from K10 to L10 changes Oh Tipi from 7 to 8 predicted HP and Steezo from 3 to 1. An adjusted aim remains a draft. The preview excludes random critical hits and sealed orders. It cannot certify terrain safety on the following round.

**Compatibility.** Keep movement before casting, shared resolution, private orders, familiar keys, fixed room rosters and rewards, existing seed topology and save format. Prizes are computed from the current rules. A pending second duel can show a new opponent plan and a wounded founder can see a different lead training choice. Check the displayed choices before committing. Old two-member saves retain their original party.

## Technical evidence

The provisional pacing target was at most 10 of 24 later fights ending in two turns or fewer with 6–8 players, against 14 before. This leaves time to respond in most encounters without increasing room size. Retain at least 9 clears across 32 solo climbs, avoid additional floor-four wipes and require every shared group to finish. Revisit the change if the same seeds regress or the extra turns are largely empty. Reject a forecasting change that mutates a draft on hover, leaks hidden orders, or disagrees with resolution under identical known orders.

| Same inputs | v76 | v77 |
| --- | ---: | ---: |
| 6–8 together, later fights of at most 2 turns | 14/24 | 6/24 |
| 2–8 together, entire groups clearing | 14/14 | 14/14 |
| Solo wins, train or recover on floor three | 4/16 | 3/16 |
| Solo wins, prefer a creature on floor three | 5/16 | 6/16 |
| Solo losses on floor four | 7 | 6 |
| All later fights of at least 12 turns | 24/236 | 17/236 |
| All later fights of at most 2 turns | 28/236 | 19/236 |
| Total battles and exchanges | 379 · 1,745 | 379 · 1,749 |
| Individual finishes | 131/162 | 131/162 |

Both builds used the same deterministic pilot policy, seat counts and starting seeds. The pilot estimates immediate impact while rivals can value the future field. Training choices, later encounters and survival can diverge. Multiple changes shipped together, so the comparison cannot isolate one cause. An intermediate run with only the positioning and reward changes already reached 6/24. Final large-party runs had six exchanges without an HP drop in 76 later exchanges. Healing, interception and positioning can all matter in such turns.

**Contrary evidence.** Steezo lost a prior solo win on FIRE with training, while Treevor gained one with a companion. The hardest shared battle grew from 8 to 11 exchanges. For two or three players, splitting repeatedly returned 7 of 15 players to the roof, against 15 of 15 with early regrouping. The two routes have different encounters. Staying together is still very forgiving for large groups. These counts cannot establish a human completion rate, fairness or enjoyment.

### Reproduce

Run from the checkout using Node with type stripping. Keep the default pilot and the seed order. The script ends at elimination or the ninth-floor victory. The 16-turn check is an assertion, never a game draw.

```sh
node --experimental-strip-types --test tests/tower-decisions-v77.test.ts
node --experimental-strip-types scripts/tower-expeditions.mjs 1 rotation FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 1 companions FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 party FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3,4,5,6,7,8 split PEARL
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3 split FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3 regroup FIRE MOSS
node --experimental-strip-types scripts/tower-expeditions.mjs 2,3 regroup PEARL
```

Each row in the [paired CSV](tower-decisions-v77.csv) matches seed, seats, policy, lead and pilot. Wins count individual players. A route entry like **4B-2-5-W** means floor 4, path B, two squads, five exchanges, victory. **L** is defeat and **S** is a service room. Later fights exclude both opening duels and services. The pilot rotates eight leads in the solo samples. The separate opening tests cover all founders.

## Next playtest · uncoached

1. Recruit fresh novice pairs, mixed-experience pairs and solo tactics players. Separate first impressions by build. Alternate which build returning pairs try first. Use the same screen size, FIRE seed, starting heroes and route for the comparison. A second unprompted route checks transfer.
2. Say “Start a climb together. Play until you reach the first full fight. Stop whenever you like.” Do not mention interception. Observe first hover, placement, cancellation, first lock, response to an incoming cast, reward choice and how each pair decides where to meet. Keep private plans private.
3. At a natural pause, ask “What were you trying to do?”, “What did you expect?” and “What made you think that?” Ask what happened to the two spells after an actual crossing. Ask “Which moment stands out?” at the end. If stuck for a minute, ask what they are looking for. After another failed attempt, point out one control. Log the intervention and count that step as assisted.
4. Record build, experience, event, expected and actual outcome, time, help, interpretation and competing explanation. Record unaided prediction separately from enjoyment, perceived fairness and voluntary return on another day. Save conflicting accounts. No human sessions are reported here.
5. The first target is for three of four fresh pairs to finish a turn and explain the result without help. This is a provisional usability check. If two pairs independently confuse preview with commitment, revise that boundary first. If pairs understand the exchange but lack a reason to cooperate, test a different encounter on the same rules before adding more systems.
