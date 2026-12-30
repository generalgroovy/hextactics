import {alliedLandings,battleSpell,bendSource,castIssue,distance,isAlive,spellElements,type Order,type Point,type SimState,type SimUnit} from './tactics-v22.ts';
import {combinationFor} from './element-rules.ts';

// A suggestion is a playable corner, never a commitment to a final target.
// Prefer a teammate who has volunteered a Guard to a passive patch of ground.
// Only use visible fighters and shared drafts. No enemy plan is needed.
export function bendExample(game:SimState,unit:SimUnit,move:Point|undefined,spellId:string,
  corners:readonly Point[],orders:readonly Order[]){
 if(!corners.length)return;
 const elements=spellElements(battleSpell(game,unit.id,spellId));
 const positions=alliedLandings(game,unit,orders);
 const foes=game.units.filter(u=>u.owner!==unit.owner&&isAlive(u));
 const options=corners.flatMap(via=>{
  const {carried,relayId}=bendSource(game,unit.id,via,orders,positions);
  if(!carried||elements.includes(carried))return [];
  const field=combinationFor([...elements,carried]);
  if(!field)return [];
  const target=foes.find(foe=>!castIssue(game,unit,spellId,false,move,foe,via));
  const nearest=target??foes.slice().sort((a,b)=>distance(a,via)-distance(b,via))[0];
  if(!nearest)return [];
  // When the teams start far apart, allow the player to try a screen
  // across the approach. Never point them at a dead end behind the party.
  if(!target&&(distance(via,nearest)>=distance(move??unit,nearest)||distance(via,nearest)>5))return [];
  return [{via,carried,relayId,field,score:(target?100:0)+(relayId?20:0)-distance(via,nearest)}];
 });
 return options.sort((a,b)=>b.score-a.score)[0];
}

export const bendTip='Bend a shot through an open hex within 3. Both legs need sight and share reach +1. A guarding ally lends their main element, otherwise a single-element field lends its own. It mixes at the centre, or in a clash past the turn.';
