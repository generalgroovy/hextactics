/** Live field rules for Arena, Story and Tower. The v16 catalogue keeps the
 * stable IDs, masks, art and archived replay rules. Each ingredient below
 * supplies a playable effect. Never apply the recipes for smaller subsets. */
import {COMBINATIONS as catalogue,combinationMask,describeCombination,ELEMENT_ORDER,
 type CombinationDefinition as BaseField,type CombinationMechanics as BaseRules} from './combinations-v16.ts';
import type {Element,Point} from './game.ts';
import type {StatusApplication} from './spells-v11.ts';
export {ELEMENT_ORDER,combinationMask};
export type {ReactionId} from './combinations-v16.ts';

export type CombinationMechanics=BaseRules&{
 recovery?:'flow'|'brace'|'relief';
 exposure?:'cold'|'decay';
};
export type CombinationDefinition=Omit<BaseField,'mechanics'>&{mechanics:Readonly<CombinationMechanics>};
type Marks=Partial<Record<StatusApplication['id'],unknown>>;
type Fighter=Point&{statuses?:Marks};
const moved=(a:Point,b:Point)=>a.q!==b.q||a.r!==b.r;

const mark=(id:StatusApplication['id'],turns=1,power?:number):CombinationMechanics=>({
 statuses:[{id,turns,...(power===undefined?{}:{power})}],
});
const trait=(label:string,rules:CombinationMechanics)=>({label,rules});
const traits={
 fire:{
  embers:trait('1 damage',{hazard:'always'}),
  flash:trait('1 on formation',{hazard:'formed'}),
  scald:trait('1 if moved',{hazard:'moved'}),
  burn:trait('Burn',mark('burn')),
  heat:trait('+1 Flux',{flux:1}),
  vapor:trait('Half spell damage',{damageScale:'half'}),
 },
 water:{
  flood:trait('Slow · Wet · move while Wet to heal 1',{movement:'flood',...mark('wet'),recovery:'flow'}),
  soak:trait('Wet',mark('wet')),
  pool:trait('Heal 1',{heal:1}),
  mist:trait('Half spell damage',{damageScale:'half'}),
  marsh:trait('Flood · Cleanse',{movement:'flood',cleanse:true}),
  channel:trait('Flood',{movement:'flood'}),
  frost:trait('Slide · stay on ice −1 HP',{movement:'ice',exposure:'cold'}),
 },
 earth:{
  ground:trait('Slow · Guard in place to heal 1',{movement:'rough',recovery:'brace'}),
  bank:trait('Slow · 1 cover',{movement:'rough',cover:1}),
  mud:trait('Slow',{movement:'rough'}),
  stone:trait('1 cover',{cover:1}),
  rampart:trait('2 cover',{cover:2}),
  anchor:trait('Anchored',mark('anchored')),
  tremor:trait('Concussed',mark('concussed')),
 },
 air:{
  wind:trait('+1 starting move',{movement:'current'}),
  lift:trait('Haste',mark('haste')),
  chill:trait('Chilled',mark('chilled')),
  gust:trait('Concussed',mark('concussed')),
  screen:trait('Half spell damage',{damageScale:'half'}),
  grit:trait('Blind',mark('blind')),
 },
 light:{
  dawn:trait('Clarity · heal 1 after control',{...mark('clarity'),recovery:'relief'}),
  clear:trait('Clarity',mark('clarity')),
  heal:trait('Heal 1',{heal:1}),
  cleanse:trait('Cleanse',{cleanse:true}),
  ward:trait('1 Ward',mark('ward',1,1)),
  shield:trait('2 Ward',mark('ward',1,2)),
  spring:trait('2 Flux on springs',{wellBonus:1}),
  glow:trait('+1 Flux',{flux:1}),
 },
 dark:{
  gloom:trait('Wither · −1 HP if already Withered',{...mark('wither'),exposure:'decay'}),
  rot:trait('Wither 2 turns · −1 HP if already Withered',{...mark('wither',2),exposure:'decay'}),
  tithe:trait('−1 Flux',{flux:-1}),
  snare:trait('Rooted',mark('rooted')),
  shade:trait('Blind',mark('blind')),
  hunt:trait('−1 HP if moved',{hazard:'moved'}),
  reap:trait('−1 HP if already Withered',{exposure:'decay'}),
  vanish:trait('Disperses on impact',{consume:true}),
 },
};
type Recipe={[E in Element]?:keyof (typeof traits)[E]};
const recipes:Record<string,Recipe>={
 fire:{fire:'embers'},water:{water:'flood'},earth:{earth:'ground'},
 air:{air:'wind'},light:{light:'dawn'},dark:{dark:'gloom'},

 steam:{fire:'vapor',water:'soak'},
 magma:{fire:'embers',earth:'mud'},
 quagmire:{water:'soak',earth:'mud'},
 arcstorm:{fire:'flash',air:'lift'},
 hailcurrent:{water:'frost',air:'chill'},
 sandblast:{earth:'tremor',air:'wind'},
 solar_flare:{fire:'heat',light:'clear'},
 mirrorwater:{water:'soak',light:'heal'},
 crystal_prism:{earth:'stone',light:'ward'},
 lightbend:{air:'lift',light:'clear'},
 backdraft:{fire:'burn',dark:'hunt'},
 black_ice:{water:'frost',dark:'snare'},
 blightsoil:{earth:'mud',dark:'rot'},
 shadowdraft:{air:'wind',dark:'shade'},
 penumbra:{light:'spring',dark:'reap'},

 hot_spring:{fire:'heat',water:'pool',earth:'bank'},
 geyser:{fire:'scald',water:'soak',air:'wind'},
 glasswind:{fire:'flash',earth:'stone',air:'gust'},
 siltstream:{water:'soak',earth:'mud',air:'lift'},
 dawn_mist:{fire:'vapor',water:'soak',light:'cleanse'},
 hearthstone:{fire:'heat',earth:'anchor',light:'heal'},
 lifeclay:{water:'pool',earth:'mud',light:'ward'},
 sunstorm:{fire:'flash',air:'grit',light:'glow'},
 rainbow:{water:'soak',air:'wind',light:'heal'},
 sungrass:{earth:'stone',air:'wind',light:'clear'},
 scaldshade:{fire:'vapor',water:'soak',dark:'gloom'},
 cinderbog:{fire:'scald',earth:'mud',dark:'tithe'},
 gravewater:{water:'marsh',earth:'stone',dark:'tithe'},
 ashwing:{fire:'burn',air:'lift',dark:'reap'},
 rimeveil:{water:'frost',air:'lift',dark:'shade'},
 dustveil:{earth:'mud',air:'screen',dark:'shade'},
 ghostfire:{fire:'embers',light:'clear',dark:'tithe'},
 moonwell:{water:'pool',light:'clear',dark:'tithe'},
 tombglass:{earth:'rampart',light:'ward',dark:'gloom'},
 starless_wind:{air:'lift',light:'clear',dark:'tithe'},

 weatherfront:{fire:'flash',water:'soak',earth:'stone',air:'wind'},
 sunforge:{fire:'heat',water:'soak',earth:'stone',light:'cleanse'},
 stormglass:{fire:'vapor',water:'soak',air:'lift',light:'clear'},
 brass_canopy:{fire:'heat',earth:'stone',air:'wind',light:'ward'},
 cloudgarden:{water:'pool',earth:'stone',air:'lift',light:'clear'},
 obsidian_mire:{fire:'flash',water:'channel',earth:'rampart',dark:'gloom'},
 black_squall:{fire:'scald',water:'soak',air:'wind',dark:'gloom'},
 hollow_furnace:{fire:'flash',earth:'tremor',air:'wind',dark:'tithe'},
 peatstorm:{water:'soak',earth:'mud',air:'lift',dark:'tithe'},
 eclipse_spring:{fire:'embers',water:'pool',light:'glow',dark:'shade'},
 mourning_sun:{fire:'heat',earth:'anchor',light:'shield',dark:'gloom'},
 stillwater:{water:'frost',earth:'stone',light:'cleanse',dark:'tithe'},
 ghoststorm:{fire:'vapor',air:'lift',light:'ward',dark:'shade'},
 mooncurrent:{water:'frost',air:'lift',light:'glow',dark:'shade'},
 duskwood:{earth:'stone',air:'wind',light:'spring',dark:'tithe'},

 summerheart:{fire:'heat',water:'pool',earth:'stone',air:'wind',light:'ward'},
 black_weather:{fire:'scald',water:'mist',earth:'mud',air:'lift',dark:'tithe'},
 amber_vigil:{fire:'vapor',water:'soak',earth:'anchor',light:'cleanse',dark:'tithe'},
 dreaming_sky:{fire:'heat',water:'pool',air:'lift',light:'ward',dark:'shade'},
 nightglass:{fire:'embers',earth:'rampart',air:'wind',light:'ward',dark:'tithe'},
 elder_grove:{water:'pool',earth:'mud',air:'lift',light:'spring',dark:'reap'},
 worldseed:{fire:'heat',water:'mist',earth:'stone',air:'lift',light:'cleanse',dark:'vanish'},
};

