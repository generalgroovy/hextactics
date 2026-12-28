import {timingCue} from './element-rules.ts';
import {fieldCombination, fieldEffects, previewField, STATUS_DEFINITIONS, surfaceTraits, type Element, type SimCell, type Spell} from './tactics-v18.ts';

// Keep the short rule identical in the pair picker and under the battlefield.
// Read active effects so e.g. frozen Water never promises Wet.
export function fieldCue(cell:SimCell){
  const field=fieldCombination(cell);
  if(!field)return;
  const fx=fieldEffects(cell);
  const ice=cell.ice && field.id==='water';
  const lines=[
    cell.ice?'Slide to the edge of the ice':
      fx.movement==='flood'||fx.movement==='rough'?'2 movement to cross':
      fx.movement==='current'?'+1 movement next turn':'',
    fx.damageScale==='half'?'Half spell damage':'',
    fx.cover?'Block '+fx.cover+' damage':'',
    fx.hazard==='always'?'−1 HP':fx.hazard==='formed'?'−1 HP when formed':fx.hazard==='moved'?'−1 HP after moving':'',
    fx.heal?'+1 HP':'',fx.flux?(fx.flux>0?'+1':'−1')+' Flux':'',
    fx.cleanse?'Clear ailments':'',fx.wellBonus?'Double spring Flux':'',
    ...(fx.statuses??[]).map(status=>{
      const name=STATUS_DEFINITIONS.find(s=>s.id===status.id)?.name??status.id;
      return name+(status.power?' '+status.power:'')+(status.turns>1?' for '+status.turns+' turns':'');
    }),
    timingCue(fx),fx.consume?'One turn':'',
  ].filter(Boolean);
  return {name:ice?'Ice':field.name, color:ice?'#aedff7':field.color, rule:lines.join(' · ')||field.shortRule,
    detail:ice?surfaceTraits(cell).map(t=>t.description).join(' '):field.description};
}

export type Ground='plain'|Element;
type Ingredient=Pick<Spell,'element'|'freeze'>;
export function sharedField(first:Ingredient,second:Ingredient,terrain:Ground) {
  const tile:SimCell={q:0,r:0,well:false,height:0,biome:'plain',terrain};
  const cell=previewField(tile,[first.element,second.element],first.freeze||second.freeze);
  return fieldCue(cell)!;
}
