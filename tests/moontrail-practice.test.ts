import test from 'node:test';
import assert from 'node:assert/strict';
import {formatTile} from '../lib/board-labels-v17.ts';
import {type Order, type SimState} from '../lib/tactics-v18.ts';
import {practiceStart,playPractice,LESSONS} from '../lib/moontrail-practice.ts';
import {aimReport,healthForecast} from '../lib/aim-report.ts';
import {duelRecap} from '../lib/quick-duel.ts';
import {previewTrail} from '../lib/trail-guidance.ts';

function cell(battle:SimState,label:string){
  const at=battle.cells.find(c=>formatTile(c,battle.boardRadius)===label);
  assert.ok(at,label+' missing');
  return {q:at.q,r:at.r};
}
function exercise(index:number,example:readonly (readonly [string,string])[]=LESSONS[index].example){
  const {trail,intent}=practiceStart(index);
  const original=structuredClone(trail);
  const state=trail.battle;
  const orders:Order[]=example.map(([spellId,label],slot)=>{
    const at=cell(state,label),unitId=state.units[slot].id;
    return spellId?{unitId,cast:at,spellId}:{unitId,move:at,guard:true};
  });
  const forecast=previewTrail(trail,orders,intent);
  const {next,score}=playPractice(index,trail,intent,{orders});
  assert.deepEqual(next.battle,forecast.battle);
  assert.deepEqual(trail,original);
  return {state,orders,next:next.battle,score};
}

for(const [index,lesson] of LESSONS.entries()){
  test('practice · '+lesson.title+' is solvable in one real volley and rejects a double Guard',()=>{
    assert.equal(exercise(index).score.solved,true);
    assert.equal(exercise(index,[]).score.solved,false);
  });
}
test('practice accepts alternate solutions and separates a ground mixture from a midair catch',()=>{
  assert.equal(exercise(0,[['','D10'],['','D3']]).score.solved,true);
  assert.equal(exercise(1,[['water_jet','F6']]).score.solved,true);
  assert.equal(exercise(1,[['water_jet','C6']]).score.solved,false);
  assert.equal(exercise(3,[['signature_anh_kaah','E6']]).score.solved,false);
});
test('recap matches total HP lost to a spell plus landing damage, including a restored replay',()=>{
  const {state,next}=exercise(0,[]);
  assert.equal(state.units[0].hp-next.units[0].hp,5);
  assert.equal(state.units[1].hp-next.units[1].hp,4);
  const recap=duelRecap(next,state);
  assert.ok(recap.includes('Oh Tipi lost 5 HP.'));
  assert.ok(recap.includes('Steezo lost 4 HP.'));
  assert.ok(duelRecap(next).includes('Oh Tipi · 5 damage.'));
});
test('recap uses net health after healing and avoids reporting overheal as gained HP',()=>{
  const {state,next}=exercise(2);
  const result=next.units[0];
  const before=state.units[0];
  const healed={...next,units:[{...result,hp:before.hp},...next.units.slice(1)],
    lastResolution:[{kind:'heal' as const,unitId:before.id,text:'Healing',amount:3}]};
  assert.equal(duelRecap(healed,state).some(line=>line.includes('Oh Tipi')),false);
  assert.ok(duelRecap(healed).includes('Oh Tipi · 3 healing.'));
});

test('a stopped Water Jet reports Steam with no invented direct blast or warning',()=>{
  const {state,orders,next}=exercise(1);
  const report=aimReport(state,state.units[0],orders[0],orders,next)!;
  assert.match(report.line!,/Steam at D6/);
  assert.equal(report.zones.size,0);
  assert.equal(report.centre,undefined);
  assert.deepEqual(report.risk,[]);
  assert.deepEqual(healthForecast(state.units[0],next.units[0]),{loss:true,text:'−2'});
});
test('an interception names its initial mixture and the final terrain when two fields overlap',()=>{
  const {state,orders,next}=exercise(3);
  assert.match(aimReport(state,state.units[1],orders[1],orders,next)!.line!,/Penumbra at D5 → Mourning Sun/);
  assert.match(aimReport(state,state.units[0],orders[0],orders,next)!.line!,/Magma at D6 → Mourning Sun/);
});
test('a real burst separates the centre, inner and outer rings, including the caster and teammate at risk',()=>{
  const {state,orders,next}=exercise(1,[['water_jet','C6']]);
  const report=aimReport(state,state.units[0],orders[0],orders,next)!;
  const levels=Array.from(report.zones.values());
  assert.deepEqual(['centre','inner','rim'].map(zone=>levels.filter(v=>v===zone).length),[1,6,12]);
  assert.deepEqual(report.risk.map(u=>u.name),['Oh Tipi','Steezo']);
  assert.ok(next.lastResolution.filter(e=>e.kind==='damage'&&e.owner===0).every(e=>e.breakdown?.sources.some(s=>s.spellId==='water_jet')));
});
test('a landing changes the blast occupants, a failed release loses the footprint, and PvP omits outcome claims',()=>{
  const {state,orders,next}=exercise(1,[['water_jet','C6'],['','E4']]);
  const report=aimReport(state,state.units[0],orders[0],orders,next)!;
  assert.deepEqual(report.risk.map(u=>u.name),['Oh Tipi']);
  const stopped={...next,lastResolution:[{kind:'fizzle' as const,unitId:orders[0].unitId,text:'Fizzle'}]};
  const fizzle=aimReport(state,state.units[0],orders[0],orders,stopped)!;
  assert.equal(fizzle.zones.size,0);
  assert.match(fizzle.line!,/fizzles/);
  const privateShot=aimReport(state,state.units[0],{...orders[0],cast:cell(state,'E6')},orders);
  assert.equal(privateShot?.line,'Friendly fire · Steezo'); // Ally movement is public to the team.
  assert.equal(privateShot?.clash,undefined);
  const clear=aimReport(state,state.units[0],{...orders[0],cast:cell(state,'G6')},orders);
  assert.equal(clear?.line,undefined);
  assert.ok(privateShot?.zones.size);
  assert.equal(healthForecast(state.units[0],undefined),undefined);
});