const recoveryText={
 flow:'Start Wet and move to this flood to heal 1.',
 brace:'Guard without changing hex to heal 1.',
 relief:'Heal 1 if you began Blind, Chilled, Rooted or Concussed.',
};
export const iceRule='Slide · stay on ice −1 HP';
export function timingCue(fx:CombinationMechanics){
 if(fx.exposure==='cold')return 'Stay on ice −1 HP';
 if(fx.exposure==='decay')return 'Already Withered −1 HP';
 if(fx.recovery==='brace')return 'Guard in place +1 HP';
 if(fx.recovery==='relief')return 'After control +1 HP';
 if(fx.recovery==='flow')return 'Move while Wet +1 HP';
 return '';
}
export function timingRules(fx:CombinationMechanics){
 return [
  fx.recovery&&recoveryText[fx.recovery],
  fx.exposure==='cold'&&'Finish on the same icy hex you started on to lose 1 HP. Fresh ice is safe.',
  fx.exposure==='decay'&&'If already Withered, lose 1 HP here after pushes unless cleansed.',
 ].filter(Boolean).join(' ');
}
const parts=new Map<string,readonly {element:Element;label:string}[]>();
export function ingredients(id:string){return parts.get(id)??[]}
export function ingredientLine(id:string){
 return ingredients(id).map(({element,label})=>element[0].toUpperCase()+element.slice(1)+' → '+label).join('\n');
}
function compile(base:BaseField):CombinationDefinition{
 const recipe=recipes[base.id],rules:CombinationMechanics={},statuses:StatusApplication[]=[];
 if(!recipe||combinationMask(Object.keys(recipe) as Element[])!==base.mask)throw Error('Missing ingredient in '+base.id);
 const rows=base.elements.map(element=>{
  const part=(traits[element] as Record<string,ReturnType<typeof trait>>)[recipe[element]!];
  const {statuses:marks,...effects}=part.rules;
  for(const key of Object.keys(effects))if(key in rules)throw Error('Overlapping '+key+' in '+base.id);
  Object.assign(rules,effects);
  for(const mark of marks??[]){
   if(statuses.some(s=>s.id===mark.id))throw Error('Duplicate '+mark.id+' in '+base.id);
   statuses.push(Object.freeze({...mark}));
  }
  return Object.freeze({element,label:part.label});
 });
 parts.set(base.id,Object.freeze(rows));
 if(statuses.length)rules.statuses=Object.freeze(statuses);
 const timing=timingRules(rules);
 return Object.freeze({...base,shortRule:rows.map(r=>r.label).join(' · '),
  mechanics:Object.freeze(rules),description:[describeCombination(rules),timing].filter(Boolean).join(' ')});
}
export const COMBINATIONS=Object.freeze(catalogue.map(compile));
export const REACTIONS=Object.freeze(COMBINATIONS.filter(f=>f.elements.length>1));
const byId=new Map(COMBINATIONS.map(f=>[f.id,f]));
export const combinationFor=(elements:readonly Element[]):CombinationDefinition|undefined=>COMBINATIONS[combinationMask(elements)-1];
export const combinationById=(id:string)=>byId.get(id);
const frozen:Readonly<CombinationMechanics>=Object.freeze({...traits.water.frost.rules,statuses:Object.freeze([])});
export function activeEffects(field:CombinationDefinition|undefined,ice?:boolean):Readonly<CombinationMechanics>{
 return ice&&field?.id==='water'?frozen:field?.mechanics??{};
}

