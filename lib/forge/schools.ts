import type {Element,Fighter,Sign} from './model.ts';
import {heroes,spells} from './content.ts';

export const signs={
 comet:{name:'Comet',detail:'Bend a shot for free once per fight.',hint:'Bend for free'},
 oak:{name:'Oak',detail:'Your first Guard gives you and adjacent allies Ward next turn.',hint:'Guard to share Ward'},
 owl:{name:'Owl',detail:'Scout one rival for free each fight from floor three.',hint:'Scout for free'},
 hare:{name:'Hare',detail:'Your first move reaches 2 steps farther.',hint:'Longer first move'},
 ram:{name:'Ram',detail:'Your first Strike to get past protection deals 2 extra damage and pushes 1 hex.',hint:'Shove on Strike'},
 mirror:{name:'Mirror',detail:'Intercept an enemy spell to gain Ward and 1 extra charge, once per fight.',hint:'Ward on interception'},
 sun:{name:'Sun',detail:'Deal 1 extra damage on your first unblocked spell hit at the centre.',hint:'Stronger centre hit'},
 lantern:{name:'Lantern',detail:'Reach up to 2 hexes farther once. Short casts save Lantern.',hint:'One longer cast'},
 spring:{name:'Spring',detail:'The first turn you finish at half health or less, recover 2 HP if still standing.',hint:'Recover 2 HP'},
 anchor:{name:'Anchor',detail:'Ignore the first push or pull that gets past Guard and gain Ward.',hint:'Resist a shove'},
 wolf:{name:'Wolf',detail:'Hit a wounded rival with a spell to heal 2 HP. Saves the heal at full HP.',hint:'Hunt to heal'},
 moth:{name:'Moth',detail:'Keep the first echo you blend and gain 1 charge.',hint:'Use an echo twice'}
} as const;
// Recommendations are starting choices only. Never recalculate a saved sign on load.
const chosen:Record<Sign,string[]>={
 comet:['oh_tipi','steezo'],oak:['red_baron','treevor_mason','urzh'],
 owl:['s_wayne','leaf_hidden','nico_lai','sai_laas'],hare:['grace_reava','juul_i_yaina','haara','h_le_ne'],
 ram:['maar_ihk','oll_i','wa_bidi','ba_djoh'],mirror:['ler_ahh','fluup','anh_kaah'],
 sun:['biggy_bob','dr_apex','crokeh_taas'],lantern:['spai_si','ha_rekt','der_scheer'],
 spring:['din_ihs','djonah_thaan','grimm_bow','fimu_yashiha'],anchor:['dash_kins','donnok','joh_haynes'],
 wolf:['pah_ulusz','jan_wicked','faab_i_yaina'],moth:['luuh_i_zeh','hesus_christo','kirtap_reburg']
};
export function defaultSign(hero:string):Sign{
 return signIds.find(key=>chosen[key].includes(hero))??'comet';
}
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
