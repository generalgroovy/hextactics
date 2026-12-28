import {iceRule,combinationById,combinationFor,type CombinationDefinition,type CombinationMechanics} from './element-rules.ts';
import type {Element} from './game.ts';

// Apply only the final recipe. A larger mixture replaces the pair, even
// when both use the same material (ice, mist, mud, etc.).
type Cell={terrain:string;ttl?:number};
type Pair={line:string;counter:string;answer:Element;patch?:CombinationMechanics};
const pairs:Record<string,Pair>={
 steam:{line:'Half spell damage · Wet · blocks sight through it',counter:'Aim at the edge, step inside or use Strike.',answer:'air'},
 magma:{line:'Melts walls · slow · 1 damage',counter:'Cross before it forms or push the caster back onto it.',answer:'water'},
 quagmire:{line:'Wet · slow · stops pushes',counter:'Attack from range. Fire turns the mud into a healing spring.',answer:'fire'},
 arcstorm:{line:'1 on formation · Haste · adjacent allies −1 Flux',counter:'Leave a gap between allies. Refreshing the storm does no damage.',answer:'water'},
 hailcurrent:{line:'Slide · Chilled · stay on ice −1 HP',counter:'Slide out next turn to avoid the cold. Clarity stops Chilled.',answer:'light'},
 sandblast:{line:'Ignores Ward · spells cost 1 more Flux · +1 starting move',counter:'Guard still works. Strike to save Flux.',answer:'light'},
 solar_flare:{line:'Clarity · +1 Flux · clears Wither',counter:'Use direct damage or push the caster off the flare.',answer:'water'},
 mirrorwater:{line:'Heal 1 · Wet puts out Burn',counter:'Force them out or follow up with a spell that exploits Wet.',answer:'dark'},
 crystal_prism:{line:'1 cover now · 1 Ward next turn',counter:'Strike through cover or fire a piercing spell.',answer:'air'},
 lightbend:{line:'Haste · Clarity · +1 reach from here',counter:'Break sight with a wall or force the caster off the tile.',answer:'earth'},
 backdraft:{line:'Burn · moving costs 1 HP',counter:'Hold position to avoid the blast. Wet stops Burn.',answer:'water'},
 black_ice:{line:'Slide · Rooted · stay on ice −1 HP',counter:'Clarity blocks Rooted. Add Light to thaw the ice.',answer:'light'},
 blightsoil:{line:'Slow · Wither 2 turns · −1 HP if already Withered · −1 Flux',counter:'Cleanse before healing. Guard offsets the Flux loss.',answer:'water'},
 shadowdraft:{line:'Blind · no downhill bonus · +1 starting move',counter:'Close the gap or cast from outside the shadow.',answer:'earth'},
 penumbra:{line:'+1 AP · springs give 2 Flux · −1 HP if Withered',counter:'Cleanse Wither before claiming the AP. A push can deny the landing.',answer:'fire'},
};
pairs.blightsoil.patch={flux:-1};

export function towerEffects(cell:Cell,base:Readonly<CombinationMechanics>,enabled=true):Readonly<CombinationMechanics>{
 const patch=enabled&&cell.ttl&&pairs[cell.terrain]?.patch;
 return patch?{...base,...patch}:base;
}
export function shotWard(cell:Cell,power:number){return cell.ttl&&cell.terrain==='sandblast'?0:power}
export function towerReach(cell:Cell,downhill:boolean){
 return Number(downhill&&!(cell.ttl&&cell.terrain==='shadowdraft'))+Number(!!cell.ttl&&cell.terrain==='lightbend');
}
export const holdsFast=(c?:Cell)=>!!c?.ttl&&c.terrain==='quagmire';
export function towerRule(id:string){
 if(id==='ice')return iceRule;
 const field=combinationById(id);
 if(!field)return '';
 if(pairs[id])return pairs[id].line;
 if(field.elements.length===1)return field.shortRule;
 const m=field.mechanics;
 return [
  m.movement&&({current:'+1 move',ice:'Slide',rough:'Slow',flood:'Flood'})[m.movement],
  m.cover&&m.cover+' cover',m.damageScale&&'Half spell damage',
  m.cleanse&&'Cleanse',m.heal&&'+1 HP',m.flux&&(m.flux>0?'+1':'−1')+' Flux',
  m.wellBonus&&'2 Flux on springs',
  ...(m.statuses??[]).map(s=>s.id==='ward'?(s.power??1)+' Ward':s.id[0].toUpperCase()+s.id.slice(1)),
  m.hazard&&({always:'−1 HP',moved:'−1 HP if moved',formed:'−1 HP on formation'})[m.hazard],
  m.exposure==='cold'&&'Stay on ice −1 HP',m.exposure==='decay'&&'Already Withered −1 HP',
  m.consume&&'Once',
 ].filter(Boolean).join(' · ');
}

