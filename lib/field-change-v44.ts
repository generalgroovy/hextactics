import {fieldHint} from './tower-elements.ts';
import {combinationById} from './element-rules.ts';
import type {SimCell} from './tactics-v20.ts';

export type FieldChange={before:string;after:string;count:number;rule:string;previousRule?:string;duration?:number};
const pureIce=(c:SimCell)=>c.ice&&c.terrain==='water';
const natural=(c:SimCell)=>!c.ttl&&(c.terrain==='earth'||c.terrain==='water')&&c.biome===c.terrain;
const identity=(cell:SimCell)=>pureIce(cell)?'ice':natural(cell)?'base-'+cell.terrain:cell.terrain;
const naturalNames:Record<string,string>={plain:'Ground',forest:'Forest',marsh:'Marsh',ruins:'Wall'};
const fieldName=(cell:SimCell)=>pureIce(cell)?'Ice':natural(cell)?cell.terrain==='earth'?'Natural earth':'Natural water':combinationById(cell.terrain)?.name??naturalNames[cell.terrain]??'Ground';
const rule=(cell:SimCell,tower:boolean)=>natural(cell)?'An ingredient for the next spell.':tower&&cell.ttl&&fieldHint(identity(cell))|| (pureIce(cell)?'Slide to the last connected icy hex in that direction. Stay on the same icy hex and lose 1 HP.':combinationById(cell.terrain)?.description??'Natural terrain remains.');

/** Summarize only the supplied known forecast. Never infers an enemy order. */
export function fieldChanges(before:readonly SimCell[],after:readonly SimCell[],tower=false):FieldChange[]{
 const old=new Map(before.map(cell=>[`${cell.q},${cell.r}`,cell])),changes=new Map<string,FieldChange>();
 for(const cell of after){
  const previous=old.get(`${cell.q},${cell.r}`);
  if(!previous||identity(previous)===identity(cell))continue;
  const key=`${identity(previous)}>${identity(cell)}:${cell.ttl??0}`;
  const group=changes.get(key);
  if(group){group.count++;continue;}
  changes.set(key,{before:fieldName(previous),after:fieldName(cell),count:1,rule:rule(cell,tower),previousRule:rule(previous,tower),...(cell.ttl?{duration:cell.ttl}:{})});
 }
 return [...changes.values()].sort((a,b)=>b.count-a.count||a.after.localeCompare(b.after)||a.before.localeCompare(b.before));
}