/** Recovery is settled with the volley, before force. Only marks from the
 * start of planning count. Shared Guard cover never grants the brace heal. */
export function fieldHealing(fx:CombinationMechanics,from:Fighter,at:Point,guard=false){
 const s=from.statuses;
 switch(fx.recovery){
  case 'flow':return Number(!!s?.wet&&moved(from,at));
  case 'brace':return Number(guard&&!moved(from,at));
  case 'relief':return Number(!!(s?.rooted||s?.chilled||s?.blind||s?.concussed));
  default:return fx.heal??0;
 }
}

/** Read the final hex after all pushes. One environmental damage budget is
 * shared with walls. Re-freezing the same ice never resets the cold clock. */
export function hazardHits(fx:CombinationMechanics,from:Fighter,to:Point,formed=false,wasIce=!formed,cleansed=false){
 return fx.hazard==='always'||fx.hazard==='formed'&&formed||fx.hazard==='moved'&&moved(from,to)
  ||fx.exposure==='cold'&&wasIce&&!moved(from,to)
  ||fx.exposure==='decay'&&!!from.statuses?.wither&&!cleansed;
}
export function hazardName(fx:CombinationMechanics,field:string,from:Point,to:Point){
 if(fx.exposure==='cold')return 'Frostbite';
 if(fx.hazard==='moved'&&moved(from,to))return field+' · movement';
 return fx.exposure==='decay'?field+' · Wither':field;
}
export function recoveryName(id?:string){
 if(id==='water')return 'Wet crossing';
 if(id==='earth')return 'Earth Guard';
 if(id==='light')return 'Light after control';
 return id&&combinationById(id)?.name||'Ground';
}
type ForceSpell={element:Element;push?:number};
export function forceSetup(spell:ForceSpell){
 if(Math.abs(spell.push??0)!==1)return;
 return spell.element==='water'?'wet':spell.element==='earth'?'concussed':undefined;
}
export function forceBonus(spell:ForceSpell){
 const mark=forceSetup(spell);
 return mark?' (2 vs '+(mark==='wet'?'Wet':'Concussed')+')':'';
}
export function forceStrength(spell:ForceSpell,victim:Fighter){
 const mark=forceSetup(spell);
 return (spell.push??0)*(mark&&victim.statuses?.[mark]?2:1);
}
