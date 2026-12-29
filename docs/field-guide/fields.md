# Elements, fields and statuses

<!-- guide:nav -->

[Home](../../README.md) · [Champions](champions.md) · [Spellbook](spells.md) · [Companions](companions.md) · [Fields and statuses](fields.md) · [Supplies](supplies.md)

<!-- end -->

A hex can hold **one active field**. It affects both sides. Combine the ingredients already on that hex with all arriving elements and look up the complete set below. Order and duplicates do not matter. The six base elements produce 15 pairs, 20 triples, 15 four-element fields, six five-element fields and one six-element field.

[Base elements](#base-elements) · [Pairs](#pairs) · [Triples](#triples) · [Four elements](#four-elements) · [Five elements](#five-elements) · [Six elements](#six-elements) · [Statuses](#statuses)

## Change the ground before the hit

Start with Water. Add Fire and **[Steam](#steam)** applies Wet and halves incoming spell damage on that tile, rounded up before protection. It also blocks sight *through* the tile. You can still aim directly at it. If Earth joins those ingredients, the same tile becomes **[Hot Spring](#hot-spring)**. It now slows movement, absorbs 1 ordinary spell damage, heals 1 HP and restores 1 Flux. Steam’s sight block and halving end. A Strike can still reach an adjacent occupant.

- **Ingredients.** Natural Earth and Water count for mixing even before they have a timed effect. A spell paints its whole area, including a weak burst rim. An interception can paint the meeting point instead. Worldseed clears after one resolution.
- **Damage.** A damaging hostile shot aimed directly at an occupant can earn **one extra damage** against an existing timed field missing the shot’s element. Two damaging hostile shots of different elements aimed there can also earn that point together. These bonuses never stack. A grazed tile can still form a field.
- **Duration.** In a new fight, a burst leaves three turns of colour at its centre, two on the next ring and one at the edge. The fill fades each turn. The outline keeps its element colour. Collisions count from the meeting hex. Repeated hits keep the longest timer for the same field. Single-use fields disappear after impact.
- **Timing.** The new field protects, heals or taxes the occupant where the exchange happens. Forced movement follows. Landing elsewhere can apply statuses or cleanse again. It cannot repeat the spell-phase heal. Check the final tile for hazards, springs and Penumbra’s extra AP.
- **Protection.** Forest and field cover use whichever is stronger. Piercing ignores cover and Ward but still faces damage halving and Guard. Only Steam itself blocks sight among the mixtures. Strike ignores cover and halving, though Ward and Guard can still absorb damage.
- **Movement.** Slow or Flood costs 2 effort on entry or exit. A current adds one movement effort when starting there, up to the same bonus as Haste. A slide crosses connected ice in a straight line for 1 effort. Frozen Water no longer applies Wet. Fresh ice is safe. Begin and end on the same icy hex to lose 1 HP. Even a new ice mixture on that hex keeps the cold going.
- **Hazards.** Ordinary field damage and impact with a wall or ruin share a cap of 1 HP per exchange. A movement hazard compares the starting and final hexes. A formation hazard triggers only when the field changes into that recipe. Burn and collapse are separate.

**Three ways to heal 1 HP.** Start Wet and move into Flood. Guard in place on pure Earth. Reach pure Light after starting the turn Blind, Chilled, Concussed or Rooted. Ground and spells share the same healing penalties.

**Three ways to move a rival.** Air can push or pull two steps immediately. Water force reaches 2 against Wet, Earth force reaches 2 against Concussed. Set up those marks a turn ahead. Guard resists one step and existing Anchored prevents force.

Each recipe includes a play and a response. Expand **Contributions** to see how each ingredient works. In a pair row, the extra ingredient shows one possible transformation. A different ingredient produces a different result. Quagmire stops pulls as well as pushes. Arcstorm cuts Flux recovery on formation if the occupant has an adjacent ally.

<!-- guide:fields -->

## Base elements

| Element | Active ground | Spells to try | Watch for |
| --- | --- | --- | --- |
| ![Fire](../../public/pixel/folio/mark-fire.png) <a name="fire"></a>**Fire** | Hurts its final occupant for 1 after displacement. All environmental damage shares a cap of 1 per round. | Punish a landing. Exploit an existing mark.<br>[Ember](spells.md#ember) · [Backdraft](spells.md#backdraft) · [Lightning Lance](spells.md#lightning-lance) | Wet stops Burn. Many attacks hit friends. |
| ![Water](../../public/pixel/folio/mark-water.png) <a name="water"></a>**Water** | Flooded — entering or leaving costs 2 movement. While liquid, grants Wet for 1 planning round. Start Wet and move to this flood to heal 1. | Cross a flood while Wet to heal 1.<br>[Water Jet](spells.md#water-jet) · [Cleansing Tide](spells.md#cleansing-tide) · [Frostbite](spells.md#frostbite) | Finish where you started on ice and lose 1 HP. |
| ![Earth](../../public/pixel/folio/mark-earth.png) <a name="earth"></a>**Earth** | Rough — entering or leaving costs 2 movement. Guard without changing hex to heal 1. | Guard in place on Rough to heal 1.<br>[Bulwark](spells.md#bulwark) · [Iron Rampart](spells.md#iron-rampart) · [Steel Shard](spells.md#steel-shard) | New protection cannot stop this exchange’s hits or pushes. |
| ![Air](../../public/pixel/folio/mark-air.png) <a name="air"></a>**Air** | Starting here gives +1 movement, without stacking with Haste. | Push into danger, pull out of cover, or gain a step.<br>[Gust](spells.md#gust) · [Vacuum](spells.md#vacuum) · [Tailwind](spells.md#tailwind) | Guard reduces force. Existing Anchored stops it. |
| ![Light](../../public/pixel/folio/mark-light.png) <a name="light"></a>**Light** | Grants Clarity for 1 planning round. Heal 1 if you began Blind, Chilled, Rooted or Concussed. | Mend after control and block the next one.<br>[Radiant Bolt](spells.md#radiant-bolt) · [Clear Sight](spells.md#clear-sight) · [Aegis](spells.md#aegis) | Light ground also protects enemies from control. |
| ![Dark](../../public/pixel/folio/mark-void.png) <a name="dark"></a>**Dark** | Grants Wither for 1 planning round. If already Withered, lose 1 HP here after pushes unless cleansed. | Wither weakens healing. Return visits hurt.<br>[Wither Bolt](spells.md#wither-bolt) · [Reap](spells.md#reap) · [Essence Theft](spells.md#essence-theft) | Cleanse removes Wither. Theft only takes unspent Flux. |

## Pairs

| Recipe | Tower effect | How to use it | Response |
| --- | --- | --- | --- |
| <a name="steam"></a>**Steam**<br>Fire + Water | Half spell damage · Wet · blocks sight through it<details><summary>Contributions</summary>Fire → Half spell damage<br>Water → Wet</details> | Advance through enemy spell lanes under half damage, then counter-cast. | Aim at the edge, step inside or use Strike.<br>+Air → [Geyser](fields.md#geyser) |
| <a name="magma"></a>**Magma**<br>Fire + Earth | Melts walls · slow · 1 damage<details><summary>Contributions</summary>Fire → 1 damage<br>Earth → Slow</details> | Push a foe onto lava or make its slow crossing cost a turn. | Cross before it forms or push the caster back onto it.<br>+Water → [Hot Spring](fields.md#hot-spring) |
| <a name="quagmire"></a>**Quagmire**<br>Water + Earth | Wet · slow · stops pushes<details><summary>Contributions</summary>Water → Wet<br>Earth → Slow</details> | Wet and slow a target. Line up Lightning Lance for its earlier-Wet bonus. | Attack from range. Fire turns the mud into a healing spring.<br>+Fire → [Hot Spring](fields.md#hot-spring) |
| <a name="arcstorm"></a>**Arcstorm**<br>Fire + Air | Haste · on formation take 1 and recover 1 less Flux beside an ally<details><summary>Contributions</summary>Fire → 1 on formation<br>Air → Haste</details> | Form the field under a likely landing to deal its first damage. | Leave a gap between allies. Refreshing the storm does no damage.<br>+Water → [Geyser](fields.md#geyser) |
| <a name="hailcurrent"></a>**Hailcurrent**<br>Water + Air | Slide · Chilled · stay on ice −1 HP<details><summary>Contributions</summary>Water → Slide · stay on ice −1 HP<br>Air → Chilled</details> | Lay ice across a route. Chilled reduces the next move. | Slide out next turn to avoid the cold. Clarity stops Chilled.<br>+Light → [Rainbow](fields.md#rainbow) |
| <a name="sandblast"></a>**Sandblast**<br>Earth + Air | Ignores Ward · spells cost 1 more Flux · +1 starting move<details><summary>Contributions</summary>Earth → Concussed<br>Air → +1 starting move</details> | Concuss a caster before its next plan to raise its Flux cost. | Guard still works. Strike to save Flux.<br>+Light → [Sungrass](fields.md#sungrass) |
| <a name="solar-flare"></a>**Solar Flare**<br>Fire + Light | Clarity · +1 Flux · clears Wither<details><summary>Contributions</summary>Fire → +1 Flux<br>Light → Clarity</details> | Take the field for Flux and a control-safe frontline advance. | Use direct damage or push the caster off the flare.<br>+Water → [Dawn Mist](fields.md#dawn-mist) |
| <a name="mirrorwater"></a>**Mirrorwater**<br>Water + Light | Heal 1 · Wet puts out Burn<details><summary>Contributions</summary>Water → Wet<br>Light → Heal 1</details> | Hold a contested hex. Recovery keeps your attacker in firing range. | Force them out or follow up with a spell that exploits Wet.<br>+Dark → [Moonwell](fields.md#moonwell) |
| <a name="crystal-prism"></a>**Crystal Prism**<br>Earth + Light | 1 cover now · 1 Ward next turn<details><summary>Contributions</summary>Earth → 1 cover<br>Light → 1 Ward</details> | Ward a lead caster so it can hold range through the next volley. | Strike through cover or fire a piercing spell.<br>+Air → [Sungrass](fields.md#sungrass) |
| <a name="lightbend"></a>**Lightbend**<br>Air + Light | Haste · Clarity · +1 reach from here<details><summary>Contributions</summary>Air → Haste<br>Light → Clarity</details> | Use Haste to flank into range before the next burst. | Break sight with a wall or force the caster off the tile.<br>+Earth → [Sungrass](fields.md#sungrass) |
| <a name="backdraft"></a>**Backdraft**<br>Fire + Dark | Burn · moving costs 1 HP<details><summary>Contributions</summary>Fire → Burn<br>Dark → −1 HP if moved</details> | Burn the occupant, then keep pressure on it through the next round. | Hold position to avoid the blast. Wet stops Burn.<br>+Water → [Scaldshade](fields.md#scaldshade) |
| <a name="black-ice"></a>**Black Ice**<br>Water + Dark | Slide · Rooted · stay on ice −1 HP<details><summary>Contributions</summary>Water → Slide · stay on ice −1 HP<br>Dark → Rooted</details> | Root a foe on the ice lane and aim a burst at its trapped position. | Clarity blocks Rooted. Add Light to thaw the ice.<br>+Light → [Moonwell](fields.md#moonwell) |
| <a name="blightsoil"></a>**Blightsoil**<br>Earth + Dark | Slow · Wither 2 turns · −1 HP if already Withered · −1 Flux<details><summary>Contributions</summary>Earth → Slow<br>Dark → Wither 2 turns · −1 HP if already Withered</details> | Wither a wounded target before the next healing window. | Cleanse before healing. Guard offsets the Flux loss.<br>+Water → [Gravewater](fields.md#gravewater) |
| <a name="shadowdraft"></a>**Shadowdraft**<br>Air + Dark | Blind · no downhill bonus · +1 starting move<details><summary>Contributions</summary>Air → +1 starting move<br>Dark → Blind</details> | Blind a caster, then close inside its reduced reach. | Close the gap or cast from outside the shadow.<br>+Earth → [Dustveil](fields.md#dustveil) |
| <a name="penumbra"></a>**Penumbra**<br>Light + Dark | +1 AP · springs give 2 Flux · −1 HP if Withered<details><summary>Contributions</summary>Light → 2 Flux on springs<br>Dark → −1 HP if already Withered</details> | Contest a spring for +2 Flux and spend it on a stronger cast. | Cleanse Wither before claiming the AP. A push can deny the landing.<br>+Fire → [Ghostfire](fields.md#ghostfire) |

## Triples

| Recipe | Tower effect | How to use it | Response |
| --- | --- | --- | --- |
| <a name="hot-spring"></a>**Hot Spring**<br>Fire + Water + Earth | Slow · 1 cover · +1 HP · +1 Flux<details><summary>Contributions</summary>Fire → +1 Flux<br>Water → Heal 1<br>Earth → Slow · 1 cover</details> | Hold a slow crossing under cover. Recovery keeps your attacker there. | Strike through cover or drag the occupant out before the next heal. |
| <a name="geyser"></a>**Geyser**<br>Fire + Water + Air | +1 move · Wet · −1 HP if moved<details><summary>Contributions</summary>Fire → 1 if moved<br>Water → Wet<br>Air → +1 starting move</details> | Make a foe cross the lane. Arrivals take the field’s damage. | Stay put to avoid the arrival hit. A push can still trigger it. |
| <a name="glasswind"></a>**Glasswind**<br>Fire + Earth + Air | 1 cover · Concussed · −1 HP on formation<details><summary>Contributions</summary>Fire → 1 on formation<br>Earth → 1 cover<br>Air → Concussed</details> | Hit with Strike while cover protects the concussed caster. | Strike through cover while Concussion makes spells expensive. |
| <a name="siltstream"></a>**Siltstream**<br>Water + Earth + Air | Slow · Wet · Haste<details><summary>Contributions</summary>Water → Wet<br>Earth → Slow<br>Air → Haste</details> | Tax the enemy crossing. Use Haste to flank into spell range. | Guard the exit. Haste helps the next step out of the mud. |
| <a name="dawn-mist"></a>**Dawn Mist**<br>Fire + Water + Light | Half spell damage · Cleanse · Wet<details><summary>Contributions</summary>Fire → Half spell damage<br>Water → Wet<br>Light → Cleanse</details> | Cleanse your lead and cross spell lanes under half damage. | Use Strike. The mist protects against spells and clears ailments. |
| <a name="hearthstone"></a>**Hearthstone**<br>Fire + Earth + Light | +1 HP · +1 Flux · Anchored<details><summary>Contributions</summary>Fire → +1 Flux<br>Earth → Anchored<br>Light → Heal 1</details> | Anchor a frontliner on the firing hex and heal it there. | Burst the occupant now. Anchored stops the next push. |
| <a name="lifeclay"></a>**Lifeclay**<br>Water + Earth + Light | Slow · +1 HP · 1 Ward<details><summary>Contributions</summary>Water → Heal 1<br>Earth → Slow<br>Light → 1 Ward</details> | Ward a damaged caster, heal it, then answer from a stable lane. | Strike before the new Ward takes effect. |
| <a name="sunstorm"></a>**Sunstorm**<br>Fire + Air + Light | +1 Flux · Blind · −1 HP on formation<details><summary>Contributions</summary>Fire → 1 on formation<br>Air → Blind<br>Light → +1 Flux</details> | Trade reach for Flux. Move close before spending it. | Keep your distance until Blind wears off. |
| <a name="rainbow"></a>**Rainbow**<br>Water + Air + Light | +1 move · +1 HP · Wet<details><summary>Contributions</summary>Water → Wet<br>Air → +1 starting move<br>Light → Heal 1</details> | Take the extra step while healing your lead through the approach. | Block the exit with a wall before the healed fighter can sprint. |
| <a name="sungrass"></a>**Sungrass**<br>Earth + Air + Light | +1 move · 1 cover · Clarity<details><summary>Contributions</summary>Earth → 1 cover<br>Air → +1 starting move<br>Light → Clarity</details> | Use its speed and cover to take a firing lane first. | Close to melee. Cover does not reduce a Strike. |
| <a name="scaldshade"></a>**Scaldshade**<br>Fire + Water + Dark | Half spell damage · Wet · Wither · Already Withered −1 HP<details><summary>Contributions</summary>Fire → Half spell damage<br>Water → Wet<br>Dark → Wither · −1 HP if already Withered</details> | Cut the target’s healing. It also takes half spell damage. | Strike through the mist before Wither expires. |
| <a name="cinderbog"></a>**Cinderbog**<br>Fire + Earth + Dark | Slow · −1 Flux · −1 HP if moved<details><summary>Contributions</summary>Fire → 1 if moved<br>Earth → Slow<br>Dark → −1 Flux</details> | Bait or pull a foe onto the slow, burning arrival hex. | Stand still. A pull into the bog can still hurt. |
| <a name="gravewater"></a>**Gravewater**<br>Water + Earth + Dark | Flood · 1 cover · Cleanse · −1 Flux<details><summary>Contributions</summary>Water → Flood · Cleanse<br>Earth → 1 cover<br>Dark → −1 Flux</details> | Cross the slow water, cleanse control, and press into spell range. | Use direct damage while the flood clears incoming ailments. |
| <a name="ashwing"></a>**Ashwing**<br>Fire + Air + Dark | Burn · Haste · Already Withered −1 HP<details><summary>Contributions</summary>Fire → Burn<br>Air → Haste<br>Dark → −1 HP if already Withered</details> | Use Haste to breach range. Weigh that push against Burn’s HP cost. | Soak the runner to stop Burn or wall off their flank. |
| <a name="rimeveil"></a>**Rimeveil**<br>Water + Air + Dark | Slide · Haste · Blind · Stay on ice −1 HP<details><summary>Contributions</summary>Water → Slide · stay on ice −1 HP<br>Air → Haste<br>Dark → Blind</details> | Blind a caster, then use the ice lane to close on its short reach. | Aim along the ice lane. Clarity prevents Blind. |
| <a name="dustveil"></a>**Dustveil**<br>Earth + Air + Dark | Slow · Half spell damage · Blind<details><summary>Contributions</summary>Earth → Slow<br>Air → Half spell damage<br>Dark → Blind</details> | Hold a slow, sheltered lane. Make rivals attack across open ground. | Use Strike or force the occupant off the sheltered lane. |
| <a name="ghostfire"></a>**Ghostfire**<br>Fire + Light + Dark | −1 Flux · Clarity · −1 HP<details><summary>Contributions</summary>Fire → 1 damage<br>Light → Clarity<br>Dark → −1 Flux</details> | Stand in the heat for Clarity or push an enemy onto it. | Use damage instead of control. Knock the target onto the flames. |
| <a name="moonwell"></a>**Moonwell**<br>Water + Light + Dark | +1 HP · −1 Flux · Clarity<details><summary>Contributions</summary>Water → Heal 1<br>Light → Clarity<br>Dark → −1 Flux</details> | Put it under a spell-heavy foe. The Flux tax can price out a cast. | Force the occupant out after the Flux tax and before the next heal. |
| <a name="tombglass"></a>**Tombglass**<br>Earth + Light + Dark | 2 cover · 1 Ward · Wither · Already Withered −1 HP<details><summary>Contributions</summary>Earth → 2 cover<br>Light → 1 Ward<br>Dark → Wither · −1 HP if already Withered</details> | Use the heavy cover when you can afford weaker healing. | Pierce the cover while Wither weakens healing. |
| <a name="starless-wind"></a>**Starless Wind**<br>Air + Light + Dark | −1 Flux · Haste · Clarity<details><summary>Contributions</summary>Air → Haste<br>Light → Clarity<br>Dark → −1 Flux</details> | Take Haste for a flank. Use the Flux tax to weaken a reply. | Use the extra movement to reach melee and conserve Flux. |

## Four elements

| Recipe | Tower effect | How to use it | Response |
| --- | --- | --- | --- |
| <a name="weatherfront"></a>**Weatherfront**<br>Fire + Water + Earth + Air | +1 move · 1 cover · Wet · −1 HP on formation<details><summary>Contributions</summary>Fire → 1 on formation<br>Water → Wet<br>Earth → 1 cover<br>Air → +1 starting move</details> | Form it beneath a foe for damage, then use Current to press forward. | Cross after it forms. Refreshes cannot repeat the shock. |
| <a name="sunforge"></a>**Sunforge**<br>Fire + Water + Earth + Light | 1 cover · Cleanse · +1 Flux · Wet<details><summary>Contributions</summary>Fire → +1 Flux<br>Water → Wet<br>Earth → 1 cover<br>Light → Cleanse</details> | Cleanse your lead, recover Flux, and keep the attack moving. | Push the caster out before the next cleanse and refill. |
| <a name="stormglass"></a>**Stormglass**<br>Fire + Water + Air + Light | Half spell damage · Wet · Haste · Clarity<details><summary>Contributions</summary>Fire → Half spell damage<br>Water → Wet<br>Air → Haste<br>Light → Clarity</details> | Sprint through the mist with Clarity to prevent a root. | Strike through the mist before Haste lets the runner escape. |
| <a name="brass-canopy"></a>**Brass Canopy**<br>Fire + Earth + Air + Light | +1 move · 1 cover · +1 Flux · 1 Ward<details><summary>Contributions</summary>Fire → +1 Flux<br>Earth → 1 cover<br>Air → +1 starting move<br>Light → 1 Ward</details> | Take the firing lane under cover and use Flux to sustain casts. | Pierce the canopy or pull its occupant out of cover. |
| <a name="cloudgarden"></a>**Cloudgarden**<br>Water + Earth + Air + Light | 1 cover · +1 HP · Haste · Clarity<details><summary>Contributions</summary>Water → Heal 1<br>Earth → 1 cover<br>Air → Haste<br>Light → Clarity</details> | Heal the lead, then use Haste to close for a burst. | Block the runner’s next landing with a wall. |
| <a name="obsidian-mire"></a>**Obsidian Mire**<br>Fire + Water + Earth + Dark | Flood · 2 cover · Wither · −1 HP on formation · Already Withered −1 HP<details><summary>Contributions</summary>Fire → 1 on formation<br>Water → Flood<br>Earth → 2 cover<br>Dark → Wither · −1 HP if already Withered</details> | Choke the crossing and shelter your flank from return fire. | Strike through the heavy cover. The mud makes retreat costly. |
| <a name="black-squall"></a>**Black Squall**<br>Fire + Water + Air + Dark | +1 move · Wet · Wither · −1 HP if moved · Already Withered −1 HP<details><summary>Contributions</summary>Fire → 1 if moved<br>Water → Wet<br>Air → +1 starting move<br>Dark → Wither · −1 HP if already Withered</details> | Wither the target, then displace it across the hazardous route. | Stay put and cleanse Wither before healing. |
| <a name="hollow-furnace"></a>**Hollow Furnace**<br>Fire + Earth + Air + Dark | +1 move · −1 Flux · Concussed · −1 HP on formation<details><summary>Contributions</summary>Fire → 1 on formation<br>Earth → Concussed<br>Air → +1 starting move<br>Dark → −1 Flux</details> | Concuss a caster. Form the field under a foe for first-hit damage. | Wait out the first spark and Guard to fund the next spell. |
| <a name="peatstorm"></a>**Peatstorm**<br>Water + Earth + Air + Dark | Slow · −1 Flux · Wet · Haste<details><summary>Contributions</summary>Water → Wet<br>Earth → Slow<br>Air → Haste<br>Dark → −1 Flux</details> | Slow the crossing and tax the Flux of a caster forced to hold it. | Guard to recover Flux before crossing the slow lane. |
| <a name="eclipse-spring"></a>**Eclipse Spring**<br>Fire + Water + Light + Dark | +1 HP · +1 Flux · Blind · −1 HP<details><summary>Contributions</summary>Fire → 1 damage<br>Water → Heal 1<br>Light → +1 Flux<br>Dark → Blind</details> | Pressure the spring occupant with heat. Occupy it for healing and Flux. | Push the foe onto the heat after the healing window. |
| <a name="mourning-sun"></a>**Mourning Sun**<br>Fire + Earth + Light + Dark | +1 Flux · Anchored · 2 Ward · Wither · Already Withered −1 HP<details><summary>Contributions</summary>Fire → +1 Flux<br>Earth → Anchored<br>Light → 2 Ward<br>Dark → Wither · −1 HP if already Withered</details> | Trade weaker healing for a strong Ward. | Use piercing attacks while Wither limits the next heal. |
| <a name="stillwater"></a>**Stillwater**<br>Water + Earth + Light + Dark | Slide · 1 cover · Cleanse · −1 Flux · Stay on ice −1 HP<details><summary>Contributions</summary>Water → Slide · stay on ice −1 HP<br>Earth → 1 cover<br>Light → Cleanse<br>Dark → −1 Flux</details> | Cleanse your lead, then use the ice lane to flank into range. | Target the end of the slide with damage instead of control. |
| <a name="ghoststorm"></a>**Ghoststorm**<br>Fire + Air + Light + Dark | Half spell damage · Haste · 1 Ward · Blind<details><summary>Contributions</summary>Fire → Half spell damage<br>Air → Haste<br>Light → 1 Ward<br>Dark → Blind</details> | Close under spell shelter, then Strike despite Blind. | Close to Strike while Blind limits their reply. |
| <a name="mooncurrent"></a>**Mooncurrent**<br>Water + Air + Light + Dark | Slide · +1 Flux · Haste · Blind · Stay on ice −1 HP<details><summary>Contributions</summary>Water → Slide · stay on ice −1 HP<br>Air → Haste<br>Light → +1 Flux<br>Dark → Blind</details> | Cross the ice lane to flank. The Flux gain funds the next cast. | Cut off the ice exit before the caster can spend the extra Flux. |
| <a name="duskwood"></a>**Duskwood**<br>Earth + Air + Light + Dark | +1 move · 1 cover · −1 Flux · 2 Flux on springs<details><summary>Contributions</summary>Earth → 1 cover<br>Air → +1 starting move<br>Light → 2 Flux on springs<br>Dark → −1 Flux</details> | Push a caster off a spring to deny the recovery that offsets the tax. | Push the occupant off the spring to deny the final payout. |

## Five elements

| Recipe | Tower effect | How to use it | Response |
| --- | --- | --- | --- |
| <a name="summerheart"></a>**Summerheart**<br>Fire + Water + Earth + Air + Light | +1 move · 1 cover · +1 HP · +1 Flux · 1 Ward<details><summary>Contributions</summary>Fire → +1 Flux<br>Water → Heal 1<br>Earth → 1 cover<br>Air → +1 starting move<br>Light → 1 Ward</details> | Take the extra step under healing and Ward to reach firing range. | Fire before the Ward arrives or pierce it next turn. |
| <a name="black-weather"></a>**Black Weather**<br>Fire + Water + Earth + Air + Dark | Slow · Half spell damage · −1 Flux · Haste · −1 HP if moved<details><summary>Contributions</summary>Fire → 1 if moved<br>Water → Half spell damage<br>Earth → Slow<br>Air → Haste<br>Dark → −1 Flux</details> | Stand still under spell shelter. Force a foe to move for damage. | Hold still to avoid the hit. Strike to save Flux. |
| <a name="amber-vigil"></a>**Amber Vigil**<br>Fire + Water + Earth + Light + Dark | Half spell damage · Cleanse · −1 Flux · Wet · Anchored<details><summary>Contributions</summary>Fire → Half spell damage<br>Water → Wet<br>Earth → Anchored<br>Light → Cleanse<br>Dark → −1 Flux</details> | Anchor your frontliner against pulls. Cleanse it before the attack. | Guard to offset the tax. Incoming control is cleansed. |
| <a name="dreaming-sky"></a>**Dreaming Sky**<br>Fire + Water + Air + Light + Dark | +1 HP · +1 Flux · Haste · 1 Ward · Blind<details><summary>Contributions</summary>Fire → +1 Flux<br>Water → Heal 1<br>Air → Haste<br>Light → 1 Ward<br>Dark → Blind</details> | Trade reach for a healed, faster close-in attack. | Back away. Blind shortens the runner’s reach. |
| <a name="nightglass"></a>**Nightglass**<br>Fire + Earth + Air + Light + Dark | +1 move · 2 cover · −1 Flux · 1 Ward · −1 HP<details><summary>Contributions</summary>Fire → 1 damage<br>Earth → 2 cover<br>Air → +1 starting move<br>Light → 1 Ward<br>Dark → −1 Flux</details> | Push or bait a foe onto the hazard while your lead uses the cover. | Strike through cover. Push a rival onto the damaging glass. |
| <a name="elder-grove"></a>**Elder Grove**<br>Water + Earth + Air + Light + Dark | Slow · +1 HP · 2 Flux on springs · Haste · Already Withered −1 HP<details><summary>Contributions</summary>Water → Heal 1<br>Earth → Slow<br>Air → Haste<br>Light → 2 Flux on springs<br>Dark → −1 HP if already Withered</details> | Hold a spring with a frontliner. Heal and refill before the next cast. | Displace the healer before the spring pays out. |

## Six elements

| Recipe | Tower effect | How to use it | Response |
| --- | --- | --- | --- |
| <a name="worldseed"></a>**Worldseed**<br>Fire + Water + Earth + Air + Light + Dark | 1 cover · Half spell damage · Cleanse · +1 Flux · Haste · Once<details><summary>Contributions</summary>Fire → +1 Flux<br>Water → Half spell damage<br>Earth → 1 cover<br>Air → Haste<br>Light → Cleanse<br>Dark → Disperses on impact</details> | Use its one-exchange shelter to cleanse, advance, and fund the next volley. | Strike now. The field disperses on impact. |

<!-- end -->

## Statuses

Fresh **Clarity** stops incoming control straight away. Newly cast **Ward** and **Anchored** start protecting on the next exchange. Refreshing a status keeps the stronger power and longer remaining duration of the applications. The two values do not add together.

<!-- guide:statusTable -->

| Status | Duration | Effect |
| --- | --- | --- |
| ♨ **Burn** | 1–4 rounds | Take 1 damage per power at the next exchange. Wet or cleansing removes Burn before it deals damage. |
| ≈ **Wet** | 1–4 rounds | Removes existing and incoming Burn. Enables bonus damage from spells that require Wet. Magical liquid Water grants Wet for one round. Ice does not. Moving into Flood heals 1. Water force reaches 2 against Wet. |
| ❄ **Chilled** | 1 round | Movement drops from 4 to 3 effort next round. Casting is unaffected. |
| ⌘ **Rooted** | 1 round | No movement next round. Casting and Guard still work. Grants Resolve against repeated control. |
| ✦ **Concussed** | 1 round | Spells cost 1 extra Flux next round. Movement and Guard are unaffected. Earth force reaches 2 against you. Cleanse removes the mark. |
| ◌ **Blind** | 1 round | Spell reach drops by 1 next round, to a minimum of 1. Self-targeted spells remain self-targeted. |
| ◇ **Ward** | 1–4 rounds | Absorbs ordinary spell damage and then any Strike damage using the same pool. Guard blocks first. In new Tower climbs, unused Ward lasts until its timer ends. Piercing spells bypass it. A new Ward starts next round. |
| ☼ **Clarity** | 1–4 rounds | Blocks new Blind, Rooted, Chilled and Concussed, including this round. Does not remove existing effects. |
| ▰ **Anchored** | 1–4 rounds | Blocks pushes and pulls. You can still move voluntarily. New Anchored starts next round. |
| » **Haste** | 1–4 rounds | Gain 1 movement effort next round. Rooted still prevents movement. Chilled plus Haste gives 4 effort. |
| † **Wither** | 1–4 rounds | Reduce total healing received by 1 per power, starting next round. Cleansing removes it before healing is calculated. Lose 1 HP on Gloom if already Withered. Cleanse protects you. |
| ◆ **Resolve** | 2 rounds | Blocks new Blind, Rooted, Chilled and Concussed after receiving control. Does not remove the current effect. |

<!-- end -->

**Cleanse** removes Burn, Wither and the four control effects. It blocks incoming ailments in that exchange except Cauterize’s deliberate Burn. Wet can still prevent that Burn. An existing Wither reduces aggregate healing once. In full Tower fights healing falls by 1 from round 5, by 2 from round 7 and by 3 from round 10. Subtract it once per fighter across all healing sources. Opening duels and earlier saves in progress keep −1 on round 6 and −2 on round 9.

**Firefly Flash** can Blind a rival in the centre or inner ring before its own fresh Light supplies Clarity. Light already there, friendly Light, Clarity, Resolve or a cleanse can still protect the rival. Its outer rim cannot apply direct Blind.

[Return to pairs](#pairs) · [Find a technique](spells.md) · [Check supplies](supplies.md)

These are current Tower rules. The [field registry](../../lib/combinations-v16.ts) supplies ingredients, the [combat reference](../../lib/combat-reference.ts) suggests plays, the [Tower field rules](../../lib/tower-elements.ts) describe effects and responses, and the [resolver](../../lib/tactics-v22.ts) determines timing. Other modes and earlier saves can resolve a combination differently.
