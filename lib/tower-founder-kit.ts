import type {AffinityAllocation} from './roster-v13.ts';
import {spellAccess,spellCost} from './spells-v20.ts';

// Keep each founder's opening move, signature and five-point distribution.
// Each swap gives a second element a damaging projectile. A hybrid bolt
// lets a support specialist fire into a scrum without hurting a teammate.
// Apply only to new Tower founders, after the second school moves to slot 2.
const exchanges:Readonly<Record<string,readonly [string,string]>>={
 // Grace can lay a flood across a lane, then push someone into it. Mend
 // keeps her Light school available after the opening duels.
 grace_reava:['cleansing_tide','water_jet'],
 // Haara retains Tailwind, her rescue pull, and Sunlit Pace. Add a precise
 // push so she can make space even when a friend needs no healing.
 haara:['mend','gust'],
 // Leaf keeps the cleanse and Bulwark. Light can now protect friends
 // standing in the same splash as a rival.
 leaf_hidden:['mend','radiant_bolt'],
 // Quiet Circuit and Aegis support the group while Lightning Flash blinds.
 nico_lai:['mend','radiant_bolt'],
 // Faab keeps Mend and Aegis in reserve. The bolt replaces the second
 // dedicated heal, after the opening duels.
 faab_i_yaina:['cauterize','radiant_bolt'],
 // Shadow Budget already steals Flux. Keep Siphon and Clear Sight, then
 // allow Wayne to switch to Light when a teammate needs a hand.
 s_wayne:['essence_theft','radiant_bolt'],
};

export function founderKit(id:string,loadout:readonly string[],affinities:AffinityAllocation):string[]{
 const result=[...loadout],pair=exchanges[id];
 if(!pair)return result;
 const [from,to]=pair,slot=result.indexOf(from);
 if(slot>0&&!result.includes(to)&&spellAccess(id,to,affinities).unlocked&&spellCost(id,to,affinities)<=6)
  result[slot]=to;
 return result;
}
