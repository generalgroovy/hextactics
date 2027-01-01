import {dist,same,type Battle,type Fighter,type Tile} from './model.ts';
import {spells} from './content.ts';
import {terrain} from './reactions.ts';

// Preferences break tactical ties. They never add stats or read plans.
// The same identity is used by the inspector and by both AI planners.
const habits={
 runner:['Flanker','Hunts lone targets. Pair up when you can.'],
 lookout:['Lookout','Takes high ground. Close in or block the lane.'],
 keeper:['Keeper','Guards hurt allies on even turns. Split the pair.'],
 driver:['Driver','Pushes or pulls. Keep clear of walls.'],
 stalker:['Tracker','Picks on wounded targets. Guard the injured.'],
 bank:['Trick shot','Bends through fields. Leave the far side clear.'],
 brawler:['Brawler','Closes for a strike. Leave a gap.'],
 medic:['Mender','Stays near the hurt. Separate the healer.']
} as const;
type Pattern=keyof typeof habits;
const champions:Record<string,Pattern>={
 dash_kins:'keeper',ler_ahh:'bank',maar_ihk:'driver',din_ihs:'medic',
 oh_tipi:'driver',s_wayne:'stalker',red_baron:'keeper',grace_reava:'lookout',
 wa_bidi:'brawler',steezo:'bank',treevor_mason:'keeper',oll_i:'brawler',
 fluup:'driver',nico_lai:'lookout',spai_si:'driver',leaf_hidden:'medic',
 ha_rekt:'lookout',dr_apex:'driver',haara:'medic',hesus_christo:'bank',
 grimm_bow:'keeper',biggy_bob:'stalker',jan_wicked:'runner',ba_djoh:'driver',
 urzh:'keeper',donnok:'keeper',djonah_thaan:'stalker',luuh_i_zeh:'runner',
 juul_i_yaina:'driver',faab_i_yaina:'medic',joh_haynes:'brawler',h_le_ne:'lookout',
 fimu_yashiha:'keeper',sai_laas:'driver',anh_kaah:'medic',crokeh_taas:'stalker',
 pah_ulusz:'stalker',kirtap_reburg:'lookout',der_scheer:'driver'
};
const creatures:Record<string,Pattern>={
 cinder:'driver',wicktail:'runner',ashwing:'lookout',hearthback:'keeper',kilnhorn:'brawler',sunmane:'bank',
 puddle:'driver',brookling:'runner',reedcoil:'driver',tideplume:'medic',iceback:'keeper',floodhorn:'lookout',
 pebble:'brawler',burrpaw:'keeper',cairnback:'keeper',rootspring:'medic',flintstag:'runner',ironcoil:'stalker',
 pip:'driver',whisk:'runner',whistle:'driver',vaneheron:'lookout',stormwing:'bank',thunderhorn:'driver',
 wick:'medic',lanternpaw:'keeper',glimmerfin:'medic',dawnkeeper:'lookout',haloheart:'medic',sunmeadow:'bank',
 morrow:'stalker',duskmote:'runner',inkcoil:'stalker',shadefox:'bank',nightplume:'lookout',hollowhorn:'brawler'
};
export function habit(u:Fighter){
 if(u.seat>=0||u.brain==='training'||u.brain==='sentry')return;
 let pattern=u.creature?creatures[u.creature.split('-')[2]]:champions[u.hero];
 if(!pattern)return;
 // On early floors some champions bring only a part of their kit.
 if(pattern==='driver'&&!u.spells.some(k=>spells[k]?.push))pattern='runner';
 if(pattern==='medic'&&!u.spells.some(k=>spells[k]?.heal))pattern='keeper';
 const [name,tip]=habits[pattern];
 return {pattern,name,tip};
}

// Name a visible vulnerability, never a secret order. On a crowded
// board count the exposed fighters instead of listing eight names.
export function readHabit(b:Battle,u:Fighter){
 const card=b.craft&&habit(u);
 if(!card)return;
 const party=b.units.filter(a=>a.seat>=0&&a.hp);
 const exposed=party.filter(a=>preyValue(card.pattern,a,party)>0);
 const who=exposed.length===1?exposed[0].name:exposed.length+' fighters';
 let tip:string=card.tip;
 const patient=b.units.filter(a=>a.seat<0&&a.id!==u.id&&a.hp&&a.hp<a.maxHp&&a.brain!=='sentry')
  .sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0];
 if(u.brain==='guard'&&b.round===1)tip='Opens with Guard. Aim at the other rival.';
 else if(card.pattern==='runner'&&party.length>1&&exposed.length)tip=who+' isolated. Step beside a friend.';
 else if(card.pattern==='stalker'&&exposed.length)tip=who+' wounded. Guard or heal.';
 else if(card.pattern==='keeper'&&patient)tip=(b.round%2?'Next turn':'This turn')+' · may guard '+patient.name+'. Separate them.';
 else if(card.pattern==='medic'&&patient)tip='Can heal '+patient.name+'. Break their line of sight.';
 else if(card.pattern==='lookout'&&b.tiles.some(t=>same(t,u)&&t.height>0))tip='Downhill shots reach farther. Block the lane.';
 return {...card,tip};
}

export function approachValue(pattern:Pattern,u:Fighter,t:Tile,gap:number,patientGap:number,edge:boolean){
 const near=patientGap===1;
 let value=0;
 switch(pattern){
  case 'lookout':value=Math.min(2,t.height)*.68-Math.max(0,4-gap)*.46;break;
  case 'keeper':value=near?1.12:patientGap===2 ? .35 : 0;break;
  case 'medic':value=patientGap<=2 ? .65 : 0;break;
  case 'runner':value=gap===2 ? .38 : 0;break;
  case 'brawler':value=gap===1 ? .7 : -Math.min(3,gap-2)*.24;break;
  case 'driver':value=gap===2||gap===3 ? .32 : 0;break;
 }
 // Seek a useful home for the champion's actual passive. Dangerous
 // ground keeps its ordinary penalty, even for the Baron.
 if(!u.creature)switch(u.hero){
  case 'ler_ahh':if(t.field?.includes('fire')&&terrain(t).includes('water'))value+=.8;break;
  case 'oh_tipi':case 'fimu_yashiha':if(terrain(t).includes('water'))value+=.72;break;
  case 'treevor_mason':case 'joh_haynes':if(edge)value+=.78;break;
  case 'urzh':if(t.ground==='stone'||t.field?.includes('earth'))value+=.78;break;
  case 'nico_lai':if(t.ground==='crystal')value+=.95;break;
  case 'leaf_hidden':if(t.ground==='grass')value+=.48;break;
  case 'sai_laas':if(t.field?.includes('air'))value+=.62;break;
  case 'luuh_i_zeh':if(t.field?.includes('dark'))value+=.52;break;
 }
 return value;
}
export function preyValue(pattern:Pattern,v:Fighter,targets:Fighter[]){
 if(pattern==='runner')return targets.some(a=>a!==v&&dist(v,a)===1)?0:1.55;
 if(pattern==='stalker')return 1.65*(1-v.hp/v.maxHp)+Number(v.hp<v.maxHp)*.5;
 return 0;
}
