import {battleSpell,castAvailability,type Order,type SimState,type SimUnit} from './tactics-v18.ts';

export const STEP_PREF='hex-controls-v1';
export type PlayStep='move'|'cast'|'aim'|'ready';
export function playStep(moving:boolean,spellId:string|null,order?:Order):PlayStep{
  if(spellId)return 'aim';
  if(moving)return 'move';
  return order?.cast||order?.guard?'ready':'cast';
}

// A short list is a view into a hero's actual kit. Never consume a slot,
// change costs, or hide the current aim or a spell needed on cooldown.
export function firstSpells(state:SimState,hero:SimUnit,kit:string[],aim:string|null,depth:number,expanded:boolean){
  if(expanded||depth>1)return kit;
  const usable=kit.filter(id=>castAvailability(state,hero.id,id).available);
  const primary=usable.find(id=>battleSpell(state,hero.id,id).damage>0)??usable[0];
  const extra=usable.find(id=>id!==primary);
  return kit.filter(id=>id===primary||id===aim||depth===1&&id===extra);
}

export function changeSummary(state:SimState,after:SimState){
  const losses:string[]=[],gains:string[]=[];
  for(const hero of state.units){
    if(!hero.hp)continue;
    const target=after.units.find(u=>hero.id===u.id);
    if(!target||target.hp===hero.hp)continue;
    const delta=target.hp-hero.hp;
    const line=hero.displayName+' '+(target.hp? (delta>0?'+':'−')+Math.abs(delta):'out');
    (hero.owner===0?losses:gains).push(line);
  }
  return [...losses,...gains].join(' · ')||'Everyone keeps their health.';
}
