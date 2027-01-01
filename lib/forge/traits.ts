import {dist,same,type Battle,type Fighter,type Spell,type Tile,type Hex,type Element} from './model.ts';
import {raceRule} from './heritage.ts';

const cell=(battle:Battle,u:Fighter)=>battle.tiles.find(t=>same(u,t));
const isolated=(u:Fighter,b:Battle)=>!b.units.some(v=>v.hp>0&&v.id!==u.id&&(v.seat<0)===(u.seat<0)&&dist(u,v)===1);
const cover=(u:Fighter,b:Battle)=>b.tiles.some(t=>(t.ground==='tree'||t.ground==='wall')&&dist(t,u)===1);
const water=(t:Tile)=>t.ground==='water'||!!t.field?.includes('water');
const hurt=(u:Fighter)=>u.hp*2<=u.maxHp;
const has=(u:Fighter,id:string)=>u.perks.includes(id);

// An imprint is created at the landing, never at an earlier interception.
// The reward dealer offers just one imprint per kit. If two imprints are
// traded into the same inventory, the first usable one has priority.
export function arrivalElement(u:Fighter,s:Spell,on:Tile,via?:Hex):Element|undefined{
  for(const id of u.perks){
    if(id==='quill'&&on.height>0&&s.element!=='air')return 'air';
    if(id==='bottle'&&u.status.wet&&s.element!=='water')return 'water';
    if(id==='drum'&&s.push&&s.element!=='earth')return 'earth';
    if(id==='coal'&&via&&s.element!=='fire')return 'fire';
    if(id==='halo'&&u.status.ward&&s.element!=='light')return 'light';
    if(id==='fang'&&hurt(u)&&s.element!=='dark')return 'dark';
  }
}

export function opening(u:Fighter){
  if(has(u,'pebble'))u.status.ward=2;
  if(has(u,'pip'))u.status.haste=2;
  if(has(u,'star'))u.charge=1;
  if(has(u,'satchel')){u.hp+=2;u.maxHp+=2;}
}

export function attackBonus(u:Fighter,target:Fighter,b:Battle,spell:Spell|undefined,via?:{q:number;r:number}):number{
  const foe=cell(b,target),origin=cell(b,u);
  const mark=target.status;
  const bonus=Number(has(u,'cinder')&&!!foe?.field?.includes('fire'))
    +Number(has(u,'morrow')&&!!via&&target.hp<target.maxHp)
    +Number(has(u,'bell')&&!spell&&target.hp<target.maxHp)
    +Number(has(u,'lens')&&!!via&&!!origin?.field?.length);
  function affinity(){
    switch(u.trait){
      case 's_wayne':return !!(mark.burn||mark.wet||mark.root||mark.blind);
      case 'wa_bidi':return dist(u,target)<=2;
      case 'steezo':return !!via;
      case 'oll_i':return !spell;
      case 'ha_rekt':return (origin?.height??0)>(foe?.height??0);
      case 'dr_apex':return !!mark.ward||!!foe?.field?.includes('earth');
      case 'hesus_christo':return !!mark.wet&&spell?.element==='earth';
      case 'biggy_bob':return !!mark.root;
      case 'jan_wicked':return isolated(target,b);
      case 'djonah_thaan':return hurt(u);
      case 'joh_haynes':return cover(u,b);
      case 'h_le_ne':return !!spell?.effect?.includes('pierce');
      case 'crokeh_taas':return !!mark.blind;
      case 'der_scheer':return !!foe?.field?.includes('air');
      case 'maar_ihk':return cover(target,b);
      case 'pah_ulusz':return hurt(target);
      default:return false;
    }
  }
  return bonus+Number(affinity());
}

export const healingBonus=(caster:Fighter,target:Fighter)=>Number(caster.trait==='din_ihs'&&!!target.status.wet);

export function stepBonus(u:Fighter,on:Tile):number{
  const source=water(on)?Number(u.trait==='oh_tipi')+Number(has(u,'brookling')):0;
  const skill=(u.trait==='grace_reava'&&on.height>0)||(u.trait==='haara'&&u.hp<u.maxHp)
    ||(u.trait==='anh_kaah'&&!!u.status.ward);
  return Number(!!raceRule(u)?.move?.(u,on))+Number(skill)+source+Number(has(u,'boots')&&(on.ground==='ice'||on.ground==='bridge'))
    +Number(has(u,'helm')&&!!on.field?.length)+2*Number(u.sign==='hare'&&!u.signUsed);
}

export function reachBonus(u:Fighter,on:Tile):number{
  const skill=u.trait==='ler_ahh'&&water(on)&&!!on.field?.includes('fire')||u.trait==='nico_lai'&&on.ground==='crystal'||u.trait==='leaf_hidden'&&on.ground==='grass'
    ||u.trait==='luuh_i_zeh'&&!!on.field?.includes('dark')||u.trait==='faab_i_yaina'&&hurt(u)
    ||u.trait==='sai_laas'&&!!on.field?.includes('air');
  return Number(!!raceRule(u)?.cast?.(u,on))+Number(skill)+Number(has(u,'wick')&&!!u.status.ward)+Number(has(u,'lantern')&&on.height>0)
    +2*Number(u.sign==='lantern'&&!u.signUsed);
}

export function guardBonus(u:Fighter,b:Battle):number{
  const tile=cell(b,u);
  const skill=u.trait==='red_baron'&&b.tiles.some(t=>t.field?.includes('fire')&&dist(u,t)<=1)
    ||u.trait==='dash_kins'&&b.tiles.some(t=>dist(u,t)===1&&(water(t)||t.ground==='ice'))
    ||u.trait==='treevor_mason'&&cover(u,b)||u.trait==='grimm_bow'&&hurt(u)
    ||u.trait==='urzh'&&(tile?.ground==='stone'||!!tile?.field?.includes('earth'))
    ||u.trait==='donnok'&&!isolated(u,b)||u.trait==='fimu_yashiha'&&!!u.status.wet;
  const engaged=has(u,'mail')&&b.units.some(v=>v.hp>0&&(u.seat<0)!==(v.seat<0)&&dist(u,v)===1);
  return Number(!!tile&&!!raceRule(u)?.guard?.(u,tile,b))+Number(skill)+Number(engaged)+Number(has(u,'net')&&!!tile?.field?.length);
}
export function pushBonus(u:Fighter,target:Fighter,b:Battle):number{
  const tile=cell(b,target);
  const skill=u.trait==='kirtap_reburg'&&(cell(b,u)?.height??0)>(tile?.height??0)||u.trait==='fluup'&&!!target.status.burn||u.trait==='spai_si'&&dist(u,target)<=2
    ||u.trait==='ba_djoh'&&target.hp===target.maxHp||u.trait==='juul_i_yaina'&&!!target.status.wet;
  return Number(!!raceRule(u)?.shove?.(u,target))+Number(skill)+Number(has(u,'hook')&&!!tile&&(water(tile)||tile.ground==='ice'));
}
