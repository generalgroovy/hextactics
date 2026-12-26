import {CURRENT_SPELL_MODEL,profileSpell,spellAtCell} from './spell-profile-v42.ts';
import {effectiveSpell} from './spells-v20.ts';
import type {Point} from './game.ts';

type Build={championId:string;loadout:readonly string[];affinities:Parameters<typeof effectiveSpell>[2]};
export function firstTechnique(build:Build){
 const spell=profileSpell(effectiveSpell(build.championId,build.loadout[0],build.affinities),CURRENT_SPELL_MODEL);
 const area:{q:number;r:number;power:number;heal:number;distance:number}[]=[];
 const radius=spell.shape==='burst'?spell.radius:0;
 for(let r=-radius;r<=radius;r++)for(let q=-radius;q<=radius;q++){
  const distance=Math.max(Math.abs(q),Math.abs(r),Math.abs(r+q));
  if(distance>radius)continue;
  const at=spellAtCell(spell,{q:0,r:0},{q,r});
  area.push({q,r,distance,power:at.damage,heal:at.heal});
 }
 return {spell,area};
}

export type LifeChange={before:number;after:number;max:number;delta:number;friendly:boolean};
type Body={id:string;hp:number;maxHp:number;owner:number};
/** The tutorial resolver supplies actual post-mitigation values. Never reconstruct
 * them from spell text or show an enemy's hidden decisions in ordinary fights. */
export function lifeChanges(before:readonly Body[],after:readonly Body[],player:number):Record<string,LifeChange>{
 const previous=new Map(before.map(actor=>[actor.id,actor]));
 return Object.fromEntries(after.flatMap(actor=>{
  const original=previous.get(actor.id);
  if(!original||original.hp===actor.hp)return [];
  return [[actor.id,{before:original.hp,after:actor.hp,max:original.maxHp,delta:actor.hp-original.hp,friendly:original.owner===player}]];
 }));
}

export type GuideTarget={at:Point;kind:'move'|'aim'|'aid'};
export function proposedAim(kind:'move'|'cast',suggestion:GuideTarget|undefined,targets:readonly Point[],hover:Point|null|undefined,queued:boolean){
 if(kind!=='cast'||queued)return;
 const at=hover??(suggestion?.kind!=='move'?suggestion?.at:undefined);
 return at&&targets.some(t=>t.q===at.q&&t.r===at.r)?{q:at.q,r:at.r}:undefined;
}

export type XY={x:number;y:number};
export function trailSteps(points:readonly XY[]){
 let step=0;
 return points.slice(1).flatMap((end,i)=>{
  const start=points[i],x=end.x-start.x,y=end.y-start.y;
  if(Math.hypot(x,y)<10)return [];
  const angle=Math.atan2(y,x)*180/Math.PI;
  return [.38,.64].map(t=>({x:start.x+x*t,y:start.y+y*t,angle,step:step++}));
 });
}
