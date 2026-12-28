import {combinationById,activeEffects} from './element-rules.ts';
import {fieldNote} from './board-ink.ts';
import {fieldHint} from './tower-elements.ts';
import type {Point} from './game.ts';
import type {SimCell,SimEvent} from './tactics-v22.ts';

// The short pair is the tactical choice. The complete rule and every
// ingredient stay available on focus and in the mixer. No hidden orders.
const plays:Record<string,[string,string]>={
 fire:['Finish here −1 HP','Step off the flames'],
 water:['Start Wet, cross for +1 HP','Freeze the route'],
 ice:['Stay on ice −1 HP','Slide to a new hex'],
 earth:['Guard in place +1 HP','Change the ground first'],
 light:['After control +1 HP','Use damage over control'],
 air:['Start here for +1 move','Block the exit'],
 dark:['Already Withered −1 HP','Leave or cleanse Wither'],
 steam:['Half spell damage · blocks sight','Strike through the mist'],
 magma:['Slow · finish here −1 HP','Add Water for a Hot Spring'],
 quagmire:['Slow · stops pushes','Add Fire for a Hot Spring'],
 arcstorm:['New storm −1 HP · Haste','Spread out to keep Flux'],
 hailcurrent:['Stay on ice −1 HP · Chilled','Slide off the ice'],
 sandblast:['Ward bypassed · Concussed','Guard still blocks 1'],
 solar_flare:['Clarity · clears Wither','Use damage over control'],
 mirrorwater:['Heal 1 · Wet stops Burn','Pull them out of the pool'],
 crystal_prism:['1 cover now · Ward next turn','Strike through cover'],
 lightbend:['Haste · +1 reach from here','Break sight with a wall'],
 backdraft:['Burn · moving costs 1 HP','Hold still or soak Burn'],
 black_ice:['Rooted · stay on ice −1 HP','Add Light to thaw'],
 blightsoil:['Already Withered −1 HP','Cleanse before healing'],
 shadowdraft:['Blind · no downhill reach','Move closer to cast'],
 penumbra:['+1 AP · Withered risk −1 HP','Cleanse before landing'],
 hot_spring:['1 cover · +1 HP · +1 Flux','Pull them out of the spring'],
 geyser:['Moving costs 1 HP · Wet','Stand still to avoid the hit'],
 glasswind:['On formation −1 HP · cover','Strike to save Flux'],
 siltstream:['Slow · Wet · Haste','Block the way out'],
 dawn_mist:['Half spell damage · Cleanse','Use Strike in the mist'],
 hearthstone:['Heal 1 · Anchored','Push before Anchor sets'],
 lifeclay:['Heal 1 · Ward next turn','Hit before Ward sets'],
 sunstorm:['On formation −1 HP · Blind','Step out of their reach'],
 rainbow:['Heal 1 · Wet · +1 move','Block the exit'],
 sungrass:['1 cover · Clarity','Strike through cover'],
 scaldshade:['Half spell damage · Wither','Strike through the mist'],
 cinderbog:['Moving costs 1 HP · slow','Hold still to avoid the hit'],
 gravewater:['Cleanse · 1 cover · −1 Flux','Strike through cover'],
 ashwing:['Burn · Haste','Soak the runner'],
 rimeveil:['Blind · stay on ice −1 HP','Slide to a new hex'],
 dustveil:['Half spell damage · Blind','Strike in the dust'],
 ghostfire:['Finish here −1 HP · Clarity','Move off or push a foe in'],
 moonwell:['Heal 1 · Clarity · −1 Flux','Displace the healer'],
 tombglass:['2 cover · Ward · Wither','Pierce the shelter'],
 starless_wind:['Haste · Clarity · −1 Flux','Close in for a Strike'],
 weatherfront:['On formation −1 HP · Wet','Cross after the first flash'],
 sunforge:['Cleanse · 1 cover · +1 Flux','Displace the caster'],
 stormglass:['Half spell damage · Haste','Strike before they escape'],
 brass_canopy:['1 cover · Ward next turn','Pierce the canopy'],
 cloudgarden:['Heal 1 · Haste · Clarity','Block the way out'],
 obsidian_mire:['On formation −1 HP · 2 cover','Strike through cover'],
 black_squall:['Moving costs 1 HP · Wither','Hold still and cleanse'],
 hollow_furnace:['On formation −1 HP · −1 Flux','Guard for extra Flux'],
 peatstorm:['Slow · Haste · −1 Flux','Guard for extra Flux'],
 eclipse_spring:['Heal 1 then heat −1 HP','Push in after the heal'],
 mourning_sun:['Ward 2 · Anchored · Wither','Pierce the Ward'],
 stillwater:['Cleanse · stay on ice −1 HP','Slide to a new hex'],
 ghoststorm:['Half spell damage · Blind','Strike in the storm'],
 mooncurrent:['Blind · stay on ice −1 HP','Block the slide exit'],
 duskwood:['1 cover · spring bonus','Push off the spring'],
 summerheart:['Heal 1 · cover · Ward','Pierce the Ward'],
 black_weather:['Moving costs 1 HP · slow','Hold still to avoid the hit'],
 amber_vigil:['Half spell damage · Cleanse','Strike in the mist'],
 dreaming_sky:['Heal 1 · Haste · Blind','Keep out of reach'],
 nightglass:['2 cover · finish here −1 HP','Push a foe onto the glass'],
 elder_grove:['Heal 1 · Withered risk −1 HP','Cleanse before landing'],
 worldseed:['Half spell damage · Cleanse','Strike now or cast next turn'],
};

export function reactionCue(id:string,refresh=false){
 const [effect,answer]=plays[id]??[];
 if(!effect)return;
 const note=fieldNote(id);
 const flash=combinationById(id)?.mechanics.hazard==='formed';
 return {...note,effect:refresh&&flash?'Refreshed · no new hit':effect,answer,
  detail:fieldHint(id),flash:!!flash};
}

type Tile=Pick<SimCell,'ice'|'ttl'|'terrain'>;
export function activeField(tile?:Tile){
 if(tile?.ttl)return tile.ice&&tile.terrain==='water'?'ice':tile.terrain;
}
const key=(p:Point)=>p.q+','+p.r;
export function fieldClock(id:string,area:readonly Point[],cells:Map<string,Tile>){
 let low=Infinity,high=0;
 for(const p of area){
  const cell=cells.get(key(p));
  if(!cell?.ttl||activeField(cell)!==id)continue;
  low=Math.min(low,cell.ttl);high=Math.max(high,cell.ttl);
 }
 return high?(low===high?String(high):low+'–'+high)+' turn'+(high===1?'':'s'):'Impact only';
}

// Surface events occur after the spell ledger, sometimes after displacement.
// Show them separately, including zero-damage counters. Never parse prose.
export function surfaceResult(e:SimEvent,moved=false){
 if(e.kind!=='surface'||!e.unitId||!e.terrain||e.status)return;
 if(e.amount===1){
  if(e.terrain==='earth')return 'Wall −1 HP';
  const fx=activeEffects(combinationById(e.terrain==='ice'?'water':e.terrain),e.terrain==='ice');
  if(fx.exposure==='cold')return 'Frostbite −1 HP';
  if(fx.hazard==='moved'&&moved)return 'Movement −1 HP';
  if(fx.exposure==='decay')return 'Wither −1 HP';
  return fieldNote(e.terrain).name+' −1 HP';
 }
 return ({quagmire:'Force blocked',solar_flare:'Wither cleared',sandblast:'Ward bypassed',
  arcstorm:'Adjacent ally −1 Flux',penumbra:'+1 AP'} as Record<string,string>)[e.terrain];
}
