import {battleSpell, combinationFor, distance, fieldCombination, getCell, getSignature, getSpell, legalCasts, legalMoves, spellArea, plannedProjectileClashes, type Element, type Order, type Point, type SimState, type TeamPlan} from './tactics-v18.ts';
import {trailTurn,type Trail} from './moontrail.ts';
import {isTravellingProjectile} from './projectile-interception-v20.ts';
import type {ResolutionPhase} from './feedback-v16.ts';
import {fieldCue} from './field-cue.ts';
import {formatTile} from './board-labels-v17.ts';

const point=(p:Point)=>({q:p.q,r:p.r});
const key=(p:Point)=>p.q+','+p.r;
export const elementGuide={
  fire:'Scorch the ground. Burning enemies fear a second hit.',
  water:'Flood a lane. Wet stops Burn and conducts lightning.',
  earth:'Slow a crossing. Add Fire for damaging magma.',
  air:'Leave a current for movement. Push into a wall to concuss.',
  light:'Protect against control. Add Water for a healing pool.',
  dark:'Wither weakens healing. Shut down a recovery turn.',
} as const;

// Only use released casts, after contested movement. A missed landing can
// fizzle a spell or move its origin. Both must change the drawn flight path.
export function readVolley(state:SimState,result:SimState){
  const events=result.lastResolution;
  const meetings=events.filter(e=>e.kind==='clash');
  const casts=events.filter(e=>e.kind==='cast');
  const lines=casts.flatMap(cast=>{
    if(!cast.from||!cast.to||!cast.spellId||!cast.unitId||!distance(cast.from,cast.to))return [];
    const spell=getSpell(cast.spellId);
    const ally=state.units.some(u=>u.owner===cast.owner&&u.hp&&!distance(events.find(e=>e.kind==='move'&&e.unitId===u.id)?.to??u,cast.to!));
    if(!isTravellingProjectile(spell,cast.from,cast.to,ally))return [];
    const clash=meetings.find(m=>m.participants?.includes(cast.unitId!));
    return [{unit:cast.unitId,from:cast.from,to:cast.to,meeting:clash?.meeting,element:spell.element,enemy:cast.owner===1}];
  });
  const blocked=new Set(meetings.flatMap(m=>m.participants??[]));
  const fields=new Set<string>();
  for(const meeting of meetings){
    if(meeting.q===undefined||meeting.r===undefined)continue;
    for(const c of state.cells)if(distance(c,{q:meeting.q,r:meeting.r})<=(meeting.radius??1))fields.add(key(c));
  }
  const labels=meetings.flatMap(hit=>{
    if(hit.q===undefined||hit.r===undefined)return [];
    const location=getCell(result,hit.q,hit.r),field=combinationFor(hit.elements??[]);
    return location&&field?[{point:location,name:field.name,color:field.color}]:[];
  });
  const stopped=events.find(e=>e.kind==='fizzle'||e.kind==='bounce');
  const duet=events.find(e=>e.kind==='surface'&&e.text.startsWith('Spring duet'))?.text;
  const contacts=meetings.map(hit=>{
    const mix=combinationFor(hit.elements??[]);
    const at=hit.q!==undefined&&hit.r!==undefined?getCell(result,hit.q,hit.r):undefined;
    const final=at&&fieldCombination(at);
    const cancelled=casts.filter(e=>e.unitId&&hit.participants?.includes(e.unitId)&&e.spellId).map(e=>getSpell(e.spellId!).name);
    const rule=final?.id!==mix?.id&&final?' → '+final.name : meetings.length===1?' · '+(mix?.id==='steam'?'Half spell damage':mix?.shortRule):'';
    return cancelled.join(' + ')+' → '+mix?.name+rule;
  });
  const note=[...contacts,duet].filter(Boolean).join(' · ') || stopped?.text;
  return {lines,blocked,fields,note,released:new Set(casts.map(e=>e.unitId)),labels};
}
export type Volley=ReturnType<typeof readVolley>;

