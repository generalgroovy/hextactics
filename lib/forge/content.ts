import type {Element,Hero,Spell} from './model.ts';

// Each spell describes the cost printed on the action bar. The engine is
// the only place that resolves its footprint, timing, power and statuses.
export const spells:Record<string,Spell>={};
function move(element:Element,id:string,name:string,ap:2|3,range:number,radius:number,damage:number,description:string,effect='',push=0,heal=0){
  spells[id]={id,name,element,ap,range,radius,damage,description,...(effect?{effect}:{}),...(push?{push}:{}),...(heal?{heal}:{})};
}

move('fire','ember','Ember',2,5,1,3,'Ignite a patch of ground.');
move('fire','flare','Flare',3,4,2,3,'Set a wide area alight.','burn');
move('fire','ash','Cinderkick',2,3,1,2,'Shove rivals away from the flame.','',1);
move('fire','lance','Kiln Lance',3,6,0,4,'Punch through protection.','pierce');

move('water','jet','Water Jet',2,5,1,3,'Soak rivals and flood the lane.','wet');
move('water','tide','Warm Tide',2,4,1,0,'Wash away harmful marks.','cleanse',0,2);
move('water','current','Undertow',2,4,1,2,'Drag rivals one hex inward.','wet',-1);
move('water','freeze','Rime',3,5,2,3,'Freeze wet ground into a slide.','freeze');

move('earth','stone','Stone',2,5,1,3,'Leave a patch of firm ground.');
move('earth','roots','Briar Grip',3,4,2,2,'Root rivals for the next turn.','root');
move('earth','wall','Raise Cairn',2,4,0,2,'Aim at an empty hex to raise a wall.','wall');
move('earth','rampart','River Clay',2,4,1,0,'Shield an ally and restore health.','ward',0,1);

move('air','gust','Gust',2,5,1,2,'Push two hexes. Try a wall.','',2);
move('air','vacuum','Vacuum',2,4,1,2,'Pull two hexes. Gather a crowd.','',-2);
move('air','gale','Squall',3,5,2,3,'Spread a formation apart.','',1);
move('air','slipstream','Tailwind',2,5,2,0,'Help allies move farther.','haste',0,1);

move('light','bolt','Radiant Bolt',2,5,1,3,'Scorch rivals and mend allies.','',0,1);
move('light','mend','Mend',2,4,0,0,'Restore one ally and cleanse marks.','cleanse',0,3);
move('light','flash','Sunspot',3,5,2,3,'Blind rivals in a broad circle.','blind');
move('light','aegis','Dawn Shelter',3,4,2,0,'Shield allies and clear harmful marks.','ward cleanse',0,2);

move('dark','shade','Night Thorn',2,5,1,3,'Leave shadow on the ground.');
move('dark','drain','Siphon',2,4,0,3,'Draw health from a rival.','drain');
move('dark','snare','Nightweb',2,4,0,2,'Pin a rival in place.','root');
move('dark','eclipse','Eclipse',3,5,2,3,'Darken a wide area and draw health.','drain');

export const heroes:Record<string,Hero>={};
type Finale=[name:string,range:number,radius:number,damage:number,effect:string,push?:number,heal?:number];
function hero(id:string,name:string,race:string,elements:Element[],role:string,hp:number,passive:string,kit:[string,string,string,string],finale:Finale){
  const signature='art_'+id;
  const [title,range,radius,damage,effect,push=0,heal=0]=finale;
  const consequence=[push?(push>0?'Push ':'Pull ')+Math.abs(push):'',...effect.split(' ')].filter(Boolean).join(' · ');
  const description=consequence?consequence[0].toUpperCase()+consequence.slice(1):'';
  move(elements[0],signature,title,3,range,radius,damage,description,effect,push,heal);
  spells[signature].signature=true;
  heroes[id]={id,name,race,elements,role,hp,passive,trait:id,kit,signature};
}

// Affinities are ordered with the champion's native school first. Keeping
// the roster data here lets a new battle run without importing old resolvers.
hero('oh_tipi','Oh Tipi','Seakin',['water'],'Tide rider',11,
  'Move 1 farther from Water.',['jet','tide','freeze','current'],['Current Anchor',5,2,4,'wet',-2,1]);
