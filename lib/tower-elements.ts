import {combinationById,combinationFor,type CombinationDefinition,type CombinationMechanics} from './combinations-v16.ts';
import type {Element} from './game.ts';

// Apply only the final recipe. A larger mixture replaces the pair, even
// when both use the same material (ice, mist, mud, etc.).
type Cell={terrain:string;ttl?:number};
type Pair={line:string;counter:string;answer:Element;patch?:CombinationMechanics};
const pairs:Record<string,Pair>={
 steam:{line:'Half spell damage · blocks sight through it',counter:'Aim at the edge, step inside or use Strike.',answer:'air'},
 magma:{line:'Melts walls · slow · 1 damage',counter:'Cross before it forms or push the caster back onto it.',answer:'water'},
 quagmire:{line:'Wet · slow · stops pushes',counter:'Attack from range. Fire turns the mud into a healing spring.',answer:'fire'},
 arcstorm:{line:'1 on formation · clustered allies lose 1 Flux',counter:'Leave a gap between allies. Refreshing the storm does no damage.',answer:'water'},
 hailcurrent:{line:'Slide · Chilled cuts movement',counter:'Use the slide to coast past a threat. Clarity stops Chilled.',answer:'light'},
 sandblast:{line:'Ignores Ward · spells cost 1 more Flux',counter:'Guard still works. Strike to save Flux.',answer:'light'},
 solar_flare:{line:'Clarity · +1 Flux · clears Wither',counter:'Use direct damage or push the caster off the flare.',answer:'water'},
 mirrorwater:{line:'Heal 1 · Wet puts out Burn',counter:'Force them out or follow up with a spell that exploits Wet.',answer:'dark'},
 crystal_prism:{line:'1 cover now · 1 Ward next turn',counter:'Strike through cover or fire a piercing spell.',answer:'air'},
 lightbend:{line:'Haste · +1 reach from this field',counter:'Break sight with a wall or force the caster off the tile.',answer:'earth'},
 backdraft:{line:'Burn · moving costs 1 HP',counter:'Hold position to avoid the blast. Wet stops Burn.',answer:'water'},
 black_ice:{line:'Slide · Rooted stops the next move',counter:'Use Clarity before impact. Add Light before impact to stop the root.',answer:'light'},
 blightsoil:{line:'Wither for 2 turns · −1 Flux',counter:'Cleanse before healing. Guard offsets the Flux loss.',answer:'water'},
 shadowdraft:{line:'Blind · no downhill reach bonus',counter:'Close the gap or cast from outside the shadow.',answer:'earth'},
 penumbra:{line:'+1 AP · springs give 2 Flux',counter:'Deny the final landing with a push or pull.',answer:'fire'},
};
pairs.mirrorwater.patch={statuses:[{id:'wet',turns:1}]};
pairs.crystal_prism.patch={cover:1};
pairs.backdraft.patch={hazard:'moved'};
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
 stormglass:'Strike through the mist and save Flux.',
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
export function fieldCounter(id:string){return pairs[id]?.counter??replies[id]??''}
export function fieldAnswer(field:CombinationDefinition){
 const element=pairs[field.id]?.answer;
 if(!element)return;
 const mix=combinationFor([...field.elements,element])!;
 return {element,mix};
}
export function fieldHint(id:string){
 const field=combinationById(id);
 if(!field||field.elements.length<2)return '';
 const answer=fieldAnswer(field);
 return [towerRule(id),fieldCounter(id),answer?'Add '+answer.element+' → '+answer.mix.name+' · '+towerRule(answer.mix.id):''].filter(Boolean).join('\n');
}
