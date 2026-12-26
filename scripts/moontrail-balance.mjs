// A reproducible pacing check. Both sides use public board state and the
// same policy. This is a regression sample, not a measure of player skill.
import {CHAMPIONS,validatePlan} from '../lib/tactics-v18.ts';
import {startTrail,trailIntent,trailTurn,trailFinished,takeTrail,restoreTrail} from '../lib/moontrail.ts';
import assert from 'node:assert/strict';

const seeds=process.argv.slice(2);
if(!seeds.length) seeds.push('RIVER','SPARK','REED');
const stats=Array.from({length:5},()=>({fights:0,rounds:[],wins:0,draws:0,contacts:0,guards:0}));
const data=[];
for(const [i,champion] of CHAMPIONS.entries()){
  let open=0,wins=0;
  for(const [j,seed] of seeds.entries()){
    const pair=[champion.id,CHAMPIONS[(i+7+j)%CHAMPIONS.length].id];
    let trail=startTrail(seed,pair);
    for(let depth=0;depth<5;depth++){
      const stat=stats[depth];
      stat.fights++;
      let rounds=0;
      while(trail.battle.winner===null){
        const ally=trailIntent(trail.battle,0),foe=trailIntent(trail.battle);
        validatePlan(trail.battle,0,ally);
        validatePlan(trail.battle,1,foe);
        if(foe.orders.every(o=>o.guard))stat.guards++;
        trail=trailTurn(trail,ally,foe);
        if(trail.battle.lastResolution.some(e=>e.kind==='clash'))stat.contacts++;
        assert.ok(++rounds<35,seed+' '+pair.join('+'));
      }
      try {restoreTrail(JSON.parse(JSON.stringify(trail)))}
      catch(e){console.error({seed,pair,depth,rounds});throw e}
      stat.rounds.push(rounds);
      if(trail.battle.winner==='draw')stat.draws++;
      if(trail.battle.winner===0){
        stat.wins++;
        if(!depth)open++;
        if(depth===4)wins++;
      }
      if(trailFinished(trail))break;
      trail=takeTrail(trail,(i+depth+j)%2);
    }
  }
  data.push({lead:champion.name,open,wins});
}
console.table(data);
console.table(stats.map(({rounds,...s},floor)=>{
  rounds.sort((a,b)=>a-b);
  return {floor:floor+1,...s,median:rounds[Math.floor(rounds.length/2)],p90:rounds[Math.floor(rounds.length*.9)],max:rounds.at(-1)};
}));
