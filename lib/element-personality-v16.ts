import type {Element} from './game.ts';
import type {Spell} from './spells-v11.ts';

/** Short rule language shared by loadout building, targeting and the field guide. */
export const ELEMENT_PERSONALITIES: Record<Element,{verb:string;rule:string}> = {
  water:{verb:'Shape the route',rule:'Liquid Water floods: entering or leaving costs 2 movement. Wet quenches Burn. Start Wet and move into Flood to heal 1. Water force reaches 2 against Wet. Freezing creates dry ice. Slide off or lose 1 HP for staying.'},
  fire:{verb:'Make ground dangerous',rule:'Unmixed Fire hurts its final occupant for 1. Fire and Water alone form Steam, which halves spell damage and grants Wet. Add Earth to create Hot Spring.'},
  earth:{verb:'Hold the line',rule:'Unmixed Earth costs 2 movement to cross. Stay and Guard to heal 1. Earth force reaches 2 against Concussed. Barriers block routes and sight.'},
  air:{verb:'Keep momentum',rule:'Starting on an Air field gives +1 movement, without stacking with Haste. Pushes and pulls can land targets in field effects. Impact against a ruin or barrier causes 1 damage and Concussed; Guard resists force, Anchored stops it.'},
  light:{verb:'Protect the opening',rule:'Pure Light grants Clarity against incoming control. Heal 1 if you began Blind, Rooted, Chilled or Concussed.'},
  dark:{verb:'Undermine recovery',rule:'Pure Dark applies Wither, weakening future healing. Finish here already Withered and lose 1 HP. Leave or cleanse to escape.'},
};
export function spellSurfaceHint(spell:Spell):string {
  if(spell.freeze)return 'Adds Water. Freezes unmixed Water. Slide or take 1 for staying on the same icy hex.';
  return ({water:'Adds Water. Unmixed liquid Water slows passage and quenches Burn. Move here already Wet to heal 1.',fire:'Adds Fire. Unmixed Fire deals 1 terrain damage.',earth:'Adds Earth. Unmixed Earth slows passage. Guard in place to heal 1.',air:'Adds Air. Unmixed Air gives a running start.',light:'Adds Light. Unmixed Light grants Clarity and heals 1 after control.',dark:'Adds Dark. Unmixed Dark weakens healing and hurts Withered occupants for 1.'} as Record<Element,string>)[spell.element];
}
