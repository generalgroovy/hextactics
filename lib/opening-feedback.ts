import {combinationById} from './combinations-v16.ts';
import {getSpell} from './spells-v20.ts';
import type {IntentMark} from './tower-intent.ts';

type Point={q:number;r:number};
type Shot={unitId:string;spellId?:string;cast?:Point};
type Fighter={id:string;hp:number};

/** Show only guaranteed attacks, using each mode's own range and footprint rules. */
export function openingMarks(orders:Shot[],area:(unit:string,spell:string,at:Point)=>Point[]){
 const marks=new Map<string,IntentMark>();
 for(const shot of orders)if(shot.cast&&shot.spellId){
  const name=getSpell(shot.spellId).name;
  for(const at of area(shot.unitId,shot.spellId,shot.cast))marks.set(at.q+','+at.r,
   {name,rule:'Incoming spell',color:'#dc6240',danger:true,mix:false,center:at.q===shot.cast.q&&at.r===shot.cast.r,meeting:false,casters:[shot.unitId]});
 }
 return marks;
}

/** Describe the resolver's result, including mitigated hits and midair collisions. */
export function openingResult<T extends Fighter>(actors:T[],after:{units:Fighter[];lastResolution:{kind:string;terrain?:string}[]},id:string,name:(actor:T)=>string){
 const changes=actors.flatMap(actor=>{
  const hp=after.units.find(a=>a.id===actor.id)?.hp??actor.hp,delta=hp-actor.hp;
  if(!delta)return [];
  return [(actor.id===id?'You':name(actor))+(hp===0?' out':delta>0?' +'+delta:' −'+Math.abs(delta))];
 });
 const field=after.lastResolution.find(e=>e.kind==='clash')?.terrain;
 return [field&&'Spells meet → '+(combinationById(field)?.name??field),changes.length?changes.slice(0,4).join(' · '):'No health lost.'].filter(Boolean).join(' · ');
}
