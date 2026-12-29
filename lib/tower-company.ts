import {distance,type Point} from './game.ts';

type Body=Point&{id:string;hp:number;owner:number};
type Rules={stage?:number;formation?:1;training?:1|2};
export const crowdRadius=2,crowdLimit=3,crowdRecoil=2;
export const singleWard=3;
export const usesFormation=(tower:Rules)=>!!tower.formation&&!tower.training;
export const crowdTip='3 or more allies within 2 hexes after moving. Casting costs 2 HP and each direct spell hit or heal is capped at 1. Spread out, Strike or Guard. Field effects still work.';
export const formationTip=(tower:Rules)=>tower.stage?crowdTip+' A Crowded caster also recovers at most 1 HP this turn.':crowdTip;
export const wardDetail={
 effect:'Block ordinary spell and Strike damage until spent.',
 answer:'Piercing shots bypass Ward. Sandblast opens a lane.',
 timing:'Guard blocks first. Remaining Ward lasts until its timer expires. New Ward protects from the next turn.',
};
export const healTip='Only the strongest healing spell restores HP per fighter each turn. Ground, drain and bonds still work.';

/** Count the other living allies at release. A fighter cannot dodge the
 * risk by moving into a contested tile or by pushing someone away later. */
export function crowded(at:Body,units:readonly Body[]){
 let count=0;
 for(const other of units){
  if(other.owner===at.owner&&other.id!==at.id&&other.hp>0&&distance(at,other)<=crowdRadius&&++count>=crowdLimit)return true;
 }
 return false;
}