// The resolver identifies the original caster at the actual contact field.
// Keeping this separate from SimState means hover never mutates a save.
export function previewTrail(trail:Trail,orders:Order[],intent:TeamPlan){
  const spring=new Map<string,Element>();
  const {battle}=trailTurn(trail,{orders},intent,(id,element)=>spring.set(id,element));
  const duet=new Set(spring.values()).size>1;
  const centre=battle.cells.find(c=>c.well);
  return {battle,spring,duet,field:centre&&fieldCombination(centre)};
}

// A hint proposes one editable cast from the selected landing. Never spend
// movement, change a teammate's choice or replace an existing spell for them.
export function duetExample(trail:Trail,intent:TeamPlan,id:string,draft:Order[],preferred?:string){
  const state=trail.battle;
  const allies=state.units.filter(u=>!u.owner&&u.hp);
  const hero=allies.find(u=>u.id===id),friend=allies.find(u=>u.id!==id);
  const spring=state.cells.find(c=>c.well);
  if(!hero||!friend||!spring||trail.version<2||state.winner!==null)return;
  const move=draft.find(o=>o.unitId===id)?.move,origin=move??hero;
  const other=draft.filter(o=>o.unitId!==id);
  const partner=other.find(o=>o.unitId===friend.id);
  const element=partner?.spellId?getSpell(partner.spellId).element:undefined;
  const kit=[...hero.loadout,getSignature(hero.championId).id];
  if(preferred&&!kit.includes(preferred))return;
  const options=preferred?[preferred]:kit;
  const base=previewTrail(trail,draft,intent);
  const joining=base.spring.has(friend.id);
  let best:Order|undefined,score=-Infinity;
  for(const spellId of options){
    if(element===getSpell(spellId).element)continue;
    const spell=battleSpell(state,id,spellId);
    // Filter on geometry before simulating. Prefer touching a rival or
    // protecting a friend over landing a harmless shot on the centre.
    const aims=legalCasts(state,id,origin,spellId)
      .filter(at=>distance(at,spring)<=Math.max(2,spell.radius))
      .map(at=>{
        const area=spellArea(state,id,spellId,at,origin);
        const candidate={unitId:id,move,spellId,cast:point(at)};
        const all=[...other,...intent.orders,candidate];
        const contact=plannedProjectileClashes(state,{orders:all}).find(m=>m.participants.includes(id));
        if(contact ? distance(contact,spring)>contact.radius : !area.some(t=>!distance(t,spring)))return;
        let value=-distance(at,spring);
        for(const actor of state.units){
          if(!actor.hp)continue;
          const landing=all.find(o=>o.unitId===actor.id)?.move??actor;
          if(!area.some(t=>!distance(t,landing)))continue;
          value+=actor.owner?spell.damage*3:spell.harm==='all'&&spell.damage?-6:spell.heal||spell.friendly?.length?3:0;
        }
        return {candidate,value};
      }).filter(entry=>entry!==undefined).sort((a,b)=>b.value-a.value);
    for(const {candidate} of aims.slice(0,2)){
      const aim=candidate.cast;
      const outcome=previewTrail(trail,[...other,candidate],intent);
      const next=outcome.battle;
      if(!outcome.spring.has(id)||joining&&!outcome.duet||next.winner===1||next.winner==='draw')continue;
      if(next.units.some((u,i)=>!u.owner&&u.hp===0&&base.battle.units[i].hp>0))continue;
      // Surviving, assisting the other player and a clear aim matter more
      // than marginal damage. The player can still overrule the hint.
      const health=next.units.reduce((sum,u)=>sum+(u.owner?-u.hp:u.hp*2),0);
      const value=health*3+(outcome.duet?80:0)-spell.cost-distance(aim,spring)*2;
      if(value>score){best=candidate;score=value}
    }
  }
  return best;
}