// Larger recipes have one specific response, not a pile of pair rules.
const replies:Record<string,string>={
 hot_spring:'Strike through cover or drag the occupant out before the next heal.',
 geyser:'Stay put to avoid the arrival hit. A push can still trigger it.',
 glasswind:'Strike through cover while Concussion makes spells expensive.',
 siltstream:'Guard the exit. Haste helps the next step out of the mud.',
 dawn_mist:'Use Strike. The mist protects against spells and clears ailments.',
 hearthstone:'Burst the occupant now. Anchored stops the next push.',
 lifeclay:'Strike before the new Ward takes effect.',
 sunstorm:'Keep your distance until Blind wears off.',
 rainbow:'Block the exit with a wall before the healed fighter can sprint.',
 sungrass:'Close to melee. Cover does not reduce a Strike.',
 scaldshade:'Strike through the mist before Wither expires.',
 cinderbog:'Stand still. A pull into the bog can still hurt.',
 gravewater:'Use direct damage while the flood clears incoming ailments.',
 ashwing:'Soak the runner to stop Burn or wall off their flank.',
 rimeveil:'Aim along the ice lane. Clarity prevents Blind.',
 dustveil:'Use Strike or force the occupant off the sheltered lane.',
 ghostfire:'Use damage instead of control. Knock the target onto the flames.',
 moonwell:'Force the occupant out after the Flux tax and before the next heal.',
 tombglass:'Pierce the cover while Wither weakens healing.',
 starless_wind:'Use the extra movement to reach melee and conserve Flux.',
 weatherfront:'Cross after it forms. Refreshes cannot repeat the shock.',
 sunforge:'Push the caster out before the next cleanse and refill.',
 stormglass:'Strike through the mist before Haste lets the runner escape.',
 brass_canopy:'Pierce the canopy or pull its occupant out of cover.',
 cloudgarden:'Block the runner’s next landing with a wall.',
 obsidian_mire:'Strike through the heavy cover. The mud makes retreat costly.',
 black_squall:'Stay put and cleanse Wither before healing.',
 hollow_furnace:'Wait out the first spark and Guard to fund the next spell.',
 peatstorm:'Guard to recover Flux before crossing the slow lane.',
 eclipse_spring:'Push the foe onto the heat after the healing window.',
 mourning_sun:'Use piercing attacks while Wither limits the next heal.',
 stillwater:'Target the end of the slide with damage instead of control.',
 ghoststorm:'Close to Strike while Blind limits their reply.',
 mooncurrent:'Cut off the ice exit before the caster can spend the extra Flux.',
 duskwood:'Push the occupant off the spring to deny the final payout.',
 summerheart:'Fire before the Ward arrives or pierce it next turn.',
 black_weather:'Hold still to avoid the hit. Strike to save Flux.',
 amber_vigil:'Guard to offset the tax. Incoming control is cleansed.',
 dreaming_sky:'Back away. Blind shortens the runner’s reach.',
 nightglass:'Strike through cover. Push a rival onto the damaging glass.',
 elder_grove:'Displace the healer before the spring pays out.',
 worldseed:'Strike now or hold spells until the field vanishes next round.',
};
// The mixer already lists every ingredient. Only explain the extra Tower
// rule here so the outcome stays readable with all six slots occupied.
const towerExtras:Record<string,string>={
 steam:'Blocks sight through the mist.',
 magma:'Melts temporary walls.',
 quagmire:'Stops pushes and pulls.',
 arcstorm:'On formation, lose 1 Flux recovery if next to an ally.',
 sandblast:'Ordinary shots bypass Ward.',
 solar_flare:'Clears Wither.',
 lightbend:'Cast one hex farther from here.',
 blightsoil:'Recover 1 less Flux.',
 shadowdraft:'No downhill range bonus.',
 penumbra:'End here for 1 extra AP.',
};
export const towerExtra=(id:string)=>towerExtras[id];

export function fieldCounter(id:string){return pairs[id]?.counter??replies[id]??''}
export function fieldAnswer(field:CombinationDefinition){
 const element=pairs[field.id]?.answer;
 if(!element)return;
 const mix=combinationFor([...field.elements,element])!;
 return {element,mix};
}
export const basePlays:Record<Element,string>={
 fire:'Push a foe back into the heat. Wet stops Burn, but the ground still hurts.',
 water:'Start Wet, then move into Flood to heal 1. Water pushes and pulls reach 2 against Wet.',
 earth:'Guard on your starting hex to heal 1. Earth pushes and pulls reach 2 against Concussed.',
 air:'Use the extra step to line up a push. A wall hit deals 1 and leaves Concussed.',
 light:'Heal 1 if you began Blind, Rooted, Chilled or Concussed. Clarity blocks new control.',
 dark:'Start Withered and finish here to lose 1 HP. Leave or cleanse before the hit.',
};
export function fieldHint(id:string){
 const field=combinationById(id);
 if(id==='ice')return iceRule+'\nFresh ice is safe. Change hex next turn.';
 if(!field)return '';
 if(field.elements.length===1)return field.shortRule+'\n'+basePlays[field.id as Element];
 const answer=fieldAnswer(field);
 return [towerRule(id),fieldCounter(id),answer?'Add '+answer.element+' → '+answer.mix.name+' · '+towerRule(answer.mix.id):''].filter(Boolean).join('\n');
}
