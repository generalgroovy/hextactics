import {elements,type Element,type Tile} from './model.ts';

export const statusTips:Record<string,string>={
 burn:'Lose 1 HP after casting. Wet or Cleanse ends it.',
 wet:'Quenches Burn.',
 root:'No voluntary movement. You may still cast.',
 blind:'Lose 2 reach on spells and weapon strikes. Adjacent targets stay in reach.',
 ward:'Block 1 damage from the next volley each turn.',
 haste:'One extra hex of movement effort.',
};
export const dusk=(round:number)=>Math.max(0,round-8);
export const ordered=(es:readonly Element[])=>elements.filter(e=>es.includes(e));

const names:Record<string,string>={
 fire:'Fire',water:'Flood',earth:'Stone',air:'Wind',light:'Light',dark:'Dark',
 'fire water':'Steam','fire earth':'Magma','fire air':'Firestorm','fire light':'Flare','fire dark':'Hellfire',
 // Short names keep three-way reactions legible on a crowded hex.
 'fire water earth':'Geyser','fire water air':'Squall','fire water light':'Sunshower','fire water dark':'Black Steam',
 'fire earth air':'Ashstorm','fire earth light':'Sunforge','fire earth dark':'Brimstone',
 'fire air light':'Solar Wind','fire air dark':'Wildfire','fire light dark':'Black Sun',
 'water earth air':'Monsoon','water earth light':'Oasis','water earth dark':'Permafrost',
 'water air light':'Rainbow','water air dark':'Blizzard','water light dark':'Moonfrost',
 'earth air light':'Mirage','earth air dark':'Dust Devil','earth light dark':'Obsidian','air light dark':'Aurora',
 'water earth':'Mud','water air':'Current','water light':'Spring','water dark':'Black Ice',
 'earth air':'Sandstorm','earth light':'Crystal','earth dark':'Blight',
 'air light':'Refraction','air dark':'Vortex','light dark':'Eclipse'
};
/** The inspector, planner and simulation all use the same ingredients.
 * A third or fourth element modifies the field instead of replacing it. */
export function fieldRules(es:readonly Element[]){
 const fire=es.includes('fire'),water=es.includes('water'),earth=es.includes('earth'),
  air=es.includes('air'),light=es.includes('light'),dark=es.includes('dark');
 const steam=fire&&water,hot=fire&&!water;
 return {
  steam,cover:Number(steam||earth&&!hot&&!dark&&!air),
  harm:hot?1+Number(earth):earth&&dark?1:0,
  heal:light&&!dark?1+Number(water):0,
  drain:dark?1+Number(light):0,
  wet:water,burn:hot&&(air||dark)?(dark?2:1):0,
  cleanse:light&&fire,ward:earth&&light,haste:air,
  blind:earth&&air,ice:water&&dark,
  mud:water&&earth&&!dark&&!steam,lift:water&&air,
  vortex:air&&dark,prism:air&&light
 };
}
export function terrain(t:Tile):Element[]{
 const base:Element[]=t.ground==='water'||t.ground==='ice'?['water']:t.ground==='crystal'?['light']:[];
 return ordered([...base,...(t.field??[])]);
}
export function reaction(es:Element[]):{name:string;detail:string}{
 const all=ordered(es);
 if(!all.length)return {name:'Plain',detail:'No active field.'};
 const f=fieldRules(all);
 const name=names[all.join(' ')]??(all.length===6?'Prismatic storm':all.map(e=>names[e]).join(' + '));
 const lines=[
  f.cover&&(f.steam?'Steam blocks 1 spell damage.':'Cover blocks 1 spell damage.'),
  f.harm&&('Lose '+f.harm+' HP at turn end.'),
  f.burn&&!f.cleanse&&('Burn for '+f.burn+' turn'+(f.burn===1?'':'s')+'.'),
  f.heal&&('Restore '+f.heal+' HP at turn end.'),
  f.ice&&f.cleanse&&'Slide to the ice edge.',
  f.wet&&!f.cleanse&&(f.ice?'Quench Burn. Slide to the ice edge.':f.mud?'Quench Burn. +2 effort to enter.':
   f.steam?'Quench Burn.':'Quench Burn. +1 effort to enter.'),
  f.haste&&'Gain Haste (+1 move).',
  f.lift&&'Move here for 1 HP.',
  f.prism&&'+1 spell reach.',
  f.drain&&('Lose '+f.drain+' charge.'),
  f.cleanse&&'Clear Burn, Blind and Root.',
  f.ward&&'Gain Ward.',
  f.blind&&!f.cleanse&&'Blind for 1 turn.',
  f.vortex&&'Pull toward the impact.'
 ];
 return {name,detail:lines.filter(Boolean).join(' ')};
}