// The combat resolver decides which shots actually got caught. Keep a
// partner's interception intact, even if a different shot would arrive first.
export function interceptExample(trail:Trail,intent:TeamPlan,id:string,draft:Order[]){
  const state=trail.battle,hero=state.units.find(u=>u.id===id);
  if(!hero?.hp||hero.owner!==0||!intent.orders.some(o=>o.cast))return;
  const others=draft.filter(o=>o.unitId!==id);
  const old=draft.find(o=>o.unitId===id)?.move;
  const hold=old?[...others,{unitId:id,move:old,guard:true}]:others;
  const defence=trailTurn(trail,{orders:hold},intent).battle;
  const covered=defence.lastResolution.filter(e=>e.kind==='clash'&&others.some(o=>e.participants?.includes(o.unitId)));
  const enemy=new Set(intent.orders.filter(o=>o.spellId&&getSpell(o.spellId).damage&&
    !covered.some(e=>e.participants?.includes(o.unitId))).map(o=>o.unitId));
  if(!enemy.size)return;
  const kit=[...hero.loadout,getSignature(hero.championId).id].filter(spellId=>battleSpell(state,id,spellId).damage);
  const positions=old?[old]:[hero,...legalMoves(state,id).sort((a,b)=>distance(a,hero)-distance(b,hero))];
  const vitality=(battle:SimState)=>battle.units.reduce((hp,u)=>hp+(!u.owner?u.hp:0),0);
  const guarded=vitality(defence);
  for(const at of positions){
    if(others.some(o=>o.move&&!distance(o.move!,at)))continue;
    let best:Order|undefined,score=-Infinity;
    for(const spellId of kit){
      const seen=new Set<string>();
      for(const aim of legalCasts(state,id,at,spellId)){
        const candidate={unitId:id,move:distance(at,hero)?point(at):undefined,spellId,cast:point(aim)};
        const orders=[...others,candidate];
        const contact=plannedProjectileClashes(state,{orders:[...orders,...intent.orders]})
          .find(m=>m.participants.includes(id)&&m.participants.some(x=>enemy.has(x)));
        if(!contact)continue;
        // Nearby targets often give exactly the same collision.
        const location=key(contact)+'/'+contact.participants.join(',');
        if(seen.has(location))continue;
        seen.add(location);
        const next=trailTurn(trail,{orders},intent).battle;
        const hits=next.lastResolution.filter(e=>e.kind==='clash');
        const clash=hits.find(e=>e.participants?.includes(id)&&e.participants.some(x=>enemy.has(x)));
        if(!clash || (next.winner!==null&&next.winner!==0))continue;
        if(!covered.every(prior=>hits.some(hit=>prior.participants?.every(actor=>hit.participants?.includes(actor)))))continue;
        if(next.units.some((u,i)=>!u.owner&&!u.hp&&defence.units[i].hp))continue;
        const saved=vitality(next)-guarded;
        if(saved<0&&next.winner!==0)continue;
        const value=(next.winner===0?1000:0)+10*saved-next.units.reduce((n,u)=>n+(u.owner?u.hp:0),0)+(clash.terrain==='steam'?1:0);
        if(value>score){best=candidate;score=value}
      }
    }
    if(best)return best;
  }
}
export function shotSummary(order:Order,radius:number){
  return order.cast&&order.spellId?getSpell(order.spellId).name+' → '+formatTile(order.cast,radius):'Guard';
}

