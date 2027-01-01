# Expedition 110 · Who needs a hand?

[Play TIDE](https://hex.iffyotp.chatgpt.site/tower?seed=TIDE) · [Player guide](../README.md#scout-together) · [Run records](expedition-v110.csv)

## One decision on TIDE

Try floor 6 with eight players. Three friends pick West, three pick Centre, and two pick East. Scout before pressing **Ready**. West is camp. East has three rivals. A camper who can reach East gets **Reinforce East · 2 → 3**. Pressing it changes just that player’s pick. The other five players in the two fights keep their plans. The volunteer can meet the others at Centre next floor.

![The available volunteer sees the risk and the two choices](expedition/reinforce.png)

| Plan | Camp / Centre / Elite | Past floor 6 | Won the tower | Won without a knockout |
| --- | --- | ---: | ---: | ---: |
| Fixed early picks, no scouting | 3 / 3 / 2 | 16 | 16 | 0 |
| Same picks, scout and survey, decline the transfer | 3 / 3 / 2 | 1 | 1 | 0 |
| Same scouts, accept one transfer | 2 / 3 / 3 | 39 | 39 | 37 |
| Replan at each crossing after scouting | 1 / 4 / 3 | 39 | 39 | 39 |

Each row rotates all 39 leaders with seven fixed companions. The two middle rows have identical floor logs through floor 5 and spend the same five clues. The second player changes paths on floor 6, then takes a legal return through Centre on 7. The last row changes earlier choices too. It is a different strategy.

**Why did scouting alone do worse?** The automated party keeps its attacks fixed and sends aid at the first opportunity. Revealed orders affect who receives it. In the S. Wayne run, camp sent the first shield to Centre without a survey and to East with it. Both choices left two players in the elite fight. A report is an opportunity to change the plan. There is no bonus to attack power for reading it. The distribution of players matters even when everyone has the same information.

## Combat and cooperation

- **Take different questions.** The suggested scouts cover different reachable doors. Players can decline. Someone racing to an already revealed clue keeps their scout. Only reported facts affect suggestions.
- **Count actual fighters.** Faded portraits are suggestions, solid portraits are picks and a check marks a commitment. A lone player’s recruit can already be filling the second spot.
- **Make the second look count.** Survey gives another opening plan. When all are known, it looks for an additional plan on turn 2. A completely unused rescue shield leaves 1 Ward next turn. New parties get these rules. Existing saves retain their old rules.
- **Meet a shot halfway.** A disclosed Ember is about to knock out Steezo. Pick Water Jet. The line shows the Steam collision and the preview shows Steezo surviving on 2 HP. Click to aim. You can undo it. A known rescue takes priority over an ordinary combination. Unseen orders can change the outcome.

![One meeting point and the predicted effect on Steezo](expedition/counter.png)

## Balance checks

Each column has 18 attempts per party size, using six seeds, the same three leaders, default signs, the same automated combat policy and the first available non-spell reward. **Team** follows the highlighted scouts and route choices from floor 3. **Scouted** replans at crossings. **Early** and **Free** use fixed routes. The enemies, terrain and loot for each door stay fixed across headcounts.

| Players | Early | Scouted | Free | Team | Team wins without a knockout |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 14 | 12 | 13 | 14 | 9 |
| 3 | 18 | 18 | 16 | 18 | 13 |
| 4 | 17 | 16 | 18 | 18 | 16 |
| 5 | 17 | 18 | 17 | 18 | 16 |
| 6 | 14 | 18 | 17 | 18 | 9 |
| 7 | 15 | 18 | 17 | 18 | 17 |
| 8 | 16 | 18 | 16 | 18 | 18 |
| All | 111 | 118 | 114 | 122 | 98 |

The 378 matched attempts produced 343 wins on both v109 and v110. Two six-player early splits on TIDE improved, while two larger early splits lost. Following all cues cleared 122 of 126, including every group of three or more. Duos lost four attempts, one on floor 6 and three on floor 8. Solo cleared 63 of 78 attempts across FIRE and TIDE. These are deterministic regression examples. Repeated seeds and companions limit variation, and these results cannot predict player win rates or establish the ideal difficulty.

There were 738 v110 simulation attempts and 378 v109 controls. The 39 early cases in the focused TIDE comparison include three repeated controls. The CSV uses zero-based seats and separate rows for those repeated trials. Each attempt ends at victory or defeat.

## Reproduce

From the repository root with dependencies installed, run the following in PowerShell. Use revision `fd0a97d` for the early, scouted and free baseline.

```powershell
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 early,scouted,free juul_i_yaina,oh_tipi,fimu_yashiha default --read
node --experimental-strip-types scripts/forge-parties.mjs FIRE,MOSS,INK,TIDE,CRAG,GALE 2,3,4,5,6,7,8 team juul_i_yaina,oh_tipi,fimu_yashiha default --read
node --experimental-strip-types scripts/forge-climbs.mjs FIRE,TIDE 1 mixed draft '*' 111111111 steezo default --read
$leaders = 'oh_tipi,s_wayne,red_baron,grace_reava,wa_bidi,steezo,treevor_mason,oll_i,fluup,nico_lai,spai_si,leaf_hidden,ha_rekt,dr_apex,haara,hesus_christo,grimm_bow,biggy_bob,jan_wicked,ba_djoh,urzh,donnok,djonah_thaan,luuh_i_zeh,juul_i_yaina,faab_i_yaina,joh_haynes,h_le_ne,fimu_yashiha,sai_laas,anh_kaah,crokeh_taas,pah_ulusz,kirtap_reburg,der_scheer,dash_kins,ler_ahh,maar_ihk,din_ihs'
node --experimental-strip-types scripts/forge-parties.mjs TIDE 8 early,hold,volunteer,scouted $leaders default --read
```

With a local server listening on port 5173, run `node --experimental-strip-types scripts/forge-http.mjs http://127.0.0.1:5173 8 TIDE --guided`. Eight separately authenticated clients finished nine floors in 54 combined room rounds. The run covered 492 orders, 21 scouts, seven shared surveys, six shields, two trades and 64 reward claims. These clients test the network protocol. The screenshots come from the separate desktop WebView checks.

## Art and playback

[SpriteGen](spritegen.md) packs 39 champions × six facings × five actions × 16 frames. Shared lighting ties together portraits, sprites and three spirit guides. Keep the actors readable against quieter stone, with shadows underfoot and one marker for a projectile collision. The 39 combat sheets went from 18,786,630 bytes to 11,773,912 bytes. Portraits grew by about 1.16 MB. Playback tests exercise speed changes, muting, skipping and pausing. They do not measure perceived audio quality.
