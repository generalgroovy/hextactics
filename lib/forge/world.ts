import {heroes,spells,perks,bonds,supportPerk,imprints} from './content.ts';
import {opening} from './traits.ts';
import {learned,repertoire} from './schools.ts';
import {arm,weaponIds,dropSpot,bySchool,stockBonus,type WeaponId} from './weapons.ts';
import {formFor,forms} from './forms.ts';
import {ringPair} from './rings.ts';
import {deployRivals,crossfireTip} from './encounters.ts';
import {mapFor,shore,enemyPosts} from './landscape.ts';
import {at,type Hex,type Element,type Squad,type Door,type Prize,type Battle,type Fighter} from './model.ts';

// Separate draws for the trail, terrain, rewards and combat. Reordering
// a menu or inspecting a different door cannot reroll an encounter.
export function stream(seed:string){
  let h=2166136261;
  for(let i=0;i<seed.length;i++)h=Math.imul(h^seed.charCodeAt(i),16777619);
  return ()=>{
    h=(h+0x6d2b79f5)|0;
    let x=Math.imul(h^(h>>>15),1|h);
    x^=x+Math.imul(x^(x>>>7),61|x);
    return ((x^(x>>>14))>>>0)/4294967296;
  };
}
function draw<T>(values:readonly T[],random:()=>number){
  const deck=values.slice();
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

// Each lane cycles through the complete armoury. Adjacent doors always
// offer different tools. One find per door regardless of attendance.
export function cache(seed:string,door:Door):WeaponId|undefined{
 if(door.floor<2)return;
 const deck=draw(weaponIds,stream(seed+'/armoury'));
 return deck[(door.floor-2+2*door.lane)%deck.length];
}

// Keep the pre-tide draws stable for saved games. The new faces
// enter only their own province deck or the summit's champion deck.
const coast:Record<string,string>={dash_kins:'tide',ler_ahh:'tide',maar_ihk:'crag',din_ihs:'sun'};
type Region={school:Element;heroes:string[];places:string[]};
const regions:Record<string,Region>={
  tide:{school:'water',heroes:['oh_tipi','ha_rekt','crokeh_taas','juul_i_yaina','hesus_christo'],places:['Tideglass Quay','Oyster Flats','The Broken Jetty']},
  kiln:{school:'fire',heroes:['steezo','wa_bidi','nico_lai','urzh','biggy_bob','donnok'],places:['Goblin Foundry','Ash Wharf','Bellows Yard']},
  grove:{school:'earth',heroes:['treevor_mason','fimu_yashiha','leaf_hidden','grimm_bow'],places:['Mosswood Ring','The Green Wall','Briar Court']},
  spire:{school:'air',heroes:['grace_reava','anh_kaah','fluup','sai_laas'],places:['Sylph Causeway','Sky Steps','Kite Landing']},
  crag:{school:'earth',heroes:['dr_apex','h_le_ne','ba_djoh','joh_haynes','oll_i'],places:['Split Quarry','Horn Pass','The Stoneborn Gate']},
  dusk:{school:'dark',heroes:['red_baron','djonah_thaan','pah_ulusz','luuh_i_zeh','s_wayne'],places:['Baron’s Barrow','Moon Fen','The Wolf Road']},
  sun:{school:'light',heroes:['haara','faab_i_yaina','jan_wicked','spai_si'],places:['Lantern Court','Sun Chapel','Firefly Gardens']},
  crown:{school:'dark',heroes:Object.keys(heroes).filter(id=>!coast[id]),places:['Sky Throne','Crown of Glass','The Last Gate']},
};
const fauna:Record<Element,[string,string,string,string,string,string]>={
  fire:['cinder','wicktail','ashwing','hearthback','kilnhorn','sunmane'],
  water:['puddle','brookling','reedcoil','tideplume','iceback','floodhorn'],
  earth:['pebble','burrpaw','cairnback','rootspring','flintstag','ironcoil'],
  air:['pip','whisk','whistle','vaneheron','stormwing','thunderhorn'],
  light:['wick','lanternpaw','glimmerfin','dawnkeeper','haloheart','sunmeadow'],
  dark:['morrow','duskmote','inkcoil','shadefox','nightplume','hollowhorn'],
};
const tokens:Record<Element,string>={fire:'wa_bidi',water:'oh_tipi',earth:'treevor_mason',air:'grace_reava',light:'haara',dark:'s_wayne'};
const bestiary:Record<Element,string[]>={fire:['ember','ash','flare','lance'],water:['jet','current','tide','freeze'],earth:['stone','wall','rampart','roots'],air:['gust','vacuum','slipstream','gale'],light:['bolt','mend','flash','aegis'],dark:['shade','snare','drain','eclipse']};
function creature(element:Element,tier:number,random:()=>number){
  return 'creature-'+element+'-'+fauna[element][2*tier+Math.floor(random()*2)];
}
export function face(id:string){
  if(heroes[id])return heroes[id];
  const [,school,slug]=id.split('-');
  if(!fauna[school as Element]?.includes(slug))throw Error('Unknown rival');
  return {id,name:slug[0].toUpperCase()+slug.slice(1),elements:[school as Element],race:'Elemental'};
}

const hints=[
  'Move first. Aim at the landing.',
  'A shot can stop another in flight.',
  'Use the same target with two elements.',
  'Try a shot around the wall.',
  'Push a rival onto the flank.',
  'A raised bank opens a longer shot.',
  'A Guard can lend a shot its element.',
  'Keep a path open between the wings.',
  'The centre is exposed on both sides.',
];
const landscapes=Object.keys(regions).filter(k=>k!=='crown');
const newcomers:Record<string,string>={kirtap_reburg:'dusk',der_scheer:'kiln'};
// Earlier seeds shuffled only the candidates whose opening school
// differed. Preserve the deck order for pre-Expedition draws.
const formerSchool:Record<string,Element>={
 wa_bidi:'fire',oll_i:'earth',nico_lai:'fire',ha_rekt:'water',grimm_bow:'earth',
 jan_wicked:'water',ba_djoh:'earth',djonah_thaan:'fire',faab_i_yaina:'fire',h_le_ne:'earth',anh_kaah:'earth'
};
const primary=(id:string,current:boolean)=>!current&&formerSchool[id]||heroes[id].elements[0];
export function doors(seed:string,floor:number,rules?:2,tides=rules===2):Door[]{
  if(!Number.isInteger(floor)||floor<1||floor>9)return [];
  // A central player visits every ordinary province once before the
  // final ascent. Side trails sample two different neighbouring schools.
  const trail=draw(landscapes,stream(seed+'/trail'));
  if(seed.toUpperCase()==='FIRE'){
    const kiln=trail.indexOf('kiln');
    [trail[0],trail[kiln]]=[trail[kiln],trail[0]];
  }
  const random=stream(seed+'/doors/'+floor);
  const rest=[3,6,8].includes(floor)?(random()<.5?0:2):-1;
  const elite=floor>=3&&floor<9?(rest===0?2:rest===2?0:random()<.5?0:2):-1;
  return (floor===9?[1]:[0,1,2]).map(lane=>{
    const theme=floor===9?'crown':trail[(floor+trail.length-1+[2,0,4][lane])%trail.length];
    const region=regions[theme];
    // Historic saves draw the exact original roster. Even an unselected
    // name would shift every subsequent draw from this seed.
    const roster=rules===2?[...region.heroes,...Object.keys(newcomers).filter(id=>heroes[id]&&newcomers[id]===theme)]:
      theme==='crown'?region.heroes.filter(id=>!newcomers[id]):region.heroes;
    const locals=draw(roster,random);
    if(tides&&rules===2&&floor>=3){
      const insert=stream(seed+'/locals/'+floor+'/'+lane);
      for(const [id,place] of Object.entries(coast))if(theme==='crown'||place===theme){
        locals.splice(Math.floor(insert()*(locals.length+1)),0,id);
      }
    }
    const kind:Door['kind']=floor===9?'boss':lane===rest?'camp':lane===elite?'elite':'battle';
    const title=kind==='camp'?['Geyser Inn','Windbreak','Moss Market'][Math.floor(random()*3)]:draw(region.places,random)[0];
    const school=region.school;
    const other=regions[trail[(floor+lane+3)%trail.length]].school;
    const threats:string[]=[];
    if(kind!=='camp'){
      if(floor===1&&school==='fire')threats.push('creature-fire-cinder');
      else if(floor<=2)threats.push(creature(school,floor-1,random));
      else if(floor===9){
        const chief=locals[0];
        const rival=locals.find(h=>primary(h,tides)!==primary(chief,tides))!;
        if(rules===2)threats.push(chief,rival,'creature-fire-cinder','creature-fire-wicktail');
        else threats.push(chief,rival,creature(other,0,random));
      }else if(floor>=7||kind==='elite'&&floor>=5){
        threats.push(locals[0],locals[1]);
        if(kind==='elite')threats.push(creature(other,0,random));
      }else{
        threats.push(locals[0],creature(school,Number(floor>=5||kind==='elite'),random));
      }
    }
    const paths=floor===9?[]:floor===8?[1]:lane===1?[0,1,2]:lane===0?[0,1]:[1,2];
    const form=kind==='camp'?undefined:formFor(seed,floor,lane,rules===2?deck=>draw(deck,stream(seed+'/forms')):undefined);
    return {id:'f'+floor+'l'+lane,title,theme,kind,floor,lane,paths,enemies:threats,...(form?{form}:{}),...(rules===2?{rules}:{}),
      hint:kind==='camp'?'Choose a gift. No fight.':rules===2&&form==='crown'?crossfireTip:form?forms[form].tip:hints[floor-1]};
  });
}

function champion(id:string,seat:number,unit:string,p:Hex,book:string[],powers:string[]):Fighter{
  const c=heroes[id];
  const fighter:Fighter={...at(p),id:unit,seat,hero:id,name:c.name,hp:c.hp,maxHp:c.hp,spells:[...book],trait:c.trait,
    perks:[...new Set(powers)],charge:0,status:{}};
  opening(fighter);
  return fighter;
}
function rival(door:Door,id:string,index:number,p:Hex):Fighter{
  const unit='e'+index;
  if(heroes[id]){
    const c=heroes[id];
    const book=door.floor<=4?c.kit.slice(0,2):door.floor<7?c.kit:[...c.kit,c.signature];
    const f=champion(id,-1,unit,p,book,[]);
    const close=c.hp===12;
    f.brain=door.floor===4&&index===0?'guard':close?'hunter':index===0?'sniper':'support';
    // On the first ordinary two-champion floor one rival has 2 fewer
    // hearts. Focusing that wing is a viable alternative to holding both.
    const apprentice=door.floor<5||door.floor===7&&door.kind==='battle'&&index===1;
    f.hp=f.maxHp=c.hp-(apprentice?2:0);
    // Both champions are one good action from their signature. Stopping a
    // clean hit or draining a charge now buys a turn on the central volley.
    if(door.rules===2&&door.form==='crown')f.charge=2;
    // Visible equipment belongs to the door. A party entering late, alone
    // or together meets exactly the same armed guard.
    if(door.kind==='elite'&&(index===0||door.floor>=5)||door.floor===9&&index===1){
      arm(f,bySchool(c.elements[0]));
      if(door.kind==='elite'&&door.floor>=5&&index===0){
        f.status.ward=2;f.charge=1;
        if(!f.spells.includes(c.signature))f.spells.push(c.signature);
      }
    }
    return f;
  }
  const school=face(id).elements[0],slug=id.split('-')[2];
  const place=fauna[school].indexOf(slug),tier=Math.floor(place/2);
  const book=bestiary[school];
  const hp=[4,6,8][tier];
  if(door.rules===2&&door.form==='crown'){
    return {...at(p),id:unit,seat:-1,hero:tokens[school],creature:id,name:face(id).name,
      hp,maxHp:hp,charge:0,perks:[],status:{ward:1},trait:'',spells:['flare'],brain:'sentry'};
  }
  const techniques=door.floor===1?[book[0]]:tier===0?[book[0],book[1]]:tier===1?[book[0],book[1+place%2]]:[book[0],book[2],book[3]];
  if(door.rules===2&&door.form){
    // Native techniques do a different job on different boards. Push and
    // pull near ice and vents, screen an approach, or hold a narrow bridge.
    const dislodge=door.form==='forge'||door.form==='mirror';
    const choke=door.form==='gate'||door.form==='ford';
    const choice=dislodge?book.find(id=>spells[id].push):
      choke?book.find(id=>spells[id].effect?.match(/root|wall|blind/)):undefined;
    if(choice&&choice!==book[0])techniques[1]=choice;
  }
  return {...at(p),id:unit,seat:-1,hero:tokens[school],creature:id,name:face(id).name,
    hp,maxHp:hp,charge:0,perks:[],status:{},trait:'',spells:techniques,
    brain:door.floor===1?'training':place%2===0?'hunter':'support'};
}

type TravellingSquad=Squad&{reserves?:Record<string,string[]>};
export function battle(seed:string,door:Door,squads:TravellingSquad[],rings=door.rules===2,partners=false):Battle{
  if(door.kind==='camp'||!door.enemies.length)throw Error('There is no fight at camp.');
  if(!squads.length||squads.length>8||new Set(squads.map(s=>s.seat)).size!==squads.length)throw Error('Choose a party.');
  const seats=squads.slice().sort((a,b)=>a.seat-b.seat),party:Fighter[]=[];
  const posts=shore(door.floor);
  // Keep the teaching shots fixed. After that, rotate the same reserved
  // landing cells so friends do not always start behind the same players.
  const offset=door.rules===2&&door.floor>2&&seats.length>2?door.floor-2:0;
  for(const [i,squad] of seats.entries()){
    const id=squad.hero,c=heroes[id];
    const reserve=squad.allies.find(other=>other!==id);
    const book=door.floor<3?(squad.sign?learned(squad.kit,door.floor):squad.kit.slice(0,door.floor)):[...squad.kit,c.signature];
    // Deployment gives each partner the other's elemental perk. It never
    // enters the bag, stacks with a duplicate, or changes the prize pool.
    const powers=(partners||seats.length>1)&&reserve?[...squad.perks,supportPerk(reserve)]:squad.perks;
    const deploy=(fighter:Fighter)=>{
      if(squad.sign)fighter.sign=squad.sign;
      const weapon=squad.hands?.[fighter.hero];
      if(weapon&&squad.weapons?.includes(weapon)){
        arm(fighter,weapon);
        fighter.maxHp+=stockBonus(squad);fighter.hp=fighter.maxHp;
      }
      party.push(fighter);
    };
    deploy(champion(id,squad.seat,'p'+squad.seat,posts[(i+offset)%seats.length],book,powers));
    if(seats.length===1&&reserve){
      const saved=squad.reserves?.[reserve]??(squad.sign?repertoire(reserve):heroes[reserve].kit);
      deploy(champion(reserve,squad.seat,'a'+squad.seat,posts[1],[...saved,heroes[reserve].signature],partners?[...squad.perks,supportPerk(id)]:[]));
    }
  }
  const sentries=enemyPosts(seed,door);
  const foes=door.enemies.map((id,i)=>rival(door,id,i,sentries[i]));
  const tiles=mapFor(seed,door,stream(seed+'/'+door.id+'/map'));
  const weapon=cache(seed,door);
  const spot=weapon&&dropSpot(tiles,[...posts,...sentries],posts[0],stream(seed+'/'+door.id+'/drop')());
  const find=weapon&&spot?{...at(spot),weapon,ineligible:seats.filter(s=>s.weapons?.includes(weapon)).map(s=>s.seat)}:undefined;
  const game:Battle={seed,floor:door.floor,round:1,theme:door.theme,title:door.title,...(door.form?{form:door.form}:{}),...(door.rules===2?{rules:door.rules}:{}),tiles,units:[...party,...foes],...(find&&find.ineligible.length<seats.length?{find}:{})};
  if(rings&&door.rules===2){
    const ends=ringPair(game);
    if(ends){game.pairs=true;game.rings=ends;deployRivals(game,door)}
  }
  return game;
}

function companionChoices(seed:string,squad:Squad,tides:boolean):Prize[]{
  const founder=heroes[squad.hero];
  const start=spells[squad.kit[0]].element;
  const alternatives=draw(Object.values(heroes).filter(c=>!coast[c.id]&&c.id!==founder.id&&primary(c.id,tides)!==start&&
    (squad.rules===2||!newcomers[c.id])),stream(seed));
  if(tides){
   const insert=stream(seed+'/coast');
   for(const id of Object.keys(coast))if(id!==founder.id&&spells[heroes[id].kit[0]].element!==start){
    alternatives.splice(Math.floor(insert()*(alternatives.length+1)),0,heroes[id]);
   }
  }
  const offered:Prize[]=[];
  const schools=new Set<Element>();
  for(const c of alternatives){
    const type=primary(c.id,tides);
    if(schools.has(type))continue;
    schools.add(type);
    offered.push({id:'hero-'+c.id,kind:'hero',name:c.name,value:c.id,detail:c.role+' · '+c.passive});
    if(offered.length===3)break;
  }
  return offered;
}
export function prizes(seed:string,door:Door,squad:Squad,tides=squad.rules===2):Prize[]{
  if(door.floor===9)return [];
  const salt=seed+'/'+door.id+'/'+squad.hero+'/prize';
  if(door.floor===2)return companionChoices(salt,squad,tides);
  const rng=stream(salt);
  const c=heroes[squad.hero],reserve=squad.allies.find(id=>id!==c.id);
  const blocked=[...squad.perks,...(reserve?[supportPerk(reserve)]:[])];
  if(c.id==='oh_tipi')blocked.push(bonds.water);
  const canPush=squad.kit.some(k=>spells[k].push);
  const useful=(id:string)=>!blocked.includes(id)&&(!['hook','drum'].includes(id)||canPush)
    &&(!imprints.includes(id)||door.floor>1&&!squad.perks.some(p=>imprints.includes(p)));
  const standard=draw(Object.keys(perks).filter(useful),rng);
  if(door.floor===1&&tides&&squad.gift&&standard.indexOf(squad.gift)>2)standard[1]=squad.gift;
  const owned=new Set(squad.kit);
  const spellsLeft=draw(Object.values(spells).filter(s=>!s.signature&&!owned.has(s.id)&&c.elements.includes(s.element)),rng);
  const gear=(id:string):Prize=>({id:'perk-'+id,kind:'perk',value:id,...perks[id]});
  const technique=(s:SpellCard):Prize=>({id:'spell-'+s.id,kind:'spell',name:s.name,value:s.id,detail:s.description});
  // A party can trade every useful perk to a specialist who already knows
  // their entire school. Let that champion leave without duplicating loot.
  if(!standard.length&&!spellsLeft.length)return [
    {kind:'pass',id:'pass',value:'',name:'Keep loadout',detail:'No new perks or spells available.'}
  ];
  // Harder sides guarantee a transformative imprint if one is still free.
  const special=standard.find(id=>imprints.includes(id));
  if(standard.length<3||!spellsLeft.length){
    const items=door.kind==='elite'&&special?[special,...standard.filter(id=>id!==special)]:standard;
    return [...items.map(gear),...spellsLeft.map(technique)].slice(0,3);
  }
  if(door.kind==='elite'){
    const first=special??standard[0];
    return [gear(first),technique(spellsLeft[0]),gear(standard.find(id=>id!==first)!)];
  }
  if(door.floor===1||door.kind==='camp')return [gear(standard[0]),gear(standard[1]),gear(standard[2])];
  return [gear(standard[0]),technique(spellsLeft[0]),gear(standard[1])];
}
type SpellCard=typeof spells[string];
