import {
  battleSpell, combinationFor, fieldCombination, getCell, spellArea, type Element, type Order, type Point, type SimState, type SimUnit,
} from './tactics-v18.ts';
import {focusZone, hasCentreBonus, spellAtCell, type FocusZone} from './spell-profile-v42.ts';
import {formatTile} from './board-labels-v17.ts';
import {getSpell} from './spells-v16.ts';

type AtRisk={id:string;name:string;at:Point};
export type AimReport={
  element:Element;
  zones:Map<string,FocusZone>;
  risk:AtRisk[];
  centre?:Point;
  line?:string;
  clash?:boolean;
};
const key=(p:Point)=>p.q+','+p.r;
const name=(unit:SimUnit)=>unit.displayName??unit.championId;

// An aim belongs to the firing position after voluntary moves, before any
// push. In a duel, only the local plan is available. Never infer a rival order.
export function aimReport(state:SimState,hero:SimUnit,shot:Order,orders:Order[],outcome?:SimState):AimReport|undefined {
  if(!shot.cast||!shot.spellId)return;
  const spell=battleSpell(state,hero.id,shot.spellId);
  const report:AimReport={element:spell.element,zones:new Map(),risk:[]};
  const events=outcome?.lastResolution;
  const released=events?.find(e=>e.kind==='cast'&&e.unitId===hero.id);
  if(events&&!released){
    report.line=events.some(e=>e.kind==='fizzle'&&e.unitId===hero.id)?spell.name+' fizzles after movement. Flux kept.':spell.name+' cannot fire.';
    return report;
  }
  const impact=events?.find(e=>e.kind==='clash'&&e.participants?.includes(hero.id));
  if(impact){
    const field=combinationFor(impact.elements??[]);
    const catches=events!.filter(e=>e.kind==='cast'&&e.unitId!==hero.id&&e.unitId&&impact.participants?.includes(e.unitId)&&e.spellId);
    const tile=outcome && impact.q!==undefined && impact.r!==undefined ? getCell(outcome,impact.q,impact.r) : undefined;
    const final=tile && fieldCombination(tile);
    const where=tile?' at '+formatTile(tile,state.boardRadius):'';
    const result=tile?.ice && final?.id==='water'?'Ice':final?.name;
    const change=result && result!==field?.name?' → '+result:'';
    report.clash=true;
    report.line=(field?.name??'Clash')+where+change+' · '+[spell.name,...catches.map(e=>getSpell(e.spellId!).name)].join(' + ')+' cancel';
    return report;
  }
  const centre=released?.to??shot.cast;
  report.centre=centre;
  const area=spellArea(state,hero.id,shot.spellId,centre,released?.from??shot.move??hero);
  for(const cell of area)report.zones.set(key(cell),focusZone(spell,centre,cell));
  const targets:string[]=[];
  for(const unit of state.units){
    if(!unit.hp)continue;
    const at=events ? events.find(e=>e.kind==='move'&&e.unitId===unit.id)?.to??unit
      : orders.find(o=>o.unitId===unit.id)?.move??unit;
    const zone=report.zones.get(key(at));
    if(!zone)continue;
    const local=spellAtCell(spell,centre,at);
    const harmful=local.damage||local.harmful?.length||local.push||local.dispel;
    const friend=unit.owner===hero.owner;
    if(friend&&harmful&&spell.harm==='all')report.risk.push({id:unit.id,name:name(unit),at});
    if(!events)continue;
    if(friend?local.heal||local.friendly?.length||local.cleanse:harmful){
      const label=zone==='centre'&&hasCentreBonus(spell)?'centre':zone==='rim'?'rim':'';
      targets.push(name(unit)+(label?' ('+label+')':''));
    }
  }
  if(report.risk.length)report.line='Friendly fire · '+report.risk.map(u=>u.name).join(' + ');
  else if(events)report.line=targets.length?targets.join(' · '):'No direct hit';
  return report;
}

// Damage sources precede mitigation. Use the actual end state for totals.
export function healthForecast(before:SimUnit,after?:SimUnit){
  if(!after||after.hp===before.hp||!before.hp)return;
  const delta=after.hp-before.hp;
  return {loss:delta<0,text:after.hp===0?'KO':(delta>0?'+':'−')+Math.abs(delta)};
}
