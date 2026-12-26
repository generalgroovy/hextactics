// Paired regression sample. Start at the first camp at full HP, so even
// champions who normally lose the opener can exercise their first lesson.
import assert from 'node:assert/strict';
import {CHAMPIONS,validatePlan} from '../lib/tactics-v18.ts';
import {startTrail,takeTrail,trailLesson,trailIntent,trailTurn,restoreTrail} from '../lib/moontrail.ts';

const totals=['keep','swap'].map(kit=>({kit,fights:0,rounds:0,blockedRounds:0,wins:0,draws:0,lessonCasts:0}));
for(let i=0;i<CHAMPIONS.length;i+=2){
  const pair=CHAMPIONS.slice(i,i+2).map(c=>c.id);
  const camp=startTrail('CAMP'+(i/2),pair);
  camp.battle.winner=0;
  const offers=[0,1].map(s=>trailLesson(camp,s));
  const slots=offers.map(o=>o.choices.indexOf(true));
  for(const sample of totals){
    let trail=takeTrail(camp,i/2%2,sample.kit==='swap'?slots:[null,null]);
    sample.fights++;
    while(trail.battle.winner===null){
      const state=trail.battle;
      const team=trailIntent(state,0),foes=trailIntent(state,1);
      validatePlan(state,0,team);
      validatePlan(state,1,foes);
      trail=restoreTrail(JSON.parse(JSON.stringify(trailTurn(trail,team,foes))));
      const events=trail.battle.lastResolution;
      if(events.some(e=>e.kind==='bounce'))sample.blockedRounds++;
      sample.lessonCasts+=events.filter(e=>e.kind==='cast'&&offers.some((o,s)=>
        e.unitId===state.units[s].id&&e.spellId===o.spell.id)).length;
      sample.rounds++;
      assert.ok(state.round<=11,'Duel outlasted the last stand on '+camp.seed);
    }
    if(trail.battle.winner===0)sample.wins++;
    if(trail.battle.winner==='draw')sample.draws++;
  }
}
assert.equal(totals[0].lessonCasts,0);
assert.ok(totals[1].lessonCasts>0);
console.table(totals);
