import {combinationFor} from './element-rules.ts';
import {getSpell,type Spell} from './spells-v20.ts';
import {towerKitLinks} from './tower-kit-links.ts';
import type {Element} from './game.ts';
import type {TowerActor,TowerRun} from './tower-v23.ts';

// Pair a field with spells that can exploit it. These are preferences among
// legal drafts, never free unlocks. The roles only separate the first offers.
const recipes:Record<string,[role:'pressure'|'control'|'shelter'|'tempo',...spells:string[]]>={
 steam:['shelter','immolate','undertow','tidal_surge','deep_freeze','cauterize'],
 magma:['pressure','grasping_roots','backdraft','raise_cairn','fire_lance','shatter'],
 arcstorm:['pressure','vacuum','flare','wind_shear','thunderclap','fire_lance'],
 solar_flare:['tempo','immolate','aegis','sunburst','fire_lance','prism_lance'],
 backdraft:['pressure','soul_chain','immolate','essence_theft','fire_lance','reap'],
 quagmire:['control','shatter','frostbite','grasping_roots','raise_cairn','deep_freeze'],
 hailcurrent:['control','vacuum','tidal_surge','gale','frostbite','wind_shear'],
 mirrorwater:['shelter','aegis','undertow','sunburst','deep_freeze','prism_lance'],
 black_ice:['control','essence_theft','frostbite','soul_chain','tidal_surge','reap'],
 sandblast:['pressure','shatter','wind_shear','grasping_roots','vacuum','thunderclap'],
 crystal_prism:['shelter','shatter','sunburst','grasping_roots','aegis','prism_lance'],
 blightsoil:['pressure','soul_chain','grasping_roots','shatter','essence_theft','reap'],
 lightbend:['tempo','wind_shear','sunburst','vacuum','prism_lance','gale'],
 shadowdraft:['control','vacuum','soul_chain','gale','essence_theft','wind_shear'],
 penumbra:['tempo','soul_chain','sunburst','aegis','essence_theft','prism_lance'],
};

// Use the same first cast and first valid partner as the recruit preview.
export function towerRecruitLink(run:Pick<TowerRun,'party'>,actor:TowerActor){
 const primary=getSpell(run.party[0].loadout[0]);
 const [link]=towerKitLinks(primary,actor.loadout);
 return link?{primary,...link}:undefined;
}

// Keep the draft's recipe stable. A pet's first trick may be a pure
// pull, in which case demonstrate another move that makes this same
// field AND can deal a centre hit. Do not promise the final damage.
export function recruitCombo(pair:ReturnType<typeof towerRecruitLink>,actor:TowerActor){
 if(!pair?.primary.damage)return;
 return actor.loadout.map(getSpell).find(spell=>spell.damage>0&&spell.range>0&&
  (spell.shape==='hex'||spell.shape==='burst')&&spell.element!==pair.primary.element&&
  towerKitLinks(pair.primary,[spell.id])[0]?.result.mask===pair.result.mask);
}

// The fork shares one shuffled deck. Deal two contrasting approaches to
// the regular room and three different fields to the harder room.
export function allyDeck(primary:Element,order:Element[]){
 const role=(other:Element)=>recipes[combinationFor([primary,other])!.id][0];
 const deck=order.filter(element=>element!==primary);
 const match=deck.findIndex(other=>role(other)!==role(deck[0])
  &&new Set(deck.slice(1).filter(e=>e!==other).map(role)).size>1);
 if(match>1)[deck[1],deck[match]]=[deck[match],deck[1]];
 return deck;
}

function castRole(s:Spell){
 return s.heal?'heal':!s.damage?'utility':s.shape==='hex'?'direct':'area';
}

export function pairedDraft(run:TowerRun,spells:Spell[]){
 const ally=run.party[1];
 const pair=ally&&towerRecruitLink(run,ally)?.result;
 const recipe=pair&&recipes[pair.id];
 if(!pair||!recipe||spells.length<2)return spells;
 // Start from the seeded legal list. Prefer a designed follow-up, then
 // either ingredient. The second offer lets the player change direction.
 // Rotate past declined techniques. When the player invests in a school,
 // give its newly attainable fifth/sixth-rank casts priority over basics.
 const techniques=recipe.slice(1);
 const offset=(run.floor-3)%techniques.length;
 const priority=(spell:Spell)=>{
  const ingredient=pair.elements.includes(spell.element);
  if(ingredient&&spell.level>=5)return 6-spell.level;
  const rank=techniques.indexOf(spell.id);
  if(rank<0)return 2+techniques.length+Number(!ingredient);
  return 2+(rank+techniques.length-offset)%techniques.length;
 };
 const best=spells.reduce((a,b)=>priority(b)<priority(a)?b:a);
 const rest=spells.filter(s=>s!==best);
 const contrast=(s:Spell)=>2*Number(castRole(s)!==castRole(best))+Number(s.element!==best.element);
 const alternative=rest.reduce((a,b)=>contrast(b)>contrast(a)?b:a);
 return [best,alternative,...rest.filter(s=>s!==alternative)];
}
