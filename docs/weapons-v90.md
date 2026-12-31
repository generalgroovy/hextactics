# Expedition equipment · v90

[Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Weapon list](expedition-reference.md#weapons) · [First climb](../README.md#first-climb) · [Crossings](crossings-v88.md)

## Play the find

One weapon appears per room from floor two. The seed shuffles all six once. Advancing one floor shifts the selection by one, changing lanes shifts it by two. Following a single lane for six floors sees all six. Going together means sharing one find. Taking different rooms can bring home different schools for the next reunion.

- **Take it now.** Stay on its hex through the end of the turn. Movement, a shove, ground damage or a knockout can change who gets it. An empty hand can use it from the following turn. If that champion is armed, the weapon waits in the pack.
- **Win the room.** Unclaimed weapons go to an eligible player with the fewest types, breaking ties in a rotating seat order. Readying or claiming first gives no advantage. A camp awards its weapon on arrival. There is no post-victory salvage at the summit.
- **Equip on the map.** One weapon per champion, one copy of each type per player, six types in total. Picking the other champion’s weapon trades hands if both were armed. Each champion keeps their own gear when you switch leaders. At three types, armed champions start their next fight with two extra HP. This uses current inventory and never stacks.
- **Trade before locking.** Share the last room or pick the same upcoming door. Both players must be unready. Select a gift or request a named item in return. The recipient can pass. The sender can withdraw. A changed offer cannot be accepted by an old click. A swap replaces an equipped outgoing weapon in the same hand when possible.

![A proposed Gale Bow for Dusk Sickle swap before either weapon changes hands](expedition/exchange.png)

## Choose a tactic

| Situation | Try | Counterplay |
| --- | --- | --- |
| A vent is one step behind the target | Use **Fault Maul** to push up to two hexes. A wall can turn the push into damage. | Step out of line or block the whole hit. |
| A rival is keeping their distance | **Tidefork** reaches two and pulls from the outer hex. Wet also puts out Burn. | Avoid pulling someone off a damaging tile. |
| The enemy has no cleanse | Strike with **Cinder Sabre** to set two turns of Burn. | Bring Water or get to a cleansing field. |
| An enemy is guarding with a charged signature | **Dusk Sickle** bypasses Guard and can steal a charge. | Spend the charge now. A full thief cannot bank a fourth pip. |
| You need a cheap shot after moving | **Gale Bow** reaches three for one AP. | Break line of sight or Blind the archer. |
| A friend is barely standing | A **Sunwood Staff** hit restores two HP to the most injured ally within two hexes, including the wielder. | Deny the hit. Dusk halves healing. |

The +1 affinity gives matching ranged spells an extra hex. A weapon lends a basic spell only if you lack a regular one of that school. The temporary spell never overwrites a saved slot. **Guard** also lends that school to a teammate’s Relay. Give the Sabre to a guard and bend Water Jet through them to place Steam. Check the collision preview before committing.

The strongest two direct hits count on either team. A third gives the target Ward and a charge once that turn. A blocked or discarded weapon hit grants no on-hit effect. Avoid wasting three attacks on one enemy. A teammate can Guard, change the ground or protect a second target instead. Armed elite captains start with protection and a charge from floor five. The second summit rival also carries a weapon. None of these rules checks how many players entered.

## Implementation and checks

![Each weapon tracked through all six facings with two examples per body size](expedition/armoury.png)

The server and offline game use the same [commands](../lib/forge/run.ts). A trade checks player identity, route, readiness, inventory and the exact offer at acceptance. Only then does the next saved revision contain the transfer. Optional fields let previous Expedition saves load unarmed. Classic saves and balance rules are separate.

[Weapon art](../lib/forge/weapon-ink.ts) uses six original pixel silhouettes. [Pose data](../lib/forge/weapon-grips.ts) tracks the gloved hand across six facings, five actions and sixteen frames per action. [The rig](../lib/forge/weapon-rig.ts) scales for small, medium and large bodies, masks faces and changes depth for rear views. The [art test](../tests/forge-weapon-art.test.ts) checks hand contact, cell bounds and visibility on 33 × 6 × 6 × 5 × 16 = **95,040 combinations**. This measures geometry. Inspect motion separately using Rotate in the pack and a battle replay.

## Full-run trials

The same pilot plays through victory or defeat, including the reward draft. It favors the first non-spell choice. It does not negotiate trades. Each count is a complete run, including failed climbs. The co-op service test separately exercises equipment changes, gifts and swaps. These comparisons measure the pilot’s results. Human win rates remain unknown.

| Route | Solo | Two with Steezo |
| --- | ---: | ---: |
| Previous Crossings build, centre | 26/66 | 24/66 |
| Equipment build, centre | 28/66 | 39/66 |
| Equipment build, west camp on 8 | 46/66 | 46/66 |

Each row uses all 33 founders on FIRE and MOSS. The camp variant changes only the eighth door selection. It skips a fight and changes that door’s weapon and draft. It does not isolate a single weapon’s strength.

| Players | Early | Late | Late, rotate on 5 | Pairs | Free together |
| --- | ---: | ---: | ---: | ---: | ---: |
| 3 | 10 | 7 | 10 | 8 | 10 |
| 4 | 10 | 5 | 5 | 4 | 10 |
| 5 | 10 | 10 | 8 | 10 | 10 |
| 6 | 10 | 5 | 9 | 10 | 10 |
| 7 | 10 | 0 | 0 | 10 | 10 |
| 8 | 10 | 5 | 10 | 10 | 10 |

Each cell is wins out of ten on FIRE and MOSS with five different founders. Crossings cleared **186/240**. Free climb cleared **60/60** when everyone stayed together. For a challenge, use Crossings. A separate set on INK and TIDE with Oh Tipi, Sy Laas, Spai Si Meetboll and Mifu cleared **75/96** late and paired climbs. All eight seven-player late attempts there won. Both the founders and seeds changed. Seven-player late routes remain sensitive to party assignment. Scout the elite and reinforce that wing.

### Seven-player follow-up

Both variants keep the late split and use actual scouting actions on each side on floors five and seven. The seventh player reinforces the revealed elite. In the second variant, Treevor takes Steezo’s west assignment on floor seven and Steezo takes Treevor’s central spot. The other five assignments stay fixed. Each column has five founders.

| Assignment | FIRE | MOSS | INK | TIDE | Clears |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reinforce the elite | 0 | 5 | 5 | 4 | 14/20 |
| Also exchange west and centre | 5 | 5 | 5 | 4 | 19/20 |

On FIRE, the regular west fight can still cost the party the run even after the elite goes down. When choosing teams, check the two smaller groups as carefully as the one facing the elite. This is an exploratory follow-up to the original 660 trials. The 40 additional runs bring the total to **700**. The longest single fight lasted 12 turns.

### Reproduce

Run from the root with Node 24 and dependencies installed. The HTTP probe creates a private test party on the specified service.

```sh
node --experimental-strip-types --test tests/forge-weapons.test.ts tests/forge-weapon-art.test.ts
node --experimental-strip-types scripts/weapon-grips.mjs --check
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed draft
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed draft '*' 111111101
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS 3,4,5,6,7,8 early,late,rotate,pairs,free
node --experimental-strip-types scripts/forge-parties.mjs INK,TIDE 3,4,5,6,7,8 late,pairs oh_tipi,sai_laas,spai_si,fimu_yashiha
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE 7 reinforce,flank
node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 FIRE --split
```
