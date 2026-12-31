import type {Element,Fighter,Sign} from './model.ts';
import {heroes,spells} from './content.ts';

export const signs={
 comet:{name:'Comet',detail:'Bend a shot for free once per fight.',hint:'Bend for free'},
 oak:{name:'Oak',detail:'Your first Guard gives you and adjacent allies Ward next turn.',hint:'Guard to share Ward'},
 owl:{name:'Owl',detail:'Scout one rival for free each fight from floor three.',hint:'Scout for free'}
} as const;
export const signIds=Object.keys(signs) as Sign[];
export const isSign=(v:unknown):v is Sign=>typeof v==='string'&&Object.hasOwn(signs,v);
export const baseCast:Record<Element,string>={fire:'ember',water:'jet',air:'gust',light:'bolt',dark:'shade',earth:'stone'};
export const scoutPrice=(u:Fighter)=>u.sign==='owl'&&!u.signUsed?0:1;

// The server derives the starting repertoire. No client picks individual
// slots. Keep each champion's old teaching order and find a distinctive form.
export function repertoire(id:string):string[]{
 const h=heroes[id],schools=[...new Set([...h.kit.slice(0,2).map(k=>spells[k].element),...h.elements])];
 const roots=schools.map(e=>baseCast[e]);
 const technique=h.kit.slice(2).find(k=>!roots.includes(k));
 return technique?[...roots,technique]:roots;
}
export function learned(kit:string[],floor:number){
 if(floor===1)return kit.slice(0,1);
 if(floor===2){
  const first=kit.slice(0,2).map(k=>spells[k].element);
  return kit.filter(k=>first.includes(spells[k].element));
 }
 return kit;
}
export function chapters(keys:readonly string[]){
 const groups=new Map<Element,string[]>();
 for(const k of keys){
  const s=spells[k];
  if(!s||s.signature)continue;
  const list=groups.get(s.element);
  if(list)list.push(k);else groups.set(s.element,[k]);
 }
 return [...groups].map(([element,forms])=>({element,forms}));
}
