import {combinationFor, combinationMask} from './combinations-v16.ts';
import {getSpell,spellElements,type Spell} from './spells-v20.ts';

/** Plain-ground preview. Mixed fields are recomputed by the engine on the
 * actual hex. Do not promise damage, a cast order, or a particular target. */
export function towerKitLinks(spell:Spell, partnerIds:readonly string[]){
 const ours=spellElements(spell);
 const seen=new Set<number>([combinationMask(ours)]);
 return partnerIds.flatMap(id=>{
  const partner=getSpell(id);
  const theirs=spellElements(partner);
  const result=combinationFor([...ours,...theirs]);
  if(!result||seen.has(result.mask)||result.mask===combinationMask(theirs))return [];
  seen.add(result.mask);
  return [{partner,result}];
 });
}
