/** Rules 11 carries story-earned affinities into a match as a fixed allocation. */
import {CHAMPIONS as ORIGINAL_CHAMPIONS,type Champion} from './roster-v7.ts';
import type {Element} from './game.ts';
export type {Champion} from './roster-v7.ts';

export const STARTING_AFFINITY_POINTS=5;
export const MAX_AFFINITY_ELEMENTS=3;
export const ADVANCED_AFFINITY_THRESHOLD=3;
export const MAX_AFFINITY_LEVEL=6;
export const MAX_AFFINITY_POINTS=MAX_AFFINITY_ELEMENTS*MAX_AFFINITY_LEVEL;
export type AffinityAllocation=Partial<Record<Element,number>>;
const ELEMENT_IDS:readonly Element[]=['fire','water','earth','air','light','dark'];

export function affinityTotal(allocation:AffinityAllocation):number {
  return Object.values(allocation).reduce((sum,points)=>sum+(points??0),0);
}

/** Unspent points are implicit; this validator never fills or reallocates them. */
export function validateAffinityAllocation(input:unknown,totalMax:number):AffinityAllocation {
  if(!Number.isSafeInteger(totalMax)||totalMax<0)throw new Error('Affinity budget must be a nonnegative whole number.');
  if(!input||typeof input!=='object'||Array.isArray(input)||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new Error('Choose an affinity allocation.');
  const entries=Object.entries(input);
  if(entries.length>MAX_AFFINITY_ELEMENTS)throw new Error('A character can have at most 3 different elements.');
  let spent=0;
  for(const [element,points] of entries){
    if(!ELEMENT_IDS.includes(element as Element)||!Number.isInteger(points)||points<1||points>MAX_AFFINITY_LEVEL)throw new Error('Affinity levels must be whole numbers from 1 to 6 for known elements; omit unused elements.');
    spent+=points;
  }
  if(spent>totalMax)throw new Error(`This character has ${totalMax} affinity points available.`);
  return Object.fromEntries(entries) as AffinityAllocation;
}

/** Preserve original element membership; the additional point strengthens the primary element. */
export const CHAMPIONS:Champion[]=ORIGINAL_CHAMPIONS.map(champion=>({
  ...champion,
  affinities:{...champion.affinities,[champion.element]:(champion.affinities[champion.element]??0)+1},
}));

// Additional playable characters never enter the original seeded story pools.
// Keep the saved object and signature keys. The public name, invitation
// spelling and artwork are independent of these long-lived identifiers.
export const MUUN_SHEYN:Champion = {
  id:'anh_kaah',name:'Muun Sheyn',race:'sylph',body:'small',element:'earth',
  affinities:{earth:3,light:1,air:1},sprite:'/pixel/champions/muun_sheyn.png',portrait:'/pixel/champions/muun_sheyn.png',
  description:'She spins moonstone into a shield for friends. A flick of her wing sends rivals flying.'
};
export const championSlug=(id:string)=>id===MUUN_SHEYN.id?'muun_sheyn':id;
export const championKey=(slug:string)=>slug==='muun_sheyn'?MUUN_SHEYN.id:slug;
export const CROKEH_TAAS:Champion = {
  id:'crokeh_taas',name:'Crokeh Taas',race:'frogfolk',body:'small',element:'light',
  affinities:{light:3,fire:2},sprite:'/pixel/champions/crokeh_taas.png',portrait:'/pixel/champions/crokeh_taas.png',
  description:'He swings a lantern full of fireflies. The flash blinds rivals and feeds allies Flux.'
};
export const PAH_ULUSZ:Champion = {
  id:'pah_ulusz',name:'Pah Ulusz',race:'werewolf',body:'large',element:'dark',
  affinities:{dark:3,earth:2},sprite:'/pixel/champions/pah_ulusz.png',portrait:'/pixel/champions/pah_ulusz.png',
  description:'He pins a shadow to the ground with one claw. By the time it comes loose, he’s there.'
};
export const EXTRA_CHAMPIONS=[MUUN_SHEYN,CROKEH_TAAS,PAH_ULUSZ];
export function getChampion(id:string):Champion {
  const guest=EXTRA_CHAMPIONS.find(c=>c.id===id);
  if(guest)return guest;
  const champion=CHAMPIONS.find(entry=>entry.id===id);
  if(!champion)throw new Error('Unknown champion.');
  return champion;
}

/** Story investment can add to a champion's identity, never remove its starting affinities. */
export function validateChampionAffinities(id:string,input:unknown,totalMax=MAX_AFFINITY_POINTS):AffinityAllocation {
  const champion=getChampion(id),affinities=validateAffinityAllocation(input,totalMax);
  for(const [element,starting] of Object.entries(champion.affinities))if((affinities[element as Element]??0)<(starting??0))throw new Error('Starting affinity points cannot be removed or reassigned.');
  return affinities;
}

export function teamAffinityTotal(roster:readonly string[],allocations:Readonly<Record<string,AffinityAllocation>>={}):number {
  return roster.reduce((sum,id)=>sum+affinityTotal(validateChampionAffinities(id,allocations[id]??getChampion(id).affinities)),0);
}

/** A predictable opponent build: develop its primary, then its native support elements. */
export function allocateAffinityBudget(championId:string,budget:number):AffinityAllocation {
  if(!Number.isSafeInteger(budget)||budget<STARTING_AFFINITY_POINTS||budget>MAX_AFFINITY_POINTS)throw new Error('Affinity budget must be a whole number from 5 to 18.');
  const champion=getChampion(championId),allocation:AffinityAllocation={...champion.affinities};
  const native=ELEMENT_IDS.filter(element=>element!==champion.element&&(allocation[element]??0)>0).sort((a,b)=>(allocation[b]??0)-(allocation[a]??0)||ELEMENT_IDS.indexOf(a)-ELEMENT_IDS.indexOf(b));
  const elements=[champion.element,...native,...ELEMENT_IDS.filter(element=>!allocation[element])].slice(0,MAX_AFFINITY_ELEMENTS);
  let remaining=budget-affinityTotal(allocation);
  for(const element of elements){
    const added=Math.min(remaining,MAX_AFFINITY_LEVEL-(allocation[element]??0));
    if(added>0)allocation[element]=(allocation[element]??0)+added;
    remaining-=added;
  }
  return validateChampionAffinities(championId,allocation,budget);
}