hero('s_wayne','S. Wayne','Hobbit',['dark','light'],'Collector',10,
  'Deal 10 more to rivals with a harmful mark.',['shade','bolt','drain','mend'],['Shadow Budget',5,2,4,'drain blind']);
hero('red_baron','The Red Baron','Undead',['fire','water','dark'],'Fire warden',11,
  'Guard blocks 10 more near Fire.',['ember','jet','flare','shade'],['Last Redoubt',5,2,4,'burn ward']);
hero('grace_reava','Grace Riva','Sylph',['air','dark','light'],'Wind dancer',10,
  'Move 1 farther from high ground.',['gust','shade','vacuum','bolt'],['Falling Ribbon',6,2,3,'haste',-2,2]);
hero('wa_bidi','Wa Bidi','Goblin',['air'],'Scrapper',11,
  'Deal 10 more within two hexes.',['gust','vacuum','slipstream','gale'],['Scrap Spark',4,2,5,'burn',1]);
hero('steezo','Steezo','Goblin',['fire'],'Tinkerer',11,
  'Bent shots deal 10 more.',['ember','ash','flare','lance'],['Slide Encore',6,1,4,'blind pierce',2]);
hero('treevor_mason','Treevor the Mason','Treefolk',['earth','air','fire'],'Rampart',12,
  'Guard blocks 10 more beside a wall or tree.',['stone','gust','wall','ember'],["Mason's Stance",4,2,4,'root ward',0,1]);
hero('oll_i',"Oll' I",'Werewolf',['fire','earth','light'],'Brawler',12,
  'Strike deals 10 more.',['ember','stone','ash','mend'],['Cornered Bound',3,2,5,'pierce',1,1]);
hero('fluup','Fluup','Orc',['air','fire','water'],'Harrier',11,
  'Pull or push a burning rival 1 farther.',['gust','ember','vacuum','jet'],['Patient Reserve',5,2,4,'ward',-2,1]);
hero('nico_lai','Waka Aren Si','Gnome',['light','fire','air'],'Conductor',10,
  'Cast 1 farther from a crystal.',['bolt','ember','flash','gust'],['Quiet Circuit',6,2,3,'ward cleanse',0,2]);
hero('spai_si','Spai Si Meetboll','Demon',['air','dark'],'Outrider',11,
  'Push or pull a nearby rival 1 farther.',['gust','shade','gale','snare'],['Rising Feint',5,2,4,'pierce',2]);
hero('leaf_hidden','Leaf the Hidden','Treefolk',['water','air'],'Shelterer',11,
  'Cast 1 farther from grass.',['jet','gust','current','slipstream'],['Sheltered Sap',5,2,3,'cleanse ward',0,3]);
hero('ha_rekt','Ha Rekt','Wyrmborn',['air'],'Sky hunter',12,
  'Deal 10 more from above the target.',['gust','gale','vacuum','slipstream'],['Spent-Wing Rudder',5,2,4,'freeze',-1]);
hero('dr_apex','Dr. Apex','Stoneborn',['earth','water','dark'],'Disruptor',12,
  'Deal 10 more to rivals with Ward or on Earth.',['stone','jet','current','shade'],['Counterweight',5,1,5,'pierce',-2]);
hero('haara','Haara','Nymph',['light'],'Rescue runner',10,
  'Move 1 farther when hurt.',['bolt','mend','flash','aegis'],['Sunlit Pace',6,2,3,'haste cleanse',0,3]);
hero('hesus_christo','Hesus Christo','Elf',['earth','water','air'],'Bank keeper',10,
  'Wet rivals take 10 more from Earth.',['stone','jet','roots','gust'],['Grounded Reprise',5,2,4,'root',2]);
hero('grimm_bow','Grimm Bow','Troll',['light','earth'],'Last stand',12,
  'Guard blocks 10 more at half health or less.',['bolt','stone','rampart','mend'],['Second Breath',4,2,3,'ward',1,3]);
hero('biggy_bob','Biggy Bob','Dwarf',['earth'],'Artillerist',11,
  'Deal 10 more to a rooted rival.',['stone','roots','wall','rampart'],['Low Bellows',6,1,5,'root blind']);
