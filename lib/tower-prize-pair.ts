import {combinationMask,type CombinationDefinition} from './element-rules.ts';
import {availableSpellIds,effectiveSpell,getSignature,getSpell,spellAccess,spellElements,type Spell} from './spells-v20.ts';
import {towerKitLinks} from './tower-kit-links.ts';
import type {TowerActor,TowerRun} from './tower-v23.ts';

type Party=Pick<TowerRun,'party'|'learnedSpells'>;
type Kit={actor:TowerActor;spells:Spell[]};

function equipped(actor:TowerActor,library:string[]):Kit{
 const ids=actor.creatureId?actor.loadout:availableSpellIds(actor.championId,actor.loadout,actor.affinities,library);
 const spells=ids.map(id=>effectiveSpell(actor.championId,id,actor.affinities)).filter(s=>s.cost<=(actor.maxFlux??6));
 return {actor,spells};
}

const selfOnly=(s:Spell)=>s.shape==='hex'&&s.range===0;
const partnersFor=(spell:Spell,allies:Kit[])=>allies.flatMap(ally=>
 ally.spells.filter(candidate=>!selfOnly(spell)||!selfOnly(candidate)).map(candidate=>candidate.id)
);

// A mixed creature cast can supply a field by itself. A pair needs different
// casters. Neither a second slot on the same actor nor a one-use scroll counts.
function kitFields(team:Kit[]){
 const fields=new Set<number>();
 for(const [index,member] of team.entries()){
  const allies=team.slice(index+1);
  for(const spell of member.spells){
   fields.add(combinationMask(spellElements(spell)));
   for(const link of towerKitLinks(spell,partnersFor(spell,allies)))fields.add(link.result.mask);
  }
 }
 return fields;
}

/** One plain-ground example for a spell prize. Without a chosen slot this
 * describes an option if equipped, never an automatic edit to the loadout. */
export function prizePair(run:Party,casterId:string,spellId:string,swapId?:string){
 const actor=run.party.find(a=>a.id===casterId&&a.hp>0);
 if(!actor||actor.creatureId||swapId&&(!actor.loadout.includes(swapId)||getSignature(actor.championId).id===spellId))return;
 const library=[...run.learnedSpells,spellId];
 const found=effectiveSpell(actor.championId,spellId,actor.affinities);
 if(!spellAccess(actor.championId,spellId,actor.affinities,library).unlocked||found.cost>(actor.maxFlux??6))return;
 const allies=run.party.filter(a=>a.id!==casterId&&a.hp>0).map(a=>equipped(a,run.learnedSpells));
 if(!allies.length)return;
 const partnerIds=partnersFor(found,allies);
 const links=towerKitLinks(found,partnerIds);
 const before=kitFields([equipped(actor,run.learnedSpells),...allies]);
 const gained=links.find(link=>!before.has(link.result.mask));
 const link=gained??links[0];
 const partner=link&&allies.find(a=>a.spells.some(s=>s.id===link.partner.id))?.actor;
 const lost:CombinationDefinition[]=[];
 if(swapId){
  const next=equipped({...actor,loadout:actor.loadout.map(id=>id===swapId?spellId:id)},library);
  const after=kitFields([next,...allies]);
  const old=getSpell(swapId);
  for(const previous of towerKitLinks(old,partnersFor(old,allies))){
   if(!after.has(previous.result.mask))lost.push(previous.result);
  }
 }
 return {partnerIds,link,partner,gained:!!gained,lost};
}
