import {getChampion} from './roster-v13.ts';
import {getSpell} from './spells-v20.ts';

type Fighter={championId:string;creatureId?:string;maxHp?:number;stamina?:number};
// Nimble bodies sustain frequent casts, medium builds stride further and
// large bodies bank a bigger opening reserve. Fragile summons recover faster.
export function staminaProfile(unit:Fighter){
 const frame=unit.creatureId?(unit.maxHp!<=4?'small':unit.maxHp!>=8?'large':'middle'):getChampion(unit.championId).body;
 if(frame==='small')return {max:5,refresh:4,stride:2};
 if(frame==='large')return {max:7,refresh:3,stride:2};
 return {max:6,refresh:3,stride:3};
}

export const staminaLeft=(unit:Fighter)=>unit.stamina??staminaProfile(unit).max;
export function stepAP(unit:Fighter,effort:number){
 return effort<=0?0:effort<=staminaProfile(unit).stride?1:2;
}
export function spellAP(id:string,scroll=false){
 if(scroll)return 1;
 const spell=getSpell(id);
 // Use the printed cost so affinity discounts and Concussion change only Flux.
 return spell.cost>=3&&spell.damage>0?3:2;
}
export const SCOUT_AP=1,STRIKE_AP=1,BEND_AP=1;
export type ScoutMode='move'|'spell'|'aim'|'full'|'assist';
export function isScoutMode(v:unknown):v is ScoutMode{
 return v==='move'||v==='spell'||v==='aim'||v==='full'||v==='assist';
}
export const scoutCost=(mode?:ScoutMode)=>mode==='full'?2:SCOUT_AP;
export const clueOnly=(mode?:ScoutMode):mode is 'move'|'spell'|'aim'=>mode==='move'||mode==='spell'||mode==='aim';
export function actionAP(order?:{strike?:string;spellId?:string;scroll?:boolean;via?:unknown}){
 return order?.strike?STRIKE_AP:order?.spellId?spellAP(order.spellId,order.scroll)+(order.via?BEND_AP:0):0;
}
export function staminaNext(unit:Fighter,spent:number){
 const {max,refresh}=staminaProfile(unit);
 return Math.min(max,staminaLeft(unit)-spent+refresh);
}