hero('jan_wicked','Jan Wicked','Human',['dark','light','water'],'Duelist',10,
  'Deal 10 more to an isolated rival.',['shade','bolt','snare','jet'],['Measured Exit',5,2,4,'wet ward',2]);
hero('ba_djoh','Ba Djoh','Minotaur',['air','earth','dark'],'Line breaker',12,
  'Push or pull a rival at full health 1 farther.',['gust','stone','vacuum','shade'],['Open-Lane Charge',4,1,5,'pierce',3]);
hero('urzh','Urzh','Stoneborn',['fire'],'Forge keeper',12,
  'Guard blocks 10 more on stone or Earth.',['ember','lance','ash','flare'],['Weighted Resolve',4,2,4,'ward cleanse',0,2]);
hero('donnok','Don Doko Don','Dwarf',['earth'],'Smith',11,
  'Guard blocks 10 more beside an ally.',['stone','wall','roots','rampart'],['Set the Anvil',5,1,4,'cleanse ward',0,3]);
hero('djonah_thaan','Djonah Thaan','Vampire',['dark'],'Night hunter',10,
  'Deal 10 more on half health or less.',['shade','drain','snare','eclipse'],['Retreating Hunger',5,2,4,'burn drain']);
hero('luuh_i_zeh','Luuh I Zeh','Spiderkin',['dark'],'Trapper',10,
  'Cast 1 farther from shadow.',['shade','snare','eclipse','drain'],['Wall Thread',6,2,3,'root',-2]);
hero('juul_i_yaina','Juul I Yaina','Demon',['water'],'Wave dancer',10,
  'Push or pull Wet rivals 1 farther.',['jet','current','tide','freeze'],['Last Ember Step',5,2,4,'haste wet',2,1]);
hero('faab_i_yaina','Faab I Yaina','Angel',['light'],'Battle medic',10,
  'Cast 1 farther while at half health or less.',['bolt','flash','mend','aegis'],['Steady Descent',4,2,4,'ward',0,3]);
hero('joh_haynes','Joh Haynes','Orc',['earth'],'Siege guard',12,
  'Deal 10 more beside a wall or tree.',['stone','rampart','roots','wall'],['Unbroken Bearing',3,2,5,'ward',2]);
hero('h_le_ne','H. Lenee','Stoneborn',['fire','dark','light'],'Shard caster',11,
  'Piercing shots deal 10 more.',['ember','shade','lance','bolt'],['Quiet Facet',6,1,5,'pierce',1]);
hero('fimu_yashiha','Mifu','Treefolk',['water','light','earth'],'Rainkeeper',10,
  'Guard blocks 10 more while Wet.',['jet','bolt','tide','stone'],['Landing Dew',5,2,3,'haste cleanse',0,3]);
hero('sai_laas','Sy Laas','Nymph',['air','dark','fire'],'Skirmisher',10,
  'Cast 1 farther from an Air field.',['gust','shade','gale','ember'],['Bright Rush',5,2,4,'burn haste',2]);
hero('anh_kaah','Muun Sheyn','Sylph',['light','air'],'Moon keeper',10,
  'Move 1 farther while shielded.',['bolt','gust','slipstream','flash'],['Moonveil',5,2,4,'ward',2,1]);
hero('crokeh_taas','Crokeh Taas','Frogfolk',['light','fire'],'Lantern keeper',10,
  'Deal 10 more to a Blind rival.',['bolt','ember','flash','ash'],['Firefly Flash',6,2,4,'blind haste',0,1]);
hero('pah_ulusz','Pah Ulusz','Werewolf',['dark','earth'],'Tracker',11,
  'Deal 10 more to rivals at half health or less.',['shade','stone','drain','roots'],['Moon Snare',5,1,5,'root drain',-1]);

hero('kirtap_reburg','Kirtap Reburg','Hobbit',['dark','water'],'Lockkeeper',11,
  'Push and pull 1 farther from higher ground.',['shade','jet','current','snare'],['Undersluice',5,2,4,'wet drain',-2]);
hero('der_scheer','Der Scheer','Angel',['fire','air'],'Dawn herald',11,
  'Deal 10 more to rivals standing on Wind.',['ember','gust','gale','ash'],['Scarlet Wing',5,2,4,'burn haste',2]);

