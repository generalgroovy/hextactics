import {tenths} from './points.ts';
import type {Seat} from './run.ts';
import {heroes} from './content.ts';
import {stockBonus} from './weapons.ts';

export const strainFloor=2;
export const travelMinimum=4;
export const wideHealth=6;

export function baseHp(s:Seat,id:string){
 return heroes[id].hp+Number(s.perks.includes('satchel'))*2+(s.hands?.[id]?stockBonus(s):0);
}
export function trailHealth(s:Seat,id:string,joining=false,rested=joining,bonus=0,debt=s.fatigue?.[id]??0){
 const base=baseHp(s,id);
 const max=Math.max(s.travelMin??strainFloor,base-(rested?0:debt))+bonus;
 return {max,hp:joining?max:Math.max(1,tenths(max-(s.wounds?.[id]??0))),missing:Math.max(0,base-max)};
}
