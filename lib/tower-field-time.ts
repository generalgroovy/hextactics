/** Terrain decisions use the same public clock as combat. Timers shown at
 * planning include this exchange. Fresh fields have one extra tick until cleanup. */
import type {CombinationMechanics} from './combinations-v16.ts';
import type {Point} from './game.ts';
import type {SimCell,SimUnit} from './tactics-v22.ts';
import type {Spell} from './spells-v20.ts';

export function hazardHits(fx:Readonly<CombinationMechanics>,from:Point,to:Point,formed=false){
 return fx.hazard==='always'||fx.hazard==='formed'&&formed||fx.hazard==='moved'&&(from.q!==to.q||from.r!==to.r);
}

/** Price only the turns *after* the one already scored by fieldValue.
 * A mobile target can leave. Avoid counting formation damage, one-shot
 * reactions, future unearned kills, or repeated free healing at full HP. */
export function stayingValue(cell:SimCell,fx:Readonly<CombinationMechanics>,unit:SimUnit,tax=0){
 if(!cell.ttl||cell.ttl<=1||fx.consume)return 0;
 const later=cell.ttl-1;
 const held=!!unit.statuses.rooted||fx.movement==='flood'||fx.movement==='rough';
 const time=(held?.68:.43)+(later>1?.23:0)+(later>2?.1:0);
 let score=0;
 if(fx.hazard==='always')score-=unit.hp<=3?3.7:2.5;
 if(fx.movement==='flood'||fx.movement==='rough')score-=.72;
 if(fx.movement==='current')score+=.48;
 if(fx.damageScale==='half')score+=1.3;
 if(fx.cover)score+=.82*fx.cover;
 if(fx.cleanse)score+=.35;
 if(fx.heal&&unit.hp<unit.maxHp)score+=1.4*Math.max(0,fx.heal-tax);
 if(fx.flux)score+=fx.flux<0?fx.flux*.7:Math.min(fx.flux,unit.maxFlux-unit.flux)*.45;
 if(cell.terrain==='lightbend'||cell.terrain==='penumbra')score+=.9;
 if(cell.terrain==='sandblast'&&unit.statuses.ward)score-=.8;
 if(cell.terrain==='quagmire')score+=.32;
 for(const mark of fx.statuses??[]){
  if(mark.id==='ward')score+=.58*(mark.power??1);
  if(mark.id==='burn'&&!unit.statuses.wet&&!fx.cleanse)score-=1.4;
  if(mark.id==='wither'&&!fx.cleanse)score-=.43;
  if(mark.id==='clarity'||mark.id==='haste')score+=.4;
  if(['chilled','concussed','rooted','blind'].includes(mark.id)&&!fx.cleanse&&!unit.statuses.clarity&&!unit.statuses.resolve)score-=.4;
 }
 return Math.max(-3.2,Math.min(2.4,time*score));
}

/** The first turn of a successful hit is already credited in the base score.
 * Count only additional uncovered ticks. A wet or cleansed victim cannot burn. */
export function followThrough(unit:SimUnit,spell:Spell,fx:Readonly<CombinationMechanics>,prior:readonly Spell[]){
 if(!spell.harmful?.length||fx.cleanse)return 0;
 let value=0;
 for(const mark of spell.harmful){
  if(mark.turns<=1||!['burn','wet','wither'].includes(mark.id))continue;
  const earlier=prior.flatMap(s=>s.harmful??[]);
  if(mark.id==='burn'&&(unit.statuses.wet||earlier.some(e=>e.id==='wet')||fx.statuses?.some(e=>e.id==='wet')))continue;
  const previous=Math.max(1,(unit.statuses[mark.id]?.turns??0)-1,...earlier.filter(e=>e.id===mark.id).map(e=>e.turns));
  value+=Math.max(0,mark.turns-previous)*(mark.id==='burn'?.85:mark.id==='wither'?.38:.16);
 }
 return value;
}
