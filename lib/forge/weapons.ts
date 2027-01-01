import {heroes,spells} from './content.ts';
import type {Element,Fighter,Hex,Squad,Tile} from './model.ts';
import {dist,same} from './model.ts';

type Arm={name:string;element:Element;spell:string;reach:number;detail:string};
export const weapons={
 saber:{name:'Cinder Sabre',element:'fire',spell:'ember',reach:1,detail:'Strike burns for 2 turns. Water puts it out.'},
 trident:{name:'Tidefork',element:'water',spell:'jet',reach:2,detail:'Strike wets the target and pulls it from two hexes away.'},
 maul:{name:'Fault Maul',element:'earth',spell:'stone',reach:1,detail:'Strike pushes 2 hexes. Crush rivals against walls.'},
 bow:{name:'Gale Bow',element:'air',spell:'gust',reach:3,detail:'Strike up to 3 hexes away across clear ground.'},
 staff:{name:'Sunwood Staff',element:'light',spell:'bolt',reach:1,detail:'Strike restores 20 HP to the most injured ally within 2 hexes, including you.'},
 sickle:{name:'Dusk Sickle',element:'dark',spell:'shade',reach:1,detail:'Strike pierces Guard and steals 1 signature charge if available.'},
} as const satisfies Record<string,Arm>;
export type WeaponId=keyof typeof weapons;
export const weaponIds=Object.keys(weapons) as WeaponId[];
// A keepsake adds a way to play the champion's personal trait. The same
// weapon can teach a different technique when handed to another champion.
const bonds:Record<string,readonly [WeaponId,string]>={
 oh_tipi:['trident','current'],       // Pull a rival onto the lane he froze.
 s_wayne:['staff','flash'],         // Blind a group to set up his next volley.
 red_baron:['saber','ash'],         // Drive a rival off the fire he guards.
 grace_reava:['bow','slipstream'],
 wa_bidi:['bow','gale'],            // Scatter the crowd after closing in.
 steezo:['saber','lance'],
 treevor_mason:['maul','roots'],
 oll_i:['maul','roots'],
 fluup:['saber','flare'],
 nico_lai:['staff','mend'],
 spai_si:['bow','vacuum'],
 leaf_hidden:['trident','tide'],
 ha_rekt:['bow','slipstream'],
 dr_apex:['maul','rampart'],
 haara:['staff','aegis'],
 hesus_christo:['trident','current'],
 grimm_bow:['maul','wall'],
 biggy_bob:['maul','rampart'],
 jan_wicked:['sickle','drain'],
 ba_djoh:['maul','wall'],           // Set up a wall to crash through a formation.
 urzh:['saber','flare'],
 donnok:['maul','rampart'],
 djonah_thaan:['sickle','eclipse'],
 luuh_i_zeh:['sickle','drain'],
 juul_i_yaina:['trident','freeze'],
 faab_i_yaina:['staff','aegis'],
 joh_haynes:['maul','wall'],        // Make cover where none was available.
 h_le_ne:['sickle','snare'],         // Pin the target for a piercing shot.
 fimu_yashiha:['trident','current'],
 sai_laas:['bow','vacuum'],
 anh_kaah:['staff','aegis'],
 crokeh_taas:['saber','lance'],
 pah_ulusz:['sickle','snare'],
 kirtap_reburg:['trident','freeze'],
 der_scheer:['bow','vacuum'],
 dash_kins:['maul','wall'],
 ler_ahh:['saber','flare'],
 maar_ihk:['maul','roots'],
 din_ihs:['staff','aegis'],
};
export function keepsake(heroId:string){
 const [weapon,spell]=bonds[heroes[heroId]?.id??heroId];
 return {weapon,spell};
}
export const bySchool=(e:Element)=>weaponIds.find(k=>weapons[k].element===e)!;
export const stockBonus=(s:Squad)=>Number((s.weapons?.length??0)>=3)*2;
export const isWeapon=(w:unknown):w is WeaponId=>typeof w==='string'&&Object.hasOwn(weapons,w);
export const carrying=(s:Squad,w:WeaponId)=>!!s.weapons?.includes(w);
export const wielder=(s:Squad,w:WeaponId)=>Object.keys(s.hands??{}).find(id=>s.hands![id]===w);
export const affinity=(u:Pick<Fighter,'weapon'>,element:Element)=>Number(!!u.weapon&&weapons[u.weapon].element===element);
export function relaySchool(u:Fighter):Element{
 return u.weapon?weapons[u.weapon].element:heroes[u.hero]?.elements[0]??spells[u.spells[0]]?.element;
}
export function strikeReach(u:Fighter){
 return u.weapon?Math.max(1,weapons[u.weapon].reach-(u.status.blind?2:0)):1;
}
export function weaponTip(w:WeaponId){
 const {name,element,spell,reach,detail}=weapons[w],school=element[0].toUpperCase()+element.slice(1);
 return name+' · +1 '+school+' affinity\n'+detail+'\nStrike · 1 AP · reach '+reach+'\n'+school+' spells reach 1 farther. Guard lends '+school+'.\nGrants '+spells[spell].name+' if your kit lacks '+school+'.';
}
export function arm(u:Fighter,w:WeaponId){
 u.weapon=w;
 const {element,spell}=weapons[w];
 // A weapon lends spells to this fighter only. Do not copy these to the
 // seat's learned spells, and keep the signature last for the controls.
 const loan=(id:string)=>{
  const i=u.spells.findIndex(k=>spells[k].signature);
  u.spells.splice(i<0?u.spells.length:i,0,id);
 };
 if(!u.spells.some(k=>!spells[k].signature&&spells[k].element===element))loan(spell);
 if(!u.sign||u.seat<0)return;
 const bond=keepsake(u.hero);
 if(bond.weapon===w&&!u.spells.includes(bond.spell))loan(bond.spell);
}
// Each type fits once in a player's pack. Equipment is bound to the
// champion rather than the portrait's current place in the party.
export function storeWeapon(s:Squad,w:WeaponId,recipient?:string){
 if(carrying(s,w))return;
 (s.weapons??=[]).push(w);
 if(recipient&&!s.hands?.[recipient])(s.hands??={})[recipient]=w;
}
export function disarm(s:Squad,w:WeaponId){
 const id=wielder(s,w);
 if(id)delete s.hands![id];
}
export function nearestPatient(allies:Fighter[],u:Fighter){
 return allies.filter(a=>a.hp>0&&(u.seat>=0)===(a.seat>=0)&&dist(u,a)<=2&&a.hp<a.maxHp)
  .sort((a,b)=>(b.maxHp-b.hp)-(a.maxHp-a.hp)||dist(u,a)-dist(u,b)||(a.id<b.id?-1:1))[0]??u;
}
// The same eight starting posts are reserved even when only one person
// enters. Avoid landmarks, wall faces and slippery through-tiles.
export function dropSpot(tiles:Tile[],posts:Hex[],home:Hex,roll:number){
 const choices=tiles.filter(t=>!t.rune&&t.ground!=='wall'&&t.ground!=='tree'&&t.ground!=='ice'&&
  !t.field?.length&&!posts.some(p=>same(p,t))&&t.q>home.q&&dist(t,home)<=3);
 const close=choices.filter(t=>dist(t,home)<=2&&t.ground!=='water'&&t.height===0);
 const pool=close.length?close:choices;
 return pool[Math.floor(roll*pool.length)];
}