// The same resolution drives the board and both sets of portraits. Reveal
// outcomes at impact, never while a projectile is still crossing the field.
export function phaseOrder(state:SimState,id:string,phase:ResolutionPhase,previous?:SimState|null){
  const events=state.lastResolution;
  const mine=events.filter(e=>e.unitId===id);
  const tile=(at:Point)=>formatTile(at,state.boardRadius);
  if(phase==='move'){
    const step=mine.find(e=>e.kind==='move');
    if(step?.from&&step.to)return tile(step.from)+' → '+tile(step.to);
    // Forced movement can also bounce. Only report an early blocked step.
    for(const e of events){
      if(e.kind==='cast'||e.kind==='fizzle'||e.kind==='push')break;
      if(e.unitId===id&&e.kind==='bounce'&&e.to)return tile(e.to)+' blocked';
    }
    return;
  }
  const shot=mine.find(e=>e.kind==='cast');
  if(phase==='cast'){
    if(shot?.spellId&&shot.to)return getSpell(shot.spellId).name+' → '+tile(shot.to);
    const lost=mine.find(e=>e.kind==='fizzle');
    if(lost?.spellId)return getSpell(lost.spellId).name+' fizzled';
    if(mine.some(e=>e.kind==='guard'))return 'Guard';
    return;
  }
  if(phase==='impact'){
    const hit=events.find(e=>e.kind==='clash'&&e.participants?.includes(id));
    const field=hit&&combinationFor(hit.elements??[]);
    if(field&&hit?.q!==undefined&&hit.r!==undefined)return field.name+' · '+tile({q:hit.q,r:hit.r});
    const pushed=mine.filter(e=>e.kind==='push').at(-1)?.to;
    if(pushed)return 'Pushed → '+tile(pushed);
    if(mine.some(e=>e.kind==='fizzle'))return 'Flux kept';
    return;
  }
  const before=previous?.units.find(u=>u.id===id),after=state.units.find(u=>u.id===id);
  if(before&&after&&before.hp!==after.hp){
    const delta=after.hp-before.hp;
    return (delta>0?'+':'−')+Math.abs(delta)+' HP';
  }
}

export function focusEffect(state:SimState,preview:SimState,aim:Point){
  const cell=getCell(preview,aim.q,aim.r);
  const before=getCell(state,aim.q,aim.r);
  const field=cell && fieldCombination(cell);
  if(!cell || !field || !before || fieldCombination(before)?.id===field.id && before.ice===cell.ice)return;
  const cue=fieldCue(cell)!;
  return cue.name+' · '+cue.rule;
}

export function reactionLine(state:SimState){
  const events=state.lastResolution;
  const duet=events.find(e=>e.text.startsWith('Spring duet'));
  if(duet)return duet.text;
  const save=events.find(e=>e.kind==='heal'&&e.text.startsWith('Shared shadow'));
  if(save)return save.text;
  const frog=state.units.find(u=>u.championId==='crokeh_taas' && u.owner===0);
  if(frog && events.some(e=>e.unitId===frog.id && e.kind==='cast' && e.spellId==='signature_crokeh_taas')
    && !events.some(e=>e.kind==='clash' && e.participants?.includes(frog.id)))return 'Crokeh Taas  “All right, little lights. Showtime!”';
  if(frog && events.some(e=>e.unitId===frog.id && e.status==='wet'))return 'Crokeh Taas  “Finally. Weather.”';
  const sylph=state.units.find(u=>u.championId==='anh_kaah' && u.owner===0);
  if(sylph){
    const mine=events.filter(e=>e.unitId===sylph.id);
    if(mine.some(e=>e.kind==='defeat'))return 'Muun Sheyn  “Just a little eclipse.”';
    if(mine.some(e=>e.kind==='cast' && e.spellId==='signature_anh_kaah') && !events.some(e=>e.kind==='clash' && e.participants?.includes(sylph.id)))return 'Muun Sheyn  “A little moon for each of us.”';
    if(mine.some(e=>e.status==='burn'))return 'Muun Sheyn  “Wings. Flammable. Noted.”';
    if(mine.some(e=>e.kind==='cast'&&e.spellId==='gust')&&events.some(e=>e.kind==='push'&&e.owner===1))return 'Muun Sheyn  “Mind the landing!”';
  }
  return events.find(e=>e.kind==='clash')?.text;
}
