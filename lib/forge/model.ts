// The contract between simulation, procedural generation, client and room server.
import type {WeaponId} from './weapons.ts';
export type {WeaponId} from './weapons.ts';
// A battle is plain data. No hidden orders, wall clock or view state belong here.
export const elements=['fire','water','earth','air','light','dark'] as const;
export type Element=typeof elements[number];
export type Sign='comet'|'oak'|'owl'|'hare'|'ram'|'mirror'|'sun'|'lantern'|'spring'|'anchor'|'wolf'|'moth';
export type Hex={q:number;r:number};
export const key=(a:Hex)=>a.q+','+a.r;
export const same=(a:Hex,b:Hex)=>a.q===b.q&&a.r===b.r;
export const dist=(a:Hex,b:Hex)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q-b.q+a.r-b.r));
export const dirs:Hex[]=[{q:1,r:0},{q:0,r:1},{q:-1,r:1},{q:-1,r:0},{q:0,r:-1},{q:1,r:-1}];
export const at=(a:Hex):Hex=>({q:a.q,r:a.r});
export type Form='ford'|'roost'|'forge'|'garden'|'gate'|'mirror'|'crown';
export type Rune='spring'|'spark'|'shield'|'stride'|'ember';
export type Tile=Hex&{ground:'grass'|'stone'|'water'|'ice'|'tree'|'wall'|'bridge'|'crystal'|'sand';height:number;field?:Element[];remaining?:Partial<Record<Element,number>>;ttl?:number;surfaceTurns?:number;restore?:Tile['ground'];rune?:Rune};
export type Spell={id:string;name:string;element:Element;description:string;ap:2|3;range:number;radius:number;damage:number;heal?:number;push?:number;effect?:string;signature?:boolean};
export type Hero={id:string;name:string;race:string;elements:Element[];role:string;passive:string;trait:string;hp:number;kit:string[];signature:string};
export type Fighter=Hex&{sign?:Sign;signUsed?:boolean;echo?:Element;id:string;seat:number;hero:string;name:string;hp:number;maxHp:number;spells:string[];trait:string;charge:number;status:Record<string,number>;perks:string[];creature?:string;brain?:string;weapon?:WeaponId};
export type Find=Hex&{weapon:WeaponId;ineligible:number[]};
// One shared rescue per encounter. Keep the receipt after use so a later
// shield cannot refill it, including after a reconnect.
export type Rally={from:'reunion'|number;spent?:true};
export const rallyHp=3;
export type Battle={rally?:Rally;rolls?:true;currents?:true;surges?:true;craft?:true;protect?:true;formation?:'guard'|'wings'|'posts';rings?:[Hex,Hex];rules?:2;pairs?:true;seed:string;floor:number;round:number;theme:string;title:string;tiles:Tile[];units:Fighter[];winner?:'party'|'foes';form?:Form;reunion?:boolean;aid?:{unit:string;from:number;heal?:true;reserve?:true}[];find?:Find};
export type Order={protect?:string;echo?:boolean;unit:string;move?:Hex;action?:'cast'|'strike'|'guard';spell?:string;aim?:Hex;via?:Hex;guard?:boolean};
export type Beat={crit?:true;carried?:Element;actors?:string[];phase:'move'|'cast'|'impact'|'field';kind:string;actor?:string;target?:string;from?:Hex;to:Hex;via?:Hex;path?:Hex[];area?:Hex[];elements?:Element[];amount?:number;text?:string;time?:number};
export type Outcome={battle:Battle;events:Beat[]};
// One profile per seat. A solo player can recruit a second champion.
// When two or more people share a fight each deploys their active champion.
export type Squad={gift?:import('./content.ts').SummitGift;rules?:2;sign?:Sign;seat:number;hero:string;allies:string[];kit:string[];perks:string[];weapons?:WeaponId[];hands?:Record<string,WeaponId>};
export type Door={rules?:2;id:string;floor:number;lane:number;title:string;theme:string;hint:string;kind:'battle'|'elite'|'camp'|'boss';paths:number[];enemies:string[];form?:Form};
export type Prize={id:string;name:string;detail:string;kind:'perk'|'hero'|'spell'|'pass';value:string};
