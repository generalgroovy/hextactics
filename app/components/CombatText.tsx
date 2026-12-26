import {Children,cloneElement,Fragment,isValidElement,type ReactNode} from 'react';
import {combatInk} from '../../lib/combat-ink';

export function ink(text:ReactNode):ReactNode {
 if(typeof text!=='string')return text;
 return combatInk(text).map(({value,tone},index)=>tone?<strong key={index} className="hx-keyword" data-ink={tone}>{value}</strong>:value);
}

/** Tooltips can include layout and icons. Keep React components and their state intact. */
export function inkContent(children:ReactNode):ReactNode{
 return Children.map(children,child=>{
  if(typeof child==='string')return ink(child);
  if(!isValidElement<{children?:ReactNode}>(child)||!child.props.children)return child;
  if(child.type!==Fragment&&(typeof child.type!=='string'||!['p','span','strong','b','em','div','li','ul','small'].includes(child.type)))return child;
  if('data-ink' in child.props)return child;
  return cloneElement(child,{},inkContent(child.props.children));
 });
}