hero('dash_kins','Dash Kins','Seakin',['water','earth'],'Reef guard',11,
  'Guard blocks 10 more beside Water or ice.',['jet','stone','current','roots'],['Undershelf',5,1,4,'root wet',-1]);
hero('ler_ahh','Ler Ahh','Seakin',['water','fire'],'Mist weaver',11,
  'Cast 1 farther from Steam.',['jet','ember','ash','tide'],['Boiling Point',5,2,4,'cleanse',1,1]);
hero('maar_ihk','Maar Ihk','Werewolf',['earth','fire'],'Cliff hunter',12,
  'Deal 10 more to rivals beside a wall or tree.',['stone','ember','ash','wall'],['Fault Fang',4,1,4,'burn',2]);
hero('din_ihs','Din Ihs','Frogfolk',['water','light'],'Pond keeper',10,
  'Healing spells restore 10 more to Wet allies.',['jet','bolt','tide','flash'],['Lily Lantern',5,2,3,'cleanse ward',0,2]);

export function options(heroId:string):string[]{
  const champion=heroes[heroId];
  if(!champion)return [];
  const eligible=Object.values(spells).filter(s=>!s.signature&&champion.elements.includes(s.element)&&!champion.kit.includes(s.id));
  // Offer a close alternative in a second school before another heavy cast.
  eligible.sort((a,b)=>Number(a.element===champion.elements[0])-Number(b.element===champion.elements[0])||a.ap-b.ap);
  return [...champion.kit,...eligible.map(s=>s.id)].slice(0,6);
}
export const perks:Record<string,{name:string;detail:string}>={
  'cinder':{name:'Cinder',detail:'A rival on Fire takes 10 more damage.'},
  'brookling':{name:'Brookling',detail:'Move 1 farther from Water.'},
  'pebble':{name:'Pebble',detail:'Start each battle shielded for 2 turns.'},
  'pip':{name:'Pip',detail:'Start each battle with 2 turns of Haste.'},
  'wick':{name:'Wick',detail:'Cast 1 farther while shielded.'},
  'morrow':{name:'Morrow',detail:'Bent shots at wounded rivals deal 10 more.'},
  'boots':{name:'Glass skates',detail:'Move 1 farther from ice or a bridge.'},
  'hook':{name:'Anchor hook',detail:'Push or pull rivals on water or ice 1 farther.'},
  'star':{name:'Spare spark',detail:'Start each battle with 1 signature charge.'},
  'bell':{name:'Bronze bell',detail:'Strike deals 10 more to an injured rival.'},
  'lantern':{name:'Night glass',detail:'Cast 1 farther from high ground.'},
  'net':{name:'Fishing net',detail:'Guard blocks 10 more when standing in a field.'},
  'helm':{name:'Wasp helm',detail:'Move 1 extra step from any elemental field.'},
  'lens':{name:'Split lens',detail:'Bent shots from a field deal 10 more.'},
  'mail':{name:'Old chain',detail:'Guard blocks 10 more when a rival is next to you.'},
  'satchel':{name:'Lunch for two',detail:'Start each battle with 20 more health.'},
  'quill':{name:'Wind quill',detail:'Cast from high ground to add Air at impact.'},
  'bottle':{name:'Sea bottle',detail:'While Wet, your spells add Water at impact.'},
  'drum':{name:'Fault drum',detail:'Push and pull spells add Earth at impact.'},
  'coal':{name:'Live coal',detail:'Bend a shot to add Fire at impact.'},
  'halo':{name:'Sun mirror',detail:'While shielded, your spells add Light at impact.'},
  'fang':{name:'Wolf fang',detail:'At half health or less, add Dark at impact.'},
};
// Mah Mah guarantees one ordinary choice. This never grants an extra perk.
export const summitGifts=['star','lantern','net'] as const;
export type SummitGift=typeof summitGifts[number];
export const isGift=(id:unknown):id is SummitGift=>summitGifts.some(k=>k===id);
export const imprints=['quill','bottle','drum','coal','halo','fang'];
export const bonds:Record<Element,string>={fire:'cinder',water:'brookling',earth:'pebble',air:'pip',light:'wick',dark:'morrow'};
export function supportPerk(heroId:string){return bonds[heroes[heroId].elements[0]];}
