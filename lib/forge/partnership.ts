import {heroes,spells} from './content.ts';
import {learned,repertoire} from './schools.ts';
import {ordered} from './reactions.ts';
import type {Element} from './model.ts';

function schools(id:string){
 const kit=repertoire(id);
 return heroes[id].elements.map(element=>{
  const spell=kit.map(k=>spells[k]).find(s=>s.element===element)!;
  const floor=[1,2,3].find(n=>learned(kit,n).includes(spell.id))!;
  return {element,spell,floor};
 });
}

/** Keep the earliest way to make each pair. The two sides retain their owners. */
export function partnerships(you:string,friend:string){
 const theirs=schools(friend);
 const possible=schools(you).flatMap(a=>theirs.flatMap(b=>{
  if(a.element===b.element)return [];
  const mix:Element[]=[a.element,b.element];
  return [{mine:a.spell,theirs:b.spell,mix,floor:Math.max(a.floor,b.floor),id:ordered(mix).join(' ')}];
 }));
 possible.sort((a,b)=>a.floor-b.floor);
 return possible.filter((p,i)=>possible.findIndex(q=>q.id===p.id)===i);
}
