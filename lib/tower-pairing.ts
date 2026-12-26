import type {TowerPlayerSummary} from './tower-rooms-v23.ts';
import type {TowerEntry} from './tower-v23.ts';
import {firstTechnique} from './field-reading.ts';
import {towerKitLinks} from './tower-kit-links.ts';
import {towerRule} from './tower-elements.ts';

type Player=Pick<TowerPlayerSummary,'seat'|'name'|'start'|'ready'>;
function opener(entry:TowerEntry){
 const champion=entry.members.find(m=>m.kind==='champion');
 if(champion?.kind==='champion')return firstTechnique(champion.build).spell;
}

/** A local hero edit can suggest a different partner without changing the
 * lobby. Only the opening spell is available on floor one. */
export function openingPairs(players:Player[],seat:number,draft?:TowerEntry){
 const me=players.find(p=>p.seat===seat);
 const mine=me&&opener(draft??me.start);
 return players.map(p=>{
  const own=p.seat===seat;
  const spell=own?mine:opener(p.start);
  const link=!own&&mine&&spell?towerKitLinks(mine,[spell.id])[0]:undefined;
  const pair=link&&mine?{ours:mine,theirs:link.partner,field:link.result.name,rule:towerRule(link.result.id)}:undefined;
  return {...p,own,spell,pair};
 });
}
